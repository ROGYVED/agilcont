export type RegimeMotor = "simples" | "presumido" | "real";

export interface DadosMotor {
  faturamento12m: number;
  faturamentoNaoDeclarado?: number;
  folha12m?: number;
  despesasOperacionais?: number;
  receitaRevendaPercentual?: number;
  anexo?: "I" | "II" | "III" | "IV" | "V";
  receitaICMSST?: number;
  atividade?: "comercio" | "industria" | "servicos" | "servicos_profissionais" | "outro";
  situacaoCadastral?: "ativa" | "inapta" | "baixada" | "suspensa" | "nula";
  optanteSimples?: boolean;
  optanteMei?: boolean;
  municipioUF?: string;
  periodoApuracao: string;
}

export interface RegraAprovada {
  formula: string;
  parametros: Record<string, unknown>;
  vigenteDe: string;
  vigenteAte?: string;
  versao: number;
}

export interface ResultadoMotorRegime {
  regime: RegimeMotor;
  resultado: "A" | "B" | "C";
  tributosMensais?: number;
  tributosAnuais?: number;
  aliquotaEfetiva?: number;
  faltando: string[];
  riscos: string[];
  memoria: Array<{ etapa: string; descricao: string; regra: string; referencia: string }>;
}

export interface ResultadoMotor {
  motorVersao: "1.0.0";
  hash: string;
  resultados: ResultadoMotorRegime[];
  sensibilidade: Array<{
    cenario: string;
    simples: number | null;
    presumido: number | null;
    real: number | null;
  }>;
  premissas: string[];
  limitacoes: string[];
}

const arredondar = (valor: number) => Math.round((valor + Number.EPSILON) * 100) / 100;

const hashEstavel = (valor: unknown) =>
  JSON.stringify(valor)
    .split("")
    .reduce((hash, char) => ((hash << 5) - hash + char.charCodeAt(0)) | 0, 0)
    .toString(16);

const temDadosEssenciais = (d: DadosMotor) =>
  Number.isFinite(d.faturamento12m) && d.faturamento12m >= 0 && d.periodoApuracao.trim().length > 0;

const vigenciaContem = (regra: RegraAprovada, periodo: string) => {
  const anoMes = periodo.match(/(\d{4})-(\d{2})/)?.[0];
  if (!anoMes) return true;
  const inicio = regra.vigenteDe.slice(0, 7);
  const fim = regra.vigenteAte?.slice(0, 7);
  return anoMes >= inicio && (!fim || anoMes <= fim);
};

const regra = (regras: Record<string, RegraAprovada>, nome: string, periodo: string) => {
  const r = regras[nome];
  return r && vigenciaContem(r, periodo) ? r : null;
};

export function calcularTributacao(
  dados: DadosMotor,
  regras: Record<string, RegraAprovada>,
): ResultadoMotor {
  if (!temDadosEssenciais(dados)) {
    throw new Error("Faturamento de 12 meses e período de apuração são obrigatórios.");
  }

  const resultados: ResultadoMotorRegime[] = [];
  const rs = regra(regras, "simples.efetiva", dados.periodoApuracao);
  const simplesFaltando: string[] = [];
  if (!dados.situacaoCadastral) simplesFaltando.push("Situação cadastral não confirmada.");
  if (dados.situacaoCadastral && dados.situacaoCadastral !== "ativa")
    simplesFaltando.push("Situação cadastral não permite conclusão do enquadramento.");
  if (!dados.anexo) simplesFaltando.push("Anexo de atividade tributária.");
  if (!dados.folha12m && dados.anexo && ["III", "IV", "V"].includes(dados.anexo))
    simplesFaltando.push("Folha de pagamento para avaliação do Fator R.");
  if (dados.optanteSimples === undefined)
    simplesFaltando.push("Confirmação de opção pelo Simples Nacional.");
  if (!rs) simplesFaltando.push("Regra aprovada de alíquota efetiva vigente.");
  simplesFaltando.push("Modelo completo do Simples Nacional ainda não disponível para cálculo.");
  resultados.push({
    regime: "simples",
    resultado: simplesFaltando.length ? "B" : "A",
    faltando: simplesFaltando,
    riscos: ["Modelo fiscal incompleto; revisão profissional necessária"],
    memoria: [],
  });

  const rlp = regra(regras, "presumido.irpj_csll", dados.periodoApuracao);
  const lpFaltando: string[] = [];
  if (!dados.situacaoCadastral) lpFaltando.push("Situação cadastral não confirmada.");
  if (!dados.atividade) lpFaltando.push("Tipo de atividade para presunções.");
  if (!rlp) lpFaltando.push("Regra aprovada de presunção vigente.");
  lpFaltando.push("Modelo completo do Lucro Presumido ainda não disponível para cálculo.");
  resultados.push({
    regime: "presumido",
    resultado: lpFaltando.length ? "B" : "A",
    faltando: lpFaltando,
    riscos: ["Modelo fiscal incompleto; revisão profissional necessária"],
    memoria: [],
  });

  const lrFaltando: string[] = [];
  if (!dados.situacaoCadastral) lrFaltando.push("Situação cadastral não confirmada.");
  if (dados.despesasOperacionais === undefined)
    lrFaltando.push("Despesas operacionais dedutíveis.");
  if (dados.receitaRevendaPercentual === undefined)
    lrFaltando.push("Composição das receitas sujeitas a PIS/Cofins.");
  if (dados.situacaoCadastral && dados.situacaoCadastral !== "ativa")
    lrFaltando.push("Situação cadastral incompatível com conclusão.");
  lrFaltando.push("Modelo completo do Lucro Real ainda não disponível para cálculo.");
  resultados.push({
    regime: "real",
    resultado: lrFaltando.length ? "B" : "A",
    faltando: lrFaltando,
    riscos: ["Modelo fiscal incompleto; revisão profissional necessária"],
    memoria: [],
  });

  const sensibilidade = [0, 0.1, 0.2, 0.3, 0.5].map((variacao) => {
    const faturamento = dados.faturamento12m * (1 + variacao);
    const calcular = (resultado: ResultadoMotorRegime) =>
      resultado.tributosAnuais
        ? arredondar((resultado.tributosAnuais / dados.faturamento12m) * faturamento)
        : null;
    const porRegime = Object.fromEntries(resultados.map((r) => [r.regime, calcular(r)])) as Record<
      RegimeMotor,
      number | null
    >;
    return {
      cenario: variacao === 0 ? "Atual" : `+${variacao * 100}%`,
      simples: porRegime.simples,
      presumido: porRegime.presumido,
      real: porRegime.real,
    };
  });

  return {
    motorVersao: "1.0.0",
    hash: hashEstavel({ dados, regras }),
    resultados,
    sensibilidade,
    premissas: [
      "Os dados informados não são tratados como zero.",
      "O resultado depende das regras aprovadas carregadas pelo servidor.",
      "Os modelos completos dos regimes ainda não estão habilitados; os resultados permanecem inconclusivos.",
      "Tributos devem ser validados pelo contador responsável.",
    ],
    limitacoes: [
      "As regras fiscais aprovadas e os modelos completos de cálculo ainda não estão disponíveis.",
      "Não considera incentivos fiscais específicos não cadastrados.",
      "Não substitui a revisão técnica do contador.",
    ],
  };
}
