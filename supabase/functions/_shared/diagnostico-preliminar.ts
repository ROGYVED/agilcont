import {
  calcularTributacao,
  type AnexoSimples,
  type CategoriaAtividadeMei,
  type CategoriaPresuncaoLucro,
  type DadosMotor,
  type RegraAprovada,
  type ResultadoMotor,
} from "../../../src/lib/motor-tributario.ts";

export interface RegraPreliminar {
  nome: string;
  formula: string;
  parametros: unknown;
  vigente_de: string;
  vigente_ate: string | null;
  versao: number;
}

const ehRegistro = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);
const numeroFinito = (valor: unknown): valor is number =>
  typeof valor === "number" && Number.isFinite(valor);

function numeroOpcional(entrada: Record<string, unknown>, campo: string, rotulo: string) {
  const valor = entrada[campo];
  if (valor === undefined || valor === null) return undefined;
  if (!numeroFinito(valor)) throw new Error(`${rotulo} inválido.`);
  return valor;
}

function selecionar<T extends string>(valor: unknown, opcoes: readonly T[]) {
  return typeof valor === "string" ? opcoes.find((opcao) => opcao === valor) : undefined;
}

function converterEntrada(entrada: Record<string, unknown>): DadosMotor {
  const faturamento12m = entrada["faturamento12m"];
  const periodoApuracao = entrada["periodoApuracao"];
  if (!numeroFinito(faturamento12m) || typeof periodoApuracao !== "string")
    throw new Error("Faturamento de 12 meses e período de apuração são obrigatórios.");

  const anexo = selecionar<AnexoSimples>(entrada["anexo"], ["I", "II", "III", "IV", "V"]);
  const categoriaPresuncaoLucro = selecionar<CategoriaPresuncaoLucro>(
    entrada["categoriaPresuncaoLucro"],
    ["comercio_industria", "transporte_nao_carga", "servicos_gerais"],
  );
  const categoriaAtividadeMei = selecionar<CategoriaAtividadeMei>(
    entrada["categoriaAtividadeMei"],
    ["comercio", "industria", "servicos", "mista"],
  );
  const atividade = selecionar(entrada["atividade"], [
    "comercio",
    "industria",
    "servicos",
    "servicos_profissionais",
    "outro",
  ] as const);
  const situacaoCadastral = selecionar(entrada["situacaoCadastral"], [
    "ativa",
    "inapta",
    "baixada",
    "suspensa",
    "nula",
  ] as const);
  const faturamentoNaoDeclarado = numeroOpcional(
    entrada,
    "faturamentoNaoDeclarado",
    "Faturamento não declarado",
  );
  const folha12m = numeroOpcional(entrada, "folha12m", "Folha de pagamento");
  const despesasOperacionais = numeroOpcional(
    entrada,
    "despesasOperacionais",
    "Despesas operacionais",
  );
  const receitaRevendaPercentual = numeroOpcional(
    entrada,
    "receitaRevendaPercentual",
    "Percentual de receita de revenda",
  );
  const faturamentoAnoAnterior = numeroOpcional(
    entrada,
    "faturamentoAnoAnterior",
    "Faturamento do ano anterior",
  );
  const mesesAtividadeAnoAnterior = numeroOpcional(
    entrada,
    "mesesAtividadeAnoAnterior",
    "Meses de atividade no ano anterior",
  );
  const faturamentoAnoCalendario = numeroOpcional(
    entrada,
    "faturamentoAnoCalendario",
    "Faturamento do ano-calendário",
  );
  const mesesAtividadeAnoAtual = numeroOpcional(
    entrada,
    "mesesAtividadeAnoAtual",
    "Meses de atividade no ano-calendário",
  );
  const numeroEmpregadosMei = numeroOpcional(
    entrada,
    "numeroEmpregadosMei",
    "Quantidade de empregados do MEI",
  );
  const baseIrpjReal12m = numeroOpcional(entrada, "baseIrpjReal12m", "Base de IRPJ do Lucro Real");
  const baseCsllReal12m = numeroOpcional(entrada, "baseCsllReal12m", "Base de CSLL do Lucro Real");
  const receitaPisCofins12m = numeroOpcional(
    entrada,
    "receitaPisCofins12m",
    "Receita de PIS/COFINS do Lucro Real",
  );
  const creditoPis12m = numeroOpcional(entrada, "creditoPis12m", "Créditos de PIS");
  const creditoCofins12m = numeroOpcional(entrada, "creditoCofins12m", "Créditos de COFINS");
  const baseOperacoesIbsCbsPeriodo = numeroOpcional(
    entrada,
    "baseOperacoesIbsCbsPeriodo",
    "Base de operações IBS/CBS",
  );

  return {
    faturamento12m,
    periodoApuracao,
    ...(faturamentoNaoDeclarado === undefined ? {} : { faturamentoNaoDeclarado }),
    ...(folha12m === undefined ? {} : { folha12m }),
    ...(despesasOperacionais === undefined ? {} : { despesasOperacionais }),
    ...(receitaRevendaPercentual === undefined ? {} : { receitaRevendaPercentual }),
    ...(faturamentoAnoAnterior === undefined ? {} : { faturamentoAnoAnterior }),
    ...(mesesAtividadeAnoAnterior === undefined ? {} : { mesesAtividadeAnoAnterior }),
    ...(faturamentoAnoCalendario === undefined ? {} : { faturamentoAnoCalendario }),
    ...(mesesAtividadeAnoAtual === undefined ? {} : { mesesAtividadeAnoAtual }),
    ...(numeroEmpregadosMei === undefined ? {} : { numeroEmpregadosMei }),
    ...(baseIrpjReal12m === undefined ? {} : { baseIrpjReal12m }),
    ...(baseCsllReal12m === undefined ? {} : { baseCsllReal12m }),
    ...(receitaPisCofins12m === undefined ? {} : { receitaPisCofins12m }),
    ...(creditoPis12m === undefined ? {} : { creditoPis12m }),
    ...(creditoCofins12m === undefined ? {} : { creditoCofins12m }),
    ...(baseOperacoesIbsCbsPeriodo === undefined ? {} : { baseOperacoesIbsCbsPeriodo }),
    ...(anexo ? { anexo } : {}),
    ...(categoriaPresuncaoLucro ? { categoriaPresuncaoLucro } : {}),
    ...(categoriaAtividadeMei ? { categoriaAtividadeMei } : {}),
    ...(atividade ? { atividade } : {}),
    ...(typeof entrada["cnaePrincipal"] === "string"
      ? { cnaePrincipal: entrada["cnaePrincipal"] }
      : {}),
    ...(situacaoCadastral ? { situacaoCadastral } : {}),
    ...(typeof entrada["fatorRAplicavel"] === "boolean"
      ? { fatorRAplicavel: entrada["fatorRAplicavel"] }
      : {}),
    ...(typeof entrada["atividadePermitidaSimples"] === "boolean"
      ? { atividadePermitidaSimples: entrada["atividadePermitidaSimples"] }
      : {}),
    ...(typeof entrada["atividadePermitidaLucroPresumido"] === "boolean"
      ? { atividadePermitidaLucroPresumido: entrada["atividadePermitidaLucroPresumido"] }
      : {}),
    ...(typeof entrada["atividadeUnicaPresumido"] === "boolean"
      ? { atividadeUnicaPresumido: entrada["atividadeUnicaPresumido"] }
      : {}),
    ...(typeof entrada["atividadePermitidaMei"] === "boolean"
      ? { atividadePermitidaMei: entrada["atividadePermitidaMei"] }
      : {}),
    ...(typeof entrada["requisitosLegaisMeiConferidos"] === "boolean"
      ? { requisitosLegaisMeiConferidos: entrada["requisitosLegaisMeiConferidos"] }
      : {}),
    ...(typeof entrada["remuneracaoEmpregadoMeiConferida"] === "boolean"
      ? { remuneracaoEmpregadoMeiConferida: entrada["remuneracaoEmpregadoMeiConferida"] }
      : {}),
    ...(typeof entrada["participaOutraEmpresa"] === "boolean"
      ? { participaOutraEmpresa: entrada["participaOutraEmpresa"] }
      : {}),
    ...(typeof entrada["basesLucroRealConferidas"] === "boolean"
      ? { basesLucroRealConferidas: entrada["basesLucroRealConferidas"] }
      : {}),
    ...(typeof entrada["baseOperacoesIbsCbsConferida"] === "boolean"
      ? { baseOperacoesIbsCbsConferida: entrada["baseOperacoesIbsCbsConferida"] }
      : {}),
    ...(typeof entrada["semReceitasEspeciais"] === "boolean"
      ? { semReceitasEspeciais: entrada["semReceitasEspeciais"] }
      : {}),
    ...(typeof entrada["optanteSimples"] === "boolean"
      ? { optanteSimples: entrada["optanteSimples"] }
      : {}),
    ...(typeof entrada["optanteMei"] === "boolean" ? { optanteMei: entrada["optanteMei"] } : {}),
    ...(typeof entrada["municipioUF"] === "string" ? { municipioUF: entrada["municipioUF"] } : {}),
  };
}

function converterRegras(regras: RegraPreliminar[], periodo: string) {
  const resultado: Record<string, RegraAprovada> = {};
  for (const regra of regras) {
    if (periodo < regra.vigente_de.slice(0, 7)) continue;
    if (regra.vigente_ate && periodo > regra.vigente_ate.slice(0, 7)) continue;
    if (!ehRegistro(regra.parametros)) continue;
    if (resultado[regra.nome])
      throw new Error(`Há regras fiscais aprovadas com vigência sobreposta: ${regra.nome}.`);
    resultado[regra.nome] = {
      formula: regra.formula,
      parametros: regra.parametros,
      vigenteDe: regra.vigente_de,
      ...(regra.vigente_ate ? { vigenteAte: regra.vigente_ate } : {}),
      versao: regra.versao,
    };
  }
  return resultado;
}

export function gerarResultadosPreliminares(
  entrada: Record<string, unknown>,
  regras: RegraPreliminar[],
): ResultadoMotor {
  const dados = converterEntrada(entrada);
  return calcularTributacao(dados, converterRegras(regras, dados.periodoApuracao));
}
