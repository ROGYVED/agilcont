import { createFileRoute, Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Building2,
  Check,
  ClipboardCheck,
  LockKeyhole,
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

const etapasPrevia = {
  dados: {
    rotulo: "Dados",
    titulo: "Uma visão por empresa",
    itens: [
      { titulo: "Cadastro e CNPJ", estado: "Conferir" },
      { titulo: "Faturamento informado", estado: "Contextualizar" },
      { titulo: "Pendências", estado: "Acompanhar" },
    ],
  },
  cenarios: {
    rotulo: "Cenários",
    titulo: "Alternativas lado a lado",
    itens: [
      { titulo: "Simples Nacional", estado: "A comparar" },
      { titulo: "Lucro Presumido", estado: "A comparar" },
      { titulo: "Lucro Real", estado: "A comparar" },
    ],
  },
  revisao: {
    rotulo: "Revisão",
    titulo: "Decisão com acompanhamento",
    itens: [
      { titulo: "Premissas identificadas", estado: "Visíveis" },
      { titulo: "Dados incompletos", estado: "Sinalizados" },
      { titulo: "Próxima etapa", estado: "Registrada" },
    ],
  },
} as const;

type EtapaPrevia = keyof typeof etapasPrevia;

function PreviaInterativa() {
  const reduzirMovimento = useReducedMotion();
  const [etapaAtiva, setEtapaAtiva] = useState<EtapaPrevia>("dados");
  const etapa = etapasPrevia[etapaAtiva];

  return (
    <div className="vidro relative mx-auto w-full max-w-xl overflow-hidden rounded-[2rem] p-5 sm:p-7">
      <div className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-sky/10 blur-[100px]" />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
              PRÉVIA DA PLATAFORMA
            </p>
            <h2 className="mt-2 font-display text-xl font-semibold">{etapa.titulo}</h2>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-secondary/25 bg-secondary/10 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-sky">
            <span className="size-1.5 rounded-full bg-sky" />
            ILUSTRATIVA
          </span>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2" role="group" aria-label="Etapas da análise">
          {(Object.keys(etapasPrevia) as EtapaPrevia[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={etapaAtiva === id}
              onClick={() => setEtapaAtiva(id)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                etapaAtiva === id
                  ? "border-sky/40 bg-sky/10 text-sky"
                  : "border-border bg-background/45 text-muted-foreground hover:text-foreground"
              }`}
            >
              {etapasPrevia[id].rotulo}
            </button>
          ))}
        </div>

        <motion.div
          key={etapaAtiva}
          initial={reduzirMovimento ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          aria-live="polite"
          className="mt-4 rounded-2xl border bg-background/65 p-4 sm:p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">{etapa.titulo}</p>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              Exemplo
            </span>
          </div>
          <ul className="space-y-2.5">
            {etapa.itens.map((item, index) => (
              <li
                key={item.titulo}
                className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3"
              >
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary/10 font-mono text-xs text-sky">
                  0{index + 1}
                </span>
                <span className="min-w-0 flex-1 text-sm">{item.titulo}</span>
                <span className="text-right text-[11px] text-muted-foreground">{item.estado}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t pt-3 text-xs leading-5 text-muted-foreground">
            A análise depende dos dados informados e da revisão profissional.
          </p>
        </motion.div>
        <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
          <LockKeyhole className="size-3.5 text-sky" />
          Dados organizados por escritório
        </div>
      </div>
    </div>
  );
}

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
            Como funciona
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
            TECNOLOGIA PARA UMA CONTABILIDADE MAIS CONSULTIVA
          </p>
          <h1 className="max-w-3xl font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Tributos mais claros. <span className="texto-assinatura">Decisões com método.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
            Organize os dados da carteira, compare cenários e conduza cada análise com revisão
            profissional.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button asChild variant="assinatura" size="lg" className="rounded-full px-6">
              <Link to="/diagnostico">
                Solicitar pré-diagnóstico <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="rounded-full px-6">
              <a href="#plataforma">Conheça a plataforma</a>
            </Button>
          </div>
          <div className="mt-12 flex flex-wrap gap-x-7 gap-y-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <Check className="size-4 text-sky" /> Dados por escritório
            </span>
            <span className="inline-flex items-center gap-2">
              <Check className="size-4 text-sky" /> Histórico rastreável
            </span>
            <span className="inline-flex items-center gap-2">
              <Check className="size-4 text-sky" /> Revisão profissional
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={reduzirMovimento ? false : { opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.12, ease: "easeOut" }}
          className="relative z-10"
        >
          <PreviaInterativa />
          <div className="pointer-events-none absolute -right-3 top-1/3 hidden size-16 rounded-full border border-sky/30 bg-sky/10 blur-[1px] sm:block" />
          <div className="pointer-events-none absolute -bottom-5 -left-5 hidden size-20 rounded-full border border-secondary/20 bg-secondary/10 sm:block" />
        </motion.div>
      </section>

      <section id="plataforma" className="scroll-mt-20 border-y bg-background-soft/55">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky">
              FEITO PARA A ROTINA CONTÁBIL
            </p>
            <h2 className="mt-4 font-display text-3xl font-semibold sm:text-5xl">
              Da informação à decisão, com contexto.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Um espaço de trabalho para organizar dados, comparar alternativas e acompanhar a
              revisão profissional.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:auto-rows-fr lg:grid-cols-4">
            <motion.article
              initial={reduzirMovimento ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5 }}
              className="group relative overflow-hidden rounded-3xl border bg-card/70 p-6 transition-transform hover:-translate-y-1 hover:border-secondary/40 sm:p-8 md:col-span-2 lg:row-span-2"
            >
              <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-sky/10 blur-[80px]" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <div className="grid size-12 place-items-center rounded-2xl bg-secondary/10 text-sky">
                    <Building2 className="size-5" />
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">01 / CARTEIRA</span>
                </div>
                <h3 className="mt-8 font-display text-2xl font-semibold">
                  Cada empresa, no seu contexto.
                </h3>
                <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
                  Reúna informações cadastrais, faturamento e pendências para dar estrutura à
                  conversa consultiva, sem perder de vista o que ainda precisa de atenção.
                </p>
                <div className="mt-8 grid gap-2 sm:grid-cols-3">
                  {["Cadastro", "Faturamento", "Pendências"].map((item) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-white/[0.07] bg-background/55 p-3"
                    >
                      <p className="text-xs text-muted-foreground">INFORMAÇÃO</p>
                      <p className="mt-2 text-sm font-medium">{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.article>

            <motion.article
              initial={reduzirMovimento ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="group rounded-3xl border bg-card/70 p-6 transition-transform hover:-translate-y-1 hover:border-secondary/40 sm:p-7 lg:col-span-2"
            >
              <div className="flex items-center gap-4">
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary/10 text-sky">
                  <BarChart3 className="size-5" />
                </div>
                <span className="font-mono text-xs text-muted-foreground">02 / CENÁRIOS</span>
              </div>
              <h3 className="mt-6 text-xl font-semibold">Compare com premissas explícitas.</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Visualize alternativas tributárias lado a lado e identifique o que precisa ser
                validado antes de recomendar um caminho.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Simples Nacional", "Lucro Presumido", "Lucro Real"].map((item) => (
                  <span
                    key={item}
                    className="rounded-full border bg-background/55 px-3 py-1.5 text-xs text-muted-foreground"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </motion.article>

            <motion.article
              initial={reduzirMovimento ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: 0.16 }}
              className="group rounded-3xl border bg-card/70 p-6 transition-transform hover:-translate-y-1 hover:border-secondary/40 sm:p-7 lg:col-span-2"
            >
              <div className="flex items-center gap-4">
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary/10 text-sky">
                  <ClipboardCheck className="size-5" />
                </div>
                <span className="font-mono text-xs text-muted-foreground">03 / ACOMPANHAMENTO</span>
              </div>
              <h3 className="mt-6 text-xl font-semibold">Revisão e próximos passos visíveis.</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Registre pendências, responsáveis e decisões para que a equipe acompanhe a análise
                até a revisão do contador.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-lg border bg-background/55 px-3 py-2">Informações</span>
                <ArrowRight className="size-3.5 text-sky" />
                <span className="rounded-lg border bg-background/55 px-3 py-2">Revisão</span>
                <ArrowRight className="size-3.5 text-sky" />
                <span className="rounded-lg border bg-background/55 px-3 py-2">Próximo passo</span>
              </div>
            </motion.article>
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
                <Button asChild variant="outline" className="rounded-full px-5">
                  <Link to="/login">Acessar como escritório</Link>
                </Button>
                <a
                  href="#seguranca"
                  className="inline-flex items-center rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Como protegemos os dados
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="seguranca" className="scroll-mt-20 border-t bg-background-soft/55">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky">
              SEGURANÇA E RESPONSABILIDADE
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold">Confiança em cada etapa.</h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
              A organização dos dados e das permissões acompanha o fluxo de trabalho do escritório.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border bg-card/60 p-5">
              <ShieldCheck className="size-5 text-sky" />
              <div>
                <h3 className="mt-4 font-medium">Acesso por escritório</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Solicitações não atribuídas ficam restritas ao usuário master. Após a
                  distribuição, o acesso é limitado ao escritório e às pessoas autorizadas.
                </p>
              </div>
            </div>
            <div className="rounded-2xl border bg-card/60 p-5">
              <ClipboardCheck className="size-5 text-sky" />
              <div>
                <h3 className="mt-4 font-medium">Consentimento informado</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  A pessoa solicita o contato e autoriza o uso dos dados para a análise preliminar.
                </p>
              </div>
            </div>
            <div className="rounded-2xl border bg-card/60 p-5 sm:col-span-2">
              <LockKeyhole className="size-5 text-sky" />
              <div>
                <h3 className="mt-4 font-medium">Histórico rastreável</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Registros de auditoria ajudam a acompanhar alterações e entender a sequência de
                  ações realizadas na plataforma.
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

      <section className="relative isolate overflow-hidden border-t px-5 py-16 sm:px-8 sm:py-24">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_100%,oklch(0.66_0.2_258_/_0.16),transparent_60%)]" />
        <div className="vidro mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 rounded-[2rem] border-secondary/20 p-7 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-sky">
              <Sparkles className="size-3.5" />
              PRÓXIMO PASSO
            </p>
            <h2 className="mt-4 font-display text-3xl font-semibold sm:text-4xl">
              Sua próxima análise começa com dados organizados.
            </h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Conheça o fluxo do ÁgilConte ou envie os dados da sua empresa para uma avaliação
              preliminar.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Button asChild variant="assinatura" size="lg" className="rounded-full px-6">
              <Link to="/diagnostico">
                Solicitar pré-diagnóstico <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="rounded-full px-6">
              <Link to="/login">Acessar sistema</Link>
            </Button>
          </div>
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
