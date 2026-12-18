import Flor from "../Flor.jsx";
import { Capa, SeletorMes, Situacao, Vazio } from "../componentes.jsx";
import { hoje, mesInteiro } from "../lib/datas.js";
import { PLANOS, ativa, aulasNoMes, jaComecou, proximaAula, reais, resumoDoMes, situacao, totalDeAulas } from "../lib/calculos.js";

export default function Painel({ alunas, aulas, pagamentos, mes, setMes, abrirPerfil }) {
  const ativas = alunas.filter(ativa);
  const visiveis = ativas.filter((a) => jaComecou(a, mes));
  const inativas = alunas.length - ativas.length;
  const s = inativas === 1 ? "" : "s";
  const dadasNoMes = visiveis.reduce((soma, a) => soma + aulasNoMes(aulas, a.id, mes), 0);
  const previstasNoMes = visiveis.reduce((soma, a) => soma + PLANOS[a.plano], 0);
  const { recebido, pendente } = resumoDoMes(alunas, pagamentos, mes);
  const proxima = proximaAula(alunas, new Date());

  return (
    <>
      <Capa alta cursiva="Minhas aulas de" titulo={mesInteiro(mes)}>
        <div className="capa-lado">
          <SeletorMes mes={mes} setMes={setMes} />
          <div className="vidro-par">
            <div className="vidro">
              <span className="rotulo">Aulas dadas</span>
              <strong className="numero">{dadasNoMes} de {previstasNoMes}</strong>
              <span>no mês</span>
            </div>
            <div className="vidro">
              <span className="rotulo">Recebido</span>
              <strong className="numero">{reais(recebido).replace(",00", "")}</strong>
              <span>{pendente > 0 ? `falta ${reais(pendente)}` : "tudo em dia"}</span>
            </div>
          </div>
          {proxima && (
            <div className="vidro">
              <span className="rotulo">Próxima aula</span>
              <strong className="numero">{proxima.quando}, {proxima.hora}</strong>
              <span>com {proxima.aluna.nome}</span>
            </div>
          )}
        </div>
      </Capa>

      <div className="pagina">
        {visiveis.length === 0 ? (
          <Vazio>
            {ativas.length ? "Nenhuma aluna tinha começado nesse mês." : "Nenhuma aluna ativa no momento. Adicione uma na aba Alunas."}
          </Vazio>
        ) : (
          <div className="alunas">
            {visiveis.map((aluna) => {
              const dadas = aulasNoMes(aulas, aluna.id, mes);
              const previstas = PLANOS[aluna.plano];
              return (
                <button key={aluna.id} type="button" className={`aluna ${aluna.plano}`} onClick={() => abrirPerfil(aluna.id)}>
                  <span>
                    <span className="nome">{aluna.nome}</span>
                    <span className="plano">Plano {aluna.plano}</span>
                  </span>
                  <Flor dadas={dadas} previstas={previstas} />
                  <span className="conta">
                    {dadas}/{previstas}
                    <small>aulas no mês<br />{totalDeAulas(aluna, aulas)} no total</small>
                  </span>
                  <span className="fim">
                    <Situacao valor={situacao(aluna, pagamentos, mes, hoje())} />
                    <span>{reais(aluna.valor)}<br />vence dia {aluna.dia_vencimento}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {inativas > 0 && (
          <p className="suave">{inativas} aluna{s} inativa{s} não aparece{inativas === 1 ? "" : "m"} aqui. Veja na aba Alunas.</p>
        )}
      </div>
    </>
  );
}
