package br.codara.caderno.http;

import java.io.IOException;
import java.util.Map;

import jakarta.servlet.http.HttpServletResponse;
import tools.jackson.databind.json.JsonMapper;

public class ErroApi extends RuntimeException {
    private final int status;
    private final String code;
    private final Map<String, String> campos;

    public ErroApi(int status, String code, String message) {
        this(status, code, message, Map.of());
    }

    private ErroApi(int status, String code, String message, Map<String, String> campos) {
        super(message);
        this.status = status;
        this.code = code;
        this.campos = campos;
    }

    public int status() {
        return status;
    }

    public Map<String, ?> corpo() {
        return campos.isEmpty() ? Map.of("code", code, "message", getMessage())
                : Map.of("code", code, "message", getMessage(), "campos", campos);
    }

    public void escrever(HttpServletResponse resposta, JsonMapper json) throws IOException {
        resposta.setStatus(status);
        resposta.setContentType("application/json");
        json.writeValue(resposta.getOutputStream(), corpo());
    }

    public static ErroApi campo(String campo, String mensagem) {
        return new ErroApi(422, "validacao", "Confira os dados informados.", Map.of(campo, mensagem));
    }

    public static ErroApi naoAutenticado() {
        return new ErroApi(401, "nao_autenticado", "Sessão inválida ou expirada.");
    }

    public static ErroApi naoEncontrado(String mensagem) {
        return new ErroApi(404, "nao_encontrado", mensagem);
    }
}
