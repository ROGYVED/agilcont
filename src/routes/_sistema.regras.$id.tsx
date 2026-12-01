import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BarraRevisao, CartaoVidro, ErroRota, EstadoVazio, StatusRegra } from "@/components/agil";
import { decidirRegraBanco, obterRegraBanco } from "@/services";
import { qSessao, usePapel, useSessao } from "@/contexts/papel";
import { formatarData } from "@/lib/formatos";
import { meta } from "@/lib/meta";
import type { Json } from "@/integrations/supabase/types";

const qRegra = (id: string) =>
  queryOptions({ queryKey: ["regra", id], queryFn: () => obterRegraBanco(id) });

export const Route = createFileRoute("/_sistema/regras/$id")({
  loader: async ({ context, params }) => {
    const regra = await context.queryClient.ensureQueryData(qRegra(params.id));
    if (!regra) throw notFound();
  },
  head: () => meta("Regra", "Fonte legal, parâmetros e validação da regra registrada no banco."),
  pendingComponent: () => (
    <div className="grid gap-4 lg:grid-cols-2">
      <Skeleton className="h-64 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  ),
  errorComponent: ErroRota,
  notFoundComponent: () => (
    <EstadoVazio
      icone="balanca"
      titulo="Regra não encontrada"
      acao={
        <Button asChild variant="outline">
          <Link to="/regras">Voltar à base de regras</Link>
        </Button>
      }
    />
  ),
  component: Pagina,
});

function jsonBonito(valor: Json) {
  return JSON.stringify(valor, null, 2);
}

function referenciasComplementares(parametros: Json) {
  if (typeof parametros !== "object" || parametros === null || Array.isArray(parametros)) return [];
  const referencias = parametros["referencias"];
  if (!Array.isArray(referencias)) return [];
  return referencias.flatMap((referencia) => {
    if (typeof referencia !== "object" || referencia === null || Array.isArray(referencia))
      return [];
    const norma = referencia["norma"];
    const url = referencia["url"];
    const artigos = referencia["artigos"] ?? referencia["artigo"];
    if (typeof norma !== "string" || typeof url !== "string" || !url.startsWith("https://"))
      return [];
    return [{ norma, url, ...(typeof artigos === "string" ? { artigos } : {}) }];
  });
}

function Pagina() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { permissoes } = usePapel();
  const { userId } = useSessao();
  const { data: regra } = useSuspenseQuery(qRegra(id));
  if (!regra) return <EstadoVazio icone="balanca" titulo="Regra não encontrada" />;

  async function revisar(acao: "aprovar" | "ajustes" | "rejeitar", comentario: string) {
    try {
      await decidirRegraBanco(
        id,
        acao === "aprovar" ? "aprovada" : acao === "ajustes" ? "em_revisao" : "rejeitada",
        userId,
        comentario,
      );
      await qc.invalidateQueries({ queryKey: ["regra", id] });
      await qc.invalidateQueries({ queryKey: ["regras"] });
      toast.success(
        acao === "aprovar"
          ? "Regra aprovada."
          : acao === "ajustes"
            ? "Regra devolvida para revisão."
            : "Regra rejeitada.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível revisar a regra.");
      throw error;
    }
  }

  const podeRevisar =
    permissoes.podeAprovar && (regra.status === "proposta" || regra.status === "em_revisao");
  const versaoAtual = regra.versoes[0];
  const parametrosAtuais = versaoAtual?.parametros ?? regra.parametros;
  const referencias = referenciasComplementares(parametrosAtuais);

  return (
    <div className="space-y-5">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2">
          <Link to="/regras">
            <ArrowLeft />
            Base de regras
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold sm:text-3xl">{regra.nome}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <StatusRegra status={regra.status} />
          <span>
            {regra.tributo} · {regra.regime} · vigente desde {regra.vigente_de}
          </span>
        </div>
      </div>

      {podeRevisar && (
        <BarraRevisao
          titulo="Revisão da regra"
          rotuloAjustes="Devolver para revisão"
          aoConfirmar={revisar}
        />
      )}

      {!(regra.fonte?.url || regra.fonte?.arquivo_path) ||
      !regra.versoes.some((versao) => versao.valido) ? (
        <CartaoVidro className="border-warning/40">
          <h2 className="font-semibold">Aprovação bloqueada</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A regra precisa ter uma fonte legal identificada e uma versão com casos de teste
            validados. O sistema não usa regras sem essa validação.
          </p>
        </CartaoVidro>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <CartaoVidro className="space-y-3">
          <h2 className="font-semibold">Fonte legal</h2>
          {regra.fonte ? (
            <>
              <p className="text-sm font-medium">{regra.fonte.nome}</p>
              <p className="text-sm text-muted-foreground">
                {regra.fonte.norma}
                {regra.fonte.artigo ? ` · ${regra.fonte.artigo}` : ""}
              </p>
              {regra.fonte.consultado_em && (
                <p className="text-xs text-muted-foreground">
                  Consultada em {formatarData(regra.fonte.consultado_em)}
                </p>
              )}
              {regra.fonte.url && (
                <a
                  href={regra.fonte.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-secondary underline-offset-4 hover:underline"
                >
                  Abrir fonte <ExternalLink className="size-3.5" />
                </a>
              )}
              {regra.fonte.arquivo_path && (
                <p className="text-xs text-muted-foreground">Arquivo vinculado à fonte legal.</p>
              )}
              {regra.fonte.trecho && (
                <blockquote className="rounded-xl border-l-4 border-secondary bg-secondary-soft p-3 text-sm">
                  {regra.fonte.trecho}
                </blockquote>
              )}
              {referencias.length > 0 && (
                <div className="space-y-2 border-t pt-3">
                  <h3 className="text-sm font-medium">Referências legais complementares</h3>
                  <ul className="space-y-1">
                    {referencias.map((referencia) => (
                      <li key={referencia.url}>
                        <a
                          href={referencia.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-secondary underline-offset-4 hover:underline"
                        >
                          {referencia.norma}
                          {referencia.artigos ? ` · ${referencia.artigos}` : ""}
                          <ExternalLink className="ml-1 inline size-3.5" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma fonte legal vinculada.</p>
          )}
        </CartaoVidro>

        <CartaoVidro className="space-y-3">
          <h2 className="font-semibold">Parâmetros registrados</h2>
          <p className="text-sm text-muted-foreground">Fórmula: {regra.formula}</p>
          <pre className="overflow-x-auto rounded-xl bg-muted p-3 text-xs">
            {jsonBonito(versaoAtual?.parametros ?? regra.parametros)}
          </pre>
        </CartaoVidro>
      </div>

      <CartaoVidro className="space-y-3">
        <h2 className="font-semibold">Versões e casos de teste</h2>
        {regra.versoes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma versão validada foi registrada.</p>
        ) : (
          <ul className="divide-y">
            {regra.versoes.map((versao) => (
              <li key={versao.versao} className="py-3">
                <p className="font-medium">
                  Versão {versao.versao} · {versao.valido ? "validada" : "pendente de validação"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Registrada em {formatarData(versao.criado_em)}
                </p>
                <pre className="mt-2 overflow-x-auto rounded-xl bg-muted p-3 text-xs">
                  {jsonBonito(versao.casos_teste)}
                </pre>
              </li>
            ))}
          </ul>
        )}
        {regra.comentario && (
          <p className="border-t pt-3 text-sm text-muted-foreground">{regra.comentario}</p>
        )}
      </CartaoVidro>
    </div>
  );
}
