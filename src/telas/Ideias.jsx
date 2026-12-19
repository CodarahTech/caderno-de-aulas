import { useAviso } from "../Avisos.jsx";
import { useState } from "react";
import { Check, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { Botao, BotaoIcone, Campo, Capa, Vazio } from "../componentes.jsx";
import { dataBR, hoje } from "../lib/datas.js";

// Só abre http/https. Qualquer outra coisa vira um endereço https comum.
const endereco = (link) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);

export default function Ideias({ ideias, acoes }) {
  const avisar = useAviso();
  const [form, setForm] = useState(null);
  const mudar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  const enviar = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim() && !form.texto.trim()) return avisar("Preencha o título ou a anotação da ideia.", "erro");
    if (await acoes.salvarIdeia({ ...form, link: form.link.trim() })) setForm(null);
  };

  return (
    <>
      <Capa cursiva="Para a próxima" titulo="Ideias de aula" />
      <div className="pagina">
        {form ? (
          <form className="folha" onSubmit={enviar}>
            <Campo rotulo="Título">
              <input className="entrada" autoFocus value={form.titulo} onChange={mudar("titulo")} placeholder="Ex: Vídeo curto sobre phrasal verbs" />
            </Campo>
            <Campo rotulo="Anotação">
              <textarea className="entrada" value={form.texto} onChange={mudar("texto")} placeholder="Detalhe a ideia, com quem usar, dificuldade, etc." />
            </Campo>
            <Campo rotulo="Link (opcional)">
              <input className="entrada" value={form.link} onChange={mudar("link")} placeholder="youtube.com/... ou qualquer link" />
            </Campo>
            <div className="acoes">
              <Botao type="submit" Icone={Check}>Salvar ideia</Botao>
              <button type="button" className="botao-leve" onClick={() => { avisar(null); setForm(null); }}>Cancelar</button>
            </div>
          </form>
        ) : (
          <Botao Icone={Plus} onClick={() => setForm({ titulo: "", texto: "", link: "", criada_em: hoje() })}>Nova ideia</Botao>
        )}

        {ideias.length === 0 && !form ? (
          <Vazio>Nenhuma ideia anotada ainda. Clique em “Nova ideia” pra guardar links, vídeos ou atividades.</Vazio>
        ) : (
          <div className="ideias">
            {ideias.map((ideia) => (
              <article key={ideia.id} className="ideia">
                <h2>{ideia.titulo || "Sem título"}</h2>
                {ideia.texto && <p>{ideia.texto}</p>}
                {ideia.link && (
                  <a href={endereco(ideia.link)} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} />{ideia.link}</a>
                )}
                <footer>
                  {dataBR(ideia.criada_em)}
                  <span className="acoes">
                    <BotaoIcone rotulo="Editar ideia" onClick={() => { setForm(ideia); window.scrollTo(0, 0); }}><Pencil size={17} /></BotaoIcone>
                    <BotaoIcone rotulo="Apagar ideia" perigo onClick={() => acoes.removerIdeia(ideia.id)}><Trash2 size={17} /></BotaoIcone>
                  </span>
                </footer>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
