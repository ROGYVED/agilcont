import type { Papel } from "@/mocks/tipos";

export interface EstadoAcesso {
  logado: boolean;
  aal: "aal1" | "aal2";
  temFator: boolean;
  papel: Papel | null; // papel no escritório atual; null = sem escritório
  administradorSistema?: boolean;
  exigeTrocaSenha?: boolean;
}

export type DestinoAcesso =
  | "/login"
  | "/login/2fa"
  | "/login/configurar-2fa"
  | "/primeiro-acesso"
  | "/redefinir-senha"
  | "/master"
  | null;

/** Para onde o usuário precisa ir antes de entrar no sistema (null = pode entrar). */
export function destinoAcesso(e: EstadoAcesso): DestinoAcesso {
  if (!e.logado) return "/login";
  if (e.exigeTrocaSenha) return "/redefinir-senha";
  if (e.temFator && e.aal !== "aal2") return "/login/2fa";
  if (e.administradorSistema && !e.temFator) return "/login/configurar-2fa";
  if (e.administradorSistema && !e.papel) return "/master";
  if (!e.papel) return "/primeiro-acesso";
  if ((e.papel === "administrador" || e.papel === "contador") && !e.temFator)
    return "/login/configurar-2fa";
  return null;
}

const mensagens: [RegExp, string][] = [
  [
    /pelo menos um administrador ativo/i,
    "O escritório precisa de pelo menos um administrador ativo.",
  ],
  [/próprio papel/i, "Você não pode alterar o seu próprio papel."],
  [/duplicate key.*cnpj|empresas_escritorio_id_cnpj_key/i, "Esta empresa já está cadastrada."],
  [/escritorios_cnpj_key/i, "Já existe um escritório com este CNPJ."],
  [/Invalid login credentials|Email not confirmed/i, "E-mail ou senha inválidos."],
  [/Invalid TOTP|invalid.*code/i, "Código inválido. Confira o aplicativo e tente de novo."],
  [
    /password.*(?:at least|minimum).*(?:character|length)/i,
    "A senha não atende ao tamanho mínimo exigido pelo Supabase Auth.",
  ],
  [
    /password.*(?:compromised|leaked|breached)|pwned/i,
    "Essa senha foi identificada como comprometida. Escolha outra.",
  ],
  [
    /same password|new password.*different from.*old/i,
    "Escolha uma senha diferente da senha atual.",
  ],
  [
    /session.*(?:invalid|expired)|jwt.*expired/i,
    "Sua sessão expirou. Entre novamente e tente de novo.",
  ],
  [/row-level security|permission denied/i, "Você não tem permissão para esta ação."],
];

/** Converte erros do banco/autenticação em mensagens amigáveis em português. */
export function mensagemErro(erro: unknown, padrao = "Não foi possível concluir. Tente de novo.") {
  const texto =
    erro && typeof erro === "object" && "message" in erro
      ? String((erro as { message: unknown }).message)
      : String(erro ?? "");
  for (const [re, msg] of mensagens) if (re.test(texto)) return msg;
  // Mensagens das funções do banco já vêm em português.
  if (/[áéíóúãõç]/i.test(texto) && texto.length < 160) return texto;
  return padrao;
}
