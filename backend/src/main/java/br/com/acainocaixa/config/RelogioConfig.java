package br.com.acainocaixa.config;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Fuso da loja (America/Sao_Paulo por padrão) e relógio injetável para testes. */
@Configuration
public class RelogioConfig {

    @Bean
    public ZoneId fusoLoja(@Value("${app.fuso:America/Sao_Paulo}") String fuso) {
        return ZoneId.of(fuso);
    }

    @Bean
    public Clock relogio(ZoneId fusoLoja) {
        return Clock.system(fusoLoja);
    }
}
