import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { CORES, LuzEstudio, SinalPronto } from "./comum";
import type { PropsCenaBase } from "./Cena3D";

function texturaMoeda() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, CORES.verde);
  grad.addColorStop(0.5, CORES.ceu);
  grad.addColorStop(1, CORES.azul);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(255,255,255,.7)";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(128, 128, 104, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = "white";
  g.font = "600 96px 'Space Grotesk', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("R$", 128, 136);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function texturaDocumento() {
  const c = document.createElement("canvas");
  c.width = 192;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.fillRect(0, 0, 192, 256);
  g.fillStyle = CORES.azul;
  g.fillRect(20, 24, 90, 12);
  g.fillStyle = "rgba(15,23,42,.25)";
  for (let i = 0; i < 8; i++) g.fillRect(20, 56 + i * 20, 152 - (i % 3) * 30, 6);
  g.fillStyle = CORES.verde;
  g.fillRect(20, 220, 60, 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Orbita({ simples }: { simples: boolean }) {
  const grupo = useRef<THREE.Group>(null);
  const moeda = useMemo(texturaMoeda, []);
  const doc = useMemo(texturaDocumento, []);
  const itens = useMemo(() => {
    const n = simples ? 7 : 12;
    return Array.from({ length: n }, (_, i) => ({
      tipo: i % 2 === 0 ? "moeda" : "doc",
      raio: 1.8 + (i % 3) * 0.75,
      ang: (i / n) * Math.PI * 2,
      alt: Math.sin(i * 1.7) * 0.9,
      vel: 0.12 + (i % 4) * 0.03,
    }));
  }, [simples]);
  const refs = useRef<(THREE.Object3D | null)[]>([]);

  useFrame((state, d) => {
    const dt = Math.min(d, 0.05);
    const t = state.clock.elapsedTime;
    itens.forEach((it, i) => {
      const o = refs.current[i];
      if (!o) return;
      const a = it.ang + t * it.vel;
      o.position.set(
        Math.cos(a) * it.raio,
        it.alt + Math.sin(t * 0.6 + i) * 0.15,
        Math.sin(a) * it.raio * 0.55,
      );
      o.rotation.y += dt * (it.tipo === "moeda" ? 0.9 : 0.3);
    });
    if (grupo.current) {
      // Paralaxe e leve rotação com o mouse.
      const k = 1 - Math.exp(-3 * dt);
      grupo.current.rotation.y += (state.pointer.x * 0.35 - grupo.current.rotation.y) * k;
      grupo.current.rotation.x += (-state.pointer.y * 0.2 + 0.15 - grupo.current.rotation.x) * k;
      grupo.current.position.x += (state.pointer.x * 0.3 - grupo.current.position.x) * k;
    }
  });

  return (
    <group ref={grupo}>
      <mesh>
        <icosahedronGeometry args={[0.7, simples ? 1 : 3]} />
        <meshPhysicalMaterial
          color={CORES.ceu}
          roughness={0.1}
          metalness={0.1}
          transparent
          opacity={0.55}
          clearcoat={1}
        />
      </mesh>
      {itens.map((it, i) =>
        it.tipo === "moeda" ? (
          <mesh
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            rotation-x={Math.PI / 2}
          >
            <cylinderGeometry args={[0.38, 0.38, 0.07, simples ? 24 : 48]} />
            <meshStandardMaterial
              attach="material-0"
              color={CORES.verde}
              metalness={0.6}
              roughness={0.25}
            />
            <meshStandardMaterial attach="material-1" map={moeda} metalness={0.3} roughness={0.3} />
            <meshStandardMaterial attach="material-2" map={moeda} metalness={0.3} roughness={0.3} />
          </mesh>
        ) : (
          <mesh
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
          >
            <boxGeometry args={[0.6, 0.8, 0.02]} />
            <meshPhysicalMaterial
              map={doc}
              transparent
              opacity={0.75}
              roughness={0.15}
              clearcoat={1}
            />
          </mesh>
        ),
      )}
    </group>
  );
}

function Particulas({ simples }: { simples: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const n = simples ? 150 : 500;
    const pos = new Float32Array(n * 3);
    const cor = new Float32Array(n * 3);
    const paleta = [
      new THREE.Color(CORES.verde),
      new THREE.Color(CORES.ceu),
      new THREE.Color(CORES.azul),
    ];
    for (let i = 0; i < n; i++) {
      const r = 2 + ((i * 7919) % 1000) / 250;
      const a = i * 2.39996;
      pos.set(
        [Math.cos(a) * r, (((i * 104729) % 1000) / 1000 - 0.5) * 5, Math.sin(a) * r * 0.6 - 1],
        i * 3,
      );
      const c = paleta[i % 3]!;
      cor.set([c.r, c.g, c.b], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(cor, 3));
    return g;
  }, [simples]);
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += Math.min(d, 0.05) * 0.04;
  });
  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        size={0.05}
        vertexColors
        transparent
        opacity={0.85}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

export default function CenaLoginInterna({ simples, aoPronto }: PropsCenaBase) {
  return (
    <Canvas
      dpr={simples ? 1 : [1, 1.75]}
      camera={{ position: [0, -1.1, 7], fov: 45 }}
      gl={{ antialias: !simples, alpha: true }}
    >
      <LuzEstudio simples={simples} />
      <Orbita simples={simples} />
      <Particulas simples={simples} />
      <SinalPronto aoPronto={aoPronto} />
    </Canvas>
  );
}
