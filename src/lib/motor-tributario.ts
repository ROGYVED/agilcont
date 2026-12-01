export type RegimeMotor = "simples" | "mei" | "presumido" | "real";
export type AnexoSimples = "I" | "II" | "III" | "IV" | "V";
export type CategoriaAtividadeMei = "comercio" | "industria" | "servicos" | "mista";
export type CategoriaPresuncaoLucro =
  "comercio_industria" | "transporte_nao_carga" | "servicos_gerais";

export interface DadosMotor {
  faturamento12m: number;
  faturamentoNaoDeclarado?: number;
  folha12m?: number;
  despesasOperacionais?: number;
  receitaRevendaPercentual?: number;
  anexo?: AnexoSimples;
  fatorRAplicavel?: boolean;
  atividadePermitidaSimples?: boolean;
  atividadePermitidaLucroPresumido?: boolean;
  atividadeUnicaPresumido?: boolean;
  categoriaPresuncaoLucro?: CategoriaPresuncaoLucro;
  faturamentoAnoAnterior?: number;
  mesesAtividadeAnoAnterior?: number;
  atividadePermitidaMei?: boolean;
  categoriaAtividadeMei?: CategoriaAtividadeMei;
  faturamentoAnoCalendario?: number;
  mesesAtividadeAnoAtual?: number;
  participaOutraEmpresa?: boolean;
  numeroEmpregadosMei?: number;
  requisitosLegaisMeiConferidos?: boolean;
  remuneracaoEmpregadoMeiConferida?: boolean;
  basesLucroRealConferidas?: boolean;
  baseIrpjReal12m?: number;
  baseCsllReal12m?: number;
  receitaPisCofins12m?: number;
  creditoPis12m?: number;
  creditoCofins12m?: number;
  baseOperacoesIbsCbsPeriodo?: number;
  baseOperacoesIbsCbsConferida?: boolean;
  semReceitasEspeciais?: boolean;
  receitaICMSST?: number;
  atividade?: "comercio" | "industria" | "servicos" | "servicos_profissionais" | "outro";
  cnaePrincipal?: string;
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
  motorVersao: "1.4.0";
  hash: string;
  resultados: ResultadoMotorRegime[];
  transicaoIbsCbs: ResultadoTransicaoIbsCbs;
  sensibilidade: Array<{
    cenario: string;
    simples: number | null;
    presumido: number | null;
    real: number | null;
  }>;
  premissas: string[];
  limitacoes: string[];
}

export interface ResultadoTransicaoIbsCbs {
  resultado: "B";
  baseTributavel?: number;
  cbsTeste?: number;
  ibsTeste?: number;
  totalBrutoTeste?: number;
  faltando: string[];
  riscos: string[];
  memoria: ResultadoMotorRegime["memoria"];
}

interface FaixaSimples {
  limiteSuperior: number;
  aliquotaNominal: number;
  parcelaDeduzir: number;
}

interface TabelaSimples {
  anexos: Record<AnexoSimples, FaixaSimples[]>;
  limiteAnual: number;
  sublimiteConservador: number;
  fatorR: number;
}

interface TabelaPresumido {
  limiteAnualAnterior: number;
  limiteMensalProporcional: number;
  basesPresuncao: Record<CategoriaPresuncaoLucro, { irpj: number; csll: number }>;
  aliquotaIrpj: number;
  adicionalIrpj: number;
  limiteAdicionalIrpjMensal: number;
  aliquotaCsll: number;
  aliquotaPis: number;
  aliquotaCofins: number;
}

interface TabelaMei {
  limiteAnual: number;
  limiteMensalProporcional: number;
  salarioMinimoMensal: number;
  aliquotaPrevidenciaria: number;
  parcelaIcmsMensal: number;
  parcelaIssMensal: number;
}

interface TabelaReal {
  aliquotaIrpj: number;
  adicionalIrpj: number;
  limiteAdicionalIrpjMensal: number;
  aliquotaCsll: number;
  aliquotaPis: number;
  aliquotaCofins: number;
}

interface TabelaTransicaoIbsCbs {
  aliquotaCbsTeste: number;
  aliquotaIbsTeste: number;
}

interface CalculoSimples {
  elegivel: boolean;
  faltando: string[];
  riscos: string[];
  memoria: ResultadoMotorRegime["memoria"];
  tributosMensais?: number;
  tributosAnuais?: number;
  aliquotaEfetiva?: number;
}

interface CalculoPresumido {
  resultado: "B" | "C";
  faltando: string[];
  riscos: string[];
  memoria: ResultadoMotorRegime["memoria"];
  tributosMensais?: number;
  tributosAnuais?: number;
  aliquotaEfetiva?: number;
}

interface CalculoMei {
  resultado: "B" | "C";
  faltando: string[];
  riscos: string[];
  memoria: ResultadoMotorRegime["memoria"];
  tributosMensais?: number;
  tributosAnuais?: number;
  aliquotaEfetiva?: number;
}

interface CalculoReal {
  resultado: "B" | "C";
  faltando: string[];
  riscos: string[];
  memoria: ResultadoMotorRegime["memoria"];
  tributosMensais?: number;
  tributosAnuais?: number;
  aliquotaEfetiva?: number;
}

const ANEXOS: AnexoSimples[] = ["I", "II", "III", "IV", "V"];
const CATEGORIAS_MEI: CategoriaAtividadeMei[] = ["comercio", "industria", "servicos", "mista"];
const CATEGORIAS_PRESUMIDO: CategoriaPresuncaoLucro[] = [
  "comercio_industria",
  "transporte_nao_carga",
  "servicos_gerais",
];
const arredondar = (valor: number) => Math.round((valor + Number.EPSILON) * 100) / 100;
const ehRegistro = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);
const numeroFinito = (valor: unknown): valor is number =>
  typeof valor === "number" && Number.isFinite(valor);

const normalizarHash = (valor: unknown): unknown => {
  if (Array.isArray(valor)) return valor.map(normalizarHash);
  if (ehRegistro(valor))
    return Object.fromEntries(
      Object.keys(valor)
        .sort()
        .map((chave) => [chave, normalizarHash(valor[chave])]),
    );
  return valor;
};

const hashEstavel = (valor: unknown) =>
  JSON.stringify(normalizarHash(valor))
    .split("")
    .reduce((hash, char) => ((hash << 5) - hash + char.charCodeAt(0)) | 0, 0)
    .toString(16);

const temDadosEssenciais = (dados: DadosMotor) =>
  numeroFinito(dados.faturamento12m) &&
  dados.faturamento12m > 0 &&
  /^\d{4}-(0[1-9]|1[0-2])$/.test(dados.periodoApuracao);

const vigenciaContem = (regra: RegraAprovada, periodo: string) => {
  const inicio = regra.vigenteDe.slice(0, 7);
  const fim = regra.vigenteAte?.slice(0, 7);
  return periodo >= inicio && (!fim || periodo <= fim);
};

const obterRegra = (regras: Record<string, RegraAprovada>, nome: string, periodo: string) => {
  const regra = regras[nome];
  return regra && vigenciaContem(regra, periodo) ? regra : null;
};

function lerTabelaSimples(regra: RegraAprovada | null): TabelaSimples | null {
  if (!regra || regra.formula !== "simples.faixas.v1") return null;
  const parametros = regra.parametros;
  const anexosParam = parametros["anexos"];
  const limiteAnual = parametros["limiteAnual"];
  const sublimiteConservador = parametros["sublimiteConservador"];
  const fatorR = parametros["fatorR"];
  if (
    !ehRegistro(anexosParam) ||
    !numeroFinito(limiteAnual) ||
    !numeroFinito(sublimiteConservador) ||
    !numeroFinito(fatorR) ||
    limiteAnual <= 0 ||
    sublimiteConservador <= 0 ||
    fatorR <= 0 ||
    fatorR >= 1
  )
    return null;

  const anexos = {} as Record<AnexoSimples, FaixaSimples[]>;
  for (const anexo of ANEXOS) {
    const faixasParam = anexosParam[anexo];
    if (!Array.isArray(faixasParam) || faixasParam.length !== 6) return null;
    const faixas: FaixaSimples[] = [];
    for (const item of faixasParam) {
      if (!ehRegistro(item)) return null;
      const limite = item["limiteSuperior"];
      const aliquota = item["aliquotaNominal"];
      const deducao = item["parcelaDeduzir"];
      if (
        !numeroFinito(limite) ||
        !numeroFinito(aliquota) ||
        !numeroFinito(deducao) ||
        limite <= 0 ||
        aliquota < 0 ||
        aliquota > 1 ||
        deducao < 0
      )
        return null;
      faixas.push({
        limiteSuperior: limite,
        aliquotaNominal: aliquota,
        parcelaDeduzir: deducao,
      });
    }
    if (
      faixas.some(
        (faixa, indice) => indice > 0 && faixa.limiteSuperior <= faixas[indice - 1]!.limiteSuperior,
      )
    )
      return null;
    anexos[anexo] = faixas;
  }

  return { anexos, limiteAnual, sublimiteConservador, fatorR };
}

function lerTabelaPresumido(regra: RegraAprovada | null): TabelaPresumido | null {
  if (!regra || regra.formula !== "presumido.federal.v1") return null;
  const parametros = regra.parametros;
  const basesParam = parametros["basesPresuncao"];
  const limiteAnualAnterior = parametros["limiteAnualAnterior"];
  const limiteMensalProporcional = parametros["limiteMensalProporcional"];
  const aliquotaIrpj = parametros["aliquotaIrpj"];
  const adicionalIrpj = parametros["adicionalIrpj"];
  const limiteAdicionalIrpjMensal = parametros["limiteAdicionalIrpjMensal"];
  const aliquotaCsll = parametros["aliquotaCsll"];
  const aliquotaPis = parametros["aliquotaPis"];
  const aliquotaCofins = parametros["aliquotaCofins"];
  if (
    !ehRegistro(basesParam) ||
    !numeroFinito(limiteAnualAnterior) ||
    !numeroFinito(limiteMensalProporcional) ||
    !numeroFinito(aliquotaIrpj) ||
    !numeroFinito(adicionalIrpj) ||
    !numeroFinito(limiteAdicionalIrpjMensal) ||
    !numeroFinito(aliquotaCsll) ||
    !numeroFinito(aliquotaPis) ||
    !numeroFinito(aliquotaCofins) ||
    limiteAnualAnterior <= 0 ||
    limiteMensalProporcional <= 0 ||
    aliquotaIrpj <= 0 ||
    aliquotaIrpj > 1 ||
    adicionalIrpj < 0 ||
    adicionalIrpj > 1 ||
    limiteAdicionalIrpjMensal < 0 ||
    aliquotaCsll <= 0 ||
    aliquotaCsll > 1 ||
    aliquotaPis < 0 ||
    aliquotaPis > 1 ||
    aliquotaCofins < 0 ||
    aliquotaCofins > 1
  )
    return null;

  const basesPresuncao = {} as TabelaPresumido["basesPresuncao"];
  for (const categoria of CATEGORIAS_PRESUMIDO) {
    const base = basesParam[categoria];
    if (
      !ehRegistro(base) ||
      !numeroFinito(base["irpj"]) ||
      !numeroFinito(base["csll"]) ||
      base["irpj"] <= 0 ||
      base["irpj"] > 1 ||
      base["csll"] <= 0 ||
      base["csll"] > 1
    )
      return null;
    basesPresuncao[categoria] = { irpj: base["irpj"], csll: base["csll"] };
  }

  return {
    limiteAnualAnterior,
    limiteMensalProporcional,
    basesPresuncao,
    aliquotaIrpj,
    adicionalIrpj,
    limiteAdicionalIrpjMensal,
    aliquotaCsll,
    aliquotaPis,
    aliquotaCofins,
  };
}

function lerTabelaMei(regra: RegraAprovada | null): TabelaMei | null {
  if (!regra || regra.formula !== "mei.das.v1") return null;
  const parametros = regra.parametros;
  const limiteAnual = parametros["limiteAnual"];
  const limiteMensalProporcional = parametros["limiteMensalProporcional"];
  const salarioMinimoMensal = parametros["salarioMinimoMensal"];
  const aliquotaPrevidenciaria = parametros["aliquotaPrevidenciaria"];
  const parcelaIcmsMensal = parametros["parcelaIcmsMensal"];
  const parcelaIssMensal = parametros["parcelaIssMensal"];
  if (
    !numeroFinito(limiteAnual) ||
    !numeroFinito(limiteMensalProporcional) ||
    !numeroFinito(salarioMinimoMensal) ||
    !numeroFinito(aliquotaPrevidenciaria) ||
    !numeroFinito(parcelaIcmsMensal) ||
    !numeroFinito(parcelaIssMensal) ||
    limiteAnual <= 0 ||
    limiteMensalProporcional <= 0 ||
    salarioMinimoMensal <= 0 ||
    aliquotaPrevidenciaria <= 0 ||
    aliquotaPrevidenciaria > 1 ||
    parcelaIcmsMensal < 0 ||
    parcelaIssMensal < 0
  )
    return null;
  return {
    limiteAnual,
    limiteMensalProporcional,
    salarioMinimoMensal,
    aliquotaPrevidenciaria,
    parcelaIcmsMensal,
    parcelaIssMensal,
  };
}

function lerTabelaReal(regra: RegraAprovada | null): TabelaReal | null {
  if (!regra || regra.formula !== "real.federal.v1") return null;
  const parametros = regra.parametros;
  const aliquotaIrpj = parametros["aliquotaIrpj"];
  const adicionalIrpj = parametros["adicionalIrpj"];
  const limiteAdicionalIrpjMensal = parametros["limiteAdicionalIrpjMensal"];
  const aliquotaCsll = parametros["aliquotaCsll"];
  const aliquotaPis = parametros["aliquotaPis"];
  const aliquotaCofins = parametros["aliquotaCofins"];
  if (
    !numeroFinito(aliquotaIrpj) ||
    !numeroFinito(adicionalIrpj) ||
    !numeroFinito(limiteAdicionalIrpjMensal) ||
    !numeroFinito(aliquotaCsll) ||
    !numeroFinito(aliquotaPis) ||
    !numeroFinito(aliquotaCofins) ||
    aliquotaIrpj <= 0 ||
    aliquotaIrpj > 1 ||
    adicionalIrpj < 0 ||
    adicionalIrpj > 1 ||
    limiteAdicionalIrpjMensal <= 0 ||
    aliquotaCsll <= 0 ||
    aliquotaCsll > 1 ||
    aliquotaPis <= 0 ||
    aliquotaPis > 1 ||
    aliquotaCofins <= 0 ||
    aliquotaCofins > 1
  )
    return null;
  return {
    aliquotaIrpj,
    adicionalIrpj,
    limiteAdicionalIrpjMensal,
    aliquotaCsll,
    aliquotaPis,
    aliquotaCofins,
  };
}

function lerTabelaTransicao(regra: RegraAprovada | null): TabelaTransicaoIbsCbs | null {
  if (!regra || regra.formula !== "reforma.ibscbs2026.v1") return null;
  const aliquotaCbsTeste = regra.parametros["aliquotaCbsTeste"];
  const aliquotaIbsTeste = regra.parametros["aliquotaIbsTeste"];
  if (
    !numeroFinito(aliquotaCbsTeste) ||
    !numeroFinito(aliquotaIbsTeste) ||
    aliquotaCbsTeste < 0 ||
    aliquotaCbsTeste > 1 ||
    aliquotaIbsTeste < 0 ||
    aliquotaIbsTeste > 1
  )
    return null;
  return { aliquotaCbsTeste, aliquotaIbsTeste };
}

function calcularMei(dados: DadosMotor, regraMei: RegraAprovada | null): CalculoMei {
  const faltando: string[] = [];
  const riscos: string[] = [];
  const memoria: CalculoMei["memoria"] = [];
  const tabela = lerTabelaMei(regraMei);

  if (dados.optanteMei === false)
    return {
      resultado: "C",
      faltando,
      riscos: ["A empresa foi confirmada como não optante pelo MEI."],
      memoria,
    };
  if (dados.optanteMei !== true) faltando.push("Confirmação se a empresa é optante pelo MEI.");
  if (dados.atividadePermitidaMei === undefined)
    faltando.push("Confirmação profissional de que todas as atividades são permitidas ao MEI.");
  else if (!dados.atividadePermitidaMei)
    return {
      resultado: "C",
      faltando,
      riscos: ["A atividade foi confirmada como não permitida ao MEI."],
      memoria,
    };
  if (dados.requisitosLegaisMeiConferidos === undefined)
    faltando.push("Confirmação profissional dos demais requisitos legais para permanência no MEI.");
  else if (!dados.requisitosLegaisMeiConferidos)
    return {
      resultado: "C",
      faltando,
      riscos: ["Os demais requisitos legais do MEI foram confirmados como não atendidos."],
      memoria,
    };
  if (!dados.categoriaAtividadeMei)
    faltando.push("Classificação das atividades do MEI (comércio, indústria, serviços ou mista).");
  if (dados.faturamentoAnoCalendario === undefined)
    faltando.push("Receita bruta do ano-calendário para verificar o limite do MEI.");
  else if (!numeroFinito(dados.faturamentoAnoCalendario) || dados.faturamentoAnoCalendario < 0)
    faltando.push("Receita bruta do ano-calendário inválida.");
  if (dados.mesesAtividadeAnoAtual === undefined)
    faltando.push(
      "Meses de atividade no ano-calendário para aplicar o limite proporcional do MEI.",
    );
  else if (
    !numeroFinito(dados.mesesAtividadeAnoAtual) ||
    !Number.isInteger(dados.mesesAtividadeAnoAtual) ||
    dados.mesesAtividadeAnoAtual < 1 ||
    dados.mesesAtividadeAnoAtual > 12
  )
    faltando.push("Quantidade de meses de atividade no ano-calendário inválida.");
  if (dados.participaOutraEmpresa === undefined)
    faltando.push("Confirmação de que o titular não participa de outra empresa.");
  else if (dados.participaOutraEmpresa)
    return {
      resultado: "C",
      faltando,
      riscos: ["O titular foi confirmado como participante de outra empresa."],
      memoria,
    };
  if (dados.numeroEmpregadosMei === undefined) faltando.push("Quantidade de empregados do MEI.");
  else if (
    !numeroFinito(dados.numeroEmpregadosMei) ||
    !Number.isInteger(dados.numeroEmpregadosMei) ||
    dados.numeroEmpregadosMei < 0
  )
    faltando.push("Quantidade de empregados do MEI inválida.");
  else if (dados.numeroEmpregadosMei > 1)
    return {
      resultado: "C",
      faltando,
      riscos: ["A quantidade de empregados informada excede o limite geral do MEI."],
      memoria,
    };
  if (dados.numeroEmpregadosMei === 1) {
    if (dados.remuneracaoEmpregadoMeiConferida === undefined)
      faltando.push("Confirmação da remuneração legal do empregado do MEI.");
    else if (!dados.remuneracaoEmpregadoMeiConferida)
      return {
        resultado: "C",
        faltando,
        riscos: [
          "A remuneração do empregado foi confirmada como incompatível com as regras do MEI.",
        ],
        memoria,
      };
  }
  if (dados.semReceitasEspeciais !== true)
    faltando.push("Confirmação das atividades e receitas sujeitas a tratamento especial.");
  if (!regraMei) faltando.push("Regra aprovada do DAS-MEI vigente.");
  else if (!tabela) faltando.push("Parâmetros aprovados do DAS-MEI inválidos.");

  if (
    tabela &&
    numeroFinito(dados.faturamentoAnoCalendario) &&
    numeroFinito(dados.mesesAtividadeAnoAtual) &&
    Number.isInteger(dados.mesesAtividadeAnoAtual) &&
    dados.mesesAtividadeAnoAtual >= 1 &&
    dados.mesesAtividadeAnoAtual <= 12
  ) {
    const limite =
      dados.mesesAtividadeAnoAtual === 12
        ? tabela.limiteAnual
        : tabela.limiteMensalProporcional * dados.mesesAtividadeAnoAtual;
    if (dados.faturamentoAnoCalendario > limite)
      return {
        resultado: "C",
        faltando,
        riscos: ["Receita do ano-calendário supera o limite legal proporcional do MEI."],
        memoria,
      };
  }

  if (faltando.length > 0 || !tabela || !dados.categoriaAtividadeMei)
    return { resultado: "B", faltando, riscos, memoria };

  const possuiIcms = ["comercio", "industria", "mista"].includes(dados.categoriaAtividadeMei);
  const possuiIss = ["servicos", "mista"].includes(dados.categoriaAtividadeMei);
  const parcelaPrevidenciaria = tabela.salarioMinimoMensal * tabela.aliquotaPrevidenciaria;
  const parcelaIcms = possuiIcms ? tabela.parcelaIcmsMensal : 0;
  const parcelaIss = possuiIss ? tabela.parcelaIssMensal : 0;
  const tributosMensais = arredondar(parcelaPrevidenciaria + parcelaIcms + parcelaIss);
  const tributosAnuais = arredondar(tributosMensais * 12);
  const aliquotaEfetiva = arredondar((tributosAnuais / dados.faturamento12m) * 100);

  memoria.push({
    etapa: "Contribuição previdenciária do MEI",
    descricao: `${(tabela.aliquotaPrevidenciaria * 100).toFixed(2)}% do salário mínimo de R$ ${tabela.salarioMinimoMensal.toFixed(2)} = R$ ${parcelaPrevidenciaria.toFixed(2)} por mês.`,
    regra: `mei.das.v${regraMei?.versao ?? 1}`,
    referencia: "Lei Complementar 123/2006, art. 18-A, § 3º, V.",
  });
  if (possuiIcms)
    memoria.push({
      etapa: "Parcela fixa de ICMS do MEI",
      descricao: `R$ ${parcelaIcms.toFixed(2)} por mês.`,
      regra: `mei.das.v${regraMei?.versao ?? 1}`,
      referencia: "Lei Complementar 123/2006, art. 18-A, § 3º, V.",
    });
  if (possuiIss)
    memoria.push({
      etapa: "Parcela fixa de ISS do MEI",
      descricao: `R$ ${parcelaIss.toFixed(2)} por mês.`,
      regra: `mei.das.v${regraMei?.versao ?? 1}`,
      referencia: "Lei Complementar 123/2006, art. 18-A, § 3º, V.",
    });
  faltando.push(
    "Obrigações adicionais, empregado, retenções e receitas especiais não estão incluídos.",
  );
  riscos.push(
    "Valor anual projetado como 12 parcelas mensais do DAS; não substitui a guia oficial do PGMEI.",
    "Limite e elegibilidade do MEI dependem da receita consolidada e da confirmação de todas as condições legais.",
  );
  return {
    resultado: "B",
    faltando,
    riscos,
    memoria,
    tributosMensais,
    tributosAnuais,
    aliquotaEfetiva,
  };
}

function calcularSimples(
  dados: DadosMotor,
  regraSimples: RegraAprovada | null,
  faturamento12m = dados.faturamento12m,
): CalculoSimples {
  const faltando: string[] = [];
  const riscos: string[] = [];
  const memoria: CalculoSimples["memoria"] = [];
  const tabela = lerTabelaSimples(regraSimples);

  if (dados.optanteMei === true)
    return {
      elegivel: true,
      faltando: [
        "Empresa optante pelo MEI; cálculo específico será implementado na próxima etapa.",
      ],
      riscos: ["O modelo padrão do Simples não deve ser usado para estimar a tributação do MEI."],
      memoria,
    };
  if (dados.optanteMei === undefined) faltando.push("Confirmação se a empresa é optante pelo MEI.");
  if (!regraSimples) faltando.push("Regra aprovada do Simples Nacional vigente.");
  else if (!tabela) faltando.push("Parâmetros da regra do Simples Nacional inválidos.");
  if (!dados.situacaoCadastral) faltando.push("Confirmação da situação cadastral da empresa.");
  else if (dados.situacaoCadastral !== "ativa")
    return {
      elegivel: false,
      faltando: [],
      riscos: ["Empresa com situação cadastral incompatível com o enquadramento."],
      memoria,
    };
  if (dados.atividadePermitidaSimples === undefined)
    faltando.push("Confirmação profissional de que a atividade pode optar pelo Simples.");
  else if (!dados.atividadePermitidaSimples)
    return {
      elegivel: false,
      faltando: [],
      riscos: ["A atividade foi marcada como impedida de optar pelo Simples Nacional."],
      memoria,
    };
  if (!dados.anexo) faltando.push("Anexo do Simples Nacional aplicável à atividade.");
  if (dados.semReceitasEspeciais !== true)
    faltando.push("Confirmação das receitas sujeitas a segregações ou tratamentos especiais.");
  if (dados.anexo && ["III", "V"].includes(dados.anexo) && dados.fatorRAplicavel === undefined)
    faltando.push("Confirmação de aplicação do Fator R.");
  if (dados.fatorRAplicavel && dados.folha12m === undefined)
    faltando.push("Folha de pagamento dos últimos 12 meses para o Fator R.");
  if (dados.fatorRAplicavel && dados.anexo && !["III", "V"].includes(dados.anexo))
    faltando.push("O Fator R só pode ser aplicado às atividades enquadradas nos Anexos III ou V.");
  if (dados.faturamentoNaoDeclarado !== undefined) {
    if (!numeroFinito(dados.faturamentoNaoDeclarado) || dados.faturamentoNaoDeclarado < 0)
      faltando.push("Faturamento não declarado inválido.");
    else if (dados.faturamentoNaoDeclarado > 0)
      faltando.push(
        "Há faturamento não declarado; reconcilie e informe o RBT12 correto antes de estimar tributos.",
      );
  }

  if (faturamento12m > (tabela?.limiteAnual ?? 4_800_000))
    return {
      elegivel: false,
      faltando: [],
      riscos: ["Receita bruta supera o limite anual de opção pelo Simples Nacional."],
      memoria,
    };

  if (faturamento12m > (tabela?.sublimiteConservador ?? 1_800_000))
    faltando.push(
      "Receita acima do sublimite conservador: é necessário validar o sublimite estadual e o tratamento de ICMS/ISS.",
    );

  if (faltando.length > 0 || !tabela || !dados.anexo) {
    return { elegivel: true, faltando, riscos, memoria };
  }

  let anexoAplicado = dados.anexo;
  if (dados.fatorRAplicavel) {
    const folha12m = dados.folha12m!;
    if (!numeroFinito(folha12m) || folha12m < 0) {
      return {
        elegivel: true,
        faltando: ["Folha de pagamento dos últimos 12 meses inválida."],
        riscos,
        memoria,
      };
    }
    const fatorR = folha12m / faturamento12m;
    anexoAplicado = fatorR >= tabela.fatorR ? "III" : "V";
    memoria.push({
      etapa: "Fator R",
      descricao: `Folha/RBT12 = ${(fatorR * 100).toFixed(2)}%; enquadramento calculado no Anexo ${anexoAplicado}.`,
      regra: `simples.faixas.v${regraSimples?.versao ?? 1}`,
      referencia: "Lei Complementar 123/2006, art. 18, §§ 5-J e 5-M.",
    });
  }

  const faixas = tabela.anexos[anexoAplicado];
  const faixa = faixas.find((item) => faturamento12m <= item.limiteSuperior);
  if (!faixa) {
    return {
      elegivel: false,
      faltando: [],
      riscos: ["Receita bruta não está coberta pelas faixas tributárias cadastradas."],
      memoria,
    };
  }

  const aliquotaEfetiva =
    (faturamento12m * faixa.aliquotaNominal - faixa.parcelaDeduzir) / faturamento12m;
  if (!Number.isFinite(aliquotaEfetiva) || aliquotaEfetiva < 0 || aliquotaEfetiva > 1) {
    return {
      elegivel: true,
      faltando: ["A alíquota efetiva resultou fora do intervalo permitido."],
      riscos,
      memoria,
    };
  }

  const tributosAnuais = arredondar(faturamento12m * aliquotaEfetiva);
  const tributosMensais = arredondar(tributosAnuais / 12);
  const aliquotaPercentual = arredondar(aliquotaEfetiva * 100);
  if (anexoAplicado === "IV")
    riscos.push(
      "No Anexo IV, a contribuição previdenciária patronal é apurada fora do DAS e não está incluída nesta estimativa.",
    );
  memoria.push({
    etapa: `Anexo ${anexoAplicado}`,
    descricao: `RBT12 de R$ ${faturamento12m.toFixed(2)} × alíquota nominal ${(faixa.aliquotaNominal * 100).toFixed(2)}% − parcela a deduzir de R$ ${faixa.parcelaDeduzir.toFixed(2)} = alíquota efetiva ${aliquotaPercentual.toFixed(2)}%.`,
    regra: `simples.faixas.v${regraSimples?.versao ?? 1}`,
    referencia: `Lei Complementar 123/2006, art. 18 e Anexo ${anexoAplicado}.`,
  });
  riscos.push(
    "Estimativa anualizada pelo RBT12; o valor mensal é a média dos últimos 12 meses, não uma guia PGDAS-D.",
    "O resultado não constitui recomendação; os demais regimes dependem de regras aprovadas e bases contábeis conferidas.",
  );
  return {
    elegivel: true,
    faltando: [
      "Comparação completa depende de regras aprovadas e dados suficientes para cada regime.",
    ],
    riscos,
    memoria,
    tributosMensais,
    tributosAnuais,
    aliquotaEfetiva: aliquotaPercentual,
  };
}

function calcularPresumido(
  dados: DadosMotor,
  regraPresumido: RegraAprovada | null,
  faturamento12m = dados.faturamento12m,
): CalculoPresumido {
  const faltando: string[] = [];
  const riscos: string[] = [];
  const memoria: CalculoPresumido["memoria"] = [];
  const tabela = lerTabelaPresumido(regraPresumido);

  if (dados.situacaoCadastral && dados.situacaoCadastral !== "ativa")
    return {
      resultado: "C",
      faltando,
      riscos: ["Empresa com situação cadastral incompatível com o enquadramento."],
      memoria,
    };
  if (dados.atividadePermitidaLucroPresumido === false)
    return {
      resultado: "C",
      faltando,
      riscos: ["A empresa foi confirmada como impedida de optar pelo Lucro Presumido."],
      memoria,
    };
  if (dados.atividadePermitidaLucroPresumido !== true)
    faltando.push("Confirmação profissional de que a empresa pode optar pelo Lucro Presumido.");
  if (dados.atividadeUnicaPresumido !== true)
    faltando.push("Segregação de receitas por atividade para o Lucro Presumido.");
  if (!dados.categoriaPresuncaoLucro)
    faltando.push("Categoria de presunção de IRPJ/CSLL confirmada pelo contador.");
  if (dados.semReceitasEspeciais !== true)
    faltando.push("Confirmação e segregação de receitas com tratamentos fiscais especiais.");
  if (dados.faturamentoNaoDeclarado === undefined)
    faltando.push("Confirmação de que não há faturamento não declarado.");
  else if (!numeroFinito(dados.faturamentoNaoDeclarado) || dados.faturamentoNaoDeclarado < 0)
    faltando.push("Faturamento não declarado inválido.");
  else if (dados.faturamentoNaoDeclarado > 0)
    faltando.push("Reconcilie o faturamento não declarado antes de estimar tributos.");
  if (dados.faturamentoAnoAnterior === undefined)
    faltando.push("Receita bruta do ano-calendário anterior para verificar o limite do regime.");
  else if (!numeroFinito(dados.faturamentoAnoAnterior) || dados.faturamentoAnoAnterior < 0)
    faltando.push("Receita do ano-calendário anterior inválida.");
  if (dados.mesesAtividadeAnoAnterior === undefined)
    faltando.push(
      "Meses de atividade no ano-calendário anterior para aplicar o limite proporcional.",
    );
  else if (
    !numeroFinito(dados.mesesAtividadeAnoAnterior) ||
    !Number.isInteger(dados.mesesAtividadeAnoAnterior) ||
    dados.mesesAtividadeAnoAnterior < 1 ||
    dados.mesesAtividadeAnoAnterior > 12
  )
    faltando.push("Quantidade de meses de atividade no ano anterior inválida.");
  if (!regraPresumido) faltando.push("Regra aprovada do Lucro Presumido vigente.");
  else if (!tabela) faltando.push("Parâmetros aprovados do Lucro Presumido inválidos.");

  if (
    tabela &&
    numeroFinito(dados.faturamentoAnoAnterior) &&
    numeroFinito(dados.mesesAtividadeAnoAnterior) &&
    Number.isInteger(dados.mesesAtividadeAnoAnterior) &&
    dados.mesesAtividadeAnoAnterior >= 1 &&
    dados.mesesAtividadeAnoAnterior <= 12
  ) {
    const limite =
      dados.mesesAtividadeAnoAnterior === 12
        ? tabela.limiteAnualAnterior
        : tabela.limiteMensalProporcional * dados.mesesAtividadeAnoAnterior;
    if (dados.faturamentoAnoAnterior > limite)
      return {
        resultado: "C",
        faltando,
        riscos: ["Receita do ano anterior supera o limite legal do Lucro Presumido."],
        memoria,
      };
  }

  if (faltando.length > 0 || !tabela || !regraPresumido || !dados.categoriaPresuncaoLucro)
    return { resultado: "B", faltando, riscos, memoria };

  const base = tabela.basesPresuncao[dados.categoriaPresuncaoLucro];
  const baseIrpj = faturamento12m * base.irpj;
  const baseCsll = faturamento12m * base.csll;
  const irpj = baseIrpj * tabela.aliquotaIrpj;
  const adicionalIrpj =
    Math.max(0, baseIrpj - tabela.limiteAdicionalIrpjMensal * 12) * tabela.adicionalIrpj;
  const csll = baseCsll * tabela.aliquotaCsll;
  const pis = faturamento12m * tabela.aliquotaPis;
  const cofins = faturamento12m * tabela.aliquotaCofins;
  const tributosAnuais = arredondar(irpj + adicionalIrpj + csll + pis + cofins);
  const aliquotaEfetiva = arredondar((tributosAnuais / faturamento12m) * 100);

  memoria.push({
    etapa: "IRPJ — Lucro Presumido",
    descricao: `Base presumida de R$ ${baseIrpj.toFixed(2)} × ${(tabela.aliquotaIrpj * 100).toFixed(2)}% = R$ ${irpj.toFixed(2)}.`,
    regra: `presumido.federal.v${regraPresumido.versao}`,
    referencia: "Lei 9.249/1995, arts. 3º e 15.",
  });
  memoria.push({
    etapa: "Adicional de IRPJ",
    descricao: `Adicional anual estimado: R$ ${adicionalIrpj.toFixed(2)}; limite anualizado de R$ ${(tabela.limiteAdicionalIrpjMensal * 12).toFixed(2)} sobre a base presumida.`,
    regra: `presumido.federal.v${regraPresumido.versao}`,
    referencia: "Lei 9.249/1995, art. 3º, § 1º.",
  });
  memoria.push({
    etapa: "CSLL — Lucro Presumido",
    descricao: `Base presumida de R$ ${baseCsll.toFixed(2)} × ${(tabela.aliquotaCsll * 100).toFixed(2)}% = R$ ${csll.toFixed(2)}.`,
    regra: `presumido.federal.v${regraPresumido.versao}`,
    referencia: "Lei 9.249/1995, art. 20; Lei 7.689/1988, art. 3º.",
  });
  memoria.push({
    etapa: "PIS/COFINS cumulativos",
    descricao: `PIS de R$ ${pis.toFixed(2)} + COFINS de R$ ${cofins.toFixed(2)}.`,
    regra: `presumido.federal.v${regraPresumido.versao}`,
    referencia: "Leis 9.715/1998 e 9.718/1998.",
  });
  faltando.push(
    "ISS/ICMS, contribuição previdenciária patronal e a transição IBS/CBS não estão incluídos no subtotal federal.",
  );
  riscos.push(
    "Subtotal federal anualizado pelo faturamento informado; não substitui apuração trimestral.",
    "A presunção selecionada exige conferência da atividade e das exceções legais pelo contador.",
  );
  return {
    resultado: "B",
    faltando,
    riscos,
    memoria,
    tributosMensais: arredondar(tributosAnuais / 12),
    tributosAnuais,
    aliquotaEfetiva,
  };
}

function calcularReal(dados: DadosMotor, regraReal: RegraAprovada | null): CalculoReal {
  const faltando: string[] = [];
  const riscos: string[] = [];
  const memoria: CalculoReal["memoria"] = [];
  const tabela = lerTabelaReal(regraReal);

  if (dados.situacaoCadastral && dados.situacaoCadastral !== "ativa")
    return {
      resultado: "C",
      faltando,
      riscos: ["Empresa com situação cadastral incompatível com o enquadramento."],
      memoria,
    };
  if (dados.basesLucroRealConferidas !== true)
    faltando.push(
      "Confirmação do contador de que as bases e créditos do Lucro Real foram conciliados.",
    );
  if (dados.baseIrpjReal12m === undefined)
    faltando.push("Base tributável de IRPJ apurada para os últimos 12 meses.");
  else if (!numeroFinito(dados.baseIrpjReal12m) || dados.baseIrpjReal12m < 0)
    faltando.push(
      "Base tributável de IRPJ inválida; prejuízo fiscal requer tratamento específico.",
    );
  if (dados.baseCsllReal12m === undefined)
    faltando.push("Base tributável de CSLL apurada para os últimos 12 meses.");
  else if (!numeroFinito(dados.baseCsllReal12m) || dados.baseCsllReal12m < 0)
    faltando.push("Base tributável de CSLL inválida; base negativa requer tratamento específico.");
  if (dados.receitaPisCofins12m === undefined)
    faltando.push("Receita sujeita a PIS/COFINS não cumulativos dos últimos 12 meses.");
  else if (!numeroFinito(dados.receitaPisCofins12m) || dados.receitaPisCofins12m < 0)
    faltando.push("Receita sujeita a PIS/COFINS inválida.");
  if (dados.creditoPis12m === undefined)
    faltando.push("Créditos de PIS reconhecidos pelo contador nos últimos 12 meses.");
  else if (!numeroFinito(dados.creditoPis12m) || dados.creditoPis12m < 0)
    faltando.push("Créditos de PIS inválidos.");
  if (dados.creditoCofins12m === undefined)
    faltando.push("Créditos de COFINS reconhecidos pelo contador nos últimos 12 meses.");
  else if (!numeroFinito(dados.creditoCofins12m) || dados.creditoCofins12m < 0)
    faltando.push("Créditos de COFINS inválidos.");
  if (dados.semReceitasEspeciais !== true)
    faltando.push("Confirmação e segregação de receitas com tratamentos fiscais especiais.");
  if (dados.faturamentoNaoDeclarado === undefined)
    faltando.push("Confirmação de que não há faturamento não declarado.");
  else if (!numeroFinito(dados.faturamentoNaoDeclarado) || dados.faturamentoNaoDeclarado < 0)
    faltando.push("Faturamento não declarado inválido.");
  else if (dados.faturamentoNaoDeclarado > 0)
    faltando.push("Reconcilie o faturamento não declarado antes de estimar tributos.");
  if (!regraReal) faltando.push("Regra aprovada do Lucro Real vigente.");
  else if (!tabela) faltando.push("Parâmetros aprovados do Lucro Real inválidos.");

  if (
    faltando.length > 0 ||
    !tabela ||
    !regraReal ||
    !numeroFinito(dados.baseIrpjReal12m) ||
    !numeroFinito(dados.baseCsllReal12m) ||
    !numeroFinito(dados.receitaPisCofins12m) ||
    !numeroFinito(dados.creditoPis12m) ||
    !numeroFinito(dados.creditoCofins12m)
  )
    return { resultado: "B", faltando, riscos, memoria };

  const baseIrpj = dados.baseIrpjReal12m;
  const baseCsll = dados.baseCsllReal12m;
  const receitaPisCofins = dados.receitaPisCofins12m;
  const irpj = baseIrpj * tabela.aliquotaIrpj;
  const limiteAdicionalAnual = tabela.limiteAdicionalIrpjMensal * 12;
  const adicionalIrpj = Math.max(0, baseIrpj - limiteAdicionalAnual) * tabela.adicionalIrpj;
  const csll = baseCsll * tabela.aliquotaCsll;
  const pisBruto = receitaPisCofins * tabela.aliquotaPis;
  const cofinsBruta = receitaPisCofins * tabela.aliquotaCofins;
  const pis = Math.max(0, pisBruto - dados.creditoPis12m);
  const cofins = Math.max(0, cofinsBruta - dados.creditoCofins12m);
  const tributosAnuais = arredondar(irpj + adicionalIrpj + csll + pis + cofins);
  const aliquotaEfetiva = arredondar((tributosAnuais / dados.faturamento12m) * 100);

  memoria.push(
    {
      etapa: "IRPJ — Lucro Real",
      descricao: `Base tributável informada de R$ ${baseIrpj.toFixed(2)} × ${(tabela.aliquotaIrpj * 100).toFixed(2)}% = R$ ${irpj.toFixed(2)}.`,
      regra: `real.federal.v${regraReal.versao}`,
      referencia: "Lei 9.249/1995, arts. 3º e 15.",
    },
    {
      etapa: "Adicional de IRPJ",
      descricao: `Adicional anual estimado: R$ ${adicionalIrpj.toFixed(2)}; limite anualizado de R$ ${limiteAdicionalAnual.toFixed(2)} sobre a base tributável.`,
      regra: `real.federal.v${regraReal.versao}`,
      referencia: "Lei 9.249/1995, art. 3º, § 1º.",
    },
    {
      etapa: "CSLL — Lucro Real",
      descricao: `Base tributável informada de R$ ${baseCsll.toFixed(2)} × ${(tabela.aliquotaCsll * 100).toFixed(2)}% = R$ ${csll.toFixed(2)}.`,
      regra: `real.federal.v${regraReal.versao}`,
      referencia: "Lei 7.689/1988, art. 3º.",
    },
    {
      etapa: "PIS/COFINS não cumulativos",
      descricao: `PIS líquido de R$ ${pis.toFixed(2)} após créditos informados de R$ ${dados.creditoPis12m.toFixed(2)}; COFINS líquida de R$ ${cofins.toFixed(2)} após créditos informados de R$ ${dados.creditoCofins12m.toFixed(2)}.`,
      regra: `real.federal.v${regraReal.versao}`,
      referencia: "Leis 10.637/2002 e 10.833/2003, arts. 2º e 3º.",
    },
  );
  faltando.push(
    "ISS/ICMS, contribuição previdenciária patronal, IPI, retenções e a transição IBS/CBS não estão incluídos no subtotal federal.",
  );
  riscos.push(
    "Bases de IRPJ/CSLL e créditos de PIS/COFINS são informados pelo contador; o sistema não apura LALUR/LACS nem valida créditos fiscais.",
    "Estimativa anualizada; não reproduz apuração trimestral, estimativa mensal, prejuízo fiscal ou compensações de períodos anteriores.",
  );
  if (dados.creditoPis12m > pisBruto || dados.creditoCofins12m > cofinsBruta)
    riscos.push(
      "Crédito informado supera a contribuição do período; saldo a transportar não foi calculado.",
    );
  return {
    resultado: "B",
    faltando,
    riscos,
    memoria,
    tributosMensais: arredondar(tributosAnuais / 12),
    tributosAnuais,
    aliquotaEfetiva,
  };
}

function calcularTransicaoIbsCbs(
  dados: DadosMotor,
  regraTransicao: RegraAprovada | null,
): ResultadoTransicaoIbsCbs {
  const faltando: string[] = [];
  const riscos: string[] = [];
  const memoria: ResultadoTransicaoIbsCbs["memoria"] = [];
  const tabela = lerTabelaTransicao(regraTransicao);

  if (!dados.periodoApuracao.startsWith("2026"))
    faltando.push("A regra piloto de IBS/CBS está limitada ao ano-calendário de 2026.");
  if (!regraTransicao) faltando.push("Regra aprovada da transição IBS/CBS para 2026.");
  else if (!tabela) faltando.push("Parâmetros aprovados da transição IBS/CBS inválidos.");
  if (dados.baseOperacoesIbsCbsConferida !== true)
    faltando.push("Confirmação contábil da base de operações sujeitas a IBS/CBS no período.");
  if (dados.baseOperacoesIbsCbsPeriodo === undefined)
    faltando.push("Base de operações sujeitas a IBS/CBS no período informado.");
  else if (!numeroFinito(dados.baseOperacoesIbsCbsPeriodo) || dados.baseOperacoesIbsCbsPeriodo < 0)
    faltando.push("Base de operações IBS/CBS inválida.");
  if (dados.faturamentoNaoDeclarado === undefined)
    faltando.push("Confirmação de que não há faturamento não declarado.");
  else if (!numeroFinito(dados.faturamentoNaoDeclarado) || dados.faturamentoNaoDeclarado < 0)
    faltando.push("Faturamento não declarado inválido.");
  else if (dados.faturamentoNaoDeclarado > 0)
    faltando.push("Reconcilie o faturamento não declarado antes da estimativa de IBS/CBS.");

  if (
    faltando.length > 0 ||
    !tabela ||
    !regraTransicao ||
    !numeroFinito(dados.baseOperacoesIbsCbsPeriodo)
  )
    return { resultado: "B", faltando, riscos, memoria };

  const base = dados.baseOperacoesIbsCbsPeriodo;
  const cbsTeste = arredondar(base * tabela.aliquotaCbsTeste);
  const ibsTeste = arredondar(base * tabela.aliquotaIbsTeste);
  const totalBrutoTeste = arredondar(cbsTeste + ibsTeste);
  memoria.push(
    {
      etapa: "CBS — alíquota de teste 2026",
      descricao: `Base informada de R$ ${base.toFixed(2)} × ${(tabela.aliquotaCbsTeste * 100).toFixed(2)}% = R$ ${cbsTeste.toFixed(2)}.`,
      regra: `reforma.ibscbs2026.v${regraTransicao.versao}`,
      referencia: "Lei Complementar 214/2025, arts. 343, 346 e 348.",
    },
    {
      etapa: "IBS — alíquota de teste 2026",
      descricao: `Base informada de R$ ${base.toFixed(2)} × ${(tabela.aliquotaIbsTeste * 100).toFixed(2)}% = R$ ${ibsTeste.toFixed(2)}.`,
      regra: `reforma.ibscbs2026.v${regraTransicao.versao}`,
      referencia: "Lei Complementar 214/2025, arts. 343, 346 e 348.",
    },
  );
  riscos.push(
    "Valores brutos de teste, não representam tributo efetivamente devido em 2026 e não devem ser somados aos resultados dos regimes.",
    "Não calcula créditos, compensação com PIS/COFINS, cumprimento de obrigações acessórias nem exceções de incidência.",
  );
  return {
    resultado: "B",
    baseTributavel: base,
    cbsTeste,
    ibsTeste,
    totalBrutoTeste,
    faltando: [
      "Apuração de créditos, compensações, tratamento de exceções e valor efetivamente devido.",
    ],
    riscos,
    memoria,
  };
}

export function calcularTributacao(
  dados: DadosMotor,
  regras: Record<string, RegraAprovada>,
): ResultadoMotor {
  if (!temDadosEssenciais(dados)) {
    throw new Error("Informe um faturamento de 12 meses positivo e um período válido (AAAA-MM).");
  }

  const regraSimples = obterRegra(regras, "simples.faixas", dados.periodoApuracao);
  const regraMei = obterRegra(regras, "mei.das", dados.periodoApuracao);
  const regraPresumido = obterRegra(regras, "presumido.federal", dados.periodoApuracao);
  const regraReal = obterRegra(regras, "real.federal", dados.periodoApuracao);
  const regraTransicao = obterRegra(regras, "reforma.ibscbs2026", dados.periodoApuracao);
  const simples = calcularSimples(dados, regraSimples);
  const mei = calcularMei(dados, regraMei);
  const presumido = calcularPresumido(dados, regraPresumido);
  const real = calcularReal(dados, regraReal);
  const transicaoIbsCbs = calcularTransicaoIbsCbs(dados, regraTransicao);
  const resultadoSimples: ResultadoMotorRegime = {
    regime: "simples",
    resultado: simples.elegivel ? "B" : "C",
    faltando: simples.faltando,
    riscos: simples.riscos,
    memoria: simples.memoria,
    ...(simples.tributosMensais === undefined ? {} : { tributosMensais: simples.tributosMensais }),
    ...(simples.tributosAnuais === undefined ? {} : { tributosAnuais: simples.tributosAnuais }),
    ...(simples.aliquotaEfetiva === undefined ? {} : { aliquotaEfetiva: simples.aliquotaEfetiva }),
  };
  const resultados = [
    resultadoSimples,
    {
      regime: "mei" as const,
      resultado: mei.resultado,
      faltando: mei.faltando,
      riscos: mei.riscos,
      memoria: mei.memoria,
      ...(mei.tributosMensais === undefined ? {} : { tributosMensais: mei.tributosMensais }),
      ...(mei.tributosAnuais === undefined ? {} : { tributosAnuais: mei.tributosAnuais }),
      ...(mei.aliquotaEfetiva === undefined ? {} : { aliquotaEfetiva: mei.aliquotaEfetiva }),
    },
    {
      regime: "presumido" as const,
      resultado: presumido.resultado,
      faltando: presumido.faltando,
      riscos: presumido.riscos,
      memoria: presumido.memoria,
      ...(presumido.tributosMensais === undefined
        ? {}
        : { tributosMensais: presumido.tributosMensais }),
      ...(presumido.tributosAnuais === undefined
        ? {}
        : { tributosAnuais: presumido.tributosAnuais }),
      ...(presumido.aliquotaEfetiva === undefined
        ? {}
        : { aliquotaEfetiva: presumido.aliquotaEfetiva }),
    },
    {
      regime: "real" as const,
      resultado: real.resultado,
      faltando: real.faltando,
      riscos: real.riscos,
      memoria: real.memoria,
      ...(real.tributosMensais === undefined ? {} : { tributosMensais: real.tributosMensais }),
      ...(real.tributosAnuais === undefined ? {} : { tributosAnuais: real.tributosAnuais }),
      ...(real.aliquotaEfetiva === undefined ? {} : { aliquotaEfetiva: real.aliquotaEfetiva }),
    },
  ];

  const sensibilidade = [0, 0.1, 0.2, 0.3, 0.5].map((variacao) => {
    const faturamento = dados.faturamento12m * (1 + variacao);
    const calculo = calcularSimples(dados, regraSimples, faturamento);
    const calculoPresumido = calcularPresumido(dados, regraPresumido, faturamento);
    return {
      cenario: variacao === 0 ? "Atual" : `+${variacao * 100}%`,
      simples: calculo.tributosAnuais ?? null,
      presumido: calculoPresumido.tributosAnuais ?? null,
      real: null,
    };
  });

  return {
    motorVersao: "1.4.0",
    hash: hashEstavel({ dados, regras }),
    resultados,
    transicaoIbsCbs,
    sensibilidade,
    premissas: [
      "O cálculo usa os dados informados e as regras aprovadas vigentes no período.",
      "A estimativa do Simples considera uma única atividade/anexo e receita uniforme.",
      "O valor mensal exibido é uma média anualizada, não substitui a apuração do PGDAS-D.",
      "Faturamento acima do sublimite conservador permanece inconclusivo até validação estadual de ICMS/ISS.",
      "Tributos devem ser validados pelo contador responsável.",
    ],
    limitacoes: [
      "Lucro Presumido mostra apenas um subtotal federal anualizado; ISS/ICMS, contribuição previdenciária patronal e a transição IBS/CBS não estão incluídos.",
      "MEI calcula somente o DAS estimado com base em regra aprovada; empregados e obrigações adicionais ficam fora.",
      "Lucro Real usa bases tributáveis e créditos informados e conferidos pelo contador; não calcula LALUR/LACS nem valida créditos.",
      "IBS/CBS 2026 é exibido em bloco informativo separado; valores brutos de teste não são tributos efetivamente devidos.",
      "Não calcula segregação por receitas monofásicas, substituição tributária, exportação ou retenções.",
      "A transição IBS/CBS, tributos locais e previdenciários não estão incluídos nos subtotais.",
      "Não substitui a apuração oficial nem a revisão técnica do contador.",
    ],
  };
}
