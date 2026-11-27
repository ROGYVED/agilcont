import { Environment, Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

export const CORES = {
  verde: "#10B981",
  verdeForte: "#047857",
  azul: "#2563EB",
  ceu: "#38BDF8",
  ambar: "#F59E0B",
  cinza: "#94A3B8",
  texto: "#0F172A",
};

/** Iluminação local (sem HDR remoto). */
export function LuzEstudio({ simples }: { simples: boolean }) {
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 6, 5]} intensity={1.4} />
      {!simples && (
        <Environment resolution={64}>
          <Lightformer intensity={2} position={[0, 5, 0]} scale={[10, 10, 1]} />
          <Lightformer
            intensity={1.2}
            color={CORES.ceu}
            position={[-5, 1, -1]}
            rotation-y={Math.PI / 2}
            scale={[20, 1, 1]}
          />
          <Lightformer
            intensity={1}
            color={CORES.verde}
            position={[5, 1, 1]}
            rotation-y={-Math.PI / 2}
            scale={[20, 1, 1]}
          />
        </Environment>
      )}
    </>
  );
}

/** Dispara aoPronto depois de alguns quadros desenhados. */
export function SinalPronto({ aoPronto }: { aoPronto: () => void }) {
  const n = useRef(0);
  useFrame(() => {
    n.current += 1;
    if (n.current === 3) aoPronto();
  });
  return null;
}
