import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, ExternalLink, GripVertical, MessageCircle, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { CabecalhoPagina, EstadoVazio } from "@/components/agil";
import { usePapel, useSessao, qSessao } from "@/contexts/papel";
import {
  atualizarEtapaLeadBanco,
  enviarWhatsAppLead,
  listarLeadsBanco,
  type EtapaLead,
  type LeadCaptado,
} from "@/services";
import { meta } from "@/lib/meta";

const colunas: { etapa: EtapaLead; rotulo: string; detalhe: string }[] = [
  { etapa: "novo", rotulo: "Novos", detalhe: "Solicitações recebidas" },
  { etapa: "contato", rotulo: "Contato", detalhe: "Primeiro retorno" },
  { etapa: "analise", rotulo: "Em análise", detalhe: "Dados em revisão" },
  { etapa: "convertido", rotulo: "Convertidos", detalhe: "Oportunidade iniciada" },
  { etapa: "perdido", rotulo: "Encerrados", detalhe: "Sem continuidade" },
];

const qLeads = (escritorioId: string) =>
  queryOptions({
    queryKey: ["leads", escritorioId],
    queryFn: () => listarLeadsBanco(escritorioId),
  });

export const Route = createFileRoute("/_sistema/leads")({
  head: () =>
    meta("CRM de leads", "Acompanhe e organize as solicitações de pré-diagnóstico do escritório."),
  loader: async ({ context }) => {
    const sessao = await context.queryClient.ensureQueryData(qSessao);
    if (sessao?.atual) await context.queryClient.ensureQueryData(qLeads(sessao.atual.escritorioId));
  },
  component: CRMLeads,
});

function formatarMoeda(valor: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(valor);
}

function formatarData(valor: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(valor));
}

function CRMLeads() {
  const sessao = useSessao();
  const { permissoes } = usePapel();
  const escritorioId = sessao.atual.escritorioId;
  const { data: leads } = useSuspenseQuery(qLeads(escritorioId));
  const queryClient = useQueryClient();
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [copiando, setCopiando] = useState(false);
  const atualizarEtapa = useMutation({
    mutationFn: ({ id, etapa }: { id: string; etapa: EtapaLead }) =>
      atualizarEtapaLeadBanco(escritorioId, id, etapa),
    onSuccess: async (_resultado, variaveis) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["leads", escritorioId] }),
        ...(variaveis.etapa === "convertido"
          ? [
              queryClient.invalidateQueries({ queryKey: ["empresas", escritorioId] }),
              queryClient.invalidateQueries({ queryKey: ["diagnosticos"] }),
              queryClient.invalidateQueries({ queryKey: ["diagnosticos", "resumo"] }),
              queryClient.invalidateQueries({ queryKey: ["painel"] }),
            ]
          : []),
      ]);
      toast.success(
        variaveis.etapa === "convertido"
          ? "Lead convertido; empresa e diagnóstico criados."
          : "Etapa do lead atualizada.",
      );
    },
    onError: (erro) => {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível atualizar o lead.");
    },
  });
  const enviarWhatsApp = useMutation({
    mutationFn: enviarWhatsAppLead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["leads", escritorioId] });
      toast.success("Mensagem enviada e registrada no histórico.");
    },
    onError: (erro) => {
      toast.error(erro instanceof Error ? erro.message : "Não foi possível enviar a mensagem.");
    },
  });
  const linkPublico = `${window.location.origin}/landing/${sessao.atual.escritorio.slug_publico}`;

  const copiarLink = async () => {
    setCopiando(true);
    try {
      await navigator.clipboard.writeText(linkPublico);
      toast.success("Link de captação copiado.");
    } catch (erro) {
      console.error("Falha ao copiar o link público de captação.", erro);
      toast.error("Não foi possível copiar. Selecione e copie o link exibido.");
    } finally {
      setCopiando(false);
    }
  };

  const moverLead = (id: string, etapa: EtapaLead) => {
    const lead = leads.find((item) => item.id === id);
    if (!lead || lead.etapa === etapa) return;
    atualizarEtapa.mutate({ id, etapa });
  };

  return (
    <div>
      <CabecalhoPagina
        titulo="CRM de leads"
        descricao="Organize as solicitações de pré-diagnóstico por etapa do atendimento."
        acoes={
          <Button
            variant="assinatura"
            className="rounded-xl"
            onClick={() => void copiarLink()}
            disabled={copiando}
          >
            <Copy />
            {copiando ? "Copiando..." : "Copiar link público"}
          </Button>
        }
      />

      <div className="mb-6 rounded-2xl border bg-card/70 p-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            LINK EXCLUSIVO DE CAPTAÇÃO
          </p>
          <p className="mt-1 break-all font-mono text-xs text-sky sm:text-sm">{linkPublico}</p>
        </div>
        <a
          href={linkPublico}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-secondary hover:underline sm:mt-0"
        >
          Abrir página <ExternalLink className="size-4" />
        </a>
      </div>

      {leads.length === 0 ? (
        <EstadoVazio
          icone="pasta"
          titulo="Nenhum lead recebido"
          descricao="Compartilhe o link exclusivo para receber solicitações de pré-diagnóstico neste CRM."
          acao={
            <Button variant="outline" onClick={() => void copiarLink()}>
              <Copy /> Copiar link público
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
            <UsersRound className="size-4 text-secondary" />
            {leads.length} {leads.length === 1 ? "solicitação" : "solicitações"}
          </div>
          <div className="flex gap-3 overflow-x-auto pb-4">
            {colunas.map((coluna) => {
              const daEtapa = leads.filter((lead) => lead.etapa === coluna.etapa);
              return (
                <section
                  key={coluna.etapa}
                  aria-label={coluna.rotulo}
                  onDragOver={(evento) => evento.preventDefault()}
                  onDrop={(evento) => {
                    evento.preventDefault();
                    if (arrastando && permissoes.podeEditar) moverLead(arrastando, coluna.etapa);
                    setArrastando(null);
                  }}
                  className="w-[min(82vw,19rem)] shrink-0 rounded-2xl border bg-background-soft/70 p-3 sm:w-[19rem]"
                >
                  <div className="mb-3 flex items-start justify-between gap-2 px-1">
                    <div>
                      <h2 className="text-sm font-semibold">{coluna.rotulo}</h2>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{coluna.detalhe}</p>
                    </div>
                    <span className="grid min-w-7 place-items-center rounded-full bg-muted px-2 py-1 text-xs tabular">
                      {daEtapa.length}
                    </span>
                  </div>
                  <ul className="min-h-28 space-y-2">
                    {daEtapa.map((lead) => (
                      <li key={lead.id}>
                        <CartaoLead
                          lead={lead}
                          podeEditar={permissoes.podeEditar}
                          podeContatar={
                            lead.consentimentoVersao === "captacao-v2-master-whatsapp" &&
                            (permissoes.podeAprovar || lead.responsavelId === sessao.userId)
                          }
                          temSegundoFator={sessao.aal === "aal2"}
                          enviandoWhatsApp={enviarWhatsApp.isPending}
                          onEnviarWhatsApp={() => enviarWhatsApp.mutate(lead.id)}
                          arrastando={arrastando === lead.id}
                          onDragStart={() => setArrastando(lead.id)}
                          onDragEnd={() => setArrastando(null)}
                          onEtapa={(etapa) => moverLead(lead.id, etapa)}
                          bloqueado={atualizarEtapa.isPending}
                        />
                      </li>
                    ))}
                    {daEtapa.length === 0 && (
                      <li className="grid min-h-24 place-items-center rounded-xl border border-dashed text-xs text-muted-foreground">
                        Arraste um lead para cá
                      </li>
                    )}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function CartaoLead({
  lead,
  podeEditar,
  podeContatar,
  temSegundoFator,
  enviandoWhatsApp,
  onEnviarWhatsApp,
  arrastando,
  onDragStart,
  onDragEnd,
  onEtapa,
  bloqueado,
}: {
  lead: LeadCaptado;
  podeEditar: boolean;
  podeContatar: boolean;
  temSegundoFator: boolean;
  enviandoWhatsApp: boolean;
  onEnviarWhatsApp: () => void;
  arrastando: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onEtapa: (etapa: EtapaLead) => void;
  bloqueado: boolean;
}) {
  return (
    <article
      draggable={podeEditar}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`rounded-xl border bg-card p-3.5 shadow-sm transition-opacity ${arrastando ? "opacity-40" : ""}`}
    >
      <div className="flex items-start gap-2">
        {podeEditar && (
          <GripVertical
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 cursor-grab text-muted-foreground"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{lead.razaoSocial}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{lead.nomeContato}</p>
        </div>
      </div>
      <div className="mt-3 space-y-1.5 border-t pt-3 text-xs text-muted-foreground">
        <p>{lead.cnpj}</p>
        <p className="break-all">{lead.email}</p>
        <p>{lead.telefone}</p>
        <p>{[lead.municipio, lead.uf].filter(Boolean).join(" · ") || "Localidade não informada"}</p>
        <p>Faturamento informado: {formatarMoeda(lead.faturamentoDeclarado)}</p>
        <p>Recebido em {formatarData(lead.criadoEm)}</p>
      </div>
      {podeEditar && (
        <label className="mt-3 block text-[11px] font-medium text-muted-foreground">
          Mover para
          <select
            aria-label={`Mover ${lead.razaoSocial} para outra etapa`}
            value={lead.etapa}
            disabled={bloqueado}
            onChange={(evento) => onEtapa(evento.target.value as EtapaLead)}
            className="mt-1 h-9 w-full rounded-lg border bg-background px-2 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
          >
            {colunas.map((coluna) => (
              <option key={coluna.etapa} value={coluna.etapa}>
                {coluna.rotulo}
              </option>
            ))}
          </select>
        </label>
      )}
      {lead.mensagemEnviada ? (
        <p className="mt-3 rounded-lg bg-primary/10 px-3 py-2 text-xs font-medium text-primary">
          Primeiro contato via WhatsApp enviado
        </p>
      ) : podeContatar ? (
        <div className="mt-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                disabled={!temSegundoFator || enviandoWhatsApp}
              >
                <MessageCircle />
                {enviandoWhatsApp ? "Enviando..." : "Enviar primeiro contato"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Enviar mensagem pelo WhatsApp?</AlertDialogTitle>
                <AlertDialogDescription>
                  Uma mensagem inicial padrão será enviada para {lead.telefone} pela instância
                  configurada da Uazapi. O consentimento para contato foi registrado. Este envio
                  será auditado e não poderá ser repetido como primeiro contato.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  disabled={!temSegundoFator || enviandoWhatsApp}
                  onClick={onEnviarWhatsApp}
                >
                  Confirmar envio
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          {!temSegundoFator && (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Confirme o segundo fator para enviar mensagens.
            </p>
          )}
        </div>
      ) : lead.consentimentoVersao !== "captacao-v2-master-whatsapp" ? (
        <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
          Contato por WhatsApp indisponível: este lead não possui o consentimento exigido.
        </p>
      ) : null}
    </article>
  );
}
