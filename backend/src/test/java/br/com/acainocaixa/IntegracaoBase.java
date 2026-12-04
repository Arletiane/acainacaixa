package br.com.acainocaixa;

import com.jayway.jsonpath.JsonPath;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.utility.DockerImageName;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Base dos testes de integração: MySQL 8 real em contêiner (Testcontainers), Flyway e Hibernate
 * reais, sem banco em memória. Requer Docker em execução na máquina que roda os testes.
 * Antes de cada teste, limpa vendas e restaura o catálogo de demonstração.
 *
 * <p>Um único MySQL atende todas as classes de teste. O Spring reaproveita a mesma aplicação entre
 * as classes (cache de contexto); com {@code @Testcontainers}/{@code @Container}, cada classe ligava
 * um MySQL novo em outra porta e desligava o anterior, e a aplicação reaproveitada continuava
 * apontando para o banco já desligado ("Connection refused"). O contêiner é removido pelo
 * Testcontainers (Ryuk) quando a JVM dos testes termina.
 */
@SpringBootTest
@AutoConfigureMockMvc
public abstract class IntegracaoBase {

    static final MySQLContainer<?> MYSQL = new MySQLContainer<>(DockerImageName.parse("mysql:8.4"))
            .withDatabaseName("acai_no_caixa")
            .withUsername("acai")
            .withPassword("acai");

    static {
        MYSQL.start();
    }

    @DynamicPropertySource
    static void configurarBanco(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> MYSQL.getJdbcUrl()
                + "?useUnicode=true&characterEncoding=UTF-8&connectionTimeZone=UTC&serverTimezone=UTC");
        registry.add("spring.datasource.username", MYSQL::getUsername);
        registry.add("spring.datasource.password", MYSQL::getPassword);
    }

    @Autowired protected MockMvc mvc;
    @Autowired protected JdbcTemplate jdbc;

    @BeforeEach
    void limparEstado() {
        jdbc.update("delete from item_adicional");
        jdbc.update("delete from item_pedido");
        jdbc.update("delete from pedido");
        // Remove registros criados pelos testes (prefixo TESTE) e restaura o catálogo de demonstração.
        jdbc.update("delete from base_tamanho where base_id in (select id from base where nome like 'TESTE%')");
        jdbc.update("delete from base where nome like 'TESTE%'");
        jdbc.update("delete from tamanho where volume_ml >= 9000");
        jdbc.update("delete from adicional where nome like 'TESTE%'");
        jdbc.update("update base_tamanho set ativo = true where ativo = false");
        jdbc.update("update base set ativo = true where ativo = false");
        jdbc.update("update tamanho set ativo = true where ativo = false");
        jdbc.update("update adicional set ativo = true where ativo = false");
        jdbc.update("update adicional set preco = 1.50 where nome = 'Granola'");
        jdbc.update("update adicional set preco = 2.00 where nome = 'Banana'");
        jdbc.update("update base_tamanho set preco = 13.00 where base_id = (select id from base where nome='Cupuaçu') "
                + "and tamanho_id = (select id from tamanho where volume_ml = 300)");
    }

    protected Long combinacaoId(String base, int volumeMl) {
        return jdbc.queryForObject("""
                select bt.id from base_tamanho bt
                join base b on b.id = bt.base_id
                join tamanho t on t.id = bt.tamanho_id
                where b.nome = ? and t.volume_ml = ?
                """, Long.class, base, volumeMl);
    }

    protected Long adicionalId(String nome) {
        return jdbc.queryForObject("select id from adicional where nome = ?", Long.class, nome);
    }

    protected long criarPedido() throws Exception {
        String corpo = mvc.perform(post("/api/pedidos"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(corpo, "$.id")).longValue();
    }

    protected ResultActions adicionarItem(long pedidoId, long combinacaoId, int quantidade, List<Long> adicionais)
            throws Exception {
        String corpo = """
                {"combinacaoId": %d, "quantidade": %d, "adicionalIds": %s}
                """.formatted(combinacaoId, quantidade, adicionais.toString());
        return mvc.perform(post("/api/pedidos/{id}/itens", pedidoId).contentType(APPLICATION_JSON).content(corpo));
    }

    protected ResultActions atualizarItem(long pedidoId, long itemId, long combinacaoId, int quantidade,
                                          List<Long> adicionais) throws Exception {
        String corpo = """
                {"combinacaoId": %d, "quantidade": %d, "adicionalIds": %s}
                """.formatted(combinacaoId, quantidade, adicionais.toString());
        return mvc.perform(put("/api/pedidos/{id}/itens/{itemId}", pedidoId, itemId)
                .contentType(APPLICATION_JSON).content(corpo));
    }

    protected ResultActions pagar(long pedidoId, String forma) throws Exception {
        return mvc.perform(post("/api/pedidos/{id}/pagamento", pedidoId)
                .contentType(APPLICATION_JSON).content("{\"formaPagamento\": \"" + forma + "\"}"));
    }

    protected ResultActions buscarPedido(long pedidoId) throws Exception {
        return mvc.perform(get("/api/pedidos/{id}", pedidoId));
    }

    protected ResultActions excluirPedido(long pedidoId) throws Exception {
        return mvc.perform(delete("/api/pedidos/{id}", pedidoId));
    }
}
