import { useState } from "react";
import { Download, LogOut, Upload } from "lucide-react";
import { estilos } from "../estilos.js";
import { gerarBackup, lerBackup } from "../lib/backup.js";
import { hoje } from "../lib/datas.js";

export default function Conta({ dados, conta, importar, recarregar }) {
  const [aviso, setAviso] = useState("");
  const [importando, setImportando] = useState(false);
  const vazia = !dados.alunas.length && !dados.ideias.length;

  const exportar = () => {
    const url = URL.createObjectURL(new Blob([gerarBackup(dados)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `caderno-de-aulas-${hoje()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const escolherArquivo = async (e) => {
    const arquivo = e.target.files[0];
    e.target.value = "";
    if (!arquivo) return;
    setImportando(true);
    try {
      const { dados: novos, ignorados } = lerBackup(await arquivo.text());
      await importar(novos);
      await recarregar();
      setAviso(
        `Importado. Alunas: ${novos.alunas.length}, aulas: ${novos.aulas.length}, ` +
        `pagamentos: ${novos.pagamentos.length}, ideias: ${novos.ideias.length}.` +
        (ignorados ? ` ${ignorados} registros sem aluna ou com data inválida ficaram de fora.` : ""),
      );
    } catch (erro) {
      console.error(erro);
      setAviso(`Não consegui importar, e nada foi alterado. ${erro.message || ""}`);
    }
    setImportando(false);
  };

  return (
    <div>
      <h2 style={estilos.h2}>Conta</h2>
      <div style={estilos.formCard}>
        <div style={estilos.listSub}>Você entrou como {conta.email}</div>
        <div style={{ ...estilos.formActions, justifyContent: "flex-start" }}>
          <button type="button" style={estilos.ghostBtn} onClick={conta.sair}><LogOut size={16} />Sair</button>
        </div>
      </div>

      <h3 style={estilos.h3}>Seus dados</h3>
      <div style={estilos.formCard}>
        <div style={estilos.listSub}>
          O backup tem dados pessoais das alunas. Guarde em um lugar seguro e não envie para ninguém.
        </div>
        <div style={{ ...estilos.formActions, justifyContent: "flex-start", flexWrap: "wrap" }}>
          <button type="button" style={estilos.primaryBtn} onClick={exportar}><Download size={16} />Baixar backup</button>
          {vazia && (
            <label style={{ ...estilos.ghostBtn, position: "relative" }}>
              <Upload size={16} />{importando ? "Importando…" : "Importar backup"}
              <input
                type="file"
                accept=".json,application/json"
                disabled={importando}
                onChange={escolherArquivo}
                style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }}
              />
            </label>
          )}
        </div>
        {!vazia && <div style={{ ...estilos.listSub, marginTop: 10 }}>A importação só aparece quando a conta está vazia, para não duplicar alunas.</div>}
        {aviso && <div role="status" style={{ ...estilos.empty, marginTop: 14 }}>{aviso}</div>}
      </div>
    </div>
  );
}
