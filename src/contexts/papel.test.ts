import { describe, expect, it } from "vitest";
import { permissoesDe } from "./papel";

describe("permissões por papel", () => {
  it("contador responsável aprova e vê faturamento não declarado", () => {
    expect(permissoesDe("contador").podeAprovar).toBe(true);
    expect(permissoesDe("contador").verNaoDeclarado).toBe(true);
  });
  it("administrador aprova e vê faturamento não declarado", () => {
    expect(permissoesDe("administrador").podeAprovar).toBe(true);
    expect(permissoesDe("administrador").verNaoDeclarado).toBe(true);
  });
  it("analista não aprova nem vê não declarado, mas edita", () => {
    expect(permissoesDe("analista")).toMatchObject({
      podeAprovar: false,
      verNaoDeclarado: false,
      podeEditar: true,
    });
  });
  it("somente leitura não edita", () => expect(permissoesDe("leitura").podeEditar).toBe(false));
});
