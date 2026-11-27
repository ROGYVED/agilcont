import type { Regra } from "./tipos";

export const versaoRegrasVigente = "2026.11";

/**
 * Regras FICTÍCIAS para demonstração. Todos os valores são "exemplo" e não
 * representam alíquotas, limites ou textos legais reais.
 */
const link = "https://www.planalto.gov.br/";
const ilustrativo = (t: string) => `Texto ilustrativo (exemplo): ${t}`;

export const regras: Regra[] = [
  {
    id: "r1",
    nome: "Limite de receita para enquadramento no Simples (exemplo)",
    tributo: "Simples Nacional",
    regime: "Simples",
    vigenciaInicio: "2026-01-01",
    versao: "3",
    status: "aprovada",
    propostaPor: "usuario",
    propostaPorNome: "Otávio Quasar",
    trecho: {
      texto: ilustrativo(
        "considera-se elegível a empresa cuja receita bruta anual não ultrapasse o limite fixado para o regime.",
      ),
      norma: "Norma de exemplo nº 1",
      artigo: "art. 1º (exemplo)",
      link,
      consultadoEm: "2026-11-02",
    },
    parametros: [{ nome: "Limite anual (exemplo)", valor: "R$ 1.000.000,00 — exemplo" }],
    casos: [
      {
        entrada: "Receita anual R$ 900.000,00",
        esperado: "Elegível",
        obtido: "Elegível",
        passou: true,
      },
      {
        entrada: "Receita anual R$ 1.200.000,00",
        esperado: "Não elegível",
        obtido: "Não elegível",
        passou: true,
      },
    ],
    historico: [
      { versao: "3", data: "2026-01-10", autor: "Otávio Quasar", mudanca: "Revisão anual" },
      {
        versao: "2",
        data: "2025-01-12",
        autor: "Marina Aldebarã",
        mudanca: "Inclusão de casos de teste",
      },
    ],
  },
  {
    id: "r2",
    nome: "Faixa por proporção de folha (exemplo)",
    tributo: "Simples Nacional",
    regime: "Simples",
    vigenciaInicio: "2026-01-01",
    versao: "1",
    status: "proposta",
    propostaPor: "ia",
    propostaPorNome: "Assistente ÁgilConte",
    trecho: {
      texto: ilustrativo(
        "quando a proporção entre folha e receita atingir o percentual de referência, aplica-se a faixa alternativa.",
      ),
      norma: "Norma de exemplo nº 1",
      artigo: "art. 5º (exemplo)",
      link,
      consultadoEm: "2026-11-23",
    },
    parametros: [{ nome: "Proporção de referência (exemplo)", valor: "25% — exemplo" }],
    casos: [
      {
        entrada: "Folha 30% da receita",
        esperado: "Faixa alternativa",
        obtido: "Faixa alternativa",
        passou: true,
      },
      {
        entrada: "Folha 25% da receita",
        esperado: "Faixa alternativa",
        obtido: "Faixa padrão",
        passou: false,
      },
    ],
    historico: [
      {
        versao: "1",
        data: "2026-11-23",
        autor: "Assistente ÁgilConte",
        mudanca: "Regra proposta a partir do texto de exemplo",
      },
    ],
  },
  {
    id: "r3",
    nome: "Base presumida para comércio (exemplo)",
    tributo: "IRPJ",
    regime: "Presumido",
    vigenciaInicio: "2026-01-01",
    versao: "2",
    status: "aprovada",
    propostaPor: "usuario",
    propostaPorNome: "Marina Aldebarã",
    trecho: {
      texto: ilustrativo(
        "a base de cálculo será obtida aplicando-se o percentual de presunção sobre a receita bruta.",
      ),
      norma: "Norma de exemplo nº 2",
      artigo: "art. 3º (exemplo)",
      link,
      consultadoEm: "2026-10-15",
    },
    parametros: [
      { nome: "Percentual de presunção (exemplo)", valor: "10% — exemplo" },
      { nome: "Alíquota (exemplo)", valor: "10% — exemplo" },
    ],
    casos: [
      {
        entrada: "Receita trimestral R$ 100.000,00",
        esperado: "R$ 1.000,00",
        obtido: "R$ 1.000,00",
        passou: true,
      },
    ],
    historico: [
      {
        versao: "2",
        data: "2026-01-05",
        autor: "Marina Aldebarã",
        mudanca: "Atualização de vigência",
      },
    ],
  },
  {
    id: "r4",
    nome: "Base presumida para serviços (exemplo)",
    tributo: "CSLL",
    regime: "Presumido",
    vigenciaInicio: "2026-01-01",
    versao: "2",
    status: "em_revisao",
    propostaPor: "ia",
    propostaPorNome: "Assistente ÁgilConte",
    trecho: {
      texto: ilustrativo(
        "para atividades de prestação de serviços, aplica-se percentual de presunção diferenciado.",
      ),
      norma: "Norma de exemplo nº 3",
      artigo: "art. 7º (exemplo)",
      link,
      consultadoEm: "2026-11-20",
    },
    parametros: [
      { nome: "Percentual de presunção (exemplo)", valor: "30% — exemplo" },
      { nome: "Alíquota (exemplo)", valor: "10% — exemplo" },
    ],
    casos: [
      {
        entrada: "Receita de serviços R$ 100.000,00",
        esperado: "R$ 3.000,00",
        obtido: "R$ 3.000,00",
        passou: true,
      },
    ],
    historico: [
      {
        versao: "2",
        data: "2026-11-20",
        autor: "Assistente ÁgilConte",
        mudanca: "Ajuste no texto de referência",
      },
      { versao: "1", data: "2025-03-01", autor: "Otávio Quasar", mudanca: "Cadastro inicial" },
    ],
  },
  {
    id: "r5",
    nome: "Contribuições não cumulativas (exemplo)",
    tributo: "PIS/Cofins",
    regime: "Real",
    vigenciaInicio: "2024-01-01",
    vigenciaFim: "2025-12-31",
    versao: "1",
    status: "substituida",
    propostaPor: "usuario",
    propostaPorNome: "Marina Aldebarã",
    trecho: {
      texto: ilustrativo(
        "as contribuições incidem sobre o faturamento mensal, permitido o desconto de créditos.",
      ),
      norma: "Norma de exemplo nº 4",
      artigo: "art. 2º (exemplo)",
      link,
      consultadoEm: "2025-06-10",
    },
    parametros: [{ nome: "Alíquota conjunta (exemplo)", valor: "8% — exemplo" }],
    casos: [
      {
        entrada: "Faturamento R$ 100.000,00 sem créditos",
        esperado: "R$ 8.000,00",
        obtido: "R$ 8.000,00",
        passou: true,
      },
    ],
    historico: [
      {
        versao: "1",
        data: "2024-01-02",
        autor: "Marina Aldebarã",
        mudanca: "Substituída pela regra r6",
      },
    ],
  },
  {
    id: "r6",
    nome: "Contribuições não cumulativas — revisão (exemplo)",
    tributo: "PIS/Cofins",
    regime: "Real",
    vigenciaInicio: "2026-01-01",
    versao: "2",
    status: "aprovada",
    propostaPor: "usuario",
    propostaPorNome: "Otávio Quasar",
    trecho: {
      texto: ilustrativo(
        "as contribuições incidem sobre o faturamento mensal, com créditos sobre insumos.",
      ),
      norma: "Norma de exemplo nº 4",
      artigo: "art. 2º (exemplo)",
      link,
      consultadoEm: "2026-06-10",
    },
    parametros: [{ nome: "Alíquota conjunta (exemplo)", valor: "9% — exemplo" }],
    casos: [
      {
        entrada: "Faturamento R$ 100.000,00 sem créditos",
        esperado: "R$ 9.000,00",
        obtido: "R$ 9.000,00",
        passou: true,
      },
      {
        entrada: "Faturamento R$ 100.000,00 com R$ 2.000,00 de créditos",
        esperado: "R$ 7.000,00",
        obtido: "R$ 7.000,00",
        passou: true,
      },
    ],
    historico: [
      { versao: "2", data: "2026-01-02", autor: "Otávio Quasar", mudanca: "Substitui a regra r5" },
    ],
  },
  {
    id: "r7",
    nome: "Limite de receita do MEI (exemplo)",
    tributo: "Simples Nacional",
    regime: "MEI",
    vigenciaInicio: "2026-01-01",
    versao: "1",
    status: "rejeitada",
    propostaPor: "ia",
    propostaPorNome: "Assistente ÁgilConte",
    trecho: {
      texto: ilustrativo(
        "considera-se MEI o empresário individual com receita anual até o limite fixado.",
      ),
      norma: "Norma de exemplo nº 1",
      artigo: "art. 9º (exemplo)",
      link,
      consultadoEm: "2026-11-01",
    },
    parametros: [{ nome: "Limite anual (exemplo)", valor: "R$ 50.000,00 — exemplo" }],
    casos: [
      {
        entrada: "Receita R$ 60.000,00",
        esperado: "Não elegível",
        obtido: "Elegível",
        passou: false,
      },
    ],
    historico: [
      {
        versao: "1",
        data: "2026-11-01",
        autor: "Assistente ÁgilConte",
        mudanca: "Rejeitada: parâmetro divergente do texto",
      },
    ],
  },
  {
    id: "r8",
    nome: "Contratação de empregado pelo MEI (exemplo)",
    tributo: "Simples Nacional",
    regime: "MEI",
    vigenciaInicio: "2026-01-01",
    versao: "1",
    status: "proposta",
    propostaPor: "usuario",
    propostaPorNome: "Lívia Nébula",
    trecho: {
      texto: ilustrativo("o MEI poderá contratar número limitado de empregados."),
      norma: "Norma de exemplo nº 1",
      artigo: "art. 10 (exemplo)",
      link,
      consultadoEm: "2026-11-21",
    },
    parametros: [{ nome: "Máximo de empregados (exemplo)", valor: "1 — exemplo" }],
    casos: [
      { entrada: "2 empregados", esperado: "Não elegível", obtido: "Não elegível", passou: true },
    ],
    historico: [
      { versao: "1", data: "2026-11-21", autor: "Lívia Nébula", mudanca: "Cadastro inicial" },
    ],
  },
];
