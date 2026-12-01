import { supabase } from "@/integrations/supabase/client";
import { apenasDigitos } from "@/lib/formatos";

export interface LandingPublica {
  nomeEscritorio: string;
  cidade: string | null;
  uf: string | null;
}

export interface LeadPublicoEntrada {
  slug?: string;
  nomeContato: string;
  email: string;
  telefone: string;
  cnpj: string;
  faturamentoDeclarado: number;
  periodoInicio: string;
  periodoFim: string;
  regimeAtual: "simples" | "presumido" | "real" | "mei" | "nao_sei";
  consentiuContato: boolean;
}

const mensagemDaFalha = async (error: unknown) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "context" in error &&
    error.context instanceof Response
  ) {
    try {
      const body: unknown = await error.context.clone().json();
      if (typeof body === "object" && body !== null && "error" in body) return String(body.error);
    } catch {
      // A mensagem padrão abaixo cobre respostas de erro sem JSON.
    }
  }
  return error instanceof Error ? error.message : "Não foi possível enviar a solicitação.";
};

export async function obterLandingPublica(slug: string): Promise<LandingPublica> {
  if (!/^[0-9a-f-]{36}$/i.test(slug)) throw new Error("Link de diagnóstico inválido.");
  const { data, error } = await supabase.functions.invoke("lead-captura", {
    body: { acao: "escritorio", slug },
  });
  if (error) throw new Error(await mensagemDaFalha(error));
  if (
    typeof data !== "object" ||
    data === null ||
    typeof data.nomeEscritorio !== "string" ||
    !(typeof data.cidade === "string" || data.cidade === null) ||
    !(typeof data.uf === "string" || data.uf === null)
  )
    throw new Error("Não foi possível carregar os dados deste link.");
  return data as LandingPublica;
}

export async function enviarLeadPublico(entrada: LeadPublicoEntrada) {
  const { data, error } = await supabase.functions.invoke("lead-captura", {
    body: {
      acao: "capturar",
      ...(entrada.slug ? { slug: entrada.slug } : {}),
      nomeContato: entrada.nomeContato.trim(),
      email: entrada.email.trim().toLowerCase(),
      telefone: apenasDigitos(entrada.telefone),
      cnpj: apenasDigitos(entrada.cnpj),
      faturamentoDeclarado: entrada.faturamentoDeclarado,
      periodoInicio: entrada.periodoInicio,
      periodoFim: entrada.periodoFim,
      regimeAtual: entrada.regimeAtual,
      consentiuContato: entrada.consentiuContato,
    },
  });
  if (error) throw new Error(await mensagemDaFalha(error));
  if (
    typeof data !== "object" ||
    data === null ||
    data.recebida !== true ||
    typeof data.diagnosticoPronto !== "boolean"
  )
    throw new Error("O servidor não confirmou o recebimento. Tente novamente.");
  return { diagnosticoPronto: data.diagnosticoPronto };
}

export async function enviarWhatsAppLead(leadId: string) {
  const { data, error } = await supabase.functions.invoke("lead-whatsapp", {
    body: { leadId },
  });
  if (error) throw new Error(await mensagemDaFalha(error));
  if (typeof data !== "object" || data === null || data.sent !== true)
    throw new Error("O servidor não confirmou o envio da mensagem.");
}
