import { describe, expect, it } from "vitest";
import {
  formatarMoeda,
  formatarPercentual,
  formatarData,
  mascararCNPJ,
  mascararTelefone,
  validarCNPJ,
  validarTelefone,
} from "./formatos";

describe("formatos pt-BR", () => {
  it("moeda", () => expect(formatarMoeda(1234567.89).replace(/\s/g, " ")).toBe("R$ 1.234.567,89"));
  it("percentual", () => expect(formatarPercentual(12.34)).toBe("12,34%"));
  it("data", () => expect(formatarData("2026-11-20")).toBe("20/11/2026"));
  it("máscara CNPJ", () => expect(mascararCNPJ("00123456000100")).toBe("00.123.456/0001-00"));
  it("CNPJ válido conhecido", () => expect(validarCNPJ("11.222.333/0001-81")).toBe(true));
  it("CNPJ com dígito errado", () => expect(validarCNPJ("11.222.333/0001-82")).toBe(false));
  it("máscara telefone celular com DDD", () =>
    expect(mascararTelefone("11991005085")).toBe("(11) 99100-5085"));
  it("máscara telefone fixo com DDD", () =>
    expect(mascararTelefone("1132221234")).toBe("(11) 3222-1234"));
  it("máscara telefone com código do Brasil", () =>
    expect(mascararTelefone("5511991005085")).toBe("+55 (11) 99100-5085"));
  it("valida telefone pela quantidade de dígitos, não pela pontuação", () => {
    expect(validarTelefone("(11) 99100-5085")).toBe(true);
    expect(validarTelefone("(11) 1234-567")).toBe(false);
  });
});
