import { Capa, SeletorMes, Vazio } from "../componentes.jsx";
import { hoje, mesCurto, mesDe, mesInteiro, somarMes } from "../lib/datas.js";
import { reais, resumoDoMes } from "../lib/calculos.js";

export default function Financeiro({ alunas, pagamentos, mes, setMes }) {
  const atual = resumoDoMes(alunas, pagamentos, mes);
  const historico = [-5, -4, -3, -2, -1, 0].map((n) => {
    const m = somarMes(mesDe(hoje()), n);
    return { mes: m, ...resumoDoMes(alunas, pagamentos, m) };
  });
  const maior = Math.max(1, ...historico.map((h) => h.esperado));

  return (
    <>
      <Capa cursiva={`Em ${mesInteiro(mes)}`} titulo="Financeiro"><SeletorMes mes={mes} setMes={setMes} /></Capa>
      <div className="pagina">
        <div className="numeros">
          <div>Esperado<strong>{reais(atual.esperado)}</strong></div>
          <div>Recebido<strong>{reais(atual.recebido)}</strong></div>
          <div>Falta receber<strong>{reais(atual.pendente)}</strong></div>
        </div>

        <h2>Recebido nos últimos 6 meses</h2>
        {alunas.length === 0 ? <Vazio>Cadastre alunos para ver o histórico de ganhos.</Vazio> : (
          <div className="grafico">
            {historico.map((h) => (
              <div key={h.mes}>
                <div className="trilho"><div className="barra" style={{ height: `${(h.recebido / maior) * 100}%` }} /></div>
                <strong>{reais(h.recebido)}</strong>
                <span className="suave">{mesCurto(h.mes)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
