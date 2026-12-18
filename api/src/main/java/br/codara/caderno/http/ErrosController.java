package br.codara.caderno.http;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
class ErrosController {
    private static final Logger LOG = LoggerFactory.getLogger(ErrosController.class);

    @ExceptionHandler(ErroApi.class)
    ResponseEntity<Map<String, ?>> erro(ErroApi erro) {
        return ResponseEntity.status(erro.status()).body(erro.corpo());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Map<String, ?>> jsonInvalido() {
        return erro(new ErroApi(400, "corpo_invalido", "Envie um JSON válido."));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Map<String, ?>> inesperado(Exception falha) {
        if (falha instanceof ErrorResponse resposta && resposta.getStatusCode().is4xxClientError()) {
            int status = resposta.getStatusCode().value();
            return erro(new ErroApi(status, status == 404 ? "nao_encontrado" : "requisicao_invalida",
                    status == 404 ? "Recurso não encontrado." : "Requisição inválida."));
        }
        // Detalhes do SQL podem trazer dados da conta.
        LOG.error("Falha ao processar a requisição", falha);
        return erro(new ErroApi(500, "erro_interno", "Não consegui concluir a operação."));
    }
}
