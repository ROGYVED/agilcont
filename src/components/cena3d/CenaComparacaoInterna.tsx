import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";
import { CORES, LuzEstudio, SinalPronto } from "./comum";
import type { PropsCenaBase } from "./Cena3D";
import type { Resultado } from "@/mocks";

export interface PilarComparacao {
  id: string;
  rotulo: string;
  resultado: Resultado;
  altura: number;
}
export interface PropsCenaComparacao {
  pilares: PilarComparacao[];
  aoClicar?: ((id: string) => void) | undefined;
}

function Pilar({
  p,
  x,
  aoClicar,
}: {
  p: PilarComparacao;
  x: number;
  aoClicar?: ((id: string) => void) | undefined;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const h = Math.max(0.4, p.altura * 3);
  useFrame((state, d) => {
    if (!ref.current) return;
    const k = 1 - Math.exp(-4 * Math.min(d, 0.05));
    ref.current.scale.y += (1 - ref.current.scale.y) * k;
    ref.current.position.y = (h * ref.current.scale.y) / 2 - 1.2;
    if (p.resultado === "B") ref.current.rotation.y = state.clock.elapsedTime * 0.3;
  });
  const cor = p.resultado === "A" ? CORES.verde : p.resultado === "B" ? CORES.ambar : CORES.cinza;
  return (
    <mesh
      ref={ref}
      position={[x, 0, 0]}
      scale={[1, 0.01, 1]}
      onClick={() => aoClicar?.(p.id)}
      onPointerOver={() => {
        setHover(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "";
      }}
    >
      <boxGeometry args={[1, h, 1]} />
      {p.resultado === "B" ? (
        <meshBasicMaterial color={cor} wireframe />
      ) : (
        <meshPhysicalMaterial
          color={cor}
          transparent
          opacity={p.resultado === "C" ? 0.35 : 0.8}
          roughness={0.12}
          clearcoat={1}
          emissive={cor}
          emissiveIntensity={p.resultado === "A" ? (hover ? 0.6 : 0.35) : 0}
        />
      )}
    </mesh>
  );
}

export default function CenaComparacaoInterna({
  simples,
  aoPronto,
  pilares,
  aoClicar,
}: PropsCenaBase & PropsCenaComparacao) {
  return (
    <Canvas
      dpr={simples ? 1 : [1, 1.75]}
      camera={{ position: [0, 1.2, 6.5], fov: 40 }}
      gl={{ antialias: !simples, alpha: true }}
    >
      <LuzEstudio simples={simples} />
      <group rotation-y={-0.2}>
        {pilares.map((p, i) => (
          <Pilar key={p.id} p={p} x={(i - (pilares.length - 1) / 2) * 1.8} aoClicar={aoClicar} />
        ))}
      </group>
      <SinalPronto aoPronto={aoPronto} />
    </Canvas>
  );
}
