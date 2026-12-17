import { useCallback, useEffect, useState } from "react";
import { BookOpen, Calendar, Clock, Lightbulb, Settings, TrendingUp, Users, Wallet } from "lucide-react";
import { estilos, cores } from "./estilos.js";
import { Vazio } from "./componentes.jsx";
import { hoje, mesDe } from "./lib/datas.js";
import { ativa } from "./lib/calculos.js";
import Painel from "./telas/Painel.jsx";
import Alunas from "./telas/Alunas.jsx";
import Perfil from "./telas/Perfil.jsx";
import Aulas from "./telas/Aulas.jsx";
import Pagamentos from "./telas/Pagamentos.jsx";
import Financeiro from "./telas/Financeiro.jsx";
import GradeHorarios from "./telas/GradeHorarios.jsx";
import Ideias from "./telas/Ideias.jsx";
import Conta from "./telas/Conta.jsx";

const ABAS = [
  ["painel", "Painel", BookOpen],
  ["alunas", "Alunas", Users],
  ["aulas", "Registrar aula", Calendar],
  ["pagamentos", "Pagamentos", Wallet],
  ["financeiro", "Financeiro", TrendingUp],
  ["horarios", "Horários", Clock],
  ["ideias", "Ideias de aula", Lightbulb],
];

export default function Caderno({ repositorio, conta }) {
  const [dados, setDados] = useState(null);
  const [aba, setAba] = useState("painel");
  const [mes, setMes] = useState(mesDe(hoje()));
  const [perfilId, setPerfilId] = useState(null);
  const [editarId, setEditarId] = useState(null);
  const [erro, setErro] = useState("");

  const recarregar = useCallback(async () => {
    try {
      setDados(await repositorio.carregar());
      setErro("");
    } catch (e) {
      console.error(e);
      setErro("Não consegui carregar seus dados. Verifique a internet e tente de novo.");
    }
  }, [repositorio]);

  useEffect(() => { recarregar(); }, [recarregar]);

  // Grava primeiro e só depois atualiza a tela, para ela nunca mostrar algo que não foi salvo.
  const gravar = async (operacao, atualizar) => {
    try {
      const resultado = await operacao();
      setDados((atual) => ({ ...atual, ...atualizar(atual, resultado) }));
      setErro("");
      return true;
    } catch (e) {
      console.error(e);
      setErro("Não consegui salvar. Nada foi alterado, tente de novo.");
      return false;
    }
  };

  const trocar = (lista, item) => lista.map((x) => (x.id === item.id ? item : x));
  const semId = (lista, id) => lista.filter((x) => x.id !== id);

  const acoes = {
    salvarAluna: ({ primeiro_mes_pago, ...aluna }) =>
      gravar(
        () => repositorio.salvarAluna({ ...aluna, primeiro_mes_pago }),
        (d, id) => {
          const salva = { ...aluna, id };
          if (aluna.id) return { alunas: trocar(d.alunas, salva) };
          const primeiro = primeiro_mes_pago && aluna.inicio
            ? [{ aluna_id: id, mes: mesDe(aluna.inicio), pago_em: aluna.inicio, valor: aluna.valor }]
            : [];
          return { alunas: [...d.alunas, salva], pagamentos: [...d.pagamentos, ...primeiro] };
        },
      ),
    alternarStatus: (aluna) =>
      acoes.salvarAluna({ ...aluna, status: ativa(aluna) ? "Inativa" : "Ativa" }),
    removerAluna: async (aluna) => {
      const certeza = window.confirm(
        `Apagar ${aluna.nome}? As aulas e os pagamentos dela também serão apagados, e não dá para desfazer. ` +
        "Para guardar o histórico, prefira deixar como inativa.",
      );
      if (!certeza) return false;
      return gravar(
        () => repositorio.removerAluna(aluna.id),
        (d) => ({
          alunas: semId(d.alunas, aluna.id),
          aulas: d.aulas.filter((a) => a.aluna_id !== aluna.id),
          pagamentos: d.pagamentos.filter((p) => p.aluna_id !== aluna.id),
        }),
      );
    },
    registrarAula: (aula) =>
      gravar(() => repositorio.registrarAula(aula), (d, nova) => ({ aulas: [...d.aulas, nova] })),
    removerAula: (id) =>
      window.confirm("Apagar esta aula?") &&
      gravar(() => repositorio.removerAula(id), (d) => ({ aulas: semId(d.aulas, id) })),
    marcarPago: (aluna, mesPago) => {
      const pagamento = { aluna_id: aluna.id, mes: mesPago, pago_em: hoje(), valor: aluna.valor };
      return gravar(
        () => repositorio.marcarPago(pagamento),
        (d) => ({
          pagamentos: [...d.pagamentos.filter((p) => !(p.aluna_id === aluna.id && p.mes === mesPago)), pagamento],
        }),
      );
    },
    desmarcarPago: (aluna, mesPago) =>
      gravar(
        () => repositorio.desmarcarPago(aluna.id, mesPago),
        (d) => ({ pagamentos: d.pagamentos.filter((p) => !(p.aluna_id === aluna.id && p.mes === mesPago)) }),
      ),
    salvarIdeia: (ideia) =>
      gravar(
        () => repositorio.salvarIdeia(ideia),
        (d, salva) => ({ ideias: ideia.id ? trocar(d.ideias, salva) : [salva, ...d.ideias] }),
      ),
    removerIdeia: (id) =>
      window.confirm("Apagar esta ideia?") &&
      gravar(() => repositorio.removerIdeia(id), (d) => ({ ideias: semId(d.ideias, id) })),
  };

  const avisoErro = erro && (
    <div role="alert" style={{ ...estilos.empty, color: cores.coral, marginBottom: 14 }}>{erro}</div>
  );

  if (!dados) {
    return (
      <div style={estilos.app}>
        {avisoErro || <Vazio>Carregando caderno…</Vazio>}
        {erro && <button type="button" style={estilos.primaryBtn} onClick={recarregar}>Tentar de novo</button>}
      </div>
    );
  }

  const irPara = (novaAba) => { setPerfilId(null); setEditarId(null); setAba(novaAba); };
  const abas = conta ? [...ABAS, ["conta", "Conta", Settings]] : ABAS;
  const perfil = dados.alunas.find((a) => a.id === perfilId);
  const props = { ...dados, acoes, mes, setMes, abrirPerfil: setPerfilId };
  const total = dados.alunas.length;

  return (
    <div style={estilos.app}>
      <header style={estilos.header}>
        <div>
          <div style={estilos.eyebrow}>caderno de chamada</div>
          <h1 style={estilos.title}>Minhas Aulas</h1>
        </div>
        <div style={estilos.badge}>{total} aluna{total === 1 ? "" : "s"}</div>
      </header>

      <nav style={estilos.nav}>
        {abas.map(([id, rotulo, Icone]) => (
          <button
            key={id}
            type="button"
            aria-current={aba === id ? "page" : undefined}
            onClick={() => irPara(id)}
            style={{ ...estilos.navBtn, ...(aba === id ? estilos.navBtnActive : {}) }}
          >
            <Icone size={16} /><span>{rotulo}</span>
          </button>
        ))}
      </nav>

      {avisoErro}

      <main style={estilos.main}>
        {perfil ? (
          <Perfil
            {...props}
            aluna={perfil}
            voltar={() => setPerfilId(null)}
            editar={() => { setEditarId(perfil.id); setAba("alunas"); setPerfilId(null); }}
          />
        ) : (
          <>
            {aba === "painel" && <Painel {...props} />}
            {aba === "alunas" && <Alunas {...props} editarId={editarId} />}
            {aba === "aulas" && <Aulas {...props} />}
            {aba === "pagamentos" && <Pagamentos {...props} />}
            {aba === "financeiro" && <Financeiro {...props} />}
            {aba === "horarios" && <GradeHorarios {...props} />}
            {aba === "ideias" && <Ideias {...props} />}
            {aba === "conta" && <Conta dados={dados} conta={conta} importar={repositorio.importar} recarregar={recarregar} />}
          </>
        )}
      </main>
    </div>
  );
}
