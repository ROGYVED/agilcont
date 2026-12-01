import { createFileRoute, Link } from "@tanstack/react-router";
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
import { Logo, CampoCNPJ, CampoMoeda, estadoCNPJ } from "@/components/agil";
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
import { enviarLeadPublico, type LeadPublicoEntrada } from "@/services";
import { meta } from "@/lib/meta";
import { lerMoeda } from "@/lib/moeda-campo";
import { validarTelefone } from "@/lib/formatos";

export const Route = createFileRoute("/diagnostico")({
  ssr: false,
  head: () =>
    meta(
      "Solicitar pré-diagnóstico",
      "Envie os dados da sua empresa para uma análise tributária preliminar, sujeita à revisão profissional.",
    ),
  component: DiagnosticoPublico,
});

function periodoPadrao() {
  const fim = new Date();
  fim.setDate(1);
  fim.setMonth(fim.getMonth() - 1);
  const inicio = new Date(fim);
  inicio.setMonth(inicio.getMonth() - 11);
  const formato = (data: Date) =>
    `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`;
  return { inicio: formato(inicio), fim: formato(fim) };
}

function DiagnosticoPublico() {
  const periodo = periodoPadrao();
  const [cnpj, setCnpj] = useState("");
  const [faturamento, setFaturamento] = useState("");
  const [regimeAtual, setRegimeAtual] = useState<LeadPublicoEntrada["regimeAtual"]>("nao_sei");
  const [consentiuContato, setConsentiuContato] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState("");

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setErro("");
    const form = new FormData(evento.currentTarget);
    const cnpj = String(form.get("cnpj") ?? "");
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

    setEnviando(true);
    try {
      await enviarLeadPublico({
        nomeContato: String(form.get("nomeContato") ?? ""),
        email: String(form.get("email") ?? ""),
        telefone,
        cnpj,
        faturamentoDeclarado,
        periodoInicio: String(form.get("periodoInicio") ?? ""),
        periodoFim: String(form.get("periodoFim") ?? ""),
        regimeAtual,
        consentiuContato,
      });
      setEnviado(true);
      toast.success("Solicitação enviada com segurança.");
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
        <Button asChild variant="ghost">
          <Link to="/">
            <ArrowLeft /> Voltar ao site
          </Link>
        </Button>
      </header>

      <section className="relative z-10 mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[0.86fr_1.14fr] lg:items-start lg:gap-16 lg:pb-24 lg:pt-12">
        <div className="lg:sticky lg:top-10">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
            <ShieldCheck className="size-3.5" />
            PRÉ-DIAGNÓSTICO TRIBUTÁRIO
          </p>
          <h1 className="mt-6 font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Dê o primeiro passo para entender o cenário tributário da sua empresa.
          </h1>
          <p className="mt-5 text-base leading-7 text-muted-foreground">
            Envie informações básicas. Os dados cadastrais serão consultados pelo CNPJ e a equipe
            responsável poderá entrar em contato pelo WhatsApp.
          </p>
          <div className="mt-8 space-y-4 rounded-3xl border bg-card/60 p-5 sm:p-6">
            <p className="text-sm leading-6 text-muted-foreground">
              A solicitação será analisada pela equipe do ÁgilConte e distribuída a um escritório
              contábil responsável. O resultado não é exibido neste site e não representa uma
              conclusão tributária.
            </p>
          </div>
          <p className="mt-5 text-xs leading-5 text-muted-foreground">
            Fonte dos dados cadastrais: BrasilAPI. A consulta depende da disponibilidade da fonte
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
                Seus dados foram registrados com segurança. A equipe responsável poderá entrar em
                contato pelo WhatsApp para revisar as informações e dar continuidade.
              </p>
              <p className="mt-5 text-xs text-muted-foreground">
                Nenhum resultado tributário é apresentado nesta etapa. Solicitações não convertidas
                são excluídas em até 90 dias; um identificador criptográfico da conexão é retido por
                até 2 dias para limitar abusos.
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
                <h2 className="mt-2 text-2xl font-semibold">Dados da empresa e contato</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Os dados são usados para preparar uma análise preliminar.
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
                    <Label htmlFor="telefone">Telefone/WhatsApp com DDD</Label>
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
                      Consultaremos os dados cadastrais em fonte pública.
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
                    Solicitações não convertidas são excluídas após 90 dias. Um identificador
                    criptográfico da conexão é mantido por até 2 dias para limitar abusos.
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
    </main>
  );
}
