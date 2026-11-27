import { createFileRoute, Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LayoutAcesso } from "@/components/layout/LayoutAcesso";
import { meta } from "@/lib/meta";
import { pedirRedefinicao } from "@/services";

export const Route = createFileRoute("/esqueci-senha")({
  head: () => meta("Esqueci a senha", "Receba um link para redefinir a sua senha do ÁgilConte."),
  component: EsqueciSenha,
});

const esquema = z.object({
  email: z.string().trim().min(1, "Informe o e-mail.").email("E-mail inválido."),
});

function EsqueciSenha() {
  const [enviado, setEnviado] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof esquema>>({ resolver: zodResolver(esquema) });
  return (
    <LayoutAcesso>
      {enviado ? (
        <div className="text-center">
          <MailCheck className="mx-auto mb-3 size-10 text-primary-strong" strokeWidth={1.5} />
          <h1 className="text-2xl font-semibold">Verifique seu e-mail</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Se o e-mail existir, enviaremos um link para redefinir a senha.
          </p>
          <Button asChild variant="outline" className="mt-6 w-full">
            <Link to="/login">Voltar ao login</Link>
          </Button>
        </div>
      ) : (
        <>
          <h1 className="text-2xl font-semibold">Esqueci a senha</h1>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">
            Informe o e-mail cadastrado no escritório.
          </p>
          <form
            noValidate
            className="space-y-4"
            onSubmit={handleSubmit(async (v) => {
              try {
                await pedirRedefinicao(v.email);
              } catch {
                /* resposta neutra */
              }
              setEnviado(true);
            })}
          >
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
            <Button
              type="submit"
              variant="assinatura"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              Enviar link
            </Button>
          </form>
          <p className="mt-6 text-center text-sm">
            <Link to="/login" className="text-muted-foreground hover:text-foreground">
              Voltar ao login
            </Link>
          </p>
        </>
      )}
    </LayoutAcesso>
  );
}
