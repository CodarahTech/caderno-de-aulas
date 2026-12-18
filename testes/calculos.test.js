import { describe, expect, it } from "vitest";
import { proximaAula, resumoDoMes, situacao, totalDeAulas } from "../src/lib/calculos.js";
import { gerarBackup, lerBackup } from "../src/lib/backup.js";
import { criarDadosDemo } from "../src/lib/dadosDemo.js";
import { paraTexto, somarMes } from "../src/lib/datas.js";

const aluna = { id: "a", valor: 200, dia_vencimento: 31, inicio: "2026-02-01", aulas_anteriores: 10, status: "Ativa" };

describe("cálculos", () => {
  it("às 23h do dia 17 ainda é dia 17", () => {
    expect(paraTexto(new Date(2026, 11, 17, 23, 0))).toBe("2026-12-17");
    expect(somarMes("2026-01", -1)).toBe("2025-12");
  });

  it("vencimento dia 31 vale em fevereiro, e mês passado sem pagar fica atrasado", () => {
    expect(situacao(aluna, [], "2026-02", "2026-02-28")).toBe("Pendente");
    expect(situacao(aluna, [], "2026-02", "2026-03-01")).toBe("Atrasado");
  });

  it("registrar aula aumenta o total", () => {
    expect(totalDeAulas(aluna, [{ aluna_id: "a" }, { aluna_id: "b" }])).toBe(11);
  });

  it("inativar ou reajustar não muda o que já foi recebido", () => {
    const pagamentos = [{ aluna_id: "a", mes: "2026-02", valor: 200 }];
    const hoje = { ...aluna, status: "Inativa", valor: 250 };
    expect(resumoDoMes([hoje], pagamentos, "2026-02")).toEqual({ esperado: 200, recebido: 200, pendente: 0 });
    expect(resumoDoMes([hoje], pagamentos, "2026-03").esperado).toBe(0);
  });

  it("acha a próxima aula e pula a que já passou hoje", () => {
    const alunas = [
      { nome: "A", status: "Ativa", horarios: [{ dia: "Sex", hora: "07:30" }] },
      { nome: "B", status: "Ativa", horarios: [{ dia: "Sáb", hora: "09:00" }] },
      { nome: "C", status: "Inativa", horarios: [{ dia: "Sex", hora: "18:00" }] },
    ];
    const sexta = (h) => new Date(2026, 11, 18, h, 0);
    expect(proximaAula(alunas, sexta(7))).toMatchObject({ aluna: { nome: "A" }, quando: "Hoje" });
    expect(proximaAula(alunas, sexta(16))).toMatchObject({ aluna: { nome: "B" }, quando: "Amanhã", data: "2026-12-19" });
    expect(proximaAula([alunas[0]], sexta(16))).toMatchObject({ data: "2026-12-25" });
    expect(proximaAula([], sexta(16))).toBeUndefined();
  });

  it("não cobra antes de a aluna começar", () => {
    expect(resumoDoMes([aluna], [], "2026-01").esperado).toBe(0);
  });
});

describe("backup", () => {
  const antigo = {
    students: [{ id: "s1", name: "Ana", plan: "Light", price: "150.5", dueDay: "10", startDate: "2026-04-01", totalClasses: 5 }],
    classes: [{ id: "1", studentId: "s1", date: "2026-04-03" }, { id: "2", studentId: "apagada", date: "2026-04-03" }],
    payments: {
      "s1_2026-03": { paid: true, paidDate: "2026-04-01" },
      "s1_2026-05": { paid: true, paidDate: "2026-05-09" },
      "s1_2026-06": { paid: false, paidDate: null },
    },
    ideas: null,
  };

  it("corrige o mês de matrícula e não conta aula duas vezes", () => {
    const { dados, ignorados } = lerBackup(JSON.stringify(antigo));
    expect(dados.pagamentos.map((p) => p.mes).sort()).toEqual(["2026-04", "2026-05"]);
    expect(totalDeAulas(dados.alunas[0], dados.aulas)).toBe(5);
    expect(ignorados).toBe(1);
  });

  it("o backup novo pode ser importado de volta", () => {
    const demo = criarDadosDemo("2026-12-17");
    const { dados, ignorados } = lerBackup(gerarBackup(demo));
    expect(ignorados).toBe(0);
    for (const chave of ["alunas", "aulas", "pagamentos", "ideias"]) expect(dados[chave].length).toBe(demo[chave].length);
  });

  it("recusa arquivo errado", () => {
    expect(() => lerBackup("oi")).toThrow();
    expect(() => lerBackup("{}")).toThrow();
  });
});

describe("demo", () => {
  it("funciona em qualquer dia do ano e nunca mostra aula futura", () => {
    for (let i = 0; i < 366; i += 1) {
      const dia = paraTexto(new Date(2027, 0, 1 + i));
      const { aulas, pagamentos } = criarDadosDemo(dia);
      expect(aulas.length).toBeGreaterThan(50);
      expect(aulas.every((a) => a.data <= dia)).toBe(true);
      expect(pagamentos.every((p) => p.pago_em <= dia)).toBe(true);
    }
  });
});
