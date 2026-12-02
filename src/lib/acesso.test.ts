import { describe, expect, it } from "vitest";
import { destinoAcesso, mensagemErro } from "./acesso";

const base = { logado: true, aal: "aal1" as const, temFator: false };

describe("destino após login", () => {
  it("sem sessão vai para o login", () =>
    expect(destinoAcesso({ ...base, logado: false, papel: null })).toBe("/login"));
  it("quem tem 2FA ativo e está em aal1 faz o desafio", () =>
    expect(destinoAcesso({ ...base, temFator: true, papel: "analista" })).toBe("/login/2fa"));
  it("administrador sem fator configura o 2FA", () =>
    expect(destinoAcesso({ ...base, papel: "administrador" })).toBe("/login/configurar-2fa"));
  it("contador sem fator configura o 2FA", () =>
    expect(destinoAcesso({ ...base, papel: "contador" })).toBe("/login/configurar-2fa"));
  it("analista sem fator entra direto", () =>
    expect(destinoAcesso({ ...base, papel: "analista" })).toBeNull());
  it("leitura sem fator entra direto", () =>
    expect(destinoAcesso({ ...base, papel: "leitura" })).toBeNull());
  it("sem escritório vai para o primeiro acesso", () =>
    expect(destinoAcesso({ ...base, papel: null })).toBe("/primeiro-acesso"));
  it("contador em aal2 entra", () =>
    expect(destinoAcesso({ ...base, aal: "aal2", temFator: true, papel: "contador" })).toBeNull());
  it("master troca a senha antes de qualquer outra etapa", () =>
    expect(
      destinoAcesso({
        ...base,
        administradorSistema: true,
        exigeTrocaSenha: true,
        papel: null,
      }),
    ).toBe("/redefinir-senha"));
  it("acesso de escritório provisionado troca a senha antes do primeiro cadastro", () =>
    expect(
      destinoAcesso({
        ...base,
        exigeTrocaSenha: true,
        papel: null,
      }),
    ).toBe("/redefinir-senha"));
  it("master configura 2FA mesmo sem escritório", () =>
    expect(
      destinoAcesso({
        ...base,
        administradorSistema: true,
        exigeTrocaSenha: false,
        papel: null,
      }),
    ).toBe("/login/configurar-2fa"));
  it("master com fator precisa completar o desafio 2FA", () =>
    expect(
      destinoAcesso({
        ...base,
        administradorSistema: true,
        exigeTrocaSenha: false,
        temFator: true,
        papel: null,
      }),
    ).toBe("/login/2fa"));
  it("master pronto sem escritório entra no painel global sem criar um", () =>
    expect(
      destinoAcesso({
        ...base,
        aal: "aal2",
        temFator: true,
        administradorSistema: true,
        exigeTrocaSenha: false,
        papel: null,
      }),
    ).toBe("/master"));
});

describe("mensagens de erro", () => {
  it("login inválido não revela se o e-mail existe", () => {
    expect(mensagemErro({ message: "Invalid login credentials" })).toBe(
      "E-mail ou senha inválidos.",
    );
    expect(mensagemErro({ message: "Email not confirmed" })).toBe("E-mail ou senha inválidos.");
  });
  it("CNPJ duplicado no escritório", () =>
    expect(
      mensagemErro({
        message: 'duplicate key value violates unique constraint "empresas_escritorio_id_cnpj_key"',
      }),
    ).toBe("Esta empresa já está cadastrada."));
  it("explica rejeição por tamanho mínimo da senha", () =>
    expect(mensagemErro({ message: "Password should be at least 6 characters" })).toBe(
      "A senha não atende ao tamanho mínimo exigido pelo Supabase Auth.",
    ));
  it("explica rejeição de senha comprometida", () =>
    expect(mensagemErro({ message: "Password is known to be compromised" })).toBe(
      "Essa senha foi identificada como comprometida. Escolha outra.",
    ));
});
