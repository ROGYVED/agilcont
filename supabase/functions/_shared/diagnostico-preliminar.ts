export interface RegraPreliminar {
  nome: string;
}

export interface ResultadoPreliminar {
  regime: "simples" | "presumido" | "real";
  resultado: "B";
  anual: null;
  faltando: string[];
}

const informado = (valor: unknown) => valor !== undefined && valor !== null && valor !== "";

export function gerarResultadosPreliminares(
  entrada: Record<string, unknown>,
  regras: RegraPreliminar[],
): ResultadoPreliminar[] {
  const nomesRegras = new Set(regras.map((regra) => regra.nome));
  const regimes: ResultadoPreliminar[] = [
    {
      regime: "simples",
      resultado: "B",
      anual: null,
      faltando: [
        ...(!informado(entrada["situacaoCadastral"]) ? ["Situação cadastral não confirmada"] : []),
        ...(!informado(entrada["anexo"]) ? ["Anexo de atividade"] : []),
        ...(typeof entrada["optanteSimples"] !== "boolean" ? ["Opção pelo Simples"] : []),
        ...(!nomesRegras.has("simples.efetiva") ? ["Regra aprovada do Simples"] : []),
        "Modelo completo do Simples Nacional ainda não disponível para cálculo.",
      ],
    },
    {
      regime: "presumido",
      resultado: "B",
      anual: null,
      faltando: [
        ...(!informado(entrada["situacaoCadastral"]) ? ["Situação cadastral não confirmada"] : []),
        ...(!informado(entrada["atividade"]) ? ["Tipo de atividade"] : []),
        ...(!nomesRegras.has("presumido.irpj_csll") ? ["Regra aprovada do Presumido"] : []),
        "Modelo completo do Lucro Presumido ainda não disponível para cálculo.",
      ],
    },
    {
      regime: "real",
      resultado: "B",
      anual: null,
      faltando: [
        ...(!informado(entrada["situacaoCadastral"]) ? ["Situação cadastral não confirmada"] : []),
        ...(!informado(entrada["despesasOperacionais"]) ? ["Despesas operacionais"] : []),
        ...(!informado(entrada["receitaRevendaPercentual"]) ? ["Composição de receitas"] : []),
        "Modelo completo de Lucro Real ainda não disponível para cálculo.",
      ],
    },
  ];
  return regimes;
}
