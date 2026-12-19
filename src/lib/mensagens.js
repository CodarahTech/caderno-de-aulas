export function mensagemErro(erro, acao) {
  if (erro.code === "rede") return "Sem conexão com o servidor. Verifique sua internet e tente novamente.";
  if (erro.code === "validacao") return "Confira os dados informados e tente novamente.";
  if (erro.code === "nao_encontrado") return "Registro não encontrado. Atualize a página e tente novamente.";
  if (erro.code === "conta_nao_vazia") return "Só é possível importar um backup em uma conta vazia.";
  if (erro.code === "importacao_em_andamento") return "Já existe uma importação em andamento. Aguarde um instante.";
  if (erro.status === 413) return "Os dados excedem o tamanho permitido.";
  if (erro.status === 403) return "Você não tem permissão para realizar essa ação.";
  return `Não foi possível ${acao}. Tente novamente.`;
}
