import { useState } from "react";
import { Check, ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import { cores, estilos, fonteTexto } from "../estilos.js";
import { BotaoIcone, Campo, Vazio } from "../componentes.jsx";
import { dataBR, hoje } from "../lib/datas.js";

// Só abre http/https. Qualquer outra coisa vira um endereço https comum.
const endereco = (link) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);

export default function Ideias({ ideias, acoes }) {
  const [form, setForm] = useState(null);
  const mudar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim() && !form.texto.trim()) return;
    if (await acoes.salvarIdeia({ ...form, link: form.link.trim() })) setForm(null);
  };

  return (
    <div>
      <div style={estilos.sectionHead}>
        <h2 style={estilos.h2}>Ideias de aula</h2>
        {!form && (
          <button type="button" style={estilos.primaryBtn} onClick={() => setForm({ titulo: "", texto: "", link: "", criada_em: hoje() })}>
            <Plus size={16} />Nova ideia
          </button>
        )}
      </div>

      {form && (
        <form style={estilos.formCard} onSubmit={enviar}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Campo rotulo="Título">
              <input style={estilos.input} autoFocus value={form.titulo} onChange={mudar("titulo")} placeholder="Ex: Vídeo curto sobre phrasal verbs" />
            </Campo>
            <Campo rotulo="Anotação">
              <textarea
                style={{ ...estilos.input, minHeight: 80, resize: "vertical", fontFamily: fonteTexto }}
                value={form.texto}
                onChange={mudar("texto")}
                placeholder="Detalhe a ideia, com quem usar, dificuldade, etc."
              />
            </Campo>
            <Campo rotulo="Link (opcional)">
              <input style={estilos.input} value={form.link} onChange={mudar("link")} placeholder="youtube.com/... ou qualquer link" />
            </Campo>
          </div>
          <div style={estilos.formActions}>
            <button type="button" style={estilos.ghostBtn} onClick={() => setForm(null)}><X size={16} />Cancelar</button>
            <button type="submit" style={estilos.primaryBtn}><Check size={16} />Salvar</button>
          </div>
        </form>
      )}

      {ideias.length === 0 && !form ? (
        <Vazio>Nenhuma ideia anotada ainda. Clique em “Nova ideia” pra guardar links, vídeos ou atividades.</Vazio>
      ) : (
        <div style={estilos.ideaGrid}>
          {ideias.map((ideia) => (
            <div key={ideia.id} style={estilos.ideaCard}>
              <div style={{ ...estilos.cardTop, gap: 8 }}>
                <div style={estilos.cardName}>{ideia.titulo || "Sem título"}</div>
                <div style={estilos.rowActions}>
                  <BotaoIcone rotulo="Editar ideia" onClick={() => setForm(ideia)}><Pencil size={13} /></BotaoIcone>
                  <BotaoIcone rotulo="Apagar ideia" estilo={{ color: cores.coral }} onClick={() => acoes.removerIdeia(ideia.id)}>
                    <Trash2 size={13} />
                  </BotaoIcone>
                </div>
              </div>
              {ideia.texto && <div style={estilos.ideaText}>{ideia.texto}</div>}
              {ideia.link && (
                <a href={endereco(ideia.link)} target="_blank" rel="noopener noreferrer" style={estilos.ideaLink}>
                  <ExternalLink size={12} />{ideia.link}
                </a>
              )}
              <div style={estilos.ideaDate}>{dataBR(ideia.criada_em)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
