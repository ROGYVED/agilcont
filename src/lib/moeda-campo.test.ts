import { describe, expect, it } from "vitest";
import { lerMoeda, mascararMoeda } from "./moeda-campo";
describe("campo de moeda", () => {
  it("formata centavos", () => expect(mascararMoeda("238000000")).toBe("2.380.000,00"));
  it("limita ao máximo de 12 dígitos inteiros e dois decimais", () =>
    expect(mascararMoeda("9999999999999999")).toBe("999.999.999.999,99"));
  it("lê o valor", () => expect(lerMoeda("2.380.000,00")).toBe(2380000));
});
