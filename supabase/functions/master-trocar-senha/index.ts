import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

function resposta(body: Record<string, string>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return resposta({ error: "Método não permitido." }, 405);

  try {
    const url = Deno.env.get("SUPABASE_URL");
    const chaveAnonima = Deno.env.get("SUPABASE_ANON_KEY");
    const chaveServico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const autorizacao = req.headers.get("Authorization");
    if (!url || !chaveAnonima || !chaveServico)
      throw new Error("Configuração do Supabase ausente.");
    if (!autorizacao) return resposta({ error: "Sessão não autenticada." }, 401);

    const entrada = await req.json();
    if (
      typeof entrada.senha !== "string" ||
      entrada.senha.length < 10 ||
      entrada.senha.length > 128
    )
      return resposta({ error: "A senha deve ter entre 10 e 128 caracteres." }, 400);

    const usuarioClient = createClient(url, chaveAnonima, {
      global: { headers: { Authorization: autorizacao } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: usuarioData, error: autenticacaoError } = await usuarioClient.auth.getUser();
    if (autenticacaoError || !usuarioData.user)
      return resposta({ error: "Sessão inválida ou expirada." }, 401);

    const adminClient = createClient(url, chaveServico, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: master, error: estadoError } = await adminClient
      .from("administradores_sistema")
      .select("exige_troca_senha")
      .eq("user_id", usuarioData.user.id)
      .maybeSingle();
    if (estadoError) throw estadoError;
    const { data: perfil, error: perfilError } = await adminClient
      .from("perfis")
      .select("exige_troca_senha")
      .eq("user_id", usuarioData.user.id)
      .maybeSingle();
    if (perfilError) throw perfilError;
    if (!master && !perfil?.exige_troca_senha)
      return resposta({ error: "A conta não exige uma troca inicial de senha." }, 403);
    if (!master?.exige_troca_senha && !perfil?.exige_troca_senha)
      return resposta({ error: "A troca obrigatória de senha já foi concluída." }, 409);

    const { error: senhaError } = await adminClient.auth.admin.updateUserById(usuarioData.user.id, {
      password: entrada.senha,
    });
    if (senhaError) throw senhaError;

    if (master?.exige_troca_senha) {
      const { data: atualizado, error: atualizacaoError } = await adminClient
        .from("administradores_sistema")
        .update({ exige_troca_senha: false })
        .eq("user_id", usuarioData.user.id)
        .eq("exige_troca_senha", true)
        .select("user_id")
        .maybeSingle();
      if (atualizacaoError) throw atualizacaoError;
      if (!atualizado) throw new Error("Não foi possível concluir a troca obrigatória de senha.");
    } else {
      const { data: atualizado, error: atualizacaoError } = await adminClient
        .from("perfis")
        .update({ exige_troca_senha: false })
        .eq("user_id", usuarioData.user.id)
        .eq("exige_troca_senha", true)
        .select("user_id")
        .maybeSingle();
      if (atualizacaoError) throw atualizacaoError;
      if (!atualizado) throw new Error("Não foi possível concluir a troca obrigatória de senha.");
    }

    return resposta({ message: "Senha atualizada." }, 200);
  } catch (error) {
    const mensagem =
      error instanceof Error ? error.message : "Erro inesperado ao atualizar a senha.";
    console.error("Falha ao atualizar senha obrigatória:", mensagem);
    return resposta({ error: mensagem }, 400);
  }
});
