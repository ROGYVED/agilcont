import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, useReducedMotion } from "framer-motion";
import { Check, ChevronLeft, ChevronRight, Loader2, ShieldAlert, Info, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CabecalhoPagina,
  CampoCNPJ,
  CartaoVidro,
  CNPJ,
  ErroRota,
  EsqueletoLista,
  estadoCNPJ,
  AvisoPendente,
} from "@/components/agil";
import {
  listarEmpresasBanco,
  criarDiagnosticoBanco,
  salvarDadosDiagnostico,
  type Regime,
} from "@/services";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";
import { apenasDigitos } from "@/lib/formatos";
import { lerMoeda, mascararMoeda } from "@/lib/moeda-campo";
import { meta } from "@/lib/meta";
import { cn } from "@/lib/utils";

const qEmpresas = (escritorioId: string) =>
  queryOptions({
    queryKey: ["empresas", escritorioId],
    queryFn: () => listarEmpresasBanco(escritorioId),
  });

export const Route = createFileRoute("/_sistema/diagnosticos/novo")({
  validateSearch: (s: Record<string, unknown>): { empresa?: string } =>
    typeof s["empresa"] === "string" ? { empresa: s["empresa"] } : {},
  head: () =>
    meta("Novo diagnóstico", "Questionário inicial para iniciar um diagnóstico tributário."),
  loader: async ({ context }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (sessao?.atual)
      await context.queryClient.ensureQueryData(qEmpresas(sessao.atual.escritorioId));
  },
  pendingComponent: () => <EsqueletoLista />,
  errorComponent: ErroRota,
  component: NovoDiagnostico,
});

const origens = ["Documento fiscal", "Sistema contábil", "Informado pelo cliente"] as const;
const regimes: { valor: Regime; rotulo: string }[] = [
  { valor: "simples", rotulo: "Simples Nacional" },
  { valor: "presumido", rotulo: "Lucro Presumido" },
  { valor: "real", rotulo: "Lucro Real" },
  { valor: "mei", rotulo: "MEI" },
  { valor: "nao_sei", rotulo: "Não sei" },
];

const esquema = z
  .object({
    modo: z.enum(["existente", "cnpj"]),
    empresaId: z.string(),
    cnpj: z.string(),
    valor: z.string().refine((v) => lerMoeda(v) > 0, "Informe o faturamento declarado."),
    inicio: z.string().min(1, "Informe o mês inicial."),
    fim: z.string().min(1, "Informe o mês final."),
    origem: z.enum(origens, { message: "Escolha a origem do dado." }),
    naoDeclarado: z.string(),
    regime: z.enum(["simples", "presumido", "real", "mei", "nao_sei"], {
      message: "Escolha o regime atual.",
    }),
  })
  .superRefine((v, ctx) => {
    if (v.modo === "existente" && !v.empresaId)
      ctx.addIssue({ code: "custom", path: ["empresaId"], message: "Escolha uma empresa." });
    if (v.modo === "cnpj" && estadoCNPJ(v.cnpj) !== "valido")
      ctx.addIssue({ code: "custom", path: ["cnpj"], message: "Informe um CNPJ válido." });
    if (v.inicio && v.fim && v.fim < v.inicio)
      ctx.addIssue({
        code: "custom",
        path: ["fim"],
        message: "O mês final deve ser posterior ao inicial.",
      });
  });
type Form = z.infer<typeof esquema>;

const etapas = [
  { titulo: "Empresa", campos: ["modo", "empresaId", "cnpj"] },
  { titulo: "Faturamento declarado", campos: ["valor", "inicio", "fim", "origem"] },
  { titulo: "Faturamento não declarado", campos: ["naoDeclarado"] },
  { titulo: "Regime atual", campos: ["regime"] },
] as const;

const mesBR = (m: string) => {
  const [a, mm] = m.split("-");
  return `${mm}/${a}`;
};
const Erro = ({ msg }: { msg?: string | undefined }) =>
  msg ? <p className="text-xs text-destructive">{msg}</p> : null;

function NovoDiagnostico() {
  const sessao = useSessao();
  const { data: empresas } = useSuspenseQuery(qEmpresas(sessao.atual.escritorioId));
  const { empresa: empresaInicial } = Route.useSearch();
  const { permissoes } = usePapel();
  const navigate = useNavigate();
  const reduzir = useReducedMotion();
  const [passo, setPasso] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    trigger,
    watch,
    setValue,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(esquema),
    defaultValues: {
      modo: "existente",
      empresaId: empresaInicial ?? "",
      cnpj: "",
      valor: "",
      inicio: "2025-11",
      fim: "2026-10",
      naoDeclarado: "",
    },
  });
  const modo = watch("modo");
  const cnpj = watch("cnpj");
  const empresaPorCnpj =
    modo === "cnpj" && estadoCNPJ(cnpj) === "valido"
      ? empresas.find((e) => apenasDigitos(e.cnpj) === apenasDigitos(cnpj))
      : undefined;
  const cnpjForaDaCarteira = modo === "cnpj" && estadoCNPJ(cnpj) === "valido" && !empresaPorCnpj;

  if (!permissoes.podeEditar) {
    return (
      <CartaoVidro className="mx-auto max-w-lg text-center">
        <Lock className="mx-auto mb-2 size-8 text-muted-foreground" strokeWidth={1.5} />
        <h1 className="text-xl font-semibold">Acesso somente leitura</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          O seu papel não permite criar diagnósticos.
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/diagnosticos">Voltar aos diagnósticos</Link>
        </Button>
      </CartaoVidro>
    );
  }

  const avancar = async () => {
    const ok = await trigger(etapas[passo]!.campos as unknown as (keyof Form)[]);
    if (!ok || (passo === 0 && cnpjForaDaCarteira)) return;
    setPasso((p) => Math.min(p + 1, etapas.length - 1));
  };
  const concluir = async (v: Form) => {
    const empresaId = v.modo === "existente" ? v.empresaId : empresaPorCnpj?.id;
    if (!empresaId) {
      setPasso(0);
      return;
    }
    setEnviando(true);
    const nd = lerMoeda(v.naoDeclarado);
    try {
      const id = await criarDiagnosticoBanco(
        sessao.atual.escritorioId,
        empresaId,
        sessao.userId,
        sessao.userId,
      );
      await salvarDadosDiagnostico(sessao.atual.escritorioId, id, 1, sessao.userId, [
        {
          campo: "faturamento12m",
          valor: lerMoeda(v.valor),
          periodo: `${v.inicio} a ${v.fim}`,
          origem:
            v.origem === "Documento fiscal"
              ? "documento"
              : v.origem === "Sistema contábil"
                ? "base_cnpj"
                : "usuario",
          qualidade: "declarado",
        },
        {
          campo: "periodoApuracao",
          valor: v.fim,
          periodo: v.fim,
          origem: "usuario",
        },
        ...(permissoes.verNaoDeclarado && nd > 0
          ? [
              {
                campo: "faturamentoNaoDeclarado",
                valor: nd,
                periodo: `${v.inicio} a ${v.fim}`,
                origem: "usuario" as const,
                qualidade: "estimado" as const,
              },
            ]
          : []),
      ]);
      navigate({ to: "/diagnosticos/$id/coleta", params: { id } });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <CabecalhoPagina
        titulo="Novo diagnóstico"
        descricao="Questionário inicial. Os dados poderão ser complementados na coleta."
      />
      <ol className="mb-6 grid grid-cols-4 gap-2" aria-label="Etapas">
        {etapas.map((e, i) => (
          <li
            key={e.titulo}
            aria-current={i === passo ? "step" : undefined}
            className="flex flex-col gap-1.5"
          >
            <span
              className={cn(
                "h-1.5 rounded-full transition-colors",
                i <= passo ? "bg-assinatura" : "bg-border",
              )}
            />
            <span
              className={cn(
                "flex items-center gap-1 text-xs",
                i === passo ? "font-semibold text-foreground" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-full border text-[10px] tabular",
                  i < passo && "border-primary bg-primary-soft text-primary-strong",
                )}
              >
                {i < passo ? <Check className="size-3" /> : i + 1}
              </span>
              <span className="hidden sm:inline">{e.titulo}</span>
            </span>
          </li>
        ))}
      </ol>

      <form onSubmit={handleSubmit(concluir)} noValidate>
        <CartaoVidro>
          <motion.div
            key={passo}
            initial={reduzir ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <h2 className="text-lg font-semibold">
              {passo + 1}. {etapas[passo]!.titulo}
            </h2>

            {passo === 0 && (
              <>
                <Controller
                  control={control}
                  name="modo"
                  render={({ field }) => (
                    <RadioGroup
                      value={field.value}
                      onValueChange={field.onChange}
                      className="grid gap-2 sm:grid-cols-2"
                    >
                      {[
                        { v: "existente", r: "Empresa já cadastrada" },
                        { v: "cnpj", r: "Informar CNPJ" },
                      ].map((o) => (
                        <Label
                          key={o.v}
                          htmlFor={`modo-${o.v}`}
                          className={cn(
                            "flex cursor-pointer items-center gap-2 rounded-xl border p-3 font-normal",
                            field.value === o.v && "border-secondary bg-secondary-soft",
                          )}
                        >
                          <RadioGroupItem value={o.v} id={`modo-${o.v}`} />
                          {o.r}
                        </Label>
                      ))}
                    </RadioGroup>
                  )}
                />
                {modo === "existente" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="empresa">Empresa</Label>
                    <Controller
                      control={control}
                      name="empresaId"
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger id="empresa" className="h-auto min-h-10 rounded-xl">
                            <SelectValue placeholder="Selecione a empresa">
                              {empresas.find((e) => e.id === field.value)?.razaoSocial}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {empresas.map((e) => (
                              <SelectItem key={e.id} value={e.id}>
                                {e.razaoSocial} · {e.cnpj}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <Erro msg={errors.empresaId?.message} />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="cnpj-diag">CNPJ</Label>
                    <CampoCNPJ
                      id="cnpj-diag"
                      value={cnpj}
                      onChange={(v) => setValue("cnpj", v, { shouldValidate: false })}
                    />
                    {empresaPorCnpj && (
                      <p className="rounded-xl border border-primary/30 bg-primary-soft p-3 text-sm text-primary-strong">
                        Empresa da carteira: <strong>{empresaPorCnpj.razaoSocial}</strong> ·{" "}
                        <CNPJ valor={empresaPorCnpj.cnpj} />
                      </p>
                    )}
                    {cnpjForaDaCarteira && (
                      <AvisoPendente>
                        Este CNPJ ainda não está cadastrado.{" "}
                        <Link to="/empresas/nova" className="font-medium underline">
                          Cadastre a empresa
                        </Link>{" "}
                        antes de criar o diagnóstico.
                      </AvisoPendente>
                    )}
                  </div>
                )}
              </>
            )}

            {passo === 1 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="valor">Faturamento declarado (12 meses)</Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      R$
                    </span>
                    <Controller
                      control={control}
                      name="valor"
                      render={({ field }) => (
                        <Input
                          id="valor"
                          inputMode="numeric"
                          className="tabular pl-9"
                          placeholder="0,00"
                          value={field.value}
                          onChange={(e) => field.onChange(mascararMoeda(e.target.value))}
                          aria-invalid={!!errors.valor}
                        />
                      )}
                    />
                  </div>
                  <Erro msg={errors.valor?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="inicio">De (mês/ano)</Label>
                  <Input id="inicio" type="month" {...register("inicio")} />
                  <Erro msg={errors.inicio?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="fim">Até (mês/ano)</Label>
                  <Input id="fim" type="month" {...register("fim")} />
                  <Erro msg={errors.fim?.message} />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label>Origem do dado</Label>
                  <Controller
                    control={control}
                    name="origem"
                    render={({ field }) => (
                      <RadioGroup
                        value={field.value ?? ""}
                        onValueChange={field.onChange}
                        className="grid gap-2 sm:grid-cols-3"
                      >
                        {origens.map((o) => (
                          <Label
                            key={o}
                            htmlFor={`orig-${o}`}
                            className={cn(
                              "flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm font-normal",
                              field.value === o && "border-secondary bg-secondary-soft",
                            )}
                          >
                            <RadioGroupItem value={o} id={`orig-${o}`} />
                            {o}
                          </Label>
                        ))}
                      </RadioGroup>
                    )}
                  />
                  <Erro msg={errors.origem?.message} />
                </div>
              </div>
            )}

            {passo === 2 &&
              (permissoes.verNaoDeclarado ? (
                <div className="space-y-4">
                  <div
                    role="note"
                    className="flex gap-2 rounded-xl border border-warning/50 bg-warning-soft p-3 text-sm text-warning-strong"
                  >
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                    <span>
                      Campo opcional e confidencial. Este valor é tratado em um{" "}
                      <strong>cenário próprio de exposição e regularização</strong> e nunca é somado
                      ao faturamento declarado. O acesso fica registrado na auditoria.
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="nd">Faturamento não declarado estimado (12 meses)</Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        R$
                      </span>
                      <Controller
                        control={control}
                        name="naoDeclarado"
                        render={({ field }) => (
                          <Input
                            id="nd"
                            inputMode="numeric"
                            className="tabular pl-9"
                            placeholder="Deixe em branco se não houver"
                            value={field.value}
                            onChange={(e) => field.onChange(mascararMoeda(e.target.value))}
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2 rounded-xl border bg-background-soft p-4 text-sm text-muted-foreground">
                  <Lock className="mt-0.5 size-4 shrink-0" />
                  Esta etapa é preenchida apenas pelo Contador responsável ou pelo Administrador.
                  Você pode seguir para a próxima.
                </div>
              ))}

            {passo === 3 && (
              <div className="space-y-3">
                <Controller
                  control={control}
                  name="regime"
                  render={({ field }) => (
                    <RadioGroup
                      value={field.value ?? ""}
                      onValueChange={field.onChange}
                      className="grid gap-2 sm:grid-cols-2"
                    >
                      {regimes.map((r) => (
                        <Label
                          key={r.valor}
                          htmlFor={`reg-${r.valor}`}
                          className={cn(
                            "flex cursor-pointer items-center gap-2 rounded-xl border p-3 font-normal",
                            field.value === r.valor && "border-secondary bg-secondary-soft",
                          )}
                        >
                          <RadioGroupItem value={r.valor} id={`reg-${r.valor}`} />
                          {r.rotulo}
                        </Label>
                      ))}
                    </RadioGroup>
                  )}
                />
                <Erro msg={errors.regime?.message} />
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Info className="size-4 text-secondary" />O regime informado será conferido com a
                  base cadastral.
                </p>
              </div>
            )}
          </motion.div>

          <div className="mt-6 flex justify-between gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPasso((p) => p - 1)}
              disabled={passo === 0}
            >
              <ChevronLeft />
              Voltar
            </Button>
            {passo < etapas.length - 1 ? (
              <Button type="button" variant="assinatura" onClick={() => void avancar()}>
                Continuar
                <ChevronRight />
              </Button>
            ) : (
              <Button type="submit" variant="assinatura" disabled={enviando}>
                {enviando && <Loader2 className="animate-spin" />}Criar e ir para a coleta
              </Button>
            )}
          </div>
        </CartaoVidro>
      </form>
    </div>
  );
}
