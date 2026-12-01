import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Building2, ClipboardList, Hourglass, FileCheck2, Plus, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CartaoVidro,
  Numero,
  StatusDiagnostico,
  LinhaDoTempo,
  EsqueletoCartoes,
  EsqueletoLista,
  EstadoErro,
  EstadoVazio,
  AvisoRevisao,
} from "@/components/agil";
import { Cena3DPainel } from "@/components/cena3d";
import {
  listarEmpresasBanco,
  listarAuditoria,
  listarMembros,
  listarDiagnosticosBanco,
} from "@/services";
import { descreverEvento } from "@/lib/auditoria";
import { formatarDataHora, saudacao } from "@/lib/formatos";
import { meta } from "@/lib/meta";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";

const qDiagnosticos = (esc: string) =>
  queryOptions({
    queryKey: ["diagnosticos", esc],
    queryFn: () => listarDiagnosticosBanco(esc),
  });
const qEmpresas = (esc: string) =>
  queryOptions({ queryKey: ["empresas", esc], queryFn: () => listarEmpresasBanco(esc) });
const qMembros = (esc: string) =>
  queryOptions({ queryKey: ["membros", esc], queryFn: () => listarMembros(esc) });

export const Route = createFileRoute("/_sistema/painel")({
  head: () =>
    meta(
      "Painel",
      "Visão geral da carteira de empresas e dos diagnósticos tributários do escritório.",
    ),
  loader: async ({ context }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (!sessao?.atual) return;
    const esc = sessao.atual.escritorioId;
    await Promise.all([
      context.queryClient.ensureQueryData(qDiagnosticos(esc)),
      context.queryClient.ensureQueryData(qEmpresas(esc)),
      context.queryClient.ensureQueryData(qMembros(esc)),
    ]);
  },
  pendingComponent: CarregandoPainel,
  errorComponent: ErroPainel,
  component: Painel,
});

function CarregandoPainel() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-44 rounded-3xl" />
      <EsqueletoCartoes />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EsqueletoLista />
        </div>
        <EsqueletoLista n={4} />
      </div>
    </div>
  );
}

function ErroPainel() {
  const router = useRouter();
  return (
    <EstadoErro
      mensagem="Não foi possível carregar o Painel."
      onTentar={() => router.invalidate()}
    />
  );
}

function Saudacao({ nome }: { nome: string }) {
  // Calculada no navegador para evitar divergência com o servidor.
  const [texto, setTexto] = useState("Olá");
  useEffect(
    () =>
      setTexto(
        saudacao(
          Number(
            new Intl.DateTimeFormat("pt-BR", {
              hour: "numeric",
              hour12: false,
              timeZone: "America/Sao_Paulo",
            }).format(new Date()),
          ),
        ),
      ),
    [],
  );
  return (
    <>
      {texto}, {nome}
    </>
  );
}

function Painel() {
  const sessao = useSessao();
  const { data: empresas } = useSuspenseQuery(qEmpresas(sessao.atual.escritorioId));
  const { data: diagnosticos } = useSuspenseQuery(qDiagnosticos(sessao.atual.escritorioId));
  const { data: membros } = useSuspenseQuery(qMembros(sessao.atual.escritorioId));
  const { permissoes } = usePapel();
  const reduzir = useReducedMotion();
  const primeiroNome = (sessao.nome || sessao.email).split(/[\s@]/)[0]!;
  const porResponsavel = membros
    .filter((m) => m.ativo && m.papel !== "leitura")
    .map((usuario) => {
      const doResponsavel = diagnosticos.filter((d) => d.responsavelId === usuario.userId);
      return {
        usuario,
        aguardandoDados: doResponsavel.filter((d) => d.status === "aguardando_dados").length,
        emRevisao: doResponsavel.filter((d) => d.status === "em_revisao").length,
        outros: doResponsavel.filter((d) =>
          ["rascunho", "pronto_calcular", "calculado"].includes(d.status),
        ).length,
      };
    });
  const aguardandoDados = diagnosticos.filter((d) => d.status === "aguardando_dados").length;
  const aguardandoRevisao = diagnosticos.filter((d) => d.status === "em_revisao").length;
  const emAndamento = diagnosticos.filter((d) =>
    ["rascunho", "aguardando_dados", "pronto_calcular", "calculado"].includes(d.status),
  ).length;

  const indicadores = [
    {
      rotulo: "Empresas atendidas",
      valor: empresas.length,
      Icone: Building2,
      cor: "text-secondary",
      fundo: "bg-secondary-soft",
    },
    {
      rotulo: "Diagnósticos em andamento",
      valor: emAndamento,
      Icone: ClipboardList,
      cor: "text-primary-strong",
      fundo: "bg-primary-soft",
    },
    {
      rotulo: "Aguardando dados",
      valor: aguardandoDados,
      Icone: Hourglass,
      cor: "text-warning-strong",
      fundo: "bg-warning-soft",
    },
    {
      rotulo: "Aguardando revisão",
      valor: aguardandoRevisao,
      Icone: FileCheck2,
      cor: "text-secondary",
      fundo: "bg-secondary-soft",
    },
  ];
  const recentes = [...diagnosticos]
    .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
    .slice(0, 5);
  const maxPend = Math.max(
    1,
    ...porResponsavel.map((p) => p.aguardandoDados + p.emRevisao + p.outros),
  );
  const valoresCena = porResponsavel.map((p) => p.aguardandoDados + p.emRevisao + p.outros + 1);

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border bg-background sombra-vidro">
        <Cena3DPainel valores={valoresCena} className="absolute inset-0" />
        <div className="pointer-events-none relative z-10 flex min-h-44 flex-col justify-between gap-4 bg-gradient-to-r from-background via-background/80 to-transparent p-6 sm:min-h-52 sm:p-8">
          <div>
            <p className="text-sm font-medium text-secondary">{sessao.atual.escritorio.nome}</p>
            <h1 className="mt-1 text-3xl font-semibold sm:text-4xl">
              <Saudacao nome={primeiroNome} />
            </h1>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              {empresas.length} {empresas.length === 1 ? "empresa" : "empresas"} na carteira.
            </p>
          </div>
          {permissoes.podeEditar && (
            <div className="pointer-events-auto flex flex-wrap gap-2">
              <Button asChild variant="assinatura">
                <Link to="/diagnosticos/novo">
                  <Plus />
                  Novo diagnóstico
                </Link>
              </Button>
              <Button asChild variant="outline" className="bg-background/80">
                <Link to="/empresas/nova">
                  <Building2 />
                  Nova empresa
                </Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      <section aria-label="Indicadores" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {indicadores.map((i, n) => (
          <motion.div
            key={i.rotulo}
            initial={reduzir ? false : { y: 10 }}
            animate={{ y: 0 }}
            transition={{ delay: n * 0.05, duration: 0.25 }}
          >
            <CartaoVidro destaque className="h-full p-4 sm:p-5">
              <div className={`mb-3 grid size-9 place-items-center rounded-xl ${i.fundo}`}>
                <i.Icone className={`size-5 ${i.cor}`} strokeWidth={1.75} />
              </div>
              <p className="font-display text-3xl font-semibold">
                <Numero valor={i.valor} />
              </p>
              <p className="text-sm text-muted-foreground">{i.rotulo}</p>
            </CartaoVidro>
          </motion.div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <CartaoVidro className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Diagnósticos recentes</h2>
            <Link
              to="/diagnosticos"
              className="inline-flex items-center gap-1 text-sm font-medium text-secondary hover:underline"
            >
              Ver todos <ArrowRight className="size-4" />
            </Link>
          </div>
          {recentes.length === 0 ? (
            <EstadoVazio
              icone="calculadora"
              titulo="Nenhum diagnóstico ainda"
              descricao="Crie o primeiro diagnóstico para comparar os regimes."
            />
          ) : (
            <ul className="divide-y">
              {recentes.map((d) => {
                const empresa = empresas.find((e) => e.id === d.empresaId);
                const resp = membros.find((m) => m.userId === d.responsavelId);
                return (
                  <li
                    key={d.id}
                    className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{empresa?.razaoSocial ?? "Empresa"}</p>
                      <p className="text-xs text-muted-foreground">
                        {resp?.nome ?? "Sem responsável"} · v{d.versaoAtual}
                      </p>
                    </div>
                    <StatusDiagnostico status={d.status} />
                    <time className="tabular text-xs text-muted-foreground sm:w-32 sm:text-right">
                      {formatarDataHora(d.atualizadoEm)}
                    </time>
                  </li>
                );
              })}
            </ul>
          )}
        </CartaoVidro>

        <CartaoVidro>
          <h2 className="mb-4 text-lg font-semibold">Pendências por responsável</h2>
          {porResponsavel.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum responsável ativo para exibir pendências.
            </p>
          ) : (
            <ul className="space-y-4">
              {porResponsavel.map((p) => {
                const total = p.aguardandoDados + p.emRevisao + p.outros;
                return (
                  <li key={p.usuario.userId}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{p.usuario.nome}</span>
                      <span className="tabular text-muted-foreground">{total}</span>
                    </div>
                    <div
                      className="flex h-2.5 overflow-hidden rounded-full bg-muted"
                      style={{ width: `${Math.max(8, (total / maxPend) * 100)}%` }}
                    >
                      <span className="bg-warning" style={{ flex: p.aguardandoDados }} />
                      <span className="bg-secondary" style={{ flex: p.emRevisao }} />
                      <span className="bg-sky" style={{ flex: p.outros }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-warning" />
              Aguardando dados
            </span>
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-secondary" />
              Em revisão
            </span>
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full bg-sky" />
              Outros
            </span>
          </div>
        </CartaoVidro>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <CartaoVidro className="lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold">
            {permissoes.verAuditoria ? "Atividades recentes" : "Empresas recentes"}
          </h2>
          {permissoes.verAuditoria ? (
            <AtividadesRecentes escritorioId={sessao.atual.escritorioId} />
          ) : empresas.length === 0 ? (
            <EstadoVazio icone="pasta" titulo="Nenhuma empresa cadastrada" />
          ) : (
            <ul className="divide-y">
              {[...empresas]
                .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
                .slice(0, 6)
                .map((e) => (
                  <li key={e.id} className="py-2.5">
                    <Link
                      to="/empresas/$id"
                      params={{ id: e.id }}
                      className="font-medium hover:underline"
                    >
                      {e.razaoSocial}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Cadastrada em {formatarDataHora(e.criadoEm)}
                    </p>
                  </li>
                ))}
            </ul>
          )}
        </CartaoVidro>
        <div className="space-y-3">
          <AvisoRevisao>
            Todos os resultados são cenários estimados, sujeitos à revisão do contador.
          </AvisoRevisao>
        </div>
      </div>
    </div>
  );
}

function AtividadesRecentes({ escritorioId }: { escritorioId: string }) {
  const { data: membros = [] } = useQuery({
    queryKey: ["membros", escritorioId],
    queryFn: () => listarMembros(escritorioId),
  });
  const { data, isLoading, isError } = useQuery({
    queryKey: ["auditoria", escritorioId, "recentes"],
    queryFn: () => listarAuditoria(escritorioId, { pagina: 0 }),
  });
  if (isLoading) return <EsqueletoLista n={4} />;
  if (isError)
    return (
      <p className="text-sm text-muted-foreground">Não foi possível carregar as atividades.</p>
    );
  const linhas = (data?.linhas ?? []).slice(0, 8);
  if (!linhas.length) return <EstadoVazio icone="pasta" titulo="Nenhuma atividade ainda" />;
  return (
    <LinhaDoTempo
      itens={linhas.map((a) => ({
        id: String(a.id),
        dataHora: a.ocorrido_em,
        titulo: (
          <>
            <span className="font-medium">
              {membros.find((m) => m.userId === a.usuario_id)?.nome ?? "Sistema"}
            </span>{" "}
            {descreverEvento(a.evento)}
          </>
        ),
      }))}
    />
  );
}
