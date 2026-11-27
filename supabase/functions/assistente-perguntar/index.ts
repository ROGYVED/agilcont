import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) throw new Error("Não autenticado.");
    const { escritorio_id, diagnostico_id, pergunta } = await req.json();
    if (!escritorio_id || !String(pergunta ?? "").trim()) throw new Error("Pergunta inválida.");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: auth } },
      },
    );
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error("Sessão inválida.");

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    let resposta =
      "Posso explicar os dados disponíveis, lacunas e limitações do diagnóstico. O cálculo continua exclusivo do motor tributário.";
    if (apiKey) {
      const request = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-3-5-sonnet-latest",
          max_tokens: 500,
          system:
            "Você explica resultados tributários. Nunca calcule tributos nem recomende ocultação de receita. Use apenas os dados fornecidos.",
          messages: [{ role: "user", content: String(pergunta).slice(0, 2000) }],
        }),
      });
      if (!request.ok) throw new Error("Falha temporária no provedor de IA.");
      const output = await request.json();
      resposta =
        output.content
          ?.map((p: { text?: string }) => p.text ?? "")
          .join("\n")
          .trim() || resposta;
    }

    await supabase.from("ia_execucoes").insert({
      escritorio_id,
      diagnostico_id: diagnostico_id ?? null,
      tipo: "assistente",
      pedido_hash: crypto.randomUUID(),
      dados_minimizados: { pergunta_tamanho: String(pergunta).length },
      ferramentas: [],
      criado_por: user.user.id,
    });
    return new Response(JSON.stringify({ resposta, fontes: [] }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
