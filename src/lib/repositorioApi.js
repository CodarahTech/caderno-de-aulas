import { api } from "./api.js";

export const repositorioApi = {
  async carregar() {
    const dados = await api.get("/dados");
    return {
      alunas: dados.alunas.map((a) => ({
        ...a,
        horarios: a.horarios.map((h) => ({ dia: h.dia, hora: h.hora.slice(0, 5) })),
      })),
      aulas: dados.aulas,
      pagamentos: dados.pagamentos,
      // a API manda da mais antiga pra mais nova, e a tela quer a mais nova primeiro
      ideias: dados.ideias.reverse(),
    };
  },

  async salvarAluna(aluna) {
    const resposta = aluna.id
      ? await api.put(`/alunas/${aluna.id}`, aluna)
      : await api.post("/alunas", aluna);
    return resposta.id;
  },
  removerAluna: (id) => api.delete(`/alunas/${id}`),

  registrarAula: (aula) => api.post("/aulas", aula),
  removerAula: (id) => api.delete(`/aulas/${id}`),

  marcarPago: ({ aluna_id, mes, pago_em, valor }) =>
    api.put(`/pagamentos/${aluna_id}/${mes}`, { pago_em, valor }),
  desmarcarPago: (alunaId, mes) => api.delete(`/pagamentos/${alunaId}/${mes}`),

  salvarIdeia: ({ id, ...campos }) =>
    id ? api.put(`/ideias/${id}`, campos) : api.post("/ideias", campos),
  removerIdeia: (id) => api.delete(`/ideias/${id}`),

  importar: (dados) => api.post("/backup/importar", dados),
};
