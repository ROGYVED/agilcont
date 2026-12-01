import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CartaoVidro,
  ErroRota,
  EstadoVazio,
  ResultadoBadge,
  StatusDiagnostico,
} from "@/components/agil";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { obterRelatorioDiagnosticoBanco, type RelatorioDiagnosticoBanco } from "@/services";
import { qSessao, useSessao } from "@/contexts/papel";
import { meta } from "@/lib/meta";

const qRelatorio = (escritorioId: string, id: string) =>
  queryOptions({
    queryKey: ["relatorio-diagnostico-banco", escritorioId, id],
    queryFn: () => obterRelatorioDiagnosticoBanco(escritorioId, id),
  });

export const Route = createFileRoute("/_sistema/diagnosticos/$id/comparacao")({
  loader: async ({ context, params }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (!sessao?.atual) throw notFound();
    const relatorio = await context.queryClient.ensureQueryData(
      qRelatorio(sessao.atual.escritorioId, params.id),
    );
    if (!relatorio) throw notFound();
  },
  head: () =>
    meta("Comparação preliminar", "Resultados registrados no banco para avaliação do contador."),
  pendingComponent: () => (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-2xl bg-muted" />
      <div className="h-72 animate-pulse rounded-2xl bg-muted" />
    </div>
  ),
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

const nomesRegimes: Record<string, string> = {
  simples: "Simples Nacional",
  mei: "Microempreendedor Individual (MEI)",
  presumido: "Lucro Presumido",
  real: "Lucro Real",
};

const formatarMoeda = (valor: number | null) =>
  valor === null
    ? "—"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

function Pagina() {
  const { id } = Route.useParams();
  const { atual } = useSessao();
  const { data } = useSuspenseQuery(qRelatorio(atual.escritorioId, id));
  if (!data) return null;
  return <Comparacao relatorio={data} />;
}

function Comparacao({ relatorio }: { relatorio: RelatorioDiagnosticoBanco }) {
  const { diagnostico, empresa, comparacoes } = relatorio;
  const tituloRegime = (regime: string) => nomesRegimes[regime] ?? regime;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {empresa.razaoSocial} · versão {diagnostico.versaoAtual}
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">Comparação preliminar</h1>
          <div className="mt-2">
            <StatusDiagnostico status={diagnostico.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/diagnosticos/$id/coleta" params={{ id: diagnostico.id }}>
              <ArrowLeft />
              Coleta
            </Link>
          </Button>
          <Button asChild variant="assinatura">
            <Link to="/diagnosticos/$id/relatorio" params={{ id: diagnostico.id }}>
              <FileText />
              Pré-diagnóstico
            </Link>
          </Button>
        </div>
      </div>

      <CartaoVidro className="space-y-2 border-warning/40">
        <h2 className="font-semibold">Estimativa parcial — revisão profissional necessária</h2>
        <p className="text-sm text-muted-foreground">
          O Simples, o MEI, o Lucro Presumido e o Lucro Real podem exibir apenas estimativas
          limitadas quando houver regras aprovadas e dados suficientes. Tributos locais,
          previdenciários e a transição IBS/CBS não estão integralmente modelados. Nenhum resultado
          recomenda um regime; valide dados e premissas com o contador responsável. Regras aprovadas
          disponíveis: {relatorio.regrasAprovadas}.
        </p>
      </CartaoVidro>

      {relatorio.transicaoIbsCbs && (
        <CartaoVidro className="space-y-2">
          <h2 className="font-semibold">Transição IBS/CBS — teste bruto 2026</h2>
          <p className="text-sm text-muted-foreground">
            Este valor informativo não representa imposto devido, não deve ser somado aos regimes e
            não inclui créditos, compensações ou exceções.
          </p>
          {relatorio.transicaoIbsCbs.totalBrutoTeste === null ? (
            <p className="text-sm">Inconclusivo: faltam regra aprovada e dados conferidos.</p>
          ) : (
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <p>Base informada: {formatarMoeda(relatorio.transicaoIbsCbs.baseTributavel)}</p>
              <p>CBS de teste: {formatarMoeda(relatorio.transicaoIbsCbs.cbsTeste)}</p>
              <p>IBS de teste: {formatarMoeda(relatorio.transicaoIbsCbs.ibsTeste)}</p>
              <p className="font-medium">
                Valor bruto de teste: {formatarMoeda(relatorio.transicaoIbsCbs.totalBrutoTeste)}
              </p>
            </div>
          )}
          {relatorio.transicaoIbsCbs.faltando.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Pendências: {relatorio.transicaoIbsCbs.faltando.join("; ")}
            </p>
          )}
          {relatorio.transicaoIbsCbs.riscos.length > 0 && (
            <p className="text-sm text-muted-foreground">
              Atenção: {relatorio.transicaoIbsCbs.riscos.join("; ")}
            </p>
          )}
        </CartaoVidro>
      )}

      <CartaoVidro>
        <h2 className="mb-3 text-lg font-semibold">Regimes avaliados</h2>
        {comparacoes.length === 0 ? (
          <EstadoVazio
            icone="calculadora"
            titulo="Pré-cálculo ainda não executado"
            descricao="Execute o pré-cálculo para registrar as lacunas e preparar a avaliação do contador."
            acao={
              <Button asChild variant="assinatura">
                <Link to="/diagnosticos/$id/calculando" params={{ id: diagnostico.id }}>
                  Executar pré-cálculo
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Regime</TableHead>
                  <TableHead>Resultado</TableHead>
                  <TableHead>Estimativa mensal (média)</TableHead>
                  <TableHead>Estimativa anualizada</TableHead>
                  <TableHead>Alíquota efetiva</TableHead>
                  <TableHead>Dados faltantes</TableHead>
                  <TableHead>Pontos de atenção</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {comparacoes.map((comparacao) => (
                  <TableRow key={comparacao.regime}>
                    <TableCell className="font-medium">{tituloRegime(comparacao.regime)}</TableCell>
                    <TableCell>
                      <ResultadoBadge
                        resultado={comparacao.resultado as "A" | "B" | "C"}
                        compacto
                      />
                    </TableCell>
                    <TableCell>{formatarMoeda(comparacao.tributosMensais)}</TableCell>
                    <TableCell>{formatarMoeda(comparacao.tributosAnuais)}</TableCell>
                    <TableCell>
                      {comparacao.aliquotaEfetiva === null
                        ? "—"
                        : `${comparacao.aliquotaEfetiva.toLocaleString("pt-BR", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}%`}
                    </TableCell>
                    <TableCell>
                      {comparacao.faltando.length
                        ? comparacao.faltando.join("; ")
                        : "Nenhuma lacuna registrada"}
                    </TableCell>
                    <TableCell>
                      {comparacao.riscos.length
                        ? comparacao.riscos.join("; ")
                        : "Nenhum ponto registrado"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CartaoVidro>

      {relatorio.ultimaAprovacao?.comentario && (
        <CartaoVidro>
          <h2 className="font-semibold">Último comentário de revisão</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {relatorio.ultimaAprovacao.comentario}
          </p>
        </CartaoVidro>
      )}
    </div>
  );
}
