import {
  Suspense,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
  type LazyExoticComponent,
} from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface PropsCenaBase {
  simples: boolean;
  aoPronto: () => void;
}

/** Detecta celular ou computador fraco para usar a versão simplificada. */
function detectarSimples() {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (
    window.matchMedia("(max-width: 767px)").matches ||
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4
  );
}

function suportaWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

interface Props<P> {
  cena: LazyExoticComponent<ComponentType<P & PropsCenaBase>>;
  props: P;
  /** Imagem estática usada com prefers-reduced-motion ou sem WebGL. */
  estatico: ReactNode;
  className?: string | undefined;
  rotulo: string;
}

/**
 * Wrapper das cenas 3D: carrega sob demanda (lazy + Suspense), mostra gradiente
 * enquanto carrega e troca por imagem estática com prefers-reduced-motion.
 */
export function Cena3D<P extends object>({
  cena: Cena,
  props,
  estatico,
  className,
  rotulo,
}: Props<P>) {
  const reduzir = useReducedMotion();
  const [modo, setModo] = useState<"aguardando" | "estatico" | "3d">("aguardando");
  const [simples, setSimples] = useState(false);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    if (reduzir || !suportaWebGL()) {
      setModo("estatico");
      return;
    }
    setSimples(detectarSimples());
    setModo("3d");
  }, [reduzir]);

  return (
    <div
      className={cn("relative overflow-hidden bg-cena", className)}
      role="img"
      aria-label={rotulo}
      data-scene-ready={pronto || modo === "estatico" ? "" : undefined}
    >
      {modo === "estatico" && <div className="absolute inset-0">{estatico}</div>}
      {modo === "3d" && (
        <Suspense fallback={null}>
          <div
            className={cn(
              "absolute inset-0 transition-opacity duration-700",
              pronto ? "opacity-100" : "opacity-0",
            )}
          >
            <Cena {...props} simples={simples} aoPronto={() => setPronto(true)} />
          </div>
        </Suspense>
      )}
    </div>
  );
}
