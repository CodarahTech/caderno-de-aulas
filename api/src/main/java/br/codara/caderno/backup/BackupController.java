package br.codara.caderno.backup;

import br.codara.caderno.http.Entrada;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

@RestController
class BackupController {
    private final Backup backup;

    BackupController(Backup backup) {
        this.backup = backup;
    }

    @PostMapping("/api/backup/importar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void importar(@AuthenticationPrincipal String dona, @RequestBody JsonNode json) {
        backup.importar(dona, new Entrada(json));
    }
}
