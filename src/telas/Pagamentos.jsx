import { Capa, SeletorMes, Situacao, Vazio } from "../componentes.jsx";
import { dataBR, hoje, mesInteiro } from "../lib/datas.js";
import { alunasDoMes, pagamentoDe, reais, situacao } from "../lib/calculos.js";

export default function Pagamentos({ alunas, pagamentos, mes, setMes, acoes }) {
  const lista = alunasDoMes(alunas, pagamentos, mes);
  return (
    <>
      <Capa cursiva={`Em ${mesInteiro(mes)}`} titulo="Pagamentos"><SeletorMes mes={mes} setMes={setMes} /></Capa>
      <div className="pagina">
        {lista.length === 0 ? <Vazio>Nenhuma aluna com mensalidade nesse mês.</Vazio> : (
          <div className="linhas">
            {lista.map((aluna) => {
              const pagamento = pagamentoDe(pagamentos, aluna.id, mes);
              const estado = situacao(aluna, pagamentos, mes, hoje());
              return (
                <div key={aluna.id} className="linha quebra">
                  <div>
                    <div className="nome">{aluna.nome}</div>
                    <div className="suave">
                      {reais(pagamento ? pagamento.valor : aluna.valor)},{" "}
                      {pagamento ? `pago em ${dataBR(pagamento.pago_em)}` : `vence dia ${aluna.dia_vencimento}`}
                    </div>
                  </div>
                  <Situacao
                    valor={estado}
                    onClick={() => (pagamento ? acoes.desmarcarPago(aluna, mes) : acoes.marcarPago(aluna, mes))}
                  >
                    {pagamento ? "Pago ✓" : estado === "Atrasado" ? "Atrasado, marcar como pago" : "Marcar como pago"}
                  </Situacao>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
