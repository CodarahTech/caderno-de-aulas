import { ChevronLeft, ChevronRight } from "lucide-react";
import { nomeDoMes, somarMes } from "./lib/datas.js";
import { estilos } from "./estilos.js";

export function Campo({ rotulo, children }) {
  return (
    <label style={estilos.field}>
      <span style={estilos.fieldLabel}>{rotulo}</span>
      {children}
    </label>
  );
}

export const Vazio = ({ children }) => <div style={estilos.empty}>{children}</div>;

export function BotaoIcone({ rotulo, estilo, ...props }) {
  return <button type="button" aria-label={rotulo} title={rotulo} style={{ ...estilos.iconBtn, ...estilo }} {...props} />;
}

export function SeletorMes({ mes, setMes }) {
  return (
    <div style={estilos.monthSwitcher}>
      <BotaoIcone rotulo="Mês anterior" onClick={() => setMes(somarMes(mes, -1))}>
        <ChevronLeft size={16} />
      </BotaoIcone>
      <div style={estilos.monthLabel}>{nomeDoMes(mes)}</div>
      <BotaoIcone rotulo="Próximo mês" onClick={() => setMes(somarMes(mes, 1))}>
        <ChevronRight size={16} />
      </BotaoIcone>
    </div>
  );
}

const CORES_SITUACAO = {
  Pago: estilos.statusPaid,
  Ativa: estilos.statusPaid,
  Atrasado: estilos.statusLate,
  Pendente: estilos.statusPending,
  Inativa: estilos.statusPending,
};

export function Situacao({ valor, onClick, children }) {
  const estilo = { ...estilos.statusPill, ...CORES_SITUACAO[valor] };
  if (!onClick) return <span style={estilo}>{children || valor}</span>;
  return (
    <button type="button" onClick={onClick} style={{ ...estilo, cursor: "pointer", border: "none" }}>
      {children || valor}
    </button>
  );
}

export function Horarios({ lista }) {
  if (!lista.length) return null;
  return (
    <div style={estilos.scheduleRow}>
      {lista.map((h, i) => (
        <span key={i} style={estilos.chip}>{h.dia} {h.hora}</span>
      ))}
    </div>
  );
}

export function Interesses({ texto }) {
  const itens = texto.split(",").map((t) => t.trim()).filter(Boolean);
  if (!itens.length) return null;
  return (
    <div style={estilos.scheduleRow}>
      {itens.map((item, i) => (
        <span key={i} style={{ ...estilos.chip, ...estilos.chipInterest }}>{item}</span>
      ))}
    </div>
  );
}
