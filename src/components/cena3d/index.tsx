import { lazy } from "react";
import { Cena3D } from "./Cena3D";
import { EstaticoBarras, EstaticoCubos, EstaticoLogin, EstaticoPilares } from "./Estaticos";
import type { PropsCenaComparacao } from "./CenaComparacaoInterna";

const Login = lazy(() => import("./CenaLoginInterna"));
const Painel = lazy(() => import("./CenaPainelInterna"));
const Calculando = lazy(() => import("./CenaCalculandoInterna"));
const Comparacao = lazy(() => import("./CenaComparacaoInterna"));

export function Cena3DLogin({ className }: { className?: string }) {
  return (
    <Cena3D
      cena={Login}
      props={{}}
      estatico={<EstaticoLogin />}
      className={className}
      rotulo="Moedas e documentos em órbita, ilustrando inteligência tributária"
    />
  );
}

export function Cena3DPainel({ valores, className }: { valores: number[]; className?: string }) {
  return (
    <Cena3D
      cena={Painel}
      props={{ valores }}
      estatico={<EstaticoBarras valores={valores} />}
      className={className}
      rotulo="Barras de vidro representando a carteira de empresas"
    />
  );
}

export function Cena3DCalculando({ className }: { className?: string }) {
  return (
    <Cena3D
      cena={Calculando}
      props={{}}
      estatico={<EstaticoCubos />}
      className={className}
      rotulo="Cubos de dados se organizando em três regimes"
    />
  );
}

export function Cena3DComparacao({
  pilares,
  aoClicar,
  className,
}: PropsCenaComparacao & { className?: string }) {
  return (
    <Cena3D
      cena={Comparacao}
      props={{ pilares, aoClicar }}
      estatico={<EstaticoPilares pilares={pilares} />}
      className={className}
      rotulo={`Pilares comparando regimes: ${pilares.map((p) => `${p.rotulo} ${p.resultado}`).join(", ")}`}
    />
  );
}

export type { PilarComparacao } from "./CenaComparacaoInterna";
export { IconeVazio3D } from "./IconeVazio3D";
