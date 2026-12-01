import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";
import { gerarResultadosPreliminares } from "../_shared/diagnostico-preliminar.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("Não autenticado.");
    const { escritorio_id, diagnostico_id } = await req.json();
    if (!escritorio_id || !diagnostico_id) throw new Error("Identificadores obrigatórios.");

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const isServiceRequest = !!serviceKey && auth === `Bearer ${serviceKey}`;
    const supabase = createClient(
      url!,
      isServiceRequest ? serviceKey! : Deno.env.get("SUPABASE_ANON_KEY")!,
      isServiceRequest ? {} : { global: { headers: { Authorization: auth } } },
    );
    let userId: string | null = null;
    if (isServiceRequest) {
      const { data: diagnostico, error } = await supabase
        .from("diagnosticos")
        .select("responsavel_id")
        .eq("escritorio_id", escritorio_id)
        .eq("id", diagnostico_id)
        .single();
      if (error) throw error;
      userId = diagnostico.responsavel_id;
    } else {
      const { data: usuario, error: erroUsuario } = await supabase.auth.getUser();
      if (erroUsuario) throw erroUsuario;
      if (!usuario.user) throw new Error("Não autenticado.");
      userId = usuario.user.id;
      const { data: papel, error: erroPapel } = await supabase.rpc("papel_em", {
        p_escritorio: escritorio_id,
      });
      if (erroPapel) throw erroPapel;
      if (!["administrador", "contador", "analista"].includes(papel))
        throw new Error("Sem permissão para calcular.");
    }
    if (!userId) throw new Error("Diagnóstico sem responsável cadastrado.");

    const [{ data: dados, error: dadosError }, { data: regras, error: regrasError }] =
      await Promise.all([
        supabase
          .from("dados_informados")
          .select("campo,valor")
          .eq("escritorio_id", escritorio_id)
          .eq("diagnostico_id", diagnostico_id),
        supabase
          .from("regras")
          .select("nome,parametros,vigente_de,vigente_ate")
          .eq("status", "aprovada"),
      ]);
    if (dadosError) throw dadosError;
    if (regrasError) throw regrasError;
    const entrada = Object.fromEntries((dados ?? []).map((d) => [d.campo, d.valor]));
    const faturamento = Number(entrada["faturamento12m"] ?? 0);
    if (!Number.isFinite(faturamento) || faturamento < 0) throw new Error("Faturamento inválido.");

    const resultados = gerarResultadosPreliminares(entrada, regras ?? []);
    const hash = JSON.stringify({ entrada, resultados })
      .split("")
      .reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 0)
      .toString(16);
    const { data: calculo, error: insertError } = await supabase
      .from("calculos")
      .insert({
        escritorio_id,
        diagnostico_id,
        versao: 1,
        motor_versao: "1.0.0",
        entradas: entrada,
        resultado: { resultados, hash },
        regras_versoes: (regras ?? []).map((r) => r.nome),
        hash,
        criado_por: userId,
      })
      .select("id")
      .single();
    if (insertError) throw insertError;
    const { error: comparacoesError } = await supabase.from("comparacoes").insert(
      resultados.map((r) => ({
        escritorio_id,
        calculo_id: calculo.id,
        regime: r.regime,
        resultado: r.resultado,
        tributos_mensais: null,
        tributos_anuais: r.anual,
        faltando: r.faltando,
        riscos: ["Modelo tributário incompleto; revisão profissional necessária"],
      })),
    );
    if (comparacoesError) throw comparacoesError;
    const { error: diagnosticoError } = await supabase
      .from("diagnosticos")
      .update({ status: "calculado", versao_motor: "1.0.0" })
      .eq("escritorio_id", escritorio_id)
      .eq("id", diagnostico_id);
    if (diagnosticoError) throw diagnosticoError;
    return new Response(JSON.stringify({ calculo_id: calculo.id, hash, resultados }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
