package br.codara.caderno;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayInputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;

import br.codara.caderno.auth.EntregaRecuperacao;
import com.auth0.jwt.JWT;
import com.auth0.jwt.algorithms.Algorithm;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.mysql.MySQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class ApiTest {
    private static final MySQLContainer MYSQL = new MySQLContainer("mysql:8.4")
            .withDatabaseName("caderno").withUsername("caderno").withPassword("caderno");
    private static final HttpClient HTTP = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(5)).build();
    private static final String ANA = "ana@caderno.test";
    private static final String BIA = "bia@caderno.test";
    private static final String ALUNA_BIA = "b1000000-0000-4000-8000-000000000001";
    private static final String AULA_BIA = "b1200000-0000-4000-8000-000000000001";
    private static final String IDEIA_BIA = "b1300000-0000-4000-8000-000000000001";
    private static final String SENHA = "Demo@2026";
    private static final String CHAVE_TESTE = "caderno-chave-exclusiva-da-suite-de-testes";

    @LocalServerPort
    int porta;

    @Autowired
    JsonMapper json;

    @Autowired
    JdbcClient jdbc;

    @Autowired
    CaixaDeTeste caixa;

    @TestConfiguration
    static class RecuperacaoTeste {
        @Bean
        CaixaDeTeste caixaDeTeste() {
            return new CaixaDeTeste();
        }
    }

    static class CaixaDeTeste implements EntregaRecuperacao {
        private final Map<String, String> tokens = new ConcurrentHashMap<>();

        @Override
        public void enviar(String email, String token) {
            tokens.put(email, token);
        }
    }

    @DynamicPropertySource
    static void banco(DynamicPropertyRegistry props) {
        MYSQL.start();
        props.add("app.jwt-secret", () -> CHAVE_TESTE);
        props.add("spring.datasource.url", MYSQL::getJdbcUrl);
        props.add("spring.datasource.username", MYSQL::getUsername);
        props.add("spring.datasource.password", MYSQL::getPassword);
    }

    @Test
    void saudePublicaERotasProtegidasSemSessao() {
        assertEquals("ok", ok(200, enviar("GET", "/saude", null, null)).path("status").stringValue());
        Map<String, String[]> rotas = Map.ofEntries(
                Map.entry("GET", new String[]{"/dados", "/auth/me"}),
                Map.entry("POST", new String[]{"/auth/logout", "/alunas", "/aulas", "/ideias", "/backup/importar"}),
                Map.entry("PUT", new String[]{"/auth/senha", "/alunas/" + ALUNA_BIA,
                        "/pagamentos/" + ALUNA_BIA + "/2026-10", "/ideias/" + IDEIA_BIA}),
                Map.entry("DELETE", new String[]{"/alunas/" + ALUNA_BIA, "/aulas/" + AULA_BIA,
                        "/pagamentos/" + ALUNA_BIA + "/2026-10", "/ideias/" + IDEIA_BIA}));
        rotas.forEach((metodo, caminhos) -> {
            for (String caminho : caminhos) {
                erro(401, "nao_autenticado", enviar(metodo, caminho, null, null));
            }
        });
        erro(401, "nao_autenticado", enviar("GET", "/dados", "invalido", null));
    }

    @Test
    void recusaJwtVencidoEAssinadoComOutraChave() {
        Instant agora = Instant.now();
        erro(401, "nao_autenticado", enviar("GET", "/auth/me",
                assinar(CHAVE_TESTE, agora.minusSeconds(600), agora.minusSeconds(300)), null));
        erro(401, "nao_autenticado", enviar("GET", "/auth/me",
                assinar("outra-chave-de-teste-sem-acesso-ao-caderno", agora.minusSeconds(60), agora.plusSeconds(300)), null));
    }

    @Test
    void perfilProdExigeJwtSecret() {
        var ambiente = new StandardEnvironment();
        ambiente.getPropertySources().remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME);
        ambiente.getPropertySources().remove(StandardEnvironment.SYSTEM_PROPERTIES_PROPERTY_SOURCE_NAME);
        var falha = assertThrows(Exception.class, () -> {
            try (var contexto = new SpringApplicationBuilder(CadernoApplication.class)
                    .environment(ambiente).profiles("prod")
                    .run("--server.port=0", "--spring.datasource.url=" + MYSQL.getJdbcUrl(),
                            "--spring.datasource.username=" + MYSQL.getUsername(),
                            "--spring.datasource.password=" + MYSQL.getPassword(), "--logging.level.root=OFF")) {
                assertTrue(contexto.isActive());
            }
        });
        assertTrue(NestedExceptionUtils.getMostSpecificCause(falha).getMessage().contains("JWT_SECRET"));
    }

    private static String assinar(String chave, Instant emitidoEm, Instant expiraEm) {
        return JWT.create().withIssuer("caderno-de-aulas").withSubject("a0000000-0000-4000-8000-000000000001")
                .withClaim("email", ANA).withIssuedAt(emitidoEm).withExpiresAt(expiraEm).sign(Algorithm.HMAC256(chave));
    }

    @Test
    void seedEOrdenacaoNoFio() {
        var ana = dados(login(ANA));
        assertEquals(4, ana.path("alunas").size());
        assertEquals(9, ana.path("aulas").size());
        assertEquals(8, ana.path("pagamentos").size());
        assertEquals(2, ana.path("ideias").size());
        assertEquals("2026-11-22", ana.path("ideias").get(0).path("criada_em").stringValue());
        var primeira = ana.path("alunas").get(0);
        assertTrue(primeira.has("aulas_anteriores"));
        assertFalse(primeira.has("professora_id"));
        assertFalse(primeira.has("criada_em"));
        var bia = dados(login(BIA));
        assertEquals(2, bia.path("alunas").size());
        assertEquals("Sáb", bia.path("alunas").get(0).path("horarios").get(0).path("dia").stringValue());
        var carla = dados(login("carla@caderno.test"));
        assertEquals(1, carla.path("alunas").size());
        assertTrue(carla.path("alunas").get(0).path("inicio").isNull());
        assertEquals(0, carla.path("alunas").get(0).path("horarios").size());
        verificarVazia(dados(login("vazia@caderno.test")));
        assertEquals(3, jdbc.sql("SELECT COUNT(*) FROM flyway_schema_history WHERE success = 1 AND version IS NOT NULL")
                .query(Integer.class).single());
    }

    @Test
    void cadastroLoginMeLogoutETrocaDeSenha() {
        String email = emailNovo();
        var sessao = ok(201, enviar("POST", "/auth/register", null,
                Map.of("email", "  " + email.toUpperCase(java.util.Locale.ROOT) + " ", "senha", SENHA)));
        String token = sessao.path("token").stringValue();
        assertTrue(sessao.path("expira_em").stringValue().endsWith("Z"));
        assertEquals(email, ok(200, enviar("GET", "/auth/me", token, null)).path("email").stringValue());
        var recusado = ok(422, enviar("POST", "/auth/register", null, credenciais(email, SENHA)));
        assertEquals("validacao", recusado.path("code").stringValue());
        assertEquals("Confira os dados informados.", recusado.path("message").stringValue());
        assertEquals(2, recusado.size());
        erro(401, "invalid_credentials", enviar("POST", "/auth/login", null, credenciais(email, "errada")));
        erro(401, "invalid_credentials", enviar("POST", "/auth/login", null, credenciais(emailNovo(), "errada")));
        erro(422, "weak_password", enviar("POST", "/auth/register", null, credenciais(emailNovo(), "é".repeat(37))));
        erro(422, "same_password", enviar("PUT", "/auth/senha", token, Map.of("senha_nova", SENHA)));
        ok(204, enviar("PUT", "/auth/senha", token, Map.of("senha_nova", "NovaSenha1")));
        ok(204, enviar("POST", "/auth/logout", token, null));
        ok(200, enviar("GET", "/auth/me", token, null));
        ok(200, enviar("POST", "/auth/login", null, credenciais(email, "NovaSenha1")));
    }

    @Test
    void professoraNaoLeNemAlteraDadosDeOutraConta() {
        String ana = login(ANA);
        assertFalse(dados(ana).toString().contains(ALUNA_BIA));
        erro(404, "nao_encontrado", enviar("PUT", "/alunas/" + ALUNA_BIA, ana, aluna()));
        erro(404, "nao_encontrado", enviar("PUT", "/ideias/" + IDEIA_BIA, ana, Map.of("titulo", "Trocado")));
        ok(204, enviar("DELETE", "/alunas/" + ALUNA_BIA, ana, null));
        ok(204, enviar("DELETE", "/aulas/" + AULA_BIA, ana, null));
        ok(204, enviar("DELETE", "/ideias/" + IDEIA_BIA, ana, null));
        ok(204, enviar("DELETE", "/pagamentos/" + ALUNA_BIA + "/2026-10", ana, null));
        String bia = dados(login(BIA)).toString();
        for (String id : List.of(ALUNA_BIA, AULA_BIA, IDEIA_BIA)) {
            assertTrue(bia.contains(id));
        }
        assertEquals(4, dados(login(BIA)).path("pagamentos").size());
    }

    @Test
    void escritaFilhaConfereDonaAteQuandoPagamentoJaExiste() {
        String ana = login(ANA);
        String bia = login(BIA);
        JsonNode antes = dados(bia).path("pagamentos");
        erro(404, "nao_encontrado", enviar("POST", "/aulas", ana,
                Map.of("aluna_id", ALUNA_BIA, "data", "2026-10-20", "observacao", "Outra conta")));
        erro(404, "nao_encontrado", enviar("PUT", "/pagamentos/" + ALUNA_BIA + "/2026-10", ana,
                Map.of("pago_em", "2026-10-20", "valor", 1)));
        assertEquals(antes, dados(bia).path("pagamentos"));
        assertThrows(org.springframework.dao.DataIntegrityViolationException.class, () ->
                jdbc.sql("INSERT INTO aulas (id, aluna_id, professora_id, data) VALUES (?, ?, ?, '2026-10-20')")
                        .params(UUID.randomUUID().toString(), ALUNA_BIA,
                                "a0000000-0000-4000-8000-000000000001").update());
    }

    @Test
    void salvarAlunaTrocaHorariosMantemHistoricoEApagaEmCascata() {
        String dona = novaConta();
        var entrada = new java.util.HashMap<>(aluna());
        entrada.put("primeiro_mes_pago", true);
        String id = ok(201, enviar("POST", "/alunas", dona, entrada)).path("id").stringValue();
        var dados = dados(dona);
        assertEquals("18:30", dados.path("alunas").get(0).path("horarios").get(0).path("hora").stringValue());
        String aulaId = ok(201, enviar("POST", "/aulas", dona,
                Map.of("aluna_id", id, "data", "2026-10-20"))).path("id").stringValue();
        assertFalse(aulaId.isBlank());

        entrada.put("valor", 345);
        entrada.put("inicio", "2026-11-01");
        entrada.remove("horarios");
        for (int tentativa = 0; tentativa < 2; tentativa++) {
            assertEquals(id, ok(200, enviar("PUT", "/alunas/" + id, dona, entrada)).path("id").stringValue());
        }
        dados = dados(dona);
        assertEquals(0, dados.path("alunas").get(0).path("horarios").size());
        assertEquals(1, dados.path("pagamentos").size());
        assertEquals("2026-10", dados.path("pagamentos").get(0).path("mes").stringValue());
        assertEquals(300, dados.path("pagamentos").get(0).path("valor").intValue());

        ok(200, enviar("PUT", "/pagamentos/" + id + "/2026-11", dona, Map.of("pago_em", "2026-11-05", "valor", 345)));
        ok(200, enviar("PUT", "/pagamentos/" + id + "/2026-11", dona, Map.of("pago_em", "2026-11-06", "valor", 350)));
        assertEquals(350, dados(dona).path("pagamentos").get(1).path("valor").intValue());
        ok(204, enviar("DELETE", "/pagamentos/" + id + "/2026-11", dona, null));
        ok(204, enviar("DELETE", "/alunas/" + id, dona, null));
        verificarVazia(dados(dona));
        assertEquals(0, jdbc.sql("SELECT COUNT(*) FROM horarios WHERE aluna_id = ?").param(id)
                .query(Integer.class).single());
    }

    @Test
    void horarioInvalidoNaoSubstituiHorariosNemCriaPagamento() {
        String dona = novaConta();
        var invalida = new java.util.HashMap<>(aluna());
        invalida.put("horarios", List.of(Map.of("dia", "Sáb", "hora", "24:00")));
        invalida.put("primeiro_mes_pago", true);
        erro(422, "validacao", enviar("POST", "/alunas", dona, invalida));
        verificarVazia(dados(dona));
        String id = ok(201, enviar("POST", "/alunas", dona, aluna())).path("id").stringValue();
        invalida.put("horarios", null);
        erro(422, "validacao", enviar("PUT", "/alunas/" + id, dona, invalida));
        assertEquals(1, dados(dona).path("alunas").get(0).path("horarios").size());
    }

    @Test
    void ideiaSemNovaDataMantemDataOriginal() {
        String dona = novaConta();
        var primeira = ok(201, enviar("POST", "/ideias", dona, Map.of("criada_em", "2026-03-12")));
        String caminho = "/ideias/" + primeira.path("id").stringValue();
        var editada = ok(200, enviar("PUT", caminho, dona, Map.of("texto", "com acentuação")));
        assertEquals("2026-03-12", editada.path("criada_em").stringValue());
        assertEquals("com acentuação", editada.path("texto").stringValue());
        var semData = new java.util.HashMap<String, Object>();
        semData.put("criada_em", null);
        var mantida = ok(200, enviar("PUT", caminho, dona, semData));
        assertEquals("2026-03-12", mantida.path("criada_em").stringValue());
        var nova = ok(201, enviar("POST", "/ideias", dona, semData));
        assertFalse(nova.path("criada_em").isNull());
        ok(204, enviar("DELETE", "/ideias/" + nova.path("id").stringValue(), dona, null));
        ok(204, enviar("DELETE", caminho, dona, null));
        verificarVazia(dados(dona));
    }

    @Test
    void importaBackupUmaVezEConservaIdsEValores() {
        String dona = novaConta();
        String aluna = UUID.randomUUID().toString();
        String aula = UUID.randomUUID().toString();
        var backup = backup(aluna, aula, UUID.randomUUID().toString());
        ok(204, enviar("POST", "/backup/importar", dona, backup));
        erro(409, "conta_nao_vazia", enviar("POST", "/backup/importar", dona, backup));
        var dados = dados(dona);
        assertEquals(aluna, dados.path("alunas").get(0).path("id").stringValue());
        assertEquals(aula, dados.path("aulas").get(0).path("id").stringValue());
        assertEquals(1, dados.path("pagamentos").size());
        assertEquals("2026-09", dados.path("pagamentos").get(0).path("mes").stringValue());
    }

    @Test
    void backupComColisaoNoUltimoInsertDesfazAsOutrasTabelas() {
        String dona = novaConta();
        var backup = backup(UUID.randomUUID().toString(), UUID.randomUUID().toString(), IDEIA_BIA);
        erro(422, "validacao", enviar("POST", "/backup/importar", dona, backup));
        verificarVazia(dados(dona));

        var solto = Map.of("alunas", List.of(), "aulas", List.of(Map.of("id", UUID.randomUUID().toString(),
                "aluna_id", ALUNA_BIA, "data", "2026-10-20")), "pagamentos", List.of(), "ideias", List.of());
        erro(422, "validacao", enviar("POST", "/backup/importar", dona, solto));
        verificarVazia(dados(dona));
    }

    @Test
    void umaIdeiaImpedeImportacaoMesmoSemAlunas() {
        String dona = novaConta();
        ok(201, enviar("POST", "/ideias", dona, Map.of("texto", "anotacao")));
        var backup = backup(UUID.randomUUID().toString(), UUID.randomUUID().toString(), UUID.randomUUID().toString());
        erro(409, "conta_nao_vazia", enviar("POST", "/backup/importar", dona, backup));
        assertEquals(0, dados(dona).path("alunas").size());
    }

    @Test
    void importacoesConcorrentesComIdsDiferentesSoGravamUmaVez() throws Exception {
        String dona = novaConta();
        var inicio = new CountDownLatch(1);
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var primeira = executor.submit(() -> importarAoMesmoTempo(dona, inicio));
            var segunda = executor.submit(() -> importarAoMesmoTempo(dona, inicio));
            inicio.countDown();
            var respostas = List.of(primeira.get(), segunda.get());
            assertEquals(List.of(204, 409), respostas.stream().map(HttpResponse::statusCode).sorted().toList());
            erro(409, "conta_nao_vazia", respostas.stream().filter(r -> r.statusCode() == 409).findFirst().orElseThrow());
        }
        assertEquals(1, dados(dona).path("alunas").size());
    }

    @Test
    void resgatePublicoUsaTokenUmaVezEInvalidaOsOutros() {
        String email = emailNovo();
        String antes = cadastrar(email);
        String outro = pedirRecuperacao(email);
        String token = pedirRecuperacao(email);
        assertNotEquals(outro, token);
        erro(422, "weak_password", redefinir(token, "curta"));
        erro(422, "same_password", redefinir(token, SENHA));
        var sessao = ok(200, redefinir(token, "NovaSenha2"));
        assertEquals(email, sessao.path("user").path("email").stringValue());
        erro(401, "nao_autenticado", redefinir(token, "NovaSenha3"));
        erro(401, "nao_autenticado", redefinir(outro, "NovaSenha3"));
        ok(200, enviar("GET", "/auth/me", antes, null));
        ok(200, enviar("POST", "/auth/login", null, credenciais(email, "NovaSenha2")));
        String desconhecido = emailNovo();
        ok(202, enviar("POST", "/auth/recuperar", null, Map.of("email", desconhecido)));
        assertFalse(caixa.tokens.containsKey(desconhecido));
    }

    @Test
    void oMesmoTokenEmDuasRequisicoesSoRedefineUmaVez() throws Exception {
        String email = emailNovo();
        cadastrar(email);
        String token = pedirRecuperacao(email);
        var inicio = new CountDownLatch(1);
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var primeira = executor.submit(() -> {
                inicio.await();
                return redefinir(token, "NovaSenha1");
            });
            var segunda = executor.submit(() -> {
                inicio.await();
                return redefinir(token, "NovaSenha2");
            });
            inicio.countDown();
            assertEquals(List.of(200, 401), List.of(primeira.get().statusCode(), segunda.get().statusCode())
                    .stream().sorted().toList());
        }
    }

    @Test
    void resgateVencidoNaoMudaSenha() {
        String email = emailNovo();
        cadastrar(email);
        String token = pedirRecuperacao(email);
        jdbc.sql("""
                UPDATE tokens_recuperacao SET expira_em = '2020-01-01 00:00:00'
                WHERE usuario_id = (SELECT id FROM usuarios WHERE email = ?)
                """).param(email).update();
        erro(401, "nao_autenticado", redefinir(token, "NovaSenha1"));
        login(email);
    }

    @Test
    void corpoInvalidoELimiteDe64KbTemEnvelope() {
        erro(400, "corpo_invalido", enviarBruto("POST", "/auth/login", null, HttpRequest.BodyPublishers.ofString("{")));
        String noLimite = "{}" + " ".repeat(64 * 1024 - 2);
        erro(422, "validacao", enviarBruto("POST", "/auth/login", null, HttpRequest.BodyPublishers.ofString(noLimite)));
        byte[] maior = (noLimite + " ").getBytes(StandardCharsets.UTF_8);
        erro(413, "corpo_muito_grande", enviarBruto("POST", "/auth/login", null, HttpRequest.BodyPublishers.ofByteArray(maior)));
        erro(413, "corpo_muito_grande", enviarBruto("POST", "/auth/login", null,
                HttpRequest.BodyPublishers.ofInputStream(() -> new ByteArrayInputStream(maior))));
    }

    @Test
    void backupTemLimiteProprioDe10Mb() {
        String dona = novaConta();
        var vazio = "{\"alunas\":[],\"aulas\":[],\"pagamentos\":[],\"ideias\":[]}" + " ".repeat(64 * 1024);
        ok(204, enviarBruto("POST", "/backup/importar", dona, HttpRequest.BodyPublishers.ofString(vazio)));
        byte[] maior = new byte[10_000_001];
        erro(413, "corpo_muito_grande", enviarBruto("POST", "/backup/importar", dona, HttpRequest.BodyPublishers.ofByteArray(maior)));
        erro(413, "corpo_muito_grande", enviarBruto("POST", "/backup/importar", dona,
                HttpRequest.BodyPublishers.ofInputStream(() -> new ByteArrayInputStream(maior))));
    }

    private HttpResponse<String> importarAoMesmoTempo(String dona, CountDownLatch inicio) throws InterruptedException {
        inicio.await();
        return enviar("POST", "/backup/importar", dona,
                backup(UUID.randomUUID().toString(), UUID.randomUUID().toString(), UUID.randomUUID().toString()));
    }

    private static Map<String, Object> aluna() {
        return Map.of("nome", "Lívia", "plano", "Light", "valor", 300, "dia_vencimento", 5, "inicio", "2026-10-01",
                "aulas_anteriores", 0, "status", "Ativa", "horarios", List.of(Map.of("dia", "Seg", "hora", "18:30:45")));
    }

    private static Map<String, Object> backup(String aluna, String aula, String ideia) {
        var item = new java.util.HashMap<>(aluna());
        item.put("id", aluna);
        item.put("primeiro_mes_pago", true);
        return Map.of("alunas", List.of(item),
                "aulas", List.of(Map.of("id", aula, "aluna_id", aluna, "data", "2026-10-20")),
                "pagamentos", List.of(Map.of("aluna_id", aluna, "mes", "2026-09", "pago_em", "2026-10-20", "valor", 150)),
                "ideias", List.of(Map.of("id", ideia, "criada_em", "2026-10-20", "titulo", "Aula")));
    }

    private static void verificarVazia(JsonNode dados) {
        for (String chave : List.of("alunas", "aulas", "pagamentos", "ideias")) {
            assertTrue(dados.path(chave).isArray());
            assertEquals(0, dados.path(chave).size());
        }
    }

    private JsonNode dados(String token) {
        return ok(200, enviar("GET", "/dados", token, null));
    }

    private String pedirRecuperacao(String email) {
        ok(202, enviar("POST", "/auth/recuperar", null, Map.of("email", email)));
        String token = caixa.tokens.get(email);
        assertNotNull(token);
        return token;
    }

    private HttpResponse<String> redefinir(String token, String senha) {
        return enviar("POST", "/auth/redefinir", null, Map.of("token", token, "senha_nova", senha));
    }

    private String cadastrar(String email) {
        return ok(201, enviar("POST", "/auth/register", null, credenciais(email, SENHA))).path("token").stringValue();
    }

    private String novaConta() {
        return cadastrar(emailNovo());
    }

    private static String emailNovo() {
        return UUID.randomUUID() + "@caderno.test";
    }

    private String login(String email) {
        return ok(200, enviar("POST", "/auth/login", null, credenciais(email, SENHA))).path("token").stringValue();
    }

    private static Map<String, String> credenciais(String email, String senha) {
        return Map.of("email", email, "senha", senha);
    }

    private JsonNode ok(int status, HttpResponse<String> resposta) {
        assertEquals(status, resposta.statusCode(), resposta::body);
        return resposta.body().isBlank() ? json.nullNode() : json.readTree(resposta.body());
    }

    private void erro(int status, String code, HttpResponse<String> resposta) {
        assertEquals(code, ok(status, resposta).path("code").stringValue());
    }

    private HttpResponse<String> enviar(String metodo, String caminho, String token, Object corpo) {
        var conteudo = corpo == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corpo), StandardCharsets.UTF_8);
        return enviarBruto(metodo, caminho, token, conteudo);
    }

    private HttpResponse<String> enviarBruto(String metodo, String caminho, String token, HttpRequest.BodyPublisher corpo) {
        var requisicao = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + porta + "/api" + caminho))
                .timeout(Duration.ofSeconds(15)).header("Content-Type", "application/json").method(metodo, corpo);
        if (token != null) {
            requisicao.header("Authorization", "Bearer " + token);
        }
        try {
            return HTTP.send(requisicao.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (Exception erro) {
            throw new AssertionError(erro);
        }
    }
}
