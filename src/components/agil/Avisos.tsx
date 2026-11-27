import { ShieldCheck, Info } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AvisoRevisao({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2 rounded-xl border border-secondary/20 bg-secondary-soft px-3 py-2 text-sm text-foreground",
        className,
      )}
    >
      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-secondary" strokeWidth={1.75} />
      <span>{children ?? "Cenário estimado, sujeito à revisão do contador."}</span>
    </div>
  );
}

export function AvisoPendente({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-2 rounded-xl border border-warning/40 bg-warning-soft px-3 py-2 text-sm text-warning-strong",
        className,
      )}
    >
      <Info className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
      <span>{children}</span>
    </div>
  );
}

/** Faixa das áreas que ainda usam dados de demonstração (serão ligadas ao banco nas próximas fases). */
export function FaixaDemonstracao({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      role="note"
      className={cn(
        "mb-4 flex items-start gap-2 rounded-xl border border-dashed border-sky/40 bg-sky/5 px-3 py-2 text-xs text-muted-foreground",
        className,
      )}
    >
      <Info className="mt-0.5 size-3.5 shrink-0 text-sky" strokeWidth={1.75} />
      <span>
        {children ?? "Dados de demonstração — esta área será ligada ao banco nas próximas fases."}
      </span>
    </div>
  );
}
