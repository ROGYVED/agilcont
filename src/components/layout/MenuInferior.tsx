import { Link, useRouterState } from "@tanstack/react-router";
import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { itensMenu, ativo } from "./navegacao";

const principais = itensMenu.slice(0, 4);
const extras = itensMenu.slice(4);

export function MenuInferior() {
  const caminho = useRouterState({ select: (r) => r.location.pathname });
  const [aberto, setAberto] = useState(false);
  const classe = (on: boolean) =>
    cn(
      "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
      on ? "text-secondary" : "text-muted-foreground",
    );
  return (
    <nav
      aria-label="Menu principal"
      className="vidro fixed inset-x-0 bottom-0 z-40 flex rounded-none border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {principais.map((i) => (
        <Link key={i.url} to={i.url} className={classe(ativo(caminho, i.url))}>
          <i.icone className="size-5" strokeWidth={1.75} />
          {i.titulo === "Base de regras" ? "Regras" : i.titulo}
        </Link>
      ))}
      <button
        className={classe(extras.some((e) => ativo(caminho, e.url)))}
        onClick={() => setAberto(true)}
      >
        <MoreHorizontal className="size-5" strokeWidth={1.75} />
        Mais
      </button>
      <Sheet open={aberto} onOpenChange={setAberto}>
        <SheetContent side="bottom" className="rounded-t-2xl">
          <SheetHeader>
            <SheetTitle>Mais opções</SheetTitle>
          </SheetHeader>
          <div className="grid gap-1 px-4">
            {extras.map((i) => (
              <Link
                key={i.url}
                to={i.url}
                onClick={() => setAberto(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-accent"
              >
                <i.icone className="size-5 text-secondary" strokeWidth={1.75} />
                {i.titulo}
              </Link>
            ))}
          </div>
          <div className="pb-6" />
        </SheetContent>
      </Sheet>
    </nav>
  );
}
