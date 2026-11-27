/**
 * Camada de acesso a dados. Hoje lê os mocks; depois será trocada pelo banco
 * sem alterar as telas.
 */
import {
  empresas,
  diagnosticos,
  regras,
  eventosAuditoria,
  atividadesRecentes,
  usuarios,
  usuarioAtualId,
  escritorio,
  notificacoes,
  convites,
  cnpjsNaoEncontrados,
  historicoEmpresas,
  sessoesAtivas,
  codigosRecuperacao,
  respostasAssistente,
  sugestoesAssistente,
  cadeiaIntegra,
  versaoRegrasVigente,
  avisoAssistente,
} from "@/mocks";
import type { Empresa } from "@/mocks";
import { apenasDigitos } from "@/lib/formatos";

const espera = <T>(v: T, ms = 350) =>
  new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), ms));

export const obterEscritorio = () => espera(escritorio);
export const listarNotificacoes = () => espera(notificacoes);
export const listarNotificacoesSync = () => notificacoes;
export const listarUsuarios = () => espera(usuarios);
export const obterUsuarioAtual = () => espera(usuarios.find((u) => u.id === usuarioAtualId)!);
export const obterUsuarioSync = (id: string) => usuarios.find((u) => u.id === id);
export const obterConvite = (token: string) =>
  espera(convites.find((c) => c.token === token) ?? null);
export const listarSessoes = () => espera(sessoesAtivas);
export const listarCodigosRecuperacao = () => espera(codigosRecuperacao);

export const listarEmpresas = () => espera(empresas);
export const obterEmpresa = (id: string) => espera(empresas.find((e) => e.id === id) ?? null);
export const obterEmpresaSync = (id: string) => empresas.find((e) => e.id === id);
export const obterHistoricoEmpresa = (id: string) => espera(historicoEmpresas[id] ?? []);
export function buscarEmpresasSync(termo: string): Empresa[] {
  const t = termo.trim().toLowerCase();
  if (!t) return [];
  const d = apenasDigitos(t);
  return empresas.filter(
    (e) =>
      e.razaoSocial.toLowerCase().includes(t) ||
      e.nomeFantasia.toLowerCase().includes(t) ||
      (d.length >= 3 && apenasDigitos(e.cnpj).includes(d)),
  );
}
/** Consulta fictícia à base de CNPJ. */
export async function consultarCNPJ(cnpj: string) {
  const d = apenasDigitos(cnpj);
  const achada = empresas.find((e) => apenasDigitos(e.cnpj) === d);
  if (achada) return espera({ encontrada: true as const, empresa: achada }, 800);
  if (cnpjsNaoEncontrados.some((c) => apenasDigitos(c) === d))
    return espera({ encontrada: false as const }, 800);
  const base = empresas[0]!;
  return espera(
    {
      encontrada: true as const,
      empresa: {
        ...base,
        id: "nova",
        cnpj,
        razaoSocial: "Empresa Exemplo Fictícia Ltda",
        nomeFantasia: "Exemplo Fictício",
      },
    },
    800,
  );
}

export const listarDiagnosticos = () => espera(diagnosticos);
export const obterDiagnostico = (id: string) =>
  espera(diagnosticos.find((d) => d.id === id) ?? null);
export const listarDiagnosticosDaEmpresa = (empresaId: string) =>
  espera(diagnosticos.filter((d) => d.empresaId === empresaId));

export const listarRegras = () => espera(regras);
export const obterRegra = (id: string) => espera(regras.find((r) => r.id === id) ?? null);
export const obterVersaoRegras = () => versaoRegrasVigente;

export const listarEventosAuditoria = () => espera(eventosAuditoria);
export const verificarCadeiaAuditoria = () => espera(cadeiaIntegra);
export const listarAtividadesRecentes = () => espera(atividadesRecentes);

export const obterAvisoAssistente = () => avisoAssistente;
export const listarSugestoesAssistente = () => sugestoesAssistente;
export const perguntarAssistente = (pergunta: string) =>
  espera(
    respostasAssistente.find((r) => r.pergunta === pergunta) ?? {
      pergunta,
      resposta:
        "Posso explicar os resultados do diagnóstico, os dados pendentes ou preparar um resumo. Escolha uma das sugestões.",
      fontes: [],
      acoes: [],
    },
    900,
  );

/** Indicadores do Painel derivados dos mocks. */
export async function obterIndicadoresPainel() {
  const ds = diagnosticos;
  const emAndamento = ds.filter((d) =>
    ["rascunho", "aguardando_dados", "pronto_calcular", "calculado"].includes(d.status),
  ).length;
  const porResponsavel = usuarios
    .filter((u) => u.ativo && u.papel !== "leitura")
    .map((u) => ({
      usuario: u,
      aguardandoDados: ds.filter((d) => d.responsavelId === u.id && d.status === "aguardando_dados")
        .length,
      emRevisao: ds.filter((d) => d.responsavelId === u.id && d.status === "em_revisao").length,
      outros: ds.filter(
        (d) =>
          d.responsavelId === u.id &&
          ["rascunho", "pronto_calcular", "calculado"].includes(d.status),
      ).length,
    }));
  return espera({
    empresas: empresas.length,
    emAndamento,
    aguardandoDados: ds.filter((d) => d.status === "aguardando_dados").length,
    aguardandoRevisao: ds.filter((d) => d.status === "em_revisao").length,
    porResponsavel,
  });
}

export type * from "@/mocks/tipos";
import type { Diagnostico, Regime, Origem } from "@/mocks";

/** CNPJs fictícios para testar cada caso da consulta. */
export const cnpjsDeTeste = [
  { rotulo: "Encontrado (ativa)", cnpj: "00.123.456/0001-49" },
  { rotulo: "Não encontrado", cnpj: "00.901.234/0001-00" },
  { rotulo: "Inapta", cnpj: "00.789.012/0001-47" },
  { rotulo: "Baixada", cnpj: "00.890.123/0001-45" },
  { rotulo: "Inválido", cnpj: "00.123.456/0001-00" },
];

const ultimoDiag = (empresaId: string) =>
  [...diagnosticos]
    .filter((d) => d.empresaId === empresaId)
    .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))[0];

export const listarEmpresasComResumo = () =>
  espera(
    empresas.map((e) => ({
      ...e,
      ultimoDiagnostico: ultimoDiag(e.id) ?? null,
      responsavel: usuarios.find((u) => u.id === e.responsavelId) ?? null,
    })),
  );

export const listarDiagnosticosComResumo = () =>
  espera(
    diagnosticos.map((d) => ({
      ...d,
      empresa: empresas.find((e) => e.id === d.empresaId) ?? null,
      responsavel: usuarios.find((u) => u.id === d.responsavelId) ?? null,
    })),
  );

export const listarResponsaveis = () =>
  espera(usuarios.filter((u) => u.ativo && u.papel !== "leitura"));

/** Rota de destino ao abrir um diagnóstico, conforme o status. */
export const destinoDiagnostico = (d: Pick<Diagnostico, "status">) =>
  ["rascunho", "aguardando_dados", "pronto_calcular"].includes(d.status)
    ? ("coleta" as const)
    : ("comparacao" as const);

export interface NovoDiagnosticoEntrada {
  empresaId: string;
  faturamento: number;
  periodo: string;
  origem: string;
  naoDeclarado?: number;
  regime: Regime;
}
/** Mock: cria o diagnóstico em memória e devolve o id. */
export async function criarDiagnostico(e: NovoDiagnosticoEntrada) {
  const id = `d${diagnosticos.length + 1}-${Date.now().toString(36)}`;
  const agora = new Date().toISOString();
  const origemDado: Origem = e.origem === "Documento fiscal" ? "documento" : "usuario";
  diagnosticos.push({
    id,
    empresaId: e.empresaId,
    status: "aguardando_dados",
    versao: 1,
    responsavelId: usuarioAtualId,
    criadoEm: agora,
    atualizadoEm: agora,
    versaoRegras: versaoRegrasVigente,
    faturamentoDeclarado: e.faturamento,
    periodo: e.periodo,
    origemFaturamento: e.origem,
    ...(e.naoDeclarado ? { faturamentoNaoDeclarado: e.naoDeclarado } : {}),
    progresso: { simples: 40, presumido: 30, real: 15 },
    resultados: [],
    mei: { possivel: false, motivo: "A avaliar." },
    sensibilidade: [],
    premissas: [],
    limitacoes: [],
    memoria: [],
    dadosConfirmados: [
      {
        id: "c1",
        rotulo: "Faturamento declarado 12 meses",
        valor: e.faturamento.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
        periodo: e.periodo,
        origem: origemDado,
      },
    ],
    pendencias: [],
    versoes: [{ versao: 1, data: agora, autorId: usuarioAtualId, mudanca: "Diagnóstico criado" }],
  });
  return espera(id, 500);
}
export type { RespostaAssistente } from "@/mocks";

export type AcaoRevisao = "aprovar" | "ajustes" | "rejeitar";
/** Mock: registra a revisão do diagnóstico em memória. */
export async function revisarDiagnostico(id: string, acao: AcaoRevisao, comentario: string) {
  const d = diagnosticos.find((x) => x.id === id);
  if (!d) throw new Error("Diagnóstico não encontrado");
  const agora = new Date().toISOString();
  d.status =
    acao === "aprovar" ? "aprovado" : acao === "rejeitar" ? "rejeitado" : "aguardando_dados";
  if (acao === "aprovar") d.aprovacao = { porId: usuarioAtualId, em: agora };
  d.atualizadoEm = agora;
  void comentario;
  return espera(d, 400);
}
/** Mock: registra a revisão da regra em memória. */
export async function revisarRegra(id: string, acao: AcaoRevisao, comentario: string) {
  const r = regras.find((x) => x.id === id);
  if (!r) throw new Error("Regra não encontrada");
  r.status = acao === "aprovar" ? "aprovada" : acao === "rejeitar" ? "rejeitada" : "em_revisao";
  const autor = usuarios.find((u) => u.id === usuarioAtualId)?.nome ?? "";
  const rot = { aprovar: "Aprovada", ajustes: "Ajuste pedido", rejeitar: "Rejeitada" }[acao];
  r.historico.unshift({
    versao: r.versao,
    data: new Date().toISOString().slice(0, 10),
    autor,
    mudanca: comentario ? `${rot}: ${comentario}` : rot,
  });
  return espera(r, 400);
}
export * from "./banco";
export * from "./fiscal";
