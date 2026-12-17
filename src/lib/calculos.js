import { mesDe, ultimoDia } from "./datas.js";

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
