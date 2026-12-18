package br.codara.caderno.ideias;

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
@RequestMapping("/api/ideias")
class IdeiasController {
    private final Ideias ideias;

    IdeiasController(Ideias ideias) {
        this.ideias = ideias;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    Ideias.Ideia criar(@AuthenticationPrincipal String dona, @RequestBody JsonNode json) {
        return ideias.criar(dona, new Entrada(json));
    }

    @PutMapping("/{id}")
    Ideias.Ideia editar(@AuthenticationPrincipal String dona, @PathVariable String id, @RequestBody JsonNode json) {
        return ideias.editar(dona, Entrada.id("id", id), new Entrada(json));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remover(@AuthenticationPrincipal String dona, @PathVariable String id) {
        ideias.remover(dona, Entrada.id("id", id));
    }
}
