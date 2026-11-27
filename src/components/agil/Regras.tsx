import { Sparkles, User } from "lucide-react";
import { Selo } from "./Badges";
import type { Regra } from "@/mocks";
import { formatarData } from "@/lib/formatos";

export const vigencia = (r: Pick<Regra, "vigenciaInicio" | "vigenciaFim">) =>
  `${formatarData(r.vigenciaInicio)} – ${r.vigenciaFim ? formatarData(r.vigenciaFim) : "atual"}`;

export function PropostaPor({ r }: { r: Pick<Regra, "propostaPor" | "propostaPorNome"> }) {
  return r.propostaPor === "ia" ? (
    <Selo tom="ceu" icone={<Sparkles className="size-3.5" />}>
      IA
    </Selo>
  ) : (
    <Selo tom="neutro" icone={<User className="size-3.5" />}>
      {r.propostaPorNome}
    </Selo>
  );
}
