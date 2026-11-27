import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Circle } from "lucide-react";
import { Cena3DCalculando } from "@/components/cena3d";
import { AvisoRevisao } from "@/components/agil";
import { meta } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_sistema/diagnosticos/$id/calculando")({
  head: () => meta("Calculando", "Cálculo do diagnóstico em andamento."),
  component: Pagina,
});

const etapas = [
  "Organizando os dados confirmados",
  "Aplicando as regras de cada regime",
  "Comparando Simples, Presumido e Real",
];
const DURACAO_MS = 4000;

function Pagina() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [atual, setAtual] = useState(0);
  useEffect(() => {
    const passo = DURACAO_MS / etapas.length;
    const ts = etapas.map((_, i) => setTimeout(() => setAtual(i + 1), passo * (i + 1)));
    const fim = setTimeout(
      () => navigate({ to: "/diagnosticos/$id/comparacao", params: { id }, replace: true }),
      DURACAO_MS + 300,
    );
    return () => {
      ts.forEach(clearTimeout);
      clearTimeout(fim);
    };
  }, [id, navigate]);

  return (
    <div className="relative -mx-4 -mt-5 min-h-[calc(100vh-4rem)] overflow-hidden sm:-mx-6 lg:-mx-8">
      <Cena3DCalculando className="absolute inset-0" />
      <div className="relative z-10 flex min-h-[calc(100vh-4rem)] items-end justify-center p-4 sm:items-center">
        <div
          className="vidro w-full max-w-md space-y-4 rounded-2xl p-5"
          role="status"
          aria-live="polite"
        >
          <h1 className="text-2xl font-semibold">Calculando o diagnóstico</h1>
          <ol className="space-y-2">
            {etapas.map((e, i) => (
              <li
                key={e}
                className={cn(
                  "flex items-center gap-2 text-sm",
                  i < atual
                    ? "text-primary-strong"
                    : i === atual
                      ? "font-medium text-foreground"
                      : "text-muted-foreground",
                )}
              >
                {i < atual ? (
                  <CheckCircle2 className="size-4" />
                ) : i === atual ? (
                  <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
                ) : (
                  <Circle className="size-4" />
                )}
                {e}
              </li>
            ))}
          </ol>
          <AvisoRevisao />
        </div>
      </div>
    </div>
  );
}
