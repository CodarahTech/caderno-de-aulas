import { cores, estilos } from "../estilos.js";
import { SeletorMes, Vazio } from "../componentes.jsx";
import { hoje, mesCurto, mesDe, somarMes } from "../lib/datas.js";
import { reais, resumoDoMes } from "../lib/calculos.js";

export default function Financeiro({ alunas, pagamentos, mes, setMes }) {
  const atual = resumoDoMes(alunas, pagamentos, mes);
  const historico = [-5, -4, -3, -2, -1, 0].map((n) => {
    const m = somarMes(mesDe(hoje()), n);
    return { mes: m, ...resumoDoMes(alunas, pagamentos, m) };
  });
  const maior = Math.max(1, ...historico.map((h) => h.esperado));
  const numeros = [
    ["Total esperado", atual.esperado, cores.ink],
    ["Já recebido", atual.recebido, cores.green],
    ["Ainda pendente", atual.pendente, atual.pendente > 0 ? cores.coral : cores.inkSoft],
  ];

  return (
    <div>
      <h2 style={estilos.h2}>Financeiro</h2>
      <SeletorMes mes={mes} setMes={setMes} />
      <div style={estilos.financeGrid}>
        {numeros.map(([rotulo, valor, cor]) => (
          <div key={rotulo} style={estilos.financeCard}>
            <div style={estilos.financeLabel}>{rotulo}</div>
            <div style={{ ...estilos.financeValue, color: cor }}>{reais(valor)}</div>
          </div>
        ))}
      </div>

      <h3 style={estilos.h3}>Recebido nos últimos 6 meses</h3>
      {alunas.length === 0 ? <Vazio>Cadastre alunas para ver o histórico de ganhos.</Vazio> : (
        <div style={estilos.historyList}>
          {historico.map((h) => (
            <div key={h.mes} style={estilos.historyRow}>
              <div style={estilos.historyMonth}>{mesCurto(h.mes)}</div>
              <div style={estilos.historyBarTrack}>
                <div style={{ ...estilos.historyBarFill, width: `${(h.recebido / maior) * 100}%` }} />
              </div>
              <div style={estilos.historyValue}>{reais(h.recebido)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
