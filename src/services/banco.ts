/**
 * Acesso ao banco (Lovable Cloud). Usa só o cliente público; toda escrita passa pelo RLS.
 */
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Empresa, Papel, Regime, SituacaoCadastral } from "@/mocks/tipos";
import { apenasDigitos, mascararCNPJ } from "@/lib/formatos";
import { destinoAcesso } from "@/lib/acesso";

type Tabela<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
/** Resultado obrigatório: lança o erro do banco ou devolve os dados (nunca nulos sem erro). */
const ok = <R extends { data: unknown; error: unknown }>(r: R): NonNullable<R["data"]> => {
  if (r.error) throw r.error;
  if (r.data === null || r.data === undefined) throw new Error("Resposta vazia do banco.");
  return r.data as NonNullable<R["data"]>;
};
/** Escrita sem retorno (update/delete sem select): só lança o erro, se houver. */
const semErro = (r: { error: unknown }) => {
  if (r.error) throw r.error;
};
/** Resultado opcional (maybeSingle): devolve null quando não há linha. */
const talvez = <R extends { data: unknown; error: unknown }>(r: R): R["data"] => {
  if (r.error) throw r.error;
  return r.data;
};

/* ---------------- Sessão ---------------- */

export interface EscritorioSessao {
  id: string;
  nome: string;
  cnpj: string;
  cidade: string | null;
  uf: string | null;
  slug_publico: string;
}
export interface MembroSessao {
  escritorioId: string;
  papel: Papel;
  escritorio: EscritorioSessao;
}
export interface Sessao {
  userId: string;
  email: string;
  emailConfirmado: boolean;
  nome: string;
  crc: string | null;
  aal: "aal1" | "aal2";
  temFator: boolean;
  administradorSistema: boolean;
  exigeTrocaSenha: boolean;
  vinculos: MembroSessao[];
  atual: MembroSessao | null;
}

export async function carregarSessao(): Promise<Sessao | null> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!user) return null;
  const [aal, fatores, perfil, adminGlobal, trocaSenha] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
    supabase.from("perfis").select("nome, crc").eq("user_id", user.id).maybeSingle(),
    supabase.rpc("eh_admin_sistema"),
    supabase.rpc("precisa_trocar_senha"),
  ]);
  if (aal.error) throw aal.error;
  if (fatores.error) throw fatores.error;
  if (perfil.error) throw perfil.error;
  const administradorSistema = ok(adminGlobal);
  const exigeTrocaSenha = ok(trocaSenha);
  let vinculos: MembroSessao[];
  if (administradorSistema) {
    const escritorios = ok(
      await supabase
        .from("escritorios")
        .select("id, nome, cnpj, cidade, uf, slug_publico")
        .order("nome"),
    );
    vinculos = escritorios.map((escritorio) => ({
      escritorioId: escritorio.id,
      papel: "administrador",
      escritorio,
    }));
  } else {
    const membros = await supabase
      .from("membros")
      .select(
        "escritorio_id, papel, criado_em, escritorios(id, nome, cnpj, cidade, uf, slug_publico)",
      )
      .eq("user_id", user.id)
      .eq("ativo", true)
      .order("criado_em");
    if (membros.error) throw membros.error;
    vinculos = membros.data
      .filter((m) => m.escritorios)
      .map((m) => ({
        escritorioId: m.escritorio_id,
        papel: m.papel,
        escritorio: m.escritorios as EscritorioSessao,
      }));
  }
  const escritorioSalvo =
    administradorSistema && typeof window !== "undefined"
      ? window.localStorage.getItem("agilcont.masterEscritorio")
      : null;
  const atual = administradorSistema
    ? (vinculos.find((v) => v.escritorioId === escritorioSalvo) ?? null)
    : (vinculos[0] ?? null);
  return {
    userId: user.id,
    email: user.email ?? "",
    emailConfirmado: !!user.email_confirmed_at,
    nome: perfil.data?.nome || (user.user_metadata?.["nome"] as string | undefined) || "",
    crc: perfil.data?.crc ?? null,
    aal: aal.data?.currentLevel === "aal2" ? "aal2" : "aal1",
    temFator: (fatores.data?.totp ?? []).some((f) => f.status === "verified"),
    administradorSistema,
    exigeTrocaSenha,
    vinculos,
    atual,
  };
}

export const destinoDaSessao = (s: Sessao | null) =>
  destinoAcesso({
    logado: !!s,
    aal: s?.aal ?? "aal1",
    temFator: s?.temFator ?? false,
    papel: s?.atual?.papel ?? null,
    administradorSistema: s?.administradorSistema ?? false,
    exigeTrocaSenha: s?.exigeTrocaSenha ?? false,
  });

export function selecionarEscritorioSessao(escritorioId: string) {
  if (typeof window === "undefined") throw new Error("A seleção de escritório exige um navegador.");
  window.localStorage.setItem("agilcont.masterEscritorio", escritorioId);
}

export function limparEscritorioSessao() {
  if (typeof window === "undefined") throw new Error("A seleção de escritório exige um navegador.");
  window.localStorage.removeItem("agilcont.masterEscritorio");
}

export async function entrar(email: string, senha: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password: senha,
  });
  if (error) throw error;
}
export async function sair() {
  await supabase.auth.signOut();
}

export async function cadastrar(nome: string, email: string, senha: string, voltarPara?: string) {
  const { error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password: senha,
    options: { data: { nome }, emailRedirectTo: window.location.origin + (voltarPara ?? "/login") },
  });
  if (error) throw error;
}
export async function pedirRedefinicao(email: string) {
  await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}/redefinir-senha`,
  });
}
export async function redefinirSenha(senha: string) {
  const { data: exigeTroca, error: erroEstado } = await supabase.rpc("precisa_trocar_senha");
  if (erroEstado) throw erroEstado;
  if (exigeTroca) {
    const { error } = await supabase.functions.invoke("master-trocar-senha", {
      body: { senha },
    });
    if (error) await lancarErroDaFuncao(error);
    return;
  }
  const { error } = await supabase.auth.updateUser({ password: senha });
  if (error) throw error;
}

export async function registrarEvento(
  escritorioId: string,
  tipo: "login" | "assistente" | "consulta_cnpj",
  evento: string,
  alvo?: string,
  empresaId?: string,
) {
  await supabase.rpc("registrar_evento", {
    p_escritorio: escritorioId,
    p_tipo: tipo,
    p_evento: evento,
    ...(alvo ? { p_alvo: alvo } : {}),
    ...(empresaId ? { p_empresa: empresaId } : {}),
  });
}

/* ---------------- 2FA (TOTP) ---------------- */

export async function listarFatores() {
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) throw error;
  return data.all.filter((f) => f.factor_type === "totp");
}
/** Remove cadastros não concluídos e inicia um novo. */
export async function iniciarCadastroFator(nome: string) {
  const fatores = await listarFatores();
  for (const f of fatores)
    if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `${nome} ${Date.now().toString(36)}`,
  });
  if (error) throw error;
  return { factorId: data.id, qr: data.totp.qr_code, segredo: data.totp.secret };
}
export async function verificarFator(factorId: string, codigo: string) {
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: codigo });
  if (error) throw error;
}
export async function verificarDesafio(codigo: string) {
  const fatores = (await listarFatores()).filter((f) => f.status === "verified");
  if (!fatores.length) throw new Error("Nenhum autenticador cadastrado.");
  let ultimo: unknown;
  for (const f of fatores) {
    try {
      await verificarFator(f.id, codigo);
      return;
    } catch (e) {
      ultimo = e;
    }
  }
  throw ultimo;
}
export async function removerFator(factorId: string) {
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) throw error;
}

/* ---------------- Escritório, perfil, membros, convites ---------------- */

export type EscritorioBanco = Tabela<"escritorios">;
export async function completarCadastroEscritorio(dados: {
  nome: string;
  cnpj: string;
  cidade: string;
  uf: string;
  email: string;
  telefone: string;
  nomeUsuario: string;
  crc: string;
}) {
  return ok(
    await supabase.rpc("completar_cadastro_escritorio", {
      p_nome: dados.nome,
      p_cnpj: apenasDigitos(dados.cnpj),
      p_cidade: dados.cidade,
      p_uf: dados.uf,
      p_email: dados.email.trim().toLowerCase(),
      p_telefone: apenasDigitos(dados.telefone),
      p_nome_usuario: dados.nomeUsuario,
      p_crc: dados.crc || null,
    }),
  );
}

export async function criarAcessoEscritorioMaster(email: string, senha: string) {
  const { error } = await supabase.functions.invoke("master-criar-escritorio", {
    body: { email: email.trim().toLowerCase(), senha },
  });
  if (error) await lancarErroDaFuncao(error);
}
export async function obterEscritorioBanco(id: string) {
  return ok(await supabase.from("escritorios").select("*").eq("id", id).single());
}
export async function salvarEscritorio(
  id: string,
  v: Pick<EscritorioBanco, "nome" | "cidade" | "uf" | "email" | "telefone" | "cor_relatorio">,
) {
  semErro(
    await supabase
      .from("escritorios")
      .update({
        ...v,
        email: v.email?.trim().toLowerCase() || null,
        telefone: v.telefone ? apenasDigitos(v.telefone) || null : null,
      })
      .eq("id", id),
  );
}
export async function salvarPerfil(userId: string, nome: string, crc: string | null) {
  semErro(await supabase.from("perfis").update({ nome, crc }).eq("user_id", userId));
}

export interface Membro {
  userId: string;
  nome: string;
  email: string;
  papel: Papel;
  ativo: boolean;
  iniciais: string;
}
const iniciais = (n: string) =>
  n
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("") || "?";
export async function listarMembros(escritorioId: string): Promise<Membro[]> {
  const ms = ok(
    await supabase
      .from("membros")
      .select("user_id, papel, ativo, criado_em")
      .eq("escritorio_id", escritorioId)
      .order("criado_em"),
  );
  const ids = ms.map((m) => m.user_id);
  const ps = ids.length
    ? ok(await supabase.from("perfis").select("user_id, nome, email").in("user_id", ids))
    : [];
  return ms.map((m) => {
    const p = ps.find((x) => x.user_id === m.user_id);
    const nome = p?.nome || p?.email || "Membro";
    return {
      userId: m.user_id,
      nome,
      email: p?.email ?? "",
      papel: m.papel,
      ativo: m.ativo,
      iniciais: iniciais(nome),
    };
  });
}
export async function alterarMembro(
  escritorioId: string,
  userId: string,
  v: { papel?: Papel; ativo?: boolean },
) {
  const r = ok(
    await supabase
      .from("membros")
      .update(v)
      .eq("escritorio_id", escritorioId)
      .eq("user_id", userId)
      .select("user_id"),
  );
  if (!r.length) throw new Error("Você não tem permissão para esta ação.");
}

export async function criarConvite(escritorioId: string, email: string, papel: Papel) {
  return ok(
    await supabase.rpc("criar_convite", {
      p_escritorio: escritorioId,
      p_email: email.trim().toLowerCase(),
      p_papel: papel,
    }),
  );
}
export async function listarConvitesPendentes(escritorioId: string) {
  return ok(
    await supabase
      .from("convites")
      .select("id, email, papel, expira_em, criado_em")
      .eq("escritorio_id", escritorioId)
      .is("aceito_em", null)
      .order("criado_em", { ascending: false }),
  );
}
export async function cancelarConvite(id: string) {
  semErro(await supabase.from("convites").delete().eq("id", id));
}
export async function obterConviteBanco(token: string) {
  const r = ok(await supabase.rpc("obter_convite", { p_token: token }));
  return r[0] ?? null;
}
export async function aceitarConvite(token: string) {
  return ok(await supabase.rpc("aceitar_convite", { p_token: token }));
}

/* ---------------- Empresas ---------------- */

type LinhaEmpresa = Tabela<"empresas"> & { estabelecimentos?: Tabela<"estabelecimentos">[] };
export type EmpresaBanco = Empresa & {
  origemCampos: Record<string, string>;
  criadoEm: string;
  atualizadoEm: string;
};
const deEmpresa = (e: LinhaEmpresa): EmpresaBanco => ({
  id: e.id,
  razaoSocial: e.razao_social,
  nomeFantasia: e.nome_fantasia ?? "",
  cnpj: mascararCNPJ(e.cnpj),
  regimeAtual: e.regime_atual as Regime,
  situacao: (e.situacao ?? "ativa") as SituacaoCadastral,
  responsavelId: e.responsavel_id ?? "",
  cnaePrincipal: e.cnae_principal ?? "",
  cnaesSecundarios: e.cnaes_secundarios,
  naturezaJuridica: e.natureza_juridica ?? "",
  municipio: e.municipio ?? "",
  uf: e.uf ?? "",
  optanteSimples: !!e.optante_simples,
  optanteMei: !!e.optante_mei,
  abertura: e.abertura ?? "",
  referenciaBase: e.referencia_base ?? "",
  criadoEm: e.criado_em,
  atualizadoEm: e.atualizado_em,
  origemCampos: (e.origem_campos ?? {}) as Record<string, string>,
  estabelecimentos: (e.estabelecimentos ?? []).map((s) => ({
    cnpj: mascararCNPJ(s.cnpj),
    tipo: s.tipo === "matriz" ? "Matriz" : "Filial",
    municipio: s.municipio ?? "",
    uf: s.uf ?? "",
    situacao: (s.situacao ?? "ativa") as SituacaoCadastral,
  })),
});
export const situacaoInformada = (e: EmpresaBanco) => e.origemCampos["situacao"] !== undefined;

export async function listarEmpresasBanco(escritorioId: string) {
  const r = ok(
    await supabase
      .from("empresas")
      .select("*")
      .eq("escritorio_id", escritorioId)
      .order("razao_social"),
  );
  return r.map((e) => deEmpresa(e));
}
export async function obterEmpresaBanco(id: string) {
  const r = talvez(
    await supabase.from("empresas").select("*, estabelecimentos(*)").eq("id", id).maybeSingle(),
  );
  return r ? deEmpresa(r as LinhaEmpresa) : null;
}
export async function excluirEmpresaBanco(escritorioId: string, id: string) {
  const empresa = talvez(
    await supabase
      .from("empresas")
      .delete()
      .eq("id", id)
      .eq("escritorio_id", escritorioId)
      .select("id")
      .maybeSingle(),
  );
  if (!empresa) throw new Error("Empresa não encontrada ou sem permissão para excluí-la.");
}
export interface NovaEmpresa {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  regimeAtual: Regime;
  situacao: SituacaoCadastral | "";
  responsavelId: string;
  cnaePrincipal: string;
  cnaesSecundarios: string[];
  naturezaJuridica: string;
  municipio: string;
  uf: string;
  abertura: string;
  optanteSimples: boolean;
  optanteMei: boolean;
}
export async function criarEmpresa(escritorioId: string, userId: string, v: NovaEmpresa) {
  const campos = {
    razao_social: v.razaoSocial.trim(),
    nome_fantasia: v.nomeFantasia.trim() || null,
    regime_atual: v.regimeAtual,
    situacao: v.situacao || null,
    cnae_principal: v.cnaePrincipal.trim() || null,
    cnaes_secundarios: v.cnaesSecundarios,
    natureza_juridica: v.naturezaJuridica.trim() || null,
    municipio: v.municipio.trim() || null,
    uf: v.uf.trim().toUpperCase() || null,
    abertura: v.abertura || null,
    optante_simples: v.optanteSimples,
    optante_mei: v.optanteMei,
  };
  const origem = Object.fromEntries(
    Object.entries(campos)
      .filter(([, x]) => x !== null)
      .map(([k]) => [k, "usuario"]),
  );
  const r = ok(
    await supabase
      .from("empresas")
      .insert({
        ...campos,
        escritorio_id: escritorioId,
        cnpj: apenasDigitos(v.cnpj),
        responsavel_id: v.responsavelId || null,
        criado_por: userId,
        origem_campos: { cnpj: "usuario", ...origem },
      })
      .select("id")
      .single(),
  );
  return r.id;
}

export type EtapaLead = "novo" | "contato" | "analise" | "convertido" | "perdido";
const etapasLead: EtapaLead[] = ["novo", "contato", "analise", "convertido", "perdido"];

export interface LeadCaptado {
  id: string;
  escritorioId: string | null;
  responsavelId: string | null;
  nomeContato: string;
  email: string;
  telefone: string;
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  situacao: SituacaoCadastral | null;
  cnaePrincipal: string | null;
  municipio: string | null;
  uf: string | null;
  faturamentoDeclarado: number;
  periodoInicio: string;
  periodoFim: string;
  regimeAtual: Regime;
  etapa: EtapaLead;
  empresaId: string | null;
  diagnosticoId: string | null;
  consentimentoEm: string;
  consentimentoVersao: string;
  criadoEm: string;
  atualizadoEm: string;
  expiraEm: string | null;
  mensagemEnviada: boolean;
}

export interface EscritorioResumoMaster {
  id: string;
  nome: string;
  cidade: string | null;
  uf: string | null;
  empresas: number;
  diagnosticos: number;
  leads: number;
}

export interface ResumoMaster {
  totais: {
    escritorios: number;
    empresas: number;
    diagnosticos: number;
    leads: number;
    leadsSemAtribuicao: number;
    leadsPorEtapa: Record<string, number>;
  };
  escritorios: EscritorioResumoMaster[];
}

export interface PaginaLeads {
  leads: LeadCaptado[];
  total: number;
}

const TAMANHO_PAGINA_LEADS = 50;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

async function lancarErroDaFuncao(error: { context?: unknown }): Promise<never> {
  if (error.context instanceof Response) {
    const body: unknown = await error.context
      .clone()
      .json()
      .catch(() => null);
    if (isRecord(body) && typeof body["error"] === "string") {
      throw new Error(body["error"]);
    }
  }
  throw error;
}

function numeroDoResumo(value: unknown, campo: string) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    throw new Error(`O resumo global retornou um valor inválido em ${campo}.`);
  return value;
}

function deLead(lead: Tabela<"leads">): LeadCaptado {
  if (!etapasLead.includes(lead.etapa as EtapaLead))
    throw new Error(`Etapa de lead inválida no banco: ${lead.etapa}`);
  return {
    id: lead.id,
    escritorioId: lead.escritorio_id,
    responsavelId: lead.responsavel_id,
    nomeContato: lead.nome_contato,
    email: lead.email,
    telefone: lead.telefone,
    cnpj: mascararCNPJ(lead.cnpj),
    razaoSocial: lead.razao_social,
    nomeFantasia: lead.nome_fantasia,
    situacao: lead.situacao,
    cnaePrincipal: lead.cnae_principal,
    municipio: lead.municipio,
    uf: lead.uf,
    faturamentoDeclarado: lead.faturamento_declarado,
    periodoInicio: lead.periodo_inicio,
    periodoFim: lead.periodo_fim,
    regimeAtual: lead.regime_atual,
    etapa: lead.etapa as EtapaLead,
    empresaId: lead.empresa_id,
    diagnosticoId: lead.diagnostico_id,
    consentimentoEm: lead.consentimento_em,
    consentimentoVersao: lead.consentimento_versao,
    criadoEm: lead.criado_em,
    atualizadoEm: lead.atualizado_em,
    expiraEm: lead.expira_em,
    mensagemEnviada: false,
  };
}

export async function listarLeadsBanco(escritorioId: string) {
  const leads = ok(
    await supabase
      .from("leads")
      .select("*")
      .eq("escritorio_id", escritorioId)
      .order("criado_em", { ascending: false }),
  );
  if (leads.length === 0) return [];
  const eventos = ok(
    await supabase
      .from("leads_eventos")
      .select("lead_id")
      .in(
        "lead_id",
        leads.map((lead) => lead.id),
      )
      .eq("tipo", "mensagem_enviada"),
  );
  const enviados = new Set(eventos.map((evento) => evento.lead_id));
  return leads.map((lead) => ({ ...deLead(lead), mensagemEnviada: enviados.has(lead.id) }));
}

export async function listarLeadsGlobaisBanco(pagina = 0): Promise<PaginaLeads> {
  const { data, error, count } = await supabase
    .from("leads")
    .select("*", { count: "exact" })
    .is("escritorio_id", null)
    .order("criado_em", { ascending: false })
    .range(pagina * TAMANHO_PAGINA_LEADS, (pagina + 1) * TAMANHO_PAGINA_LEADS - 1);
  if (error) throw error;
  if (data === null) throw new Error("Resposta vazia ao carregar a fila global de leads.");
  return { leads: data.map((lead) => deLead(lead)), total: count ?? data.length };
}

export async function listarLeadsMasterBanco(pagina = 0): Promise<PaginaLeads> {
  const { data, error, count } = await supabase
    .from("leads")
    .select("*", { count: "exact" })
    .order("criado_em", { ascending: false })
    .range(pagina * TAMANHO_PAGINA_LEADS, (pagina + 1) * TAMANHO_PAGINA_LEADS - 1);
  if (error) throw error;
  if (data === null) throw new Error("Resposta vazia ao carregar os leads globais.");
  return { leads: data.map((lead) => deLead(lead)), total: count ?? data.length };
}

export async function obterResumoMasterBanco(): Promise<ResumoMaster> {
  const dados = ok(await supabase.rpc("resumo_master_global"));
  if (!isRecord(dados) || !isRecord(dados["totais"]) || !Array.isArray(dados["escritorios"]))
    throw new Error("O servidor retornou um resumo global inválido.");
  const totais = dados["totais"];
  const etapas = totais["leadsPorEtapa"];
  if (!isRecord(etapas)) throw new Error("O resumo global de etapas é inválido.");

  const leadsPorEtapa = Object.fromEntries(
    Object.entries(etapas).map(([etapa, total]) => [etapa, numeroDoResumo(total, etapa)]),
  );
  const escritorios = dados["escritorios"].map((item) => {
    if (
      !isRecord(item) ||
      typeof item["id"] !== "string" ||
      typeof item["nome"] !== "string" ||
      !(typeof item["cidade"] === "string" || item["cidade"] === null) ||
      !(typeof item["uf"] === "string" || item["uf"] === null)
    ) {
      throw new Error("O resumo global contém um escritório inválido.");
    }
    return {
      id: item["id"],
      nome: item["nome"],
      cidade: item["cidade"],
      uf: item["uf"],
      empresas: numeroDoResumo(item["empresas"], "empresas"),
      diagnosticos: numeroDoResumo(item["diagnosticos"], "diagnósticos"),
      leads: numeroDoResumo(item["leads"], "leads"),
    };
  });

  return {
    totais: {
      escritorios: numeroDoResumo(totais["escritorios"], "escritórios"),
      empresas: numeroDoResumo(totais["empresas"], "empresas"),
      diagnosticos: numeroDoResumo(totais["diagnosticos"], "diagnósticos"),
      leads: numeroDoResumo(totais["leads"], "leads"),
      leadsSemAtribuicao: numeroDoResumo(totais["leadsSemAtribuicao"], "leads sem atribuição"),
      leadsPorEtapa,
    },
    escritorios,
  };
}

export async function atribuirLeadGlobalBanco(
  leadId: string,
  escritorioId: string,
  responsavelId: string,
) {
  semErro(
    await supabase.rpc("atribuir_lead_global", {
      p_lead_id: leadId,
      p_escritorio_id: escritorioId,
      p_responsavel_id: responsavelId,
    }),
  );
}

export async function converterLeadBanco(leadId: string) {
  const resultado = ok(await supabase.rpc("converter_lead", { p_lead_id: leadId }));
  if (
    !isRecord(resultado) ||
    typeof resultado["empresaId"] !== "string" ||
    typeof resultado["diagnosticoId"] !== "string"
  ) {
    throw new Error("O servidor retornou um resultado inválido ao converter o lead.");
  }
  return { empresaId: resultado["empresaId"], diagnosticoId: resultado["diagnosticoId"] };
}

export async function atualizarEtapaLeadBanco(
  escritorioId: string,
  leadId: string,
  etapa: EtapaLead,
) {
  if (etapa === "convertido") {
    await converterLeadBanco(leadId);
    return;
  }

  const r = await supabase
    .from("leads")
    .update({ etapa, atualizado_em: new Date().toISOString() })
    .eq("escritorio_id", escritorioId)
    .eq("id", leadId)
    .select("id")
    .maybeSingle();
  if (r.error) throw r.error;
  if (!r.data) throw new Error("Lead não encontrado ou sem permissão para alterá-lo.");
}

/* ---------------- Auditoria ---------------- */

export type TipoAuditoria = Tabela<"auditoria">["tipo"];
export interface FiltroAuditoria {
  de?: string | undefined;
  ate?: string | undefined;
  usuario?: string | undefined;
  tipo?: string | undefined;
  empresa?: string | undefined;
  pagina: number;
}
export const TAMANHO_PAGINA = 50;
export async function listarAuditoria(escritorioId: string, f: FiltroAuditoria) {
  let q = supabase
    .from("auditoria")
    .select("*", { count: "exact" })
    .eq("escritorio_id", escritorioId);
  if (f.de) q = q.gte("ocorrido_em", `${f.de}T00:00:00-03:00`);
  if (f.ate) q = q.lte("ocorrido_em", `${f.ate}T23:59:59.999-03:00`);
  if (f.usuario) q = q.eq("usuario_id", f.usuario);
  if (f.tipo) q = q.eq("tipo", f.tipo);
  if (f.empresa) q = q.eq("empresa_id", f.empresa);
  const ini = f.pagina * TAMANHO_PAGINA;
  const { data, error, count } = await q
    .order("seq", { ascending: false })
    .range(ini, ini + TAMANHO_PAGINA - 1);
  if (error) throw error;
  return { linhas: data, total: count ?? 0 };
}
export async function verificarCadeia(escritorioId: string) {
  const r = ok(await supabase.rpc("verificar_cadeia_auditoria", { p_escritorio: escritorioId }));
  return r[0] ?? { integra: true, total: 0, primeira_falha: null };
}
