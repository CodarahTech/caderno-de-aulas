package br.codara.caderno.aulas;

import br.codara.caderno.http.Entrada;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/aulas")
class AulasController {
    private final Aulas aulas;

    AulasController(Aulas aulas) {
        this.aulas = aulas;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Aulas.Aula criar(@AuthenticationPrincipal String dona, @RequestBody JsonNode json) {
        return aulas.criar(dona, new Entrada(json));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remover(@AuthenticationPrincipal String dona, @PathVariable String id) {
        aulas.remover(dona, Entrada.id("id", id));
    }
}
