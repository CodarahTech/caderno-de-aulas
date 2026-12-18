package br.codara.caderno.dados;

import java.util.List;

import br.codara.caderno.alunas.Alunas;
import br.codara.caderno.aulas.Aulas;
import br.codara.caderno.ideias.Ideias;
import br.codara.caderno.pagamentos.Pagamentos;

public record Dados(List<Alunas.Aluna> alunas, List<Aulas.Aula> aulas,
        List<Pagamentos.Pagamento> pagamentos, List<Ideias.Ideia> ideias) {}
