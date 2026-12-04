package br.com.acainocaixa;

import org.springframework.boot.SpringApplication;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * Sobe a aplicação com um MySQL 8 real em contêiner (Testcontainers), sem instalar o MySQL:
 * <pre>mvnw spring-boot:test-run</pre>
 * Requer Docker em execução. Os dados são descartados ao encerrar.
 * Para banco persistente, use o docker-compose.yml ou DB_URL.
 */
public class AcaiNoCaixaLocal {

    public static void main(String[] args) {
        MySQLContainer<?> mysql = new MySQLContainer<>(DockerImageName.parse("mysql:8.4"))
                .withDatabaseName("acai_no_caixa")
                .withUsername("acai")
                .withPassword("acai");
        mysql.start();

        System.setProperty("DB_URL", mysql.getJdbcUrl()
                + "?useUnicode=true&characterEncoding=UTF-8&connectionTimeZone=UTC&serverTimezone=UTC");
        System.setProperty("DB_USER", mysql.getUsername());
        System.setProperty("DB_PASSWORD", mysql.getPassword());
        Runtime.getRuntime().addShutdownHook(new Thread(mysql::stop));

        SpringApplication.from(AcaiNoCaixaApplication::main).run(args);
    }
}
