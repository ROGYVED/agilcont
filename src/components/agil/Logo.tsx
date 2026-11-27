import { marca } from "@/config/marca";
import { cn } from "@/lib/utils";

export function SimboloMarca({ className }: { className?: string }) {
  if (marca.logoUrl) return <img src={marca.logoUrl} alt="" className={cn("size-8", className)} />;
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8", className)} aria-hidden>
      <defs>
        <linearGradient id="ag-g" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={marca.cores.primaria} />
          <stop offset=".5" stopColor={marca.cores.ceu} />
          <stop offset="1" stopColor={marca.cores.secundaria} />
        </linearGradient>
      </defs>
      <path d="M20 2 38 20 20 38 2 20Z" fill="url(#ag-g)" opacity=".9" />
      <path d="M20 6 34 20 20 34 6 20Z" fill="white" opacity=".35" />
      <path
        d="M20 12v16M13.5 18.5 20 12l6.5 6.5"
        stroke="white"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ compacto = false, className }: { compacto?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <SimboloMarca />
      {!compacto && (
        <span className="font-display text-xl font-semibold tracking-tight">
          <span className="texto-assinatura">{marca.parteDestaque}</span>
          <span className="text-foreground">{marca.parteBase}</span>
        </span>
      )}
    </span>
  );
}
