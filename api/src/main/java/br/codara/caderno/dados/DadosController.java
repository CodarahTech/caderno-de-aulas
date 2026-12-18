package br.codara.caderno.dados;

import br.codara.caderno.alunas.Alunas;
import br.codara.caderno.aulas.Aulas;
import br.codara.caderno.ideias.Ideias;
import br.codara.caderno.pagamentos.Pagamentos;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class DadosController {
    private final Alunas alunas;
    private final Aulas aulas;
    private final Pagamentos pagamentos;
    private final Ideias ideias;

    DadosController(Alunas alunas, Aulas aulas, Pagamentos pagamentos, Ideias ideias) {
        this.alunas = alunas;
        this.aulas = aulas;
        this.pagamentos = pagamentos;
        this.ideias = ideias;
    }

    @GetMapping("/api/dados")
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Dados carregar(@AuthenticationPrincipal String dona) {
        return new Dados(alunas.listar(dona), aulas.listar(dona), pagamentos.listar(dona), ideias.listar(dona));
    }
}
