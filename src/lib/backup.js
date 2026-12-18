import { DIAS, dataValida, hoje, mesDe, somarMes } from "./datas.js";
import { PLANOS } from "./calculos.js";

const lista = (x) => (Array.isArray(x) ? x : []);
const texto = (x) => (x == null ? "" : String(x));
const inteiro = (x) => Math.max(0, Math.trunc(Number(x) || 0));
const dinheiro = (x) => Math.max(0, Math.round((Number(x) || 0) * 100) / 100);
const horaValida = (h) => /^([01]\d|2[0-3]):[0-5]\d$/.test(h || "");

// Traduz o formato do sistema antigo (localStorage) para o formato novo.
function doFormatoAntigo(antigo) {
  const alunasAntigas = lista(antigo.students);
  const aulas = lista(antigo.classes).map((c) => ({
    id: c.id, aluna_id: c.studentId, data: c.date, observacao: c.note,
  }));

  const alunas = alunasAntigas.map((s) => ({
    id: s.id,
    nome: s.name,
    plano: s.plan,
    valor: s.price,
    dia_vencimento: s.dueDay,
    inicio: s.startDate,
    // O total antigo era digitado à mão. Desconta as aulas registradas para não contar duas vezes.
    aulas_anteriores: inteiro(s.totalClasses) - aulas.filter((a) => a.aluna_id === s.id).length,
    interesses: s.interests,
    status: s.status,
    horarios: lista(s.schedule).map((h) => ({ dia: h.day, hora: h.time })),
  }));

  const pagamentos = [];
  for (const s of alunasAntigas) {
    const inicio = dataValida(s.startDate) ? s.startDate : null;
    for (const [chave, p] of Object.entries(antigo.payments || {})) {
      if (!chave.startsWith(`${s.id}_`) || !p?.paid) continue;
      const mes = chave.slice(String(s.id).length + 1);
      // Erro antigo de fuso: matrícula no dia 1º era gravada no mês anterior.
      const matriculaNoMesErrado =
        inicio?.endsWith("-01") && mes === somarMes(mesDe(inicio), -1) && p.paidDate === inicio;
      if (!matriculaNoMesErrado) {
        pagamentos.push({ aluna_id: s.id, mes, pago_em: p.paidDate, valor: s.price });
      }
    }
    // O sistema antigo sempre tratava o mês de matrícula como pago.
    const mesInicial = mesDe(inicio);
    if (inicio && !pagamentos.some((p) => p.aluna_id === s.id && p.mes === mesInicial)) {
      pagamentos.push({ aluna_id: s.id, mes: mesInicial, pago_em: inicio, valor: s.price });
    }
  }

  const ideias = lista(antigo.ideas).map((i) => ({
    id: i.id, titulo: i.title, texto: i.text, link: i.link, criada_em: i.createdAt,
  }));
  return { alunas, aulas, pagamentos, ideias };
}

// Recebe o conteúdo do arquivo e devolve dados limpos, com ids novos.
// "ignorados" conta o que não deu para aproveitar (por exemplo, aula de aluna apagada).
export function lerBackup(conteudo) {
  let bruto;
  try {
    bruto = JSON.parse(conteudo);
  } catch {
    throw new Error("Esse arquivo não é um backup válido.");
  }
  const novo = bruto?.versao === 2;
  if (!novo && !Array.isArray(bruto?.students) && !Array.isArray(bruto?.ideas)) {
    throw new Error("Não encontrei alunos nem ideias nesse arquivo.");
  }
  const origem = novo ? bruto : doFormatoAntigo(bruto);

  const ids = new Map();
  const alunas = lista(origem.alunas).map((a) => {
    const id = crypto.randomUUID();
    ids.set(a.id, id);
    const dia = inteiro(a.dia_vencimento);
    return {
      id,
      nome: texto(a.nome).trim().slice(0, 120) || "Sem nome",
      plano: Object.hasOwn(PLANOS, a.plano) ? a.plano : "Light",
      valor: dinheiro(a.valor),
      dia_vencimento: dia >= 1 && dia <= 31 ? dia : 5,
      inicio: dataValida(a.inicio) ? a.inicio : null,
      aulas_anteriores: inteiro(a.aulas_anteriores),
      interesses: texto(a.interesses),
      status: a.status === "Inativa" ? "Inativa" : "Ativa",
      horarios: lista(a.horarios)
        .filter((h) => DIAS.includes(h.dia) && horaValida(h.hora))
        .map(({ dia, hora }) => ({ dia, hora })),
    };
  });

  let ignorados = 0;
  const aproveitar = (itens, valido, converter) =>
    lista(itens).flatMap((item) => {
      if (valido(item)) return [converter(item)];
      ignorados += 1;
      return [];
    });

  const aulas = aproveitar(
    origem.aulas,
    (a) => ids.has(a.aluna_id) && dataValida(a.data),
    (a) => ({
      id: crypto.randomUUID(), aluna_id: ids.get(a.aluna_id), data: a.data, observacao: texto(a.observacao),
    }),
  );
  const pagamentos = aproveitar(
    origem.pagamentos,
    (p) => ids.has(p.aluna_id) && /^\d{4}-(0[1-9]|1[0-2])$/.test(p.mes || ""),
    (p) => ({
      aluna_id: ids.get(p.aluna_id),
      mes: p.mes,
      pago_em: dataValida(p.pago_em) ? p.pago_em : `${p.mes}-01`,
      valor: dinheiro(p.valor),
    }),
  );
  const ideias = lista(origem.ideias).map((i) => ({
    id: crypto.randomUUID(),
    titulo: texto(i.titulo),
    texto: texto(i.texto),
    link: texto(i.link),
    criada_em: dataValida(i.criada_em) ? i.criada_em : hoje(),
  }));

  return { dados: { alunas, aulas, pagamentos, ideias }, ignorados };
}

export const gerarBackup = (dados) => JSON.stringify({ versao: 2, ...dados }, null, 2);
