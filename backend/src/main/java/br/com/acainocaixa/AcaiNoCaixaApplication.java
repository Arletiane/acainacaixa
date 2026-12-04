package br.com.acainocaixa;

import java.util.TimeZone;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class AcaiNoCaixaApplication {

    public static void main(String[] args) {
        // Fuso da aplicação; o JDBC usa UTC (ver application.yml).
        TimeZone.setDefault(TimeZone.getTimeZone("America/Sao_Paulo"));
        SpringApplication.run(AcaiNoCaixaApplication.class, args);
    }
}
