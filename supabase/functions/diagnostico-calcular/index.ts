import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";
import {
  gerarResultadosPreliminares,
  type RegraPreliminar,
} from "../_shared/diagnostico-preliminar.ts";

const motorVersao = "1.4.0";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (req.method !== "POST") throw new Error("Método não permitido.");
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("Não autenticado.");
    const corpo: unknown = await req.json();
    if (typeof corpo !== "object" || corpo === null || Array.isArray(corpo))
      throw new Error("Corpo da requisição inválido.");
    const { escritorio_id, diagnostico_id } = corpo as Record<string, unknown>;
    if (typeof escritorio_id !== "string" || typeof diagnostico_id !== "string")
      throw new Error("Identificadores obrigatórios.");

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey)
      throw new Error("Configuração do banco incompleta para executar o cálculo.");
    const isServiceRequest = auth === `Bearer ${serviceKey}`;
    const supabase = createClient(
      url,
      isServiceRequest ? serviceKey : anonKey,
      isServiceRequest ? {} : { global: { headers: { Authorization: auth } } },
    );

    let userId: string | null = null;
    if (!isServiceRequest) {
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

    const { data: diagnostico, error: diagnosticoSelectError } = await supabase
      .from("diagnosticos")
      .select("empresa_id,responsavel_id,versao_atual,status,atualizado_em")
      .eq("escritorio_id", escritorio_id)
      .eq("id", diagnostico_id)
      .single();
    if (diagnosticoSelectError) throw diagnosticoSelectError;
    if (["aprovado", "rejeitado", "arquivado"].includes(diagnostico.status))
      throw new Error("Diagnósticos encerrados não podem ser recalculados.");
    if (isServiceRequest) userId = diagnostico.responsavel_id;
    if (!userId) throw new Error("Diagnóstico sem responsável cadastrado.");

    const [
      { data: empresa, error: empresaError },
      { data: dados, error: dadosError },
      { data: regrasAprovadas, error: regrasError },
    ] = await Promise.all([
      supabase
        .from("empresas")
        .select("situacao,optante_simples,optante_mei,cnae_principal,uf")
        .eq("escritorio_id", escritorio_id)
        .eq("id", diagnostico.empresa_id)
        .single(),
      supabase
        .from("dados_informados")
        .select("campo,valor")
        .eq("escritorio_id", escritorio_id)
        .eq("diagnostico_id", diagnostico_id)
        .eq("versao", diagnostico.versao_atual)
        .order("criado_em"),
      supabase
        .from("regras")
        .select("id,nome,formula,vigente_de,vigente_ate")
        .eq("status", "aprovada"),
    ]);
    if (empresaError) throw empresaError;
    if (dadosError) throw dadosError;
    if (regrasError) throw regrasError;

    let regras: RegraPreliminar[] = [];
    if (regrasAprovadas?.length) {
      const { data: versoes, error: versoesError } = await supabase
        .from("regra_versoes")
        .select("regra_id,versao,parametros,valido")
        .in(
          "regra_id",
          regrasAprovadas.map((regra) => regra.id),
        )
        .eq("valido", true)
        .order("versao", { ascending: false });
      if (versoesError) throw versoesError;
      const versaoMaisRecente = new Map<string, number>();
      for (const versao of versoes ?? []) {
        if (!versaoMaisRecente.has(versao.regra_id))
          versaoMaisRecente.set(versao.regra_id, versao.versao);
      }
      regras = regrasAprovadas.flatMap((regra) => {
        const versao = (versoes ?? []).find(
          (item) => item.regra_id === regra.id && item.versao === versaoMaisRecente.get(regra.id),
        );
        if (!versao) return [];
        return [
          {
            nome: regra.nome,
            formula: regra.formula,
            parametros: versao.parametros,
            vigente_de: regra.vigente_de,
            vigente_ate: regra.vigente_ate,
            versao: versao.versao,
          },
        ];
      });
    }

    const entrada = Object.fromEntries((dados ?? []).map((dado) => [dado.campo, dado.valor]));
    if (entrada["situacaoCadastral"] == null && empresa.situacao)
      entrada["situacaoCadastral"] = empresa.situacao;
    if (entrada["optanteSimples"] == null && empresa.optante_simples !== null)
      entrada["optanteSimples"] = empresa.optante_simples;
    if (entrada["optanteMei"] == null && empresa.optante_mei !== null)
      entrada["optanteMei"] = empresa.optante_mei;
    if (entrada["cnaePrincipal"] == null && empresa.cnae_principal)
      entrada["cnaePrincipal"] = empresa.cnae_principal;
    if (entrada["municipioUF"] == null && empresa.uf) entrada["municipioUF"] = empresa.uf;
    const resultado = gerarResultadosPreliminares(entrada, regras);
    const { data: calculo, error: insertError } = await supabase
      .from("calculos")
      .insert({
        escritorio_id,
        diagnostico_id,
        versao: diagnostico.versao_atual,
        motor_versao: motorVersao,
        entradas: entrada,
        intermediarios: {},
        memoria: resultado.resultados.flatMap((item) => item.memoria),
        resultado,
        regras_versoes: regras.map((regra) => ({
          nome: regra.nome,
          versao: regra.versao,
        })),
        hash: resultado.hash,
        criado_por: userId,
      })
      .select("id")
      .single();
    if (insertError) throw insertError;

    const { error: comparacoesError } = await supabase.from("comparacoes").insert(
      resultado.resultados.map((item) => ({
        escritorio_id,
        calculo_id: calculo.id,
        regime: item.regime,
        resultado: item.resultado,
        tributos_mensais: item.tributosMensais ?? null,
        tributos_anuais: item.tributosAnuais ?? null,
        aliquota_efetiva: item.aliquotaEfetiva ?? null,
        faltando: item.faltando,
        riscos: item.riscos,
        sensibilidade: resultado.sensibilidade,
      })),
    );
    if (comparacoesError) throw comparacoesError;

    const { data: diagnosticoAtualizado, error: diagnosticoError } = await supabase
      .from("diagnosticos")
      .update({ status: "calculado", versao_motor: motorVersao })
      .eq("escritorio_id", escritorio_id)
      .eq("id", diagnostico_id)
      .eq("versao_atual", diagnostico.versao_atual)
      .eq("atualizado_em", diagnostico.atualizado_em)
      .select("id")
      .maybeSingle();
    if (diagnosticoError) throw diagnosticoError;
    if (!diagnosticoAtualizado)
      throw new Error("Os dados mudaram durante o cálculo. Execute novamente.");

    if (isServiceRequest) {
      const { error: auditoriaError } = await supabase.from("auditoria").insert({
        escritorio_id,
        usuario_id: userId,
        tipo: "calculo",
        evento: "diagnostico.calculado",
        alvo: diagnostico_id,
        empresa_id: diagnostico.empresa_id,
      });
      if (auditoriaError) throw auditoriaError;
    } else {
      const { error: auditoriaError } = await supabase.rpc("registrar_evento", {
        p_escritorio: escritorio_id,
        p_tipo: "calculo",
        p_evento: "diagnostico.calculado",
        p_alvo: diagnostico_id,
        p_empresa: diagnostico.empresa_id,
      });
      if (auditoriaError) throw auditoriaError;
    }

    return new Response(JSON.stringify({ calculo_id: calculo.id, ...resultado }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
