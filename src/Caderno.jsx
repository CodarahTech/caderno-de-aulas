import { useAviso } from "./Avisos.jsx";
import { mensagemErro } from "./lib/mensagens.js";
import { useCallback, useEffect, useState } from "react";
import { User } from "lucide-react";
import Flor from "./Flor.jsx";
import { Botao, Vazio } from "./componentes.jsx";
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
  ["painel", "Painel"],
  ["alunas", "Alunos"],
  ["aulas", "Registrar aula"],
  ["pagamentos", "Pagamentos"],
  ["financeiro", "Financeiro"],
  ["horarios", "Horários"],
  ["ideias", "Ideias"],
];

export default function Caderno({ repositorio, conta }) {
  const avisar = useAviso();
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
      return true;
    } catch (e) {
      if (e.status !== 401) setErro(mensagemErro(e, "carregar seus dados"));
      return false;
    }
  }, [repositorio]);

  useEffect(() => { recarregar(); }, [recarregar]);
  useEffect(() => { window.scrollTo(0, 0); }, [aba, perfilId]);

  // Grava primeiro e só depois atualiza a tela, para ela nunca mostrar algo que não foi salvo.
  const gravar = async (acao, sucesso, operacao, atualizar) => {
    try {
      const resultado = await operacao();
      setDados((atual) => ({ ...atual, ...atualizar(atual, resultado) }));
      avisar(sucesso);
      return true;
    } catch (e) {
      if (e.status !== 401) avisar(mensagemErro(e, acao), "erro");
      return false;
    }
  };

  const trocar = (lista, item) => lista.map((x) => (x.id === item.id ? item : x));
  const semId = (lista, id) => lista.filter((x) => x.id !== id);

  const acoes = {
    salvarAluna: ({ primeiro_mes_pago, ...aluna }, sucesso = aluna.id ? "Aluno atualizado." : "Aluno salvo.") =>
      gravar(
        "salvar o aluno", sucesso,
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
      acoes.salvarAluna(
        { ...aluna, status: ativa(aluna) ? "Inativa" : "Ativa" },
        ativa(aluna) ? "Aluno marcado como inativo." : "Aluno reativado.",
      ),
    removerAluna: async (aluna) => {
      const certeza = window.confirm(
        `Apagar ${aluna.nome}? As aulas e os pagamentos dele também serão apagados, e não dá para desfazer. ` +
        "Para guardar o histórico, prefira marcar o aluno como inativo.",
      );
      if (!certeza) return false;
      return gravar(
        "apagar o aluno", "Aluno apagado.",
        () => repositorio.removerAluna(aluna.id),
        (d) => ({
          alunas: semId(d.alunas, aluna.id),
          aulas: d.aulas.filter((a) => a.aluna_id !== aluna.id),
          pagamentos: d.pagamentos.filter((p) => p.aluna_id !== aluna.id),
        }),
      );
    },
    registrarAula: (aula) =>
      gravar(
        "registrar a aula", "Aula registrada.",
        () => repositorio.registrarAula(aula),
        (d, nova) => ({ aulas: [...d.aulas, nova] }),
      ),
    removerAula: (id) =>
      window.confirm("Apagar esta aula?") &&
      gravar(
        "apagar a aula", "Aula apagada.",
        () => repositorio.removerAula(id),
        (d) => ({ aulas: semId(d.aulas, id) }),
      ),
    marcarPago: (aluna, mesPago) => {
      const pagamento = { aluna_id: aluna.id, mes: mesPago, pago_em: hoje(), valor: aluna.valor };
      return gravar(
        "registrar o pagamento", "Pagamento registrado.",
        () => repositorio.marcarPago(pagamento),
        (d) => ({
          pagamentos: [...d.pagamentos.filter((p) => !(p.aluna_id === aluna.id && p.mes === mesPago)), pagamento],
        }),
      );
    },
    desmarcarPago: (aluna, mesPago) =>
      gravar(
        "desfazer o pagamento", "Pagamento desfeito.",
        () => repositorio.desmarcarPago(aluna.id, mesPago),
        (d) => ({ pagamentos: d.pagamentos.filter((p) => !(p.aluna_id === aluna.id && p.mes === mesPago)) }),
      ),
    salvarIdeia: (ideia) =>
      gravar(
        "salvar a ideia", ideia.id ? "Ideia atualizada." : "Ideia salva.",
        () => repositorio.salvarIdeia(ideia),
        (d, salva) => ({ ideias: ideia.id ? trocar(d.ideias, salva) : [salva, ...d.ideias] }),
      ),
    removerIdeia: (id) =>
      window.confirm("Apagar esta ideia?") &&
      gravar(
        "apagar a ideia", "Ideia apagada.",
        () => repositorio.removerIdeia(id),
        (d) => ({ ideias: semId(d.ideias, id) }),
      ),
  };

  const avisoErro = erro && <div role="alert" className="aviso erro">{erro}</div>;

  if (!dados) {
    return (
      <div className="pagina">
        {avisoErro || <Vazio>Carregando caderno…</Vazio>}
        {erro && <Botao onClick={recarregar}>Tentar de novo</Botao>}
      </div>
    );
  }

  const irPara = (novaAba) => { avisar(null); setPerfilId(null); setEditarId(null); setAba(novaAba); };
  const perfil = dados.alunas.find((a) => a.id === perfilId);
  const props = { ...dados, acoes, mes, setMes, abrirPerfil: setPerfilId };
  const atual = (id) => (aba === id ? "page" : undefined);

  return (
    <>
      <nav className="menu" aria-label="Seções do caderno">
        <div>
          <button type="button" className="menu-redondo inicio" aria-label="Ir para o painel" onClick={() => irPara("painel")}><Flor dadas={8} previstas={8} /></button>
          <div className="menu-abas">
            {ABAS.map(([id, rotulo]) => (
              <button
                key={id}
                type="button"
                aria-current={atual(id)}
                onClick={(e) => { irPara(id); e.currentTarget.scrollIntoView({ inline: "center", block: "nearest" }); }}
              >
                {rotulo}
              </button>
            ))}
          </div>
          {conta ? (
            <button type="button" className="menu-redondo" aria-label="Conta" title="Conta" aria-current={atual("conta")} onClick={() => irPara("conta")}><User size={20} /></button>
          ) : <span className="menu-vago" />}
        </div>
      </nav>

      <main>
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
      <div className="friso" aria-hidden="true" />
    </>
  );
}
