import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("Não autenticado.");
    const { escritorio_id, diagnostico_id } = await req.json();
    if (!escritorio_id || !diagnostico_id) throw new Error("Identificadores obrigatórios.");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: auth } },
      },
    );
    const { data: papel } = await supabase.rpc("papel_em", { p_escritorio: escritorio_id });
    if (!["administrador", "contador", "analista"].includes(papel))
      throw new Error("Sem permissão para calcular.");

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

    const regraSimples = (regras ?? []).find((r) => r.nome === "simples.efetiva");
    const regraPresumido = (regras ?? []).find((r) => r.nome === "presumido.irpj_csll");
    const simplesFaltando = [
      entrada["anexo"] ? null : "Anexo de atividade",
      entrada["optanteSimples"] === undefined ? "Opção pelo Simples" : null,
      !regraSimples ? "Regra aprovada do Simples" : null,
    ].filter(Boolean) as string[];
    const lpFaltando = [
      entrada["atividade"] ? null : "Tipo de atividade",
      !regraPresumido ? "Regra aprovada do Presumido" : null,
    ].filter(Boolean) as string[];
    const lrFaltando = [
      entrada["despesasOperacionais"] === undefined ? "Despesas operacionais" : null,
      entrada["receitaRevendaPercentual"] === undefined ? "Composição de receitas" : null,
    ].filter(Boolean) as string[];

    const arredondar = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
    const simplesAnual = simplesFaltando.length
      ? null
      : arredondar(
          faturamento *
            Number((regraSimples?.parametros as Record<string, number>)["aliquota"] ?? 0.08),
        );
    const presuncao = regraPresumido?.parametros as Record<string, number> | undefined;
    const comercio = entrada["atividade"] === "comercio" || entrada["atividade"] === "industria";
    const lpAnual = lpFaltando.length
      ? null
      : arredondar(
          faturamento *
            (comercio
              ? Number(presuncao?.["irpj_comercio"] ?? 0.08) * 0.15 +
                Number(presuncao?.["csll_comercio"] ?? 0.12) * 0.09
              : Number(presuncao?.["irpj_servicos"] ?? 0.32) * 0.15 +
                Number(presuncao?.["csll_servicos"] ?? 0.32) * 0.09),
        );
    const lrAnual = lrFaltando.length
      ? null
      : arredondar(Math.max(0, faturamento - Number(entrada["despesasOperacionais"] ?? 0)) * 0.24);

    const resultados = [
      {
        regime: "simples",
        resultado: simplesFaltando.length ? "B" : "A",
        anual: simplesAnual,
        faltando: simplesFaltando,
      },
      {
        regime: "presumido",
        resultado: lpFaltando.length ? "B" : "A",
        anual: lpAnual,
        faltando: lpFaltando,
      },
      {
        regime: "real",
        resultado: lrFaltando.length ? "B" : "A",
        anual: lrAnual,
        faltando: lrFaltando,
      },
    ] as const;
    const hash = JSON.stringify({ entrada, resultados })
      .split("")
      .reduce((h, c) => ((h << 5) - h + c.charCodeAt(0)) | 0, 0)
      .toString(16);
    const { data: user } = await supabase.auth.getUser();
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
        criado_por: user.user?.id,
      })
      .select("id")
      .single();
    if (insertError) throw insertError;
    await supabase.from("comparacoes").insert(
      resultados.map((r) => ({
        escritorio_id,
        calculo_id: calculo.id,
        regime: r.regime,
        resultado: r.resultado,
        tributos_mensais: r.anual ? arredondar(r.anual / 12) : null,
        tributos_anuais: r.anual,
        faltando: r.faltando,
        riscos: r.faltando.length ? ["Dados essenciais pendentes"] : [],
      })),
    );
    await supabase
      .from("diagnosticos")
      .update({ status: "calculado", versao_motor: "1.0.0" })
      .eq("escritorio_id", escritorio_id)
      .eq("id", diagnostico_id);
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
