package br.codara.caderno.ideias;

import static br.codara.caderno.http.ErroApi.naoEncontrado;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import br.codara.caderno.auth.Usuarios;
import br.codara.caderno.http.Entrada;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class Ideias {
    private static final ZoneId FUSO_CADERNO = ZoneId.of("America/Rio_Branco");
    private final JdbcClient jdbc;
    private final Usuarios usuarios;

    Ideias(JdbcClient jdbc, Usuarios usuarios) {
        this.jdbc = jdbc;
        this.usuarios = usuarios;
    }

    public record Ideia(String id, String titulo, String texto, String link, LocalDate criadaEm) {
        public static Ideia ler(Entrada entrada, String id, LocalDate data) {
            return new Ideia(id, entrada.textoOuVazio("titulo"), entrada.textoOuVazio("texto"),
                    entrada.textoOuVazio("link"), data);
        }

        public static Ideia lerBackup(Entrada entrada) {
            return ler(entrada, Entrada.id("id", entrada.texto("id")), entrada.data("criada_em"));
        }
    }

    public List<Ideia> listar(String dona) {
        return jdbc.sql("""
                SELECT id, titulo, texto, link, criada_em FROM ideias WHERE professora_id = ? ORDER BY criada_em, id
                """).param(dona).query(Ideia.class).list();
    }

    @Transactional
    public Ideia criar(String dona, Entrada entrada) {
        LocalDate data = entrada.json().hasNonNull("criada_em") ? entrada.data("criada_em") : LocalDate.now(FUSO_CADERNO);
        Ideia ideia = Ideia.ler(entrada, UUID.randomUUID().toString(), data);
        usuarios.travar(dona);
        inserir(dona, ideia);
        return ideia;
    }

    @Transactional
    public Ideia editar(String dona, String id, Entrada entrada) {
        LocalDate anterior = jdbc.sql("SELECT criada_em FROM ideias WHERE id = ? AND professora_id = ? FOR UPDATE")
                .params(id, dona).query(LocalDate.class).optional()
                .orElseThrow(() -> naoEncontrado("Ideia não encontrada"));
        LocalDate data = entrada.json().hasNonNull("criada_em") ? entrada.data("criada_em") : anterior;
        Ideia ideia = Ideia.ler(entrada, id, data);
        jdbc.sql("UPDATE ideias SET titulo = ?, texto = ?, link = ?, criada_em = ? WHERE id = ? AND professora_id = ?")
                .params(ideia.titulo(), ideia.texto(), ideia.link(), ideia.criadaEm(), id, dona).update();
        return ideia;
    }

    public void inserir(String dona, Ideia ideia) {
        jdbc.sql("INSERT INTO ideias (id, professora_id, titulo, texto, link, criada_em) VALUES (?, ?, ?, ?, ?, ?)")
                .params(ideia.id(), dona, ideia.titulo(), ideia.texto(), ideia.link(), ideia.criadaEm()).update();
    }

    public void remover(String dona, String id) {
        jdbc.sql("DELETE FROM ideias WHERE id = ? AND professora_id = ?").params(id, dona).update();
    }
}
