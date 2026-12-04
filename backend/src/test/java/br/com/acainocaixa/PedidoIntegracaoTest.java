package br.com.acainocaixa;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import br.com.acainocaixa.dto.pedido.PedidoDtos.PagamentoRequest;
import br.com.acainocaixa.exception.ErroNegocio;
import br.com.acainocaixa.model.FormaPagamento;
import br.com.acainocaixa.service.PedidoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;

/**
 * Critérios 2, 4 e 5 da proposta e os cenários 3, 4, 6, 7, 9 e 10 da seção de testes.
 */
class PedidoIntegracaoTest extends IntegracaoBase {

    @Autowired
    private PedidoService pedidos;

    @Test
    void exemploObrigatorioDuasUnidadesTrintaENoveReais() throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 2,
                List.of(adicionalId("Banana"), adicionalId("Granola")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.itens[0].valorUnitarioAplicado").value(19.50))
                .andExpect(jsonPath("$.itens[0].subtotal").value(39.00))
                .andExpect(jsonPath("$.valorTotal").value(39.00));
    }

    @Test
    void doisItensComPersonalizacoesDiferentesOcupamLinhasDistintasETotalDoBackend() throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 2, List.of(adicionalId("Banana"), adicionalId("Granola")))
                .andExpect(status().isCreated());
        adicionarItem(pedido, combinacaoId("Cupuaçu", 300), 1, List.of(adicionalId("Leite condensado")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.itens.length()").value(2))
                .andExpect(jsonPath("$.valorTotal").value(54.50));
    }

    @Test
    void itemIdenticoSomaQuantidadeNaMesmaLinha() throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 1, List.of(adicionalId("Banana")));
        adicionarItem(pedido, combinacaoId("Açaí", 500), 2, List.of(adicionalId("Banana")))
                .andExpect(jsonPath("$.itens.length()").value(1))
                .andExpect(jsonPath("$.itens[0].quantidade").value(3))
                // 3 unidades × (Açaí 500 ml R$ 16,00 + Banana R$ 2,00) = R$ 54,00
                .andExpect(jsonPath("$.valorTotal").value(54.00));
    }

    @Test
    void quantidadeZeroRetornaBadRequestComCampos() throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 0, List.of())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos[0].campo").value("quantidade"));
    }

    @Test
    void pedidoInexistenteRetornaNotFound() throws Exception {
        mvc.perform(post("/api/pedidos/{id}/pagamento", 999_999).contentType(APPLICATION_JSON)
                        .content("{\"formaPagamento\": \"PIX\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void itemDeOutroPedidoRetornaNotFound() throws Exception {
        long pedidoA = criarPedido();
        long pedidoB = criarPedido();
        String corpoA = adicionarItem(pedidoA, combinacaoId("Açaí", 500), 1, List.of())
                .andReturn().getResponse().getContentAsString();
        long itemA = ((Number) com.jayway.jsonpath.JsonPath.read(corpoA, "$.itens[0].id")).longValue();

        atualizarItem(pedidoB, itemA, combinacaoId("Açaí", 500), 2, List.of())
                .andExpect(status().isNotFound());
    }

    @Test
    void pedidoVazioNaoPodeSerFinalizado() throws Exception {
        long pedido = criarPedido();
        pagar(pedido, "PIX").andExpect(status().isUnprocessableEntity());
    }

    @Test
    void pagarDeNovoRetornaConflitoEPreservaPagamentoOriginal() throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 1, List.of()).andExpect(status().isCreated());
        pagar(pedido, "PIX").andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PAGO"));

        pagar(pedido, "DINHEIRO").andExpect(status().isConflict());
        buscarPedido(pedido).andExpect(jsonPath("$.formaPagamento").value("PIX"));
    }

    @Test
    void incluirItemEmPedidoPagoRetornaConflito() throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 1, List.of()).andExpect(status().isCreated());
        pagar(pedido, "CARTAO").andExpect(status().isOk());

        adicionarItem(pedido, combinacaoId("Açaí", 700), 1, List.of()).andExpect(status().isConflict());
    }

    @Test
    void excluirPedidoAbertoFuncionaEPedidoPagoRetornaConflito() throws Exception {
        long aberto = criarPedido();
        excluirPedido(aberto).andExpect(status().isNoContent());
        buscarPedido(aberto).andExpect(status().isNotFound());

        long pago = criarPedido();
        adicionarItem(pago, combinacaoId("Açaí", 500), 1, List.of()).andExpect(status().isCreated());
        pagar(pago, "PIX").andExpect(status().isOk());
        excluirPedido(pago).andExpect(status().isConflict());
    }

    @Test
    void alterarPrecoDaGranolaNaoMudaPedidoPago() throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 2, List.of(adicionalId("Banana"), adicionalId("Granola")))
                .andExpect(status().isCreated());
        pagar(pedido, "PIX").andExpect(status().isOk());

        mvc.perform(put("/api/adicionais/{id}", adicionalId("Granola")).contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"Granola\", \"categoria\": \"ACOMPANHAMENTO\", \"preco\": 9.99}"))
                .andExpect(status().isOk());

        buscarPedido(pedido)
                .andExpect(jsonPath("$.valorTotal").value(39.00))
                .andExpect(jsonPath("$.itens[0].valorUnitarioAplicado").value(19.50));
    }

    @Test
    void alterarSomenteQuantidadePreservaPrecosRegistrados() throws Exception {
        long pedido = criarPedido();
        String corpo = adicionarItem(pedido, combinacaoId("Açaí", 500), 1, List.of(adicionalId("Granola")))
                .andReturn().getResponse().getContentAsString();
        long item = ((Number) com.jayway.jsonpath.JsonPath.read(corpo, "$.itens[0].id")).longValue();

        mvc.perform(put("/api/adicionais/{id}", adicionalId("Granola")).contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"Granola\", \"categoria\": \"ACOMPANHAMENTO\", \"preco\": 9.99}"))
                .andExpect(status().isOk());

        atualizarItem(pedido, item, combinacaoId("Açaí", 500), 3, List.of(adicionalId("Granola")))
                .andExpect(jsonPath("$.itens[0].valorUnitarioAplicado").value(17.50))
                .andExpect(jsonPath("$.valorTotal").value(52.50));
    }

    @Test
    void adicionalInativoEmItemNovoRetornaRegraDeNegocio() throws Exception {
        long pedido = criarPedido();
        mvc.perform(put("/api/adicionais/{id}", adicionalId("Mel")).contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"Mel\", \"categoria\": \"CALDA\", \"preco\": 2.00, \"ativo\": false}"))
                .andExpect(status().isOk());
        adicionarItem(pedido, combinacaoId("Açaí", 500), 1, List.of(adicionalId("Mel")))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void mesmoAdicionalDuasVezesNoItemRetornaBadRequest() throws Exception {
        long pedido = criarPedido();
        long banana = adicionalId("Banana");
        adicionarItem(pedido, combinacaoId("Açaí", 500), 1, List.of(banana, banana))
                .andExpect(status().isBadRequest());
    }

    @Test
    void simulacaoNaoGravaNada() throws Exception {
        mvc.perform(post("/api/pedidos/simular-item").contentType(APPLICATION_JSON)
                        .content("{\"combinacaoId\": %d, \"quantidade\": 2, \"adicionalIds\": [%d, %d]}"
                                .formatted(combinacaoId("Açaí", 500), adicionalId("Banana"), adicionalId("Granola"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valorUnitario").value(19.50))
                .andExpect(jsonPath("$.subtotal").value(39.00));
        assertThat(jdbc.queryForObject("select count(*) from pedido", Integer.class)).isZero();
    }

    /**
     * Cenário 10: dois pagamentos simultâneos do mesmo pedido. Apenas um pode passar;
     * o outro recebe conflito e o pagamento original é preservado.
     */
    @Test
    void pagamentoSimultaneoDoMesmoPedidoSoAceitaUmaConfirmacao() throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 1, List.of()).andExpect(status().isCreated());

        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch partida = new CountDownLatch(1);
        try {
            Future<?> a = executor.submit(() -> confirmarAguardandoPartida(pedido, FormaPagamento.PIX, partida));
            Future<?> b = executor.submit(() -> confirmarAguardandoPartida(pedido, FormaPagamento.DINHEIRO, partida));
            partida.countDown();
            List<Object> resultados = List.of(resultado(a), resultado(b));

            long sucessos = resultados.stream().filter(r -> r == HttpStatus.OK).count();
            long conflitos = resultados.stream().filter(r -> r == HttpStatus.CONFLICT).count();
            assertThat(sucessos).isEqualTo(1);
            assertThat(conflitos).isEqualTo(1);
        } finally {
            executor.shutdownNow();
            executor.awaitTermination(10, TimeUnit.SECONDS);
        }
        assertThat(jdbc.queryForObject("select status from pedido where id = ?", String.class, pedido)).isEqualTo("PAGO");
    }

    private HttpStatus confirmarAguardandoPartida(long pedido, FormaPagamento forma, CountDownLatch partida)
            throws InterruptedException {
        partida.await();
        try {
            pedidos.pagar(pedido, new PagamentoRequest(forma));
            return HttpStatus.OK;
        } catch (ErroNegocio ex) {
            return ex.getStatus();
        }
    }

    private static Object resultado(Future<?> f) throws Exception {
        return f.get(20, TimeUnit.SECONDS);
    }
}
