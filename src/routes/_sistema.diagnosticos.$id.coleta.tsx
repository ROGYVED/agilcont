import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Calculator, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CartaoVidro,
  ErroRota,
  EstadoVazio,
  EsqueletoLista,
  StatusDiagnostico,
} from "@/components/agil";
import {
  listarDadosDiagnostico,
  obterDiagnosticoBanco,
  obterEmpresaBanco,
  type DiagnosticoFiscal,
  type EmpresaBanco,
} from "@/services";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";
import { meta } from "@/lib/meta";
import type { Json } from "@/integrations/supabase/types";

const qDiag = (escritorioId: string, id: string) =>
  queryOptions({
    queryKey: ["diagnostico-coleta", escritorioId, id],
    queryFn: async () => {
      const diagnostico = await obterDiagnosticoBanco(escritorioId, id);
      if (!diagnostico) return null;
      const [empresa, dados] = await Promise.all([
        obterEmpresaBanco(diagnostico.empresaId),
        listarDadosDiagnostico(escritorioId, id, diagnostico.versaoAtual),
      ]);
      if (!empresa) throw new Error("A empresa deste diagnóstico não foi encontrada.");
      return { diagnostico, empresa, dados };
    },
  });

export const Route = createFileRoute("/_sistema/diagnosticos/$id/coleta")({
  loader: async ({ context, params }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (!sessao?.atual) throw notFound();
    const data = await context.queryClient.ensureQueryData(
      qDiag(sessao.atual.escritorioId, params.id),
    );
    if (!data) throw notFound();
  },
  head: () => meta("Coleta de dados", "Dados registrados no diagnóstico para revisão do contador."),
  pendingComponent: () => <EsqueletoLista n={5} />,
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

function Pagina() {
  const { id } = Route.useParams();
  const { atual } = useSessao();
  const { data } = useSuspenseQuery(qDiag(atual.escritorioId, id));
  if (!data) return null;
  return <ColetaBanco diagnostico={data.diagnostico} empresa={data.empresa} dados={data.dados} />;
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
  const { permissoes } = usePapel();
  const encerrado = ["aprovado", "rejeitado", "arquivado"].includes(diagnostico.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {empresa.razaoSocial} · versão {diagnostico.versaoAtual}
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">Coleta de dados</h1>
          <div className="mt-2">
            <StatusDiagnostico status={diagnostico.status} />
          </div>
        </div>
        <Button asChild variant="ghost">
          <Link to="/diagnosticos">
            <ArrowLeft />
            Voltar aos diagnósticos
          </Link>
        </Button>
      </div>

      <CartaoVidro className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Dados registrados</h2>
          <p className="text-sm text-muted-foreground">
            Dados da versão atual, enviados pelo cliente ou registrados pelo escritório.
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
                  Origem: {rotulosOrigem[dado.origem ?? ""] ?? dado.origem ?? "Não informada"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CartaoVidro>

      <CartaoVidro className="space-y-3">
        <h2 className="font-semibold">Pré-cálculo para avaliação interna</h2>
        <p className="text-sm text-muted-foreground">
          O motor fiscal ainda não tem regras e modelos completos validados. O pré-cálculo não
          apresenta valores nem recomenda um regime; serve para organizar dados e pendências para o
          contador.
        </p>
        <div className="flex flex-wrap gap-2">
          {!encerrado && permissoes.podeEditar && (
            <Button asChild variant="assinatura">
              <Link to="/diagnosticos/$id/calculando" params={{ id: diagnostico.id }}>
                <Calculator />
                Executar pré-cálculo
              </Link>
            </Button>
          )}
          {diagnostico.status === "calculado" && (
            <Button asChild variant="outline">
              <Link to="/diagnosticos/$id/relatorio" params={{ id: diagnostico.id }}>
                <FileText />
                Abrir pré-diagnóstico
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/empresas/$id" params={{ id: empresa.id }}>
              Voltar à empresa
            </Link>
          </Button>
        </div>
      </CartaoVidro>
    </div>
  );
}
