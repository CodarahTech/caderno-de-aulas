import { useAviso } from "../Avisos.jsx";
import { mensagemErro } from "../lib/mensagens.js";
import { useState } from "react";
import { Download, LogOut, Upload } from "lucide-react";
import { Botao, Capa } from "../componentes.jsx";
import { gerarBackup, lerBackup } from "../lib/backup.js";
import { hoje } from "../lib/datas.js";

export default function Conta({ dados, conta, importar, recarregar }) {
  const avisar = useAviso();
  const [aviso, setAviso] = useState("");
  const [importando, setImportando] = useState(false);
  const vazia = !dados.alunas.length && !dados.ideias.length;

  const exportar = () => {
    try {
      const url = URL.createObjectURL(new Blob([gerarBackup(dados)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `caderno-de-aulas-${hoje()}.json`;
      link.click();
      URL.revokeObjectURL(url);
      avisar("Download do backup iniciado.");
    } catch {
      avisar("Não foi possível gerar o backup. Tente novamente.", "erro");
    }
  };

  const escolherArquivo = async (e) => {
    const arquivo = e.target.files[0];
    e.target.value = "";
    if (!arquivo) return;
    setImportando(true);
    setAviso("");
    avisar(null);
    try {
      const conteudo = await arquivo.text();
      let backup;
      try {
        backup = lerBackup(conteudo);
      } catch (erro) {
        avisar(erro instanceof TypeError ? "Esse arquivo não é um backup válido." : erro.message, "erro");
        return;
      }
      const { dados: novos, ignorados } = backup;
      await importar(novos);
      if (!(await recarregar())) {
        setAviso("Backup importado. Atualize a página para carregar os dados.");
        return;
      }
      setAviso(
        `Importado. Alunos: ${novos.alunas.length}, aulas: ${novos.aulas.length}, ` +
        `pagamentos: ${novos.pagamentos.length}, ideias: ${novos.ideias.length}.` +
        (ignorados ? ` ${ignorados} registros sem aluno ou com data inválida ficaram de fora.` : ""),
      );
    } catch (erro) {
      if (erro.status !== 401) avisar(mensagemErro(erro, "importar o backup"), "erro");
    } finally {
      setImportando(false);
    }
  };

  return (
    <>
      <Capa titulo="Conta" />
      <div className="pagina">
        <div className="topo">
          <p>Você entrou como <strong>{conta.email}</strong></p>
          <button type="button" className="botao-leve" onClick={conta.sair}><LogOut size={18} />Sair</button>
        </div>

        <section className="folha">
          <h2>Seus dados</h2>
          <p>O backup tem dados pessoais dos alunos. Guarde em um lugar seguro e não envie para ninguém.</p>
          <div className="acoes">
            <Botao Icone={Download} onClick={exportar}>Baixar backup</Botao>
            {vazia && (
              <label className="botao-leve">
                <Upload size={18} />{importando ? "Importando…" : "Importar backup"}
                <input type="file" accept=".json,application/json" disabled={importando} onChange={escolherArquivo} />
              </label>
            )}
          </div>
          {!vazia && <p className="suave">A importação só aparece quando a conta está vazia, para não duplicar alunos.</p>}
          {aviso && <div role="status" className="aviso">{aviso}</div>}
        </section>
      </div>
    </>
  );
}
