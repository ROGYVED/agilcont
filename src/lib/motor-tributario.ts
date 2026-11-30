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
  parametros: Record<string, number | string | boolean>;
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
  if (dados.situacaoCadastral && dados.situacaoCadastral !== "ativa")
    simplesFaltando.push("Situação cadastral não permite conclusão do enquadramento.");
  if (!dados.anexo) simplesFaltando.push("Anexo de atividade tributária.");
  if (!dados.folha12m && dados.anexo && ["III", "IV", "V"].includes(dados.anexo))
    simplesFaltando.push("Folha de pagamento para avaliação do Fator R.");
  if (dados.optanteSimples === undefined)
    simplesFaltando.push("Confirmação de opção pelo Simples Nacional.");
  if (!rs) simplesFaltando.push("Regra aprovada de alíquota efetiva vigente.");

  let simplesAnual: number | undefined;
  if (!simplesFaltando.length && rs) {
    const faixa = String(rs.parametros["faixa"] ?? "1");
    const tabelas: Record<string, { limite: number; aliquota: number; parcela: number }[]> = {
      "1": [{ limite: 4_800_000, aliquota: 0.08, parcela: 0 }],
      "3": [{ limite: 4_800_000, aliquota: 0.06, parcela: 0 }],
    };
    const faixas = tabelas[faixa] ?? tabelas["1"]!;
    const faixaUsada = faixas.find((f) => dados.faturamento12m <= f.limite) ?? faixas.at(-1)!;
    const efetiva = Math.max(
      0,
      (dados.faturamento12m * faixaUsada.aliquota - faixaUsada.parcela) / dados.faturamento12m,
    );
    simplesAnual = arredondar(dados.faturamento12m * efetiva);
  }
  const simplesMensais = simplesAnual ? arredondar(simplesAnual / 12) : undefined;
  const simplesAliquota =
    simplesAnual && dados.faturamento12m
      ? arredondar((simplesAnual / dados.faturamento12m) * 100)
      : undefined;
  resultados.push({
    regime: "simples",
    resultado: simplesFaltando.length ? "B" : "A",
    ...(simplesMensais === undefined ? {} : { tributosMensais: simplesMensais }),
    ...(simplesAnual === undefined ? {} : { tributosAnuais: simplesAnual }),
    ...(simplesAliquota === undefined ? {} : { aliquotaEfetiva: simplesAliquota }),
    faltando: simplesFaltando,
    riscos: simplesFaltando.length ? ["Dados essenciais pendentes"] : [],
    memoria: simplesAnual
      ? [
          {
            etapa: "Alíquota efetiva",
            descricao: "Cálculo estimado com base na regra aprovada fornecida ao motor.",
            regra: `simples.efetiva@${rs?.versao ?? 0}`,
            referencia: "LC 123/2006",
          },
        ]
      : [],
  });

  const rlp = regra(regras, "presumido.irpj_csll", dados.periodoApuracao);
  const lpFaltando: string[] = [];
  if (!dados.atividade) lpFaltando.push("Tipo de atividade para presunções.");
  if (!rlp) lpFaltando.push("Regra aprovada de presunção vigente.");
  let lpAnual: number | undefined;
  if (!lpFaltando.length && rlp) {
    const isComercio = dados.atividade === "comercio" || dados.atividade === "industria";
    const presuncaoIRPJ = Number(
      rlp.parametros[isComercio ? "irpj_comercio" : "irpj_servicos"] ?? (isComercio ? 0.08 : 0.32),
    );
    const presuncaoCSLL = Number(
      rlp.parametros[isComercio ? "csll_comercio" : "csll_servicos"] ?? (isComercio ? 0.12 : 0.32),
    );
    const irpj = dados.faturamento12m * presuncaoIRPJ * 0.15;
    const csll = dados.faturamento12m * presuncaoCSLL * 0.09;
    lpAnual = arredondar(irpj + csll);
  }
  const lpMensais = lpAnual ? arredondar(lpAnual / 12) : undefined;
  const lpAliquota =
    lpAnual && dados.faturamento12m
      ? arredondar((lpAnual / dados.faturamento12m) * 100)
      : undefined;
  resultados.push({
    regime: "presumido",
    resultado: lpFaltando.length ? "B" : "A",
    ...(lpMensais === undefined ? {} : { tributosMensais: lpMensais }),
    ...(lpAnual === undefined ? {} : { tributosAnuais: lpAnual }),
    ...(lpAliquota === undefined ? {} : { aliquotaEfetiva: lpAliquota }),
    faltando: lpFaltando,
    riscos: lpFaltando.length ? ["Dados essenciais pendentes"] : [],
    memoria: lpAnual
      ? [
          {
            etapa: "Presunções",
            descricao: "IRPJ e CSLL estimados pelas presunções da regra aprovada.",
            regra: `presumido.irpj_csll@${rlp?.versao ?? 0}`,
            referencia: "Regras aprovadas vigentes",
          },
        ]
      : [],
  });

  const lrFaltando: string[] = [];
  if (dados.despesasOperacionais === undefined)
    lrFaltando.push("Despesas operacionais dedutíveis.");
  if (dados.receitaRevendaPercentual === undefined)
    lrFaltando.push("Composição das receitas sujeitas a PIS/Cofins.");
  if (dados.situacaoCadastral && dados.situacaoCadastral !== "ativa")
    lrFaltando.push("Situação cadastral incompatível com conclusão.");
  let lrAnual: number | undefined;
  if (!lrFaltando.length) {
    const lucro = Math.max(0, dados.faturamento12m - (dados.despesasOperacionais ?? 0));
    lrAnual = arredondar(lucro * 0.24);
  }
  const lrMensais = lrAnual ? arredondar(lrAnual / 12) : undefined;
  const lrAliquota =
    lrAnual && dados.faturamento12m
      ? arredondar((lrAnual / dados.faturamento12m) * 100)
      : undefined;
  resultados.push({
    regime: "real",
    resultado: lrFaltando.length ? "B" : "A",
    ...(lrMensais === undefined ? {} : { tributosMensais: lrMensais }),
    ...(lrAnual === undefined ? {} : { tributosAnuais: lrAnual }),
    ...(lrAliquota === undefined ? {} : { aliquotaEfetiva: lrAliquota }),
    faltando: lrFaltando,
    riscos: lrFaltando.length ? ["Dados insuficientes para o Lucro Real"] : [],
    memoria: lrAnual
      ? [
          {
            etapa: "Lucro estimado",
            descricao: "Resultado tributável estimado após despesas informadas.",
            regra: "lucro-real.base",
            referencia: "Regras aprovadas vigentes",
          },
        ]
      : [],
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
      "Tributos devem ser validados pelo contador responsável.",
    ],
    limitacoes: [
      "Não considera incentivos fiscais específicos não cadastrados.",
      "Não substitui a revisão técnica do contador.",
    ],
  };
}
