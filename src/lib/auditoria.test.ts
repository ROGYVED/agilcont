import { describe, expect, it } from "vitest";
import { descreverEvento, rotulosTipoAuditoria } from "./auditoria";

describe("descreverEvento", () => {
  it("traduz eventos conhecidos", () => {
    expect(descreverEvento("empresas.insert")).toBe("cadastrou uma empresa");
    expect(descreverEvento("login.2fa")).toBe("entrou com a verificação em duas etapas");
  });
  it("mantém eventos desconhecidos como gravados", () => {
    expect(descreverEvento("algo.novo")).toBe("algo.novo");
  });
  it("tem rótulo para todos os tipos aceitos pelo banco", () => {
    for (const t of [
      "login",
      "permissao",
      "escritorio",
      "convite",
      "empresa",
      "calculo",
      "aprovacao",
      "assistente",
      "consulta_cnpj",
      "regularizacao",
    ]) {
      expect(rotulosTipoAuditoria[t]).toBeTruthy();
    }
  });
});
