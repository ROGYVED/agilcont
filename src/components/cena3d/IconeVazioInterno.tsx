import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import * as THREE from "three";
import { CORES } from "./comum";
import type { PropsCenaBase } from "./Cena3D";
import type { TipoIconeVazio } from "./IconeVazio3D";

const Vidro = ({ cor = CORES.ceu, op = 0.75 }: { cor?: string; op?: number }) => (
  <meshPhysicalMaterial color={cor} transparent opacity={op} roughness={0.15} clearcoat={1} />
);

const formas: Record<TipoIconeVazio, () => ReactNode> = {
  calculadora: () => (
    <group>
      <mesh>
        <boxGeometry args={[1.1, 1.5, 0.25]} />
        <Vidro cor={CORES.azul} />
      </mesh>
      <mesh position={[0, 0.45, 0.14]}>
        <boxGeometry args={[0.8, 0.3, 0.02]} />
        <Vidro cor={CORES.verde} op={0.9} />
      </mesh>
      {[0, 1, 2].flatMap((r) =>
        [0, 1, 2].map((c) => (
          <mesh key={`${r}${c}`} position={[(c - 1) * 0.28, -0.05 - r * 0.25, 0.14]}>
            <boxGeometry args={[0.18, 0.15, 0.05]} />
            <Vidro cor="#ffffff" op={0.9} />
          </mesh>
        )),
      )}
    </group>
  ),
  pasta: () => (
    <group>
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[1.6, 1.05, 0.2]} />
        <Vidro cor={CORES.ceu} />
      </mesh>
      <mesh position={[-0.45, 0.55, 0]}>
        <boxGeometry args={[0.6, 0.18, 0.2]} />
        <Vidro cor={CORES.azul} />
      </mesh>
      <mesh position={[0, 0, 0.12]}>
        <boxGeometry args={[1.3, 0.8, 0.02]} />
        <Vidro cor="#ffffff" op={0.85} />
      </mesh>
    </group>
  ),
  lupa: () => (
    <group>
      <mesh position={[-0.2, 0, -0.1]}>
        <boxGeometry args={[0.9, 1.2, 0.04]} />
        <Vidro cor="#ffffff" op={0.9} />
      </mesh>
      <mesh position={[0.25, 0.15, 0.2]}>
        <torusGeometry args={[0.38, 0.07, 16, 40]} />
        <Vidro cor={CORES.azul} op={0.95} />
      </mesh>
      <mesh position={[0.25, 0.15, 0.2]}>
        <circleGeometry args={[0.33, 32]} />
        <Vidro cor={CORES.ceu} op={0.35} />
      </mesh>
      <mesh position={[0.62, -0.25, 0.2]} rotation-z={Math.PI / 4}>
        <boxGeometry args={[0.12, 0.5, 0.1]} />
        <Vidro cor={CORES.verde} op={0.95} />
      </mesh>
    </group>
  ),
  cofre: () => (
    <group>
      <mesh>
        <boxGeometry args={[1.3, 1.3, 1]} />
        <Vidro cor={CORES.azul} />
      </mesh>
      <mesh position={[0, 0, 0.52]}>
        <torusGeometry args={[0.28, 0.06, 12, 32]} />
        <Vidro cor={CORES.verde} op={0.95} />
      </mesh>
    </group>
  ),
  balanca: () => (
    <group>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 1.3, 12]} />
        <Vidro cor={CORES.azul} op={0.95} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.5, 0.06, 0.06]} />
        <Vidro cor={CORES.azul} op={0.95} />
      </mesh>
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} position={[x, 0.15, 0]}>
          <cylinderGeometry args={[0.32, 0.22, 0.12, 24]} />
          <Vidro cor={x < 0 ? CORES.verde : CORES.ceu} />
        </mesh>
      ))}
      <mesh position={[0, -0.78, 0]}>
        <cylinderGeometry args={[0.4, 0.45, 0.08, 24]} />
        <Vidro cor={CORES.ceu} />
      </mesh>
    </group>
  ),
};

function Giro({ children }: { children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame((s, d) => {
    if (g.current) {
      g.current.rotation.y += Math.min(d, 0.05) * 0.6;
      g.current.position.y = Math.sin(s.clock.elapsedTime) * 0.06;
    }
  });
  return <group ref={g}>{children}</group>;
}

export default function IconeVazioInterno({
  tipo,
  aoPronto,
  simples,
}: PropsCenaBase & { tipo: TipoIconeVazio }) {
  return (
    <Canvas
      dpr={simples ? 1 : [1, 2]}
      camera={{ position: [0, 0.3, 3.4], fov: 40 }}
      gl={{ alpha: true, antialias: true }}
      frameloop="always"
      onCreated={() => aoPronto()}
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <Giro>{formas[tipo]()}</Giro>
    </Canvas>
  );
}
