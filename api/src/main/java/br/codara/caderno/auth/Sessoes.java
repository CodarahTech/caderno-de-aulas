package br.codara.caderno.auth;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class Sessoes {
    private static final String EMISSOR = "caderno-de-aulas";
    private final Algorithm algoritmo;
    private final JWTVerifier verificador;

    Sessoes(@Value("${app.jwt-secret}") String segredo) {
        byte[] chave = segredo.getBytes(StandardCharsets.UTF_8);
        if (chave.length < 32 || segredo.isBlank()) {
            throw new IllegalArgumentException("JWT_SECRET precisa ter pelo menos 32 bytes.");
        }
        algoritmo = Algorithm.HMAC256(chave);
        verificador = JWT.require(algoritmo).withIssuer(EMISSOR)
                .withClaimPresence("sub").withClaimPresence("iat").withClaimPresence("exp").build();
    }

    record UsuarioPublico(String id, String email) {}
    record Sessao(String token, String expiraEm, UsuarioPublico user) {}

    Sessao criar(Usuarios.Usuario usuario) {
        Instant agora = Instant.now().truncatedTo(ChronoUnit.SECONDS);
        Instant expira = agora.plus(7, ChronoUnit.DAYS);
        String token = JWT.create().withIssuer(EMISSOR).withSubject(usuario.id()).withClaim("email", usuario.email())
                .withIssuedAt(agora).withExpiresAt(expira).sign(algoritmo);
        return new Sessao(token, expira.toString(), publico(usuario));
    }

    Optional<String> identificar(String token) {
        try {
            return Optional.ofNullable(verificador.verify(token).getSubject());
        } catch (JWTVerificationException erro) {
            return Optional.empty();
        }
    }

    static UsuarioPublico publico(Usuarios.Usuario usuario) {
        return new UsuarioPublico(usuario.id(), usuario.email());
    }
}
