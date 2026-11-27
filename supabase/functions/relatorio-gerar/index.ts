import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("Não autenticado.");
    const { escritorio_id, versao_id, versao, tipo } = await req.json();
    if (!escritorio_id || !versao_id || !["resumo", "tecnico"].includes(tipo))
      throw new Error("Parâmetros inválidos.");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: auth } },
      },
    );
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error("Sessão inválida.");
    const identificador = `AC-${crypto.randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase()}`;
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .insert({
        escritorio_id,
        tipo: "relatorio_pdf",
        status: "concluido",
        progresso: 100,
        entrada: { versao_id, versao, tipo },
        resultado: { identificador, formato: "print_pdf" },
        criado_por: user.user.id,
      })
      .select("id")
      .single();
    if (jobError) throw jobError;
    const { error: reportError } = await supabase.from("relatorios").insert({
      escritorio_id,
      diagnostico_id: versao_id,
      versao: Number(versao ?? 1),
      tipo,
      identificador,
      criado_por: user.user.id,
    });
    if (reportError) throw reportError;
    return new Response(JSON.stringify({ job_id: job.id, identificador }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
