import type { ReactNode } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { IconeVazio3D, type TipoIconeVazio } from "@/components/cena3d/IconeVazio3D";

export function EstadoVazio({
  icone = "pasta",
  titulo,
  descricao,
  acao,
}: {
  icone?: TipoIconeVazio;
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed bg-background-soft px-6 py-10 text-center">
      <IconeVazio3D tipo={icone} />
      <h3 className="text-lg font-semibold">{titulo}</h3>
      {descricao && <p className="max-w-sm text-sm text-muted-foreground">{descricao}</p>}
      {acao}
    </div>
  );
}

export function EstadoErro({
  mensagem = "Não foi possível carregar as informações.",
  onTentar,
}: {
  mensagem?: string;
  onTentar?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive-soft px-6 py-10 text-center"
    >
      <AlertTriangle className="size-8 text-destructive" strokeWidth={1.5} />
      <p className="font-medium">{mensagem}</p>
      {onTentar && (
        <Button variant="outline" onClick={onTentar}>
          <RotateCw className="size-4" />
          Tentar de novo
        </Button>
      )}
    </div>
  );
}

export function EsqueletoCartoes({ n = 4 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: n }, (_, i) => (
        <Skeleton key={i} className="h-28 rounded-2xl" />
      ))}
    </div>
  );
}

export function EsqueletoLista({ n = 5 }: { n?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: n }, (_, i) => (
        <Skeleton key={i} className="h-12 rounded-xl" />
      ))}
    </div>
  );
}
