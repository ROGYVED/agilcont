import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  Check,
  ClipboardCheck,
  FileSearch,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/agil";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/")({
  head: () =>
    meta(
      "Inteligência tributária",
      "Inteligência tributária para escritórios contábeis. Organize dados, compare cenários e conduza cada decisão com clareza.",
    ),
  component: PaginaInicial,
});

const etapas = [
  {
    numero: "01",
    Icone: FileSearch,
    titulo: "Dados em contexto",
    descricao:
      "Organize informações cadastrais, faturamento e pendências para entender o cenário de cada empresa.",
  },
  {
    numero: "02",
    Icone: BarChart3,
    titulo: "Cenários comparáveis",
    descricao:
      "Visualize as alternativas tributárias lado a lado, com premissas e dados que sustentam cada análise.",
  },
  {
    numero: "03",
    Icone: ClipboardCheck,
    titulo: "Decisão acompanhada",
    descricao:
      "Registre revisões e próximos passos em um fluxo claro para toda a equipe do escritório.",
  },
];

function PaginaInicial() {
  const reduzirMovimento = useReducedMotion();
  return (
    <main className="min-h-screen overflow-hidden bg-background">
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" aria-label="ÁgilConte — início">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <a className="transition-colors hover:text-foreground" href="#plataforma">
            Plataforma
          </a>
          <a className="transition-colors hover:text-foreground" href="#diagnostico">
            Pré-diagnóstico
          </a>
          <a className="transition-colors hover:text-foreground" href="#seguranca">
            Segurança
          </a>
          <a className="transition-colors hover:text-foreground" href="#download">
            Aplicativo desktop
          </a>
        </nav>
        <Button asChild variant="outline" className="rounded-full px-5">
          <Link to="/login">Acessar sistema</Link>
        </Button>
      </header>

      <section className="relative isolate mx-auto grid min-h-[calc(100svh-5rem)] max-w-7xl items-center gap-12 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pb-24">
        <div className="pointer-events-none absolute -left-48 top-0 -z-10 size-[34rem] rounded-full bg-secondary/10 blur-[120px]" />
        <div className="pointer-events-none absolute -right-36 bottom-0 -z-10 size-[30rem] rounded-full bg-sky/10 blur-[120px]" />
        <motion.div
          initial={reduzirMovimento ? false : { opacity: 1, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative z-10"
        >
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-secondary/25 bg-secondary/10 px-3 py-1.5 text-xs font-medium tracking-wide text-sky">
            <Sparkles className="size-3.5" />
            INTELIGÊNCIA TRIBUTÁRIA PARA CONTABILIDADE
          </p>
          <h1 className="max-w-3xl font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Mais clareza para <span className="texto-assinatura">decisões tributárias.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
            Uma plataforma para organizar dados, comparar cenários e acompanhar diagnósticos
            tributários com método — da primeira informação à revisão do contador.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button asChild variant="assinatura" size="lg" className="rounded-full px-6">
              <a href="#plataforma">
                Conheça a plataforma <ArrowRight />
              </a>
            </Button>
            <a
              href="#diagnostico"
              className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Solicitar pré-diagnóstico <ArrowDown className="size-4" />
            </a>
          </div>
          <div className="mt-12 flex flex-wrap gap-x-7 gap-y-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <Check className="size-4 text-primary" /> Dados rastreáveis
            </span>
            <span className="inline-flex items-center gap-2">
              <Check className="size-4 text-primary" /> Revisão profissional
            </span>
            <span className="inline-flex items-center gap-2">
              <Check className="size-4 text-primary" /> Fluxo por escritório
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={reduzirMovimento ? false : { opacity: 1, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.12, ease: "easeOut" }}
          className="relative mx-auto w-full max-w-xl"
        >
          <div className="absolute -inset-8 rounded-[3rem] bg-assinatura opacity-10 blur-3xl" />
          <div className="vidro relative overflow-hidden rounded-[2rem] p-5 sm:p-7">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_5%,oklch(0.66_0.2_258_/_0.2),transparent_52%)]" />
            <div className="relative">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    VISÃO DE CENÁRIOS
                  </p>
                  <h2 className="mt-2 text-xl font-semibold">Decisões com contexto</h2>
                </div>
                <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-medium text-primary">
                  EM REVISÃO
                </span>
              </div>
              <div className="mt-8 rounded-2xl border bg-background/70 p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Cenários tributários</p>
                    <p className="mt-1 font-display text-2xl font-semibold">Comparação guiada</p>
                  </div>
                  <div className="grid size-10 place-items-center rounded-xl bg-secondary/15 text-sky">
                    <BarChart3 className="size-5" />
                  </div>
                </div>
                <div className="mt-6 space-y-3">
                  {[
                    { nome: "Simples Nacional", width: "72%", color: "bg-sky" },
                    { nome: "Lucro Presumido", width: "54%", color: "bg-secondary" },
                    { nome: "Lucro Real", width: "39%", color: "bg-primary" },
                  ].map((item, index) => (
                    <motion.div
                      key={item.nome}
                      initial={reduzirMovimento ? false : { opacity: 1, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.45 + index * 0.12, duration: 0.45 }}
                    >
                      <div className="mb-1.5 flex justify-between text-xs">
                        <span className="text-muted-foreground">{item.nome}</span>
                        <span className="text-muted-foreground">a analisar</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${item.color} opacity-80`}
                          style={{ width: item.width }}
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
                <p className="mt-5 border-t pt-4 text-xs leading-5 text-muted-foreground">
                  Exemplo ilustrativo. Cada análise depende dos dados informados e da revisão
                  profissional.
                </p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border bg-background/55 p-4">
                  <p className="text-xs text-muted-foreground">Premissas</p>
                  <p className="mt-1 text-sm font-medium">Visíveis e registradas</p>
                </div>
                <div className="rounded-2xl border bg-background/55 p-4">
                  <p className="text-xs text-muted-foreground">Próximo passo</p>
                  <p className="mt-1 text-sm font-medium">Revisão do contador</p>
                </div>
              </div>
            </div>
          </div>
          <div className="pointer-events-none absolute -right-3 top-1/3 hidden size-16 rounded-full border border-sky/30 bg-sky/10 blur-[1px] sm:block" />
          <div className="pointer-events-none absolute -bottom-5 -left-5 hidden size-20 rounded-full border border-secondary/20 bg-secondary/10 sm:block" />
        </motion.div>
      </section>

      <section id="plataforma" className="scroll-mt-20 border-y bg-background-soft/55">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky">
              UM FLUXO, DO INÍCIO À REVISÃO
            </p>
            <h2 className="mt-4 font-display text-3xl font-semibold sm:text-5xl">
              Informação organizada. Análise mais transparente.
            </h2>
            <p className="mt-4 text-muted-foreground">
              O ÁgilConte conecta dados, etapas e responsáveis para apoiar o trabalho consultivo do
              escritório contábil.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {etapas.map(({ numero, Icone, titulo, descricao }, index) => (
              <motion.article
                key={numero}
                initial={reduzirMovimento ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                className="group rounded-3xl border bg-card/70 p-6 transition-colors hover:border-secondary/40 hover:bg-card sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <div className="grid size-12 place-items-center rounded-2xl bg-secondary/10 text-sky transition-transform group-hover:scale-105">
                    <Icone className="size-5" />
                  </div>
                  <span className="font-display text-sm text-muted-foreground">{numero}</span>
                </div>
                <h3 className="mt-7 text-xl font-semibold">{titulo}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{descricao}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section id="diagnostico" className="scroll-mt-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              PRÉ-DIAGNÓSTICO TRIBUTÁRIO
            </p>
            <h2 className="mt-4 font-display text-3xl font-semibold sm:text-5xl">
              Comece com os dados da sua empresa.
            </h2>
            <p className="mt-5 leading-7 text-muted-foreground">
              Informe os dados básicos da empresa. O ÁgilConte consulta as informações públicas do
              CNPJ e encaminha a solicitação para distribuição à equipe contábil responsável.
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              O resultado não aparece neste site. Toda análise depende da qualidade das informações
              e da revisão de um profissional contábil.
            </p>
          </div>
          <div className="vidro relative overflow-hidden rounded-[2rem] p-6 sm:p-9">
            <div className="absolute -right-20 -top-20 size-60 rounded-full bg-primary/10 blur-3xl" />
            <div className="relative">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <ShieldCheck className="size-6" />
              </div>
              <h3 className="mt-5 text-2xl font-semibold">Solicitação protegida e acompanhada.</h3>
              <p className="mt-3 max-w-lg leading-7 text-muted-foreground">
                As informações ficam no CRM do ÁgilConte, onde o responsável master distribui a
                oportunidade ao escritório e profissional adequados. Se você atende empresas, acesse
                a plataforma para acompanhar a captação.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild variant="assinatura" className="rounded-full px-5">
                  <Link to="/diagnostico">
                    Solicitar pré-diagnóstico <ArrowRight />
                  </Link>
                </Button>
                <Button asChild variant="assinatura" className="rounded-full px-5">
                  <Link to="/login">
                    Acessar como escritório <ArrowRight />
                  </Link>
                </Button>
                <a
                  href="#seguranca"
                  className="inline-flex items-center rounded-full border px-5 py-2 text-sm font-medium transition-colors hover:bg-accent"
                >
                  Como protegemos os dados
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="seguranca" className="scroll-mt-20 border-t bg-background-soft/55">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 md:grid-cols-3">
          <div className="md:col-span-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky">
              SEGURANÇA E RESPONSABILIDADE
            </p>
            <h2 className="mt-3 font-display text-2xl font-semibold">Confiança em cada etapa.</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 md:col-span-2">
            <div className="flex gap-3">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" />
              <div>
                <h3 className="font-medium">Acesso por escritório</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Solicitações não atribuídas ficam restritas ao usuário master. Após a
                  distribuição, o acesso é limitado ao escritório e às pessoas autorizadas.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <ClipboardCheck className="mt-0.5 size-5 shrink-0 text-primary" />
              <div>
                <h3 className="font-medium">Consentimento informado</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  A pessoa solicita o contato e autoriza o uso dos dados para a análise preliminar.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="download" className="scroll-mt-20 border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky">
              ACESSO WEB E DESKTOP
            </p>
            <h2 className="mt-2 text-xl font-semibold">
              Use o ÁgilConte no navegador ou no desktop.
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              O aplicativo desktop está em preparação e será disponibilizado nesta página após a
              validação do instalador.
            </p>
          </div>
          <Button asChild variant="outline" className="shrink-0 rounded-full">
            <Link to="/download">Ver opções de download</Link>
          </Button>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Logo compacto />
        <p>ÁgilConte · Inteligência tributária para escritórios contábeis</p>
        <Link to="/login" className="font-medium transition-colors hover:text-foreground">
          Acessar sistema
        </Link>
      </footer>
    </main>
  );
}
