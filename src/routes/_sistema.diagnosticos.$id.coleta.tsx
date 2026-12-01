import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Calculator, History, PanelRightClose, PanelRightOpen, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Assistente,
  AvisoPendente,
  CartaoVidro,
  ErroRota,
  EstadoVazio,
  EsqueletoLista,
  LinhaDoTempo,
  OrigemBadge,
  PendenciaItem,
  StatusDiagnostico,
} from "@/components/agil";
import {
  listarDadosDiagnostico,
  obterDiagnostico,
  obterDiagnosticoBanco,
  obterEmpresaBanco,
  obterEmpresaSync,
  obterUsuarioSync,
} from "@/services";
import type { Diagnostico, DiagnosticoFiscal, EmpresaBanco, Pendencia } from "@/services";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";
import { meta } from "@/lib/meta";
import { cn } from "@/lib/utils";
import type { Json } from "@/integrations/supabase/types";

const qDiag = (escritorioId: string, id: string) =>
  queryOptions({
    queryKey: ["diagnostico-coleta", escritorioId, id],
    queryFn: async () => {
      const diagnostico = await obterDiagnosticoBanco(escritorioId, id);
      if (diagnostico) {
        const [empresa, dados] = await Promise.all([
          obterEmpresaBanco(diagnostico.empresaId),
          listarDadosDiagnostico(escritorioId, id),
        ]);
        if (!empresa) throw new Error("A empresa deste diagnóstico não foi encontrada.");
        return { origem: "banco" as const, diagnostico, empresa, dados };
      }

      const demonstracao = await obterDiagnostico(id);
      return demonstracao ? { origem: "demonstracao" as const, diagnostico: demonstracao } : null;
    },
  });

export const Route = createFileRoute("/_sistema/diagnosticos/$id/coleta")({
  loader: async ({ context, params }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (!sessao?.atual) throw notFound();
    const d = await context.queryClient.ensureQueryData(
      qDiag(sessao.atual.escritorioId, params.id),
    );
    if (!d) throw notFound();
  },
  head: () => meta("Coleta de dados", "Dados confirmados e pendentes do diagnóstico."),
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-32 rounded-2xl" />
      <EsqueletoLista />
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

const regimes = [
  { chave: "simples", rotulo: "Simples Nacional" },
  { chave: "presumido", rotulo: "Lucro Presumido" },
  { chave: "real", rotulo: "Lucro Real" },
] as const;

function Pagina() {
  const { id } = Route.useParams();
  const { atual } = useSessao();
  const { data } = useSuspenseQuery(qDiag(atual.escritorioId, id));
  if (!data) return null;
  if (data.origem === "banco")
    return <ColetaBanco diagnostico={data.diagnostico} empresa={data.empresa} dados={data.dados} />;
  return <Coleta d={data.diagnostico} />;
}

const rotulosDados: Record<string, string> = {
  faturamento12m: "Faturamento declarado (12 meses)",
  periodoApuracao: "Período de apuração",
  faturamentoNaoDeclarado: "Faturamento não declarado",
};

const rotulosOrigem: Record<string, string> = {
  base_cnpj: "Base CNPJ",
  usuario: "Informado pelo usuário",
  documento: "Documento",
  ia: "Assistente",
};

function valorDado(campo: string, valor: Json) {
  if (typeof valor === "number" && campo.toLowerCase().includes("faturamento"))
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
  if (typeof valor === "string" || typeof valor === "number" || typeof valor === "boolean")
    return String(valor);
  return JSON.stringify(valor);
}

function ColetaBanco({
  diagnostico,
  empresa,
  dados,
}: {
  diagnostico: DiagnosticoFiscal;
  empresa: EmpresaBanco;
  dados: Awaited<ReturnType<typeof listarDadosDiagnostico>>;
}) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">
          {empresa.razaoSocial} · versão {diagnostico.versaoAtual}
        </p>
        <h1 className="text-2xl font-semibold sm:text-3xl">Coleta de dados</h1>
        <div className="mt-2">
          <StatusDiagnostico status={diagnostico.status} />
        </div>
      </div>

      <CartaoVidro className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Dados registrados</h2>
          <p className="text-sm text-muted-foreground">
            Estes dados iniciais foram salvos no banco e podem ser conferidos abaixo.
          </p>
        </div>
        {dados.length === 0 ? (
          <EstadoVazio icone="pasta" titulo="Nenhum dado registrado nesta versão" />
        ) : (
          <ul className="divide-y">
            {dados.map((dado) => (
              <li key={dado.id} className="py-3">
                <p className="text-sm text-muted-foreground">
                  {rotulosDados[dado.campo] ?? dado.campo}
                </p>
                <p className="font-medium tabular">{valorDado(dado.campo, dado.valor)}</p>
                {dado.periodo && (
                  <p className="text-xs text-muted-foreground">Período: {dado.periodo}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Origem: {rotulosOrigem[dado.origem] ?? dado.origem}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CartaoVidro>

      <CartaoVidro className="space-y-2">
        <h2 className="font-semibold">Próximas etapas</h2>
        <p className="text-sm text-muted-foreground">
          Os dados do link foram convertidos em um pré-diagnóstico para revisão do contador. A
          ausência de regra aprovada ou de dados essenciais mantém os regimes inconclusivos.
        </p>
        {diagnostico.status === "calculado" && (
          <Button asChild variant="assinatura" className="mt-2">
            <Link to="/diagnosticos/$id/relatorio" params={{ id: diagnostico.id }}>
              Abrir pré-diagnóstico
            </Link>
          </Button>
        )}
        <Button asChild variant="outline" className="mt-2">
          <Link to="/empresas/$id" params={{ id: empresa.id }}>
            Voltar à empresa
          </Link>
        </Button>
      </CartaoVidro>
    </div>
  );
}

function Coleta({ d }: { d: Diagnostico }) {
  const { permissoes } = usePapel();
  const navigate = useNavigate();
  const empresa = obterEmpresaSync(d.empresaId);
  const [estados, setEstados] = useState<Record<string, Pendencia["estado"]>>(() =>
    Object.fromEntries(d.pendencias.map((p) => [p.id, p.estado])),
  );
  const [historicoAberto, setHistoricoAberto] = useState(true);
  const [confirmar, setConfirmar] = useState(false);
  const abertas = Object.values(estados).filter((e) => e !== "respondida").length;
  const geral = Math.round((d.progresso.simples + d.progresso.presumido + d.progresso.real) / 3);

  const calcular = () => navigate({ to: "/diagnosticos/$id/calculando", params: { id: d.id } });

  const confirmados = (
    <CartaoVidro className="space-y-3">
      <h2 className="text-lg font-semibold">Dados confirmados</h2>
      {d.dadosConfirmados.length === 0 ? (
        <EstadoVazio
          icone="pasta"
          titulo="Nenhum dado confirmado ainda"
          descricao="Responda às pendências ou anexe documentos."
        />
      ) : (
        <ul className="divide-y">
          {d.dadosConfirmados.map((c) => (
            <li
              key={c.id}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div>
                <p className="text-sm text-muted-foreground">{c.rotulo}</p>
                <p className="font-medium tabular">{c.valor}</p>
                <p className="text-xs text-muted-foreground">Período: {c.periodo}</p>
              </div>
              <OrigemBadge origem={c.origem} />
            </li>
          ))}
        </ul>
      )}
    </CartaoVidro>
  );
  const pendentes = (
    <CartaoVidro className="space-y-3">
      <h2 className="text-lg font-semibold">
        Dados pendentes{" "}
        <span className="text-sm font-normal text-muted-foreground">({abertas})</span>
      </h2>
      {d.pendencias.length === 0 ? (
        <EstadoVazio
          icone="cofre"
          titulo="Nenhuma pendência"
          descricao="Todos os dados necessários foram informados."
        />
      ) : (
        <div className="space-y-3">
          {d.pendencias.map((p) => (
            <PendenciaItem
              key={p.id}
              pendencia={p}
              podeEditar={permissoes.podeEditar}
              aoMudar={(e) => setEstados((s) => ({ ...s, [p.id]: e }))}
            />
          ))}
        </div>
      )}
    </CartaoVidro>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {empresa?.razaoSocial ?? "Empresa"} · versão {d.versao}
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">Coleta de dados</h1>
          <div className="mt-2">
            <StatusDiagnostico status={d.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Assistente />
          <Button
            variant="ghost"
            className="hidden lg:inline-flex"
            onClick={() => setHistoricoAberto((v) => !v)}
            aria-expanded={historicoAberto}
          >
            {historicoAberto ? <PanelRightClose /> : <PanelRightOpen />}Histórico de versões
          </Button>
        </div>
      </div>

      <CartaoVidro>
        <div className="mb-4 flex items-center justify-between gap-2">
          <p className="font-medium">Progresso geral</p>
          <p className="font-display text-xl font-semibold tabular">{geral}%</p>
        </div>
        <Progress value={geral} aria-label="Progresso geral" />
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {regimes.map((r) => (
            <div key={r.chave}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{r.rotulo}</span>
                <span className="tabular text-muted-foreground">{d.progresso[r.chave]}%</span>
              </div>
              <Progress
                value={d.progresso[r.chave]}
                aria-label={`Progresso ${r.rotulo}`}
                className="h-1.5"
              />
            </div>
          ))}
        </div>
      </CartaoVidro>

      <div className={cn("grid gap-6", historicoAberto && "lg:grid-cols-[1fr_280px]")}>
        <div>
          <div className="hidden gap-6 md:grid md:grid-cols-2">
            {confirmados}
            {pendentes}
          </div>
          <Tabs defaultValue="pendentes" className="md:hidden">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="confirmados">Confirmados</TabsTrigger>
              <TabsTrigger value="pendentes">Pendentes ({abertas})</TabsTrigger>
            </TabsList>
            <TabsContent value="confirmados">{confirmados}</TabsContent>
            <TabsContent value="pendentes">{pendentes}</TabsContent>
          </Tabs>
        </div>
        <aside
          className={cn("hidden", historicoAberto && "lg:block")}
          aria-label="Histórico de versões"
        >
          <CartaoVidro>
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <History className="size-4" />
              Histórico de versões
            </h2>
            <LinhaDoTempo
              itens={[...d.versoes].reverse().map((v) => ({
                id: String(v.versao),
                dataHora: v.data,
                titulo: `Versão ${v.versao}`,
                descricao: `${v.mudanca} · ${obterUsuarioSync(v.autorId)?.nome ?? ""}`,
              }))}
            />
          </CartaoVidro>
        </aside>
      </div>

      {permissoes.podeEditar && (
        <div className="vidro z-30 rounded-2xl p-3 md:sticky md:bottom-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            {abertas > 0 && (
              <p className="text-sm text-warning-strong sm:mr-auto">
                {abertas} pendência(s) em aberto
              </p>
            )}
            <Button
              variant="outline"
              onClick={() => toast.success("Progresso salvo. Você pode continuar depois.")}
            >
              <Save />
              Salvar e continuar depois
            </Button>
            <Button
              variant="assinatura"
              onClick={() => (abertas > 0 ? setConfirmar(true) : calcular())}
            >
              <Calculator />
              Calcular
            </Button>
          </div>
        </div>
      )}

      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Há {abertas} pendência(s) em aberto</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div>
                <AvisoPendente>
                  Os regimes que dependem desses dados podem ficar inconclusivos (resultado B). Você
                  pode calcular agora e completar depois.
                </AvisoPendente>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar à coleta</AlertDialogCancel>
            <AlertDialogAction onClick={calcular}>Calcular mesmo assim</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
