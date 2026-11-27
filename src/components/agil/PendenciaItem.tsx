import { useState } from "react";
import { HelpCircle, Paperclip, XCircle, CheckCircle2 } from "lucide-react";
import type { Pendencia } from "@/mocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Selo } from "./Badges";
import { cn } from "@/lib/utils";

export function PendenciaItem({
  pendencia,
  podeEditar = true,
  aoMudar,
}: {
  pendencia: Pendencia;
  podeEditar?: boolean;
  aoMudar?: (estado: Pendencia["estado"]) => void;
}) {
  const [estado, setEstadoLocal] = useState(pendencia.estado);
  const setEstado = (e: Pendencia["estado"]) => {
    setEstadoLocal(e);
    aoMudar?.(e);
  };
  const [respondendo, setRespondendo] = useState(false);
  const [resposta, setResposta] = useState("");
  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-4 transition-colors",
        estado === "ausente" && "border-warning/50 bg-warning-soft/60",
        estado === "respondida" && "border-primary/40",
      )}
    >
      <div className="flex items-start gap-2">
        <HelpCircle className="mt-0.5 size-4 shrink-0 text-secondary" strokeWidth={1.75} />
        <div className="flex-1 space-y-1">
          <p className="font-medium">{pendencia.pergunta}</p>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Por que é necessário: </span>
            {pendencia.porque}
          </p>
          <div className="flex flex-wrap gap-1 pt-1">
            {pendencia.regimes.map((r) => (
              <Selo key={r} tom="neutro">
                {r}
              </Selo>
            ))}
          </div>
        </div>
      </div>
      {estado === "ausente" && (
        <p className="mt-3 rounded-lg border border-warning/40 bg-background/70 p-2 text-sm text-warning-strong">
          <span className="font-medium">Impacto: </span>
          {pendencia.impacto}
        </p>
      )}
      {estado === "respondida" && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-primary-strong">
          <CheckCircle2 className="size-4" /> Resposta registrada: {resposta}
        </p>
      )}
      {respondendo && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (resposta.trim()) {
              setEstado("respondida");
              setRespondendo(false);
            }
          }}
        >
          <Input
            autoFocus
            value={resposta}
            onChange={(e) => setResposta(e.target.value)}
            placeholder="Digite a resposta"
            aria-label="Resposta"
          />
          <Button type="submit" size="sm">
            Salvar
          </Button>
        </form>
      )}
      {podeEditar && !respondendo && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setRespondendo(true)}>
            Responder
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setEstado("ausente")}>
            <XCircle className="size-4" />
            Não tenho essa informação
          </Button>
          <Button size="sm" variant="ghost">
            <Paperclip className="size-4" />
            Anexar documento
          </Button>
        </div>
      )}
    </div>
  );
}
