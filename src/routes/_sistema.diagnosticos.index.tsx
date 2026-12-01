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
  StatusDiagnostico,
  TODOS,
  rotuloStatusDiagnostico,
} from "@/components/agil";
import {
  listarDiagnosticosBanco,
  listarEmpresasBanco,
  listarMembros,
  type DiagnosticoFiscal,
  type StatusDiagnostico as TStatus,
} from "@/services";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";
import { formatarDataHora } from "@/lib/formatos";
import { meta } from "@/lib/meta";

const qDiags = (esc: string) =>
  queryOptions({
    queryKey: ["diagnosticos", esc],
    queryFn: () => listarDiagnosticosBanco(esc),
  });
const qEmpresas = (esc: string) =>
  queryOptions({ queryKey: ["empresas", esc], queryFn: () => listarEmpresasBanco(esc) });
const qMembros = (esc: string) =>
  queryOptions({ queryKey: ["membros", esc], queryFn: () => listarMembros(esc) });

export const Route = createFileRoute("/_sistema/diagnosticos/")({
  head: () =>
    meta(
      "Diagnósticos",
      "Diagnósticos do escritório com status e versão; cálculos permanecem inconclusivos até a validação dos dados e das regras.",
    ),
  loader: async ({ context }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (!sessao?.atual) return;
    const esc = sessao.atual.escritorioId;
    await Promise.all([
      context.queryClient.ensureQueryData(qDiags(esc)),
      context.queryClient.ensureQueryData(qEmpresas(esc)),
      context.queryClient.ensureQueryData(qMembros(esc)),
    ]);
  },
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
function Resumo({ d }: { d: DiagnosticoFiscal }) {
  if (d.status !== "calculado")
    return <span className="text-sm text-muted-foreground">Ainda não calculado</span>;
  return <span className="text-sm text-muted-foreground">Pré-cálculo inconclusivo</span>;
}

function Diagnosticos() {
  const { atual } = useSessao();
  const { data: diags } = useSuspenseQuery(qDiags(atual.escritorioId));
  const { data: empresas } = useSuspenseQuery(qEmpresas(atual.escritorioId));
  const { data: membros } = useSuspenseQuery(qMembros(atual.escritorioId));
  const { permissoes } = usePapel();
  const navigate = useNavigate();
  const [fStatus, setFStatus] = useState(TODOS);
  const [fResp, setFResp] = useState(TODOS);
  const empresasPorId = new Map(empresas.map((empresa) => [empresa.id, empresa]));
  const membrosPorId = new Map(membros.map((membro) => [membro.userId, membro]));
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
  const abrir = (d: DiagnosticoFiscal) =>
    navigate({
      to: ["rascunho", "aguardando_dados", "pronto_calcular"].includes(d.status)
        ? "/diagnosticos/$id/coleta"
        : "/diagnosticos/$id/comparacao",
      params: { id: d.id },
    });

  return (
    <div>
      <CabecalhoPagina
        titulo="Diagnósticos"
        descricao="Os cálculos permanecem inconclusivos até haver dados completos e regras fiscais aprovadas."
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
          opcoes={membros
            .filter((membro) => membro.ativo && membro.papel !== "leitura")
            .map((membro) => ({ valor: membro.userId, rotulo: membro.nome }))}
        />
      </div>
      {lista.length === 0 ? (
        <EstadoVazio
          icone="calculadora"
          titulo="Nenhum diagnóstico encontrado"
          descricao={
            diags.length === 0
              ? "Este escritório ainda não possui diagnósticos."
              : "Ajuste os filtros ou crie um novo diagnóstico."
          }
          acao={
            diags.length > 0 && (
              <Button
                variant="outline"
                onClick={() => {
                  setFStatus(TODOS);
                  setFResp(TODOS);
                }}
              >
                Limpar filtros
              </Button>
            )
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
                    <TableCell className="font-medium">
                      {empresasPorId.get(d.empresaId)?.razaoSocial ?? "Empresa não encontrada"}
                    </TableCell>
                    <TableCell>
                      <StatusDiagnostico status={d.status} />
                    </TableCell>
                    <TableCell className="tabular">v{d.versaoAtual}</TableCell>
                    <TableCell>
                      <Resumo d={d} />
                    </TableCell>
                    <TableCell className="text-sm">
                      {membrosPorId.get(d.responsavelId ?? "")?.nome ?? "Não atribuído"}
                    </TableCell>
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
                    <p className="font-medium">
                      {empresasPorId.get(d.empresaId)?.razaoSocial ?? "Empresa não encontrada"}
                    </p>
                    <span className="tabular text-xs text-muted-foreground">v{d.versaoAtual}</span>
                  </div>
                  <div className="mt-2">
                    <StatusDiagnostico status={d.status} />
                  </div>
                  <div className="mt-2">
                    <Resumo d={d} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {membrosPorId.get(d.responsavelId ?? "")?.nome ?? "Não atribuído"} ·{" "}
                    {formatarDataHora(d.atualizadoEm)}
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
