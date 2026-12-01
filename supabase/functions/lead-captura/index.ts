import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";
import { consultarCNPJPublico, ErroConsultaCNPJ, validarCNPJ } from "../_shared/cnpj.ts";

const versaoConsentimento = "captacao-v2-master-whatsapp";
const regimes = ["simples", "presumido", "real", "mei", "nao_sei"] as const;
type Regime = (typeof regimes)[number];
type Corpo = Record<string, unknown>;

const json = (body: Record<string, unknown>, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, ...headers, "Content-Type": "application/json" },
  });

const texto = (corpo: Corpo, campo: string) =>
  typeof corpo[campo] === "string" ? (corpo[campo] as string).trim() : "";

const ehObjeto = (valor: unknown): valor is Corpo =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

function validarPeriodo(valor: string) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(valor);
}

function ipDeOrigem(req: Request) {
  const confiavel = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip");
  if (confiavel?.trim()) return confiavel.trim();
  return req.headers.get("x-forwarded-for")?.split(",").slice(-1)[0]?.trim() || "";
}

async function hashOrigem(ip: string, segredo: string) {
  const bytes = new TextEncoder().encode(`${segredo}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return json({ error: "Informe os dados da solicitação." }, 400);
  }
  if (!ehObjeto(corpo)) return json({ error: "Formato de solicitação inválido." }, 400);

  const acao = texto(corpo, "acao");
  const slug = texto(corpo, "slug");

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const chaveServico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !chaveServico) throw new Error("Configuração administrativa do Supabase ausente.");
    const supabase = createClient(url, chaveServico, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    if (acao === "escritorio") {
      if (!/^[0-9a-f-]{36}$/i.test(slug))
        return json({ error: "Link de diagnóstico inválido." }, 400);
      const { data: escritorio, error: erroEscritorio } = await supabase
        .from("escritorios")
        .select("id, nome, cidade, uf")
        .eq("slug_publico", slug)
        .maybeSingle();
      if (erroEscritorio) throw erroEscritorio;
      if (!escritorio) return json({ error: "Este link de diagnóstico não está disponível." }, 404);
      return json({
        nomeEscritorio: escritorio.nome,
        cidade: escritorio.cidade,
        uf: escritorio.uf,
      });
    }
    if (acao !== "capturar") return json({ error: "Ação não reconhecida." }, 400);
    if (slug && !/^[0-9a-f-]{36}$/i.test(slug))
      return json({ error: "Link de diagnóstico inválido." }, 400);

    const nomeContato = texto(corpo, "nomeContato");
    const email = texto(corpo, "email").toLowerCase();
    const telefone = texto(corpo, "telefone").replace(/\D/g, "");
    const cnpj = texto(corpo, "cnpj").replace(/\D/g, "");
    const periodoInicio = texto(corpo, "periodoInicio");
    const periodoFim = texto(corpo, "periodoFim");
    const faturamentoDeclarado = Number(corpo.faturamentoDeclarado);
    const regimeAtual = texto(corpo, "regimeAtual") as Regime;

    if (nomeContato.length < 2 || nomeContato.length > 150)
      return json({ error: "Informe seu nome completo." }, 400);
    if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return json({ error: "Informe um e-mail válido." }, 400);
    if (!/^\d{10,13}$/.test(telefone)) return json({ error: "Informe um telefone com DDD." }, 400);
    if (!validarCNPJ(cnpj)) return json({ error: "Informe um CNPJ válido." }, 400);
    if (
      !Number.isFinite(faturamentoDeclarado) ||
      faturamentoDeclarado <= 0 ||
      faturamentoDeclarado > 999_999_999_999.99
    )
      return json({ error: "Informe o faturamento aproximado dos últimos 12 meses." }, 400);
    if (!validarPeriodo(periodoInicio) || !validarPeriodo(periodoFim) || periodoFim < periodoInicio)
      return json({ error: "Informe um período de apuração válido." }, 400);
    if (!regimes.includes(regimeAtual))
      return json({ error: "Selecione o regime tributário atual." }, 400);
    if (corpo.consentiuContato !== true)
      return json(
        { error: "É necessário autorizar o uso dos dados e o contato por WhatsApp." },
        400,
      );

    const ip = ipDeOrigem(req);
    if (!ip) return json({ error: "Não foi possível validar a origem da solicitação." }, 503);
    const ipHash = await hashOrigem(ip, chaveServico);
    const { data: permitido, error: erroLimite } = await supabase.rpc(
      "permitir_tentativa_captacao",
      { p_ip_hash: ipHash },
    );
    if (erroLimite) throw erroLimite;
    if (permitido !== true)
      return json(
        { error: "Muitas solicitações deste endereço. Aguarde 15 minutos e tente novamente." },
        429,
        { "Retry-After": "900" },
      );

    const consulta = await consultarCNPJPublico(cnpj);
    if (!consulta.encontrada)
      return json(
        {
          error: "Não localizamos esse CNPJ na fonte pública. Confira o número e tente novamente.",
        },
        404,
      );

    let escritorioId: string | null = null;
    let responsavelId: string | null = null;
    if (slug) {
      const { data: escritorio, error: erroEscritorio } = await supabase
        .from("escritorios")
        .select("id")
        .eq("slug_publico", slug)
        .maybeSingle();
      if (erroEscritorio) throw erroEscritorio;
      if (!escritorio) return json({ error: "Este link de diagnóstico não está disponível." }, 404);

      const { data: membros, error: erroMembros } = await supabase
        .from("membros")
        .select("user_id")
        .eq("escritorio_id", escritorio.id)
        .eq("ativo", true)
        .in("papel", ["administrador", "contador"])
        .order("criado_em")
        .limit(1);
      if (erroMembros) throw erroMembros;
      if (!membros?.length)
        return json(
          {
            error:
              "O escritório ainda não possui um contador responsável para receber solicitações.",
          },
          503,
        );
      escritorioId = escritorio.id;
      responsavelId = membros[0]!.user_id;
    }

    const { data: lead, error: erroCadastro } = await supabase
      .from("leads")
      .insert({
        escritorio_id: escritorioId,
        responsavel_id: responsavelId,
        distribuido_em: escritorioId ? new Date().toISOString() : null,
        nome_contato: nomeContato,
        email,
        telefone,
        cnpj,
        razao_social: consulta.empresa.razaoSocial,
        nome_fantasia: consulta.empresa.nomeFantasia,
        situacao: consulta.empresa.situacao || null,
        cnae_principal: consulta.empresa.cnaePrincipal || null,
        municipio: consulta.empresa.municipio || null,
        uf: consulta.empresa.uf || null,
        optante_simples: consulta.empresa.optanteSimples,
        optante_mei: consulta.empresa.optanteMei,
        abertura: consulta.empresa.abertura || null,
        faturamento_declarado: faturamentoDeclarado,
        periodo_inicio: periodoInicio,
        periodo_fim: periodoFim,
        regime_atual: regimeAtual,
        consentimento_em: new Date().toISOString(),
        consentimento_versao: versaoConsentimento,
      })
      .select("id")
      .single();
    if (erroCadastro) throw erroCadastro;

    if (escritorioId) {
      const { data: conversao, error: erroConversao } = await supabase.rpc("converter_lead", {
        p_lead_id: lead.id,
      });
      if (erroConversao) throw erroConversao;
      if (!ehObjeto(conversao) || typeof conversao["diagnosticoId"] !== "string")
        throw new Error("A conversão do lead não retornou um diagnóstico.");

      const { error: erroCalculo } = await supabase.functions.invoke("diagnostico-calcular", {
        body: {
          escritorio_id: escritorioId,
          diagnostico_id: conversao["diagnosticoId"],
        },
      });
      if (erroCalculo) throw erroCalculo;
    }

    return json({ recebida: true, diagnosticoPronto: Boolean(escritorioId) }, 201);
  } catch (error) {
    if (error instanceof ErroConsultaCNPJ) return json({ error: error.message }, error.status);
    console.error("Falha ao carregar o link de captação ou registrar o lead.", error);
    return json({ error: "Não foi possível concluir a solicitação. Tente novamente." }, 500);
  }
});
