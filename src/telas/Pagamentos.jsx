import { estilos } from "../estilos.js";
import { SeletorMes, Situacao, Vazio } from "../componentes.jsx";
import { dataBR, hoje } from "../lib/datas.js";
import { PLANOS, alunasDoMes, aulasNoMes, pagamentoDe, reais, situacao } from "../lib/calculos.js";

export default function Pagamentos({ alunas, aulas, pagamentos, mes, setMes, acoes }) {
  const lista = alunasDoMes(alunas, pagamentos, mes);
  return (
    <div>
      <h2 style={estilos.h2}>Pagamentos</h2>
      <SeletorMes mes={mes} setMes={setMes} />
      {lista.length === 0 ? <Vazio>Nenhuma aluna com mensalidade nesse mês.</Vazio> : (
        <div style={estilos.list}>
          {lista.map((aluna) => {
            const pagamento = pagamentoDe(pagamentos, aluna.id, mes);
            const estado = situacao(aluna, pagamentos, mes, hoje());
            return (
              <div key={aluna.id} style={{ ...estilos.listRow, gap: 10 }}>
                <div>
                  <div style={estilos.listName}>{aluna.nome}</div>
                  <div style={estilos.listSub}>
                    {reais(pagamento ? pagamento.valor : aluna.valor)}
                    {pagamento ? ` · pago em ${dataBR(pagamento.pago_em)}` : ` · vence dia ${aluna.dia_vencimento}`}
                    {" · "}{aulasNoMes(aulas, aluna.id, mes)}/{PLANOS[aluna.plano]} aulas dadas
                  </div>
                </div>
                <Situacao
                  valor={estado}
                  onClick={() => (pagamento ? acoes.desmarcarPago(aluna, mes) : acoes.marcarPago(aluna, mes))}
                >
                  {pagamento ? "Pago ✓" : estado === "Atrasado" ? "Atrasado · marcar como pago" : "Marcar como pago"}
                </Situacao>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
