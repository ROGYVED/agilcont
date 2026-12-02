import { createFileRoute, redirect } from "@tanstack/react-router";
import { qSessao } from "@/contexts/papel";
import { destinoDaSessao } from "@/services";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/login/configurar-2fa")({
  ssr: false,
  head: () =>
    meta("Segurança da conta", "Gerencie a verificação em duas etapas nas configurações da conta."),
  beforeLoad: async ({ context }) => {
    const s = await context.queryClient.ensureQueryData(qSessao);
    if (!s) throw redirect({ to: "/login" });
    const destino = destinoDaSessao(s);
    if (destino) throw redirect({ to: destino });
    throw redirect({
      to: s.administradorSistema ? "/master" : s.atual ? "/painel" : "/primeiro-acesso",
    });
  },
  component: () => null,
});
