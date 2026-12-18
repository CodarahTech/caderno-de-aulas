package br.codara.caderno.auth;

import br.codara.caderno.http.Entrada;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/auth")
class AuthController {
    private final Autenticacao auth;

    AuthController(Autenticacao auth) {
        this.auth = auth;
    }

    @PostMapping("/login")
    Sessoes.Sessao entrar(@RequestBody JsonNode json) {
        var entrada = new Entrada(json);
        return auth.entrar(entrada.texto("email"), entrada.texto("senha"));
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    Sessoes.Sessao cadastrar(@RequestBody JsonNode json) {
        var entrada = new Entrada(json);
        return auth.cadastrar(entrada.texto("email"), entrada.texto("senha"));
    }

    @GetMapping("/me")
    Sessoes.UsuarioPublico conta(@AuthenticationPrincipal String id) {
        return auth.conta(id);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void sair() {
    }

    @PutMapping("/senha")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void trocarSenha(@AuthenticationPrincipal String id, @RequestBody JsonNode json) {
        auth.trocarSenha(id, new Entrada(json).texto("senha_nova"));
    }

    @PostMapping("/recuperar")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void recuperar(@RequestBody JsonNode json) {
        auth.recuperar(textoOuVazio(json, "email"));
    }

    @PostMapping("/redefinir")
    Sessoes.Sessao redefinir(@RequestBody JsonNode json) {
        var entrada = new Entrada(json);
        return auth.redefinir(textoOuVazio(json, "token"), entrada.texto("senha_nova"));
    }

    private static String textoOuVazio(JsonNode json, String chave) {
        JsonNode campo = json.path(chave);
        return campo.isString() ? campo.stringValue() : "";
    }
}
