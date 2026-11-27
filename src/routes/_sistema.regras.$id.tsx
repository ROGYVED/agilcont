import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, ExternalLink, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarraRevisao,
  CartaoVidro,
  ErroRota,
  EstadoVazio,
  LinhaDoTempo,
  PropostaPor,
  Selo,
  StatusRegra,
  vigencia,
} from "@/components/agil";
import { obterRegra, revisarRegra } from "@/services";
import type { Regra } from "@/services";
import { usePapel } from "@/contexts/papel";
import { formatarData } from "@/lib/formatos";
import { meta } from "@/lib/meta";

const qRegra = (id: string) =>
  queryOptions({ queryKey: ["regra", id], queryFn: () => obterRegra(id) });

export const Route = createFileRoute("/_sistema/regras/$id")({
  loader: async ({ context, params }) => {
    const r = await context.queryClient.ensureQueryData(qRegra(params.id));
    if (!r) throw notFound();
  },
  head: () => meta("Regra", "Trecho legal, parâmetros extraídos e casos de teste da regra."),
  pendingComponent: () => (
    <div className="grid gap-4 lg:grid-cols-3">
      <Skeleton className="h-64 rounded-2xl" />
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

function Trecho({ r }: { r: Regra }) {
  return (
    <CartaoVidro className="space-y-3">
      <h2 className="font-semibold">Trecho da lei</h2>
      <blockquote className="rounded-xl border-l-4 border-secondary bg-secondary-soft p-3 text-sm">
        {r.trecho.texto}
      </blockquote>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Norma</dt>
        <dd>{r.trecho.norma}</dd>
        <dt className="text-muted-foreground">Artigo</dt>
        <dd>{r.trecho.artigo}</dd>
        <dt className="text-muted-foreground">Consulta</dt>
        <dd className="tabular">{formatarData(r.trecho.consultadoEm)}</dd>
      </dl>
      <a
        href={r.trecho.link}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-sm text-secondary underline-offset-4 hover:underline"
      >
        Abrir fonte <ExternalLink className="size-3.5" />
      </a>
    </CartaoVidro>
  );
}
function Parametros({ r }: { r: Regra }) {
  return (
    <CartaoVidro className="space-y-3">
      <h2 className="font-semibold">Parâmetros extraídos</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Parâmetro</TableHead>
            <TableHead>Valor</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {r.parametros.map((p) => (
            <TableRow key={p.nome}>
              <TableCell>{p.nome}</TableCell>
              <TableCell className="tabular">{p.valor}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="text-sm">
        <span className="text-muted-foreground">Vigência: </span>
        <span className="tabular">{vigencia(r)}</span>
      </p>
      <Selo tom="ambar">Valores de exemplo — não são alíquotas reais</Selo>
    </CartaoVidro>
  );
}
function Casos({ r }: { r: Regra }) {
  const ok = r.casos.filter((c) => c.passou).length;
  return (
    <CartaoVidro className="space-y-3">
      <h2 className="font-semibold">
        Casos de teste{" "}
        <span className="tabular text-sm font-normal text-muted-foreground">
          ({ok}/{r.casos.length} passaram)
        </span>
      </h2>
      <ul className="space-y-2">
        {r.casos.map((c, i) => (
          <li key={i} className="rounded-xl border bg-background p-3 text-sm">
            <p className="flex items-start gap-2 font-medium">
              {c.passou ? (
                <Check className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-label="Passou" />
              ) : (
                <X className="mt-0.5 size-4 shrink-0 text-destructive" aria-label="Falhou" />
              )}
              {c.entrada}
            </p>
            <p className="pl-6 text-muted-foreground">Esperado: {c.esperado}</p>
            <p className={`pl-6 ${c.passou ? "text-muted-foreground" : "text-destructive"}`}>
              Obtido: {c.obtido}
            </p>
          </li>
        ))}
      </ul>
    </CartaoVidro>
  );
}

function Pagina() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: r } = useSuspenseQuery(qRegra(id));
  const { permissoes } = usePapel();
  if (!r) return <EstadoVazio icone="balanca" titulo="Regra não encontrada" />;

  async function revisar(acao: "aprovar" | "ajustes" | "rejeitar", comentario: string) {
    await revisarRegra(id, acao, comentario);
    await qc.invalidateQueries({ queryKey: ["regra", id] });
    await qc.invalidateQueries({ queryKey: ["regras"] });
    toast.success(
      acao === "aprovar"
        ? "Regra aprovada."
        : acao === "ajustes"
          ? "Ajuste pedido."
          : "Regra rejeitada.",
    );
  }
  const podeRevisar =
    permissoes.podeAprovar && (r.status === "proposta" || r.status === "em_revisao");

  return (
    <div className="space-y-5">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2">
          <Link to="/regras">
            <ArrowLeft />
            Base de regras
          </Link>
        </Button>
        <h1 className="text-2xl font-semibold sm:text-3xl">{r.nome}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <StatusRegra status={r.status} />
          <PropostaPor r={r} />
          <span>
            {r.tributo} · {r.regime} · v{r.versao}
          </span>
        </div>
      </div>
      {podeRevisar && (
        <BarraRevisao
          titulo="Revisão da regra"
          rotuloAjustes="Pedir ajuste"
          aoConfirmar={revisar}
        />
      )}
      <div className="hidden gap-4 lg:grid lg:grid-cols-3">
        <Trecho r={r} />
        <Parametros r={r} />
        <Casos r={r} />
      </div>
      <Tabs defaultValue="trecho" className="lg:hidden">
        <TabsList className="w-full">
          <TabsTrigger value="trecho" className="flex-1">
            Trecho
          </TabsTrigger>
          <TabsTrigger value="param" className="flex-1">
            Parâmetros
          </TabsTrigger>
          <TabsTrigger value="casos" className="flex-1">
            Testes
          </TabsTrigger>
        </TabsList>
        <TabsContent value="trecho">
          <Trecho r={r} />
        </TabsContent>
        <TabsContent value="param">
          <Parametros r={r} />
        </TabsContent>
        <TabsContent value="casos">
          <Casos r={r} />
        </TabsContent>
      </Tabs>
      <CartaoVidro>
        <h2 className="mb-4 font-semibold">Histórico de versões</h2>
        <LinhaDoTempo
          itens={r.historico.map((h, i) => ({
            id: `${h.versao}-${i}`,
            dataHora: `${h.data}T12:00:00Z`,
            titulo: (
              <>
                <span className="font-medium">v{h.versao}</span> · {h.mudanca}
              </>
            ),
            descricao: h.autor,
          }))}
        />
      </CartaoVidro>
    </div>
  );
}
