import type { Usuario } from "./tipos";

export const usuarios: Usuario[] = [
  {
    id: "u1",
    nome: "Marina Aldebarã",
    email: "marina@lumencontabil.exemplo",
    papel: "contador",
    crc: "CRC-SP 000123/O-4",
    ativo: true,
    iniciais: "MA",
    ultimoAcesso: "2026-11-24T01:10:00Z",
  },
  {
    id: "u2",
    nome: "Otávio Quasar",
    email: "otavio@lumencontabil.exemplo",
    papel: "administrador",
    crc: "CRC-SP 000456/O-1",
    ativo: true,
    iniciais: "OQ",
    ultimoAcesso: "2026-11-23T21:00:00Z",
  },
  {
    id: "u3",
    nome: "Lívia Nébula",
    email: "livia@lumencontabil.exemplo",
    papel: "analista",
    ativo: true,
    iniciais: "LN",
    ultimoAcesso: "2026-11-23T19:30:00Z",
  },
  {
    id: "u4",
    nome: "Caio Meridiano",
    email: "caio@lumencontabil.exemplo",
    papel: "analista",
    ativo: true,
    iniciais: "CM",
    ultimoAcesso: "2026-11-22T16:45:00Z",
  },
  {
    id: "u5",
    nome: "Beatriz Solstício",
    email: "beatriz@lumencontabil.exemplo",
    papel: "leitura",
    ativo: false,
    iniciais: "BS",
    ultimoAcesso: "2026-10-30T13:00:00Z",
  },
];

export const usuarioAtualId = "u1";

export const convites = [
  {
    token: "convite-demo",
    escritorio: "Lumen Contabilidade Integrada",
    papel: "analista" as const,
    email: "novo.membro@exemplo.com",
    convidadoPor: "Otávio Quasar",
    expiraEm: "2026-12-01",
  },
];

export const sessoesAtivas = [
  {
    id: "s1",
    dispositivo: "Chrome · Windows",
    local: "Campinas, SP",
    ultimoUso: "2026-11-24T01:10:00Z",
    atual: true,
  },
  {
    id: "s2",
    dispositivo: "Safari · iPhone",
    local: "Campinas, SP",
    ultimoUso: "2026-11-23T11:02:00Z",
    atual: false,
  },
];

export const codigosRecuperacao = [
  "7KQ2-9XLA",
  "M3PD-4TZE",
  "R8WN-2HCU",
  "B5JV-6YGF",
  "Q1SE-8NKD",
  "H4TA-3LWM",
];
