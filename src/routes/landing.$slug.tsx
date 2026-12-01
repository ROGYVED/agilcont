import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { CampoCNPJ, CampoMoeda, Logo, estadoCNPJ } from "@/components/agil";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { obterLandingPublica, enviarLeadPublico, type LeadPublicoEntrada } from "@/services";
import { meta } from "@/lib/meta";
import { lerMoeda } from "@/lib/moeda-campo";
import { validarTelefone } from "@/lib/formatos";

const qLanding = (slug: string) =>
  queryOptions({
    queryKey: ["landing-publica", slug],
    queryFn: () => obterLandingPublica(slug),
  });

export const Route = createFileRoute("/landing/$slug")({
  ssr: false,
  head: () =>
    meta(
      "Pré-diagnóstico tributário",
      "Solicite um pré-diagnóstico tributário ao seu escritório contábil. Análise preliminar sujeita à revisão profissional.",
    ),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(qLanding(params.slug)),
  pendingComponent: () => (
    <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">
      Carregando o link do escritório...
    </div>
  ),
  errorComponent: ({ error }) => (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="max-w-md rounded-3xl border bg-card p-7 text-center">
        <h1 className="text-xl font-semibold">Link indisponível</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Não foi possível carregar esta página."}
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/">
            <ArrowLeft /> Voltar ao ÁgilConte
          </Link>
        </Button>
      </div>
    </main>
  ),
  component: PaginaCaptacao,
});

function periodoPadrao() {
  const fim = new Date();
  fim.setDate(1);
  fim.setMonth(fim.getMonth() - 1);
  const inicio = new Date(fim);
  inicio.setMonth(inicio.getMonth() - 11);
  const formatar = (data: Date) =>
    `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
  return { inicio: formatar(inicio), fim: formatar(fim) };
}

function PaginaCaptacao() {
  const { slug } = Route.useParams();
  const { data: escritorio } = useSuspenseQuery(qLanding(slug));
  const periodo = periodoPadrao();
  const [cnpj, setCnpj] = useState("");
  const [faturamento, setFaturamento] = useState("");
  const [regimeAtual, setRegimeAtual] = useState<LeadPublicoEntrada["regimeAtual"]>("nao_sei");
  const [consentiuContato, setConsentiuContato] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [diagnosticoPronto, setDiagnosticoPronto] = useState(false);
  const [erro, setErro] = useState("");

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErro("");
    const form = new FormData(evento.currentTarget);
    if (estadoCNPJ(cnpj) !== "valido") {
      setErro("Informe um CNPJ válido.");
      return;
    }
    const telefone = String(form.get("telefone") ?? "");
    if (!validarTelefone(telefone)) {
      setErro("Informe um telefone com DDD válido.");
      return;
    }
    const faturamentoDeclarado = lerMoeda(String(form.get("faturamentoDeclarado") ?? ""));
    if (faturamentoDeclarado <= 0 || faturamentoDeclarado > 999_999_999_999.99) {
      setErro("Informe um faturamento válido entre R$ 0,01 e R$ 999.999.999.999,99.");
      return;
    }
    const entrada: LeadPublicoEntrada = {
      slug,
      nomeContato: String(form.get("nomeContato") ?? ""),
      email: String(form.get("email") ?? ""),
      telefone,
      cnpj,
      faturamentoDeclarado,
      periodoInicio: String(form.get("periodoInicio") ?? ""),
      periodoFim: String(form.get("periodoFim") ?? ""),
      regimeAtual,
      consentiuContato,
    };
    setEnviando(true);
    try {
      const resultado = await enviarLeadPublico(entrada);
      setDiagnosticoPronto(resultado.diagnosticoPronto);
      setEnviado(true);
      toast.success(
        resultado.diagnosticoPronto
          ? "Pré-diagnóstico preparado para avaliação do contador."
          : "Solicitação enviada para triagem do escritório.",
      );
    } catch (falha) {
      const mensagem =
        falha instanceof Error ? falha.message : "Não foi possível enviar. Tente novamente.";
      setErro(mensagem);
      toast.error(mensagem);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-background">
      <div className="pointer-events-none absolute -left-40 top-28 size-[30rem] rounded-full bg-secondary/10 blur-[120px]" />
      <div className="pointer-events-none absolute -right-36 bottom-0 size-[28rem] rounded-full bg-primary/10 blur-[120px]" />
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" aria-label="ÁgilConte — início">
          <Logo />
        </Link>
        <span className="hidden items-center gap-2 text-xs text-muted-foreground sm:inline-flex">
          <LockKeyhole className="size-3.5 text-primary" />
          Solicitação protegida
        </span>
      </header>

      <section className="relative z-10 mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[0.86fr_1.14fr] lg:items-start lg:gap-16 lg:pb-24 lg:pt-12">
        <div className="lg:sticky lg:top-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
            <ShieldCheck className="size-3.5" />
            PRÉ-DIAGNÓSTICO TRIBUTÁRIO
          </p>
          <h1 className="mt-6 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Entenda melhor o cenário tributário da sua empresa.
          </h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground">
            Envie algumas informações para{" "}
            <strong className="font-semibold text-foreground">{escritorio.nomeEscritorio}</strong>.
            O sistema prepara um pré-diagnóstico privado para revisão do contador responsável.
          </p>
          <div className="mt-8 space-y-4 rounded-3xl border bg-card/60 p-5 sm:p-6">
            <div className="flex gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-secondary/15 text-xs font-semibold text-sky">
                1
              </span>
              <p className="text-sm leading-6 text-muted-foreground">
                Informe contato, CNPJ e uma estimativa de faturamento.
              </p>
            </div>
            <div className="flex gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-secondary/15 text-xs font-semibold text-sky">
                2
              </span>
              <p className="text-sm leading-6 text-muted-foreground">
                O cadastro da empresa é consultado em fonte pública e o pré-diagnóstico é montado.
              </p>
            </div>
            <div className="flex gap-3">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-secondary/15 text-xs font-semibold text-sky">
                3
              </span>
              <p className="text-sm leading-6 text-muted-foreground">
                O contador recebe os dados, pendências e resultados inconclusivos para avaliação.
              </p>
            </div>
          </div>
          <p className="mt-5 text-xs leading-5 text-muted-foreground">
            Fonte dos dados cadastrais: BrasilAPI. A consulta é sujeita à disponibilidade da fonte
            pública.
          </p>
        </div>

        <div className="vidro relative rounded-[2rem] p-5 sm:p-8">
          {enviado ? (
            <div className="py-10 text-center sm:py-16">
              <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
                <CheckCircle2 className="size-8" />
              </div>
              <h2 className="mt-6 text-2xl font-semibold">Solicitação recebida</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted-foreground">
                {diagnosticoPronto
                  ? "Os dados e o pré-diagnóstico foram enviados com segurança ao escritório para avaliação do contador."
                  : "Seus dados foram enviados com segurança para triagem do escritório contábil."}
              </p>
              <p className="mt-5 text-xs text-muted-foreground">
                Este envio não representa um diagnóstico tributário definitivo.
              </p>
              <Button asChild variant="outline" className="mt-7 rounded-full">
                <Link to="/">
                  Conhecer o ÁgilConte <ArrowRight />
                </Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-7">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky">
                  SOLICITAÇÃO ONLINE
                </p>
                <h2 className="mt-2 text-2xl font-semibold">Conte-nos sobre sua empresa</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Os campos são usados para preparar uma análise preliminar.
                </p>
              </div>
              <form className="space-y-5" onSubmit={enviar}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="nomeContato">Seu nome</Label>
                    <Input
                      id="nomeContato"
                      name="nomeContato"
                      autoComplete="name"
                      minLength={2}
                      maxLength={150}
                      required
                      placeholder="Nome e sobrenome"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">E-mail</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      maxLength={320}
                      required
                      placeholder="voce@empresa.com.br"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="telefone">Telefone com DDD</Label>
                    <Input
                      id="telefone"
                      name="telefone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      maxLength={20}
                      required
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="cnpj">CNPJ da empresa</Label>
                    <CampoCNPJ
                      id="cnpj"
                      name="cnpj"
                      value={cnpj}
                      onChange={setCnpj}
                      autoComplete="off"
                      required
                      placeholder="00.000.000/0000-00"
                    />
                    <p className="text-xs text-muted-foreground">
                      Consultaremos a situação cadastral em fonte pública.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border bg-background/50 p-4 sm:p-5">
                  <h3 className="text-sm font-semibold">Informações para a análise preliminar</h3>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Informe valores aproximados. O escritório confirmará as premissas antes de
                    qualquer conclusão.
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="faturamentoDeclarado">
                        Faturamento aproximado nos últimos 12 meses (R$)
                      </Label>
                      <CampoMoeda
                        id="faturamentoDeclarado"
                        name="faturamentoDeclarado"
                        value={faturamento}
                        onChange={setFaturamento}
                        required
                        placeholder="0,00"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="periodoInicio">Início do período</Label>
                      <Input
                        id="periodoInicio"
                        name="periodoInicio"
                        type="month"
                        defaultValue={periodo.inicio}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="periodoFim">Fim do período</Label>
                      <Input
                        id="periodoFim"
                        name="periodoFim"
                        type="month"
                        defaultValue={periodo.fim}
                        required
                      />
                    </div>
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="regimeAtual">Regime tributário atual</Label>
                      <Select
                        value={regimeAtual}
                        onValueChange={(valor: LeadPublicoEntrada["regimeAtual"]) =>
                          setRegimeAtual(valor)
                        }
                      >
                        <SelectTrigger id="regimeAtual" className="h-10 bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="nao_sei">Não sei informar</SelectItem>
                          <SelectItem value="simples">Simples Nacional</SelectItem>
                          <SelectItem value="presumido">Lucro Presumido</SelectItem>
                          <SelectItem value="real">Lucro Real</SelectItem>
                          <SelectItem value="mei">MEI</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <Checkbox
                    id="consentimento"
                    checked={consentiuContato}
                    onCheckedChange={(valor) => setConsentiuContato(valor === true)}
                    aria-label="Autorizo o tratamento dos dados e o contato pelo WhatsApp"
                  />
                  <Label
                    htmlFor="consentimento"
                    className="cursor-pointer text-xs leading-5 text-muted-foreground"
                  >
                    Autorizo o ÁgilConte a tratar estes dados para preparar a análise preliminar e
                    compartilhá-los com o escritório contábil designado. Autorizo também o contato
                    pelo WhatsApp e estou ciente de que a análise depende de revisão profissional.
                  </Label>
                </div>
                {erro && (
                  <p
                    role="alert"
                    className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive"
                  >
                    {erro}
                  </p>
                )}
                <Button
                  type="submit"
                  variant="assinatura"
                  size="lg"
                  className="w-full rounded-xl"
                  disabled={enviando || !consentiuContato}
                >
                  {enviando ? <Loader2 className="animate-spin" /> : <ArrowRight />}
                  {enviando ? "Enviando solicitação..." : "Solicitar pré-diagnóstico"}
                </Button>
                <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                  <LockKeyhole className="size-3.5" />O resultado não será exibido publicamente.
                </p>
              </form>
            </>
          )}
        </div>
      </section>

      <footer className="relative z-10 border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Link to="/" aria-label="ÁgilConte — início">
            <Logo compacto />
          </Link>
          <span>
            Pré-diagnóstico sujeito à análise e confirmação dos dados pelo escritório contábil.
          </span>
        </div>
      </footer>
    </main>
  );
}
