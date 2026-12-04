package br.com.acainocaixa.service;

import java.util.List;
import java.util.Optional;

import br.com.acainocaixa.dto.catalogo.CatalogoDtos.AdicionalRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.AdicionalResponse;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.BaseRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.BaseResponse;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.CombinacaoAtualizacaoRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.CombinacaoCriacaoRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.CombinacaoResponse;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.TamanhoRequest;
import br.com.acainocaixa.dto.catalogo.CatalogoDtos.TamanhoResponse;
import br.com.acainocaixa.exception.ErroNegocio;
import br.com.acainocaixa.model.Adicional;
import br.com.acainocaixa.model.Base;
import br.com.acainocaixa.model.BaseTamanho;
import br.com.acainocaixa.model.CategoriaAdicional;
import br.com.acainocaixa.model.Tamanho;
import br.com.acainocaixa.repository.AdicionalRepository;
import br.com.acainocaixa.repository.BaseRepository;
import br.com.acainocaixa.repository.BaseTamanhoRepository;
import br.com.acainocaixa.repository.ItemPedidoRepository;
import br.com.acainocaixa.repository.TamanhoRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Cadastro do catálogo (bases, tamanhos, combinações e adicionais).
 * Exclusão física só é permitida sem vínculo com vendas (RN08); caso contrário, a regra
 * devolve 409 sugerindo a desativação.
 */
@Service
@Transactional
public class CatalogoService {

    private static final Sort POR_NOME = Sort.by("nome");

    private final BaseRepository bases;
    private final TamanhoRepository tamanhos;
    private final BaseTamanhoRepository combinacoes;
    private final AdicionalRepository adicionais;
    private final ItemPedidoRepository itensPedido;

    public CatalogoService(BaseRepository bases, TamanhoRepository tamanhos, BaseTamanhoRepository combinacoes,
                           AdicionalRepository adicionais, ItemPedidoRepository itensPedido) {
        this.bases = bases;
        this.tamanhos = tamanhos;
        this.combinacoes = combinacoes;
        this.adicionais = adicionais;
        this.itensPedido = itensPedido;
    }

    // ================= BASES =================

    @Transactional(readOnly = true)
    public List<BaseResponse> listarBases(Boolean ativo) {
        return bases.findAll(POR_NOME).stream()
                .filter(b -> ativo == null || b.isAtivo() == ativo)
                .map(this::paraResposta)
                .toList();
    }

    @Transactional(readOnly = true)
    public BaseResponse buscarBase(Long id) {
        return paraResposta(obterBase(id));
    }

    public BaseResponse criarBase(BaseRequest req) {
        String nome = req.nome().trim();
        if (bases.existsByNome(nome)) {
            throw ErroNegocio.conflito("Já existe uma base com o nome '" + nome + "'.");
        }
        Base base = bases.save(new Base(nome, req.ativo() == null || req.ativo()));
        return paraResposta(base);
    }

    public BaseResponse atualizarBase(Long id, BaseRequest req) {
        Base base = obterBase(id);
        String nome = req.nome().trim();
        if (bases.existsByNomeAndIdNot(nome, id)) {
            throw ErroNegocio.conflito("Já existe uma base com o nome '" + nome + "'.");
        }
        base.setNome(nome);
        if (req.ativo() != null) {
            base.setAtivo(req.ativo());
        }
        return paraResposta(base);
    }

    public void excluirBase(Long id) {
        Base base = obterBase(id);
        if (itensPedido.existsUsoBase(id)) {
            throw ErroNegocio.conflito("A base '" + base.getNome()
                    + "' já aparece em pedidos e não pode ser excluída. Desative-a em vez de excluir.");
        }
        // Combinações sem venda são removidas junto com a base.
        combinacoes.deleteAll(combinacoes.findAllByBaseId(id));
        bases.delete(base);
    }

    // ================= TAMANHOS =================

    @Transactional(readOnly = true)
    public List<TamanhoResponse> listarTamanhos(Boolean ativo) {
        return tamanhos.findAll(Sort.by("volumeMl")).stream()
                .filter(t -> ativo == null || t.isAtivo() == ativo)
                .map(this::paraResposta)
                .toList();
    }

    @Transactional(readOnly = true)
    public TamanhoResponse buscarTamanho(Long id) {
        return paraResposta(obterTamanho(id));
    }

    public TamanhoResponse criarTamanho(TamanhoRequest req) {
        if (tamanhos.existsByVolumeMl(req.volumeMl())) {
            throw ErroNegocio.conflito("Já existe um tamanho de " + req.volumeMl() + " ml.");
        }
        Tamanho tamanho = tamanhos.save(new Tamanho(req.volumeMl(), req.ativo() == null || req.ativo()));
        return paraResposta(tamanho);
    }

    public TamanhoResponse atualizarTamanho(Long id, TamanhoRequest req) {
        Tamanho tamanho = obterTamanho(id);
        if (tamanhos.existsByVolumeMlAndIdNot(req.volumeMl(), id)) {
            throw ErroNegocio.conflito("Já existe um tamanho de " + req.volumeMl() + " ml.");
        }
        tamanho.setVolumeMl(req.volumeMl());
        if (req.ativo() != null) {
            tamanho.setAtivo(req.ativo());
        }
        return paraResposta(tamanho);
    }

    public void excluirTamanho(Long id) {
        Tamanho tamanho = obterTamanho(id);
        if (itensPedido.existsUsoTamanho(id)) {
            throw ErroNegocio.conflito("O tamanho de " + tamanho.getVolumeMl()
                    + " ml já aparece em pedidos e não pode ser excluído. Desative-o em vez de excluir.");
        }
        combinacoes.deleteAll(combinacoes.findAllByTamanhoId(id));
        tamanhos.delete(tamanho);
    }

    // ================= COMBINAÇÕES =================

    @Transactional(readOnly = true)
    public List<CombinacaoResponse> listarCombinacoes(Boolean ativo) {
        return combinacoes.findAllComDetalhes().stream()
                .filter(c -> ativo == null || c.isAtivo() == ativo)
                .map(this::paraResposta)
                .toList();
    }

    @Transactional(readOnly = true)
    public CombinacaoResponse buscarCombinacao(Long id) {
        return paraResposta(obterCombinacao(id));
    }

    public CombinacaoResponse criarCombinacao(CombinacaoCriacaoRequest req) {
        Base base = obterBase(req.baseId());
        Tamanho tamanho = obterTamanho(req.tamanhoId());
        if (combinacoes.existsByBaseIdAndTamanhoId(base.getId(), tamanho.getId())) {
            throw ErroNegocio.conflito("A combinação de " + base.getNome() + " com " + tamanho.getVolumeMl()
                    + " ml já está cadastrada.");
        }
        BaseTamanho bt = combinacoes.save(new BaseTamanho(base, tamanho, req.preco(),
                req.ativo() == null || req.ativo()));
        return paraResposta(obterCombinacao(bt.getId()));
    }

    /**
     * Altera preço e situação. Base e tamanho identificam a combinação e não mudam.
     * Mudança de preço não afeta itens já vendidos (RN05).
     */
    public CombinacaoResponse atualizarCombinacao(Long id, CombinacaoAtualizacaoRequest req) {
        BaseTamanho bt = obterCombinacao(id);
        bt.setPreco(req.preco());
        if (req.ativo() != null) {
            bt.setAtivo(req.ativo());
        }
        return paraResposta(bt);
    }

    public void excluirCombinacao(Long id) {
        BaseTamanho bt = obterCombinacao(id);
        if (itensPedido.existsUsoCombinacao(id)) {
            throw ErroNegocio.conflito("Esta combinação já aparece em pedidos e não pode ser excluída. "
                    + "Desative-a em vez de excluir.");
        }
        combinacoes.delete(bt);
    }

    // ================= ADICIONAIS =================

    @Transactional(readOnly = true)
    public List<AdicionalResponse> listarAdicionais(CategoriaAdicional categoria, Boolean ativo) {
        return adicionais.findAll(POR_NOME).stream()
                .filter(a -> categoria == null || a.getCategoria() == categoria)
                .filter(a -> ativo == null || a.isAtivo() == ativo)
                .map(this::paraResposta)
                .toList();
    }

    @Transactional(readOnly = true)
    public AdicionalResponse buscarAdicional(Long id) {
        return paraResposta(obterAdicional(id));
    }

    public AdicionalResponse criarAdicional(AdicionalRequest req) {
        String nome = req.nome().trim();
        if (adicionais.existsByNome(nome)) {
            throw ErroNegocio.conflito("Já existe um adicional com o nome '" + nome + "'.");
        }
        Adicional adicional = adicionais.save(new Adicional(nome, req.categoria(), req.preco(),
                req.ativo() == null || req.ativo()));
        return paraResposta(adicional);
    }

    public AdicionalResponse atualizarAdicional(Long id, AdicionalRequest req) {
        Adicional adicional = obterAdicional(id);
        String nome = req.nome().trim();
        if (adicionais.existsByNomeAndIdNot(nome, id)) {
            throw ErroNegocio.conflito("Já existe um adicional com o nome '" + nome + "'.");
        }
        adicional.setNome(nome);
        adicional.setCategoria(req.categoria());
        adicional.setPreco(req.preco());
        if (req.ativo() != null) {
            adicional.setAtivo(req.ativo());
        }
        return paraResposta(adicional);
    }

    public void excluirAdicional(Long id) {
        Adicional adicional = obterAdicional(id);
        if (itensPedido.existsUsoAdicional(id)) {
            throw ErroNegocio.conflito("O adicional '" + adicional.getNome()
                    + "' já aparece em pedidos e não pode ser excluído. Desative-o em vez de excluir.");
        }
        adicionais.delete(adicional);
    }

    // ================= Auxiliares =================

    private Base obterBase(Long id) {
        return bases.findById(id).orElseThrow(() -> ErroNegocio.naoEncontrado("Base não encontrada: " + id + "."));
    }

    private Tamanho obterTamanho(Long id) {
        return tamanhos.findById(id)
                .orElseThrow(() -> ErroNegocio.naoEncontrado("Tamanho não encontrado: " + id + "."));
    }

    private BaseTamanho obterCombinacao(Long id) {
        Optional<BaseTamanho> bt = combinacoes.findComDetalhes(id);
        return bt.orElseThrow(() -> ErroNegocio.naoEncontrado("Combinação não encontrada: " + id + "."));
    }

    private Adicional obterAdicional(Long id) {
        return adicionais.findById(id)
                .orElseThrow(() -> ErroNegocio.naoEncontrado("Adicional não encontrado: " + id + "."));
    }

    private BaseResponse paraResposta(Base b) {
        return new BaseResponse(b.getId(), b.getNome(), b.isAtivo());
    }

    private TamanhoResponse paraResposta(Tamanho t) {
        return new TamanhoResponse(t.getId(), t.getVolumeMl(), t.isAtivo());
    }

    private CombinacaoResponse paraResposta(BaseTamanho bt) {
        return new CombinacaoResponse(bt.getId(), bt.getBase().getId(), bt.getBase().getNome(),
                bt.getTamanho().getId(), bt.getTamanho().getVolumeMl(), bt.getPreco(), bt.isAtivo());
    }

    private AdicionalResponse paraResposta(Adicional a) {
        return new AdicionalResponse(a.getId(), a.getNome(), a.getCategoria(), a.getPreco(), a.isAtivo());
    }
}
