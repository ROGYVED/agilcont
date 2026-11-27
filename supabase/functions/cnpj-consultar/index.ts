import { corsHeaders } from "../_shared/cors.ts";
import { ErroConsultaCNPJ, consultarCNPJPublico } from "../_shared/cnpj.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  if (!req.headers.get("Authorization")) return json({ error: "Não autenticado." }, 401);

  let corpo: unknown;
  try {
    corpo = await req.json();
  } catch {
    return json({ error: "Informe o CNPJ para consulta." }, 400);
  }

  try {
    if (typeof corpo !== "object" || corpo === null || !("cnpj" in corpo))
      return json({ error: "Informe o CNPJ para consulta." }, 400);
    return json(await consultarCNPJPublico(String(corpo.cnpj)));
  } catch (error) {
    if (error instanceof ErroConsultaCNPJ) return json({ error: error.message }, error.status);
    console.error("Erro inesperado na consulta de CNPJ.", error);
    return json({ error: "Não foi possível consultar este CNPJ. Tente novamente." }, 500);
  }
});
