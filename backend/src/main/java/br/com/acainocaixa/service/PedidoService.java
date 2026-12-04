package br.com.acainocaixa.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import br.com.acainocaixa.dto.pedido.PedidoDtos.AdicionalAplicadoResponse;
import br.com.acainocaixa.dto.pedido.PedidoDtos.ItemRequest;
import br.com.acainocaixa.dto.pedido.PedidoDtos.ItemResponse;
import br.com.acainocaixa.dto.pedido.PedidoDtos.PagamentoRequest;
import br.com.acainocaixa.dto.pedido.PedidoDtos.PedidoResponse;
import br.com.acainocaixa.dto.pedido.PedidoDtos.SimulacaoRequest;
import br.com.acainocaixa.dto.pedido.PedidoDtos.SimulacaoResponse;
import br.com.acainocaixa.exception.ErroNegocio;
import br.com.acainocaixa.model.Adicional;
import br.com.acainocaixa.model.BaseTamanho;
import br.com.acainocaixa.model.ItemAdicional;
import br.com.acainocaixa.model.ItemPedido;
import br.com.acainocaixa.model.Pedido;
import br.com.acainocaixa.model.StatusPedido;
import br.com.acainocaixa.repository.AdicionalRepository;
import br.com.acainocaixa.repository.BaseTamanhoRepository;
import br.com.acainocaixa.repository.PedidoRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Regras do balcão: pedidos, itens, simulação e pagamento.
 * <ul>
 *   <li>Toda alteração de pedido usa bloqueio pessimista (SELECT ... FOR UPDATE), o que
 *       serializa itens concorrentes e confirmações de pagamento do mesmo pedido.</li>
 *   <li>Preços são congelados ao gravar um item (RN05). Alterar só a quantidade preserva os preços.</li>
 * </ul>
 */
@Service
@Transactional
public class PedidoService {

    private final PedidoRepository pedidos;
    private final BaseTamanhoRepository combinacoes;
    private final AdicionalRepository adicionais;
    private final Clock relogio;

    public PedidoService(PedidoRepository pedidos, BaseTamanhoRepository combinacoes,
                         AdicionalRepository adicionais, Clock relogio) {
        this.pedidos = pedidos;
        this.combinacoes = combinacoes;
        this.adicionais = adicionais;
        this.relogio = relogio;
    }

    // ================= Pedido =================

    public PedidoResponse criar() {
        Pedido pedido = pedidos.save(new Pedido(Instant.now(relogio)));
        return paraResposta(pedido);
    }

    @Transactional(readOnly = true)
    public List<PedidoResponse> listar(StatusPedido status, Instant inicio, Instant fim) {
        if (inicio != null && fim != null && !inicio.isBefore(fim)) {
            throw ErroNegocio.validacao("fim", "deve ser posterior ao início");
        }
        // Para pedidos pagos, o período vale pela data do pagamento (mesma base do fechamento).
        String campoData = status == StatusPedido.PAGO ? "pagoEm" : "abertoEm";
        Specification<Pedido> filtro = (root, query, cb) -> {
            List<Predicate> predicados = new ArrayList<>();
            if (status != null) {
                predicados.add(cb.equal(root.get("status"), status));
            }
            if (inicio != null) {
                predicados.add(cb.greaterThanOrEqualTo(root.get(campoData), inicio));
            }
            if (fim != null) {
                predicados.add(cb.lessThan(root.get(campoData), fim));
            }
            return cb.and(predicados.toArray(Predicate[]::new));
        };
        return pedidos.findAll(filtro).stream()
                .sorted((a, b) -> Long.compare(b.getId(), a.getId()))
                .map(this::paraResposta)
                .toList();
    }

    @Transactional(readOnly = true)
    public PedidoResponse buscar(Long id) {
        return paraResposta(obterPedido(id));
    }

    /** Exclui somente pedido aberto (RN06). Pedido pago retorna 409. */
    public void excluir(Long id) {
        Pedido pedido = bloquearPedido(id);
        if (!pedido.estaAberto()) {
            throw pedidoPago(id);
        }
        pedidos.delete(pedido);
    }

    // ================= Itens =================

    public PedidoResponse adicionarItem(Long pedidoId, ItemRequest req) {
        Pedido pedido = bloquearPedidoAberto(pedidoId);
        Composicao comp = resolverComposicao(req.combinacaoId(), req.adicionalIds());

        ItemPedido existente = pedido.getItens().stream()
                .filter(i -> mesmaPersonalizacao(i, comp))
                .findFirst()
                .orElse(null);

        if (existente != null) {
            // RN03: item idêntico soma a quantidade na mesma linha, mantendo os preços já registrados.
            existente.alterarQuantidade(existente.getQuantidade() + req.quantidade());
        } else {
            pedido.adicionarItem(criarItem(comp, req.quantidade()));
        }

        pedido.recalcularTotal();
        pedidos.flush();
        return paraResposta(pedido);
    }

    public PedidoResponse atualizarItem(Long pedidoId, Long itemId, ItemRequest req) {
        Pedido pedido = bloquearPedidoAberto(pedidoId);
        ItemPedido item = encontrarItem(pedido, itemId);
        Composicao comp = resolverComposicao(req.combinacaoId(), req.adicionalIds());

        if (mesmaPersonalizacao(item, comp)) {
            // Só a quantidade mudou: preços unitários registrados são preservados.
            item.alterarQuantidade(req.quantidade());
        } else {
            ItemPedido outro = pedido.getItens().stream()
                    .filter(i -> !i.getId().equals(itemId))
                    .filter(i -> mesmaPersonalizacao(i, comp))
                    .findFirst()
                    .orElse(null);
            // A composição mudou: a linha antiga sai e a nova recebe preços atuais do catálogo.
            // Se já existir linha idêntica, a quantidade é somada a ela.
            pedido.removerItem(item);
            if (outro != null) {
                outro.alterarQuantidade(outro.getQuantidade() + req.quantidade());
            } else {
                pedido.adicionarItem(criarItem(comp, req.quantidade()));
            }
        }

        pedido.recalcularTotal();
        pedidos.flush();
        return paraResposta(pedido);
    }

    public PedidoResponse removerItem(Long pedidoId, Long itemId) {
        Pedido pedido = bloquearPedidoAberto(pedidoId);
        ItemPedido item = encontrarItem(pedido, itemId);
        pedido.removerItem(item);
        pedido.recalcularTotal();
        pedidos.flush();
        return paraResposta(pedido);
    }

    // ================= Pagamento =================

    /**
     * Confirma o recebimento. Só pedido aberto com pelo menos um item.
     * Uma segunda confirmação (inclusive concorrente) recebe 409 e preserva o pagamento original,
     * porque o bloqueio pessimista faz a segunda transação ler o status já PAGO.
     */
    public PedidoResponse pagar(Long pedidoId, PagamentoRequest req) {
        Pedido pedido = bloquearPedido(pedidoId);
        if (!pedido.estaAberto()) {
            throw pedidoPago(pedidoId);
        }
        if (pedido.getItens().isEmpty()) {
            throw ErroNegocio.regra("Não é possível finalizar um pedido vazio. Adicione pelo menos um item.");
        }
        pedido.recalcularTotal();
        pedido.registrarPagamento(req.formaPagamento(), Instant.now(relogio));
        pedidos.flush();
        return paraResposta(pedido);
    }

    // ================= Simulação =================

    @Transactional(readOnly = true)
    public SimulacaoResponse simular(SimulacaoRequest req) {
        Composicao comp = resolverComposicao(req.combinacaoId(), req.adicionalIds());
        BigDecimal valorUnitario = valorUnitario(comp);
        return new SimulacaoResponse(
                comp.combinacao().getId(),
                descricao(comp.combinacao(), comp.adicionais()),
                CalculadoraPreco.escalar(comp.combinacao().getPreco()),
                valorUnitario,
                req.quantidade(),
                CalculadoraPreco.subtotal(valorUnitario, req.quantidade()),
                comp.adicionais().stream().map(this::adicionalAplicado).toList());
    }

    // ================= Auxiliares =================

    /** Composição validada e resolvida no catálogo. */
    private record Composicao(BaseTamanho combinacao, List<Adicional> adicionais) {

        Set<Long> idsAdicionais() {
            return adicionais.stream().map(Adicional::getId).collect(Collectors.toSet());
        }
    }

    private Composicao resolverComposicao(Long combinacaoId, List<Long> adicionalIds) {
        List<Long> ids = adicionalIds == null ? List.of() : adicionalIds;
        if (ids.stream().anyMatch(Objects::isNull)) {
            throw ErroNegocio.validacao("adicionalIds", "não pode conter valores nulos");
        }
        if (ids.stream().distinct().count() != ids.size()) {
            throw ErroNegocio.validacao("adicionalIds",
                    "contém adicional repetido; cada adicional entra no máximo uma vez por item");
        }

        BaseTamanho combinacao = combinacoes.findComDetalhes(combinacaoId)
                .orElseThrow(() -> ErroNegocio.naoEncontrado("Combinação não encontrada: " + combinacaoId + "."));
        if (!combinacao.isAtivo() || !combinacao.getBase().isAtivo() || !combinacao.getTamanho().isAtivo()) {
            throw ErroNegocio.regra("A combinação selecionada está indisponível (inativa). "
                    + "Escolha outra base ou tamanho.");
        }

        List<Adicional> lista = new ArrayList<>();
        for (Long adicionalId : ids) {
            Adicional adicional = adicionais.findById(adicionalId)
                    .orElseThrow(() -> ErroNegocio.naoEncontrado("Adicional não encontrado: " + adicionalId + "."));
            if (!adicional.isAtivo()) {
                throw ErroNegocio.regra("O adicional '" + adicional.getNome()
                        + "' está inativo e não pode compor novos itens.");
            }
            lista.add(adicional);
        }
        return new Composicao(combinacao, lista);
    }

    /** Cria o item congelando os preços vigentes (RN05). */
    private ItemPedido criarItem(Composicao comp, int quantidade) {
        BigDecimal precoBase = CalculadoraPreco.escalar(comp.combinacao().getPreco());
        BigDecimal valorUnitario = valorUnitario(comp);
        ItemPedido item = new ItemPedido(comp.combinacao(), quantidade, precoBase, valorUnitario);
        for (Adicional adicional : comp.adicionais()) {
            item.adicionarAdicional(adicional, CalculadoraPreco.escalar(adicional.getPreco()));
        }
        return item;
    }

    private BigDecimal valorUnitario(Composicao comp) {
        return CalculadoraPreco.valorUnitario(comp.combinacao().getPreco(),
                comp.adicionais().stream().map(Adicional::getPreco).toList());
    }

    private boolean mesmaPersonalizacao(ItemPedido item, Composicao comp) {
        return item.getBaseTamanho().getId().equals(comp.combinacao().getId())
                && item.idsAdicionais().equals(comp.idsAdicionais());
    }

    private ItemPedido encontrarItem(Pedido pedido, Long itemId) {
        return pedido.getItens().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> ErroNegocio.naoEncontrado(
                        "O item " + itemId + " não pertence ao pedido " + pedido.getId() + "."));
    }

    private Pedido obterPedido(Long id) {
        return pedidos.findById(id)
                .orElseThrow(() -> ErroNegocio.naoEncontrado("Pedido não encontrado: " + id + "."));
    }

    private Pedido bloquearPedido(Long id) {
        return pedidos.findByIdParaAtualizar(id)
                .orElseThrow(() -> ErroNegocio.naoEncontrado("Pedido não encontrado: " + id + "."));
    }

    private Pedido bloquearPedidoAberto(Long id) {
        Pedido pedido = bloquearPedido(id);
        if (!pedido.estaAberto()) {
            throw pedidoPago(id);
        }
        return pedido;
    }

    private ErroNegocio pedidoPago(Long id) {
        return ErroNegocio.conflito("O pedido " + id + " já foi pago e não pode ser alterado.");
    }

    private AdicionalAplicadoResponse adicionalAplicado(Adicional a) {
        return new AdicionalAplicadoResponse(a.getId(), a.getNome(), a.getCategoria(),
                CalculadoraPreco.escalar(a.getPreco()));
    }

    private AdicionalAplicadoResponse adicionalAplicado(ItemAdicional ia) {
        return new AdicionalAplicadoResponse(ia.getAdicional().getId(), ia.getAdicional().getNome(),
                ia.getAdicional().getCategoria(), ia.getPrecoAplicado());
    }

    /** Descrição para a interface, ex.: "Açaí 500 ml + Banana, Granola". */
    static String descricao(BaseTamanho bt, List<Adicional> adicionais) {
        String base = bt.getBase().getNome() + " " + bt.getTamanho().getVolumeMl() + " ml";
        return adicionais.isEmpty() ? base
                : base + " + " + adicionais.stream().map(Adicional::getNome).collect(Collectors.joining(", "));
    }

    private static String descricaoItem(ItemPedido item) {
        BaseTamanho bt = item.getBaseTamanho();
        String base = bt.getBase().getNome() + " " + bt.getTamanho().getVolumeMl() + " ml";
        List<String> nomes = item.getAdicionais().stream().map(ia -> ia.getAdicional().getNome()).toList();
        return nomes.isEmpty() ? base : base + " + " + String.join(", ", nomes);
    }

    private PedidoResponse paraResposta(Pedido p) {
        List<ItemResponse> itens = p.getItens().stream().map(this::paraResposta).toList();
        return new PedidoResponse(p.getId(), p.getStatus(), p.getAbertoEm(), p.getPagoEm(),
                p.getFormaPagamento(), p.getValorTotal(), itens);
    }

    private ItemResponse paraResposta(ItemPedido i) {
        BaseTamanho bt = i.getBaseTamanho();
        return new ItemResponse(
                i.getId(),
                bt.getId(),
                bt.getBase().getNome(),
                bt.getTamanho().getVolumeMl(),
                i.getPrecoBaseAplicado(),
                i.getValorUnitarioAplicado(),
                i.getQuantidade(),
                i.getSubtotal(),
                descricaoItem(i),
                i.getAdicionais().stream().map(this::adicionalAplicado).toList());
    }
}
