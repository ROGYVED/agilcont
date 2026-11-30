import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, BadgeCheck, Download, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AvisoRevisao,
  BarraRevisao,
  CNPJ,
  ErroRota,
  EstadoVazio,
  Logo,
  Percentual,
  ResultadoBadge,
  StatusDiagnostico,
  ValorMonetario,
  rotulosRegime,
} from "@/components/agil";
import {
  listarUsuarios,
  obterDiagnostico,
  obterEmpresa,
  obterEscritorio,
  revisarDiagnostico,
} from "@/services";
import type { Diagnostico, Empresa, Escritorio, Usuario } from "@/services";
import { usePapel } from "@/contexts/papel";
import { formatarData, formatarDataHora } from "@/lib/formatos";
import { meta } from "@/lib/meta";
import { gerarPDFDiagnostico } from "@/lib/pdf-diagnostico";

const qDiag = (id: string) =>
  queryOptions({ queryKey: ["diagnostico", id], queryFn: () => obterDiagnostico(id) });
const qEsc = queryOptions({ queryKey: ["escritorio"], queryFn: obterEscritorio });
const qUsuarios = queryOptions({ queryKey: ["usuarios"], queryFn: listarUsuarios });
const qEmpresa = (id: string) =>
  queryOptions({ queryKey: ["empresa", id], queryFn: () => obterEmpresa(id) });

export const Route = createFileRoute("/_sistema/diagnosticos/$id/relatorio")({
  loader: async ({ context, params }) => {
    const qc = context.queryClient;
    const d = await qc.ensureQueryData(qDiag(params.id));
    if (!d) throw notFound();
    await Promise.all([
      qc.ensureQueryData(qEsc),
      qc.ensureQueryData(qUsuarios),
      qc.ensureQueryData(qEmpresa(d.empresaId)),
    ]);
  },
  head: () => meta("Relatório", "Relatório executivo e técnico do diagnóstico tributário."),
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-12 rounded-xl" />
      <Skeleton className="mx-auto h-[70vh] max-w-[794px] rounded-xl" />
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

const nomeRegime = {
  simples: "Simples Nacional",
  presumido: "Lucro Presumido",
  real: "Lucro Real",
} as const;

function Pagina() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: d } = useSuspenseQuery(qDiag(id));
  const { data: esc } = useSuspenseQuery(qEsc);
  const { data: usuarios } = useSuspenseQuery(qUsuarios);
  const { data: empresa } = useSuspenseQuery(qEmpresa(d?.empresaId ?? ""));
  const { permissoes } = usePapel();
  if (!d || !empresa) return <EstadoVazio icone="lupa" titulo="Diagnóstico não encontrado" />;

  const aprovado = d.status === "aprovado" && !!d.aprovacao;
  const aprovador = usuarios.find((u) => u.id === d.aprovacao?.porId);
  const tecnico = aprovador ?? usuarios.find((u) => u.papel === "contador") ?? usuarios[0]!;
  const ctx: Ctx = { d, empresa, esc, tecnico, verExposicao: permissoes.verRegularizacao };

  async function revisar(acao: "aprovar" | "ajustes" | "rejeitar", comentario: string) {
    await revisarDiagnostico(d!.id, acao, comentario);
    await qc.invalidateQueries({ queryKey: ["diagnostico", d!.id] });
    toast.success(
      acao === "aprovar"
        ? "Diagnóstico aprovado."
        : acao === "ajustes"
          ? "Ajustes solicitados."
          : "Diagnóstico rejeitado.",
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {empresa.razaoSocial} · versão {d.versao}
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">Relatório</h1>
          <div className="mt-2">
            <StatusDiagnostico status={d.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="ghost">
            <Link to="/diagnosticos/$id/comparacao" params={{ id }}>
              <ArrowLeft />
              Comparação
            </Link>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              gerarPDFDiagnostico({
                titulo: "Relatório tributário",
                empresa: empresa.razaoSocial,
                cnpj: empresa.cnpj,
                versao: d.versao,
                status: d.status,
                premissas: d.premissas,
                limitacoes: d.limitacoes,
                memoria: d.memoria,
                resultados: d.resultados.map((r) => ({
                  regime: r.regime,
                  resultado: r.resultado,
                  ...(r.tributosAnuais === undefined ? {} : { tributosAnuais: r.tributosAnuais }),
                  ...(r.faltando === undefined ? {} : { faltando: r.faltando }),
                })),
              });
              toast.success("PDF gerado.");
            }}
          >
            <Download />
            Baixar PDF
          </Button>
        </div>
      </div>

      {aprovado ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-primary/30 bg-primary-soft px-4 py-3 text-sm text-primary-strong"
        >
          <BadgeCheck className="size-5 shrink-0" />
          <span className="font-medium">
            Aprovado por {aprovador?.nome ?? "contador responsável"} em{" "}
            {formatarData(d.aprovacao!.em)}
          </span>
          <span className="ml-auto hidden items-center gap-1 text-xs sm:flex">
            <Lock className="size-3.5" />
            Somente leitura
          </span>
        </div>
      ) : permissoes.podeAprovar && d.status !== "rejeitado" ? (
        <BarraRevisao titulo="Revisão do contador responsável" aoConfirmar={revisar} />
      ) : null}

      <Tabs defaultValue="resumo">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="resumo" className="flex-1">
            Resumo executivo
          </TabsTrigger>
          <TabsTrigger value="tecnico" className="flex-1">
            Relatório técnico
          </TabsTrigger>
        </TabsList>
        <TabsContent value="resumo" className="mt-4">
          <PaginaA4 ctx={ctx}>
            <SecoesResumo ctx={ctx} />
          </PaginaA4>
        </TabsContent>
        <TabsContent value="tecnico" className="mt-4">
          <Tecnico ctx={ctx} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface Ctx {
  d: Diagnostico;
  empresa: Empresa;
  esc: Escritorio;
  tecnico: Usuario;
  verExposicao: boolean;
}

function PaginaA4({ ctx, children }: { ctx: Ctx; children: React.ReactNode }) {
  const { d, empresa, esc, tecnico } = ctx;
  return (
    <article
      className="mx-auto w-full max-w-[794px] rounded-lg border bg-background p-5 shadow-md sm:p-10"
      aria-label="Pré-visualização A4"
    >
      <header
        className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-start sm:justify-between"
        style={{ borderColor: esc.corRelatorio }}
      >
        <div>
          <Logo />
          <p className="mt-2 text-sm font-semibold">{esc.nome}</p>
          <p className="text-xs text-muted-foreground">
            CNPJ <span className="tabular">{esc.cnpj}</span> · {esc.cidade}/{esc.uf} · {esc.email}
          </p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-xs">
          <dt className="text-muted-foreground">Relatório</dt>
          <dd className="tabular font-medium">
            REL-{d.id.toUpperCase()}-V{d.versao}
          </dd>
          <dt className="text-muted-foreground">Emitido em</dt>
          <dd className="tabular">{formatarDataHora(d.atualizadoEm)}</dd>
          <dt className="text-muted-foreground">Diagnóstico</dt>
          <dd>versão {d.versao}</dd>
          <dt className="text-muted-foreground">Regras</dt>
          <dd>versão {d.versaoRegras}</dd>
        </dl>
      </header>
      <section className="grid gap-2 border-b py-4 text-sm sm:grid-cols-2">
        <p>
          <span className="text-muted-foreground">Empresa: </span>
          {empresa.razaoSocial}
        </p>
        <p>
          <span className="text-muted-foreground">CNPJ: </span>
          <CNPJ valor={empresa.cnpj} />
        </p>
        <p>
          <span className="text-muted-foreground">Responsável técnico: </span>
          {tecnico.nome}
        </p>
        <p>
          <span className="text-muted-foreground">CRC: </span>
          {tecnico.crc ?? <span className="text-warning-strong">Pendente</span>}
        </p>
      </section>
      <div className="space-y-6 pt-5 text-sm leading-relaxed">{children}</div>
      <footer className="mt-8 border-t pt-3 text-xs text-muted-foreground">
        Cenário estimado, sujeito à revisão do contador. Documento gerado com dados fictícios.
      </footer>
    </article>
  );
}

function Titulo({ id, n, children }: { id?: string; n?: number; children: React.ReactNode }) {
  return (
    <h2 id={id} className="scroll-mt-24 text-base font-semibold">
      {n ? `${n}. ` : ""}
      {children}
    </h2>
  );
}

function TabelaResultados({ d }: { d: Diagnostico }) {
  if (d.resultados.length === 0)
    return (
      <p className="text-warning-strong">
        Dados insuficientes para concluir — cálculo ainda não executado.
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Regime</TableHead>
            <TableHead>Resultado</TableHead>
            <TableHead className="text-right">Tributos anuais</TableHead>
            <TableHead className="text-right">Alíquota efetiva</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {d.resultados.map((r) => (
            <TableRow key={r.regime}>
              <TableCell>{nomeRegime[r.regime]}</TableCell>
              <TableCell>
                <ResultadoBadge resultado={r.resultado} compacto />
              </TableCell>
              <TableCell className="text-right">
                <ValorMonetario valor={r.tributosAnuais} />
              </TableCell>
              <TableCell className="text-right">
                <Percentual valor={r.aliquotaEfetiva} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function recomendacao(d: Diagnostico) {
  const a = d.resultados.find((r) => r.resultado === "A");
  return a
    ? `No cenário estimado, o ${nomeRegime[a.regime]} apresentou a menor carga tributária entre os regimes com dados suficientes. A conclusão está sujeita à revisão do contador.`
    : "Dados insuficientes para concluir. Recomenda-se completar as pendências antes de definir o regime.";
}

function SecoesResumo({ ctx }: { ctx: Ctx }) {
  const { d } = ctx;
  return (
    <>
      <AvisoRevisao />
      <section className="space-y-2">
        <Titulo>Resumo</Titulo>
        <p>{recomendacao(d)}</p>
      </section>
      <section className="space-y-2">
        <Titulo>Faturamento considerado</Titulo>
        <p>
          Faturamento declarado de <ValorMonetario valor={d.faturamentoDeclarado} /> no período{" "}
          {d.periodo} (origem: {d.origemFaturamento}).
        </p>
      </section>
      <section className="space-y-2">
        <Titulo>Comparação</Titulo>
        <TabelaResultados d={d} />
      </section>
      <section className="space-y-2">
        <Titulo>MEI</Titulo>
        <p>
          {d.mei.possivel ? "Possível" : "Não possível"}: {d.mei.motivo}
        </p>
      </section>
      <section className="space-y-2">
        <Titulo>Próximos passos</Titulo>
        <ul className="list-disc pl-5">
          {d.pendencias
            .filter((p) => p.estado !== "respondida")
            .map((p) => (
              <li key={p.id}>{p.pergunta}</li>
            ))}
          <li>Revisão e aprovação pelo contador responsável.</li>
        </ul>
      </section>
    </>
  );
}

function secoesTecnico(ctx: Ctx) {
  const { d, empresa, tecnico } = ctx;
  const r = (k: "simples" | "presumido" | "real") => d.resultados.find((x) => x.regime === k);
  const sim = (k: "simples" | "presumido" | "real") => {
    const x = r(k);
    if (!x) return <p className="text-warning-strong">Pendente — sem cálculo para este regime.</p>;
    return (
      <div className="space-y-1">
        <ResultadoBadge resultado={x.resultado} />
        <p>
          Tributos mensais: <ValorMonetario valor={x.tributosMensais} /> · anuais:{" "}
          <ValorMonetario valor={x.tributosAnuais} /> · alíquota efetiva:{" "}
          <Percentual valor={x.aliquotaEfetiva} />
        </p>
        {x.motivo && <p>Regime não elegível por {x.motivo}</p>}
        {x.faltando && <p>O que falta: {x.faltando.join("; ")}.</p>}
      </div>
    );
  };
  const lista: { id: string; titulo: string; corpo: React.ReactNode }[] = [
    {
      id: "capa",
      titulo: "Capa",
      corpo: (
        <p>
          Diagnóstico tributário de {empresa.razaoSocial}, versão {d.versao}, regras{" "}
          {d.versaoRegras}.
        </p>
      ),
    },
    { id: "resumo", titulo: "Resumo", corpo: <p>{recomendacao(d)}</p> },
    {
      id: "identificacao",
      titulo: "Identificação",
      corpo: (
        <p>
          {empresa.razaoSocial} ({empresa.nomeFantasia}), <CNPJ valor={empresa.cnpj} />,{" "}
          {empresa.municipio}/{empresa.uf}, natureza jurídica {empresa.naturezaJuridica}.
        </p>
      ),
    },
    {
      id: "situacao",
      titulo: "Situação cadastral",
      corpo: (
        <p>
          Situação {empresa.situacao}, CNAE principal {empresa.cnaePrincipal}. Fonte: dados abertos
          da Receita Federal · referência: {empresa.referenciaBase}.
        </p>
      ),
    },
    {
      id: "metodologia",
      titulo: "Metodologia",
      corpo: (
        <p>
          Simulação de cada regime com as regras vigentes na versão {d.versaoRegras}, a partir dos
          dados confirmados. Dados ausentes ficam pendentes e não são tratados como zero.
        </p>
      ),
    },
    {
      id: "dados",
      titulo: "Dados e origem",
      corpo: (
        <ul className="list-disc pl-5">
          {d.dadosConfirmados.map((c) => (
            <li key={c.id}>
              {c.rotulo}: {c.valor} ({c.periodo})
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "ausentes",
      titulo: "Dados ausentes e limitações",
      corpo: (
        <ul className="list-disc pl-5">
          {d.pendencias.map((p) => (
            <li key={p.id}>
              {p.pergunta} — {p.impacto}
            </li>
          ))}
          {d.limitacoes.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      ),
    },
    {
      id: "receita",
      titulo: "Análise de receita",
      corpo: (
        <p>
          Receita declarada de <ValorMonetario valor={d.faturamentoDeclarado} /> em {d.periodo},
          origem: {d.origemFaturamento}.
        </p>
      ),
    },
    {
      id: "regime-atual",
      titulo: "Regime atual",
      corpo: <p>{rotulosRegime[empresa.regimeAtual]}, conferido com a base cadastral.</p>,
    },
    { id: "sim-simples", titulo: "Simulação — Simples Nacional", corpo: sim("simples") },
    { id: "sim-presumido", titulo: "Simulação — Lucro Presumido", corpo: sim("presumido") },
    { id: "sim-real", titulo: "Simulação — Lucro Real", corpo: sim("real") },
    { id: "comparacao", titulo: "Comparação", corpo: <TabelaResultados d={d} /> },
    {
      id: "projecoes",
      titulo: "Projeções",
      corpo: (
        <p>
          Projeção para os próximos 12 meses mantendo o faturamento atual (texto fictício resumido).
        </p>
      ),
    },
    {
      id: "sensibilidade",
      titulo: "Sensibilidade",
      corpo: d.sensibilidade.length ? (
        <ul className="list-disc pl-5">
          {d.sensibilidade.map((s) => (
            <li key={s.cenario}>
              {s.cenario}: Simples <ValorMonetario valor={s.simples} /> · Presumido{" "}
              <ValorMonetario valor={s.presumido} /> · Real <ValorMonetario valor={s.real} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-warning-strong">Pendente.</p>
      ),
    },
    ...(ctx.verExposicao
      ? [
          {
            id: "exposicao",
            titulo: "Exposição e regularização",
            corpo: d.exposicao ? (
              <div className="space-y-1 rounded-xl border-2 border-warning/60 p-3">
                <p>
                  Tributos estimados <ValorMonetario valor={d.exposicao.tributosEstimados} /> ·
                  multa <ValorMonetario valor={d.exposicao.multaEstimada} /> · juros{" "}
                  <ValorMonetario valor={d.exposicao.jurosEstimados} />.
                </p>
                <p className="text-muted-foreground">
                  {d.exposicao.observacao} Não substitui análise documental e profissional.
                </p>
              </div>
            ) : (
              <p>Não há faturamento não declarado informado neste diagnóstico.</p>
            ),
          },
        ]
      : []),
    {
      id: "riscos",
      titulo: "Riscos",
      corpo: (
        <ul className="list-disc pl-5">
          {d.resultados
            .flatMap((x) => x.riscos)
            .map((x) => (
              <li key={x}>{x}</li>
            ))}
        </ul>
      ),
    },
    {
      id: "reforma",
      titulo: "Reforma tributária",
      corpo: (
        <p>
          Os efeitos da transição para os novos tributos sobre o consumo não estão incluídos nesta
          versão e devem ser acompanhados (texto fictício).
        </p>
      ),
    },
    { id: "recomendacao", titulo: "Recomendação técnica", corpo: <p>{recomendacao(d)}</p> },
    {
      id: "plano",
      titulo: "Plano de ação",
      corpo: (
        <ol className="list-decimal pl-5">
          <li>Completar os dados pendentes.</li>
          <li>Recalcular o diagnóstico.</li>
          <li>Revisar e aprovar com o contador responsável.</li>
        </ol>
      ),
    },
    {
      id: "memoria",
      titulo: "Memória de cálculo",
      corpo: (
        <ol className="space-y-1">
          {d.memoria.map((m) => (
            <li key={m.etapa}>
              <span className="font-medium">{m.etapa}</span> — {m.descricao}{" "}
              <span className="text-muted-foreground">
                ({m.regra}; {m.referencia})
              </span>
            </li>
          ))}
        </ol>
      ),
    },
    {
      id: "premissas",
      titulo: "Premissas e fontes legais",
      corpo: (
        <ul className="list-disc pl-5">
          {d.premissas.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      ),
    },
    {
      id: "revisao",
      titulo: "Revisão e aprovação",
      corpo: d.aprovacao ? (
        <p>
          Aprovado por {tecnico.nome} ({tecnico.crc}) em {formatarData(d.aprovacao.em)}.
        </p>
      ) : (
        <p className="text-warning-strong">Aguardando revisão do contador responsável.</p>
      ),
    },
  ];
  return lista;
}

function Tecnico({ ctx }: { ctx: Ctx }) {
  const secoes = secoesTecnico(ctx);
  const [atual, setAtual] = useState(secoes[0]!.id);
  const ir = (id: string) => {
    setAtual(id);
    document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[240px_1fr]">
      <div className="lg:hidden">
        <Select value={atual} onValueChange={ir}>
          <SelectTrigger aria-label="Sumário" className="h-10 w-full rounded-xl bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {secoes.map((s, i) => (
              <SelectItem key={s.id} value={s.id}>
                {i + 1}. {s.titulo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <nav aria-label="Sumário" className="hidden lg:block">
        <ol className="vidro sticky top-20 max-h-[calc(100vh-6rem)] space-y-0.5 overflow-y-auto rounded-2xl p-2 text-sm">
          {secoes.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => ir(s.id)}
                className={`w-full rounded-lg px-2 py-1.5 text-left hover:bg-muted ${atual === s.id ? "bg-secondary-soft font-medium text-secondary" : ""}`}
              >
                {i + 1}. {s.titulo}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <PaginaA4 ctx={ctx}>
        {secoes.map((s, i) => (
          <section key={s.id} className="space-y-2">
            <Titulo id={`sec-${s.id}`} n={i + 1}>
              {s.titulo}
            </Titulo>
            {s.corpo}
          </section>
        ))}
      </PaginaA4>
    </div>
  );
}
