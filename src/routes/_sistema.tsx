import { createFileRoute, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { SidebarProvider } from "@/components/ui/sidebar";
import { BarraLateral } from "@/components/layout/BarraLateral";
import { BarraSuperior } from "@/components/layout/BarraSuperior";
import { MenuInferior } from "@/components/layout/MenuInferior";
import { FaixaDemonstracao } from "@/components/agil";
import { qSessao } from "@/contexts/papel";
import { destinoDaSessao } from "@/services";

export const Route = createFileRoute("/_sistema")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    const destino = destinoDaSessao(sessao);
    if (destino) throw redirect({ to: destino });
  },
  component: LayoutSistema,
});

/** Áreas que ainda usam dados de demonstração (diagnósticos, regras, relatório, assistente). */
const emDemonstracao = (caminho: string) =>
  (caminho.startsWith("/diagnosticos") &&
    caminho !== "/diagnosticos/novo" &&
    !/^\/diagnosticos\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/coleta$/i.test(
      caminho,
    )) ||
  caminho.startsWith("/regras");

function LayoutSistema() {
  const caminho = useRouterState({ select: (r) => r.location.pathname });
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background-soft">
        <BarraLateral />
        <div className="flex min-w-0 flex-1 flex-col">
          <BarraSuperior />
          <main className="flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10 lg:px-8">
            <div
              key={caminho}
              className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-2 duration-200 motion-reduce:animate-none"
            >
              {emDemonstracao(caminho) && <FaixaDemonstracao />}
              <Outlet />
            </div>
          </main>
        </div>
        <MenuInferior />
      </div>
    </SidebarProvider>
  );
}
