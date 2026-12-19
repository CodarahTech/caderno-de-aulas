import { useAviso } from "../Avisos.jsx";
import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { Botao, BotaoIcone, Campo, Capa, Horarios, Interesses, Situacao, Vazio } from "../componentes.jsx";
import { DIAS, hoje } from "../lib/datas.js";
import { PLANOS, ativa, reais, totalDeAulas } from "../lib/calculos.js";

const novaAluna = () => ({
  nome: "", plano: "Light", valor: "", dia_vencimento: 5, inicio: hoje(), aulas_anteriores: 0,
  interesses: "", status: "Ativa", horarios: [], primeiro_mes_pago: true,
});

function Formulario({ inicial, salvar, cancelar }) {
  const avisar = useAviso();
  const [form, setForm] = useState(inicial);
  const [dia, setDia] = useState("Seg");
  const [hora, setHora] = useState("");
  const [salvando, setSalvando] = useState(false);
  const mudar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const adicionarHorario = () => {
    if (!hora) return avisar("Escolha um horário antes de adicionar.", "erro");
    avisar(null);
    setForm({ ...form, horarios: [...form.horarios, { dia, hora }] });
    setHora("");
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.nome.trim()) return avisar("Informe o nome do aluno.", "erro");
    setSalvando(true);
    const salvou = await salvar({
      ...form,
      nome: form.nome.trim(),
      valor: Number(form.valor) || 0,
      dia_vencimento: Number(form.dia_vencimento),
      aulas_anteriores: Number(form.aulas_anteriores) || 0,
      inicio: form.inicio || null,
      // Inclui um horário escolhido que a professora esqueceu de "Adicionar".
      horarios: hora ? [...form.horarios, { dia, hora }] : form.horarios,
    });
    if (salvou) cancelar();
    else setSalvando(false);
  };

  return (
    <form className="folha" onSubmit={enviar}>
      <div className="campos">
        <Campo rotulo="Nome">
          <input className="entrada" required maxLength={120} autoFocus value={form.nome} onChange={mudar("nome")} placeholder="Nome do aluno" />
        </Campo>
        <Campo rotulo="Plano mensal">
          <select className="entrada" value={form.plano} onChange={mudar("plano")}>
            {Object.entries(PLANOS).map(([nome, aulas]) => (
              <option key={nome} value={nome}>{nome} ({aulas} aulas/mês)</option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Valor mensal (R$)">
          <input className="entrada" type="number" min="0" max="99999999" step="0.01" value={form.valor} onChange={mudar("valor")} placeholder="0,00" />
        </Campo>
        <Campo rotulo="Dia de vencimento">
          <input className="entrada" type="number" min="1" max="31" required value={form.dia_vencimento} onChange={mudar("dia_vencimento")} />
        </Campo>
        <Campo rotulo="Início">
          <input className="entrada" type="date" value={form.inicio || ""} onChange={mudar("inicio")} />
        </Campo>
        <Campo rotulo="Status">
          <select className="entrada" value={form.status} onChange={mudar("status")}>
            <option value="Ativa">Ativo</option>
            <option value="Inativa">Inativo</option>
          </select>
        </Campo>
        <Campo rotulo="Aulas dadas antes do sistema">
          <input className="entrada" type="number" min="0" max="100000" value={form.aulas_anteriores} onChange={mudar("aulas_anteriores")} />
        </Campo>
      </div>

      <Campo rotulo="Interesses (separe por vírgula)">
        <input className="entrada" value={form.interesses} onChange={mudar("interesses")} placeholder="Ex: séries em inglês, viagens, negócios" />
      </Campo>

      <div className="campo">
        <span>Dias e horários fixos</span>
        <div className="horario-novo">
          <select aria-label="Dia da semana" className="entrada" value={dia} onChange={(e) => setDia(e.target.value)}>
            {DIAS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <input aria-label="Horário" className="entrada" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
          <button type="button" className="botao-leve" onClick={adicionarHorario}><Plus size={16} />Adicionar</button>
        </div>
        <div className="etiquetas">
          {form.horarios.map((h, i) => (
            <span key={i} className="etiqueta">
              {h.dia} {h.hora}
              <button
                type="button"
                aria-label={`Remover ${h.dia} ${h.hora}`}
                onClick={() => setForm({ ...form, horarios: form.horarios.filter((_, j) => j !== i) })}
              >
                <X size={14} />
              </button>
            </span>
          ))}
        </div>
      </div>

      {!form.id && (
        <label className="marcar">
          <input
            type="checkbox"
            checked={form.primeiro_mes_pago}
            onChange={(e) => setForm({ ...form, primeiro_mes_pago: e.target.checked })}
          />
          O primeiro mês já foi pago
        </label>
      )}

      <div className="acoes">
        <Botao type="submit" disabled={salvando} Icone={Check}>{salvando ? "Salvando…" : "Salvar aluno"}</Botao>
        <button type="button" className="botao-leve" onClick={() => { avisar(null); cancelar(); }}>Cancelar</button>
      </div>
    </form>
  );
}

const FILTROS = [["todas", "Todos"], ["ativas", "Ativos"], ["inativas", "Inativos"]];

export default function Alunas({ alunas, aulas, acoes, abrirPerfil, editarId }) {
  const [editando, setEditando] = useState(() => alunas.find((a) => a.id === editarId) || null);
  const [filtro, setFiltro] = useState("todas");
  const visiveis = alunas.filter((a) => filtro === "todas" || ativa(a) === (filtro === "ativas"));

  return (
    <>
      <Capa titulo="Alunos" />
      <div className="pagina">
        {editando ? (
          <>
            <h2>{editando.id ? `Editar ${editando.nome}` : "Novo aluno"}</h2>
            <Formulario
              key={editando.id || "nova"}
              inicial={editando}
              salvar={acoes.salvarAluna}
              cancelar={() => setEditando(null)}
            />
          </>
        ) : (
          <div className="topo">
            <div className="filtros">
              {FILTROS.map(([id, rotulo]) => (
                <button key={id} type="button" aria-pressed={filtro === id} onClick={() => setFiltro(id)}>{rotulo}</button>
              ))}
            </div>
            <Botao Icone={Plus} onClick={() => setEditando(novaAluna())}>Novo aluno</Botao>
          </div>
        )}

        {visiveis.length === 0 && !editando && (
          <Vazio>{alunas.length ? "Nenhum aluno nesse filtro." : "Ainda não há alunos. Clique em “Novo aluno” para começar."}</Vazio>
        )}

        {visiveis.length > 0 && (
          <div className="linhas">
            {visiveis.map((aluna) => (
              <div key={aluna.id} className={`linha quebra${ativa(aluna) ? "" : " inativa"}`}>
                <div className="corpo">
                  <button type="button" className="nome" onClick={() => abrirPerfil(aluna.id)}>{aluna.nome}</button>
                  <div className="suave">
                    Plano {aluna.plano}, {PLANOS[aluna.plano]} aulas por mês. {reais(aluna.valor)}, vence dia {aluna.dia_vencimento}.
                    {" "}{totalDeAulas(aluna, aulas)} aulas dadas no total.
                  </div>
                  <Horarios lista={aluna.horarios} />
                  <Interesses texto={aluna.interesses} />
                </div>
                <div className="acoes">
                  <Situacao valor={aluna.status} onClick={() => acoes.alternarStatus(aluna)} />
                  <BotaoIcone rotulo={`Editar ${aluna.nome}`} onClick={() => { setEditando(aluna); window.scrollTo(0, 0); }}><Pencil size={18} /></BotaoIcone>
                  <BotaoIcone rotulo={`Apagar ${aluna.nome}`} perigo onClick={() => acoes.removerAluna(aluna)}><Trash2 size={18} /></BotaoIcone>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
