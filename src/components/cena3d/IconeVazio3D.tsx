import { lazy } from "react";
import { Calculator, Folder, FileSearch, Vault, Scale } from "lucide-react";
import { Cena3D } from "./Cena3D";

export type TipoIconeVazio = "calculadora" | "pasta" | "lupa" | "cofre" | "balanca";
const Interno = lazy(() => import("./IconeVazioInterno"));
const icones = {
  calculadora: Calculator,
  pasta: Folder,
  lupa: FileSearch,
  cofre: Vault,
  balanca: Scale,
};
const nomes = {
  calculadora: "calculadora",
  pasta: "pasta",
  lupa: "lupa sobre documento",
  cofre: "cofre",
  balanca: "balança",
};

export function IconeVazio3D({ tipo }: { tipo: TipoIconeVazio }) {
  const Icone = icones[tipo];
  return (
    <Cena3D
      cena={Interno}
      props={{ tipo }}
      rotulo={`Ícone de ${nomes[tipo]}`}
      className="size-24 rounded-2xl"
      estatico={
        <div className="grid size-full place-items-center">
          <Icone className="size-12 text-secondary" strokeWidth={1.25} />
        </div>
      }
    />
  );
}
