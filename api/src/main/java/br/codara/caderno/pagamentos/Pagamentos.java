package br.codara.caderno.pagamentos;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import br.codara.caderno.alunas.Alunas;
import br.codara.caderno.http.Entrada;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class Pagamentos {
    private final JdbcClient jdbc;
    private final Alunas alunas;

    Pagamentos(JdbcClient jdbc, Alunas alunas) {
        this.jdbc = jdbc;
        this.alunas = alunas;
    }

    public record Pagamento(String alunaId, String mes, LocalDate pagoEm, BigDecimal valor) {
        public static Pagamento ler(Entrada entrada, String id, String mes) {
            return new Pagamento(id, mes, entrada.data("pago_em"), entrada.dinheiro("valor"));
        }

        public static Pagamento lerBackup(Entrada entrada) {
            return ler(entrada, Entrada.id("aluna_id", entrada.texto("aluna_id")), Entrada.mes(entrada.texto("mes")));
        }
    }

    public List<Pagamento> listar(String dona) {
        return jdbc.sql("""
                SELECT aluna_id, mes, pago_em, valor FROM pagamentos WHERE professora_id = ? ORDER BY mes, aluna_id
                """).param(dona).query(Pagamento.class).list();
    }

    @Transactional
    public Pagamento gravar(String dona, String id, String mes, Entrada entrada) {
        Pagamento pagamento = Pagamento.ler(entrada, id, mes);
        alunas.travar(dona, id);
        jdbc.sql("""
                INSERT INTO pagamentos (professora_id, aluna_id, mes, pago_em, valor) VALUES (?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE pago_em = ?, valor = ?
                """).params(dona, id, mes, pagamento.pagoEm(), pagamento.valor(), pagamento.pagoEm(), pagamento.valor())
                .update();
        return pagamento;
    }

    public void inserir(String dona, Pagamento pagamento) {
        jdbc.sql("INSERT INTO pagamentos (professora_id, aluna_id, mes, pago_em, valor) VALUES (?, ?, ?, ?, ?)")
                .params(dona, pagamento.alunaId(), pagamento.mes(), pagamento.pagoEm(), pagamento.valor()).update();
    }

    public void remover(String dona, String id, String mes) {
        jdbc.sql("DELETE FROM pagamentos WHERE professora_id = ? AND aluna_id = ? AND mes = ?")
                .params(dona, id, mes).update();
    }
}
