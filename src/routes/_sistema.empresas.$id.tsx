import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, UserRound, ArrowRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CartaoVidro,
  CNPJ,
  ErroRota,
  EstadoVazio,
  LinhaDoTempo,
  OrigemBadge,
  RegimeBadge,
  SituacaoBadge,
  StatusDiagnostico,
  EsqueletoLista,
  AvisoPendente,
  FaixaDemonstracao,
} from "@/components/agil";
import {
  obterEmpresaBanco,
  listarDiagnosticosDaEmpresa,
  listarMembros,
  listarAuditoria,
  destinoDiagnostico,
} from "@/services";
import type { EmpresaBanco } from "@/services";
import type { Origem } from "@/mocks/tipos";
import { qSessao, useSessao, usePapel } from "@/contexts/papel";
import { formatarData, formatarDataHora } from "@/lib/formatos";
import { descreverEvento } from "@/lib/auditoria";
import { meta } from "@/lib/meta";

const qEmpresa = (id: string) =>
  queryOptions({ queryKey: ["empresa", id], queryFn: () => obterEmpresaBanco(id) });
const qDiags = (id: string) =>
  queryOptions({
    queryKey: ["empresa", id, "diagnosticos"],
    queryFn: () => listarDiagnosticosDaEmpresa(id),
  });
const qMembros = (escritorioId: string) =>
  queryOptions({ queryKey: ["membros", escritorioId], queryFn: () => listarMembros(escritorioId) });

export const Route = createFileRoute("/_sistema/empresas/$id")({
  loader: async ({ context, params }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    const [empresa] = await Promise.all([
      context.queryClient.ensureQueryData(qEmpresa(params.id)),
      context.queryClient.ensureQueryData(qDiags(params.id)),
      sessao?.atual
        ? context.queryClient.ensureQueryData(qMembros(sessao.atual.escritorioId))
        : null,
    ]);
    if (!empresa) throw notFound();
    return { titulo: empresa.razaoSocial };
  },
  head: ({ loaderData }) =>
    meta(
      loaderData?.titulo ?? "Empresa",
      "Dados cadastrais, estabelecimentos, diagnósticos e histórico da empresa.",
    ),
  pendingComponent: () => (
    <div className="space-y-4">
      <Skeleton className="h-28 rounded-2xl" />
      <EsqueletoLista />
    </div>
  ),
  errorComponent: ErroRota,
  notFoundComponent: () => (
    <EstadoVazio
      icone="lupa"
      titulo="Empresa não encontrada"
      descricao="Ela pode ter sido removida ou pertencer a outro escritório."
      acao={
        <Button asChild variant="outline">
          <Link to="/empresas">Voltar às empresas</Link>
        </Button>
      }
    />
  ),
  component: PaginaEmpresa,
});

/** Origem gravada em `origem_campos` → selo exibido. Campo sem origem = não informado. */
function origemDe(e: EmpresaBanco, campo: string): Origem | null {
  const o = e.origemCampos[campo];
  if (o === "usuario" || o === "base_cnpj" || o === "documento" || o === "ia") return o;
  return null;
}

function Historico({ empresaId, escritorioId }: { empresaId: string; escritorioId: string }) {
  const { permissoes } = usePapel();
  const { data: membros = [] } = useQuery(qMembros(escritorioId));
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["auditoria", escritorioId, "empresa", empresaId],
    queryFn: () => listarAuditoria(escritorioId, { empresa: empresaId, pagina: 0 }),
    enabled: permissoes.verAuditoria,
  });
  if (!permissoes.verAuditoria) {
    return (
      <EstadoVazio
        icone="cofre"
        titulo="Histórico restrito"
        descricao="Disponível para administrador e contador."
      />
    );
  }
  if (isLoading) return <EsqueletoLista n={4} />;
  if (isError) {
    return (
      <div className="text-sm text-muted-foreground">
        Não foi possível carregar o histórico.{" "}
        <Button variant="link" onClick={() => refetch()}>
          Tentar de novo
        </Button>
      </div>
    );
  }
  const linhas = data?.linhas ?? [];
  if (!linhas.length)
    return (
      <EstadoVazio
        icone="pasta"
        titulo="Sem histórico"
        descricao="Nenhum evento registrado ainda."
      />
    );
  return (
    <LinhaDoTempo
      itens={linhas.map((h) => ({
        id: String(h.id),
        dataHora: h.ocorrido_em,
        titulo: (
          <>
            <span className="font-medium">
              {membros.find((m) => m.userId === h.usuario_id)?.nome ?? "Sistema"}
            </span>{" "}
            {descreverEvento(h.evento)}
          </>
        ),
      }))}
    />
  );
}

function PaginaEmpresa() {
  const { id } = Route.useParams();
  const { atual } = useSessao();
  const { permissoes } = usePapel();
  const { data: empresa } = useSuspenseQuery(qEmpresa(id));
  const { data: diags } = useSuspenseQuery(qDiags(id));
  const { data: membros } = useSuspenseQuery(qMembros(atual.escritorioId));
  if (!empresa) return null;

  const resp = membros.find((m) => m.userId === empresa.responsavelId);
  const situacaoInformada = origemDe(empresa, "situacao") !== null;
  const dados: { rotulo: string; valor: string; campo: string }[] = [
    { rotulo: "Nome fantasia", valor: empresa.nomeFantasia, campo: "nome_fantasia" },
    {
      rotulo: "Situação cadastral",
      valor: situacaoInformada
        ? empresa.situacao[0]!.toUpperCase() + empresa.situacao.slice(1)
        : "",
      campo: "situacao",
    },
    { rotulo: "CNAE principal", valor: empresa.cnaePrincipal, campo: "cnae_principal" },
    {
      rotulo: "CNAEs secundários",
      valor: empresa.cnaesSecundarios.join("; "),
      campo: "cnaes_secundarios",
    },
    { rotulo: "Natureza jurídica", valor: empresa.naturezaJuridica, campo: "natureza_juridica" },
    {
      rotulo: "Município/UF",
      valor: [empresa.municipio, empresa.uf].filter(Boolean).join("/"),
      campo: "municipio",
    },
    {
      rotulo: "Data de abertura",
      valor: empresa.abertura ? formatarData(empresa.abertura) : "",
      campo: "abertura",
    },
    {
      rotulo: "Opção pelo Simples",
      valor: origemDe(empresa, "optante_simples")
        ? empresa.optanteSimples
          ? "Optante"
          : "Não optante"
        : "",
      campo: "optante_simples",
    },
    {
      rotulo: "Opção pelo MEI",
      valor: origemDe(empresa, "optante_mei")
        ? empresa.optanteMei
          ? "Optante"
          : "Não optante"
        : "",
      campo: "optante_mei",
    },
  ];
  const ordenados = [...diags].sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm));
  const restrita = situacaoInformada && empresa.situacao !== "ativa";

  return (
    <div>
      <CartaoVidro className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <div className="hidden size-12 shrink-0 place-items-center rounded-xl bg-secondary-soft sm:grid">
            <Building2 className="size-6 text-secondary" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-semibold">{empresa.razaoSocial}</h1>
            <CNPJ valor={empresa.cnpj} className="text-sm text-muted-foreground" />
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <RegimeBadge regime={empresa.regimeAtual} />
              {situacaoInformada && <SituacaoBadge situacao={empresa.situacao} />}
              <span className="ml-1 inline-flex items-center gap-1 text-sm text-muted-foreground">
                <UserRound className="size-4" />
                {resp?.nome ?? "Sem responsável"}
              </span>
            </div>
          </div>
        </div>
        {permissoes.podeEditar && (
          <Button asChild variant="assinatura">
            <Link to="/diagnosticos/novo" search={{ empresa: empresa.id }}>
              <Plus />
              Novo diagnóstico
            </Link>
          </Button>
        )}
      </CartaoVidro>
      {restrita && (
        <AvisoPendente className="mb-4">
          Situação cadastral {empresa.situacao}: as conclusões dos diagnósticos ficam limitadas até
          a regularização.
        </AvisoPendente>
      )}

      <Tabs defaultValue="visao">
        <TabsList className="mb-4 h-auto w-full justify-start overflow-x-auto rounded-xl bg-background p-1 sm:w-auto">
          <TabsTrigger value="visao">Visão geral</TabsTrigger>
          <TabsTrigger value="estab">Estabelecimentos</TabsTrigger>
          <TabsTrigger value="diag">Diagnósticos</TabsTrigger>
          <TabsTrigger value="hist">Histórico</TabsTrigger>
        </TabsList>

        <TabsContent value="visao">
          <CartaoVidro>
            <dl className="grid gap-x-6 sm:grid-cols-2">
              {dados.map((d) => {
                const origem = origemDe(empresa, d.campo);
                return (
                  <div key={d.rotulo} className="border-b py-3">
                    <dt className="text-xs font-medium text-muted-foreground">{d.rotulo}</dt>
                    {d.valor ? (
                      <>
                        <dd className="mt-0.5 text-sm">{d.valor}</dd>
                        {origem && (
                          <dd className="mt-1 flex flex-wrap items-center gap-2">
                            <OrigemBadge origem={origem} />
                            {origem === "base_cnpj" && empresa.referenciaBase && (
                              <span className="text-xs text-muted-foreground">
                                Referência: {empresa.referenciaBase}
                              </span>
                            )}
                          </dd>
                        )}
                      </>
                    ) : (
                      <dd className="mt-0.5 text-sm text-muted-foreground">Não informado</dd>
                    )}
                  </div>
                );
              })}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">
              Cadastrada em {formatarDataHora(empresa.criadoEm)} · atualizada em{" "}
              {formatarDataHora(empresa.atualizadoEm)}
            </p>
          </CartaoVidro>
        </TabsContent>

        <TabsContent value="estab">
          {empresa.estabelecimentos.length === 0 ? (
            <EstadoVazio
              icone="pasta"
              titulo="Nenhum estabelecimento cadastrado"
              descricao="Os estabelecimentos virão da consulta à base de CNPJ."
            />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {empresa.estabelecimentos.map((e) => (
                <li key={e.cnpj} className="rounded-2xl border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{e.tipo}</span>
                    <SituacaoBadge situacao={e.situacao} />
                  </div>
                  <CNPJ valor={e.cnpj} className="text-sm text-muted-foreground" />
                  <p className="mt-1 text-sm">{[e.municipio, e.uf].filter(Boolean).join("/")}</p>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="diag">
          <FaixaDemonstracao />
          {ordenados.length === 0 ? (
            <EstadoVazio
              icone="calculadora"
              titulo="Nenhum diagnóstico"
              descricao="Crie o primeiro diagnóstico desta empresa."
              acao={
                permissoes.podeEditar && (
                  <Button asChild variant="assinatura">
                    <Link to="/diagnosticos/novo" search={{ empresa: empresa.id }}>
                      Novo diagnóstico
                    </Link>
                  </Button>
                )
              }
            />
          ) : (
            <ul className="space-y-3">
              {ordenados.map((d) => (
                <li key={d.id} className="rounded-2xl border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Diagnóstico · v{d.versao}</span>
                      <StatusDiagnostico status={d.status} />
                    </div>
                    <Link
                      to={
                        destinoDiagnostico(d) === "coleta"
                          ? "/diagnosticos/$id/coleta"
                          : "/diagnosticos/$id/comparacao"
                      }
                      params={{ id: d.id }}
                      className="inline-flex items-center gap-1 text-sm font-medium text-secondary hover:underline"
                    >
                      Abrir <ArrowRight className="size-4" />
                    </Link>
                  </div>
                  <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                    {[...d.versoes].reverse().map((v) => (
                      <li key={v.versao}>
                        <span className="tabular">
                          v{v.versao} · {formatarDataHora(v.data)}
                        </span>{" "}
                        · {v.mudanca}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="hist">
          <CartaoVidro>
            <Historico empresaId={empresa.id} escritorioId={atual.escritorioId} />
          </CartaoVidro>
        </TabsContent>
      </Tabs>
    </div>
  );
}
