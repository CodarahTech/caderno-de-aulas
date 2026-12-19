import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";

const Contexto = createContext(null);
export const useAviso = () => useContext(Contexto);

export default function Avisos({ children }) {
  const [aviso, setAviso] = useState(null);
  const avisar = useCallback((texto, tipo = "sucesso") => {
    setAviso(texto ? { texto, tipo } : null);
  }, []);

  useEffect(() => {
    if (!aviso || aviso.tipo === "erro") return;
    const timer = setTimeout(() => setAviso(null), 4500);
    return () => clearTimeout(timer);
  }, [aviso]);

  const erro = aviso?.tipo === "erro";
  const Icone = erro ? CircleAlert : CircleCheck;
  return (
    <Contexto.Provider value={avisar}>
      {children}
      {aviso && (
        <div className={`aviso aviso-fixo ${aviso.tipo}`}>
          <Icone size={22} aria-hidden="true" />
          <span role={erro ? "alert" : "status"}>{aviso.texto}</span>
          <button type="button" aria-label="Fechar aviso" onClick={() => avisar(null)}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </Contexto.Provider>
  );
}
