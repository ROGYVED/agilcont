/** Textos em português para os eventos gravados na tabela `auditoria`. */

export const rotulosTipoAuditoria: Record<string, string> = {
  login: "Login",
  permissao: "Permissão",
  escritorio: "Escritório",
  convite: "Convite",
  empresa: "Empresa",
  calculo: "Cálculo",
  aprovacao: "Aprovação",
  assistente: "Uso do assistente",
  consulta_cnpj: "Consulta de CNPJ",
  regularizacao: "Acesso ao cenário de regularização",
};

const textos: Record<string, string> = {
  "escritorios.insert": "criou o escritório",
  "escritorios.update": "alterou os dados do escritório",
  "membros.insert": "incluiu um membro no escritório",
  "membros.update": "alterou o papel ou o acesso de um membro",
  "membros.delete": "removeu um membro do escritório",
  "convites.insert": "criou um convite",
  "convites.update": "teve um convite aceito",
  "convites.delete": "cancelou um convite",
  "empresas.insert": "cadastrou uma empresa",
  "empresas.update": "alterou os dados de uma empresa",
  "empresas.delete": "removeu uma empresa",
  "estabelecimentos.insert": "cadastrou um estabelecimento",
  "estabelecimentos.update": "alterou um estabelecimento",
  "estabelecimentos.delete": "removeu um estabelecimento",
  login: "entrou no sistema",
  "login.2fa": "entrou com a verificação em duas etapas",
  "login.2fa_configurado": "configurou a verificação em duas etapas",
};

/** Descrição curta do evento (ex.: "cadastrou uma empresa"). Eventos desconhecidos aparecem como gravados. */
export function descreverEvento(evento: string): string {
  return textos[evento] ?? evento;
}
