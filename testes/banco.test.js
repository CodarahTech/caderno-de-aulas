import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { lerBackup } from "../src/lib/backup.js";

// Roda o SQL de verdade em um Postgres local, imitando o login do Supabase.
const ANA = "00000000-0000-0000-0000-00000000000a";
const BIA = "00000000-0000-0000-0000-00000000000b";
let db;

const como = (usuaria, sql, params) =>
  db.transaction(async (tx) => {
    await tx.query("select set_config('teste.uid', $1, true)", [usuaria || ""]);
    await tx.exec(`set local role ${usuaria ? "authenticated" : "anon"}`);
    return (await tx.query(sql, params)).rows;
  });

const aluna = {
  nome: "Teste", plano: "Light", valor: 200, dia_vencimento: 5, inicio: "2026-03-01", aulas_anteriores: 0,
  interesses: "", status: "Ativa", horarios: [{ dia: "Sáb", hora: "09:00" }], primeiro_mes_pago: true,
};
const salvar = async (quem, dados) =>
  (await como(quem, "select public.salvar_aluna($1::jsonb) as id", [JSON.stringify(dados)]))[0].id;

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('teste.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    insert into auth.users values ('${ANA}'), ('${BIA}');
  `);
  await db.exec(readFileSync("supabase/migrations/0001_inicial.sql", "utf8"));
});

describe("banco", () => {
  it("salva aluna com horário e primeiro mês pago, e edita", async () => {
    const id = await salvar(ANA, aluna);
    expect(await como(ANA, "select mes from pagamentos where aluna_id = $1", [id])).toEqual([{ mes: "2026-03" }]);
    await salvar(ANA, { ...aluna, id, nome: "Editada", horarios: [] });
    expect(await como(ANA, "select nome from alunas")).toEqual([{ nome: "Editada" }]);
    expect(await como(ANA, "select * from horarios")).toEqual([]);
  });

  it("uma professora não vê, altera, apaga nem usa dados da outra", async () => {
    const [{ id }] = await como(ANA, "select id from alunas");
    for (const t of ["alunas", "horarios", "aulas", "pagamentos", "ideias"]) {
      expect(await como(BIA, `select * from ${t}`)).toEqual([]);
    }
    await como(BIA, "update alunas set nome = 'invadida'");
    await como(BIA, "delete from alunas");
    await expect(salvar(BIA, { ...aluna, id })).rejects.toThrow("não encontrada");
    await expect(como(BIA, "insert into aulas (aluna_id, data) values ($1, '2026-03-02')", [id])).rejects.toThrow();
    await expect(
      como(BIA, "insert into aulas (aluna_id, professora_id, data) values ($1, $2, '2026-03-02')", [id, ANA]),
    ).rejects.toThrow();
    expect(await como(ANA, "select nome from alunas")).toEqual([{ nome: "Editada" }]);
  });

  it("quem não entrou não acessa nada", async () => {
    for (const t of ["alunas", "horarios", "aulas", "pagamentos", "ideias"]) {
      await expect(como(null, `select * from ${t}`)).rejects.toThrow("permission denied");
    }
    await expect(como(null, "select public.importar_backup('{}')")).rejects.toThrow("permission denied");
  });

  it("importa o backup antigo só em conta vazia", async () => {
    const { dados } = lerBackup(JSON.stringify({
      students: [{ id: "x1", name: "Antiga", plan: "Standard", price: "300", dueDay: "5", startDate: "2026-05-01", totalClasses: 3, schedule: [{ day: "Seg", time: "18:00" }] }],
      classes: [{ id: "c1", studentId: "x1", date: "2026-05-04", note: "oi" }],
      payments: {},
      ideas: [{ id: "i1", title: "Jogo", text: "", link: "", createdAt: "2026-05-02" }],
    }));
    const importar = (quem) => como(quem, "select public.importar_backup($1::jsonb)", [JSON.stringify(dados)]);
    await expect(importar(ANA)).rejects.toThrow("conta vazia");
    await importar(BIA);
    const [linha] = await como(BIA, `select
      (select count(*)::int from alunas) alunas, (select count(*)::int from horarios) horarios,
      (select count(*)::int from aulas) aulas, (select count(*)::int from pagamentos) pagamentos,
      (select count(*)::int from ideias) ideias`);
    expect(linha).toEqual({ alunas: 1, horarios: 1, aulas: 1, pagamentos: 1, ideias: 1 });
  });

  it("apagar a aluna leva junto aulas, horários e pagamentos", async () => {
    await como(BIA, "delete from alunas");
    for (const t of ["horarios", "aulas", "pagamentos"]) expect(await como(BIA, `select * from ${t}`)).toEqual([]);
  });
});
