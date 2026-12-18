package br.codara.caderno.auth;

@FunctionalInterface
public interface EntregaRecuperacao {
    void enviar(String email, String token);
}
