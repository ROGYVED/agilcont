import { describe, expect, it } from "vitest";
import { gerarResultadosPreliminares } from "../../supabase/functions/_shared/diagnostico-preliminar";

describe("pré-diagnóstico automático", () => {
  it("deixa os regimes inconclusivos sem regras fiscais aprovadas", () => {
    const resultados = gerarResultadosPreliminares(
      { faturamento12m: 120_000, periodoApuracao: "2026-10", optanteSimples: null },
      [],
    );

    expect(resultados).toHaveLength(3);
    expect(resultados.every((resultado) => resultado.resultado === "B")).toBe(true);
    expect(resultados.every((resultado) => resultado.anual === null)).toBe(true);
    expect(resultados[0]?.faltando).toContain("Regra aprovada do Simples");
    expect(resultados[1]?.faltando).toContain("Regra aprovada do Presumido");
  });

  it("não transforma a presença de regras parciais em estimativa tributária", () => {
    const resultados = gerarResultadosPreliminares(
      {
        faturamento12m: 120_000,
        periodoApuracao: "2026-10",
        anexo: "I",
        optanteSimples: true,
        atividade: "comercio",
        despesasOperacionais: 20_000,
        receitaRevendaPercentual: 100,
      },
      [{ nome: "simples.efetiva" }, { nome: "presumido.irpj_csll" }],
    );

    expect(resultados.every((resultado) => resultado.resultado === "B")).toBe(true);
    expect(resultados.every((resultado) => resultado.anual === null)).toBe(true);
    expect(
      resultados.every((resultado) =>
        resultado.faltando.some((item) => item.includes("Modelo completo")),
      ),
    ).toBe(true);
  });
});
