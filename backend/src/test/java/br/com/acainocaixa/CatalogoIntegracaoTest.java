package br.com.acainocaixa;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;

/** Critérios 1 e 3 da proposta: catálogo, CRUD, unicidade, desativação e vínculos com vendas. */
class CatalogoIntegracaoTest extends IntegracaoBase {

    @Test
    void dadosIniciaisDemonstracaoBasesTamanhosEAdicionais() throws Exception {
        mvc.perform(get("/api/bases")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].nome").value(org.hamcrest.Matchers.hasItems("Açaí", "Cupuaçu")));
        mvc.perform(get("/api/tamanhos")).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].volumeMl").value(org.hamcrest.Matchers.hasItems(300, 500, 700)));
        mvc.perform(get("/api/adicionais").param("categoria", "FRUTA"))
                .andExpect(jsonPath("$[*].nome").value(org.hamcrest.Matchers.hasItems("Banana", "Morango", "Kiwi")));
        mvc.perform(get("/api/adicionais").param("categoria", "CALDA"))
                .andExpect(jsonPath("$[*].nome").value(org.hamcrest.Matchers.hasItems("Mel")));
        mvc.perform(get("/api/adicionais").param("categoria", "ACOMPANHAMENTO"))
                .andExpect(jsonPath("$[*].nome").value(org.hamcrest.Matchers.hasItems("Granola", "Paçoca")));
    }

    @Test
    void criarConsultarAlterarEExcluirBaseSemVenda() throws Exception {
        String criado = mvc.perform(post("/api/bases").contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"TESTE Maracujá\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ativo").value(true))
                .andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(com.jayway.jsonpath.JsonPath.read(criado, "$.id").toString());

        mvc.perform(get("/api/bases/{id}", id)).andExpect(status().isOk());
        mvc.perform(put("/api/bases/{id}", id).contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"TESTE Maracujá 2\", \"ativo\": false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ativo").value(false));
        mvc.perform(delete("/api/bases/{id}", id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/bases/{id}", id)).andExpect(status().isNotFound());
    }

    @Test
    void nomeRepetidoRetornaConflito() throws Exception {
        mvc.perform(post("/api/adicionais").contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"Banana\", \"categoria\": \"FRUTA\", \"preco\": 2.00}"))
                .andExpect(status().isConflict());
    }

    @Test
    void combinacaoDuplicadaRetornaConflito() throws Exception {
        long acai = jdbc.queryForObject("select id from base where nome='Açaí'", Long.class);
        long tamanho500 = jdbc.queryForObject("select id from tamanho where volume_ml=500", Long.class);
        mvc.perform(post("/api/combinacoes").contentType(APPLICATION_JSON)
                        .content("{\"baseId\": %d, \"tamanhoId\": %d, \"preco\": 10.00}".formatted(acai, tamanho500)))
                .andExpect(status().isConflict());
    }

    @Test
    void precoNegativoRetornaBadRequestComCampo() throws Exception {
        mvc.perform(post("/api/adicionais").contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"TESTE Negativo\", \"categoria\": \"CALDA\", \"preco\": -1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos[0].campo").value("preco"));
    }

    @Test
    void excluirAdicionalJaVendidoRetornaConflitoComSugestaoDeDesativar() throws Exception {
        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 1, java.util.List.of(adicionalId("Banana"))).andExpect(status().isCreated());

        mvc.perform(delete("/api/adicionais/{id}", adicionalId("Banana")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem").value(org.hamcrest.Matchers.containsString("Desative")));
    }

    @Test
    void desativarAdicionalImpedeNovoItemComRegraDeNegocio() throws Exception {
        long id = adicionalId("Banana");
        mvc.perform(put("/api/adicionais/{id}", id).contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"Banana\", \"categoria\": \"FRUTA\", \"preco\": 2.00, \"ativo\": false}"))
                .andExpect(status().isOk());

        long pedido = criarPedido();
        adicionarItem(pedido, combinacaoId("Açaí", 500), 1, java.util.List.of(id))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void desativarCombinacaoRetiraDoCardapio() throws Exception {
        long id = combinacaoId("Cupuaçu", 300);
        mvc.perform(put("/api/combinacoes/{id}", id).contentType(APPLICATION_JSON)
                        .content("{\"preco\": 13.00, \"ativo\": false}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/cardapio"))
                .andExpect(jsonPath("$.combinacoes[?(@.combinacaoId == %d)]".formatted(id)).isEmpty());
    }

    @Test
    void combinacaoEAdicionalCriadosEExcluidosSemVenda() throws Exception {
        String base = mvc.perform(post("/api/bases").contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"TESTE Graviola\"}"))
                .andReturn().getResponse().getContentAsString();
        String tamanho = mvc.perform(post("/api/tamanhos").contentType(APPLICATION_JSON)
                        .content("{\"volumeMl\": 9001}"))
                .andReturn().getResponse().getContentAsString();
        long baseId = Long.parseLong(com.jayway.jsonpath.JsonPath.read(base, "$.id").toString());
        long tamanhoId = Long.parseLong(com.jayway.jsonpath.JsonPath.read(tamanho, "$.id").toString());

        String comb = mvc.perform(post("/api/combinacoes").contentType(APPLICATION_JSON)
                        .content("{\"baseId\": %d, \"tamanhoId\": %d, \"preco\": 9.90}".formatted(baseId, tamanhoId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long combId = Long.parseLong(com.jayway.jsonpath.JsonPath.read(comb, "$.id").toString());
        mvc.perform(delete("/api/combinacoes/{id}", combId)).andExpect(status().isNoContent());

        mvc.perform(post("/api/adicionais").contentType(APPLICATION_JSON)
                        .content("{\"nome\": \"TESTE Cacau\", \"categoria\": \"CALDA\", \"preco\": 1.00}"))
                .andExpect(status().isCreated());
    }
}
