import type { ReactNode } from "react";
import { formatarDataHora } from "@/lib/formatos";

export interface ItemLinhaDoTempo {
  id: string;
  dataHora: string;
  titulo: ReactNode;
  descricao?: ReactNode;
  icone?: ReactNode;
}

export function LinhaDoTempo({ itens }: { itens: ItemLinhaDoTempo[] }) {
  return (
    <ol className="relative space-y-5 border-l border-border pl-6">
      {itens.map((i) => (
        <li key={i.id} className="relative">
          <span className="absolute -left-[31px] top-0.5 grid size-4 place-items-center rounded-full bg-background ring-2 ring-sky">
            <span className="size-1.5 rounded-full bg-assinatura" />
          </span>
          <p className="text-sm">{i.titulo}</p>
          {i.descricao && <p className="text-sm text-muted-foreground">{i.descricao}</p>}
          <time className="tabular text-xs text-muted-foreground">
            {formatarDataHora(i.dataHora)}
          </time>
        </li>
      ))}
    </ol>
  );
}
