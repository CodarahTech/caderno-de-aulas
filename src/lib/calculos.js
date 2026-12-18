import { DIAS, mesDe, paraTexto, ultimoDia } from "./datas.js";

export const PLANOS = { Light: 4, Standard: 8, Fluency: 12 };

export const reais = (valor) =>
  (Number(valor) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const ativa = (aluna) => aluna.status !== "Inativa";
export const jaComecou = (aluna, mes) => !aluna.inicio || mesDe(aluna.inicio) <= mes;

export const aulasNoMes = (aulas, alunaId, mes) =>
  aulas.filter((a) => a.aluna_id === alunaId && mesDe(a.data) === mes).length;

// Aulas dadas antes de usar o sistema + aulas registradas nele.
export const totalDeAulas = (aluna, aulas) =>
  aluna.aulas_anteriores + aulas.filter((a) => a.aluna_id === aluna.id).length;

export const pagamentoDe = (pagamentos, alunaId, mes) =>
  pagamentos.find((p) => p.aluna_id === alunaId && p.mes === mes);

export function situacao(aluna, pagamentos, mes, hoje) {
  if (pagamentoDe(pagamentos, aluna.id, mes)) return "Pago";
  const vencimento = `${mes}-${String(Math.min(aluna.dia_vencimento, ultimoDia(mes))).padStart(2, "0")}`;
  return hoje > vencimento ? "Atrasado" : "Pendente";
}

// Quem entra na cobrança do mês: ativas que já começaram, e também quem pagou
// naquele mês mesmo que hoje esteja inativa (para não sumir do histórico).
export const alunasDoMes = (alunas, pagamentos, mes) =>
  alunas.filter((a) => pagamentoDe(pagamentos, a.id, mes) || (ativa(a) && jaComecou(a, mes)));

export function resumoDoMes(alunas, pagamentos, mes) {
  let esperado = 0;
  let recebido = 0;
  for (const aluna of alunasDoMes(alunas, pagamentos, mes)) {
    const pagamento = pagamentoDe(pagamentos, aluna.id, mes);
    esperado += pagamento ? pagamento.valor : aluna.valor;
    recebido += pagamento ? pagamento.valor : 0;
  }
  return { esperado, recebido, pendente: esperado - recebido };
}

// O próximo horário fixo entre as alunas ativas, a partir de agora.
export function proximaAula(alunas, agora) {
  const diaDeHoje = (agora.getDay() + 6) % 7;
  const horaAgora = `${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`;
  const candidatas = alunas.filter(ativa).flatMap((aluna) =>
    aluna.horarios.map(({ dia, hora }) => {
      let faltam = (DIAS.indexOf(dia) - diaDeHoje + 7) % 7;
      if (faltam === 0 && hora < horaAgora) faltam = 7;
      const data = paraTexto(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + faltam));
      const quando = faltam === 0 ? "Hoje" : faltam === 1 ? "Amanhã" : dia;
      return { aluna, data, hora, quando };
    }),
  );
  return candidatas
    .filter(({ aluna, data }) => !aluna.inicio || aluna.inicio <= data)
    .sort((a, b) => `${a.data}${a.hora}`.localeCompare(`${b.data}${b.hora}`))[0];
}
