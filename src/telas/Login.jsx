import { useState } from "react";
import { Botao, Campo } from "../componentes.jsx";
import { api } from "../lib/api.js";

const MENSAGENS = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
  weak_password: "Escolha uma senha mais forte.",
  nao_autenticado: "Esse link venceu ou já foi usado. Peça um novo na tela de login.",
  same_password: "A nova senha precisa ser diferente da atual.",
  signup_disabled: "Novos cadastros estão fechados no momento.",
  over_email_send_rate_limit: "Muitos e-mails em pouco tempo. Espere um pouco e tente de novo.",
  over_request_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
};
const explicar = (erro) => MENSAGENS[erro.code] || "Não deu certo. Verifique a internet e tente de novo.";

function Moldura({ titulo, children }) {
  return (
    <div className="entrada-tela">
      <header className="entrada-arte">
        <h1><span className="cursiva">Caderno </span>de aulas</h1>
      </header>
      <main className="entrada-form">
        <h2>{titulo}</h2>
        {children}
      </main>
    </div>
  );
}

const TEXTOS = {
  entrar: ["Entre no seu caderno", "Entrar"],
  criar: ["Criar conta", "Criar conta"],
  recuperar: ["Recuperar senha", "Enviar link"],
};

export default function Login() {
  const [modo, setModo] = useState("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [titulo, botao] = TEXTOS[modo];

  const mudarModo = (novo) => { setModo(novo); setAviso(""); setSenha(""); };

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setAviso("");
    let resposta;
    if (modo === "entrar") {
      resposta = await api.auth.entrar(email, senha);
    } else if (modo === "criar") {
      resposta = await api.auth.criar(email, senha);
    } else {
      resposta = await api.auth.recuperar(email);
    }
    setEnviando(false);
    if (resposta.error) setAviso(explicar(resposta.error));
    else if (modo === "criar" && !resposta.data.session) setAviso("Enviamos um link para o seu e-mail. Abra para confirmar a conta.");
    else if (modo === "recuperar") setAviso("Se houver uma conta com esse e-mail, o link chega em alguns minutos.");
  };

  return (
    <Moldura titulo={titulo}>
      <form onSubmit={enviar}>
        <Campo rotulo="E-mail">
          <input className="entrada" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Campo>
        {modo !== "recuperar" && (
          <Campo rotulo={modo === "criar" ? "Senha (mínimo 8 caracteres)" : "Senha"}>
            <input
              className="entrada"
              type="password"
              required
              minLength={modo === "criar" ? 8 : undefined}
              autoComplete={modo === "criar" ? "new-password" : "current-password"}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </Campo>
        )}
        <Botao type="submit" disabled={enviando}>{enviando ? "Aguarde…" : botao}</Botao>
        {aviso && <div role="status" className="aviso">{aviso}</div>}
      </form>
      <div className="entrada-links">
      {modo === "entrar" ? (
        <>
          <button type="button" className="botao-texto" onClick={() => mudarModo("criar")}>Criar uma conta</button>
          <button type="button" className="botao-texto" onClick={() => mudarModo("recuperar")}>Esqueci minha senha</button>
        </>
      ) : (
        <button type="button" className="botao-texto" onClick={() => mudarModo("entrar")}>Voltar para o login</button>
      )}
      </div>
    </Moldura>
  );
}

export function NovaSenha({ token, aoTerminar }) {
  const [senha, setSenha] = useState("");
  const [aviso, setAviso] = useState("");

  const enviar = async (e) => {
    e.preventDefault();
    const { error } = await api.auth.redefinir(token, senha);
    if (error) setAviso(explicar(error));
    else aoTerminar();
  };

  return (
    <Moldura titulo="Nova senha">
      <form onSubmit={enviar}>
        <Campo rotulo="Nova senha (mínimo 8 caracteres)">
          <input className="entrada" type="password" required minLength={8} autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </Campo>
        <Botao type="submit">Salvar senha</Botao>
        {aviso && <div role="status" className="aviso">{aviso}</div>}
      </form>
    </Moldura>
  );
}
