export interface RespostaAssistente {
  pergunta: string;
  resposta: string;
  fontes: string[];
  acoes: { rotulo: string; confirmacao: string }[];
}

export const sugestoesAssistente = [
  "Explique por que o Simples ficou mais vantajoso",
  "Quais dados ainda faltam?",
  "Prepare um resumo para o cliente",
];

export const respostasAssistente: RespostaAssistente[] = [
  {
    pergunta: "Explique por que o Simples ficou mais vantajoso",
    resposta:
      "No cenário estimado, a alíquota efetiva do Simples Nacional (10,80%) ficou abaixo da carga do Lucro Presumido (14,04%), principalmente porque o ICMS e a CPP estão incluídos no DAS. A conclusão está sujeita à revisão do contador.",
    fontes: ["Motor de cálculo · Diagnóstico v2", "LC 123/2006, art. 18", "Regra R-SN-ALIQ-02"],
    acoes: [
      {
        rotulo: "Adicionar explicação ao relatório",
        confirmacao: "Deseja adicionar este texto à seção de comparação do relatório?",
      },
    ],
  },
  {
    pergunta: "Quais dados ainda faltam?",
    resposta:
      "Faltam três informações: folha de pagamento dos 12 meses, receitas com ICMS-ST e despesas operacionais dedutíveis. Sem elas, o Lucro Real permanece inconclusivo — dados insuficientes para concluir.",
    fontes: ["Coleta de dados · pendências p1, p2, p3"],
    acoes: [
      {
        rotulo: "Solicitar dados ao cliente",
        confirmacao: "Deseja preparar uma solicitação dessas informações ao cliente?",
      },
    ],
  },
  {
    pergunta: "Prepare um resumo para o cliente",
    resposta:
      'Rascunho: "Com base nos dados disponíveis, o cenário estimado indica que o Simples Nacional apresenta a menor carga tributária para a sua empresa. Este resultado será revisado pelo seu contador antes de qualquer decisão."',
    fontes: ["Motor de cálculo · Diagnóstico v2"],
    acoes: [
      {
        rotulo: "Inserir no resumo executivo",
        confirmacao: "Deseja inserir este rascunho no resumo executivo?",
      },
    ],
  },
];

export const avisoAssistente = "Os valores vêm do motor de cálculo; o assistente apenas explica.";
