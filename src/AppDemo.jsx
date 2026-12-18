import Caderno from "./Caderno.jsx";
import { repositorioDemo } from "./lib/repositorioDemo.js";

export default function AppDemo() {
  return (
    <>
      <div className="faixa-demo">
        Demonstração com alunos fictícios. Pode mexer à vontade, nada é salvo.
      </div>
      <Caderno repositorio={repositorioDemo} />
    </>
  );
}
