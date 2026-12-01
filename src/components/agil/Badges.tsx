import { CheckCircle2, CircleDashed, Ban, Database, User, FileText, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import type {
  Origem,
  Resultado,
  StatusDiagnostico as TStatusDiag,
  StatusRegra as TStatusRegra,
  SituacaoCadastral,
  Regime,
} from "@/mocks";
import { cn } from "@/lib/utils";

type Tom = "verde" | "ambar" | "vermelho" | "azul" | "neutro" | "ceu";
const tons: Record<Tom, string> = {
  verde: "bg-primary-soft text-primary-strong border-primary/30",
  ambar: "bg-warning-soft text-warning-strong border-warning/40",
  vermelho: "bg-destructive-soft text-destructive border-destructive/30",
  azul: "bg-secondary-soft text-secondary border-secondary/30",
  ceu: "bg-secondary-soft text-secondary border-sky/40 border-dashed",
  neutro: "bg-muted text-muted-foreground border-border",
};

export function Selo({
  tom,
  children,
  icone,
  className,
}: {
  tom: Tom;
  children: ReactNode;
  icone?: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tons[tom],
        className,
      )}
    >
      {icone}
      {children}
    </span>
  );
}

const resultados: Record<
  Resultado,
  { tom: Tom; curto: string; longo: string; Icone: typeof CheckCircle2 }
> = {
  A: { tom: "verde", curto: "A", longo: "Melhor regime identificado", Icone: CheckCircle2 },
  B: { tom: "ambar", curto: "B", longo: "Inconclusivo", Icone: CircleDashed },
  C: { tom: "vermelho", curto: "C", longo: "Não elegível", Icone: Ban },
};
export function ResultadoBadge({
  resultado,
  compacto = false,
  prefixo,
}: {
  resultado: Resultado;
  compacto?: boolean;
  prefixo?: string;
}) {
  const r = resultados[resultado];
  return (
    <Selo tom={r.tom} icone={<r.Icone className="size-3.5" strokeWidth={1.75} />}>
      {prefixo ? `${prefixo} ` : ""}
      {compacto ? r.curto : `${r.curto} — ${r.longo}`}
    </Selo>
  );
}

const origens: Record<Origem, { tom: Tom; rotulo: string; Icone: typeof Database }> = {
  base_cnpj: { tom: "azul", rotulo: "Base CNPJ", Icone: Database },
  usuario: { tom: "neutro", rotulo: "Informado pelo usuário", Icone: User },
  documento: { tom: "verde", rotulo: "Documento", Icone: FileText },
  ia: { tom: "ceu", rotulo: "Sugerido pela IA — aguardando confirmação", Icone: Sparkles },
};
export function OrigemBadge({ origem }: { origem: Origem }) {
  const o = origens[origem];
  return (
    <Selo tom={o.tom} icone={<o.Icone className="size-3.5" strokeWidth={1.75} />}>
      {o.rotulo}
    </Selo>
  );
}

const statusDiag: Record<TStatusDiag, { tom: Tom; rotulo: string }> = {
  rascunho: { tom: "neutro", rotulo: "Rascunho" },
  aguardando_dados: { tom: "ambar", rotulo: "Aguardando dados" },
  pronto_calcular: { tom: "azul", rotulo: "Pronto para calcular" },
  calculado: { tom: "ceu", rotulo: "Calculado" },
  em_revisao: { tom: "azul", rotulo: "Em revisão" },
  aprovado: { tom: "verde", rotulo: "Aprovado" },
  rejeitado: { tom: "vermelho", rotulo: "Rejeitado" },
  arquivado: { tom: "neutro", rotulo: "Arquivado" },
};
export const rotuloStatusDiagnostico = (s: TStatusDiag) => statusDiag[s].rotulo;
export function StatusDiagnostico({ status }: { status: TStatusDiag }) {
  const s = statusDiag[status];
  return <Selo tom={s.tom}>{s.rotulo}</Selo>;
}

const statusRegra: Record<TStatusRegra, { tom: Tom; rotulo: string }> = {
  proposta: { tom: "ceu", rotulo: "Proposta" },
  em_revisao: { tom: "ambar", rotulo: "Em revisão" },
  aprovada: { tom: "verde", rotulo: "Aprovada" },
  rejeitada: { tom: "vermelho", rotulo: "Rejeitada" },
  substituida: { tom: "neutro", rotulo: "Substituída" },
};
export const rotuloStatusRegra = (s: TStatusRegra) => statusRegra[s].rotulo;
export function StatusRegra({ status }: { status: TStatusRegra }) {
  const s = statusRegra[status];
  return <Selo tom={s.tom}>{s.rotulo}</Selo>;
}

const situacoes: Record<SituacaoCadastral, { tom: Tom; rotulo: string }> = {
  ativa: { tom: "verde", rotulo: "Ativa" },
  inapta: { tom: "ambar", rotulo: "Inapta" },
  baixada: { tom: "vermelho", rotulo: "Baixada" },
  suspensa: { tom: "ambar", rotulo: "Suspensa" },
  nula: { tom: "vermelho", rotulo: "Nula" },
};
export function SituacaoBadge({ situacao }: { situacao: SituacaoCadastral }) {
  const s = situacoes[situacao];
  return <Selo tom={s.tom}>{s.rotulo}</Selo>;
}

export const rotulosRegime: Record<Regime, string> = {
  simples: "Simples Nacional",
  presumido: "Lucro Presumido",
  real: "Lucro Real",
  mei: "MEI",
  nao_sei: "Não informado",
};
export function RegimeBadge({ regime }: { regime: Regime }) {
  return <Selo tom="azul">{rotulosRegime[regime]}</Selo>;
}
