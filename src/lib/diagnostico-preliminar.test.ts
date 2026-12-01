import { describe, expect, it } from "vitest";
import { gerarResultadosPreliminares } from "../../supabase/functions/_shared/diagnostico-preliminar";

describe("cálculo do diagnóstico no servidor", () => {
  it("não calcula valores quando a regra vigente não está aprovada/disponível", () => {
    const resultado = gerarResultadosPreliminares(
      {
        faturamento12m: 120_000,
        periodoApuracao: "2026-10",
        situacaoCadastral: "ativa",
        anexo: "I",
        atividadePermitidaSimples: true,
        semReceitasEspeciais: true,
      },
      [],
    );
    const simples = resultado.resultados.find((item) => item.regime === "simples");

    expect(resultado.motorVersao).toBe("1.4.0");
    expect(resultado.resultados).toHaveLength(4);
    expect(simples?.resultado).toBe("B");
    expect(simples?.tributosAnuais).toBeUndefined();
    expect(simples?.faltando).toContain("Regra aprovada do Simples Nacional vigente.");
  });

  it("rejeita entrada incompleta em vez de tratar faturamento ausente como zero", () => {
    expect(() => gerarResultadosPreliminares({ periodoApuracao: "2026-10" }, [])).toThrow(
      "Faturamento de 12 meses e período de apuração são obrigatórios.",
    );
  });

  it("rejeita valor declarado inválido em vez de ignorá-lo", () => {
    expect(() =>
      gerarResultadosPreliminares(
        {
          faturamento12m: 120_000,
          periodoApuracao: "2026-10",
          faturamentoNaoDeclarado: "inválido",
        },
        [],
      ),
    ).toThrow("Faturamento não declarado inválido.");
  });

  it("preserva os campos de elegibilidade do Lucro Presumido ao calcular no servidor", () => {
    const resultado = gerarResultadosPreliminares(
      {
        faturamento12m: 300_000,
        periodoApuracao: "2026-10",
        faturamentoNaoDeclarado: 0,
        atividadePermitidaLucroPresumido: true,
        atividadeUnicaPresumido: true,
        categoriaPresuncaoLucro: "comercio_industria",
        faturamentoAnoAnterior: 300_000,
        mesesAtividadeAnoAnterior: 12,
        semReceitasEspeciais: true,
      },
      [
        {
          nome: "presumido.federal",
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
          vigente_de: "2014-01-01",
          vigente_ate: "2026-12-31",
          versao: 1,
        },
      ],
    );
    const presumido = resultado.resultados.find((item) => item.regime === "presumido");

    expect(presumido?.tributosAnuais).toBe(17_790);
    expect(presumido?.resultado).toBe("B");
  });

  it("converte os dados de MEI e Lucro Real antes do cálculo no servidor", () => {
    const resultado = gerarResultadosPreliminares(
      {
        faturamento12m: 60_000,
        periodoApuracao: "2026-10",
        faturamentoNaoDeclarado: 0,
        optanteMei: true,
        atividadePermitidaMei: true,
        categoriaAtividadeMei: "mista",
        faturamentoAnoCalendario: 60_000,
        mesesAtividadeAnoAtual: 12,
        participaOutraEmpresa: false,
        numeroEmpregadosMei: 0,
        requisitosLegaisMeiConferidos: true,
        basesLucroRealConferidas: true,
        baseIrpjReal12m: 300_000,
        baseCsllReal12m: 300_000,
        receitaPisCofins12m: 300_000,
        creditoPis12m: 1_000,
        creditoCofins12m: 2_000,
        baseOperacoesIbsCbsPeriodo: 100_000,
        baseOperacoesIbsCbsConferida: true,
        semReceitasEspeciais: true,
      },
      [
        {
          nome: "mei.das",
          formula: "mei.das.v1",
          parametros: {
            limiteAnual: 81_000,
            limiteMensalProporcional: 6_750,
            salarioMinimoMensal: 1_621,
            aliquotaPrevidenciaria: 0.05,
            parcelaIcmsMensal: 1,
            parcelaIssMensal: 5,
          },
          vigente_de: "2026-01-01",
          vigente_ate: "2026-12-31",
          versao: 1,
        },
        {
          nome: "real.federal",
          formula: "real.federal.v1",
          parametros: {
            aliquotaIrpj: 0.15,
            adicionalIrpj: 0.1,
            limiteAdicionalIrpjMensal: 20_000,
            aliquotaCsll: 0.09,
            aliquotaPis: 0.0165,
            aliquotaCofins: 0.076,
          },
          vigente_de: "2026-01-01",
          vigente_ate: "2026-12-31",
          versao: 1,
        },
        {
          nome: "reforma.ibscbs2026",
          formula: "reforma.ibscbs2026.v1",
          parametros: { aliquotaCbsTeste: 0.009, aliquotaIbsTeste: 0.001 },
          vigente_de: "2026-01-01",
          vigente_ate: "2026-12-31",
          versao: 1,
        },
      ],
    );

    expect(resultado.resultados.find((item) => item.regime === "mei")?.tributosAnuais).toBe(
      1_044.6,
    );
    expect(resultado.resultados.find((item) => item.regime === "real")?.tributosAnuais).toBe(
      102_750,
    );
    expect(resultado.transicaoIbsCbs.totalBrutoTeste).toBe(1_000);
  });

  it("falha explicitamente quando regras aprovadas têm vigências sobrepostas", () => {
    const regra = {
      nome: "simples.faixas",
      formula: "simples.faixas.v1",
      parametros: {},
      vigente_de: "2020-01-01",
      vigente_ate: null,
      versao: 1,
    };

    expect(() =>
      gerarResultadosPreliminares({ faturamento12m: 120_000, periodoApuracao: "2026-10" }, [
        regra,
        { ...regra, versao: 2 },
      ]),
    ).toThrow("Há regras fiscais aprovadas com vigência sobreposta: simples.faixas.");
  });
});
