package br.codara.caderno.backup;

import java.util.HashSet;

import br.codara.caderno.alunas.Alunas;
import br.codara.caderno.aulas.Aulas;
import br.codara.caderno.auth.Usuarios;
import br.codara.caderno.dados.Dados;
import br.codara.caderno.http.Entrada;
import br.codara.caderno.http.ErroApi;
import br.codara.caderno.ideias.Ideias;
import br.codara.caderno.pagamentos.Pagamentos;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class Backup {
    private final JdbcClient jdbc;
    private final Usuarios usuarios;
    private final Alunas alunas;
    private final Aulas aulas;
    private final Pagamentos pagamentos;
    private final Ideias ideias;

    Backup(JdbcClient jdbc, Usuarios usuarios, Alunas alunas, Aulas aulas, Pagamentos pagamentos, Ideias ideias) {
        this.jdbc = jdbc;
        this.usuarios = usuarios;
        this.alunas = alunas;
        this.aulas = aulas;
        this.pagamentos = pagamentos;
        this.ideias = ideias;
    }

    @Transactional
    public void importar(String dona, Entrada entrada) {
        // A mesma trava é usada pra criar alunas e ideias fora da importação.
        usuarios.travar(dona);
        boolean ocupada = jdbc.sql("""
                SELECT EXISTS(SELECT 1 FROM alunas WHERE professora_id = ?)
                    OR EXISTS(SELECT 1 FROM ideias WHERE professora_id = ?)
                """).params(dona, dona).query(Boolean.class).single();
        if (ocupada) {
            throw new ErroApi(409, "conta_nao_vazia", "A importação só funciona em uma conta vazia");
        }

        var dados = new Dados(entrada.lista("alunas", Alunas.Aluna::lerBackup),
                entrada.lista("aulas", Aulas.Aula::lerBackup), entrada.lista("pagamentos", Pagamentos.Pagamento::lerBackup),
                entrada.lista("ideias", Ideias.Ideia::lerBackup));

        var ids = new HashSet<String>();
        for (var aluna : dados.alunas()) {
            if (!ids.add(aluna.id())) {
                throw backupInvalido();
            }
        }
        if (dados.aulas().stream().anyMatch(aula -> !ids.contains(aula.alunaId()))
                || dados.pagamentos().stream().anyMatch(pagamento -> !ids.contains(pagamento.alunaId()))) {
            throw backupInvalido();
        }

        try {
            dados.alunas().forEach(aluna -> alunas.inserir(dona, aluna));
            dados.alunas().forEach(aluna -> alunas.inserirHorarios(dona, aluna));
            dados.aulas().forEach(aula -> aulas.inserir(dona, aula));
            dados.pagamentos().forEach(pagamento -> pagamentos.inserir(dona, pagamento));
            dados.ideias().forEach(ideia -> ideias.inserir(dona, ideia));
        } catch (DataIntegrityViolationException erro) {
            throw backupInvalido();
        }
    }

    private static ErroApi backupInvalido() {
        return ErroApi.campo("backup", "há chaves repetidas ou referências inválidas");
    }
}
