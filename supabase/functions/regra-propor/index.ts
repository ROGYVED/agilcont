import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("Não autenticado.");
    const { fonte_id, nome, tributo, regime, formula, parametros, vigencia } = await req.json();
    if (!nome || !tributo || !regime || !formula) throw new Error("Dados da proposta incompletos.");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: auth } },
      },
    );
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error("Sessão inválida.");
    const { data, error } = await supabase
      .from("regras")
      .insert({
        nome,
        tributo,
        regime,
        escopo: vigencia?.escopo ?? {},
        vigente_de: vigencia?.de ?? "2026-01-01",
        vigente_ate: vigencia?.ate ?? null,
        status: "proposta",
        formula,
        parametros: parametros ?? {},
        fonte_id: fonte_id ?? null,
        proposta_por: user.user.id,
      })
      .select("id")
      .single();
    if (error) throw error;
    return new Response(JSON.stringify({ regra_id: data.id, status: "proposta" }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
