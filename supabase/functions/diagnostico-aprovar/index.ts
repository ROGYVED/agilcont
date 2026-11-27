import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("Não autenticado.");
    const body = await req.json();
    if (!["aprovar", "ajustes", "rejeitar"].includes(body.decisao))
      throw new Error("Decisão inválida.");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error("Sessão inválida.");
    const { data: papel } = await supabase.rpc("papel_em", {
      p_escritorio: body.escritorio_id,
    });
    if (!["administrador", "contador"].includes(papel))
      throw new Error("Somente administrador ou contador pode aprovar.");

    const { error } = await supabase.from("aprovacoes").insert({
      escritorio_id: body.escritorio_id,
      diagnostico_id: body.versao_id,
      versao: body.versao,
      decisao: body.decisao,
      comentario: body.comentario ?? null,
      aprovado_por: user.user.id,
    });
    if (error) throw error;

    const status =
      body.decisao === "aprovar"
        ? "aprovado"
        : body.decisao === "rejeitar"
          ? "rejeitado"
          : "aguardando_dados";
    const { error: updateError } = await supabase
      .from("diagnosticos")
      .update({ status })
      .eq("escritorio_id", body.escritorio_id)
      .eq("id", body.versao_id);
    if (updateError) throw updateError;

    return new Response(JSON.stringify({ aprovado: body.decisao === "aprovar", status }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
