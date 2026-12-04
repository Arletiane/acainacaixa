package br.com.acainocaixa;

import static org.hamcrest.Matchers.contains;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;

/**
 * Critérios 6 e 7 da proposta e os cenários 8 e 9 da seção de testes: fechamento de caixa.
 * Pedidos são pagos agora (horário real), por isso os intervalos são calculados a partir de hoje.
 */
class CaixaIntegracaoTest extends IntegracaoBase {

    private void venda(String forma, long... adicionais) throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 1,
                java.util.Arrays.stream(adicionais).boxed().toList()).andExpect(status().isCreated());
        pagar(pedido, forma).andExpect(status().isOk());
    }

    @Test
    void fechamentoDoDiaSomaPorFormaIgualAoTotalECadaPedidoContaUmaVez() throws Exception {
        long banana = adicionalId("Banana");
        long granola = adicionalId("Granola");

        // Pedido com vários itens e adicionais conta uma única vez.
        long multi = criarPedido();
        adicionarItem(multi, combinacaoId("Açaí", 500), 2, List.of(banana, granola)).andExpect(status().isCreated());
        adicionarItem(multi, combinacaoId("Cupuaçu", 300), 1, List.of(adicionalId("Leite condensado")))
                .andExpect(status().isCreated());
        pagar(multi, "PIX").andExpect(status().isOk());

        venda("DINHEIRO");
        venda("CARTAO");

        // Pedido aberto não entra no faturamento.
        long aberto = criarPedido();
        adicionarItem(aberto, combinacaoId("Açaí", 700), 1, List.of()).andExpect(status().isCreated());

        String hoje = java.time.LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo")).toString();

        mvc.perform(get("/api/caixa/fechamento").param("data", hoje))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantidadePedidosPagos").value(3))
                // PIX 54,50 (multi) + DINHEIRO 16,00 + CARTAO 16,00 = 86,50; o pedido aberto não entra
                .andExpect(jsonPath("$.totalArrecadado").value(86.50))
                // O filtro [?(...)] devolve uma lista; compara com Hamcrest, porque value(List.of(...))
                // tenta converter a lista do JsonPath para o tipo de List.of e recebe null.
                .andExpect(jsonPath("$.porFormaPagamento[?(@.formaPagamento=='PIX')].valor", contains(54.5)))
                .andExpect(jsonPath("$.porFormaPagamento[?(@.formaPagamento=='PIX')].quantidadePedidos", contains(1)))
                .andExpect(jsonPath("$.porFormaPagamento[?(@.formaPagamento=='DINHEIRO')].quantidadePedidos", contains(1)));
    }

    @Test
    void formaSemVendaAparecesComZeroEPeriodoSemVendasRetornaTotaisZerados() throws Exception {
        mvc.perform(get("/api/caixa/fechamento").param("inicio", "2000-01-01T00:00").param("fim", "2000-01-02T00:00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalArrecadado").value(0.0))
                .andExpect(jsonPath("$.quantidadePedidosPagos").value(0))
                .andExpect(jsonPath("$.porFormaPagamento.length()").value(3))
                .andExpect(jsonPath("$.porFormaPagamento[?(@.formaPagamento=='CARTAO')].valor", contains(0.0)));
    }

    @Test
    void intervaloInvertidoRetornaBadRequest() throws Exception {
        mvc.perform(get("/api/caixa/fechamento").param("inicio", "2026-12-04T00:00").param("fim", "2026-12-03T00:00"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/relatorios/faturamento").param("dataInicial", "2026-12-04").param("dataFinal", "2026-12-03"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void relatorioIncluiTodoOUltimoDia() throws Exception {
        venda("PIX");
        String hoje = java.time.LocalDate.now(java.time.ZoneId.of("America/Sao_Paulo")).toString();
        mvc.perform(get("/api/relatorios/faturamento").param("dataInicial", hoje).param("dataFinal", hoje))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantidadePedidosPagos").value(1))
                .andExpect(jsonPath("$.totalArrecadado").value(16.00));
    }
}
