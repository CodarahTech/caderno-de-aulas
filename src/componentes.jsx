import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import Flor from "./Flor.jsx";
import { nomeDoMes, somarMes } from "./lib/datas.js";

export function Capa({ cursiva, titulo, alta, children }) {
  return (
    <header className={`capa${alta ? " alta" : ""}`}>
      <h1>
        {cursiva && <span className="cursiva">{cursiva} </span>}
        <span className="frase">{titulo}</span>
      </h1>
      {children}
    </header>
  );
}

export function Campo({ rotulo, children }) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      {children}
    </label>
  );
}

export const Vazio = ({ children }) => (
  <div className="vazio"><Flor /><p>{children}</p></div>
);

export function Botao({ children, Icone = ArrowRight, ...props }) {
  return (
    <button type="button" className="botao" {...props}>
      <Icone size={20} aria-hidden="true" />{children}
    </button>
  );
}

export function BotaoIcone({ rotulo, perigo, ...props }) {
  return <button type="button" aria-label={rotulo} title={rotulo} className={`icone${perigo ? " perigo" : ""}`} {...props} />;
}

export function SeletorMes({ mes, setMes }) {
  return (
    <div className="seletor">
      <button type="button" aria-label="Mês anterior" onClick={() => setMes(somarMes(mes, -1))}><ChevronLeft size={20} /></button>
      <span aria-live="polite">{nomeDoMes(mes)}</span>
      <button type="button" aria-label="Próximo mês" onClick={() => setMes(somarMes(mes, 1))}><ChevronRight size={20} /></button>
    </div>
  );
}

export function Situacao({ valor, onClick, children }) {
  const rotulo = valor === "Ativa" ? "Ativo" : valor === "Inativa" ? "Inativo" : valor;
  if (!onClick) return <span className={`selo ${valor}`}>{children || rotulo}</span>;
  return <button type="button" className={`selo ${valor}`} onClick={onClick}>{children || rotulo}</button>;
}

export function Horarios({ lista }) {
  if (!lista.length) return null;
  return (
    <div className="etiquetas">
      {lista.map((h, i) => <span key={i} className="etiqueta">{h.dia} {h.hora}</span>)}
    </div>
  );
}

export function Interesses({ texto }) {
  const itens = texto.split(",").map((t) => t.trim()).filter(Boolean);
  if (!itens.length) return null;
  return (
    <div className="etiquetas">
      {itens.map((item, i) => <span key={i} className="etiqueta rosa">{item}</span>)}
    </div>
  );
}
