import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { CORES, LuzEstudio, SinalPronto } from "./comum";
import type { PropsCenaBase } from "./Cena3D";

export interface PropsCenaPainel {
  valores: number[];
}

function Barras({ valores, simples }: PropsCenaPainel & { simples: boolean }) {
  const linhas = simples ? 2 : 4;
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const [ativo, setAtivo] = useState<number | null>(null);
  const cores = useMemo(
    () => [new THREE.Color(CORES.verde), new THREE.Color(CORES.ceu), new THREE.Color(CORES.azul)],
    [],
  );
  const barras = useMemo(() => {
    const out: { x: number; z: number; base: number; i: number }[] = [];
    const cols = valores.length * (simples ? 2 : 3);
    for (let r = 0; r < linhas; r++)
      for (let c = 0; c < cols; c++) {
        const v = valores[c % valores.length] ?? 1;
        out.push({ x: (c - cols / 2) * 0.55, z: -r * 0.6, base: 0.4 + v * 0.25, i: out.length });
      }
    return out;
  }, [valores, simples, linhas]);

  useFrame((state, d) => {
    const t = state.clock.elapsedTime;
    const k = 1 - Math.exp(-6 * Math.min(d, 0.05));
    barras.forEach((b) => {
      const m = refs.current[b.i];
      if (!m) return;
      const alvo =
        b.base + Math.sin(t * 0.9 + b.x * 0.8 + b.z * 1.4) * 0.25 + (ativo === b.i ? 0.5 : 0);
      m.scale.y += (alvo - m.scale.y) * k;
      m.position.y = m.scale.y / 2 - 1;
    });
  });

  return (
    <group rotation={[0.35, -0.25, 0]} position={[0.8, 0, 0]}>
      {barras.map((b) => {
        const t = (b.x + 6) / 12;
        const cor = cores[0]!
          .clone()
          .lerp(t < 0.5 ? cores[1]! : cores[2]!, t < 0.5 ? t * 2 : (t - 0.5) * 2);
        return (
          <mesh
            key={b.i}
            ref={(el) => {
              refs.current[b.i] = el;
            }}
            position={[b.x, 0, b.z]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setAtivo(b.i);
            }}
            onPointerOut={() => setAtivo(null)}
          >
            <boxGeometry args={[0.42, 1, 0.42]} />
            <meshPhysicalMaterial
              color={cor}
              transparent
              opacity={ativo === b.i ? 0.95 : 0.6}
              roughness={0.15}
              clearcoat={1}
              emissive={cor}
              emissiveIntensity={ativo === b.i ? 0.45 : 0.08}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export default function CenaPainelInterna({
  simples,
  aoPronto,
  valores,
}: PropsCenaBase & PropsCenaPainel) {
  return (
    <Canvas
      dpr={simples ? 1 : [1, 1.75]}
      camera={{ position: [0, 1.4, 6], fov: 40 }}
      gl={{ antialias: !simples, alpha: true }}
    >
      <LuzEstudio simples={simples} />
      <Barras valores={valores} simples={simples} />
      <SinalPronto aoPronto={aoPronto} />
    </Canvas>
  );
}
