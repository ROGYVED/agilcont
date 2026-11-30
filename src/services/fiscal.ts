import { supabase } from "@/integrations/supabase/client";
import { apenasDigitos } from "@/lib/formatos";
import { calcularTributacao, type DadosMotor, type RegraAprovada } from "@/lib/motor-tributario";
import type { SituacaoCadastral } from "@/mocks";

const erro = <T extends { data: unknown; error: unknown }>(r: T): NonNullable<T["data"]> => {
  if (r.error) throw r.error;
  if (r.data === null || r.data === undefined) throw new Error("Resposta vazia do banco.");
  return r.data as NonNullable<T["data"]>;
};

export interface DiagnosticoFiscal {
  id: string;
  escritorioId: string;
  empresaId: string;
  responsavelId: string | null;
  status:
    | "rascunho"
    | "aguardando_dados"
    | "pronto_calcular"
    | "calculado"
    | "em_revisao"
    | "aprovado"
    | "rejeitado"
    | "arquivado";
  versaoAtual: number;
  versaoRegras: string | null;
  versaoMotor: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export async function listarDiagnosticosBanco(escritorioId: string, empresaId?: string) {
  let consulta = supabase
    .from("diagnosticos")
    .select("*")
    .eq("escritorio_id", escritorioId)
    .order("atualizado_em", { ascending: false });
  if (empresaId) consulta = consulta.eq("empresa_id", empresaId);
  const r = erro(await consulta);
  return r.map((d) => ({
    id: d.id,
    escritorioId: d.escritorio_id,
    empresaId: d.empresa_id,
    responsavelId: d.responsavel_id,
    status: d.status,
    versaoAtual: d.versao_atual,
    versaoRegras: d.versao_regras,
    versaoMotor: d.versao_motor,
    criadoEm: d.criado_em,
    atualizadoEm: d.atualizado_em,
  })) as DiagnosticoFiscal[];
}

export async function criarDiagnosticoBanco(
  escritorioId: string,
  empresaId: string,
  responsavelId: string,
  userId: string,
) {
  const r = erro(
    await supabase
      .from("diagnosticos")
      .insert({
        escritorio_id: escritorioId,
        empresa_id: empresaId,
        responsavel_id: responsavelId,
        criado_por: userId,
        status: "aguardando_dados",
      })
      .select("id")
      .single(),
  );
  return r.id;
}

export async function obterDiagnosticoBanco(escritorioId: string, id: string) {
  const r = await supabase
    .from("diagnosticos")
    .select("*")
    .eq("escritorio_id", escritorioId)
    .eq("id", id)
    .maybeSingle();
  if (r.error) throw r.error;
  if (!r.data) return null;
  return {
    id: r.data.id,
    escritorioId: r.data.escritorio_id,
    empresaId: r.data.empresa_id,
    responsavelId: r.data.responsavel_id,
    status: r.data.status,
    versaoAtual: r.data.versao_atual,
    versaoRegras: r.data.versao_regras,
    versaoMotor: r.data.versao_motor,
    criadoEm: r.data.criado_em,
    atualizadoEm: r.data.atualizado_em,
  } as DiagnosticoFiscal;
}

export interface EmpresaCNPJPublica {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string;
  situacao: SituacaoCadastral | "";
  cnaePrincipal: string;
  cnaesSecundarios: string[];
  naturezaJuridica: string;
  municipio: string;
  uf: string;
  optanteSimples: boolean;
  optanteMei: boolean;
  abertura: string;
}

export type ResultadoConsultaCNPJ =
  | { encontrada: false; fonte: string; consultadoEm: string }
  | {
      encontrada: true;
      fonte: string;
      consultadoEm: string;
      empresa: EmpresaCNPJPublica;
    };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const situacoesCadastrais: SituacaoCadastral[] = ["ativa", "inapta", "baixada", "suspensa", "nula"];

function isResultadoConsultaCNPJ(value: unknown): value is ResultadoConsultaCNPJ {
  if (!isRecord(value) || typeof value["encontrada"] !== "boolean") return false;
  if (typeof value["fonte"] !== "string" || typeof value["consultadoEm"] !== "string") return false;
  if (!value["encontrada"]) return true;
  if (!isRecord(value["empresa"])) return false;

  const empresa = value["empresa"];
  return (
    typeof empresa["cnpj"] === "string" &&
    typeof empresa["razaoSocial"] === "string" &&
    typeof empresa["nomeFantasia"] === "string" &&
    (empresa["situacao"] === "" ||
      (typeof empresa["situacao"] === "string" &&
        situacoesCadastrais.includes(empresa["situacao"] as SituacaoCadastral))) &&
    typeof empresa["cnaePrincipal"] === "string" &&
    Array.isArray(empresa["cnaesSecundarios"]) &&
    empresa["cnaesSecundarios"].every((cnae) => typeof cnae === "string") &&
    typeof empresa["naturezaJuridica"] === "string" &&
    typeof empresa["municipio"] === "string" &&
    typeof empresa["uf"] === "string" &&
    typeof empresa["optanteSimples"] === "boolean" &&
    typeof empresa["optanteMei"] === "boolean" &&
    typeof empresa["abertura"] === "string"
  );
}

export async function consultarCNPJPublico(cnpj: string): Promise<ResultadoConsultaCNPJ> {
  const digitos = apenasDigitos(cnpj);
  if (!/^\d{14}$/.test(digitos)) throw new Error("CNPJ inválido.");
  const { data, error } = await supabase.functions.invoke("cnpj-consultar", {
    body: { cnpj: digitos },
  });
  if (error) {
    if (error.context instanceof Response) {
      const resposta: unknown = await error.context.clone().json();
      if (isRecord(resposta) && typeof resposta["error"] === "string")
        throw new Error(resposta["error"]);
    }
    throw error;
  }
  if (!isResultadoConsultaCNPJ(data))
    throw new Error("A fonte pública retornou uma resposta inválida. Tente novamente.");
  return data;
}

export const consultarCNPJ = consultarCNPJPublico;

export async function salvarDadosDiagnostico(
  escritorioId: string,
  diagnosticoId: string,
  versao: number,
  userId: string,
  dados: Array<{
    campo: string;
    valor: unknown;
    periodo?: string;
    origem: "base_cnpj" | "usuario" | "documento" | "ia";
    qualidade?: "confirmado" | "estimado" | "declarado" | "desconhecido";
  }>,
) {
  if (!dados.length) return;
  const r = await supabase.from("dados_informados").insert(
    dados.map((d) => ({
      escritorio_id: escritorioId,
      diagnostico_id: diagnosticoId,
      versao,
      campo: d.campo,
      valor: d.valor as never,
      periodo: d.periodo ?? null,
      origem: d.origem,
      qualidade: d.qualidade ?? "confirmado",
      autor_id: userId,
    })),
  );
  if (r.error) throw r.error;
  const u = await supabase
    .from("diagnosticos")
    .update({ versao_atual: versao + 1, status: "aguardando_dados" })
    .eq("escritorio_id", escritorioId)
    .eq("id", diagnosticoId);
  if (u.error) throw u.error;
}

export async function listarDadosDiagnostico(
  escritorioId: string,
  diagnosticoId: string,
  versao?: number,
) {
  let q = supabase
    .from("dados_informados")
    .select("*")
    .eq("escritorio_id", escritorioId)
    .eq("diagnostico_id", diagnosticoId);
  if (versao) q = q.eq("versao", versao);
  const r = erro(await q.order("criado_em", { ascending: false }));
  return r;
}

export async function listarRegrasBanco() {
  const r = erro(
    await supabase.from("regras").select("*").order("vigente_de", { ascending: false }),
  );
  return r;
}

export async function decidirRegraBanco(
  id: string,
  decisao: "aprovada" | "rejeitada",
  userId: string,
  comentario?: string,
) {
  const r = await supabase
    .from("regras")
    .update({
      status: decisao,
      aprovada_por: userId,
      aprovada_em: new Date().toISOString(),
      comentario: comentario ?? null,
    })
    .eq("id", id);
  if (r.error) throw r.error;
}

export async function calcularDiagnosticoBanco(
  escritorioId: string,
  diagnosticoId: string,
  userId: string,
) {
  const dadosLinhas = erro(
    await supabase
      .from("dados_informados")
      .select("campo,valor,periodo,origem,qualidade")
      .eq("escritorio_id", escritorioId)
      .eq("diagnostico_id", diagnosticoId),
  );
  const diag = await obterDiagnosticoBanco(escritorioId, diagnosticoId);
  if (!diag) throw new Error("Diagnóstico não encontrado.");

  const valores = Object.fromEntries(dadosLinhas.map((d) => [d.campo, d.valor]));
  const entrada: DadosMotor = {
    faturamento12m: Number(valores["faturamento12m"] ?? 0),
    periodoApuracao: String(valores["periodoApuracao"] ?? ""),
    ...(valores["faturamentoNaoDeclarado"] === undefined
      ? {}
      : { faturamentoNaoDeclarado: Number(valores["faturamentoNaoDeclarado"]) }),
    ...(valores["folha12m"] === undefined ? {} : { folha12m: Number(valores["folha12m"]) }),
    ...(valores["despesasOperacionais"] === undefined
      ? {}
      : { despesasOperacionais: Number(valores["despesasOperacionais"]) }),
    ...(valores["receitaRevendaPercentual"] === undefined
      ? {}
      : { receitaRevendaPercentual: Number(valores["receitaRevendaPercentual"]) }),
    ...(valores["anexo"] === undefined
      ? {}
      : { anexo: valores["anexo"] as NonNullable<DadosMotor["anexo"]> }),
    ...(valores["atividade"] === undefined
      ? {}
      : { atividade: valores["atividade"] as NonNullable<DadosMotor["atividade"]> }),
    ...(valores["situacaoCadastral"] === undefined
      ? {}
      : {
          situacaoCadastral: valores["situacaoCadastral"] as NonNullable<
            DadosMotor["situacaoCadastral"]
          >,
        }),
    ...(valores["optanteSimples"] === undefined
      ? {}
      : { optanteSimples: Boolean(valores["optanteSimples"]) }),
  };

  const regrasLinhas = erro(
    await supabase
      .from("regras")
      .select("nome,parametros,vigente_de,vigente_ate,status")
      .eq("status", "aprovada"),
  );
  const regras: Record<string, RegraAprovada> = Object.fromEntries(
    regrasLinhas.map((r) => [
      r.nome,
      {
        formula: r.nome,
        parametros: r.parametros as Record<string, number | string | boolean>,
        vigenteDe: r.vigente_de,
        ...(r.vigente_ate === null ? {} : { vigenteAte: r.vigente_ate }),
        versao: 1,
      },
    ]),
  );
  const resultado = calcularTributacao(entrada, regras);

  const calculo = erro(
    await supabase
      .from("calculos")
      .insert({
        escritorio_id: escritorioId,
        diagnostico_id: diagnosticoId,
        versao: diag.versaoAtual,
        motor_versao: resultado.motorVersao,
        entradas: entrada as never,
        intermediarios: {},
        memoria: resultado.resultados.flatMap((r) => r.memoria) as never,
        resultado: resultado as never,
        regras_versoes: regras as never,
        hash: resultado.hash,
        criado_por: userId,
      })
      .select("id")
      .single(),
  );

  await supabase.from("comparacoes").insert(
    resultado.resultados.map((r) => ({
      escritorio_id: escritorioId,
      calculo_id: calculo.id,
      regime: r.regime,
      resultado: r.resultado,
      tributos_mensais: r.tributosMensais ?? null,
      tributos_anuais: r.tributosAnuais ?? null,
      aliquota_efetiva: r.aliquotaEfetiva ?? null,
      faltando: r.faltando,
      riscos: r.riscos,
      sensibilidade: resultado.sensibilidade as never,
    })),
  );
  await supabase
    .from("diagnosticos")
    .update({ status: "calculado", versao_motor: resultado.motorVersao })
    .eq("escritorio_id", escritorioId)
    .eq("id", diagnosticoId);
  await supabase.rpc("registrar_evento", {
    p_escritorio: escritorioId,
    p_tipo: "calculo",
    p_evento: "diagnostico.calculado",
  });
  return resultado;
}

export async function aprovarDiagnosticoBanco(
  escritorioId: string,
  diagnosticoId: string,
  versao: number,
  userId: string,
  decisao: "aprovar" | "ajustes" | "rejeitar",
  comentario?: string,
) {
  const r = await supabase.from("aprovacoes").insert({
    escritorio_id: escritorioId,
    diagnostico_id: diagnosticoId,
    versao,
    decisao,
    comentario: comentario ?? null,
    aprovado_por: userId,
  });
  if (r.error) throw r.error;
  const status =
    decisao === "aprovar" ? "aprovado" : decisao === "rejeitar" ? "rejeitado" : "aguardando_dados";
  const u = await supabase
    .from("diagnosticos")
    .update({ status })
    .eq("escritorio_id", escritorioId)
    .eq("id", diagnosticoId);
  if (u.error) throw u.error;
}
