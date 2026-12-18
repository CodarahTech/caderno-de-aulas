package br.codara.caderno.auth;

import java.io.IOException;
import java.util.List;

import br.codara.caderno.http.ErroApi;
import br.codara.caderno.http.LimiteCorpo;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

@Configuration
class Seguranca {
    @Bean
    BCryptPasswordEncoder bcrypt() {
        return new BCryptPasswordEncoder(10);
    }

    @Bean
    SecurityFilterChain rotas(HttpSecurity http, Sessoes sessoes, Usuarios usuarios, JsonMapper json) {
        return http
                .csrf(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .requestCache(AbstractHttpConfigurer::disable)
                .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(erro -> erro.authenticationEntryPoint((req, res, falha) -> {
                    res.setHeader("WWW-Authenticate", "Bearer");
                    ErroApi.naoAutenticado().escrever(res, json);
                }).accessDeniedHandler((req, res, falha) ->
                        new ErroApi(403, "acesso_negado", "Acesso negado.").escrever(res, json)))
                .authorizeHttpRequests(rotas -> rotas
                        .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/register",
                                "/api/auth/recuperar", "/api/auth/redefinir").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/saude").permitAll()
                        .requestMatchers("/api/**").authenticated()
                        .anyRequest().denyAll())
                .addFilterBefore(new Bearer(sessoes, usuarios, json), UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(new LimiteCorpo(json), AuthorizationFilter.class)
                .build();
    }

    private static class Bearer extends OncePerRequestFilter {
        private static final Logger LOG = LoggerFactory.getLogger(Bearer.class);
        private final JsonMapper json;
        private final Sessoes sessoes;
        private final Usuarios usuarios;

        Bearer(Sessoes sessoes, Usuarios usuarios, JsonMapper json) {
            this.json = json;
            this.sessoes = sessoes;
            this.usuarios = usuarios;
        }

        @Override
        protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain cadeia)
                throws ServletException, IOException {
            String cabecalho = req.getHeader("Authorization");
            if (cabecalho != null && cabecalho.regionMatches(true, 0, "Bearer ", 0, 7)) {
                try {
                    sessoes.identificar(cabecalho.substring(7)).filter(usuarios::existe).ifPresent(id -> {
                        var auth = UsernamePasswordAuthenticationToken.authenticated(id, null, List.of());
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    });
                } catch (DataAccessException falha) {
                    LOG.error("Falha ao consultar a sessão", falha);
                    new ErroApi(500, "erro_interno", "Não consegui concluir a operação.").escrever(res, json);
                    return;
                }
            }
            cadeia.doFilter(req, res);
        }
    }
}
