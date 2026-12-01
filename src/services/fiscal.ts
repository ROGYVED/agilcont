import { supabase } from "@/integrations/supabase/client";
import { obterEmpresaBanco, type EmpresaBanco } from "@/services/banco";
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

export interface RelatorioDiagnosticoBanco {
  diagnostico: DiagnosticoFiscal;
  empresa: EmpresaBanco;
  dados: Array<{
    id: string;
    campo: string;
    valor: unknown;
    periodo: string | null;
    origem: string | null;
    qualidade: string;
  }>;
  comparacoes: Array<{
    regime: string;
    resultado: string;
    tributosMensais: number | null;
    tributosAnuais: number | null;
    aliquotaEfetiva: number | null;
    faltando: string[];
    riscos: string[];
  }>;
  ultimaAprovacao: {
    decisao: string;
    comentario: string | null;
    criadoEm: string;
  } | null;
  regrasAprovadas: number;
  regrasPropostas: number;
}

export async function obterRelatorioDiagnosticoBanco(
  escritorioId: string,
  diagnosticoId: string,
): Promise<RelatorioDiagnosticoBanco | null> {
  const diagnostico = await obterDiagnosticoBanco(escritorioId, diagnosticoId);
  if (!diagnostico) return null;

  const empresa = await obterEmpresaBanco(diagnostico.empresaId);
  if (!empresa) throw new Error("A empresa deste diagnóstico não foi encontrada.");

  const [dadosResult, calculoResult, aprovacaoResult, regrasResult] = await Promise.all([
    supabase
      .from("dados_informados")
      .select("id,campo,valor,periodo,origem,qualidade")
      .eq("escritorio_id", escritorioId)
      .eq("diagnostico_id", diagnosticoId)
      .eq("versao", diagnostico.versaoAtual)
      .order("criado_em"),
    supabase
      .from("calculos")
      .select("id")
      .eq("escritorio_id", escritorioId)
      .eq("diagnostico_id", diagnosticoId)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("aprovacoes")
      .select("decisao,comentario,criado_em")
      .eq("escritorio_id", escritorioId)
      .eq("diagnostico_id", diagnosticoId)
      .order("criado_em", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("regras").select("status"),
  ]);
  if (dadosResult.error) throw dadosResult.error;
  if (calculoResult.error) throw calculoResult.error;
  if (aprovacaoResult.error) throw aprovacaoResult.error;
  if (regrasResult.error) throw regrasResult.error;

  const comparacoesResult = calculoResult.data
    ? await supabase
        .from("comparacoes")
        .select("regime,resultado,faltando,riscos")
        .eq("escritorio_id", escritorioId)
        .eq("calculo_id", calculoResult.data.id)
    : null;
  if (comparacoesResult?.error) throw comparacoesResult.error;

  return {
    diagnostico,
    empresa,
    dados: (dadosResult.data ?? []).map((dado) => ({
      id: dado.id,
      campo: dado.campo,
      valor: dado.valor,
      periodo: dado.periodo,
      origem: dado.origem,
      qualidade: dado.qualidade,
    })),
    comparacoes: (comparacoesResult?.data ?? []).map((comparacao) => ({
      regime: comparacao.regime,
      resultado: "B",
      tributosMensais: null,
      tributosAnuais: null,
      aliquotaEfetiva: null,
      faltando: comparacao.faltando,
      riscos: [
        ...new Set([
          ...comparacao.riscos,
          "Motor fiscal completo ainda não disponível; sem conclusão numérica.",
        ]),
      ],
    })),
    ultimaAprovacao: aprovacaoResult.data
      ? {
          decisao: aprovacaoResult.data.decisao,
          comentario: aprovacaoResult.data.comentario,
          criadoEm: aprovacaoResult.data.criado_em,
        }
      : null,
    regrasAprovadas: (regrasResult.data ?? []).filter((regra) => regra.status === "aprovada")
      .length,
    regrasPropostas: (regrasResult.data ?? []).filter((regra) => regra.status === "proposta")
      .length,
  };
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
    .update({ versao_atual: versao, status: "aguardando_dados" })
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

export async function obterRegraBanco(id: string) {
  const regraResult = await supabase.from("regras").select("*").eq("id", id).maybeSingle();
  if (regraResult.error) throw regraResult.error;
  if (!regraResult.data) return null;

  const [fonteResult, versoesResult] = await Promise.all([
    regraResult.data.fonte_id
      ? supabase
          .from("fontes_legais")
          .select("id,nome,norma,artigo,url,arquivo_path,trecho,consultado_em")
          .eq("id", regraResult.data.fonte_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("regra_versoes")
      .select("versao,parametros,vigencia,casos_teste,valido,criado_em")
      .eq("regra_id", id)
      .order("versao", { ascending: false }),
  ]);
  if (fonteResult.error) throw fonteResult.error;
  if (versoesResult.error) throw versoesResult.error;
  return { ...regraResult.data, fonte: fonteResult.data, versoes: versoesResult.data ?? [] };
}

export async function decidirRegraBanco(
  id: string,
  decisao: "aprovada" | "rejeitada" | "em_revisao",
  userId: string,
  comentario?: string,
) {
  if (decisao === "aprovada") {
    const regra = await obterRegraBanco(id);
    if (!regra) throw new Error("Regra não encontrada.");
    if (
      !(regra.fonte?.url || regra.fonte?.arquivo_path) ||
      !regra.versoes.some((versao) => versao.valido)
    )
      throw new Error("A regra precisa de fonte legal e versão validada antes da aprovação.");
  }
  const r = await supabase
    .from("regras")
    .update({
      status: decisao,
      comentario: comentario ?? null,
      ...(decisao === "aprovada"
        ? { aprovada_por: userId, aprovada_em: new Date().toISOString() }
        : { aprovada_por: null, aprovada_em: null }),
    })
    .eq("id", id)
    .in("status", ["proposta", "em_revisao"])
    .select("id")
    .maybeSingle();
  if (r.error) throw r.error;
  if (!r.data) throw new Error("Regra não encontrada ou não está disponível para revisão.");
}

export async function calcularDiagnosticoBanco(
  escritorioId: string,
  diagnosticoId: string,
  userId: string,
) {
  const diag = await obterDiagnosticoBanco(escritorioId, diagnosticoId);
  if (!diag) throw new Error("Diagnóstico não encontrado.");
  const dadosLinhas = erro(
    await supabase
      .from("dados_informados")
      .select("campo,valor,periodo,origem,qualidade")
      .eq("escritorio_id", escritorioId)
      .eq("diagnostico_id", diagnosticoId)
      .eq("versao", diag.versaoAtual),
  );

  const valores = Object.fromEntries(dadosLinhas.map((d) => [d.campo, d.valor]));
  const numeroOpcional = (valor: unknown) =>
    typeof valor === "number" && Number.isFinite(valor) ? valor : undefined;
  const faturamento12m = numeroOpcional(valores["faturamento12m"]);
  const faturamentoNaoDeclarado = numeroOpcional(valores["faturamentoNaoDeclarado"]);
  const folha12m = numeroOpcional(valores["folha12m"]);
  const despesasOperacionais = numeroOpcional(valores["despesasOperacionais"]);
  const receitaRevendaPercentual = numeroOpcional(valores["receitaRevendaPercentual"]);
  if (faturamento12m === undefined) throw new Error("Faturamento de 12 meses ausente ou inválido.");
  const entrada: DadosMotor = {
    faturamento12m,
    periodoApuracao: String(valores["periodoApuracao"] ?? ""),
    ...(faturamentoNaoDeclarado === undefined ? {} : { faturamentoNaoDeclarado }),
    ...(folha12m === undefined ? {} : { folha12m }),
    ...(despesasOperacionais === undefined ? {} : { despesasOperacionais }),
    ...(receitaRevendaPercentual === undefined ? {} : { receitaRevendaPercentual }),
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
    ...(typeof valores["optanteSimples"] !== "boolean"
      ? {}
      : { optanteSimples: valores["optanteSimples"] }),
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

  const comparacoes = await supabase.from("comparacoes").insert(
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
  if (comparacoes.error) throw comparacoes.error;
  const atualizacao = await supabase
    .from("diagnosticos")
    .update({ status: "calculado", versao_motor: resultado.motorVersao })
    .eq("escritorio_id", escritorioId)
    .eq("id", diagnosticoId);
  if (atualizacao.error) throw atualizacao.error;
  const evento = await supabase.rpc("registrar_evento", {
    p_escritorio: escritorioId,
    p_tipo: "calculo",
    p_evento: "diagnostico.calculado",
  });
  if (evento.error) throw evento.error;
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
  if (decisao === "aprovar")
    throw new Error(
      "A aprovação final está desativada enquanto o motor fiscal estiver incompleto.",
    );
  const r = await supabase.from("aprovacoes").insert({
    escritorio_id: escritorioId,
    diagnostico_id: diagnosticoId,
    versao,
    decisao,
    comentario: comentario ?? null,
    aprovado_por: userId,
  });
  if (r.error) throw r.error;
  const status = decisao === "rejeitar" ? "rejeitado" : "aguardando_dados";
  const u = await supabase
    .from("diagnosticos")
    .update({ status })
    .eq("escritorio_id", escritorioId)
    .eq("id", diagnosticoId);
  if (u.error) throw u.error;
}
