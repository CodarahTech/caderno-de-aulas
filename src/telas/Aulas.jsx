import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { cores, estilos } from "../estilos.js";
import { BotaoIcone, Campo, Vazio } from "../componentes.jsx";
import { dataBR, hoje } from "../lib/datas.js";
import { ativa } from "../lib/calculos.js";

export default function Aulas({ alunas, aulas, acoes }) {
  const ordenadas = [...alunas].sort((a, b) => ativa(b) - ativa(a));
  const [alunaId, setAlunaId] = useState(ordenadas[0]?.id || "");
  const [data, setData] = useState(hoje());
  const [observacao, setObservacao] = useState("");
  const [salvando, setSalvando] = useState(false);

  if (!alunas.length) {
    return <div><h2 style={estilos.h2}>Registrar aula</h2><Vazio>Cadastre uma aluna primeiro na aba Alunas.</Vazio></div>;
  }

  const enviar = async (e) => {
    e.preventDefault();
    setSalvando(true);
    if (await acoes.registrarAula({ aluna_id: alunaId, data, observacao: observacao.trim() })) setObservacao("");
    setSalvando(false);
  };

  const nomes = new Map(alunas.map((a) => [a.id, a.nome]));
  const ultimas = [...aulas].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 40);

  return (
    <div>
      <h2 style={estilos.h2}>Registrar aula</h2>
      <form style={estilos.formCard} onSubmit={enviar}>
        <div style={estilos.formGrid}>
          <Campo rotulo="Aluna">
            <select style={estilos.input} value={alunaId} onChange={(e) => setAlunaId(e.target.value)}>
              {ordenadas.map((a) => <option key={a.id} value={a.id}>{a.nome}{ativa(a) ? "" : " (inativa)"}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Data">
            <input style={estilos.input} type="date" required value={data} onChange={(e) => setData(e.target.value)} />
          </Campo>
          <Campo rotulo="Observação (opcional)">
            <input style={estilos.input} value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex: revisão de present perfect" />
          </Campo>
        </div>
        <div style={estilos.formActions}>
          <button type="submit" style={estilos.primaryBtn} disabled={salvando}><Plus size={16} />Registrar</button>
        </div>
      </form>

      <h3 style={estilos.h3}>Últimas aulas</h3>
      {ultimas.length === 0 ? <Vazio>Nenhuma aula registrada ainda.</Vazio> : (
        <div style={estilos.list}>
          {ultimas.map((aula) => (
            <div key={aula.id} style={estilos.listRow}>
              <div>
                <div style={estilos.listName}>{nomes.get(aula.aluna_id)}</div>
                <div style={estilos.listSub}>{dataBR(aula.data)}{aula.observacao && ` · ${aula.observacao}`}</div>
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
