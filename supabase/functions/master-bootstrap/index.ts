import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

const emailMaster = "rogyved@gmail.com";
const redirectTo = "https://agilcont-contabilidade.vercel.app/redefinir-senha";

function resposta(body: Record<string, string>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function compararEmTempoConstante(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diferenca = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diferenca |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diferenca === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return resposta({ error: "Método não permitido." }, 405);

  const chaveEsperada = Deno.env.get("MASTER_BOOTSTRAP_KEY");
  if (!chaveEsperada || chaveEsperada.length < 32)
    return resposta({ error: "Provisionamento temporariamente indisponível." }, 503);
  const chaveInformada = req.headers.get("x-master-bootstrap-key") ?? "";
  if (!compararEmTempoConstante(chaveInformada, chaveEsperada))
    return resposta({ error: "Não autorizado." }, 401);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const chaveServico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !chaveServico) throw new Error("Configuração administrativa do Supabase ausente.");
    const supabase = createClient(url, chaveServico, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: masters, error: consultaError } = await supabase
      .from("administradores_sistema")
      .select("user_id")
      .limit(1);
    if (consultaError) throw consultaError;
    if (masters.length)
      return resposta({ error: "O administrador global já foi inicializado." }, 409);

    const { data, error: conviteError } = await supabase.auth.admin.inviteUserByEmail(emailMaster, {
      redirectTo,
    });
    if (conviteError) throw conviteError;
    if (!data.user) throw new Error("O Supabase não retornou o usuário convidado.");

    const { error: registroError } = await supabase.rpc("bootstrap_admin_sistema", {
      p_user_id: data.user.id,
    });
    if (registroError) {
      const { error: remocaoError } = await supabase.auth.admin.deleteUser(data.user.id);
      if (remocaoError) {
        console.error("Falha ao remover usuário após erro no bootstrap:", remocaoError.message);
        throw new Error("Falha ao registrar o master e ao remover a conta temporária.");
      }
      throw registroError;
    }

    return resposta({ message: "Convite seguro enviado ao e-mail autorizado." }, 201);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro inesperado no provisionamento.";
    console.error("Falha no provisionamento do administrador global:", mensagem);
    return resposta({ error: mensagem }, 500);
  }
});
