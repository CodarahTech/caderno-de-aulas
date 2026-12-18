package br.codara.caderno.alunas;

import static br.codara.caderno.http.ErroApi.campo;
import static br.codara.caderno.http.ErroApi.naoEncontrado;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import br.codara.caderno.auth.Usuarios;
import br.codara.caderno.http.Entrada;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class Alunas {
    private static final Set<String> PLANOS = Set.of("Light", "Standard", "Fluency");
    private static final Set<String> STATUS = Set.of("Ativa", "Inativa");
    private static final Set<String> DIAS = Set.of("Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom");
    private static final String CAMPOS = "id, nome, plano, valor, dia_vencimento, inicio, aulas_anteriores, interesses, status";
    private final JdbcClient jdbc;
    private final Usuarios usuarios;

    Alunas(JdbcClient jdbc, Usuarios usuarios) {
        this.jdbc = jdbc;
        this.usuarios = usuarios;
    }

    public record Horario(String dia, String hora) {
        static Horario ler(Entrada entrada) {
            return new Horario(entrada.opcao("dia", DIAS), entrada.hora("hora").toString());
        }
    }

    public record Aluna(String id, String nome, String plano, BigDecimal valor, int diaVencimento,
            LocalDate inicio, int aulasAnteriores, String interesses, String status, List<Horario> horarios) {

        public static Aluna ler(Entrada entrada, String id) {
            String nome = entrada.texto("nome").strip();
            if (nome.isEmpty() || nome.codePointCount(0, nome.length()) > 120) {
                throw campo("nome", "informe de 1 a 120 caracteres");
            }
            return new Aluna(id, nome, entrada.opcao("plano", PLANOS), entrada.dinheiro("valor"),
                    entrada.inteiro("dia_vencimento", 1, 31),
                    entrada.json().hasNonNull("inicio") ? entrada.data("inicio") : null,
                    entrada.inteiro("aulas_anteriores", 0, Integer.MAX_VALUE), entrada.textoOuVazio("interesses"),
                    entrada.opcao("status", STATUS), entrada.json().has("horarios")
                            ? entrada.lista("horarios", Horario::ler) : List.of());
        }

        public static Aluna lerBackup(Entrada entrada) {
            return ler(entrada, Entrada.id("id", entrada.texto("id")));
        }
    }

    public List<Aluna> listar(String dona) {
        Map<String, List<Horario>> horarios = new HashMap<>();
        jdbc.sql("SELECT aluna_id, dia, hora FROM horarios WHERE professora_id = ? ORDER BY id")
                .param(dona).query(rs -> {
                    while (rs.next()) {
                        horarios.computeIfAbsent(rs.getString("aluna_id"), chave -> new ArrayList<>())
                                .add(new Horario(rs.getString("dia"), rs.getString("hora").substring(0, 5)));
                    }
                    return horarios;
                });
        return jdbc.sql("SELECT " + CAMPOS + " FROM alunas WHERE professora_id = ? ORDER BY criada_em, id")
                .param(dona).query((rs, linha) -> new Aluna(rs.getString("id"), rs.getString("nome"),
                        rs.getString("plano"), rs.getBigDecimal("valor"), rs.getInt("dia_vencimento"),
                        rs.getObject("inicio", LocalDate.class), rs.getInt("aulas_anteriores"),
                        rs.getString("interesses"), rs.getString("status"),
                        horarios.getOrDefault(rs.getString("id"), List.of()))).list();
    }

    @Transactional
    public String criar(String dona, Entrada entrada) {
        Aluna aluna = Aluna.ler(entrada, UUID.randomUUID().toString());
        boolean primeiroPago = entrada.booleanoOuFalso("primeiro_mes_pago");
        usuarios.travar(dona);
        inserir(dona, aluna);
        inserirHorarios(dona, aluna);
        if (primeiroPago && aluna.inicio() != null) {
            jdbc.sql("INSERT INTO pagamentos (professora_id, aluna_id, mes, pago_em, valor) VALUES (?, ?, ?, ?, ?)")
                    .params(dona, aluna.id(), YearMonth.from(aluna.inicio()).toString(), aluna.inicio(), aluna.valor())
                    .update();
        }
        return aluna.id();
    }

    @Transactional
    public String editar(String dona, String id, Entrada entrada) {
        Aluna aluna = Aluna.ler(entrada, id);
        travar(dona, id);
        jdbc.sql("""
                UPDATE alunas SET nome = ?, plano = ?, valor = ?, dia_vencimento = ?, inicio = ?,
                    aulas_anteriores = ?, interesses = ?, status = ?
                WHERE id = ? AND professora_id = ?
                """).params(aluna.nome(), aluna.plano(), aluna.valor(), aluna.diaVencimento(), aluna.inicio(),
                aluna.aulasAnteriores(), aluna.interesses(), aluna.status(), id, dona).update();
        jdbc.sql("DELETE FROM horarios WHERE aluna_id = ? AND professora_id = ?").params(id, dona).update();
        inserirHorarios(dona, aluna);
        return id;
    }

    public void inserir(String dona, Aluna aluna) {
        jdbc.sql("""
                INSERT INTO alunas (id, professora_id, nome, plano, valor, dia_vencimento, inicio,
                    aulas_anteriores, interesses, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """).params(aluna.id(), dona, aluna.nome(), aluna.plano(), aluna.valor(), aluna.diaVencimento(),
                aluna.inicio(), aluna.aulasAnteriores(), aluna.interesses(), aluna.status()).update();
    }

    public void inserirHorarios(String dona, Aluna aluna) {
        for (Horario horario : aluna.horarios()) {
            jdbc.sql("INSERT INTO horarios (id, professora_id, aluna_id, dia, hora) VALUES (?, ?, ?, ?, ?)")
                    .params(UUID.randomUUID().toString(), dona, aluna.id(), horario.dia(), LocalTime.parse(horario.hora()))
                    .update();
        }
    }

    public void travar(String dona, String id) {
        jdbc.sql("SELECT id FROM alunas WHERE id = ? AND professora_id = ? FOR UPDATE").params(id, dona)
                .query(String.class).optional().orElseThrow(() -> naoEncontrado("Aluno não encontrado"));
    }

    public void remover(String dona, String id) {
        jdbc.sql("DELETE FROM alunas WHERE id = ? AND professora_id = ?").params(id, dona).update();
    }
}
