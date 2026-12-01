export type Papel = "administrador" | "contador" | "analista" | "leitura";
export type Regime = "simples" | "presumido" | "real" | "mei" | "nao_sei";
export type SituacaoCadastral = "ativa" | "inapta" | "baixada" | "suspensa" | "nula";
export type StatusDiagnostico =
  | "rascunho"
  | "aguardando_dados"
  | "pronto_calcular"
  | "calculado"
  | "em_revisao"
  | "aprovado"
  | "rejeitado"
  | "arquivado";
export type Resultado = "A" | "B" | "C";
export type Origem = "base_cnpj" | "usuario" | "documento" | "ia";
export type StatusRegra = "proposta" | "em_revisao" | "aprovada" | "rejeitada" | "substituida";

export interface Escritorio {
  id: string;
  nome: string;
  cnpj: string;
  cidade: string;
  uf: string;
  email: string;
  telefone: string;
  corRelatorio: string;
  plano: string;
}
export interface Usuario {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  crc?: string;
  ativo: boolean;
  iniciais: string;
  ultimoAcesso: string;
}
export interface Estabelecimento {
  cnpj: string;
  tipo: "Matriz" | "Filial";
  municipio: string;
  uf: string;
  situacao: SituacaoCadastral;
}
export interface Empresa {
  id: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  regimeAtual: Regime;
  situacao: SituacaoCadastral;
  responsavelId: string;
  cnaePrincipal: string;
  cnaesSecundarios: string[];
  naturezaJuridica: string;
  municipio: string;
  uf: string;
  optanteSimples: boolean;
  optanteMei: boolean;
  abertura: string;
  referenciaBase: string;
  estabelecimentos: Estabelecimento[];
}
export interface ResultadoRegime {
  regime: "simples" | "presumido" | "real";
  resultado: Resultado;
  tributosMensais?: number;
  tributosAnuais?: number;
  aliquotaEfetiva?: number;
  custoConformidade?: number;
  resultadoLiquido?: number;
  motivo?: string;
  faltando?: string[];
  riscos: string[];
}
export interface DadoConfirmado {
  id: string;
  rotulo: string;
  valor: string;
  periodo: string;
  origem: Origem;
}
export interface Pendencia {
  id: string;
  pergunta: string;
  porque: string;
  impacto: string;
  regimes: string[];
  estado: "aberta" | "respondida" | "ausente";
}
export interface VersaoDiagnostico {
  versao: number;
  data: string;
  autorId: string;
  mudanca: string;
}
export interface Diagnostico {
  id: string;
  empresaId: string;
  status: StatusDiagnostico;
  versao: number;
  responsavelId: string;
  criadoEm: string;
  atualizadoEm: string;
  versaoRegras: string;
  faturamentoDeclarado: number;
  periodo: string;
  origemFaturamento: string;
  faturamentoNaoDeclarado?: number;
  progresso: { simples: number; presumido: number; real: number };
  resultados: ResultadoRegime[];
  mei: { possivel: boolean; motivo: string };
  sensibilidade: {
    cenario: string;
    simples: number | null;
    presumido: number | null;
    real: number | null;
  }[];
  exposicao?: {
    tributosEstimados: number;
    multaEstimada: number;
    jurosEstimados: number;
    observacao: string;
  };
  premissas: string[];
  limitacoes: string[];
  memoria: { etapa: string; descricao: string; regra: string; referencia: string }[];
  dadosConfirmados: DadoConfirmado[];
  pendencias: Pendencia[];
  versoes: VersaoDiagnostico[];
  aprovacao?: { porId: string; em: string };
}
export interface CasoTeste {
  entrada: string;
  esperado: string;
  obtido: string;
  passou: boolean;
}
export interface Regra {
  id: string;
  nome: string;
  tributo: string;
  regime: string;
  vigenciaInicio: string;
  vigenciaFim?: string;
  versao: string;
  status: StatusRegra;
  propostaPor: "ia" | "usuario";
  propostaPorNome: string;
  trecho: { texto: string; norma: string; artigo: string; link: string; consultadoEm: string };
  parametros: { nome: string; valor: string }[];
  casos: CasoTeste[];
  historico: { versao: string; data: string; autor: string; mudanca: string }[];
}
export type TipoEvento =
  | "login"
  | "permissao"
  | "calculo"
  | "aprovacao"
  | "assistente"
  | "consulta_cnpj"
  | "regularizacao";
export interface EventoAuditoria {
  id: string;
  dataHora: string;
  usuarioId: string;
  tipo: TipoEvento;
  evento: string;
  alvo: string;
  empresaId?: string;
  detalhes: Record<string, string>;
  hash: string;
}
export interface Atividade {
  id: string;
  dataHora: string;
  usuarioId: string;
  texto: string;
  tipo: TipoEvento | "empresa";
}
export interface Notificacao {
  id: string;
  titulo: string;
  descricao: string;
  dataHora: string;
  lida: boolean;
}
