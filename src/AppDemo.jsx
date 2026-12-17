import Caderno from "./Caderno.jsx";
import { repositorioDemo } from "./lib/repositorioDemo.js";
import { cores, fonteMono } from "./estilos.js";

export default function AppDemo() {
  return (
    <>
      <div style={{ fontFamily: fonteMono, fontSize: 12, color: cores.inkSoft, padding: "0 4px 10px" }}>
        Demonstração: dados fictícios, para proteger a privacidade das alunas. Pode mexer à vontade, nada é salvo.
      </div>
      <Caderno repositorio={repositorioDemo} />
    </>
  );
}
