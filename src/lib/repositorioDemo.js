import { criarDadosDemo } from "./dadosDemo.js";
import { hoje } from "./datas.js";

// Mesmas funções do repositório real, mas sem banco: nada é enviado nem salvo.
// Ao recarregar a página, a demo volta ao início.
export const repositorioDemo = {
  carregar: async () => criarDadosDemo(),
  salvarAluna: async (aluna) => aluna.id || crypto.randomUUID(),
  removerAluna: async () => {},
  registrarAula: async (aula) => ({ ...aula, id: crypto.randomUUID() }),
  removerAula: async () => {},
  marcarPago: async () => {},
  desmarcarPago: async () => {},
  salvarIdeia: async (ideia) => ({ criada_em: hoje(), ...ideia, id: ideia.id || crypto.randomUUID() }),
  removerIdeia: async () => {},
};
