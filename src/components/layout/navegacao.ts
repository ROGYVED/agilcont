import {
  LayoutDashboard,
  Building2,
  ClipboardList,
  BookOpenCheck,
  ShieldCheck,
  Settings,
} from "lucide-react";

export const itensMenu = [
  { titulo: "Painel", url: "/", icone: LayoutDashboard },
  { titulo: "Empresas", url: "/empresas", icone: Building2 },
  { titulo: "Diagnósticos", url: "/diagnosticos", icone: ClipboardList },
  { titulo: "Base de regras", url: "/regras", icone: BookOpenCheck },
  { titulo: "Auditoria", url: "/auditoria", icone: ShieldCheck },
  { titulo: "Configurações", url: "/configuracoes", icone: Settings },
] as const;

export const ativo = (atual: string, url: string) =>
  url === "/" ? atual === "/" : atual === url || atual.startsWith(url + "/");
