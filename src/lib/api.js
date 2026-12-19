// Cliente da API do caderno. Mesma origem (/api), sessão guardada no localStorage.
const CHAVE = "caderno.sessao";
const BASE = "/api";

const ouvintes = new Set();

function lerSessao() {
  try {
    const sessao = JSON.parse(localStorage.getItem(CHAVE));
    return sessao && sessao.token ? sessao : null;
  } catch {
    return null;
  }
}

function avisar(sessao, motivo) {
  ouvintes.forEach((ouvinte) => ouvinte(sessao, motivo));
}

function guardar(sessao) {
  localStorage.setItem(CHAVE, JSON.stringify(sessao));
  avisar(sessao);
}

function limpar(motivo) {
  localStorage.removeItem(CHAVE);
  avisar(null, motivo);
}

// Lança { code, message, status } em qualquer resposta que não seja 2xx.
// Um 401 numa rota que exige login derruba a sessão. Nas rotas públicas só vira erro.
async function chamar(metodo, caminho, corpo, { publica = false } = {}) {
  const cabecalhos = {};
  if (corpo !== undefined) cabecalhos["Content-Type"] = "application/json";
  const sessao = lerSessao();
  if (sessao && !publica) cabecalhos.Authorization = `Bearer ${sessao.token}`;

  let resposta;
  try {
    resposta = await fetch(BASE + caminho, {
      method: metodo,
      headers: cabecalhos,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
  } catch {
    throw { code: "rede", message: "Sem conexão com o servidor.", status: 0 };
  }

  if (resposta.ok) {
    if (resposta.status === 204) return null;
    const texto = await resposta.text();
    return texto ? JSON.parse(texto) : null;
  }

  let erro = {};
  try {
    erro = await resposta.json();
  } catch {
    // corpo sem JSON (proxy fora do ar, por exemplo)
  }
  // Uma resposta atrasada não deve encerrar uma sessão mais recente.
  if (resposta.status === 401 && !publica && caminho !== "/auth/logout") {
    const atual = lerSessao();
    if (atual?.token === sessao?.token) limpar("expirada");
  }
  throw {
    code: erro.code || "erro_interno",
    message: erro.message || "Erro no servidor.",
    status: resposta.status,
  };
}

// Devolve { data, error } como o Login.jsx já espera.
async function tentar(promessa) {
  try {
    return { data: await promessa, error: null };
  } catch (erro) {
    return { data: null, error: erro };
  }
}

const publica = { publica: true };

export const api = {
  get: (caminho) => chamar("GET", caminho),
  post: (caminho, corpo) => chamar("POST", caminho, corpo ?? {}),
  put: (caminho, corpo) => chamar("PUT", caminho, corpo ?? {}),
  delete: (caminho) => chamar("DELETE", caminho),

  auth: {
    // Avisa o ouvinte a cada mudança de sessão. Devolve a função que cancela.
    aoMudar(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },

    // Confere a sessão guardada com o servidor. Um 401 já limpa e avisa.
    async iniciar() {
      if (!lerSessao()) {
        avisar(null);
        return;
      }
      try {
        await chamar("GET", "/auth/me");
        avisar(lerSessao());
      } catch (erro) {
        // Só o 401 encerra a sessão. A tela de dados permite tentar novamente.
        if (erro.status !== 401) avisar(lerSessao());
      }
    },

    entrar: (email, senha) =>
      tentar(chamar("POST", "/auth/login", { email, senha }, publica).then((s) => (guardar(s), s))),
    criar: (email, senha) =>
      tentar(chamar("POST", "/auth/register", { email, senha }, publica).then((s) => (guardar(s), s))),
    recuperar: (email) => tentar(chamar("POST", "/auth/recuperar", { email }, publica)),
    redefinir: (token, senhaNova) =>
      tentar(chamar("POST", "/auth/redefinir", { token, senha_nova: senhaNova }, publica).then((s) => (guardar(s), s))),

    sair() {
      // o servidor não guarda sessão, então o aviso a ele é só cortesia
      chamar("POST", "/auth/logout").catch(() => {});
      limpar("saida");
    },
  },
};
