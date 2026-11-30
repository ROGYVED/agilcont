import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

type Corpo = Record<string, unknown>;

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const ehObjeto = (valor: unknown): valor is Corpo =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

function urlEnvio(serverUrl: string) {
  const base = new URL(serverUrl);
  if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) {
    throw new Error("UAZAPI_SERVER_URL deve ser uma URL HTTPS sem credenciais ou parâmetros.");
  }
  return `${base.toString().replace(/\/+$/, "")}/send/text`;
}

function numeroInternacional(valor: string) {
  const digitos = valor.replace(/\D/g, "");
  if (/^\d{10,11}$/.test(digitos)) return `55${digitos}`;
  if (/^55\d{10,11}$/.test(digitos)) return digitos;
  throw new Error("O telefone cadastrado não pode ser enviado no formato internacional.");
}

function textoSeguro(valor: string, limite: number) {
  return Array.from(valor, (caractere) =>
    caractere.charCodeAt(0) <= 0x1f || caractere.charCodeAt(0) === 0x7f ? " " : caractere,
  )
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limite);
}

function erroDeAutorizacao(mensagem: string) {
  if (mensagem.includes("consentimento")) return mensagem;
  if (mensagem.includes("já foi enviada")) return mensagem;
  if (mensagem.includes("sem confirmação")) return mensagem;
  if (mensagem.includes("segundo fator")) return mensagem;
  if (mensagem.includes("lead precisa estar distribuído")) return mensagem;
  return "Não foi possível autorizar o contato com este lead.";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer "))
    return json({ error: "É necessário entrar no sistema para enviar mensagens." }, 401);

  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return json({ error: "Informe o lead que deve receber a mensagem." }, 400);
  }
  if (
    !ehObjeto(corpo) ||
    typeof corpo.leadId !== "string" ||
    !/^[0-9a-f-]{36}$/i.test(corpo.leadId)
  )
    return json({ error: "Identificador do lead inválido." }, 400);

  const url = Deno.env.get("SUPABASE_URL");
  const chaveAnonima = Deno.env.get("SUPABASE_ANON_KEY");
  const chaveServico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const serverUrl = Deno.env.get("UAZAPI_SERVER_URL");
  const tokenInstancia = Deno.env.get("UAZAPI_INSTANCE_TOKEN");
  if (!url || !chaveAnonima || !chaveServico || !serverUrl || !tokenInstancia)
    return json({ error: "A integração de WhatsApp não está configurada no servidor." }, 503);

  let endpoint: string;
  try {
    endpoint = urlEnvio(serverUrl);
  } catch {
    return json({ error: "A URL da integração de WhatsApp está inválida." }, 503);
  }

  const usuarioClient = createClient(url, chaveAnonima, {
    global: { headers: { Authorization: authorization } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const adminClient = createClient(url, chaveServico, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: usuario, error: erroUsuario } = await usuarioClient.auth.getUser();
  if (erroUsuario || !usuario.user)
    return json({ error: "Sua sessão expirou. Entre novamente e tente de novo." }, 401);

  const { data: reserva, error: erroReserva } = await usuarioClient.rpc(
    "preparar_envio_whatsapp_lead",
    { p_lead_id: corpo.leadId },
  );
  if (erroReserva) return json({ error: erroDeAutorizacao(erroReserva.message) }, 403);
  if (
    !ehObjeto(reserva) ||
    typeof reserva["eventoId"] !== "string" ||
    typeof reserva["telefone"] !== "string" ||
    typeof reserva["nomeContato"] !== "string" ||
    typeof reserva["razaoSocial"] !== "string" ||
    typeof reserva["nomeEscritorio"] !== "string"
  ) {
    return json({ error: "O servidor retornou dados inválidos para o envio." }, 500);
  }

  let numero: string;
  try {
    numero = numeroInternacional(reserva["telefone"]);
  } catch (erro) {
    const { error: erroRegistro } = await adminClient
      .from("leads_eventos")
      .update({
        tipo: "mensagem_falhou",
        detalhes: { canal: "whatsapp", provedor: "uazapi", falha: "telefone_invalido" },
      })
      .eq("id", reserva["eventoId"])
      .eq("tipo", "mensagem_enviando");
    if (erroRegistro)
      console.error("Não foi possível registrar telefone inválido.", erroRegistro.code);
    return json(
      { error: erro instanceof Error ? erro.message : "Telefone inválido para WhatsApp." },
      422,
    );
  }

  const nome = textoSeguro(reserva["nomeContato"], 120);
  const empresa = textoSeguro(reserva["razaoSocial"], 160);
  const escritorio = textoSeguro(reserva["nomeEscritorio"], 120);
  const mensagem =
    `Olá, ${nome}! Recebemos sua solicitação de pré-diagnóstico da empresa ${empresa}. ` +
    `A equipe do escritório ${escritorio} poderá confirmar os dados e orientar os próximos passos. ` +
    "Se preferir não receber mensagens, responda SAIR.";

  let resposta: Response;
  let corpoResposta: unknown;
  try {
    resposta = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", token: tokenInstancia },
      body: JSON.stringify({ number: numero, text: mensagem }),
      signal: AbortSignal.timeout(15_000),
    });
    const textoResposta = await resposta.text();
    if (textoResposta.length <= 65_536) {
      try {
        corpoResposta = JSON.parse(textoResposta);
      } catch {
        corpoResposta = null;
      }
    }
  } catch {
    const { error: erroRegistro } = await adminClient
      .from("leads_eventos")
      .update({
        tipo: "mensagem_falhou",
        detalhes: { canal: "whatsapp", provedor: "uazapi", falha: "sem_resposta" },
      })
      .eq("id", reserva["eventoId"])
      .eq("tipo", "mensagem_enviando");
    if (erroRegistro)
      console.error("Não foi possível registrar falha da Uazapi.", erroRegistro.code);
    return json(
      {
        error:
          "Não foi possível confirmar o envio. Verifique o histórico antes de tentar novamente.",
      },
      502,
    );
  }

  const enviada =
    resposta.ok &&
    ehObjeto(corpoResposta) &&
    ehObjeto(corpoResposta["response"]) &&
    corpoResposta["response"]["status"] === "success";
  const { data: evento, error: erroRegistro } = await adminClient
    .from("leads_eventos")
    .update({
      tipo: enviada ? "mensagem_enviada" : "mensagem_falhou",
      detalhes: {
        canal: "whatsapp",
        provedor: "uazapi",
        status_http: resposta.status,
        ...(!enviada
          ? {
              falha: resposta.ok || resposta.status >= 500 ? "resultado_ambiguo" : "recusado",
            }
          : {}),
      },
    })
    .eq("id", reserva["eventoId"])
    .eq("tipo", "mensagem_enviando")
    .select("id")
    .maybeSingle();

  if (erroRegistro || !evento) {
    console.error(
      "Não foi possível registrar o resultado da Uazapi.",
      erroRegistro?.code ?? "evento_ausente",
    );
    return json(
      {
        error: enviada
          ? "O provedor aceitou a mensagem, mas não foi possível confirmar o registro. Confira o histórico antes de repetir."
          : "Não foi possível registrar o resultado do envio. Confira o histórico antes de tentar novamente.",
      },
      503,
    );
  }

  if (!enviada)
    return json(
      {
        error:
          resposta.status === 429
            ? "A Uazapi limitou temporariamente o envio. Tente novamente mais tarde."
            : resposta.ok || resposta.status >= 500
              ? "Não foi possível confirmar o resultado do envio. Verifique a Uazapi antes de tentar novamente."
              : "A Uazapi recusou o envio. Verifique a conexão da instância e tente novamente.",
      },
      resposta.status === 429 ? 429 : 502,
    );

  return json({ sent: true });
});
