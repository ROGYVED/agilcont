import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CabecalhoPagina,
  CNPJ,
  EsqueletoLista,
  ErroRota,
  EstadoVazio,
  FiltroSelect,
  RegimeBadge,
  SituacaoBadge,
  TODOS,
  rotulosRegime,
} from "@/components/agil";
import { excluirEmpresaBanco, listarEmpresasBanco, listarMembros } from "@/services";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";
import { apenasDigitos } from "@/lib/formatos";
import { mensagemErro } from "@/lib/acesso";
import { meta } from "@/lib/meta";

const qEmpresas = (esc: string) =>
  queryOptions({ queryKey: ["empresas", esc], queryFn: () => listarEmpresasBanco(esc) });
const qMembrosEsc = (esc: string) =>
  queryOptions({ queryKey: ["membros", esc], queryFn: () => listarMembros(esc) });

export const Route = createFileRoute("/_sistema/empresas/")({
  head: () =>
    meta(
      "Empresas",
      "Lista de empresas atendidas pelo escritório, com regime, situação e último diagnóstico.",
    ),
  loader: async ({ context }) => {
    const s = await context.queryClient.ensureQueryData(qSessao);
    const esc = s!.atual!.escritorioId;
    await Promise.all([
      context.queryClient.ensureQueryData(qEmpresas(esc)),
      context.queryClient.ensureQueryData(qMembrosEsc(esc)),
    ]);
  },
  pendingComponent: () => <EsqueletoLista n={8} />,
  errorComponent: ErroRota,
  component: Empresas,
});

const situacoes = [
  { valor: "ativa", rotulo: "Ativa" },
  { valor: "inapta", rotulo: "Inapta" },
  { valor: "baixada", rotulo: "Baixada" },
  { valor: "suspensa", rotulo: "Suspensa" },
  { valor: "nula", rotulo: "Nula" },
];

function Empresas() {
  const { atual } = useSessao();
  const { data: empresas } = useSuspenseQuery(qEmpresas(atual.escritorioId));
  const { data: membros } = useSuspenseQuery(qMembrosEsc(atual.escritorioId));
  const responsaveis = membros.filter((m) => m.ativo);
  const nomeResp = (id: string) => membros.find((m) => m.userId === id)?.nome ?? "—";
  const { permissoes } = usePapel();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState("");
  const [regime, setRegime] = useState(TODOS);
  const [situacao, setSituacao] = useState(TODOS);
  const [resp, setResp] = useState(TODOS);
  const [empresaParaExcluir, setEmpresaParaExcluir] = useState<{
    id: string;
    razaoSocial: string;
  } | null>(null);
  const exclusao = useMutation({
    mutationFn: (id: string) => excluirEmpresaBanco(atual.escritorioId, id),
    onSuccess: async (_resultado, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["empresas", atual.escritorioId] }),
        queryClient.invalidateQueries({ queryKey: ["empresa", id] }),
        queryClient.invalidateQueries({ queryKey: ["diagnosticos"] }),
        queryClient.invalidateQueries({ queryKey: ["diagnosticos", "resumo"] }),
        queryClient.invalidateQueries({ queryKey: ["painel"] }),
      ]);
      setEmpresaParaExcluir(null);
      toast.success("Empresa e dados vinculados excluídos.");
    },
    onError: (erro) => {
      toast.error(mensagemErro(erro, "Não foi possível excluir a empresa."));
    },
  });

  const filtradas = useMemo(() => {
    const t = busca.trim().toLowerCase();
    const d = apenasDigitos(t);
    return empresas.filter(
      (e) =>
        (!t ||
          e.razaoSocial.toLowerCase().includes(t) ||
          e.nomeFantasia.toLowerCase().includes(t) ||
          (d.length > 0 && apenasDigitos(e.cnpj).includes(d))) &&
        (regime === TODOS || e.regimeAtual === regime) &&
        (situacao === TODOS || e.situacao === situacao) &&
        (resp === TODOS || e.responsavelId === resp),
    );
  }, [empresas, busca, regime, situacao, resp]);
  const limpar = () => {
    setBusca("");
    setRegime(TODOS);
    setSituacao(TODOS);
    setResp(TODOS);
  };
  const abrir = (id: string) => navigate({ to: "/empresas/$id", params: { id } });

  return (
    <div>
      <CabecalhoPagina
        titulo="Empresas"
        descricao={`${empresas.length} empresas atendidas`}
        acoes={
          permissoes.podeEditar && (
            <Button asChild variant="assinatura">
              <Link to="/empresas/nova">
                <Plus />
                Nova empresa
              </Link>
            </Button>
          )
        }
      />
      <div className="mb-4 flex flex-col gap-2 lg:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou CNPJ"
            aria-label="Buscar por nome ou CNPJ"
            className="h-10 rounded-xl bg-background pl-9"
          />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:flex">
          <FiltroSelect
            rotulo="Regime"
            valor={regime}
            aoMudar={setRegime}
            opcoes={(["simples", "presumido", "real", "mei"] as const).map((r) => ({
              valor: r,
              rotulo: rotulosRegime[r],
            }))}
          />
          <FiltroSelect
            rotulo="Situação"
            valor={situacao}
            aoMudar={setSituacao}
            opcoes={situacoes}
          />
          <FiltroSelect
            rotulo="Responsável"
            valor={resp}
            aoMudar={setResp}
            opcoes={responsaveis.map((u) => ({ valor: u.userId, rotulo: u.nome }))}
          />
        </div>
      </div>

      {empresas.length === 0 ? (
        <EstadoVazio
          icone="pasta"
          titulo="Nenhuma empresa cadastrada"
          descricao="Cadastre a primeira empresa atendida pelo escritório."
          acao={
            permissoes.podeEditar && (
              <Button asChild variant="assinatura">
                <Link to="/empresas/nova">
                  <Plus />
                  Nova empresa
                </Link>
              </Button>
            )
          }
        />
      ) : filtradas.length === 0 ? (
        <EstadoVazio
          icone="lupa"
          titulo="Nenhuma empresa encontrada"
          descricao="Ajuste a busca ou os filtros."
          acao={
            <Button variant="outline" onClick={limpar}>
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
                  <TableHead>Razão social</TableHead>
                  <TableHead>CNPJ</TableHead>
                  <TableHead>Regime atual</TableHead>
                  <TableHead>Situação</TableHead>
                  <TableHead>Último diagnóstico</TableHead>
                  <TableHead>Responsável</TableHead>
                  {permissoes.podeExcluirEmpresa && (
                    <TableHead className="w-16 text-right">Ações</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtradas.map((e) => (
                  <TableRow key={e.id} className="cursor-pointer" onClick={() => abrir(e.id)}>
                    <TableCell>
                      <Link
                        to="/empresas/$id"
                        params={{ id: e.id }}
                        className="font-medium hover:text-secondary"
                        onClick={(ev) => ev.stopPropagation()}
                      >
                        {e.razaoSocial}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <CNPJ valor={e.cnpj} className="text-muted-foreground" />
                    </TableCell>
                    <TableCell>
                      <RegimeBadge regime={e.regimeAtual} />
                    </TableCell>
                    <TableCell>
                      <SituacaoBadge situacao={e.situacao} />
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-muted-foreground">Nenhum</span>
                    </TableCell>
                    <TableCell className="text-sm">{nomeResp(e.responsavelId)}</TableCell>
                    {permissoes.podeExcluirEmpresa && (
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Excluir ${e.razaoSocial}`}
                          title="Excluir empresa"
                          disabled={exclusao.isPending}
                          onClick={(event) => {
                            event.stopPropagation();
                            setEmpresaParaExcluir({ id: e.id, razaoSocial: e.razaoSocial });
                          }}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-3 md:hidden">
            {filtradas.map((e) => (
              <li key={e.id} className="flex items-start gap-2 rounded-2xl border bg-card p-4">
                <Link
                  to="/empresas/$id"
                  params={{ id: e.id }}
                  className="min-w-0 flex-1 active:bg-accent"
                >
                  <p className="font-medium">{e.razaoSocial}</p>
                  <CNPJ valor={e.cnpj} className="text-sm text-muted-foreground" />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <RegimeBadge regime={e.regimeAtual} />
                    <SituacaoBadge situacao={e.situacao} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Responsável: {nomeResp(e.responsavelId)}
                  </p>
                </Link>
                {permissoes.podeExcluirEmpresa && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Excluir ${e.razaoSocial}`}
                    title="Excluir empresa"
                    disabled={exclusao.isPending}
                    onClick={() => setEmpresaParaExcluir({ id: e.id, razaoSocial: e.razaoSocial })}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <AlertDialog
        open={empresaParaExcluir !== null}
        onOpenChange={(aberto) => {
          if (!aberto && !exclusao.isPending) setEmpresaParaExcluir(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir {empresaParaExcluir?.razaoSocial}?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é permanente e também excluirá os diagnósticos e demais dados vinculados a
              esta empresa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={exclusao.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={exclusao.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                if (empresaParaExcluir) exclusao.mutate(empresaParaExcluir.id);
              }}
            >
              {exclusao.isPending ? "Excluindo..." : "Excluir empresa"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
