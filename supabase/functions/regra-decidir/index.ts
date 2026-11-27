import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("Não autenticado.");
    const { regra_versao_id, decisao, comentario } = await req.json();
    if (!regra_versao_id || !["aprovar", "ajustes", "rejeitar"].includes(decisao))
      throw new Error("Decisão inválida.");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: auth } },
      },
    );
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error("Sessão inválida.");
    const status =
      decisao === "aprovar" ? "aprovada" : decisao === "rejeitar" ? "rejeitada" : "em_revisao";
    const { error } = await supabase
      .from("regras")
      .update({
        status,
        aprovada_por: decisao === "aprovar" ? user.user.id : null,
        aprovada_em: decisao === "aprovar" ? new Date().toISOString() : null,
        comentario: comentario ?? null,
      })
      .eq("id", regra_versao_id);
    if (error) throw error;
    return new Response(JSON.stringify({ status }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
