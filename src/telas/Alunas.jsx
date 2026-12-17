import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { cores, estilos, fonteMono } from "../estilos.js";
import { BotaoIcone, Campo, Horarios, Interesses, Situacao, Vazio } from "../componentes.jsx";
import { DIAS, hoje } from "../lib/datas.js";
import { PLANOS, ativa, reais, totalDeAulas } from "../lib/calculos.js";

const novaAluna = () => ({
  nome: "", plano: "Light", valor: "", dia_vencimento: 5, inicio: hoje(), aulas_anteriores: 0,
  interesses: "", status: "Ativa", horarios: [], primeiro_mes_pago: true,
});

function Formulario({ inicial, salvar, cancelar }) {
  const [form, setForm] = useState(inicial);
  const [dia, setDia] = useState("Seg");
  const [hora, setHora] = useState("");
  const [salvando, setSalvando] = useState(false);
  const mudar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const adicionarHorario = () => {
    if (!hora) return;
    setForm({ ...form, horarios: [...form.horarios, { dia, hora }] });
    setHora("");
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.nome.trim()) return;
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
    <form style={estilos.formCard} onSubmit={enviar}>
      <div style={estilos.formGrid}>
        <Campo rotulo="Nome">
          <input style={estilos.input} required maxLength={120} autoFocus value={form.nome} onChange={mudar("nome")} placeholder="Nome da aluna" />
        </Campo>
        <Campo rotulo="Plano mensal">
          <select style={estilos.input} value={form.plano} onChange={mudar("plano")}>
            {Object.entries(PLANOS).map(([nome, aulas]) => (
              <option key={nome} value={nome}>{nome} ({aulas} aulas/mês)</option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Valor mensal (R$)">
          <input style={estilos.input} type="number" min="0" max="99999999" step="0.01" value={form.valor} onChange={mudar("valor")} placeholder="0,00" />
        </Campo>
        <Campo rotulo="Dia de vencimento">
          <input style={estilos.input} type="number" min="1" max="31" required value={form.dia_vencimento} onChange={mudar("dia_vencimento")} />
        </Campo>
        <Campo rotulo="Início">
          <input style={estilos.input} type="date" value={form.inicio || ""} onChange={mudar("inicio")} />
        </Campo>
        <Campo rotulo="Status">
          <select style={estilos.input} value={form.status} onChange={mudar("status")}>
            <option>Ativa</option>
            <option>Inativa</option>
          </select>
        </Campo>
        <Campo rotulo="Aulas dadas antes do sistema">
          <input style={estilos.input} type="number" min="0" max="100000" value={form.aulas_anteriores} onChange={mudar("aulas_anteriores")} />
        </Campo>
      </div>

      <div style={{ marginTop: 12 }}>
        <Campo rotulo="Interesses (separe por vírgula)">
          <input style={estilos.input} value={form.interesses} onChange={mudar("interesses")} placeholder="Ex: séries em inglês, viagens, negócios" />
        </Campo>
      </div>

      <div style={{ marginTop: 12 }}>
        <span style={estilos.fieldLabel}>Dias e horários fixos</span>
        <div style={estilos.scheduleBuilder}>
          <select aria-label="Dia da semana" style={estilos.input} value={dia} onChange={(e) => setDia(e.target.value)}>
            {DIAS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <input aria-label="Horário" style={estilos.input} type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
          <button type="button" style={estilos.ghostBtn} onClick={adicionarHorario}><Plus size={14} />Adicionar</button>
        </div>
        <div style={{ ...estilos.scheduleRow, marginTop: 8 }}>
          {form.horarios.map((h, i) => (
            <span key={i} style={estilos.chip}>
              {h.dia} {h.hora}
              <button
                type="button"
                aria-label={`Remover ${h.dia} ${h.hora}`}
                style={estilos.chipRemove}
                onClick={() => setForm({ ...form, horarios: form.horarios.filter((_, j) => j !== i) })}
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      </div>

      {!form.id && (
        <label style={{ ...estilos.listSub, display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type="checkbox"
            checked={form.primeiro_mes_pago}
            onChange={(e) => setForm({ ...form, primeiro_mes_pago: e.target.checked })}
          />
          O primeiro mês já foi pago
        </label>
      )}

      <div style={estilos.formActions}>
        <button type="button" style={estilos.ghostBtn} onClick={cancelar}><X size={16} />Cancelar</button>
        <button type="submit" style={estilos.primaryBtn} disabled={salvando}>
          <Check size={16} />{salvando ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </form>
  );
}

const FILTROS = [["todas", "Todas"], ["ativas", "Ativas"], ["inativas", "Inativas"]];

export default function Alunas({ alunas, aulas, acoes, abrirPerfil, editarId }) {
  const [editando, setEditando] = useState(() => alunas.find((a) => a.id === editarId) || null);
  const [filtro, setFiltro] = useState("todas");
  const visiveis = alunas.filter((a) => filtro === "todas" || ativa(a) === (filtro === "ativas"));

  return (
    <div>
      <div style={estilos.sectionHead}>
        <h2 style={estilos.h2}>Alunas</h2>
        <button type="button" style={estilos.primaryBtn} onClick={() => setEditando(novaAluna())}>
          <Plus size={16} />Nova aluna
        </button>
      </div>

      {editando ? (
        <Formulario
          key={editando.id || "nova"}
          inicial={editando}
          salvar={acoes.salvarAluna}
          cancelar={() => setEditando(null)}
        />
      ) : (
        <div style={estilos.filterRow}>
          {FILTROS.map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFiltro(id)}
              style={{ ...estilos.filterBtn, ...(filtro === id ? estilos.filterBtnActive : {}) }}
            >
              {rotulo}
            </button>
          ))}
        </div>
      )}

      {visiveis.length === 0 && !editando && (
        <Vazio>{alunas.length ? "Nenhuma aluna nesse filtro." : "Ainda não há alunas. Clique em “Nova aluna” para começar."}</Vazio>
      )}

      <div style={estilos.list}>
        {visiveis.map((aluna) => (
          <div
            key={aluna.id}
            style={{ ...estilos.listRow, flexDirection: "column", alignItems: "stretch", gap: 8, opacity: ativa(aluna) ? 1 : 0.65 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <div>
                <span style={{ display: "inline-flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <button type="button" style={estilos.listNameBtn} onClick={() => abrirPerfil(aluna.id)}>{aluna.nome}</button>
                  <Situacao valor={aluna.status} onClick={() => acoes.alternarStatus(aluna)} />
                </span>
                <div style={estilos.listSub}>
                  {aluna.plano} · {PLANOS[aluna.plano]} aulas/mês · {reais(aluna.valor)} · vence dia {aluna.dia_vencimento}
                </div>
              </div>
              <div style={estilos.rowActions}>
                <BotaoIcone rotulo={`Editar ${aluna.nome}`} onClick={() => setEditando(aluna)}><Pencil size={15} /></BotaoIcone>
                <BotaoIcone rotulo={`Apagar ${aluna.nome}`} estilo={{ color: cores.coral }} onClick={() => acoes.removerAluna(aluna)}>
                  <Trash2 size={15} />
                </BotaoIcone>
              </div>
            </div>
            <Interesses texto={aluna.interesses} />
            <Horarios lista={aluna.horarios} />
            <span style={{ fontSize: 12, color: cores.inkSoft, fontFamily: fonteMono }}>
              Aulas realizadas: {totalDeAulas(aluna, aulas)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
