export type SituacaoCadastral = "ativa" | "inapta" | "baixada" | "suspensa" | "nula";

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
  | { encontrada: false; fonte: "BrasilAPI"; consultadoEm: string }
  | {
      encontrada: true;
      fonte: "BrasilAPI";
      consultadoEm: string;
      empresa: EmpresaCNPJPublica;
    };

export class ErroConsultaCNPJ extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const texto = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export function validarCNPJ(valor: string) {
  const digitos = valor.replace(/\D/g, "");
  if (digitos.length !== 14 || /^(\d)\1+$/.test(digitos)) return false;
  const calcular = (base: string, pesos: number[]) => {
    const soma = base.split("").reduce((total, digito, indice) => {
      return total + Number(digito) * (pesos[indice] ?? 0);
    }, 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const pesosPrimeiro = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const primeiro = calcular(digitos.slice(0, 12), pesosPrimeiro);
  const segundo = calcular(digitos.slice(0, 12) + primeiro, [6, ...pesosPrimeiro]);
  return digitos.endsWith(`${primeiro}${segundo}`);
}

function formatarCnae(codigo: unknown, descricao: unknown) {
  const digitos =
    typeof codigo === "number" || typeof codigo === "string"
      ? String(codigo).replace(/\D/g, "")
      : "";
  const codigoFormatado =
    digitos.length === 7 ? `${digitos.slice(0, 4)}-${digitos[4]}/${digitos.slice(5)}` : digitos;
  return [codigoFormatado, texto(descricao)].filter(Boolean).join(" - ");
}

function situacaoCadastral(registro: Record<string, unknown>): SituacaoCadastral | "" {
  const porDescricao: Record<string, SituacaoCadastral> = {
    ATIVA: "ativa",
    BAIXADA: "baixada",
    INAPTA: "inapta",
    NULA: "nula",
    SUSPENSA: "suspensa",
  };
  const descricao = texto(registro.descricao_situacao_cadastral)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  if (porDescricao[descricao]) return porDescricao[descricao];

  const porCodigo: Record<number, SituacaoCadastral> = {
    1: "nula",
    2: "ativa",
    3: "suspensa",
    4: "inapta",
    8: "baixada",
  };
  return typeof registro.situacao_cadastral === "number"
    ? (porCodigo[registro.situacao_cadastral] ?? "")
    : "";
}

export async function consultarCNPJPublico(cnpj: string): Promise<ResultadoConsultaCNPJ> {
  const digitos = cnpj.replace(/\D/g, "");
  if (!validarCNPJ(digitos)) throw new ErroConsultaCNPJ("CNPJ inválido.", 400);

  let resposta: Response;
  try {
    resposta = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digitos}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    console.error("Falha ao consultar a fonte pública de CNPJ.", error);
    throw new ErroConsultaCNPJ(
      "A consulta pública de CNPJ está temporariamente indisponível. Tente novamente.",
      502,
    );
  }

  const consultadoEm = new Date().toISOString();
  if (resposta.status === 404) return { encontrada: false, fonte: "BrasilAPI", consultadoEm };
  if (resposta.status === 429)
    throw new ErroConsultaCNPJ(
      "A fonte pública limitou temporariamente as consultas. Tente novamente em alguns minutos.",
      503,
    );
  if (!resposta.ok) {
    console.error("A fonte pública de CNPJ respondeu com status.", resposta.status);
    throw new ErroConsultaCNPJ(
      "A consulta pública de CNPJ está temporariamente indisponível. Tente novamente.",
      502,
    );
  }

  let dados: unknown;
  try {
    dados = await resposta.json();
  } catch (error) {
    console.error("Resposta inválida da fonte pública de CNPJ.", error);
    throw new ErroConsultaCNPJ("A fonte pública retornou dados inválidos. Tente novamente.", 502);
  }
  if (!isRecord(dados) || String(dados.cnpj ?? "").replace(/\D/g, "") !== digitos) {
    console.error("A fonte pública retornou um CNPJ diferente do consultado.");
    throw new ErroConsultaCNPJ("A fonte pública retornou dados inválidos. Tente novamente.", 502);
  }

  const razaoSocial = texto(dados.razao_social);
  if (!razaoSocial) {
    console.error("A fonte pública não retornou a razão social do CNPJ consultado.");
    throw new ErroConsultaCNPJ("A fonte pública retornou dados incompletos. Tente novamente.", 502);
  }
  if (
    (dados.opcao_pelo_simples !== null && typeof dados.opcao_pelo_simples !== "boolean") ||
    (dados.opcao_pelo_mei !== null && typeof dados.opcao_pelo_mei !== "boolean")
  ) {
    console.error("A fonte pública não retornou os indicadores do Simples Nacional e do MEI.");
    throw new ErroConsultaCNPJ("A fonte pública retornou dados incompletos. Tente novamente.", 502);
  }

  const cnaesSecundarios = Array.isArray(dados.cnaes_secundarios)
    ? dados.cnaes_secundarios
        .filter(isRecord)
        .map((cnae) => formatarCnae(cnae.codigo, cnae.descricao))
        .filter(Boolean)
    : [];

  return {
    encontrada: true,
    fonte: "BrasilAPI",
    consultadoEm,
    empresa: {
      cnpj: digitos,
      razaoSocial,
      nomeFantasia: texto(dados.nome_fantasia),
      situacao: situacaoCadastral(dados),
      cnaePrincipal: formatarCnae(dados.cnae_fiscal, dados.cnae_fiscal_descricao),
      cnaesSecundarios,
      naturezaJuridica: texto(dados.natureza_juridica),
      municipio: texto(dados.municipio),
      uf: texto(dados.uf).toUpperCase(),
      optanteSimples: dados.opcao_pelo_simples === true,
      optanteMei: dados.opcao_pelo_mei === true,
      abertura: texto(dados.data_inicio_atividade),
    },
  };
}
