import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { CORES, LuzEstudio, SinalPronto } from "./comum";
import type { PropsCenaBase } from "./Cena3D";

/** Cubos de dados chegando de vários pontos e se encaixando em três blocos. */
function Cubos({ simples }: { simples: boolean }) {
  const porBloco = simples ? 9 : 27;
  const cubos = useMemo(() => {
    const out: { origem: THREE.Vector3; destino: THREE.Vector3; atraso: number; bloco: number }[] =
      [];
    for (let b = 0; b < 3; b++)
      for (let i = 0; i < porBloco; i++) {
        const lado = simples ? 3 : 3;
        const x = i % lado,
          y = Math.floor(i / lado) % lado,
          z = Math.floor(i / (lado * lado));
        const a = (b * porBloco + i) * 2.399;
        out.push({
          origem: new THREE.Vector3(Math.cos(a) * 9, Math.sin(a * 1.3) * 5, Math.sin(a) * 6 - 4),
          destino: new THREE.Vector3(
            (b - 1) * 2.6 + (x - 1) * 0.42,
            (y - 1) * 0.42,
            (z - 1) * 0.42,
          ),
          atraso: (i / porBloco) * 2.2 + b * 0.3,
          bloco: b,
        });
      }
    return out;
  }, [porBloco, simples]);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const grupo = useRef<THREE.Group>(null);
  const cores = [CORES.verde, CORES.ceu, CORES.azul];
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    cubos.forEach((c, i) => {
      const m = refs.current[i];
      if (!m) return;
      const p = THREE.MathUtils.smoothstep(t - c.atraso, 0, 1.2);
      m.position.lerpVectors(c.origem, c.destino, p);
      m.rotation.set((1 - p) * 4, (1 - p) * 3, 0);
    });
    if (grupo.current) grupo.current.rotation.y = Math.sin(t * 0.3) * 0.25;
  });
  return (
    <group ref={grupo}>
      {cubos.map((c, i) => (
        <mesh
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <boxGeometry args={[0.36, 0.36, 0.36]} />
          <meshPhysicalMaterial
            color={cores[c.bloco]!}
            transparent
            opacity={0.7}
            roughness={0.1}
            clearcoat={1}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function CenaCalculandoInterna({ simples, aoPronto }: PropsCenaBase) {
  return (
    <Canvas
      dpr={simples ? 1 : [1, 1.75]}
      camera={{ position: [0, 1, 8], fov: 45 }}
      gl={{ antialias: !simples, alpha: true }}
    >
      <LuzEstudio simples={simples} />
      <Cubos simples={simples} />
      <SinalPronto aoPronto={aoPronto} />
    </Canvas>
  );
}
