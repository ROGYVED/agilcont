import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Calculator, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  CampoMoeda,
  CartaoVidro,
  ErroRota,
  EstadoVazio,
  EsqueletoLista,
  StatusDiagnostico,
} from "@/components/agil";
import {
  listarDadosDiagnostico,
  obterDiagnosticoBanco,
  obterEmpresaBanco,
  salvarDadosDiagnostico,
  type DiagnosticoFiscal,
  type EmpresaBanco,
} from "@/services";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";
import { lerMoeda } from "@/lib/moeda-campo";
import { meta } from "@/lib/meta";
import type { Json } from "@/integrations/supabase/types";

const qDiag = (escritorioId: string, id: string) =>
  queryOptions({
    queryKey: ["diagnostico-coleta", escritorioId, id],
    queryFn: async () => {
      const diagnostico = await obterDiagnosticoBanco(escritorioId, id);
      if (!diagnostico) return null;
      const [empresa, dados] = await Promise.all([
        obterEmpresaBanco(diagnostico.empresaId),
        listarDadosDiagnostico(escritorioId, id, diagnostico.versaoAtual),
      ]);
      if (!empresa) throw new Error("A empresa deste diagnóstico não foi encontrada.");
      return { diagnostico, empresa, dados };
    },
  });

export const Route = createFileRoute("/_sistema/diagnosticos/$id/coleta")({
  loader: async ({ context, params }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (!sessao?.atual) throw notFound();
    const data = await context.queryClient.ensureQueryData(
      qDiag(sessao.atual.escritorioId, params.id),
    );
    if (!data) throw notFound();
  },
  head: () => meta("Coleta de dados", "Dados registrados no diagnóstico para revisão do contador."),
  pendingComponent: () => <EsqueletoLista n={5} />,
  errorComponent: ErroRota,
  notFoundComponent: () => (
    <EstadoVazio
      icone="lupa"
      titulo="Diagnóstico não encontrado"
      acao={
        <Button asChild variant="outline">
          <Link to="/diagnosticos">Voltar aos diagnósticos</Link>
        </Button>
      }
    />
  ),
  component: Pagina,
});

const rotulosDados: Record<string, string> = {
  faturamento12m: "Faturamento declarado (12 meses)",
  periodoApuracao: "Período de apuração",
  faturamentoNaoDeclarado: "Faturamento não declarado",
  anexo: "Anexo indicado para atividade",
  atividadePermitidaSimples: "Atividade permitida no Simples",
  atividadePermitidaLucroPresumido: "Elegibilidade do Lucro Presumido",
  atividadeUnicaPresumido: "Atividade única no Lucro Presumido",
  categoriaPresuncaoLucro: "Categoria de presunção do Lucro Presumido",
  faturamentoAnoAnterior: "Faturamento do ano anterior",
  mesesAtividadeAnoAnterior: "Meses de atividade no ano anterior",
  optanteMei: "Optante pelo MEI",
  atividadePermitidaMei: "Atividades permitidas ao MEI",
  requisitosLegaisMeiConferidos: "Demais requisitos legais do MEI conferidos",
  remuneracaoEmpregadoMeiConferida: "Remuneração do empregado do MEI conferida",
  categoriaAtividadeMei: "Categoria da atividade do MEI",
  faturamentoAnoCalendario: "Faturamento do ano-calendário",
  mesesAtividadeAnoAtual: "Meses de atividade no ano-calendário",
  participaOutraEmpresa: "Participação do titular em outra empresa",
  numeroEmpregadosMei: "Empregados do MEI",
  basesLucroRealConferidas: "Bases do Lucro Real conferidas",
  baseIrpjReal12m: "Base tributável de IRPJ do Lucro Real",
  baseCsllReal12m: "Base tributável de CSLL do Lucro Real",
  receitaPisCofins12m: "Receita sujeita a PIS/COFINS",
  creditoPis12m: "Créditos de PIS",
  creditoCofins12m: "Créditos de COFINS",
  baseOperacoesIbsCbsPeriodo: "Base de operações IBS/CBS no período",
  baseOperacoesIbsCbsConferida: "Base de operações IBS/CBS conferida",
  fatorRAplicavel: "Fator R aplicável",
  folha12m: "Folha de pagamento (12 meses)",
  semReceitasEspeciais: "Sem receitas especiais",
};

const rotulosOrigem: Record<string, string> = {
  base_cnpj: "Base CNPJ",
  usuario: "Informado pelo usuário",
  documento: "Documento",
  ia: "Assistente",
};

function valorDado(campo: string, valor: Json) {
  if (typeof valor === "number" && campo.toLowerCase().includes("faturamento"))
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
  if (typeof valor === "number" && campo === "folha12m")
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
  if (typeof valor === "boolean") return valor ? "Sim" : "Não";
  if (valor === null) return "Não informado";
  if (typeof valor === "string" || typeof valor === "number" || typeof valor === "boolean")
    return String(valor);
  return JSON.stringify(valor);
}

function valorMoedaInput(valor: Json | undefined) {
  return typeof valor === "number"
    ? valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : "";
}

function Pagina() {
  const { id } = Route.useParams();
  const { atual } = useSessao();
  const { data } = useSuspenseQuery(qDiag(atual.escritorioId, id));
  if (!data) return null;
  return <ColetaBanco diagnostico={data.diagnostico} empresa={data.empresa} dados={data.dados} />;
}

function ColetaBanco({
  diagnostico,
  empresa,
  dados,
}: {
  diagnostico: DiagnosticoFiscal;
  empresa: EmpresaBanco;
  dados: Awaited<ReturnType<typeof listarDadosDiagnostico>>;
}) {
  const qc = useQueryClient();
  const { permissoes } = usePapel();
  const { userId } = useSessao();
  const encerrado = ["aprovado", "rejeitado", "arquivado"].includes(diagnostico.status);
  const valorDoCampo = (campo: string): Json | undefined =>
    dados.reduce<Json | undefined>(
      (valor, dado) => (dado.campo === campo ? dado.valor : valor),
      undefined,
    );
  const anexoAtual = valorDoCampo("anexo");
  const folhaAtual = valorDoCampo("folha12m");
  const [anexo, setAnexo] = useState(typeof anexoAtual === "string" ? anexoAtual : "");
  const [folha, setFolha] = useState(
    typeof folhaAtual === "number"
      ? folhaAtual.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : "",
  );
  const fatorRAtual = valorDoCampo("fatorRAplicavel");
  const [fatorR, setFatorR] = useState(
    fatorRAtual === true ? "true" : fatorRAtual === false ? "false" : "",
  );
  const atividadePermitidaAtual = valorDoCampo("atividadePermitidaSimples");
  const categoriaPresuncaoAtual = valorDoCampo("categoriaPresuncaoLucro");
  const [categoriaPresuncao, setCategoriaPresuncao] = useState(
    typeof categoriaPresuncaoAtual === "string" ? categoriaPresuncaoAtual : "",
  );
  const atividadePermitidaPresumidoAtual = valorDoCampo("atividadePermitidaLucroPresumido");
  const [atividadePermitidaPresumido, setAtividadePermitidaPresumido] = useState(
    atividadePermitidaPresumidoAtual === true
      ? "true"
      : atividadePermitidaPresumidoAtual === false
        ? "false"
        : "",
  );
  const atividadeUnicaPresumidoAtual = valorDoCampo("atividadeUnicaPresumido");
  const [atividadeUnicaPresumido, setAtividadeUnicaPresumido] = useState(
    atividadeUnicaPresumidoAtual === true
      ? "true"
      : atividadeUnicaPresumidoAtual === false
        ? "false"
        : "",
  );
  const faturamentoAnoAnteriorAtual = valorDoCampo("faturamentoAnoAnterior");
  const [faturamentoAnoAnterior, setFaturamentoAnoAnterior] = useState(
    typeof faturamentoAnoAnteriorAtual === "number"
      ? faturamentoAnoAnteriorAtual.toLocaleString("pt-BR", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "",
  );
  const mesesAtividadeAnoAnteriorAtual = valorDoCampo("mesesAtividadeAnoAnterior");
  const [mesesAtividadeAnoAnterior, setMesesAtividadeAnoAnterior] = useState(
    typeof mesesAtividadeAnoAnteriorAtual === "number"
      ? String(mesesAtividadeAnoAnteriorAtual)
      : "",
  );
  const optanteMeiAtual = valorDoCampo("optanteMei");
  const [atividadePermitidaMei, setAtividadePermitidaMei] = useState(
    valorDoCampo("atividadePermitidaMei") === true
      ? "true"
      : valorDoCampo("atividadePermitidaMei") === false
        ? "false"
        : "",
  );
  const [categoriaAtividadeMei, setCategoriaAtividadeMei] = useState(
    typeof valorDoCampo("categoriaAtividadeMei") === "string"
      ? String(valorDoCampo("categoriaAtividadeMei"))
      : "",
  );
  const [faturamentoAnoCalendario, setFaturamentoAnoCalendario] = useState(
    valorMoedaInput(valorDoCampo("faturamentoAnoCalendario")),
  );
  const [mesesAtividadeAnoAtual, setMesesAtividadeAnoAtual] = useState(
    typeof valorDoCampo("mesesAtividadeAnoAtual") === "number"
      ? String(valorDoCampo("mesesAtividadeAnoAtual"))
      : "",
  );
  const [participaOutraEmpresa, setParticipaOutraEmpresa] = useState(
    valorDoCampo("participaOutraEmpresa") === true
      ? "true"
      : valorDoCampo("participaOutraEmpresa") === false
        ? "false"
        : "",
  );
  const [numeroEmpregadosMei, setNumeroEmpregadosMei] = useState(
    typeof valorDoCampo("numeroEmpregadosMei") === "number"
      ? String(valorDoCampo("numeroEmpregadosMei"))
      : "",
  );
  const [requisitosLegaisMeiConferidos, setRequisitosLegaisMeiConferidos] = useState(
    valorDoCampo("requisitosLegaisMeiConferidos") === true
      ? "true"
      : valorDoCampo("requisitosLegaisMeiConferidos") === false
        ? "false"
        : "",
  );
  const [remuneracaoEmpregadoMeiConferida, setRemuneracaoEmpregadoMeiConferida] = useState(
    valorDoCampo("remuneracaoEmpregadoMeiConferida") === true
      ? "true"
      : valorDoCampo("remuneracaoEmpregadoMeiConferida") === false
        ? "false"
        : "",
  );
  const [basesLucroRealConferidas, setBasesLucroRealConferidas] = useState(
    valorDoCampo("basesLucroRealConferidas") === true
      ? "true"
      : valorDoCampo("basesLucroRealConferidas") === false
        ? "false"
        : "",
  );
  const [baseIrpjReal12m, setBaseIrpjReal12m] = useState(
    valorMoedaInput(valorDoCampo("baseIrpjReal12m")),
  );
  const [baseCsllReal12m, setBaseCsllReal12m] = useState(
    valorMoedaInput(valorDoCampo("baseCsllReal12m")),
  );
  const [receitaPisCofins12m, setReceitaPisCofins12m] = useState(
    valorMoedaInput(valorDoCampo("receitaPisCofins12m")),
  );
  const [creditoPis12m, setCreditoPis12m] = useState(
    valorMoedaInput(valorDoCampo("creditoPis12m")),
  );
  const [creditoCofins12m, setCreditoCofins12m] = useState(
    valorMoedaInput(valorDoCampo("creditoCofins12m")),
  );
  const [baseOperacoesIbsCbsPeriodo, setBaseOperacoesIbsCbsPeriodo] = useState(
    valorMoedaInput(valorDoCampo("baseOperacoesIbsCbsPeriodo")),
  );
  const [baseOperacoesIbsCbsConferida, setBaseOperacoesIbsCbsConferida] = useState(
    valorDoCampo("baseOperacoesIbsCbsConferida") === true
      ? "true"
      : valorDoCampo("baseOperacoesIbsCbsConferida") === false
        ? "false"
        : "",
  );
  const receitasEspeciaisAtual = valorDoCampo("semReceitasEspeciais");

  async function salvarDadosFiscais(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const form = new FormData(evento.currentTarget);
    const atividadePermitida = String(form.get("atividadePermitidaSimples") ?? "");
    const receitaAnoAnterior =
      faturamentoAnoAnterior === "" ? null : lerMoeda(faturamentoAnoAnterior);
    const mesesAtividadeAnterior =
      mesesAtividadeAnoAnterior === "" ? null : Number(mesesAtividadeAnoAnterior);
    const optanteMei = String(form.get("optanteMei") ?? "");
    const paraNumero = (valor: string) => (valor === "" ? null : Number(valor));
    const paraMoeda = (valor: string) => (valor === "" ? null : lerMoeda(valor));
    const anexoComFatorR = ["III", "V"].includes(anexo);
    const periodo = String(valorDoCampo("periodoApuracao") ?? "");
    try {
      await salvarDadosDiagnostico(
        diagnostico.escritorioId,
        diagnostico.id,
        diagnostico.versaoAtual,
        userId,
        [
          { campo: "anexo", valor: anexo || null, periodo, origem: "usuario" },
          {
            campo: "atividadePermitidaSimples",
            valor:
              atividadePermitida === "true" ? true : atividadePermitida === "false" ? false : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "atividadePermitidaLucroPresumido",
            valor:
              atividadePermitidaPresumido === "true"
                ? true
                : atividadePermitidaPresumido === "false"
                  ? false
                  : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "atividadeUnicaPresumido",
            valor:
              atividadeUnicaPresumido === "true"
                ? true
                : atividadeUnicaPresumido === "false"
                  ? false
                  : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "categoriaPresuncaoLucro",
            valor: categoriaPresuncao || null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "faturamentoAnoAnterior",
            valor: receitaAnoAnterior,
            periodo,
            origem: "usuario",
          },
          {
            campo: "mesesAtividadeAnoAnterior",
            valor: mesesAtividadeAnterior,
            periodo,
            origem: "usuario",
          },
          {
            campo: "optanteMei",
            valor: optanteMei === "true" ? true : optanteMei === "false" ? false : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "atividadePermitidaMei",
            valor:
              atividadePermitidaMei === "true"
                ? true
                : atividadePermitidaMei === "false"
                  ? false
                  : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "categoriaAtividadeMei",
            valor: categoriaAtividadeMei || null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "faturamentoAnoCalendario",
            valor: paraMoeda(faturamentoAnoCalendario),
            periodo,
            origem: "usuario",
          },
          {
            campo: "mesesAtividadeAnoAtual",
            valor: paraNumero(mesesAtividadeAnoAtual),
            periodo,
            origem: "usuario",
          },
          {
            campo: "participaOutraEmpresa",
            valor:
              participaOutraEmpresa === "true"
                ? true
                : participaOutraEmpresa === "false"
                  ? false
                  : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "numeroEmpregadosMei",
            valor: paraNumero(numeroEmpregadosMei),
            periodo,
            origem: "usuario",
          },
          {
            campo: "requisitosLegaisMeiConferidos",
            valor:
              requisitosLegaisMeiConferidos === "true"
                ? true
                : requisitosLegaisMeiConferidos === "false"
                  ? false
                  : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "remuneracaoEmpregadoMeiConferida",
            valor:
              remuneracaoEmpregadoMeiConferida === "true"
                ? true
                : remuneracaoEmpregadoMeiConferida === "false"
                  ? false
                  : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "basesLucroRealConferidas",
            valor:
              basesLucroRealConferidas === "true"
                ? true
                : basesLucroRealConferidas === "false"
                  ? false
                  : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "baseIrpjReal12m",
            valor: paraMoeda(baseIrpjReal12m),
            periodo,
            origem: "usuario",
          },
          {
            campo: "baseCsllReal12m",
            valor: paraMoeda(baseCsllReal12m),
            periodo,
            origem: "usuario",
          },
          {
            campo: "receitaPisCofins12m",
            valor: paraMoeda(receitaPisCofins12m),
            periodo,
            origem: "usuario",
          },
          {
            campo: "creditoPis12m",
            valor: paraMoeda(creditoPis12m),
            periodo,
            origem: "usuario",
          },
          {
            campo: "creditoCofins12m",
            valor: paraMoeda(creditoCofins12m),
            periodo,
            origem: "usuario",
          },
          {
            campo: "baseOperacoesIbsCbsPeriodo",
            valor: paraMoeda(baseOperacoesIbsCbsPeriodo),
            periodo,
            origem: "usuario",
          },
          {
            campo: "baseOperacoesIbsCbsConferida",
            valor:
              baseOperacoesIbsCbsConferida === "true"
                ? true
                : baseOperacoesIbsCbsConferida === "false"
                  ? false
                  : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "fatorRAplicavel",
            valor: anexoComFatorR
              ? fatorR === "true"
                ? true
                : fatorR === "false"
                  ? false
                  : null
              : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "folha12m",
            valor: anexoComFatorR && fatorR === "true" && folha !== "" ? lerMoeda(folha) : null,
            periodo,
            origem: "usuario",
          },
          {
            campo: "semReceitasEspeciais",
            valor: form.get("semReceitasEspeciais") === "on",
            periodo,
            origem: "usuario",
          },
        ],
      );
      await Promise.all([
        qc.invalidateQueries({
          queryKey: ["diagnostico-coleta", diagnostico.escritorioId, diagnostico.id],
        }),
        qc.invalidateQueries({
          queryKey: ["relatorio-diagnostico-banco", diagnostico.escritorioId, diagnostico.id],
        }),
      ]);
      toast.success("Dados fiscais salvos para o pré-cálculo.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar os dados.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {empresa.razaoSocial} · versão {diagnostico.versaoAtual}
          </p>
          <h1 className="text-2xl font-semibold sm:text-3xl">Coleta de dados</h1>
          <div className="mt-2">
            <StatusDiagnostico status={diagnostico.status} />
          </div>
        </div>
        <Button asChild variant="ghost">
          <Link to="/diagnosticos">
            <ArrowLeft />
            Voltar aos diagnósticos
          </Link>
        </Button>
      </div>

      <CartaoVidro className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Dados registrados</h2>
          <p className="text-sm text-muted-foreground">
            Dados da versão atual, enviados pelo cliente ou registrados pelo escritório.
          </p>
        </div>
        {dados.length === 0 ? (
          <EstadoVazio icone="pasta" titulo="Nenhum dado registrado nesta versão" />
        ) : (
          <ul className="divide-y">
            {dados.map((dado) => (
              <li key={dado.id} className="py-3">
                <p className="text-sm text-muted-foreground">
                  {rotulosDados[dado.campo] ?? dado.campo}
                </p>
                <p className="font-medium tabular">{valorDado(dado.campo, dado.valor)}</p>
                {dado.periodo && (
                  <p className="text-xs text-muted-foreground">Período: {dado.periodo}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Origem: {rotulosOrigem[dado.origem ?? ""] ?? dado.origem ?? "Não informada"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CartaoVidro>

      <CartaoVidro className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Dados para estimativas tributárias</h2>
          <p className="text-sm text-muted-foreground">
            Confirme enquadramentos e bases com o contador. Os modelos exibem subtotais federais
            limitados e exigem regras aprovadas.
          </p>
        </div>
        <form onSubmit={salvarDadosFiscais} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-4 sm:col-span-2">
            <div>
              <h3 className="font-medium">Microempreendedor Individual (MEI)</h3>
              <p className="text-xs text-muted-foreground">
                O valor do DAS depende da regra vigente aprovada, da atividade e da receita do ano.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="optanteMei">A empresa é optante pelo MEI?</Label>
                <select
                  id="optanteMei"
                  name="optanteMei"
                  defaultValue={
                    optanteMeiAtual === true ? "true" : optanteMeiAtual === false ? "false" : ""
                  }
                  disabled={encerrado || !permissoes.podeEditar}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">Não confirmado</option>
                  <option value="true">Sim</option>
                  <option value="false">Não</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="atividadePermitidaMei">Atividade permitida ao MEI?</Label>
                <select
                  id="atividadePermitidaMei"
                  value={atividadePermitidaMei}
                  onChange={(evento) => setAtividadePermitidaMei(evento.target.value)}
                  disabled={encerrado || !permissoes.podeEditar}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">Não confirmado</option>
                  <option value="true">Sim, conferida pelo contador</option>
                  <option value="false">Não</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="requisitosLegaisMeiConferidos">
                  Demais requisitos legais foram conferidos?
                </Label>
                <select
                  id="requisitosLegaisMeiConferidos"
                  value={requisitosLegaisMeiConferidos}
                  onChange={(evento) => setRequisitosLegaisMeiConferidos(evento.target.value)}
                  disabled={encerrado || !permissoes.podeEditar}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">Não confirmado</option>
                  <option value="true">Sim, conferidos pelo contador</option>
                  <option value="false">Não atendidos</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="categoriaAtividadeMei">Categoria das atividades</Label>
                <select
                  id="categoriaAtividadeMei"
                  value={categoriaAtividadeMei}
                  onChange={(evento) => setCategoriaAtividadeMei(evento.target.value)}
                  disabled={encerrado || !permissoes.podeEditar}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">Não confirmado</option>
                  <option value="comercio">Comércio</option>
                  <option value="industria">Indústria</option>
                  <option value="servicos">Serviços</option>
                  <option value="mista">Comércio/indústria e serviços</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="faturamentoAnoCalendario">Faturamento no ano-calendário</Label>
                <CampoMoeda
                  id="faturamentoAnoCalendario"
                  value={faturamentoAnoCalendario}
                  onChange={setFaturamentoAnoCalendario}
                  disabled={encerrado || !permissoes.podeEditar}
                  aria-label="Faturamento no ano-calendário"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mesesAtividadeAnoAtual">Meses de atividade neste ano</Label>
                <input
                  id="mesesAtividadeAnoAtual"
                  type="number"
                  min="1"
                  max="12"
                  step="1"
                  value={mesesAtividadeAnoAtual}
                  onChange={(evento) => setMesesAtividadeAnoAtual(evento.target.value)}
                  disabled={encerrado || !permissoes.podeEditar}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="participaOutraEmpresa">Titular participa de outra empresa?</Label>
                <select
                  id="participaOutraEmpresa"
                  value={participaOutraEmpresa}
                  onChange={(evento) => setParticipaOutraEmpresa(evento.target.value)}
                  disabled={encerrado || !permissoes.podeEditar}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">Não confirmado</option>
                  <option value="false">Não</option>
                  <option value="true">Sim</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="numeroEmpregadosMei">Quantidade de empregados</Label>
                <input
                  id="numeroEmpregadosMei"
                  type="number"
                  min="0"
                  step="1"
                  value={numeroEmpregadosMei}
                  onChange={(evento) => setNumeroEmpregadosMei(evento.target.value)}
                  disabled={encerrado || !permissoes.podeEditar}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="remuneracaoEmpregadoMeiConferida">
                  Remuneração legal do empregado conferida?
                </Label>
                <select
                  id="remuneracaoEmpregadoMeiConferida"
                  value={remuneracaoEmpregadoMeiConferida}
                  onChange={(evento) => setRemuneracaoEmpregadoMeiConferida(evento.target.value)}
                  disabled={encerrado || !permissoes.podeEditar || numeroEmpregadosMei !== "1"}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">Não confirmado</option>
                  <option value="true">Sim, conferida pelo contador</option>
                  <option value="false">Não atendida</option>
                </select>
              </div>
            </div>
          </div>
          <div className="sm:col-span-2">
            <h3 className="font-medium">Lucro Presumido</h3>
            <p className="text-xs text-muted-foreground">
              A classificação da atividade e a elegibilidade precisam ser conferidas pelo contador.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="atividadePermitidaLucroPresumido">
              Empresa elegível ao Lucro Presumido?
            </Label>
            <select
              id="atividadePermitidaLucroPresumido"
              name="atividadePermitidaLucroPresumido"
              value={atividadePermitidaPresumido}
              onChange={(evento) => setAtividadePermitidaPresumido(evento.target.value)}
              disabled={encerrado || !permissoes.podeEditar}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            >
              <option value="">Não confirmado</option>
              <option value="true">Sim, conferida pelo contador</option>
              <option value="false">Não elegível</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="atividadeUnicaPresumido">
              Há somente uma categoria de receita no modelo?
            </Label>
            <select
              id="atividadeUnicaPresumido"
              name="atividadeUnicaPresumido"
              value={atividadeUnicaPresumido}
              onChange={(evento) => setAtividadeUnicaPresumido(evento.target.value)}
              disabled={encerrado || !permissoes.podeEditar}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            >
              <option value="">Não confirmado</option>
              <option value="true">Sim</option>
              <option value="false">Não, precisa segregar</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="categoriaPresuncaoLucro">
              Categoria de presunção confirmada pelo contador
            </Label>
            <select
              id="categoriaPresuncaoLucro"
              name="categoriaPresuncaoLucro"
              value={categoriaPresuncao}
              onChange={(evento) => setCategoriaPresuncao(evento.target.value)}
              disabled={encerrado || !permissoes.podeEditar}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            >
              <option value="">Não confirmado</option>
              <option value="comercio_industria">Comércio ou indústria</option>
              <option value="transporte_nao_carga">Transporte de passageiros</option>
              <option value="servicos_gerais">Serviços em geral</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="faturamentoAnoAnterior">Receita bruta do ano-calendário anterior</Label>
            <CampoMoeda
              id="faturamentoAnoAnterior"
              value={faturamentoAnoAnterior}
              onChange={setFaturamentoAnoAnterior}
              disabled={encerrado || !permissoes.podeEditar}
              aria-label="Receita bruta do ano-calendário anterior"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mesesAtividadeAnoAnterior">
              Meses de atividade no ano-calendário anterior
            </Label>
            <input
              id="mesesAtividadeAnoAnterior"
              name="mesesAtividadeAnoAnterior"
              type="number"
              min="1"
              max="12"
              step="1"
              value={mesesAtividadeAnoAnterior}
              onChange={(evento) => setMesesAtividadeAnoAnterior(evento.target.value)}
              disabled={encerrado || !permissoes.podeEditar}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="anexo">Anexo aplicável à atividade</Label>
            <select
              id="anexo"
              name="anexo"
              value={anexo}
              onChange={(evento) => {
                const proximoAnexo = evento.target.value;
                setAnexo(proximoAnexo);
                if (!["III", "V"].includes(proximoAnexo)) setFatorR("");
              }}
              disabled={encerrado || !permissoes.podeEditar}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            >
              <option value="">Não confirmado</option>
              <option value="I">Anexo I — comércio</option>
              <option value="II">Anexo II — indústria</option>
              <option value="III">Anexo III — serviços</option>
              <option value="IV">Anexo IV — serviços</option>
              <option value="V">Anexo V — serviços</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="atividadePermitidaSimples">
              Atividade conferida como permitida no Simples?
            </Label>
            <select
              id="atividadePermitidaSimples"
              name="atividadePermitidaSimples"
              defaultValue={
                atividadePermitidaAtual === true
                  ? "true"
                  : atividadePermitidaAtual === false
                    ? "false"
                    : ""
              }
              disabled={encerrado || !permissoes.podeEditar}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            >
              <option value="">Não confirmado</option>
              <option value="true">Sim, conferida como permitida</option>
              <option value="false">Não, atividade impedida</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="fatorRAplicavel">O Fator R se aplica a esta atividade?</Label>
            <select
              id="fatorRAplicavel"
              name="fatorRAplicavel"
              value={fatorR}
              onChange={(evento) => setFatorR(evento.target.value)}
              disabled={encerrado || !permissoes.podeEditar || !["III", "V"].includes(anexo)}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            >
              <option value="">Não confirmado</option>
              <option value="true">Sim</option>
              <option value="false">Não</option>
            </select>
            <p className="text-xs text-muted-foreground">
              Disponível para atividades dos Anexos III ou V.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="folha12m">Folha de pagamento dos últimos 12 meses</Label>
            <CampoMoeda
              id="folha12m"
              value={folha}
              onChange={setFolha}
              disabled={
                encerrado ||
                !permissoes.podeEditar ||
                !["III", "V"].includes(anexo) ||
                fatorR !== "true"
              }
              aria-label="Folha de pagamento dos últimos 12 meses"
            />
          </div>
          <div className="space-y-4 sm:col-span-2">
            <div>
              <h3 className="font-medium">Lucro Real</h3>
              <p className="text-xs text-muted-foreground">
                Informe bases tributáveis e créditos conciliados no período; o sistema não apura
                LALUR/LACS nem valida créditos.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="basesLucroRealConferidas">Bases e créditos conferidos?</Label>
                <select
                  id="basesLucroRealConferidas"
                  value={basesLucroRealConferidas}
                  onChange={(evento) => setBasesLucroRealConferidas(evento.target.value)}
                  disabled={encerrado || !permissoes.podeEditar}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">Não confirmado</option>
                  <option value="true">Sim, conferidos pelo contador</option>
                  <option value="false">Não</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="baseIrpjReal12m">Base tributável de IRPJ (12 meses)</Label>
                <CampoMoeda
                  id="baseIrpjReal12m"
                  value={baseIrpjReal12m}
                  onChange={setBaseIrpjReal12m}
                  disabled={encerrado || !permissoes.podeEditar}
                  aria-label="Base tributável de IRPJ no Lucro Real"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="baseCsllReal12m">Base tributável de CSLL (12 meses)</Label>
                <CampoMoeda
                  id="baseCsllReal12m"
                  value={baseCsllReal12m}
                  onChange={setBaseCsllReal12m}
                  disabled={encerrado || !permissoes.podeEditar}
                  aria-label="Base tributável de CSLL no Lucro Real"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="receitaPisCofins12m">Receita sujeita a PIS/COFINS (12 meses)</Label>
                <CampoMoeda
                  id="receitaPisCofins12m"
                  value={receitaPisCofins12m}
                  onChange={setReceitaPisCofins12m}
                  disabled={encerrado || !permissoes.podeEditar}
                  aria-label="Receita sujeita a PIS e COFINS"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="creditoPis12m">Créditos de PIS reconhecidos (12 meses)</Label>
                <CampoMoeda
                  id="creditoPis12m"
                  value={creditoPis12m}
                  onChange={setCreditoPis12m}
                  disabled={encerrado || !permissoes.podeEditar}
                  aria-label="Créditos de PIS reconhecidos"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="creditoCofins12m">Créditos de COFINS reconhecidos (12 meses)</Label>
                <CampoMoeda
                  id="creditoCofins12m"
                  value={creditoCofins12m}
                  onChange={setCreditoCofins12m}
                  disabled={encerrado || !permissoes.podeEditar}
                  aria-label="Créditos de COFINS reconhecidos"
                />
              </div>
            </div>
          </div>
          <div className="space-y-4 sm:col-span-2">
            <div>
              <h3 className="font-medium">Transição IBS/CBS — piloto 2026</h3>
              <p className="text-xs text-muted-foreground">
                Apenas valor bruto de teste no período. Não representa imposto devido nem é somado
                aos regimes; créditos e compensações não são calculados.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="baseOperacoesIbsCbsConferida">
                  Base de operações conferida pelo contador?
                </Label>
                <select
                  id="baseOperacoesIbsCbsConferida"
                  value={baseOperacoesIbsCbsConferida}
                  onChange={(evento) => setBaseOperacoesIbsCbsConferida(evento.target.value)}
                  disabled={encerrado || !permissoes.podeEditar}
                  className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                >
                  <option value="">Não confirmado</option>
                  <option value="true">Sim, conferida pelo contador</option>
                  <option value="false">Não</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="baseOperacoesIbsCbsPeriodo">
                  Base de operações sujeitas a IBS/CBS no período
                </Label>
                <CampoMoeda
                  id="baseOperacoesIbsCbsPeriodo"
                  value={baseOperacoesIbsCbsPeriodo}
                  onChange={setBaseOperacoesIbsCbsPeriodo}
                  disabled={encerrado || !permissoes.podeEditar}
                  aria-label="Base de operações sujeitas a IBS e CBS no período"
                />
              </div>
            </div>
          </div>
          <label className="flex items-start gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              name="semReceitasEspeciais"
              defaultChecked={receitasEspeciaisAtual === true}
              disabled={encerrado || !permissoes.podeEditar}
              className="mt-1"
            />
            <span>
              Confirmo que a receita não exige segregação ou tratamento especial (por exemplo,
              monofásico, substituição tributária, exportação ou retenções).
            </span>
          </label>
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <Button
              type="submit"
              variant="assinatura"
              disabled={encerrado || !permissoes.podeEditar}
            >
              Salvar dados fiscais
            </Button>
          </div>
        </form>
      </CartaoVidro>

      <CartaoVidro className="space-y-3">
        <h2 className="font-semibold">Pré-cálculo para avaliação interna</h2>
        <p className="text-sm text-muted-foreground">
          Os modelos podem exibir subtotais do MEI, Simples, Lucro Presumido e Lucro Real somente
          com regras aprovadas e dados suficientes. IBS/CBS 2026 aparece apenas como valor bruto de
          teste; tributos locais permanecem fora dos subtotais. Todo resultado requer revisão do
          contador.
        </p>
        <div className="flex flex-wrap gap-2">
          {!encerrado && permissoes.podeEditar && (
            <Button asChild variant="assinatura">
              <Link to="/diagnosticos/$id/calculando" params={{ id: diagnostico.id }}>
                <Calculator />
                Executar pré-cálculo
              </Link>
            </Button>
          )}
          {diagnostico.status === "calculado" && (
            <Button asChild variant="outline">
              <Link to="/diagnosticos/$id/relatorio" params={{ id: diagnostico.id }}>
                <FileText />
                Abrir pré-diagnóstico
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/empresas/$id" params={{ id: empresa.id }}>
              Voltar à empresa
            </Link>
          </Button>
        </div>
      </CartaoVidro>
    </div>
  );
}
