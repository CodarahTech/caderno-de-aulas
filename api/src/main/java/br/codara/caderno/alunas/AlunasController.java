package br.codara.caderno.alunas;

import java.util.Map;

import br.codara.caderno.http.Entrada;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/alunas")
class AlunasController {
    private final Alunas alunas;

    AlunasController(Alunas alunas) {
        this.alunas = alunas;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, String> criar(@AuthenticationPrincipal String dona, @RequestBody JsonNode json) {
        return Map.of("id", alunas.criar(dona, new Entrada(json)));
    }

    @PutMapping("/{id}")
    Map<String, String> editar(@AuthenticationPrincipal String dona, @PathVariable String id, @RequestBody JsonNode json) {
        return Map.of("id", alunas.editar(dona, Entrada.id("id", id), new Entrada(json)));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remover(@AuthenticationPrincipal String dona, @PathVariable String id) {
        alunas.remover(dona, Entrada.id("id", id));
    }
}
