import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { LayoutAcesso } from "@/components/layout/LayoutAcesso";
import { CampoSenha, senhaNova } from "@/components/layout/CampoSenha";
import { supabase } from "@/integrations/supabase/client";
import { redefinirSenha, sair } from "@/services";
import { mensagemErro } from "@/lib/acesso";
import { meta } from "@/lib/meta";
import { toast } from "sonner";

export const Route = createFileRoute("/redefinir-senha")({
  ssr: false,
  head: () => meta("Redefinir senha", "Crie uma nova senha para a sua conta do ÁgilConte."),
  component: Redefinir,
});

const esquema = z
  .object({ senha: z.string().min(senhaNova.min, senhaNova.msg), confirmar: z.string() })
  .refine((v) => v.senha === v.confirmar, {
    message: "As senhas não conferem.",
    path: ["confirmar"],
  });

function Redefinir() {
  const navigate = useNavigate();
  const [estado, setEstado] = useState<"verificando" | "pronto" | "invalido">("verificando");
  const [erro, setErro] = useState("");
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof esquema>>({
    resolver: zodResolver(esquema),
    defaultValues: { senha: "", confirmar: "" },
  });
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((ev) => {
      if (ev === "PASSWORD_RECOVERY") setEstado("pronto");
    });
    const t = setTimeout(async () => {
      const { data: s } = await supabase.auth.getSession();
      setEstado((e) => (e === "verificando" ? (s.session ? "pronto" : "invalido") : e));
    }, 1200);
    return () => {
      data.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, []);
  return (
    <LayoutAcesso>
      <h1 className="text-2xl font-semibold">Redefinir senha</h1>
      {estado === "verificando" && <Skeleton className="mt-4 h-40 rounded-xl" />}
      {estado === "invalido" && (
        <>
          <p className="mt-2 text-sm text-muted-foreground">
            O link é inválido ou expirou. Peça um novo link.
          </p>
          <Button asChild variant="outline" className="mt-6 w-full">
            <Link to="/esqueci-senha">Pedir novo link</Link>
          </Button>
        </>
      )}
      {estado === "pronto" && (
        <form
          noValidate
          className="mt-5 space-y-4"
          onSubmit={handleSubmit(async (v) => {
            setErro("");
            try {
              await redefinirSenha(v.senha);
              await sair();
              toast.success("Senha alterada. Entre com a nova senha.");
              navigate({ to: "/login" });
            } catch (e) {
              setErro(
                mensagemErro(
                  e,
                  "Não foi possível alterar a senha. Escolha outra senha e tente de novo.",
                ),
              );
            }
          })}
        >
          <div className="space-y-1.5">
            <Label htmlFor="senha">Nova senha</Label>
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
            {isSubmitting && <Loader2 className="animate-spin" />}Salvar nova senha
          </Button>
        </form>
      )}
    </LayoutAcesso>
  );
}
