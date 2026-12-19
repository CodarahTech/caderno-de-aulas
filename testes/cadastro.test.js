import { afterEach, expect, it, vi } from "vitest";
import { api } from "../src/lib/api.js";

afterEach(() => vi.unstubAllGlobals());

it("inicia a sessão no cadastro bem-sucedido e não salva sessão quando o pedido falha", async () => {
  const email = "teste@example.org";
  const senha = "senhaDeTeste";
  const sessao = { token: "sessao", user: { email } };
  const salvar = vi.fn();
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: salvar });
  const enviar = vi.fn()
    .mockResolvedValueOnce(Response.json({ code: "validacao" }, { status: 422 }))
    .mockResolvedValueOnce(Response.json(sessao, { status: 201 }));
  vi.stubGlobal("fetch", enviar);

  const falha = await api.auth.criar(email, senha);
  expect(falha.error.code).toBe("validacao");
  expect(salvar).not.toHaveBeenCalled();

  expect(await api.auth.criar(email, senha)).toEqual({ data: sessao, error: null });
  expect(enviar).toHaveBeenLastCalledWith("/api/auth/register", expect.objectContaining({
    body: JSON.stringify({ email, senha }),
  }));
  expect(salvar).toHaveBeenCalledWith("caderno.sessao", JSON.stringify(sessao));
});
