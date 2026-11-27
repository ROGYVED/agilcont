import { describe, expect, it } from "vitest";
import { lerMoeda, mascararMoeda } from "./moeda-campo";
describe("campo de moeda", () => {
  it("formata centavos", () => expect(mascararMoeda("238000000")).toBe("2.380.000,00"));
  it("lê o valor", () => expect(lerMoeda("2.380.000,00")).toBe(2380000));
});
