import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CabecalhoPagina,
  EsqueletoLista,
  ErroRota,
  EstadoVazio,
  FiltroSelect,
  ResultadoBadge,
  StatusDiagnostico,
  TODOS,
  rotuloStatusDiagnostico,
} from "@/components/agil";
import {
  listarDiagnosticosComResumo,
  listarResponsaveis,
  destinoDiagnostico,
  type Diagnostico,
  type StatusDiagnostico as TStatus,
} from "@/services";
import { usePapel } from "@/contexts/papel";
import { formatarDataHora } from "@/lib/formatos";
import { meta } from "@/lib/meta";

const qDiags = queryOptions({
  queryKey: ["diagnosticos", "resumo"],
  queryFn: listarDiagnosticosComResumo,
});
const qResp = queryOptions({ queryKey: ["responsaveis"], queryFn: listarResponsaveis });

export const Route = createFileRoute("/_sistema/diagnosticos/")({
  head: () =>
    meta(
      "Diagnósticos",
      "Diagnósticos tributários do escritório, com status, versão e resultado por regime.",
    ),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(qDiags),
      context.queryClient.ensureQueryData(qResp),
    ]),
  pendingComponent: () => <EsqueletoLista n={8} />,
  errorComponent: ErroRota,
  component: Diagnosticos,
});

const status: TStatus[] = [
  "rascunho",
  "aguardando_dados",
  "pronto_calcular",
  "calculado",
  "em_revisao",
  "aprovado",
  "rejeitado",
  "arquivado",
];
const siglas = { simples: "SN", presumido: "LP", real: "LR" } as const;

function Resumo({ d }: { d: Diagnostico }) {
  if (d.resultados.length === 0)
    return <span className="text-sm text-muted-foreground">Ainda não calculado</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {d.resultados.map((r) => (
        <span key={r.regime} title={r.regime}>
          <ResultadoBadge resultado={r.resultado} compacto prefixo={siglas[r.regime]} />
        </span>
      ))}
    </div>
  );
}

function Diagnosticos() {
  const { data: diags } = useSuspenseQuery(qDiags);
  const { data: responsaveis } = useSuspenseQuery(qResp);
  const { permissoes } = usePapel();
  const navigate = useNavigate();
  const [fStatus, setFStatus] = useState(TODOS);
  const [fResp, setFResp] = useState(TODOS);
  const lista = useMemo(
    () =>
      diags
        .filter(
          (d) =>
            (fStatus === TODOS || d.status === fStatus) &&
            (fResp === TODOS || d.responsavelId === fResp),
        )
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
    [diags, fStatus, fResp],
  );
  const abrir = (d: Diagnostico) =>
    navigate({
      to:
        destinoDiagnostico(d) === "coleta"
          ? "/diagnosticos/$id/coleta"
          : "/diagnosticos/$id/comparacao",
      params: { id: d.id },
    });

  return (
    <div>
      <CabecalhoPagina
        titulo="Diagnósticos"
        descricao="SN = Simples Nacional · LP = Lucro Presumido · LR = Lucro Real. Resultados são cenários estimados, sujeitos à revisão do contador."
        acoes={
          permissoes.podeEditar && (
            <Button asChild variant="assinatura">
              <Link to="/diagnosticos/novo">
                <Plus />
                Novo diagnóstico
              </Link>
            </Button>
          )
        }
      />
      <div className="mb-4 grid gap-2 sm:flex">
        <FiltroSelect
          rotulo="Status"
          valor={fStatus}
          aoMudar={setFStatus}
          opcoes={status.map((s) => ({ valor: s, rotulo: rotuloStatusDiagnostico(s) }))}
        />
        <FiltroSelect
          rotulo="Responsável"
          valor={fResp}
          aoMudar={setFResp}
          opcoes={responsaveis.map((u) => ({ valor: u.id, rotulo: u.nome }))}
        />
      </div>
      {lista.length === 0 ? (
        <EstadoVazio
          icone="calculadora"
          titulo="Nenhum diagnóstico encontrado"
          descricao="Ajuste os filtros ou crie um novo diagnóstico."
          acao={
            <Button
              variant="outline"
              onClick={() => {
                setFStatus(TODOS);
                setFResp(TODOS);
              }}
            >
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border bg-card md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-background-soft">
                  <TableHead>Empresa</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Versão</TableHead>
                  <TableHead>Resultado resumido</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead>Atualizado em</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lista.map((d) => (
                  <TableRow
                    key={d.id}
                    className="cursor-pointer"
                    onClick={() => abrir(d)}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === "Enter" && abrir(d)}
                  >
                    <TableCell className="font-medium">{d.empresa?.razaoSocial}</TableCell>
                    <TableCell>
                      <StatusDiagnostico status={d.status} />
                    </TableCell>
                    <TableCell className="tabular">v{d.versao}</TableCell>
                    <TableCell>
                      <Resumo d={d} />
                    </TableCell>
                    <TableCell className="text-sm">{d.responsavel?.nome}</TableCell>
                    <TableCell className="tabular text-sm text-muted-foreground">
                      {formatarDataHora(d.atualizadoEm)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {lista.map((d) => (
              <li key={d.id}>
                <button
                  onClick={() => abrir(d)}
                  className="block w-full rounded-2xl border bg-card p-4 text-left active:bg-accent"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{d.empresa?.razaoSocial}</p>
                    <span className="tabular text-xs text-muted-foreground">v{d.versao}</span>
                  </div>
                  <div className="mt-2">
                    <StatusDiagnostico status={d.status} />
                  </div>
                  <div className="mt-2">
                    <Resumo d={d} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {d.responsavel?.nome} · {formatarDataHora(d.atualizadoEm)}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
