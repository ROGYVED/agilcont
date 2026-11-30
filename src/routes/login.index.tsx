import { createFileRoute, Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LayoutAcesso } from "@/components/layout/LayoutAcesso";
import { CampoSenha } from "@/components/layout/CampoSenha";
import { entrar, registrarEvento } from "@/services";
import { caminhoSeguro, useSeguirAcesso } from "@/hooks/use-seguir-acesso";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/login/")({
  head: () =>
    meta("Entrar", "Acesse o ÁgilConte, inteligência tributária para escritórios contábeis."),
  validateSearch: (s: Record<string, unknown>): { voltar?: string } => {
    const v = caminhoSeguro(s["voltar"]);
    return v ? { voltar: v } : {};
  },
  component: Login,
});

const esquema = z.object({
  email: z.string().trim().min(1, "Informe o e-mail.").email("E-mail inválido."),
  senha: z.string().min(1, "Informe a senha."),
});

function Login() {
  const { voltar } = Route.useSearch();
  const seguir = useSeguirAcesso();
  const [erro, setErro] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof esquema>>({ resolver: zodResolver(esquema) });
  const aoEntrar = async (v: z.infer<typeof esquema>) => {
    setErro("");
    try {
      await entrar(v.email, v.senha);
    } catch {
      setErro("E-mail ou senha inválidos.");
      return;
    }
    try {
      const sessao = await seguir(voltar);
      if (sessao?.atual)
        void registrarEvento(sessao.atual.escritorioId, "login", "login").catch(() => {});
    } catch (erroAcesso) {
      console.error(
        "A autenticação foi concluída, mas não foi possível carregar a sessão.",
        erroAcesso,
      );
      setErro(
        "Sua autenticação foi aceita, mas não foi possível carregar sua sessão. A configuração do sistema pode estar pendente.",
      );
    }
  };
  return (
    <LayoutAcesso>
      <h1 className="text-2xl font-semibold">Entrar</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Use o e-mail do seu escritório.</p>
      <form onSubmit={handleSubmit(aoEntrar)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="senha">Senha</Label>
            <Link
              to="/esqueci-senha"
              className="text-sm font-medium text-secondary hover:underline"
            >
              Esqueci a senha
            </Link>
          </div>
          <CampoSenha
            id="senha"
            autoComplete="current-password"
            aria-invalid={!!errors.senha}
            {...register("senha")}
          />
          {errors.senha && <p className="text-xs text-destructive">{errors.senha.message}</p>}
        </div>
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}
        <Button
          type="submit"
          variant="assinatura"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
          {isSubmitting && <Loader2 className="animate-spin" />}Entrar
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Ainda não tem conta?{" "}
        <Link
          to="/cadastro"
          search={voltar ? { voltar } : {}}
          className="font-medium text-secondary hover:underline"
        >
          Criar conta
        </Link>
      </p>
    </LayoutAcesso>
  );
}
