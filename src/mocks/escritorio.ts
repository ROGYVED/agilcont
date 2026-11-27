import type { Escritorio, Notificacao } from "./tipos";

export const escritorio: Escritorio = {
  id: "esc-1",
  nome: "Lumen Contabilidade Integrada",
  cnpj: "00.111.222/0001-81",
  cidade: "Campinas",
  uf: "SP",
  email: "contato@lumencontabil.exemplo",
  telefone: "(19) 3000-0000",
  corRelatorio: "#2563EB",
  plano: "Profissional",
};

export const notificacoes: Notificacao[] = [
  {
    id: "n1",
    titulo: "Diagnóstico aguardando revisão",
    descricao: "Padaria Trigo Dourado · v2",
    dataHora: "2026-11-23T18:20:00Z",
    lida: false,
  },
  {
    id: "n2",
    titulo: "Nova regra proposta pela IA",
    descricao: "Sublimite estadual do ICMS no Simples",
    dataHora: "2026-11-23T14:05:00Z",
    lida: false,
  },
  {
    id: "n3",
    titulo: "Dados recebidos do cliente",
    descricao: "Oficina Engrenagem Azul enviou a folha",
    dataHora: "2026-11-22T12:40:00Z",
    lida: true,
  },
];
