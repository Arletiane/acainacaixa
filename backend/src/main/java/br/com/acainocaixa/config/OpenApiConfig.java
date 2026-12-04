package br.com.acainocaixa.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI acaiNoCaixaOpenApi() {
        return new OpenAPI().info(new Info()
                .title("Açaí no Caixa API")
                .version("1.0.0")
                .description("API de vendas no balcão e fechamento de caixa para açaiteria. "
                        + "Valores em reais (BRL) com 2 casas decimais. Datas em ISO 8601. "
                        + "Os preços são sempre calculados pelo servidor."));
    }

    @Bean
    public GroupedOpenApi grupoCatalogo() {
        return GroupedOpenApi.builder().group("Catálogo")
                .pathsToMatch("/api/bases/**", "/api/tamanhos/**", "/api/combinacoes/**", "/api/adicionais/**")
                .build();
    }

    @Bean
    public GroupedOpenApi grupoPedidos() {
        return GroupedOpenApi.builder().group("Pedidos")
                .pathsToMatch("/api/cardapio", "/api/pedidos/**")
                .build();
    }

    @Bean
    public GroupedOpenApi grupoCaixa() {
        return GroupedOpenApi.builder().group("Caixa")
                .pathsToMatch("/api/caixa/**", "/api/relatorios/**")
                .build();
    }
}
