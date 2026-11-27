import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { formatarMoeda, formatarPercentual } from "@/lib/formatos";
import { cn } from "@/lib/utils";

function useContagem(alvo: number, ativo: boolean) {
  const ref = useRef<HTMLSpanElement>(null);
  const visivel = useInView(ref, { once: true });
  const reduzir = useReducedMotion();
  // Começa no valor final: se a animação não rodar (sem IntersectionObserver,
  // movimento reduzido, captura de tela), o número correto já está visível.
  const [v, setV] = useState(alvo);
  useEffect(() => {
    if (!ativo || reduzir || typeof IntersectionObserver === "undefined") {
      setV(alvo);
      return;
    }
    if (!visivel) return;
    const c = animate(0, alvo, { duration: 1.1, ease: [0.16, 1, 0.3, 1], onUpdate: setV });
    return () => c.stop();
  }, [alvo, ativo, visivel, reduzir]);
  return { ref, v };
}

/** Valor em R$ no formato pt-BR. `contar` anima de 0 até o valor ao aparecer. */
export function ValorMonetario({
  valor,
  contar = false,
  className,
}: {
  valor: number | null | undefined;
  contar?: boolean;
  className?: string;
}) {
  const { ref, v } = useContagem(valor ?? 0, contar);
  if (valor == null) return <span className={cn("text-warning-strong", className)}>Pendente</span>;
  return (
    <span ref={ref} className={cn("tabular", className)}>
      {formatarMoeda(v)}
    </span>
  );
}

export function Percentual({
  valor,
  className,
}: {
  valor: number | null | undefined;
  className?: string;
}) {
  if (valor == null) return <span className={cn("text-warning-strong", className)}>Pendente</span>;
  return <span className={cn("tabular", className)}>{formatarPercentual(valor)}</span>;
}

export function Numero({
  valor,
  contar = true,
  className,
}: {
  valor: number;
  contar?: boolean;
  className?: string;
}) {
  const { ref, v } = useContagem(valor, contar);
  return (
    <span ref={ref} className={cn("tabular", className)}>
      {Math.round(v).toLocaleString("pt-BR")}
    </span>
  );
}
