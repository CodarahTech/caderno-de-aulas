import { estilos } from "../estilos.js";
import { Vazio } from "../componentes.jsx";
import { DIAS } from "../lib/datas.js";
import { ativa } from "../lib/calculos.js";

export default function GradeHorarios({ alunas }) {
  const todos = alunas.filter(ativa).flatMap((a) => a.horarios.map((h) => ({ ...h, nome: a.nome })));
  return (
    <div>
      <h2 style={estilos.h2}>Visão geral dos horários</h2>
      {todos.length === 0 ? (
        <Vazio>Nenhum horário cadastrado ainda. Adicione dias e horários na aba Alunas.</Vazio>
      ) : (
        <div style={estilos.weekGrid}>
          {DIAS.map((dia) => {
            const doDia = todos.filter((h) => h.dia === dia).sort((a, b) => a.hora.localeCompare(b.hora));
            return (
              <div key={dia} style={estilos.weekCol}>
                <div style={estilos.weekDayHeader}>{dia}</div>
                {doDia.length === 0 && <div style={estilos.weekEmpty}>—</div>}
                {doDia.map((h, i) => (
                  <div key={i} style={estilos.weekSlot}>
                    <span style={estilos.weekTime}>{h.hora}</span>
                    <span style={estilos.weekName}>{h.nome}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
