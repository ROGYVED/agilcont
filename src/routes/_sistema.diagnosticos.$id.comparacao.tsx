import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, FileText, Store } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Assistente,
  AvisoRevisao,
  CartaoVidro,
  ErroRota,
  EstadoVazio,
  EsqueletoCartoes,
  Percentual,
  ResultadoBadge,
  Selo,
  StatusDiagnostico,
  ValorMonetario,
} from "@/components/agil";
import { Cena3DComparacao, type PilarComparacao } from "@/components/cena3d";
import { obterDiagnostico, obterEmpresaSync } from "@/services";
import type { Diagnostico, ResultadoRegime } from "@/services";
import { usePapel } from "@/contexts/papel";
import { formatarMoeda } from "@/lib/formatos";
import { meta } from "@/lib/meta";
import { cn } from "@/lib/utils";

const qDiag = (id: string) =>
  queryOptions({ queryKey: ["diagnostico", id], queryFn: () => obterDiagnostico(id) });

export const Route = createFileRoute("/_sistema/diagnosticos/$id/comparacao")({
  loader: async ({ context, params }) => {
    const d = await context.queryClient.ensureQueryData(qDiag(params.id));
    if (!d) throw notFound();
  },
  head: () => meta("Comparação de regimes", "Comparação estimada entre Simples, Presumido e Real."),
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-24 rounded-2xl" />
      <Skeleton className="h-72 rounded-2xl" />
      <EsqueletoCartoes n={3} />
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

const nomes: Record<ResultadoRegime["regime"], string> = {
  simples: "Simples Nacional",
  presumido: "Lucro Presumido",
  real: "Lucro Real",
};
const CORES_LINHA = {
  simples: "var(--color-primary)",
  presumido: "var(--color-secondary)",
  real: "var(--color-warning)",
};

function Pagina() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(qDiag(id));
  if (!data) return null;
  return <Comparacao d={data} />;
}

function Comparacao({ d }: { d: Diagnostico }) {
  const { permissoes } = usePapel();
  const empresa = obterEmpresaSync(d.empresaId);
  const voltar = (
    <Button asChild variant="ghost">
      <Link to="/diagnosticos/$id/coleta" params={{ id: d.id }}>
        <ArrowLeft />
        Voltar à coleta
      </Link>
    </Button>
  );

  if (d.resultados.length === 0) {
    return (
      <EstadoVazio
        icone="balanca"
        titulo="Ainda não há resultados"
        descricao="Conclua a coleta de dados e calcule para ver a comparação."
        acao={
          <Button asChild variant="outline">
            <Link to="/diagnosticos/$id/coleta" params={{ id: d.id }}>
              Ir para a coleta
            </Link>
          </Button>
        }
      />
    );
  }

  const maxTrib = Math.max(1, ...d.resultados.map((r) => r.tributosAnuais ?? 0));
  const pilares: PilarComparacao[] = d.resultados.map((r) => ({
    id: r.regime,
    rotulo: nomes[r.regime],
    resultado: r.resultado,
    altura: r.resultado === "C" ? 0.25 : r.tributosAnuais ? r.tributosAnuais / maxTrib : 0.5,
  }));
  const irPara = (regime: string) =>
    document
      .getElementById(`regime-${regime}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {empresa?.razaoSocial ?? "Empresa"} · versão {d.versao} · regras {d.versaoRegras}
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">Comparação de regimes</h1>
          <div className="mt-2">
            <StatusDiagnostico status={d.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Assistente />
          <Button asChild variant="assinatura">
            <Link to="/diagnosticos/$id/relatorio" params={{ id: d.id }}>
              <FileText />
              Gerar relatório
            </Link>
          </Button>
          {voltar}
        </div>
      </div>
      <AvisoRevisao />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="relative h-64 overflow-hidden rounded-2xl border sm:h-80">
          <Cena3DComparacao pilares={pilares} aoClicar={irPara} className="absolute inset-0" />
        </div>
        <CartaoVidro className="overflow-x-auto">
          <h2 className="mb-2 font-semibold">Resumo da comparação</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Regime</TableHead>
                <TableHead>Resultado</TableHead>
                <TableHead className="text-right">Tributos/ano</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d.resultados.map((r) => (
                <TableRow
                  key={r.regime}
                  className="cursor-pointer"
                  onClick={() => irPara(r.regime)}
                >
                  <TableCell className="font-medium">{nomes[r.regime]}</TableCell>
                  <TableCell>
                    <ResultadoBadge resultado={r.resultado} compacto />
                  </TableCell>
                  <TableCell className="text-right">
                    {r.resultado === "C" ? (
                      <span className="text-muted-foreground">Não elegível</span>
                    ) : (
                      <ValorMonetario valor={r.tributosAnuais} />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-2 text-xs text-muted-foreground">
            Clique num pilar ou numa linha para ver o detalhe do regime.
          </p>
        </CartaoVidro>
      </div>

      <section aria-label="Resultados por regime" className="grid gap-4 lg:grid-cols-3">
        {d.resultados.map((r) => (
          <CartaoRegime key={r.regime} r={r} />
        ))}
      </section>

      <CartaoVidro>
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted">
            <Store className="size-5 text-muted-foreground" />
          </div>
          <div>
            <h2 className="font-semibold">MEI (avaliado à parte)</h2>
            <p className="mt-1 text-sm">
              {d.mei.possivel
                ? "Enquadramento como MEI possível."
                : "Enquadramento como MEI não é possível."}
            </p>
            <p className="text-sm text-muted-foreground">{d.mei.motivo}</p>
          </div>
        </div>
      </CartaoVidro>

      <CartaoVidro>
        <h2 className="mb-1 font-semibold">Sensibilidade ao crescimento do faturamento</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Tributos anuais estimados em cada cenário.
        </p>
        {d.sensibilidade.length === 0 ? (
          <EstadoVazio
            icone="calculadora"
            titulo="Sensibilidade indisponível"
            descricao="Dados insuficientes para concluir a simulação de crescimento."
          />
        ) : (
          <>
            <div
              className="h-64"
              role="img"
              aria-label="Gráfico de linhas dos tributos anuais por cenário de crescimento"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={d.sensibilidade} margin={{ left: 8, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="cenario" tick={{ fontSize: 12 }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    width={70}
                    tickFormatter={(v: number) => `${(v / 1000).toLocaleString("pt-BR")} mil`}
                  />
                  <Tooltip formatter={(v: number) => formatarMoeda(v)} />
                  <Legend />
                  {(["simples", "presumido", "real"] as const).map((k) => (
                    <Line
                      key={k}
                      type="monotone"
                      dataKey={k}
                      name={nomes[k]}
                      stroke={CORES_LINHA[k]}
                      strokeWidth={2}
                      connectNulls={false}
                      dot
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cenário</TableHead>
                    {(["simples", "presumido", "real"] as const).map((k) => (
                      <TableHead key={k} className="text-right">
                        {nomes[k]}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {d.sensibilidade.map((s) => (
                    <TableRow key={s.cenario}>
                      <TableCell>{s.cenario}</TableCell>
                      {(["simples", "presumido", "real"] as const).map((k) => (
                        <TableCell key={k} className="text-right">
                          {s[k] == null ? (
                            <span className="text-muted-foreground">Não calculado</span>
                          ) : (
                            <ValorMonetario valor={s[k]} />
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CartaoVidro>

      {permissoes.verRegularizacao && d.exposicao && (
        <section
          className="rounded-2xl border-2 border-warning bg-warning-soft/50 p-5"
          aria-label="Cenário de exposição e regularização"
        >
          <h2 className="flex items-center gap-2 font-semibold text-warning-strong">
            <AlertTriangle className="size-5" />
            Cenário de exposição e regularização
          </h2>
          <p className="mt-1 text-sm">{d.exposicao.observacao}</p>
          {d.faturamentoNaoDeclarado != null && (
            <p className="mt-2 text-sm">
              Faturamento não declarado considerado:{" "}
              <ValorMonetario valor={d.faturamentoNaoDeclarado} className="font-medium" />
            </p>
          )}
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              ["Tributos estimados", d.exposicao.tributosEstimados],
              ["Multa estimada", d.exposicao.multaEstimada],
              ["Juros estimados", d.exposicao.jurosEstimados],
            ].map(([r, v]) => (
              <div key={r as string} className="rounded-xl bg-background/80 p-3">
                <dt className="text-xs text-muted-foreground">{r}</dt>
                <dd className="font-display text-lg font-semibold">
                  <ValorMonetario valor={v as number} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            Cenário estimado, separado do faturamento declarado, sujeito à revisão do contador.
          </p>
        </section>
      )}

      <Accordion type="multiple" className="vidro rounded-2xl px-5">
        <AccordionItem value="premissas">
          <AccordionTrigger>Premissas e limitações</AccordionTrigger>
          <AccordionContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-1 font-medium">Premissas</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {d.premissas.length ? (
                  d.premissas.map((p) => <li key={p}>{p}</li>)
                ) : (
                  <li className="text-warning-strong">Pendente</li>
                )}
              </ul>
            </div>
            <div>
              <h3 className="mb-1 font-medium">Limitações</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {d.limitacoes.length ? (
                  d.limitacoes.map((p) => <li key={p}>{p}</li>)
                ) : (
                  <li className="text-warning-strong">Pendente</li>
                )}
              </ul>
            </div>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="memoria" className="border-b-0">
          <AccordionTrigger>Memória de cálculo</AccordionTrigger>
          <AccordionContent>
            {d.memoria.length === 0 ? (
              <p className="text-sm text-warning-strong">Memória de cálculo pendente.</p>
            ) : (
              <ol className="space-y-3">
                {d.memoria.map((m) => (
                  <li key={m.etapa} className="rounded-xl border bg-background p-3 text-sm">
                    <p className="font-medium">{m.etapa}</p>
                    <p className="text-muted-foreground">{m.descricao}</p>
                    <p className="mt-1 flex flex-wrap gap-2 text-xs">
                      <Selo tom="azul">{m.regra}</Selo>
                      <span className="text-muted-foreground">{m.referencia}</span>
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <div className="flex flex-wrap justify-end gap-2">
        {voltar}
        <Assistente />
        <Button asChild variant="assinatura">
          <Link to="/diagnosticos/$id/relatorio" params={{ id: d.id }}>
            <FileText />
            Gerar relatório
          </Link>
        </Button>
      </div>
    </div>
  );
}

function CartaoRegime({ r }: { r: ResultadoRegime }) {
  const indicadores = [
    { rotulo: "Tributos mensais", el: <ValorMonetario valor={r.tributosMensais} /> },
    { rotulo: "Tributos anuais", el: <ValorMonetario valor={r.tributosAnuais} /> },
    { rotulo: "Alíquota efetiva", el: <Percentual valor={r.aliquotaEfetiva} /> },
    { rotulo: "Custo de conformidade", el: <ValorMonetario valor={r.custoConformidade} /> },
    { rotulo: "Resultado líquido", el: <ValorMonetario valor={r.resultadoLiquido} /> },
  ];
  return (
    <div
      id={`regime-${r.regime}`}
      className={cn("scroll-mt-24 rounded-2xl", r.resultado === "C" && "opacity-90")}
    >
      <CartaoVidro
        className={cn("h-full space-y-3", r.resultado === "A" && "ring-2 ring-primary/40")}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{nomes[r.regime]}</h2>
          <ResultadoBadge resultado={r.resultado} />
        </div>
        {r.resultado === "C" ? (
          <p className="text-sm">
            <span className="font-medium">Regime não elegível: </span>
            {r.motivo}
          </p>
        ) : (
          <dl className="grid grid-cols-2 gap-2">
            {indicadores.map((i) => (
              <div key={i.rotulo} className="rounded-lg bg-background-soft p-2">
                <dt className="text-xs text-muted-foreground">{i.rotulo}</dt>
                <dd className="font-medium">{i.el}</dd>
              </div>
            ))}
          </dl>
        )}
        {r.resultado === "B" && r.faltando && (
          <div className="rounded-xl border bg-muted/60 p-3 text-sm">
            <p className="font-medium">Dados insuficientes para concluir. Falta:</p>
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {r.faltando.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        )}
        {r.riscos.length > 0 && (
          <div className="text-sm">
            <p className="font-medium">Pontos de atenção</p>
            <ul className="list-disc pl-5 text-muted-foreground">
              {r.riscos.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        )}
      </CartaoVidro>
    </div>
  );
}
