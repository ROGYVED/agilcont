import { describe, expect, it } from "vitest";
import { calcularTributacao, type DadosMotor, type RegraAprovada } from "./motor-tributario";

const regras: Record<string, RegraAprovada> = {
  "simples.efetiva": {
    formula: "efetiva",
    parametros: { faixa: "1" },
    vigenteDe: "2026-01-01",
    versao: 1,
  },
  "presumido.irpj_csll": {
    formula: "irpj_csll",
    parametros: {
      irpj_comercio: 0.08,
      csll_comercio: 0.12,
      irpj_servicos: 0.32,
      csll_servicos: 0.32,
    },
    vigenteDe: "2026-01-01",
    versao: 1,
  },
};

const base: DadosMotor = {
  faturamento12m: 1_200_000,
  periodoApuracao: "2026-10",
  anexo: "I",
  optanteSimples: true,
  atividade: "comercio",
  situacaoCadastral: "ativa",
};

describe("motor tributário puro", () => {
  it("reproduz o mesmo resultado com os mesmos dados", () => {
    const primeiro = calcularTributacao(base, regras);
    const segundo = calcularTributacao(base, regras);
    expect(primeiro.hash).toBe(segundo.hash);
  });

  it("retorna Lucro Real como inconclusivo sem dados essenciais", () => {
    const r = calcularTributacao(base, regras);
    expect(r.resultados.find((x) => x.regime === "real")).toMatchObject({ resultado: "B" });
  });

  it("não trata faturamento não declarado como zero", () => {
    expect(() => calcularTributacao({ ...base, faturamento12m: Number.NaN }, regras)).toThrow();
  });

  it("bloqueia conclusão para situação cadastral inválida", () => {
    const r = calcularTributacao({ ...base, situacaoCadastral: "baixada" }, regras);
    expect(r.resultados.find((x) => x.regime === "simples")?.resultado).toBe("B");
  });

  it("mantém todos os regimes inconclusivos enquanto os modelos completos não existem", () => {
    const r = calcularTributacao(
      {
        ...base,
        despesasOperacionais: 200_000,
        receitaRevendaPercentual: 100,
      },
      regras,
    );
    expect(r.resultados).toHaveLength(3);
    expect(r.resultados.every((resultado) => resultado.resultado === "B")).toBe(true);
    expect(r.resultados.every((resultado) => resultado.tributosAnuais === undefined)).toBe(true);
    expect(r.premissas).toContain(
      "Os modelos completos dos regimes ainda não estão habilitados; os resultados permanecem inconclusivos.",
    );
  });
});
