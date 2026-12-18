import { ChevronLeft, Pencil, Trash2 } from "lucide-react";
import Flor from "../Flor.jsx";
import { BotaoIcone, Capa, Horarios, Interesses, Situacao, Vazio } from "../componentes.jsx";
import { dataBR, hoje, mesDe, mesInteiro } from "../lib/datas.js";
import { PLANOS, aulasNoMes, reais, totalDeAulas } from "../lib/calculos.js";

export default function Perfil({ aluna, aulas, acoes, voltar, editar }) {
  const historico = aulas.filter((a) => a.aluna_id === aluna.id).sort((a, b) => b.data.localeCompare(a.data));
  const mes = mesDe(hoje());
  const dadas = aulasNoMes(aulas, aluna.id, mes);
  const previstas = PLANOS[aluna.plano];

  return (
    <>
      <Capa cursiva={`Plano ${aluna.plano}`} titulo={aluna.nome} />
      <div className="pagina">
        <div className="topo">
          <button type="button" className="botao-leve" onClick={voltar}><ChevronLeft size={18} />Voltar</button>
          <div className="acoes">
            <Situacao valor={aluna.status} onClick={() => acoes.alternarStatus(aluna)} />
            <button type="button" className="botao-leve" onClick={editar}><Pencil size={16} />Editar</button>
            <BotaoIcone rotulo="Apagar aluno" perigo onClick={() => acoes.removerAluna(aluna)}><Trash2 size={18} /></BotaoIcone>
          </div>
        </div>

        <div className="folha com-flor">
          <div className="folha" style={{ padding: 0 }}>
            <div className="numeros">
              <div>Mensalidade<strong>{reais(aluna.valor)}</strong>vence dia {aluna.dia_vencimento}</div>
              <div>Aulas no total<strong>{totalDeAulas(aluna, aulas)}</strong>{aluna.inicio && `desde ${dataBR(aluna.inicio)}`}</div>
            </div>
            {(aluna.interesses.trim() || aluna.horarios.length > 0) && (
              <div><Horarios lista={aluna.horarios} /><Interesses texto={aluna.interesses} /></div>
            )}
          </div>
          <figure>
            <Flor dadas={dadas} previstas={previstas} />
            <figcaption>{dadas} de {previstas} aulas em {mesInteiro(mes)}</figcaption>
          </figure>
        </div>

        <h2>Histórico de aulas</h2>
        {historico.length === 0 ? (
          <Vazio>Nenhuma aula registrada ainda para esse aluno.</Vazio>
        ) : (
          <div className="linhas">
            {historico.map((aula) => (
              <div key={aula.id} className="linha">
                <div>
                  <div className="nome">{dataBR(aula.data)}</div>
                  {aula.observacao && <div className="suave">{aula.observacao}</div>}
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
