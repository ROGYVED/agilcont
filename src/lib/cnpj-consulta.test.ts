import { afterEach, describe, expect, it, vi } from "vitest";
import { consultarCNPJPublico } from "../../supabase/functions/_shared/cnpj";

const respostaBrasilApi = (opcaoPeloSimples: unknown, opcaoPeloMei: unknown) =>
  new Response(
    JSON.stringify({
      cnpj: "24073694002956",
      razao_social: "CIL - COMERCIO DE INFORMATICA LTDA",
      nome_fantasia: "NAGEM INFORMATICA",
      opcao_pelo_simples: opcaoPeloSimples,
      opcao_pelo_mei: opcaoPeloMei,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("consulta pública de CNPJ", () => {
  it("aceita indicadores fiscais nulos retornados pela BrasilAPI", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respostaBrasilApi(null, null)));

    const resultado = await consultarCNPJPublico("24073694002956");

    expect(resultado.encontrada).toBe(true);
    if (resultado.encontrada) {
      expect(resultado.empresa.optanteSimples).toBe(false);
      expect(resultado.empresa.optanteMei).toBe(false);
    }
  });

  it("preserva indicadores fiscais booleanos", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respostaBrasilApi(true, false)));

    const resultado = await consultarCNPJPublico("24073694002956");

    expect(resultado.encontrada).toBe(true);
    if (resultado.encontrada) {
      expect(resultado.empresa.optanteSimples).toBe(true);
      expect(resultado.empresa.optanteMei).toBe(false);
    }
  });
});
