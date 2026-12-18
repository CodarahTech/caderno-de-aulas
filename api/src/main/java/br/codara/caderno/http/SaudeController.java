package br.codara.caderno.http;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class SaudeController {
    @GetMapping("/api/saude")
    Map<String, String> saude() {
        return Map.of("status", "ok");
    }
}
