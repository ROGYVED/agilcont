import { describe, expect, it } from "vitest";
import { calcularTributacao, type DadosMotor, type RegraAprovada } from "./motor-tributario";

const criarFaixas = (
  valores: Array<[number, number, number]>,
): Array<{ limiteSuperior: number; aliquotaNominal: number; parcelaDeduzir: number }> =>
  valores.map(([limiteSuperior, aliquotaNominal, parcelaDeduzir]) => ({
    limiteSuperior,
    aliquotaNominal,
    parcelaDeduzir,
  }));

const regras: Record<string, RegraAprovada> = {
  "simples.faixas": {
    formula: "simples.faixas.v1",
    parametros: {
      limiteAnual: 4_800_000,
      sublimiteConservador: 1_800_000,
      fatorR: 0.28,
      anexos: {
        I: criarFaixas([
          [180_000, 0.04, 0],
          [360_000, 0.073, 5_940],
          [720_000, 0.095, 13_860],
          [1_800_000, 0.107, 22_500],
          [3_600_000, 0.143, 87_300],
          [4_800_000, 0.19, 378_000],
        ]),
        II: criarFaixas([
          [180_000, 0.045, 0],
          [360_000, 0.078, 5_940],
          [720_000, 0.1, 13_860],
          [1_800_000, 0.112, 22_500],
          [3_600_000, 0.147, 85_500],
          [4_800_000, 0.3, 720_000],
        ]),
        III: criarFaixas([
          [180_000, 0.06, 0],
          [360_000, 0.112, 9_360],
          [720_000, 0.135, 17_640],
          [1_800_000, 0.16, 35_640],
          [3_600_000, 0.21, 125_640],
          [4_800_000, 0.33, 648_000],
        ]),
        IV: criarFaixas([
          [180_000, 0.045, 0],
          [360_000, 0.09, 8_100],
          [720_000, 0.102, 12_420],
          [1_800_000, 0.14, 39_780],
          [3_600_000, 0.22, 183_780],
          [4_800_000, 0.33, 828_000],
        ]),
        V: criarFaixas([
          [180_000, 0.155, 0],
          [360_000, 0.18, 4_500],
          [720_000, 0.195, 9_900],
          [1_800_000, 0.205, 17_100],
          [3_600_000, 0.23, 62_100],
          [4_800_000, 0.305, 540_000],
        ]),
      },
    },
    vigenteDe: "2018-01-01",
    versao: 1,
  },
  "presumido.federal": {
    formula: "presumido.federal.v1",
    parametros: {
      limiteAnualAnterior: 78_000_000,
      limiteMensalProporcional: 6_500_000,
      basesPresuncao: {
        comercio_industria: { irpj: 0.08, csll: 0.12 },
        transporte_nao_carga: { irpj: 0.16, csll: 0.12 },
        servicos_gerais: { irpj: 0.32, csll: 0.32 },
      },
      aliquotaIrpj: 0.15,
      adicionalIrpj: 0.1,
      limiteAdicionalIrpjMensal: 20_000,
      aliquotaCsll: 0.09,
      aliquotaPis: 0.0065,
      aliquotaCofins: 0.03,
    },
    vigenteDe: "2014-01-01",
    vigenteAte: "2026-12-31",
    versao: 1,
  },
  "mei.das": {
    formula: "mei.das.v1",
    parametros: {
      limiteAnual: 81_000,
      limiteMensalProporcional: 6_750,
      salarioMinimoMensal: 1_621,
      aliquotaPrevidenciaria: 0.05,
      parcelaIcmsMensal: 1,
      parcelaIssMensal: 5,
    },
    vigenteDe: "2026-01-01",
    vigenteAte: "2026-12-31",
    versao: 1,
  },
  "real.federal": {
    formula: "real.federal.v1",
    parametros: {
      aliquotaIrpj: 0.15,
      adicionalIrpj: 0.1,
      limiteAdicionalIrpjMensal: 20_000,
      aliquotaCsll: 0.09,
      aliquotaPis: 0.0165,
      aliquotaCofins: 0.076,
    },
    vigenteDe: "2026-01-01",
    vigenteAte: "2026-12-31",
    versao: 1,
  },
  "reforma.ibscbs2026": {
    formula: "reforma.ibscbs2026.v1",
    parametros: { aliquotaCbsTeste: 0.009, aliquotaIbsTeste: 0.001 },
    vigenteDe: "2026-01-01",
    vigenteAte: "2026-12-31",
    versao: 1,
  },
};

const base: DadosMotor = {
  faturamento12m: 300_000,
  periodoApuracao: "2026-10",
  anexo: "I",
  atividadePermitidaSimples: true,
  semReceitasEspeciais: true,
  situacaoCadastral: "ativa",
  optanteMei: false,
};

const basePresumido: DadosMotor = {
  ...base,
  faturamentoNaoDeclarado: 0,
  atividadePermitidaLucroPresumido: true,
  atividadeUnicaPresumido: true,
  categoriaPresuncaoLucro: "comercio_industria",
  faturamentoAnoAnterior: 300_000,
  mesesAtividadeAnoAnterior: 12,
};

const baseMei: DadosMotor = {
  ...base,
  faturamento12m: 60_000,
  optanteMei: true,
  atividadePermitidaMei: true,
  categoriaAtividadeMei: "mista",
  faturamentoAnoCalendario: 60_000,
  mesesAtividadeAnoAtual: 12,
  participaOutraEmpresa: false,
  numeroEmpregadosMei: 0,
  requisitosLegaisMeiConferidos: true,
};

const baseReal: DadosMotor = {
  ...base,
  faturamentoNaoDeclarado: 0,
  basesLucroRealConferidas: true,
  baseIrpjReal12m: 300_000,
  baseCsllReal12m: 300_000,
  receitaPisCofins12m: 300_000,
  creditoPis12m: 1_000,
  creditoCofins12m: 2_000,
};

describe("motor tributário puro", () => {
  it("calcula a alíquota efetiva do Simples no Anexo I", () => {
    const resultado = calcularTributacao(base, regras);
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples).toMatchObject({
      resultado: "B",
      tributosAnuais: 15_960,
      tributosMensais: 1_330,
      aliquotaEfetiva: 5.32,
    });
    expect(simples?.faltando).toContain(
      "Comparação completa depende de regras aprovadas e dados suficientes para cada regime.",
    );
    const presumido = resultado.resultados.find((item) => item.regime === "presumido");
    expect(presumido?.resultado).toBe("B");
    expect(presumido?.tributosAnuais).toBeUndefined();
    expect(resultado.resultados.find((item) => item.regime === "real")?.resultado).toBe("B");
    expect(resultado.resultados.find((item) => item.regime === "mei")?.resultado).toBe("C");
  });

  it("calcula somente o subtotal federal do Lucro Presumido e mantém os tributos excluídos explícitos", () => {
    const resultado = calcularTributacao(basePresumido, regras);
    const presumido = resultado.resultados.find((item) => item.regime === "presumido");

    expect(presumido).toMatchObject({
      resultado: "B",
      tributosAnuais: 17_790,
      tributosMensais: 1_482.5,
      aliquotaEfetiva: 5.93,
    });
    expect(presumido?.faltando).toContain(
      "ISS/ICMS, contribuição previdenciária patronal e a transição IBS/CBS não estão incluídos no subtotal federal.",
    );
  });

  it("não calcula Lucro Presumido sem confirmação de elegibilidade e limite anterior", () => {
    const dadosSemLimite = { ...basePresumido };
    delete dadosSemLimite.faturamentoAnoAnterior;
    delete dadosSemLimite.atividadePermitidaLucroPresumido;
    const resultado = calcularTributacao(dadosSemLimite, regras);
    const presumido = resultado.resultados.find((item) => item.regime === "presumido");

    expect(presumido?.resultado).toBe("B");
    expect(presumido?.tributosAnuais).toBeUndefined();
    expect(presumido?.faltando).toContain(
      "Confirmação profissional de que a empresa pode optar pelo Lucro Presumido.",
    );
    expect(presumido?.faltando).toContain(
      "Receita bruta do ano-calendário anterior para verificar o limite do regime.",
    );
  });

  it("marca Lucro Presumido como incompatível acima do limite proporcional", () => {
    const resultado = calcularTributacao(
      { ...basePresumido, faturamentoAnoAnterior: 40_000_000, mesesAtividadeAnoAnterior: 6 },
      regras,
    );
    const presumido = resultado.resultados.find((item) => item.regime === "presumido");

    expect(presumido?.resultado).toBe("C");
    expect(presumido?.riscos).toContain(
      "Receita do ano anterior supera o limite legal do Lucro Presumido.",
    );
  });

  it("estima o DAS do MEI apenas com elegibilidade, atividade e regra vigente", () => {
    const resultado = calcularTributacao(baseMei, regras);
    const mei = resultado.resultados.find((item) => item.regime === "mei");

    expect(mei).toMatchObject({
      resultado: "B",
      tributosMensais: 87.05,
      tributosAnuais: 1_044.6,
      aliquotaEfetiva: 1.74,
    });
    expect(mei?.faltando).toContain(
      "Obrigações adicionais, empregado, retenções e receitas especiais não estão incluídos.",
    );
  });

  it("não estima o DAS do MEI sem confirmação de elegibilidade ou regra aprovada", () => {
    const regrasSemMei = { ...regras };
    delete regrasSemMei["mei.das"];
    const dadosSemAtividadeConfirmada = { ...baseMei };
    delete dadosSemAtividadeConfirmada.atividadePermitidaMei;
    const resultado = calcularTributacao(dadosSemAtividadeConfirmada, regrasSemMei);
    const mei = resultado.resultados.find((item) => item.regime === "mei");

    expect(mei?.resultado).toBe("B");
    expect(mei?.tributosAnuais).toBeUndefined();
    expect(mei?.faltando).toContain("Regra aprovada do DAS-MEI vigente.");
    expect(mei?.faltando).toContain(
      "Confirmação profissional de que todas as atividades são permitidas ao MEI.",
    );
  });

  it("marca o MEI como incompatível quando supera o limite proporcional do ano", () => {
    const resultado = calcularTributacao({ ...baseMei, faturamentoAnoCalendario: 81_001 }, regras);
    const mei = resultado.resultados.find((item) => item.regime === "mei");

    expect(mei?.resultado).toBe("C");
    expect(mei?.riscos).toContain(
      "Receita do ano-calendário supera o limite legal proporcional do MEI.",
    );
  });

  it("não presume remuneração legal quando o MEI informa um empregado", () => {
    const resultado = calcularTributacao({ ...baseMei, numeroEmpregadosMei: 1 }, regras);
    const mei = resultado.resultados.find((item) => item.regime === "mei");

    expect(mei?.tributosAnuais).toBeUndefined();
    expect(mei?.faltando).toContain("Confirmação da remuneração legal do empregado do MEI.");
  });

  it("estima subtotal federal do Lucro Real a partir de bases e créditos conferidos", () => {
    const resultado = calcularTributacao(baseReal, regras);
    const real = resultado.resultados.find((item) => item.regime === "real");

    expect(real).toMatchObject({
      resultado: "B",
      tributosAnuais: 102_750,
      tributosMensais: 8_562.5,
      aliquotaEfetiva: 34.25,
    });
    expect(real?.faltando).toContain(
      "ISS/ICMS, contribuição previdenciária patronal, IPI, retenções e a transição IBS/CBS não estão incluídos no subtotal federal.",
    );
  });

  it("não calcula Lucro Real sem créditos reconhecidos ou regra aprovada", () => {
    const regrasSemReal = { ...regras };
    delete regrasSemReal["real.federal"];
    const dadosSemCredito = { ...baseReal };
    delete dadosSemCredito.creditoPis12m;
    const resultado = calcularTributacao(dadosSemCredito, regrasSemReal);
    const real = resultado.resultados.find((item) => item.regime === "real");

    expect(real?.resultado).toBe("B");
    expect(real?.tributosAnuais).toBeUndefined();
    expect(real?.faltando).toContain("Regra aprovada do Lucro Real vigente.");
    expect(real?.faltando).toContain(
      "Créditos de PIS reconhecidos pelo contador nos últimos 12 meses.",
    );
  });

  it("exibe IBS/CBS 2026 como valor bruto informativo, separado dos regimes", () => {
    const resultado = calcularTributacao(
      {
        ...base,
        faturamentoNaoDeclarado: 0,
        baseOperacoesIbsCbsPeriodo: 100_000,
        baseOperacoesIbsCbsConferida: true,
      },
      regras,
    );

    expect(resultado.transicaoIbsCbs).toMatchObject({
      resultado: "B",
      baseTributavel: 100_000,
      cbsTeste: 900,
      ibsTeste: 100,
      totalBrutoTeste: 1_000,
    });
    expect(resultado.transicaoIbsCbs.riscos).toContain(
      "Valores brutos de teste, não representam tributo efetivamente devido em 2026 e não devem ser somados aos resultados dos regimes.",
    );
    expect(resultado.resultados).toHaveLength(4);
  });

  it("não estima o piloto IBS/CBS sem base conciliada e regra aprovada", () => {
    const regrasSemTransicao = { ...regras };
    delete regrasSemTransicao["reforma.ibscbs2026"];
    const resultado = calcularTributacao(
      {
        ...base,
        faturamentoNaoDeclarado: 0,
        baseOperacoesIbsCbsPeriodo: 100_000,
        baseOperacoesIbsCbsConferida: false,
      },
      regrasSemTransicao,
    );

    expect(resultado.transicaoIbsCbs.totalBrutoTeste).toBeUndefined();
    expect(resultado.transicaoIbsCbs.faltando).toContain(
      "Regra aprovada da transição IBS/CBS para 2026.",
    );
    expect(resultado.transicaoIbsCbs.faltando).toContain(
      "Confirmação contábil da base de operações sujeitas a IBS/CBS no período.",
    );
  });

  it("reproduz o mesmo resultado com os mesmos dados", () => {
    expect(calcularTributacao(base, regras).hash).toBe(calcularTributacao(base, regras).hash);
  });

  it("gera hash estável mesmo com outra ordem de propriedades das regras", () => {
    const regrasComAuxiliar = {
      ...regras,
      auxiliar: {
        formula: "auxiliar",
        parametros: { b: 2, a: 1 },
        vigenteDe: "2020-01-01",
        versao: 1,
      },
    };
    const regrasReordenadas = Object.fromEntries(Object.entries(regrasComAuxiliar).reverse());

    expect(calcularTributacao(base, regrasComAuxiliar).hash).toBe(
      calcularTributacao(base, regrasReordenadas).hash,
    );
  });

  it.each([
    ["I", 5.32, 15_960],
    ["II", 5.82, 17_460],
    ["III", 8.08, 24_240],
    ["IV", 6.3, 18_900],
    ["V", 16.5, 49_500],
  ] as const)("calcula a faixa do Anexo %s", (anexo, aliquota, tributos) => {
    const resultado = calcularTributacao({ ...base, anexo, fatorRAplicavel: false }, regras);
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples?.aliquotaEfetiva).toBe(aliquota);
    expect(simples?.tributosAnuais).toBe(tributos);
  });

  it("não calcula sem regra aprovada vigente", () => {
    const resultado = calcularTributacao(base, {});
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples?.resultado).toBe("B");
    expect(simples?.tributosAnuais).toBeUndefined();
    expect(simples?.faltando).toContain("Regra aprovada do Simples Nacional vigente.");
  });

  it("aplica o Fator R ao Anexo III quando a folha alcança o limite", () => {
    const resultado = calcularTributacao(
      { ...base, anexo: "V", fatorRAplicavel: true, folha12m: 84_000 },
      regras,
    );
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples?.tributosAnuais).toBe(24_240);
    expect(simples?.memoria[0]?.descricao).toContain("Anexo III");
    expect(simples?.memoria[1]?.etapa).toBe("Anexo III");
  });

  it("aplica o Fator R ao Anexo V quando a folha fica abaixo do limite", () => {
    const resultado = calcularTributacao(
      { ...base, anexo: "III", fatorRAplicavel: true, folha12m: 60_000 },
      regras,
    );
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples?.tributosAnuais).toBe(49_500);
    expect(simples?.memoria[0]?.descricao).toContain("Anexo V");
  });

  it("não estima tributos acima do sublimite conservador", () => {
    const resultado = calcularTributacao({ ...base, faturamento12m: 2_000_000 }, regras);
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples?.resultado).toBe("B");
    expect(simples?.tributosAnuais).toBeUndefined();
    expect(simples?.faltando.some((item) => item.includes("sublimite estadual"))).toBe(true);
  });

  it("marca como incompatível a receita acima do limite anual", () => {
    const resultado = calcularTributacao({ ...base, faturamento12m: 4_900_000 }, regras);

    expect(resultado.resultados.find((item) => item.regime === "simples")).toMatchObject({
      resultado: "C",
      riscos: ["Receita bruta supera o limite anual de opção pelo Simples Nacional."],
    });
  });

  it("não estima tributos quando há faturamento não declarado sem conciliação", () => {
    const resultado = calcularTributacao({ ...base, faturamentoNaoDeclarado: 10_000 }, regras);
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples?.tributosAnuais).toBeUndefined();
    expect(simples?.faltando).toContain(
      "Há faturamento não declarado; reconcilie e informe o RBT12 correto antes de estimar tributos.",
    );
  });

  it("mantém MEI inconclusivo até a etapa própria, sem aplicar tabelas do Simples", () => {
    const resultado = calcularTributacao({ ...base, optanteMei: true }, regras);
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples?.resultado).toBe("B");
    expect(simples?.tributosAnuais).toBeUndefined();
    expect(simples?.riscos).toContain(
      "O modelo padrão do Simples não deve ser usado para estimar a tributação do MEI.",
    );
  });

  it("não presume que a empresa não seja MEI quando essa situação está ausente", () => {
    const dadosSemConfirmacao = { ...base };
    delete dadosSemConfirmacao.optanteMei;
    const resultado = calcularTributacao(dadosSemConfirmacao, regras);
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples?.tributosAnuais).toBeUndefined();
    expect(simples?.faltando).toContain("Confirmação se a empresa é optante pelo MEI.");
  });

  it("não trata entradas cadastrais ou de atividade ausentes como valores seguros", () => {
    const resultado = calcularTributacao(
      { faturamento12m: base.faturamento12m, periodoApuracao: base.periodoApuracao },
      regras,
    );
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(simples?.resultado).toBe("B");
    expect(simples?.tributosAnuais).toBeUndefined();
    expect(simples?.faltando).toContain("Confirmação da situação cadastral da empresa.");
    expect(simples?.faltando).toContain(
      "Confirmação profissional de que a atividade pode optar pelo Simples.",
    );
  });

  it("bloqueia conclusão quando a situação cadastral é incompatível", () => {
    const resultado = calcularTributacao({ ...base, situacaoCadastral: "baixada" }, regras);

    const simples = resultado.resultados.find((item) => item.regime === "simples");
    expect(simples?.resultado).toBe("C");
    expect(simples).not.toHaveProperty("tributosAnuais");
  });

  it("recalcula a sensibilidade considerando as faixas progressivas", () => {
    const resultado = calcularTributacao({ ...base, faturamento12m: 170_000 }, regras);
    const cenarioMaisDez = resultado.sensibilidade.find((item) => item.cenario === "+10%");

    expect(resultado.sensibilidade[0]?.simples).toBe(6_800);
    expect(cenarioMaisDez?.simples).toBe(7_711);
  });

  it("rejeita faturamento ou período inválido", () => {
    expect(() => calcularTributacao({ ...base, faturamento12m: Number.NaN }, regras)).toThrow();
    expect(() => calcularTributacao({ ...base, periodoApuracao: "2026-13" }, regras)).toThrow();
  });
});
