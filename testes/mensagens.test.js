import { describe, expect, it } from "vitest";
import { mensagemErro } from "../src/lib/mensagens.js";

describe("Mensagens do caderno", () => {
  it.each([
    [{ code: "rede" }, "Sem conexão"],
    [{ code: "validacao" }, "Confira os dados"],
    [{ code: "nao_encontrado" }, "Registro não encontrado"],
    [{ code: "conta_nao_vazia" }, "conta vazia"],
    [{ code: "importacao_em_andamento" }, "em andamento"],
    [{ status: 413 }, "tamanho permitido"],
    [{ status: 403 }, "permissão"],
  ])("explica a falha %o", (erro, trecho) => {
    expect(mensagemErro(erro, "salvar")).toContain(trecho);
  });

  it("identifica a ação sem expor detalhes internos do servidor", () => {
    expect(mensagemErro({ status: 500, message: "SQL exception" }, "salvar o aluno"))
      .toBe("Não foi possível salvar o aluno. Tente novamente.");
  });
});
