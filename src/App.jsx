import { useEffect, useState } from "react";
import Caderno from "./Caderno.jsx";
import Login, { NovaSenha } from "./telas/Login.jsx";
import { Vazio } from "./componentes.jsx";
import { supabase } from "./lib/supabase.js";
import { repositorioSupabase } from "./lib/repositorioSupabase.js";

export default function App() {
  const [sessao, setSessao] = useState(undefined); // undefined = ainda verificando
  const [trocandoSenha, setTrocandoSenha] = useState(false);

  useEffect(() => {
    if (!supabase) return undefined;
    const { data } = supabase.auth.onAuthStateChange((evento, novaSessao) => {
      if (evento === "PASSWORD_RECOVERY") setTrocandoSenha(true);
      setSessao(novaSessao);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) {
    return <Vazio>Falta configurar VITE_SUPABASE_URL e VITE_SUPABASE_KEY. Veja o README.</Vazio>;
  }
  if (sessao === undefined) return <Vazio>Carregando caderno…</Vazio>;
  if (!sessao) return <Login />;
  if (trocandoSenha) return <NovaSenha aoTerminar={() => setTrocandoSenha(false)} />;

  return (
    <Caderno
      key={sessao.user.id}
      repositorio={repositorioSupabase}
      conta={{ email: sessao.user.email, sair: () => supabase.auth.signOut({ scope: "local" }) }}
    />
  );
}
