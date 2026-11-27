import { createFileRoute, Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LayoutAcesso } from "@/components/layout/LayoutAcesso";
import { CampoSenha, senhaNova } from "@/components/layout/CampoSenha";
import { cadastrar } from "@/services";
import { caminhoSeguro } from "@/hooks/use-seguir-acesso";
import { mensagemErro } from "@/lib/acesso";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/cadastro")({
  head: () => meta("Criar conta", "Crie a sua conta no ÁgilConte."),
  validateSearch: (s: Record<string, unknown>): { voltar?: string; email?: string } => {
    const v = caminhoSeguro(s["voltar"]);
    const e = typeof s["email"] === "string" ? s["email"] : undefined;
    return { ...(v ? { voltar: v } : {}), ...(e ? { email: e } : {}) };
  },
  component: Cadastro,
});

const esquema = z
  .object({
    nome: z.string().trim().min(2, "Informe o seu nome.").max(200),
    email: z.string().trim().min(1, "Informe o e-mail.").email("E-mail inválido."),
    senha: z.string().min(senhaNova.min, senhaNova.msg),
    confirmar: z.string(),
  })
  .refine((v) => v.senha === v.confirmar, {
    message: "As senhas não conferem.",
    path: ["confirmar"],
  });

function Cadastro() {
  const { voltar, email } = Route.useSearch();
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof esquema>>({
    resolver: zodResolver(esquema),
    defaultValues: { nome: "", email: email ?? "", senha: "", confirmar: "" },
  });
  if (enviado)
    return (
      <LayoutAcesso>
        <div className="text-center">
          <MailCheck className="mx-auto mb-3 size-10 text-primary-strong" strokeWidth={1.5} />
          <h1 className="text-2xl font-semibold">Confirme o seu e-mail</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enviamos um link de confirmação. Abra o e-mail e clique no link para ativar a conta;
            depois, entre normalmente.
          </p>
          <Button asChild variant="outline" className="mt-6 w-full">
            <Link to="/login" search={voltar ? { voltar } : {}}>
              Ir para o login
            </Link>
          </Button>
        </div>
      </LayoutAcesso>
    );
  return (
    <LayoutAcesso>
      <h1 className="text-2xl font-semibold">Criar conta</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">
        Depois de confirmar o e-mail, você cria o seu escritório ou aceita um convite.
      </p>
      <form
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit(async (v) => {
          setErro("");
          try {
            await cadastrar(v.nome, v.email, v.senha, voltar);
            setEnviado(true);
          } catch (e) {
            setErro(
              mensagemErro(e, "Não foi possível criar a conta. Confira os dados e tente de novo."),
            );
          }
        })}
      >
        <div className="space-y-1.5">
          <Label htmlFor="nome">Nome</Label>
          <Input id="nome" autoComplete="name" {...register("nome")} />
          {errors.nome && <p className="text-xs text-destructive">{errors.nome.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            readOnly={!!email}
            {...register("email")}
          />
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="senha">Senha</Label>
          <CampoSenha
            id="senha"
            autoComplete="new-password"
            forca={watch("senha")}
            {...register("senha")}
          />
          {errors.senha && <p className="text-xs text-destructive">{errors.senha.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmar">Confirmar senha</Label>
          <CampoSenha id="confirmar" autoComplete="new-password" {...register("confirmar")} />
          {errors.confirmar && (
            <p className="text-xs text-destructive">{errors.confirmar.message}</p>
          )}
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
          {isSubmitting && <Loader2 className="animate-spin" />}Criar conta
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Já tem conta?{" "}
        <Link
          to="/login"
          search={voltar ? { voltar } : {}}
          className="font-medium text-secondary hover:underline"
        >
          Entrar
        </Link>
      </p>
    </LayoutAcesso>
  );
}
