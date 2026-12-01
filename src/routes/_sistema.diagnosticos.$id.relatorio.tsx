import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  BarraRevisao,
  CNPJ,
  CartaoVidro,
  ErroRota,
  EstadoVazio,
  ResultadoBadge,
  StatusDiagnostico,
  ValorMonetario,
} from "@/components/agil";
import {
  aprovarDiagnosticoBanco,
  obterRelatorioDiagnosticoBanco,
  type RelatorioDiagnosticoBanco,
} from "@/services";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";
import { gerarPDFDiagnostico } from "@/lib/pdf-diagnostico";
import { meta } from "@/lib/meta";

const qRelatorio = (escritorioId: string, id: string) =>
  queryOptions({
    queryKey: ["relatorio-diagnostico-banco", escritorioId, id],
    queryFn: () => obterRelatorioDiagnosticoBanco(escritorioId, id),
  });

export const Route = createFileRoute("/_sistema/diagnosticos/$id/relatorio")({
  loader: async ({ context, params }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (!sessao?.atual) throw notFound();
    const relatorio = await context.queryClient.ensureQueryData(
      qRelatorio(sessao.atual.escritorioId, params.id),
    );
    if (!relatorio) throw notFound();
  },
  head: () =>
    meta("Pré-diagnóstico", "Relatório preliminar real para avaliação interna do contador."),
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

const nomeRegime: Record<string, string> = {
  simples: "Simples Nacional",
  mei: "Microempreendedor Individual (MEI)",
  presumido: "Lucro Presumido",
  real: "Lucro Real",
};

const formatarTaxa = (valor: number | null) =>
  valor === null
    ? "—"
    : `${valor.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}%`;

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

function Pagina() {
  const { id } = Route.useParams();
  const { atual } = useSessao();
  const { data } = useSuspenseQuery(qRelatorio(atual.escritorioId, id));
  if (!data) return null;
  return <Relatorio relatorio={data} />;
}

function Relatorio({ relatorio }: { relatorio: RelatorioDiagnosticoBanco }) {
  const qc = useQueryClient();
  const { permissoes } = usePapel();
  const { userId } = useSessao();
  const { diagnostico, empresa, dados } = relatorio;
  const valorDoCampo = (campo: string) =>
    dados.reduce<unknown>((valor, dado) => (dado.campo === campo ? dado.valor : valor), undefined);
  const faturamento = valorDoCampo("faturamento12m");
  const periodo = valorDoCampo("periodoApuracao");
  const transicaoIbsCbs = relatorio.transicaoIbsCbs;
  const pendencias = [...new Set(relatorio.comparacoes.flatMap((item) => item.faltando))];
  const podeAprovar =
    relatorio.regrasAprovadas > 0 &&
    relatorio.comparacoes.length > 0 &&
    relatorio.comparacoes.every((item) => item.resultado !== "B");

  async function revisar(acao: "aprovar" | "ajustes" | "rejeitar", comentario: string) {
    try {
      await aprovarDiagnosticoBanco(
        diagnostico.escritorioId,
        diagnostico.id,
        diagnostico.versaoAtual,
        userId,
        acao,
        comentario,
      );
      await qc.invalidateQueries({
        queryKey: ["relatorio-diagnostico-banco", diagnostico.escritorioId, diagnostico.id],
      });
      toast.success(
        acao === "aprovar"
          ? "Pré-diagnóstico aprovado para avaliação interna."
          : acao === "ajustes"
            ? "Ajustes registrados."
            : "Pré-diagnóstico rejeitado.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível registrar a revisão.");
      throw error;
    }
  }

  function baixarPdf() {
    gerarPDFDiagnostico({
      titulo: "Pré-diagnóstico tributário — avaliação interna",
      empresa: empresa.razaoSocial,
      cnpj: empresa.cnpj,
      versao: diagnostico.versaoAtual,
      status: diagnostico.status,
      premissas: [
        ...relatorio.premissas,
        `Faturamento informado: ${typeof faturamento === "number" ? faturamento : "não informado"}`,
        `Período informado: ${typeof periodo === "string" ? periodo : "não informado"}`,
        ...(transicaoIbsCbs?.totalBrutoTeste === null ||
        transicaoIbsCbs?.totalBrutoTeste === undefined
          ? []
          : [
              `Valor bruto informativo do teste IBS/CBS 2026: ${formatarMoeda(transicaoIbsCbs.totalBrutoTeste)}; não representa imposto devido.`,
            ]),
      ],
      limitacoes: [
        ...relatorio.limitacoes,
        ...(transicaoIbsCbs?.riscos ?? []),
        ...(transicaoIbsCbs?.faltando ?? []),
        "Documento preliminar destinado à avaliação do contador responsável.",
        "Não constitui conclusão nem recomendação tributária.",
      ],
      memoria: [...relatorio.memoria, ...(transicaoIbsCbs?.memoria ?? [])],
      resultados: relatorio.comparacoes.map((item) => ({
        regime: item.regime,
        resultado: item.resultado as "A" | "B" | "C",
        ...(item.tributosMensais === null ? {} : { tributosMensais: item.tributosMensais }),
        ...(item.tributosAnuais === null ? {} : { tributosAnuais: item.tributosAnuais }),
        ...(item.aliquotaEfetiva === null ? {} : { aliquotaEfetiva: item.aliquotaEfetiva }),
        ...(item.faltando.length ? { faltando: item.faltando } : {}),
      })),
    });
    toast.success("PDF preliminar gerado para avaliação interna.");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {empresa.razaoSocial} · versão {diagnostico.versaoAtual}
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">Pré-diagnóstico</h1>
          <div className="mt-2">
            <StatusDiagnostico status={diagnostico.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link to="/diagnosticos/$id/comparacao" params={{ id: diagnostico.id }}>
              <ArrowLeft />
              Comparação
            </Link>
          </Button>
          <Button variant="assinatura" onClick={baixarPdf} disabled={!relatorio.comparacoes.length}>
            <Download />
            Baixar relatório preliminar
          </Button>
        </div>
      </div>

      <CartaoVidro className="space-y-2 border-warning/40">
        <h2 className="font-semibold">Uso interno — estimativa parcial</h2>
        <p className="text-sm text-muted-foreground">
          Os regimes podem exibir apenas estimativas limitadas quando houver regras aprovadas e
          dados suficientes. Tributos locais, previdenciários e a transição IBS/CBS não estão
          integralmente modelados; não há recomendação automática. Todo resultado exige revisão do
          contador responsável. Regras aprovadas disponíveis: {relatorio.regrasAprovadas}.
          {relatorio.regrasPropostas > 0
            ? ` Regras aguardando revisão: ${relatorio.regrasPropostas}.`
            : ""}
        </p>
      </CartaoVidro>

      {permissoes.podeAprovar &&
      podeAprovar &&
      diagnostico.status !== "aprovado" &&
      diagnostico.status !== "rejeitado" ? (
        <BarraRevisao titulo="Avaliação do contador responsável" aoConfirmar={revisar} />
      ) : permissoes.podeAprovar ? (
        <p className="rounded-xl border bg-muted/40 p-3 text-sm text-muted-foreground">
          A aprovação final está bloqueada enquanto houver regimes inconclusivos ou regras fiscais
          sem validação.
        </p>
      ) : null}

      <CartaoVidro className="grid gap-3 text-sm sm:grid-cols-2">
        <p>
          <span className="text-muted-foreground">CNPJ: </span>
          <CNPJ valor={empresa.cnpj} />
        </p>
        <p>
          <span className="text-muted-foreground">Situação cadastral: </span>
          {empresa.situacao}
        </p>
        <p>
          <span className="text-muted-foreground">Faturamento declarado: </span>
          <ValorMonetario valor={typeof faturamento === "number" ? faturamento : undefined} />
        </p>
        <p>
          <span className="text-muted-foreground">Período informado: </span>
          {typeof periodo === "string" ? periodo : "Não informado"}
        </p>
        <p>
          <span className="text-muted-foreground">CNAE principal: </span>
          {empresa.cnaePrincipal || "Não informado"}
        </p>
        <p>
          <span className="text-muted-foreground">Regime atual declarado: </span>
          {String(dados.find((dado) => dado.campo === "regimeAtual")?.valor ?? "Não informado")}
        </p>
      </CartaoVidro>

      <CartaoVidro>
        <h2 className="mb-3 text-lg font-semibold">Resultados disponíveis por regime</h2>
        {relatorio.comparacoes.length ? (
          <ul className="space-y-3">
            {relatorio.comparacoes.map((item) => (
              <li key={item.regime} className="rounded-xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-medium">{nomeRegime[item.regime] ?? item.regime}</h3>
                  <ResultadoBadge resultado={item.resultado as "A" | "B" | "C"} compacto />
                </div>
                {item.faltando.length > 0 && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Dados faltantes: {item.faltando.join("; ")}
                  </p>
                )}
                {item.tributosAnuais !== null && (
                  <p className="mt-2 text-sm">
                    Estimativa: <ValorMonetario valor={item.tributosAnuais} /> ao ano
                    {item.tributosMensais === null
                      ? ""
                      : ` · ${new Intl.NumberFormat("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        }).format(item.tributosMensais)} por mês (média)`}
                    {item.aliquotaEfetiva === null
                      ? ""
                      : ` · ${formatarTaxa(item.aliquotaEfetiva)}`}
                  </p>
                )}
                {item.riscos.length > 0 && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Pontos de atenção: {item.riscos.join("; ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            O pré-cálculo ainda não foi registrado. Acesse a coleta para executá-lo.
          </p>
        )}
      </CartaoVidro>

      {relatorio.memoria.length > 0 && (
        <CartaoVidro>
          <h2 className="font-semibold">Memória do cálculo</h2>
          <ul className="mt-3 space-y-3">
            {relatorio.memoria.map((etapa, indice) => (
              <li key={`${etapa.regra}-${indice}`} className="rounded-xl border p-3 text-sm">
                <p className="font-medium">{etapa.etapa}</p>
                <p className="mt-1 text-muted-foreground">{etapa.descricao}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {etapa.regra} · {etapa.referencia}
                </p>
              </li>
            ))}
          </ul>
        </CartaoVidro>
      )}

      {relatorio.premissas.length > 0 && (
        <CartaoVidro>
          <h2 className="font-semibold">Premissas e limitações</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {[...relatorio.premissas, ...relatorio.limitacoes].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </CartaoVidro>
      )}

      <CartaoVidro>
        <h2 className="font-semibold">Pendências para avaliação</h2>
        {pendencias.length ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {pendencias.map((pendencia) => (
              <li key={pendencia}>{pendencia}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Não há pendências automáticas registradas; valide os dados e as fontes antes de
            concluir.
          </p>
        )}
        {relatorio.ultimaAprovacao?.comentario && (
          <p className="mt-3 border-t pt-3 text-sm">
            Último comentário: {relatorio.ultimaAprovacao.comentario}
          </p>
        )}
      </CartaoVidro>
    </div>
  );
}
