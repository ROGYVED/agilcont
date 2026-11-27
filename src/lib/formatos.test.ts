import { describe, expect, it } from "vitest";
import {
  formatarMoeda,
  formatarPercentual,
  formatarData,
  mascararCNPJ,
  validarCNPJ,
} from "./formatos";

describe("formatos pt-BR", () => {
  it("moeda", () => expect(formatarMoeda(1234567.89).replace(/\s/g, " ")).toBe("R$ 1.234.567,89"));
  it("percentual", () => expect(formatarPercentual(12.34)).toBe("12,34%"));
  it("data", () => expect(formatarData("2026-11-20")).toBe("20/11/2026"));
  it("máscara CNPJ", () => expect(mascararCNPJ("00123456000100")).toBe("00.123.456/0001-00"));
  it("CNPJ válido conhecido", () => expect(validarCNPJ("11.222.333/0001-81")).toBe(true));
  it("CNPJ com dígito errado", () => expect(validarCNPJ("11.222.333/0001-82")).toBe(false));
});
