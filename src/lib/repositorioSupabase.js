import { supabase } from "./supabase.js";

async function ok(consulta) {
  const { data, error } = await consulta;
  if (error) throw error;
  return data;
}

// O Supabase devolve no máximo 1000 linhas por vez, então busca em páginas.
async function todas(tabela, colunas, ordem) {
  const TAMANHO = 1000;
  const linhas = [];
  for (let inicio = 0; ; inicio += TAMANHO) {
    let consulta = supabase.from(tabela).select(colunas);
    for (const coluna of ordem) consulta = consulta.order(coluna);
    const pagina = await ok(consulta.range(inicio, inicio + TAMANHO - 1));
    linhas.push(...pagina);
    if (pagina.length < TAMANHO) return linhas;
  }
}

const AULA = "id, aluna_id, data, observacao";
const PAGAMENTO = "aluna_id, mes, pago_em, valor";
const IDEIA = "id, titulo, texto, link, criada_em";

export const repositorioSupabase = {
  async carregar() {
    const [alunas, horarios, aulas, pagamentos, ideias] = await Promise.all([
      todas(
        "alunas",
        "id, nome, plano, valor, dia_vencimento, inicio, aulas_anteriores, interesses, status",
        ["criada_em", "id"],
      ),
      todas("horarios", "id, aluna_id, dia, hora", ["id"]),
      todas("aulas", AULA, ["data", "id"]),
      todas("pagamentos", PAGAMENTO, ["mes", "aluna_id"]),
      todas("ideias", IDEIA, ["criada_em", "id"]),
    ]);
    return {
      alunas: alunas.map((a) => ({
        ...a,
        horarios: horarios
          .filter((h) => h.aluna_id === a.id)
          .map((h) => ({ dia: h.dia, hora: h.hora.slice(0, 5) })),
      })),
      aulas,
      pagamentos,
      ideias: ideias.reverse(),
    };
  },

  salvarAluna: (aluna) => ok(supabase.rpc("salvar_aluna", { p: aluna })),
  removerAluna: (id) => ok(supabase.from("alunas").delete().eq("id", id)),

  registrarAula: (aula) => ok(supabase.from("aulas").insert(aula).select(AULA).single()),
  removerAula: (id) => ok(supabase.from("aulas").delete().eq("id", id)),

  marcarPago: (pagamento) =>
    ok(supabase.from("pagamentos").upsert(pagamento, { onConflict: "aluna_id,mes" })),
  desmarcarPago: (alunaId, mes) =>
    ok(supabase.from("pagamentos").delete().eq("aluna_id", alunaId).eq("mes", mes)),

  salvarIdeia: ({ id, ...campos }) =>
    id
      ? ok(supabase.from("ideias").update(campos).eq("id", id).select(IDEIA).single())
      : ok(supabase.from("ideias").insert(campos).select(IDEIA).single()),
  removerIdeia: (id) => ok(supabase.from("ideias").delete().eq("id", id)),

  importar: (dados) => ok(supabase.rpc("importar_backup", { p: dados })),
};
