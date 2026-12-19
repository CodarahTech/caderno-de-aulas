import { afterEach, expect, it, vi } from "vitest";
import { api } from "../src/lib/api.js";

afterEach(() => vi.unstubAllGlobals());

it("uma resposta atrasada da sessão antiga não encerra o novo login", async () => {
  let sessao = JSON.stringify({ token: "anterior" });
  vi.stubGlobal("localStorage", {
    getItem: () => sessao,
    setItem: (_, valor) => { sessao = valor; },
    removeItem: () => { sessao = null; },
  });
  const pendente = Promise.withResolvers();
  vi.stubGlobal("fetch", vi.fn()
    .mockReturnValueOnce(pendente.promise)
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(Response.json({ token: "nova" }))
    .mockResolvedValueOnce(Response.json({}, { status: 401 })));

  const avisos = vi.fn();
  const cancelar = api.auth.aoMudar(avisos);
  try {
    const dadosAntigos = api.get("/dados");
    api.auth.sair();
    expect(avisos).toHaveBeenLastCalledWith(null, "saida");
    await api.auth.entrar("teste@example.com", "senha");
    pendente.resolve(Response.json({}, { status: 401 }));
    await expect(dadosAntigos).rejects.toMatchObject({ status: 401 });
    expect(JSON.parse(sessao).token).toBe("nova");
    expect(avisos).toHaveBeenCalledTimes(2);

    await expect(api.get("/dados")).rejects.toMatchObject({ status: 401 });
    expect(avisos).toHaveBeenLastCalledWith(null, "expirada");
    expect(sessao).toBeNull();
  } finally {
    cancelar();
  }
});
