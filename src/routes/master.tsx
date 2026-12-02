import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  Building2,
  ClipboardList,
  Loader2,
  LogOut,
  RefreshCw,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/agil";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CampoSenha } from "@/components/layout/CampoSenha";
import { SegurancaConta } from "@/components/layout/SegurancaConta";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  atribuirLeadGlobalBanco,
  criarAcessoEscritorioMaster,
  listarFatores,
  listarLeadsGlobaisBanco,
  listarLeadsMasterBanco,
  listarMembros,
  obterResumoMasterBanco,
  sair,
  selecionarEscritorioSessao,
  destinoDaSessao,
  type LeadCaptado,
  type Membro,
} from "@/services";
import { qSessao } from "@/contexts/papel";
import { meta } from "@/lib/meta";

const qResumo = queryOptions({
  queryKey: ["master", "resumo"],
  queryFn: obterResumoMasterBanco,
});
const qLeadsSemAtribuicao = queryOptions({
  queryKey: ["master", "leads", "sem-atribuicao"],
  queryFn: () => listarLeadsGlobaisBanco(0),
});
const qLeads = (pagina: number) =>
  queryOptions({
    queryKey: ["master", "leads", pagina],
    queryFn: () => listarLeadsMasterBanco(pagina),
  });

export const Route = createFileRoute("/master")({
  ssr: false,
  head: () => meta("Painel global", "Administração e indicadores globais do ÁgilConte."),
  beforeLoad: async ({ context }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (!sessao) throw redirect({ to: "/login" });
    if (!sessao.administradorSistema) throw redirect({ to: "/painel" });
    const destino = destinoDaSessao(sessao);
    if (destino && destino !== "/master") throw redirect({ to: destino });
    await Promise.all([
      context.queryClient.ensureQueryData(qResumo),
      context.queryClient.ensureQueryData(qLeadsSemAtribuicao),
      context.queryClient.ensureQueryData(qLeads(0)),
      context.queryClient.ensureQueryData({ queryKey: ["fatores"], queryFn: listarFatores }),
    ]);
  },
  component: PainelMaster,
});

function moeda(valor: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(valor);
}

function data(valor: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(valor));
}

function PainelMaster() {
  const { data: sessao } = useSuspenseQuery(qSessao);
  const { data: resumo } = useSuspenseQuery(qResumo);
  const { data: fila } = useSuspenseQuery(qLeadsSemAtribuicao);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [pagina, setPagina] = useState(0);
  const [emailNovo, setEmailNovo] = useState("");
  const [senhaInicial, setSenhaInicial] = useState("");
  const { data: leads } = useQuery(qLeads(pagina));
  const criarAcesso = useMutation({
    mutationFn: () => criarAcessoEscritorioMaster(emailNovo, senhaInicial),
    onSuccess: () => {
      setEmailNovo("");
      setSenhaInicial("");
      toast.success(
        "Acesso criado. No primeiro login, o usuário deverá trocar a senha e completar o cadastro do escritório.",
      );
    },
    onError: (erro) => {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível criar o acesso.");
    },
  });
  if (!sessao?.administradorSistema) return null;

  const abrirEscritorio = async (id: string) => {
    selecionarEscritorioSessao(id);
    await queryClient.invalidateQueries({ queryKey: ["sessao"] });
    await navigate({ to: "/painel" });
  };

  const encerrar = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await sair();
    navigate({ to: "/login", replace: true });
  };

  const kpis = [
    { titulo: "Escritórios", valor: resumo.totais.escritorios, Icone: Building2 },
    { titulo: "Empresas", valor: resumo.totais.empresas, Icone: Building2 },
    { titulo: "Diagnósticos", valor: resumo.totais.diagnosticos, Icone: ClipboardList },
    { titulo: "Leads recebidos", valor: resumo.totais.leads, Icone: UsersRound },
  ];

  return (
    <main className="min-h-screen bg-background-soft">
      <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b bg-background/95 px-4 backdrop-blur sm:px-8">
        <Link to="/master" aria-label="Painel global ÁgilConte">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <span className="hidden text-sm text-muted-foreground sm:inline">
            {sessao.nome || sessao.email} · Master
          </span>
          <Button variant="ghost" onClick={() => void queryClient.invalidateQueries()}>
            <RefreshCw className="size-4" /> Atualizar
          </Button>
          <Button variant="outline" onClick={() => void encerrar()}>
            <LogOut className="size-4" /> Sair
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-8">
        <section>
          <p className="text-sm font-medium text-secondary">ADMINISTRAÇÃO DA PLATAFORMA</p>
          <h1 className="mt-1 text-3xl font-semibold">Painel global</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Visão consolidada de escritórios, empresas, diagnósticos e captação. Leads sem
            distribuição ficam visíveis somente nesta área master.
          </p>
        </section>

        <SegurancaConta />

        <section aria-label="Indicadores globais" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map(({ titulo, valor, Icone }) => (
            <article key={titulo} className="rounded-2xl border bg-card p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{titulo}</p>
                <Icone className="size-4 text-secondary" />
              </div>
              <p className="mt-3 font-display text-3xl font-semibold tabular-nums">
                {valor.toLocaleString("pt-BR")}
              </p>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <div className="flex items-start gap-3">
            <UserPlus className="mt-1 size-5 shrink-0 text-secondary" />
            <div>
              <h2 className="text-lg font-semibold">Criar acesso de escritório</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Crie o login e a senha inicial. No primeiro acesso, a pessoa trocará a senha e
                preencherá os dados completos do escritório e do responsável.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                A senha não é enviada automaticamente; compartilhe-a por um canal seguro.
              </p>
            </div>
          </div>
          <form
            className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
            onSubmit={(evento) => {
              evento.preventDefault();
              criarAcesso.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="master-email-escritorio">E-mail de login</Label>
              <Input
                id="master-email-escritorio"
                type="email"
                autoComplete="off"
                required
                value={emailNovo}
                onChange={(evento) => setEmailNovo(evento.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="master-senha-escritorio">Senha inicial (mínimo 6 caracteres)</Label>
              <CampoSenha
                id="master-senha-escritorio"
                autoComplete="new-password"
                minLength={6}
                maxLength={128}
                required
                value={senhaInicial}
                onChange={(evento) => setSenhaInicial(evento.target.value)}
              />
            </div>
            <Button
              type="submit"
              disabled={
                !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailNovo.trim()) ||
                senhaInicial.length < 6 ||
                senhaInicial.length > 128 ||
                criarAcesso.isPending
              }
            >
              {criarAcesso.isPending && <Loader2 className="animate-spin" />}
              Criar acesso
            </Button>
          </form>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
          <div className="rounded-2xl border bg-card p-5">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Fila global de captação</h2>
                <p className="text-sm text-muted-foreground">
                  {resumo.totais.leadsSemAtribuicao} lead(s) aguardando escritório e responsável.
                </p>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                Somente master
              </span>
            </div>
            {fila.leads.length === 0 ? (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                Não há leads aguardando distribuição.
              </div>
            ) : (
              <div className="space-y-3">
                {fila.leads.map((lead) => (
                  <LeadAguardandoDistribuicao
                    key={lead.id}
                    lead={lead}
                    escritorios={sessao.vinculos.map((v) => v.escritorio)}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border bg-card p-5">
            <h2 className="text-lg font-semibold">Escritórios</h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Abra um contexto de escritório para operar nos dados dele.
            </p>
            {resumo.escritorios.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                Crie um acesso acima. O escritório aparecerá aqui depois que concluir o cadastro
                inicial.
              </div>
            ) : (
              <ul className="space-y-2">
                {resumo.escritorios.map((escritorio) => (
                  <li
                    key={escritorio.id}
                    className="flex items-center justify-between gap-3 rounded-xl border p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{escritorio.nome}</p>
                      <p className="text-xs text-muted-foreground">
                        {[escritorio.cidade, escritorio.uf].filter(Boolean).join(" / ") ||
                          "Localidade não informada"}{" "}
                        · {escritorio.empresas} empresas · {escritorio.leads} leads
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void abrirEscritorio(escritorio.id)}
                    >
                      Abrir
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Todos os leads</h2>
              <p className="text-sm text-muted-foreground">
                Histórico global por escritório e etapa; dados pessoais acessíveis somente ao master
                enquanto não distribuídos.
              </p>
            </div>
            <p className="text-sm tabular-nums text-muted-foreground">
              {leads?.total ?? 0} registros
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3 font-medium">Empresa / contato</th>
                  <th className="py-2 pr-3 font-medium">Escritório</th>
                  <th className="py-2 pr-3 font-medium">Etapa</th>
                  <th className="py-2 pr-3 font-medium">Faturamento</th>
                  <th className="py-2 font-medium">Recebido</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(leads?.leads ?? []).map((lead) => (
                  <tr key={lead.id}>
                    <td className="py-3 pr-3">
                      <p className="font-medium">{lead.razaoSocial}</p>
                      <p className="text-xs text-muted-foreground">{lead.nomeContato}</p>
                    </td>
                    <td className="py-3 pr-3 text-muted-foreground">
                      {sessao.vinculos.find((v) => v.escritorioId === lead.escritorioId)?.escritorio
                        .nome ?? "Aguardando distribuição"}
                    </td>
                    <td className="py-3 pr-3 capitalize">{lead.etapa}</td>
                    <td className="py-3 pr-3 tabular-nums">{moeda(lead.faturamentoDeclarado)}</td>
                    <td className="py-3 text-muted-foreground">{data(lead.criadoEm)}</td>
                  </tr>
                ))}
                {!leads?.leads.length && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">
                      Ainda não há leads captados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagina === 0}
              onClick={() => setPagina((atual) => Math.max(0, atual - 1))}
            >
              Anterior
            </Button>
            <span className="text-xs text-muted-foreground">Página {pagina + 1}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={!leads || (pagina + 1) * 50 >= leads.total}
              onClick={() => setPagina((atual) => atual + 1)}
            >
              Próxima
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}

function LeadAguardandoDistribuicao({
  lead,
  escritorios,
}: {
  lead: LeadCaptado;
  escritorios: {
    id: string;
    nome: string;
    cnpj: string;
    cidade: string | null;
    uf: string | null;
    slug_publico: string;
  }[];
}) {
  const [escritorioId, setEscritorioId] = useState("");
  const [responsavelId, setResponsavelId] = useState("");
  const queryClient = useQueryClient();
  const { data: membros = [] } = useQuery({
    queryKey: ["master", "membros", escritorioId],
    queryFn: () => listarMembros(escritorioId),
    enabled: !!escritorioId,
  });
  const distribuir = useMutation({
    mutationFn: () => atribuirLeadGlobalBanco(lead.id, escritorioId, responsavelId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["master", "leads"] }),
        queryClient.invalidateQueries({ queryKey: ["master", "resumo"] }),
      ]);
      toast.success("Lead distribuído ao escritório e responsável.");
    },
    onError: (erro) => {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível distribuir o lead.");
    },
  });

  useEffect(() => setResponsavelId(""), [escritorioId]);

  return (
    <article className="rounded-xl border p-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{lead.razaoSocial}</h3>
          <p className="text-sm text-muted-foreground">
            {lead.nomeContato} · {lead.telefone}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            CNPJ {lead.cnpj} · {lead.email} · {moeda(lead.faturamentoDeclarado)}
          </p>
        </div>
        <time className="text-xs text-muted-foreground">{data(lead.criadoEm)}</time>
      </div>
      {escritorios.length === 0 ? (
        <p className="mt-4 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          Cadastre um escritório antes de distribuir este lead.
        </p>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <Select value={escritorioId || "__nenhum"} onValueChange={setEscritorioId}>
            <SelectTrigger aria-label="Escritório de destino">
              <SelectValue placeholder="Escolha o escritório" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__nenhum">Escolha o escritório</SelectItem>
              {escritorios.map((escritorio) => (
                <SelectItem key={escritorio.id} value={escritorio.id}>
                  {escritorio.nome}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={responsavelId || "__nenhum"}
            onValueChange={setResponsavelId}
            disabled={!escritorioId}
          >
            <SelectTrigger aria-label="Responsável pelo lead">
              <SelectValue placeholder="Escolha o responsável" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__nenhum">Escolha o responsável</SelectItem>
              {membros
                .filter((membro: Membro) => membro.ativo && membro.papel !== "leitura")
                .map((membro) => (
                  <SelectItem key={membro.userId} value={membro.userId}>
                    {membro.nome}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <Button
            disabled={!escritorioId || !responsavelId || distribuir.isPending}
            onClick={() => distribuir.mutate()}
          >
            Distribuir
          </Button>
        </div>
      )}
    </article>
  );
}
