import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("Não autenticado.");
    const { cnpj } = await req.json();
    const digitos = String(cnpj ?? "").replace(/\D/g, "");
    if (!/^\d{14}$/.test(digitos)) throw new Error("CNPJ inválido.");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: auth } } },
    );
    const { data, error } = await supabase
      .from("cnpj_base")
      .select("*")
      .eq("cnpj", digitos)
      .maybeSingle();
    if (error) throw error;
    if (!data)
      return new Response(JSON.stringify({ encontrada: false, baseDesatualizada: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    return new Response(JSON.stringify({ encontrada: true, empresa: data }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
