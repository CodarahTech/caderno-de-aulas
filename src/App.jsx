import { useAviso } from "./Avisos.jsx";
import { useEffect, useState } from "react";
import Caderno from "./Caderno.jsx";
import Login, { NovaSenha } from "./telas/Login.jsx";
import { Vazio } from "./componentes.jsx";
import { api } from "./lib/api.js";
import { repositorioApi } from "./lib/repositorioApi.js";

// O link do e-mail de recuperação chega como /?redefinir=<token>.
function tokenDoLink() {
  const params = new URLSearchParams(window.location.search);
  return params.get("redefinir");
}

export default function App() {
  const avisar = useAviso();
  const [sessao, setSessao] = useState(undefined); // undefined = ainda verificando
  const [tokenSenha, setTokenSenha] = useState(tokenDoLink);

  useEffect(() => {
    // tira o token do endereço depois de guardar no estado
    if (tokenSenha) window.history.replaceState(null, "", window.location.pathname);
  }, [tokenSenha]);

  useEffect(() => {
    const cancelar = api.auth.aoMudar((atual, motivo) => {
      setSessao(atual);
      if (motivo === "expirada") avisar("Sua sessão expirou. Entre novamente.", "erro");
      if (motivo === "saida") avisar("Você saiu da conta.");
    });
    api.auth.iniciar();
    return cancelar;
  }, [avisar]);

  if (sessao === undefined) return <div className="pagina"><Vazio>Carregando caderno…</Vazio></div>;
  if (tokenSenha) return <NovaSenha token={tokenSenha} aoTerminar={() => setTokenSenha(null)} />;
  if (!sessao) return <Login />;

  return (
    <Caderno
      key={sessao.user.id}
      repositorio={repositorioApi}
      conta={{ email: sessao.user.email, sair: () => api.auth.sair() }}
    />
  );
}
