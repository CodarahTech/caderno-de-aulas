package br.codara.caderno;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class CadernoApplication {
    public CadernoApplication(@Value("${spring.datasource.password}") String senhaBanco) {
        if (senhaBanco.isBlank()) {
            throw new IllegalArgumentException("Defina SPRING_DATASOURCE_PASSWORD pra acessar o banco.");
        }
    }
    public static void main(String[] args) {
        SpringApplication.run(CadernoApplication.class, args);
    }
}
