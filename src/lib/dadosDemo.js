import { DIAS, hoje, mesDe, paraTexto, somarMes, ultimoDia } from "./datas.js";

// Tudo aqui é inventado. As datas são calculadas a partir de hoje para a demo
// nunca parecer abandonada.

const PESSOAS = [
  {
    nome: "Helena Prado", plano: "Standard", valor: 320, dia_vencimento: 5, meses: 7, anteriores: 18,
    interesses: "séries, viagens, culinária",
    horarios: [["Seg", "18:30"], ["Qua", "18:30"]],
    notas: ["Present perfect x past simple, ainda confunde", "Conversa sobre a viagem", "Listening: cena de restaurante"],
  },
  {
    nome: "Marina Couto", plano: "Light", valor: 180, dia_vencimento: 10, meses: 4, anteriores: 0,
    interesses: "podcasts, design",
    horarios: [["Ter", "19:00"]],
    notas: ["Apresentou o portfólio em inglês", "Revisão de preposições", "Chegou 10 min atrasada, focamos em speaking"],
  },
  {
    nome: "Renata Siqueira", plano: "Fluency", valor: 450, dia_vencimento: 5, meses: 11, anteriores: 40,
    interesses: "negócios, reuniões, liderança",
    horarios: [["Seg", "07:30"], ["Qua", "07:30"], ["Sex", "07:30"]],
    notas: ["Simulação de reunião com cliente", "Phrasal verbs de trabalho", "E-mail formal: tom ainda muito direto", "Pronúncia do -ed"],
  },
  {
    nome: "Bruna Teles", plano: "Standard", valor: 320, dia_vencimento: 15, meses: 2, anteriores: 0,
    interesses: "música, intercâmbio",
    horarios: [["Ter", "17:00"], ["Qui", "17:00"]],
    notas: ["Verb to be e apresentação pessoal", "Travou em números, repetir", "Entrevista do intercâmbio, parte 1"],
  },
  {
    nome: "Letícia Amaral", plano: "Light", valor: 190, dia_vencimento: 20, meses: 5, anteriores: 6,
    interesses: "enfermagem, filmes",
    horarios: [["Sáb", "09:00"]],
    notas: ["Vocabulário de hospital", "Comparatives, foi muito bem", "Diálogo com paciente"],
  },
  {
    nome: "Sônia Braz", plano: "Light", valor: 170, dia_vencimento: 10, meses: 8, anteriores: 10, inativa: true,
    interesses: "netos, jardinagem",
    horarios: [["Qui", "10:00"]],
    notas: ["Conversa livre", "Revisão de simple present"],
  },
];

export function criarDadosDemo(dataDeHoje = hoje()) {
  const mesAtual = mesDe(dataDeHoje);
  const alunas = [];
  const aulas = [];
  const pagamentos = [];

  PESSOAS.forEach((p, i) => {
    const id = `demo-${i + 1}`;
    const primeiroMes = somarMes(mesAtual, -p.meses);
    const inicio = `${primeiroMes}-${String(3 + i * 2).padStart(2, "0")}`;
    alunas.push({
      id, nome: p.nome, plano: p.plano, valor: p.valor, dia_vencimento: p.dia_vencimento, inicio,
      aulas_anteriores: p.anteriores, interesses: p.interesses, status: p.inativa ? "Inativa" : "Ativa",
      horarios: p.horarios.map(([dia, hora]) => ({ dia, hora })),
    });

    const ultimoMes = p.inativa ? somarMes(mesAtual, -2) : mesAtual;
    const dias = p.horarios.map(([dia]) => dia);
    let contador = 0;

    for (let mes = primeiroMes; mes <= ultimoMes; mes = somarMes(mes, 1)) {
      const [ano, m] = mes.split("-").map(Number);
      for (let d = 1; d <= ultimoDia(mes); d += 1) {
        const data = new Date(ano, m - 1, d);
        const textoData = paraTexto(data);
        const diaSemana = DIAS[(data.getDay() + 6) % 7];
        if (textoData < inicio || textoData > dataDeHoje || !dias.includes(diaSemana)) continue;
        contador += 1;
        if ((contador + i) % 9 === 0) continue; // de vez em quando a aluna falta
        aulas.push({
          id: `${id}-aula-${contador}`, aluna_id: id, data: textoData,
          observacao: contador % 2 ? p.notas[contador % p.notas.length] : "",
        });
      }

      const diaPago = Math.min(p.dia_vencimento + (i % 3) - 1, ultimoDia(mes));
      const pagoEm = mes === primeiroMes ? inicio : `${mes}-${String(diaPago).padStart(2, "0")}`;
      const deixouEmAberto = mes === mesAtual && i === 1; // uma mensalidade para cobrar
      if (pagoEm <= dataDeHoje && !deixouEmAberto) {
        pagamentos.push({ aluna_id: id, mes, pago_em: pagoEm, valor: p.valor });
      }
    }
  });

  const ideias = [
    ["Pedir comida em inglês", "Usar um cardápio de verdade. Uma é a cliente, a outra atende. Bom para quem trava no speaking.", ""],
    ["Two truths and a lie", "Aquecimento de 10 minutos para present perfect: \"I have never...\"", ""],
    ["Resumo de episódio", "A aluna conta o último episódio que viu usando só past simple.", ""],
    ["Pronúncia do -ed", "Separar 15 verbos em /t/, /d/ e /ɪd/ antes de ler em voz alta.", ""],
  ].map(([titulo, texto, link], i) => ({
    id: `demo-ideia-${i + 1}`, titulo, texto, link, criada_em: `${somarMes(mesAtual, -1)}-${22 - i * 5}`,
  }));

  return { alunas, aulas, pagamentos, ideias };
}
