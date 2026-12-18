import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import Flor from "../Flor.jsx";
import { Botao, BotaoIcone, Campo, Capa, Vazio } from "../componentes.jsx";
import { dataBR, hoje, mesDe, mesInteiro } from "../lib/datas.js";
import { PLANOS, ativa, aulasNoMes } from "../lib/calculos.js";

export default function Aulas({ alunas, aulas, acoes }) {
  const ordenadas = [...alunas].sort((a, b) => ativa(b) - ativa(a));
  const [alunaId, setAlunaId] = useState(ordenadas[0]?.id || "");
  const [data, setData] = useState(hoje());
  const [observacao, setObservacao] = useState("");
  const [salvando, setSalvando] = useState(false);

  if (!alunas.length) {
    return <><Capa titulo="Registrar aula" /><div className="pagina"><Vazio>Cadastre uma aluna primeiro na aba Alunas.</Vazio></div></>;
  }

  const enviar = async (e) => {
    e.preventDefault();
    setSalvando(true);
    if (await acoes.registrarAula({ aluna_id: alunaId, data, observacao: observacao.trim() })) setObservacao("");
    setSalvando(false);
  };

  const nomes = new Map(alunas.map((a) => [a.id, a.nome]));
  const ultimas = [...aulas].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 40);
  const escolhida = alunas.find((a) => a.id === alunaId);
  const mes = mesDe(data || hoje());
  const dadas = escolhida ? aulasNoMes(aulas, alunaId, mes) : 0;

  return (
    <>
      <Capa titulo="Registrar aula" />
      <div className="pagina">
        <form className="folha com-flor" onSubmit={enviar}>
          <div className="folha" style={{ padding: 0 }}>
            <div className="campos">
              <Campo rotulo="Aluna">
                <select className="entrada" value={alunaId} onChange={(e) => setAlunaId(e.target.value)}>
                  {ordenadas.map((a) => <option key={a.id} value={a.id}>{a.nome}{ativa(a) ? "" : " (inativa)"}</option>)}
                </select>
              </Campo>
              <Campo rotulo="Data">
                <input className="entrada" type="date" required value={data} onChange={(e) => setData(e.target.value)} />
              </Campo>
            </div>
            <Campo rotulo="Observação (opcional)">
              <input className="entrada" value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex: revisão de present perfect" />
            </Campo>
            <Botao type="submit" disabled={salvando} Icone={Plus}>Registrar aula</Botao>
          </div>
          {escolhida && (
            <figure>
              <Flor key={`${alunaId}${mes}`} dadas={dadas} previstas={PLANOS[escolhida.plano]} />
              <figcaption aria-live="polite">{dadas} de {PLANOS[escolhida.plano]} aulas em {mesInteiro(mes)}</figcaption>
            </figure>
          )}
        </form>

        <h2>Últimas aulas</h2>
        {ultimas.length === 0 ? <Vazio>Nenhuma aula registrada ainda.</Vazio> : (
          <div className="linhas">
            {ultimas.map((aula) => (
              <div key={aula.id} className="linha">
                <div>
                  <div className="nome">{nomes.get(aula.aluna_id)}</div>
                  <div className="suave">{dataBR(aula.data)}{aula.observacao && `, ${aula.observacao}`}</div>
                </div>
                <BotaoIcone rotulo="Apagar aula" perigo onClick={() => acoes.removerAula(aula.id)}><Trash2 size={18} /></BotaoIcone>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
