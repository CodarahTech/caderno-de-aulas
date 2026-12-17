import { estilos, fonteMono } from "../estilos.js";
import { Horarios, SeletorMes, Situacao, Vazio } from "../componentes.jsx";
import { hoje } from "../lib/datas.js";
import { PLANOS, ativa, aulasNoMes, jaComecou, reais, situacao, totalDeAulas } from "../lib/calculos.js";

export default function Painel({ alunas, aulas, pagamentos, mes, setMes, abrirPerfil }) {
  const ativas = alunas.filter(ativa);
  const visiveis = ativas.filter((a) => jaComecou(a, mes));
  const inativas = alunas.length - ativas.length;
  const s = inativas === 1 ? "" : "s";

  return (
    <div>
      <SeletorMes mes={mes} setMes={setMes} />

      {visiveis.length === 0 ? (
        <Vazio>
          {ativas.length ? "Nenhuma aluna tinha começado nesse mês." : "Nenhuma aluna ativa no momento. Adicione uma na aba Alunas."}
        </Vazio>
      ) : (
        <div style={estilos.cardGrid}>
          {visiveis.map((aluna) => {
            const dadas = aulasNoMes(aulas, aluna.id, mes);
            const previstas = PLANOS[aluna.plano];
            return (
              <div
                key={aluna.id}
                role="button"
                tabIndex={0}
                style={{ ...estilos.card, cursor: "pointer" }}
                onClick={() => abrirPerfil(aluna.id)}
                onKeyDown={(e) => e.key === "Enter" && abrirPerfil(aluna.id)}
              >
                <div style={estilos.cardTop}>
                  <div style={estilos.cardName}>{aluna.nome}</div>
                  <div style={estilos.planTag}>{aluna.plano}</div>
                </div>
                <div style={estilos.dotsRow}>
                  {Array.from({ length: previstas }, (_, i) => (
                    <span key={i} style={{ ...estilos.dot, ...(i < dadas ? estilos.dotFilled : {}) }} />
                  ))}
                </div>
                <div style={estilos.cardMeta}>
                  <span style={{ fontFamily: fonteMono }}>{dadas}/{previstas} aulas dadas</span>
                  <Situacao valor={situacao(aluna, pagamentos, mes, hoje())} />
                </div>
                <Horarios lista={aluna.horarios} />
                <div style={estilos.cardFooter}>
                  {reais(aluna.valor)} · vence dia {aluna.dia_vencimento} · {totalDeAulas(aluna, aulas)} aulas no total
                </div>
              </div>
            );
          })}
        </div>
      )}

      {inativas > 0 && (
        <div style={{ ...estilos.listSub, marginTop: 14 }}>
          {inativas} aluna{s} inativa{s} não exibida{s} aqui. Veja na aba Alunas.
        </div>
      )}
    </div>
  );
}
