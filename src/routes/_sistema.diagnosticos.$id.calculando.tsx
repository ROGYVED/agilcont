import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Calculator, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Cena3DCalculando } from "@/components/cena3d";
import { AvisoRevisao, ErroRota, EstadoVazio, StatusDiagnostico } from "@/components/agil";
import { calcularDiagnosticoBanco, obterDiagnosticoBanco } from "@/services";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";
import { meta } from "@/lib/meta";
import { cn } from "@/lib/utils";

const qDiag = (escritorioId: string, id: string) =>
  queryOptions({
    queryKey: ["diagnostico-calculo", escritorioId, id],
    queryFn: () => obterDiagnosticoBanco(escritorioId, id),
  });

export const Route = createFileRoute("/_sistema/diagnosticos/$id/calculando")({
  loader: async ({ context, params }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (!sessao?.atual) throw notFound();
    const diagnostico = await context.queryClient.ensureQueryData(
      qDiag(sessao.atual.escritorioId, params.id),
    );
    if (!diagnostico) throw notFound();
  },
  head: () =>
    meta("Pré-cálculo", "Processamento preliminar do diagnóstico para avaliação interna."),
  errorComponent: ErroRota,
  notFoundComponent: () => (
    <EstadoVazio
      icone="lupa"
      titulo="Diagnóstico não encontrado"
      acao={
        <Button asChild variant="outline">
          <Link to="/diagnosticos">Voltar aos diagnósticos</Link>
        </Button>
      }
    />
  ),
  component: Pagina,
});

function Pagina() {
  const { id } = Route.useParams();
  const { atual } = useSessao();
  const { permissoes } = usePapel();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: diagnostico } = useSuspenseQuery(qDiag(atual.escritorioId, id));
  const calculo = useMutation({
    mutationFn: () => calcularDiagnosticoBanco(atual.escritorioId, id),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["diagnostico-calculo", atual.escritorioId, id] }),
        qc.invalidateQueries({ queryKey: ["diagnostico-coleta", atual.escritorioId, id] }),
        qc.invalidateQueries({ queryKey: ["diagnosticos", atual.escritorioId] }),
        qc.invalidateQueries({ queryKey: ["relatorio-diagnostico-banco", atual.escritorioId, id] }),
      ]);
      navigate({ to: "/diagnosticos/$id/comparacao", params: { id } });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Não foi possível gerar o pré-cálculo.");
    },
  });

  if (!diagnostico) return null;

  return (
    <div className="relative -mx-4 -mt-5 min-h-[calc(100vh-4rem)] overflow-hidden sm:-mx-6 lg:-mx-8">
      <Cena3DCalculando className="absolute inset-0" />
      <div className="relative z-10 flex min-h-[calc(100vh-4rem)] items-end justify-center p-4 sm:items-center">
        <div
          className="vidro w-full max-w-lg space-y-4 rounded-2xl p-5"
          role="status"
          aria-live="polite"
        >
          <div>
            <p className="text-sm text-muted-foreground">
              Diagnóstico · versão {diagnostico.versaoAtual}
            </p>
            <h1 className="text-2xl font-semibold">Pré-cálculo para avaliação</h1>
            <div className="mt-2">
              <StatusDiagnostico status={diagnostico.status} />
            </div>
          </div>
          <AvisoRevisao>
            Esta etapa pode calcular subtotais limitados para MEI, Simples, Lucro Presumido e Lucro
            Real quando houver regras aprovadas e dados suficientes. Nenhum resultado substitui a
            revisão do contador.
          </AvisoRevisao>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="assinatura"
              disabled={!permissoes.podeEditar || calculo.isPending}
              onClick={() => calculo.mutate()}
            >
              {calculo.isPending ? (
                <Loader2 className={cn("animate-spin motion-reduce:animate-none")} />
              ) : (
                <Calculator />
              )}
              {calculo.isPending ? "Processando…" : "Executar pré-cálculo"}
            </Button>
            <Button asChild variant="outline">
              <Link to="/diagnosticos/$id/coleta" params={{ id }}>
                <ArrowLeft />
                Voltar à coleta
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
