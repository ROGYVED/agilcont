import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

const json = (body: Record<string, string>, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Não autenticado." }, 401);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
  });
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return json({ error: "Sessão inválida." }, 401);

  return json(
    {
      error:
        "O assistente automatizado está desativado até que suas respostas sejam validadas para dados fiscais reais.",
    },
    503,
  );
});
