import type { ReactNode } from "react";
import { Cena3DLogin } from "@/components/cena3d";
import { Logo } from "@/components/agil";
import { marca } from "@/config/marca";

/** Tela dividida das páginas de acesso: cena 3D à esquerda, cartão de vidro à direita. */
export function LayoutAcesso({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background-soft lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden lg:block">
        <Cena3DLogin className="absolute inset-0" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-background-soft via-background-soft/80 to-transparent p-10 pt-24">
          <h2 className="max-w-md text-4xl font-semibold leading-tight">{marca.slogan}</h2>
          <p className="mt-3 max-w-sm text-muted-foreground">
            Compare regimes com transparência. O contador sempre revisa e aprova.
          </p>
        </div>
      </aside>
      <main className="relative flex items-center justify-center overflow-hidden p-4 sm:p-8">
        <div aria-hidden className="absolute inset-0 bg-cena lg:hidden" />
        <div className="relative w-full max-w-md">
          <div className="vidro rounded-2xl p-6 sm:p-8">
            <Logo className="mb-6" />
            {children}
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground lg:hidden">{marca.slogan}</p>
        </div>
      </main>
    </div>
  );
}
