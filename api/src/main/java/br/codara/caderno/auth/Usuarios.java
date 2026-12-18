package br.codara.caderno.auth;

import java.util.Optional;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class Usuarios {
    private final JdbcClient jdbc;

    Usuarios(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    record Usuario(String id, String email, String senhaHash) {}

    Optional<Usuario> porEmail(String email) {
        return jdbc.sql("SELECT id, email, senha_hash FROM usuarios WHERE email = ?")
                .param(email).query(Usuario.class).optional();
    }

    Optional<Usuario> porId(String id) {
        return jdbc.sql("SELECT id, email, senha_hash FROM usuarios WHERE id = ?")
                .param(id).query(Usuario.class).optional();
    }

    boolean existe(String id) {
        return jdbc.sql("SELECT id FROM usuarios WHERE id = ?").param(id).query(String.class).optional().isPresent();
    }

    Usuario porIdComTrava(String id) {
        return jdbc.sql("SELECT id, email, senha_hash FROM usuarios WHERE id = ? FOR UPDATE")
                .param(id).query(Usuario.class).optional()
                .orElseThrow(br.codara.caderno.http.ErroApi::naoAutenticado);
    }

    public void travar(String id) {
        jdbc.sql("SELECT id FROM usuarios WHERE id = ? FOR UPDATE").param(id)
                .query(String.class).optional()
                .orElseThrow(br.codara.caderno.http.ErroApi::naoAutenticado);
    }

    void inserir(Usuario usuario) {
        jdbc.sql("INSERT INTO usuarios (id, email, senha_hash) VALUES (?, ?, ?)")
                .params(usuario.id(), usuario.email(), usuario.senhaHash()).update();
    }

    void trocarSenha(String id, String hash) {
        jdbc.sql("UPDATE usuarios SET senha_hash = ? WHERE id = ?").params(hash, id).update();
    }
}
