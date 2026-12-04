package br.com.acainocaixa.service;

import java.util.List;

import br.com.acainocaixa.dto.pedido.PedidoDtos.CardapioAdicional;
import br.com.acainocaixa.dto.pedido.PedidoDtos.CardapioCombinacao;
import br.com.acainocaixa.dto.pedido.PedidoDtos.CardapioResponse;
import br.com.acainocaixa.model.Adicional;
import br.com.acainocaixa.model.BaseTamanho;
import br.com.acainocaixa.model.CategoriaAdicional;
import br.com.acainocaixa.repository.AdicionalRepository;
import br.com.acainocaixa.repository.BaseTamanhoRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Cardápio do balcão: só itens ativos (base, tamanho, combinação e adicional). */
@Service
@Transactional(readOnly = true)
public class CardapioService {

    private final BaseTamanhoRepository combinacoes;
    private final AdicionalRepository adicionais;

    public CardapioService(BaseTamanhoRepository combinacoes, AdicionalRepository adicionais) {
        this.combinacoes = combinacoes;
        this.adicionais = adicionais;
    }

    public CardapioResponse obter() {
        List<BaseTamanho> ativas = combinacoes.findAllComDetalhes().stream()
                .filter(c -> c.isAtivo() && c.getBase().isAtivo() && c.getTamanho().isAtivo())
                .toList();

        List<String> bases = ativas.stream().map(c -> c.getBase().getNome()).distinct().toList();
        List<Integer> tamanhos = ativas.stream().map(c -> c.getTamanho().getVolumeMl()).distinct().sorted().toList();
        List<CardapioCombinacao> combos = ativas.stream()
                .map(c -> new CardapioCombinacao(c.getId(), c.getBase().getNome(), c.getTamanho().getVolumeMl(),
                        CalculadoraPreco.escalar(c.getPreco())))
                .toList();

        List<Adicional> ativos = adicionais.findAll(Sort.by("nome")).stream().filter(Adicional::isAtivo).toList();

        return new CardapioResponse(
                bases,
                tamanhos,
                combos,
                porCategoria(ativos, CategoriaAdicional.FRUTA),
                porCategoria(ativos, CategoriaAdicional.CALDA),
                porCategoria(ativos, CategoriaAdicional.ACOMPANHAMENTO));
    }

    private List<CardapioAdicional> porCategoria(List<Adicional> ativos, CategoriaAdicional categoria) {
        return ativos.stream()
                .filter(a -> a.getCategoria() == categoria)
                .map(a -> new CardapioAdicional(a.getId(), a.getNome(), CalculadoraPreco.escalar(a.getPreco())))
                .toList();
    }
}
