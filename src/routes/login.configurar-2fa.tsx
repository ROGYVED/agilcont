import { createFileRoute, redirect } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { LayoutAcesso } from "@/components/layout/LayoutAcesso";
import { CadastroFator } from "@/components/layout/CadastroFator";
import { qSessao } from "@/contexts/papel";
import { registrarEvento } from "@/services";
import { useSeguirAcesso } from "@/hooks/use-seguir-acesso";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/login/configurar-2fa")({
  ssr: false,
  head: () =>
    meta(
      "Configurar verificação em duas etapas",
      "Cadastre um aplicativo autenticador para proteger o acesso ao escritório.",
    ),
  beforeLoad: async ({ context }) => {
    const s = await context.queryClient.ensureQueryData(qSessao);
    if (!s) throw redirect({ to: "/login" });
    if (s.temFator && s.aal !== "aal2") throw redirect({ to: "/login/2fa" });
  },
  component: Configurar,
});

function Configurar() {
  const seguir = useSeguirAcesso();
  return (
    <LayoutAcesso>
      <div className="mb-1 flex items-center gap-2">
        <ShieldCheck className="size-5 text-primary-strong" />
        <h1 className="text-2xl font-semibold">Ative a verificação em duas etapas</h1>
      </div>
      <p className="mb-5 text-sm text-muted-foreground">
        Administradores e contadores responsáveis só acessam os dados do escritório com o 2FA ativo.
      </p>
      <CadastroFator
        nome="Autenticador"
        aoConcluir={async () => {
          const s = await seguir();
          if (s?.atual)
            void registrarEvento(s.atual.escritorioId, "login", "login.2fa_configurado").catch(
              () => {},
            );
        }}
      />
    </LayoutAcesso>
  );
}
