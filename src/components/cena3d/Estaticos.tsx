/** Imagens estáticas (SVG) usadas com prefers-reduced-motion ou sem WebGL. */
import { marca } from "@/config/marca";
const [g1, g2, g3] = marca.cores.gradiente;

export function EstaticoLogin() {
  return (
    <svg
      viewBox="0 0 600 600"
      className="size-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="el-g" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor={g1} />
          <stop offset=".5" stopColor={g2} />
          <stop offset="1" stopColor={g3} />
        </linearGradient>
      </defs>
      <ellipse
        cx="300"
        cy="300"
        rx="230"
        ry="120"
        fill="none"
        stroke="url(#el-g)"
        strokeOpacity=".35"
        strokeWidth="2"
      />
      <ellipse
        cx="300"
        cy="300"
        rx="160"
        ry="80"
        fill="none"
        stroke="url(#el-g)"
        strokeOpacity=".25"
        strokeWidth="2"
      />
      <circle cx="300" cy="300" r="56" fill="url(#el-g)" opacity=".5" />
      {[
        [110, 280],
        [480, 250],
        [360, 400],
        [220, 190],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="30" fill="url(#el-g)" />
          <text
            y="9"
            textAnchor="middle"
            fontSize="24"
            fontWeight="600"
            fill="white"
            fontFamily="Space Grotesk"
          >
            R$
          </text>
        </g>
      ))}
      {[
        [420, 170],
        [170, 390],
        [500, 380],
      ].map(([x, y], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width="44"
          height="58"
          rx="6"
          fill="white"
          fillOpacity=".75"
          stroke={g3}
          strokeOpacity=".3"
        />
      ))}
    </svg>
  );
}

export function EstaticoBarras({ valores }: { valores: number[] }) {
  const max = Math.max(...valores, 1);
  return (
    <svg
      viewBox="0 0 400 160"
      className="size-full"
      preserveAspectRatio="xMaxYMid meet"
      aria-hidden
    >
      <defs>
        <linearGradient id="eb-g" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={g1} />
          <stop offset=".5" stopColor={g2} />
          <stop offset="1" stopColor={g3} />
        </linearGradient>
      </defs>
      {Array.from({ length: 14 }, (_, i) => {
        const v = valores[i % valores.length] ?? 1;
        const h = 30 + (v / max) * 70 + Math.sin(i) * 15;
        return (
          <rect
            key={i}
            x={170 + i * 16}
            y={150 - h}
            width="11"
            height={h}
            rx="3"
            fill="url(#eb-g)"
            opacity=".55"
          />
        );
      })}
    </svg>
  );
}

export function EstaticoCubos() {
  return (
    <svg viewBox="0 0 600 300" className="size-full" aria-hidden>
      {[0, 1, 2].map((b) => (
        <g key={b} transform={`translate(${130 + b * 170} 110)`}>
          {Array.from({ length: 9 }, (_, i) => (
            <rect
              key={i}
              x={(i % 3) * 28}
              y={Math.floor(i / 3) * 28}
              width="24"
              height="24"
              rx="4"
              fill={[g1, g2, g3][b]}
              opacity=".6"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

export function EstaticoPilares({
  pilares,
}: {
  pilares: { rotulo: string; resultado: "A" | "B" | "C"; altura: number }[];
}) {
  return (
    <svg viewBox="0 0 400 220" className="size-full" aria-hidden>
      {pilares.map((p, i) => {
        const h = Math.max(20, p.altura * 160);
        const x = 70 + i * 100;
        const cor =
          p.resultado === "A" ? "#10B981" : p.resultado === "B" ? marca.cores.aviso : "#94A3B8";
        return (
          <g key={p.rotulo}>
            <rect
              x={x}
              y={200 - h}
              width="60"
              height={h}
              rx="6"
              fill={p.resultado === "B" ? "none" : cor}
              fillOpacity={p.resultado === "C" ? 0.35 : 0.75}
              stroke={cor}
              strokeDasharray={p.resultado === "B" ? "6 4" : undefined}
              strokeWidth="2"
            />
          </g>
        );
      })}
    </svg>
  );
}
