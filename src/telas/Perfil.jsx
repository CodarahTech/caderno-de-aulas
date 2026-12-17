import { ChevronLeft, Pencil, Trash2 } from "lucide-react";
import { cores, estilos } from "../estilos.js";
import { BotaoIcone, Horarios, Interesses, Situacao, Vazio } from "../componentes.jsx";
import { dataBR } from "../lib/datas.js";
import { reais, totalDeAulas } from "../lib/calculos.js";

export default function Perfil({ aluna, aulas, acoes, voltar, editar }) {
  const historico = aulas.filter((a) => a.aluna_id === aluna.id).sort((a, b) => b.data.localeCompare(a.data));
  const numeros = [
    ["Valor mensal", reais(aluna.valor)],
    ["Vencimento", `dia ${aluna.dia_vencimento}`],
    ["Aluna desde", aluna.inicio ? dataBR(aluna.inicio) : "—"],
    ["Aulas no total", totalDeAulas(aluna, aulas)],
  ];

  return (
    <div>
      <button type="button" style={estilos.backBtn} onClick={voltar}><ChevronLeft size={16} />Voltar</button>

      <div style={estilos.profileHeader}>
        <div>
          <h2 style={{ ...estilos.h2, marginBottom: 4 }}>{aluna.nome}</h2>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={estilos.planTag}>{aluna.plano}</span>
            <Situacao valor={aluna.status} onClick={() => acoes.alternarStatus(aluna)} />
          </div>
        </div>
        <div style={estilos.rowActions}>
          <button type="button" style={estilos.ghostBtn} onClick={editar}><Pencil size={14} />Editar</button>
          <BotaoIcone rotulo="Apagar aluna" estilo={{ color: cores.coral }} onClick={() => acoes.removerAluna(aluna)}>
            <Trash2 size={15} />
          </BotaoIcone>
        </div>
      </div>

      <div style={estilos.profileInfoGrid}>
        {numeros.map(([rotulo, valor]) => (
          <div key={rotulo} style={estilos.financeCard}>
            <div style={estilos.financeLabel}>{rotulo}</div>
            <div style={estilos.financeValue}>{valor}</div>
          </div>
        ))}
      </div>

      {aluna.interesses.trim() && <><h3 style={estilos.h3}>Interesses</h3><Interesses texto={aluna.interesses} /></>}
      {aluna.horarios.length > 0 && <><h3 style={estilos.h3}>Horários fixos</h3><Horarios lista={aluna.horarios} /></>}

      <h3 style={estilos.h3}>Histórico de aulas</h3>
      {historico.length === 0 ? (
        <Vazio>Nenhuma aula registrada ainda para essa aluna.</Vazio>
      ) : (
        <div style={estilos.list}>
          {historico.map((aula) => (
            <div key={aula.id} style={estilos.listRow}>
              <div>
                <div style={estilos.listName}>{dataBR(aula.data)}</div>
                {aula.observacao && <div style={estilos.listSub}>{aula.observacao}</div>}
              </div>
              <BotaoIcone rotulo="Apagar aula" estilo={{ color: cores.coral }} onClick={() => acoes.removerAula(aula.id)}>
                <Trash2 size={15} />
              </BotaoIcone>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
