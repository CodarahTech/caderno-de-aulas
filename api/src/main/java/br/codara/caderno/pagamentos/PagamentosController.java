package br.codara.caderno.pagamentos;

import br.codara.caderno.http.Entrada;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api/pagamentos")
class PagamentosController {
    private final Pagamentos pagamentos;

    PagamentosController(Pagamentos pagamentos) {
        this.pagamentos = pagamentos;
    }

    @PutMapping("/{alunaId}/{mes}")
    Pagamentos.Pagamento gravar(@AuthenticationPrincipal String dona, @PathVariable String alunaId,
            @PathVariable String mes, @RequestBody JsonNode json) {
        return pagamentos.gravar(dona, Entrada.id("aluna_id", alunaId), Entrada.mes(mes), new Entrada(json));
    }

    @DeleteMapping("/{alunaId}/{mes}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void remover(@AuthenticationPrincipal String dona, @PathVariable String alunaId, @PathVariable String mes) {
        pagamentos.remover(dona, Entrada.id("aluna_id", alunaId), Entrada.mes(mes));
    }
}
