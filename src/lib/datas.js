// Datas são sempre texto "AAAA-MM-DD" e meses "AAAA-MM".
// Não use new Date("AAAA-MM-DD"): o navegador lê como horário de Londres e,
// no Brasil, o dia 1º vira o último dia do mês anterior.

export const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

const MESES_INTEIROS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
export const mesInteiro = (mes) => MESES_INTEIROS[Number(mes.slice(5)) - 1];

const dois = (n) => String(n).padStart(2, "0");

export function paraTexto(data) {
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

export const hoje = () => paraTexto(new Date());
export const mesDe = (data) => (data || "").slice(0, 7);

export function somarMes(mes, quantos) {
  const [ano, m] = mes.split("-").map(Number);
  return mesDe(paraTexto(new Date(ano, m - 1 + quantos, 1)));
}

export function ultimoDia(mes) {
  const [ano, m] = mes.split("-").map(Number);
  return new Date(ano, m, 0).getDate();
}

export function nomeDoMes(mes) {
  const [ano, m] = mes.split("-").map(Number);
  return `${MESES[m - 1]} de ${ano}`;
}

export function mesCurto(mes) {
  const [ano, m] = mes.split("-").map(Number);
  return `${MESES[m - 1]}/${String(ano).slice(2)}`;
}

export function dataBR(data) {
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

export function dataValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto || "")) return false;
  const [ano, mes, dia] = texto.split("-").map(Number);
  return paraTexto(new Date(ano, mes - 1, dia)) === texto;
}
