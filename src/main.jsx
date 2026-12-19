import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import Avisos from "./Avisos.jsx";
import "./estilo.css";

// "npm run build:demo" liga o modo demo. Nele, o código da API nem entra no site publicado.
const App = import.meta.env.MODE === "demo"
  ? lazy(() => import("./AppDemo.jsx"))
  : lazy(() => import("./App.jsx"));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Avisos>
      <Suspense fallback={null}>
        <App />
      </Suspense>
    </Avisos>
  </StrictMode>,
);
