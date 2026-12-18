package br.codara.caderno.aulas;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import br.codara.caderno.alunas.Alunas;
import br.codara.caderno.http.Entrada;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class Aulas {
    private final JdbcClient jdbc;
    private final Alunas alunas;

    Aulas(JdbcClient jdbc, Alunas alunas) {
        this.jdbc = jdbc;
        this.alunas = alunas;
    }

    public record Aula(String id, String alunaId, LocalDate data, String observacao) {
        public static Aula ler(Entrada entrada, String id) {
            return new Aula(id, Entrada.id("aluna_id", entrada.texto("aluna_id")),
                    entrada.data("data"), entrada.textoOuVazio("observacao"));
        }

        public static Aula lerBackup(Entrada entrada) {
            return ler(entrada, Entrada.id("id", entrada.texto("id")));
        }
    }

    public List<Aula> listar(String dona) {
        return jdbc.sql("SELECT id, aluna_id, data, observacao FROM aulas WHERE professora_id = ? ORDER BY data, id")
                .param(dona).query(Aula.class).list();
    }

    @Transactional
    public Aula criar(String dona, Entrada entrada) {
        Aula aula = Aula.ler(entrada, UUID.randomUUID().toString());
        alunas.travar(dona, aula.alunaId());
        inserir(dona, aula);
        return aula;
    }

    public void inserir(String dona, Aula aula) {
        jdbc.sql("INSERT INTO aulas (id, professora_id, aluna_id, data, observacao) VALUES (?, ?, ?, ?, ?)")
                .params(aula.id(), dona, aula.alunaId(), aula.data(), aula.observacao()).update();
    }

    public void remover(String dona, String id) {
        jdbc.sql("DELETE FROM aulas WHERE id = ? AND professora_id = ?").params(id, dona).update();
    }
}
