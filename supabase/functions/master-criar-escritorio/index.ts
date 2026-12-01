import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";
import { corsHeaders } from "../_shared/cors.ts";

function resposta(body: Record<string, string>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function isRecord(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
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

    const usuarioClient = createClient(url, chaveAnonima, {
      global: { headers: { Authorization: autorizacao } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: usuarioData, error: autenticacaoError } = await usuarioClient.auth.getUser();
    if (autenticacaoError || !usuarioData.user)
      return resposta({ error: "Sessão inválida ou expirada." }, 401);

    const { data: podeOperar, error: permissaoError } = await usuarioClient.rpc(
      "admin_sistema_pode_operar",
    );
    if (permissaoError) throw permissaoError;
    if (!podeOperar)
      return resposta({ error: "Somente o administrador global com 2FA pode criar acessos." }, 403);

    const entrada: unknown = await req.json();
    if (!isRecord(entrada)) return resposta({ error: "Dados inválidos." }, 400);
    const email = entrada["email"];
    const senha = entrada["senha"];
    if (
      typeof email !== "string" ||
      email.length > 320 ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())
    ) {
      return resposta({ error: "Informe um e-mail válido." }, 400);
    }
    if (typeof senha !== "string" || senha.length < 10 || senha.length > 128)
      return resposta({ error: "A senha inicial deve ter entre 10 e 128 caracteres." }, 400);

    const adminClient = createClient(url, chaveServico, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: criado, error: criacaoError } = await adminClient.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password: senha,
      email_confirm: true,
    });
    if (criacaoError) {
      if (/already registered|already been registered|user exists/i.test(criacaoError.message))
        return resposta({ error: "Já existe uma conta com este e-mail." }, 409);
      throw criacaoError;
    }
    if (!criado.user) throw new Error("O Supabase não retornou o usuário criado.");

    const { data: perfil, error: perfilError } = await adminClient
      .from("perfis")
      .update({ exige_troca_senha: true })
      .eq("user_id", criado.user.id)
      .select("user_id")
      .maybeSingle();
    if (perfilError || !perfil) {
      const { error: remocaoError } = await adminClient.auth.admin.deleteUser(criado.user.id);
      if (remocaoError) {
        console.error("Falha ao remover a conta após erro ao marcar a troca de senha.");
        throw new Error("Não foi possível finalizar nem reverter a criação do acesso.");
      }
      if (perfilError) throw perfilError;
      throw new Error("O perfil do novo usuário não foi criado.");
    }

    return resposta({ message: "Acesso de escritório criado." }, 201);
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Erro inesperado ao criar o acesso.";
    console.error("Falha ao criar acesso de escritório:", mensagem);
    return resposta({ error: "Não foi possível criar o acesso. Tente novamente." }, 500);
  }
});
