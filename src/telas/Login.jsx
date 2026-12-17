import { useState } from "react";
import { estilos } from "../estilos.js";
import { Campo } from "../componentes.jsx";
import { supabase } from "../lib/supabase.js";

const MENSAGENS = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail pelo link que enviamos antes de entrar.",
  weak_password: "Escolha uma senha mais forte.",
  same_password: "A nova senha precisa ser diferente da atual.",
  signup_disabled: "Novos cadastros estão fechados no momento.",
  over_email_send_rate_limit: "Muitos e-mails em pouco tempo. Espere um pouco e tente de novo.",
  over_request_rate_limit: "Muitas tentativas. Espere um pouco e tente de novo.",
};
const explicar = (erro) => MENSAGENS[erro.code] || "Não deu certo. Verifique a internet e tente de novo.";

function Moldura({ titulo, children }) {
  return (
    <div style={{ ...estilos.app, maxWidth: 420, margin: "24px auto" }}>
      <div style={estilos.eyebrow}>caderno de chamada</div>
      <h1 style={{ ...estilos.title, marginBottom: 18 }}>{titulo}</h1>
      {children}
    </div>
  );
}

const coluna = { ...estilos.formCard, display: "flex", flexDirection: "column", gap: 12 };
const botaoLink = { ...estilos.backBtn, marginBottom: 8, textDecoration: "underline" };

const TEXTOS = {
  entrar: ["Minhas Aulas", "Entrar"],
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
    const voltarPara = window.location.origin;
    let resposta;
    if (modo === "entrar") {
      resposta = await supabase.auth.signInWithPassword({ email, password: senha });
    } else if (modo === "criar") {
      resposta = await supabase.auth.signUp({ email, password: senha, options: { emailRedirectTo: voltarPara } });
    } else {
      resposta = await supabase.auth.resetPasswordForEmail(email, { redirectTo: voltarPara });
    }
    setEnviando(false);
    if (resposta.error) setAviso(explicar(resposta.error));
    else if (modo === "criar" && !resposta.data.session) setAviso("Enviamos um link para o seu e-mail. Abra para confirmar a conta.");
    else if (modo === "recuperar") setAviso("Se houver uma conta com esse e-mail, o link chega em alguns minutos.");
  };

  return (
    <Moldura titulo={titulo}>
      <form style={coluna} onSubmit={enviar}>
        <Campo rotulo="E-mail">
          <input style={estilos.input} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Campo>
        {modo !== "recuperar" && (
          <Campo rotulo={modo === "criar" ? "Senha (mínimo 8 caracteres)" : "Senha"}>
            <input
              style={estilos.input}
              type="password"
              required
              minLength={modo === "criar" ? 8 : undefined}
              autoComplete={modo === "criar" ? "new-password" : "current-password"}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </Campo>
        )}
        <button type="submit" disabled={enviando} style={{ ...estilos.primaryBtn, justifyContent: "center" }}>
          {enviando ? "Aguarde…" : botao}
        </button>
        {aviso && <div role="status" style={estilos.listSub}>{aviso}</div>}
      </form>
      {modo === "entrar" ? (
        <>
          <button type="button" style={botaoLink} onClick={() => mudarModo("criar")}>Criar uma conta</button>
          <button type="button" style={botaoLink} onClick={() => mudarModo("recuperar")}>Esqueci minha senha</button>
        </>
      ) : (
        <button type="button" style={botaoLink} onClick={() => mudarModo("entrar")}>Voltar para o login</button>
      )}
    </Moldura>
  );
}

export function NovaSenha({ aoTerminar }) {
  const [senha, setSenha] = useState("");
  const [aviso, setAviso] = useState("");

  const enviar = async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) setAviso(explicar(error));
    else aoTerminar();
  };

  return (
    <Moldura titulo="Nova senha">
      <form style={coluna} onSubmit={enviar}>
        <Campo rotulo="Nova senha (mínimo 8 caracteres)">
          <input style={estilos.input} type="password" required minLength={8} autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </Campo>
        <button type="submit" style={{ ...estilos.primaryBtn, justifyContent: "center" }}>Salvar senha</button>
        {aviso && <div role="status" style={estilos.listSub}>{aviso}</div>}
      </form>
    </Moldura>
  );
}
