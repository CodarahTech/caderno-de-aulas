import { Capa, Vazio } from "../componentes.jsx";
import { DIAS } from "../lib/datas.js";
import { ativa } from "../lib/calculos.js";

export default function GradeHorarios({ alunas, abrirPerfil }) {
  const todos = alunas.filter(ativa).flatMap((aluna) => aluna.horarios.map((h) => ({ ...h, aluna })));
  const diaDeHoje = DIAS[(new Date().getDay() + 6) % 7];
  return (
    <>
      <Capa cursiva="Minha semana" titulo="Horários" />
      <div className="pagina">
        {todos.length === 0 ? (
          <Vazio>Nenhum horário cadastrado ainda. Adicione dias e horários na aba Alunos.</Vazio>
        ) : (
          <div className="semana">
            {DIAS.map((dia) => {
              const doDia = todos.filter((h) => h.dia === dia).sort((a, b) => a.hora.localeCompare(b.hora));
              return (
                <div key={dia} className={dia === diaDeHoje ? "hoje" : undefined}>
                  <h2>{dia}{dia === diaDeHoje && ", hoje"}</h2>
                  {doDia.length === 0 && <p className="suave">Livre</p>}
                  {doDia.map((h, i) => (
                    <button key={i} type="button" className={h.aluna.plano} onClick={() => abrirPerfil(h.aluna.id)}>
                      <strong>{h.hora}</strong>{h.aluna.nome}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
