import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AvisoRevisao,
  CabecalhoPagina,
  EsqueletoLista,
  ErroRota,
  EstadoVazio,
  FiltroSelect,
  PropostaPor,
  StatusRegra,
  TODOS,
  rotuloStatusRegra,
  vigencia,
} from "@/components/agil";
import { listarRegras } from "@/services";
import type { StatusRegra as TStatus } from "@/services";
import { meta } from "@/lib/meta";

const qRegras = queryOptions({ queryKey: ["regras"], queryFn: listarRegras });

export const Route = createFileRoute("/_sistema/regras/")({
  head: () =>
    meta(
      "Base de regras",
      "Regras tributárias versionadas, com status de revisão e origem da proposta.",
    ),
  loader: ({ context }) => context.queryClient.ensureQueryData(qRegras),
  pendingComponent: () => <EsqueletoLista n={8} />,
  errorComponent: ErroRota,
  component: Pagina,
});

const statusTodos: TStatus[] = ["proposta", "em_revisao", "aprovada", "rejeitada", "substituida"];
function Pagina() {
  const { data: regras } = useSuspenseQuery(qRegras);
  const navigate = useNavigate();
  const [tributo, setTributo] = useState(TODOS);
  const [regime, setRegime] = useState(TODOS);
  const [status, setStatus] = useState(TODOS);
  const uniq = (xs: string[]) => [...new Set(xs)].map((v) => ({ valor: v, rotulo: v }));
  const filtradas = useMemo(
    () =>
      regras.filter(
        (r) =>
          (tributo === TODOS || r.tributo === tributo) &&
          (regime === TODOS || r.regime === regime) &&
          (status === TODOS || r.status === status),
      ),
    [regras, tributo, regime, status],
  );
  const abrir = (id: string) => navigate({ to: "/regras/$id", params: { id } });

  return (
    <div>
      <CabecalhoPagina
        titulo="Base de regras"
        descricao="Regras versionadas usadas pelo motor de cálculo. Valores desta demonstração são exemplos."
      />
      <AvisoRevisao className="mb-4">
        Regras propostas pela IA só entram em uso depois de aprovadas pelo contador.
      </AvisoRevisao>
      <div className="mb-4 grid grid-cols-1 gap-2 sm:flex">
        <FiltroSelect
          rotulo="Tributo"
          valor={tributo}
          aoMudar={setTributo}
          opcoes={uniq(regras.map((r) => r.tributo))}
        />
        <FiltroSelect
          rotulo="Regime"
          valor={regime}
          aoMudar={setRegime}
          opcoes={uniq(regras.map((r) => r.regime))}
        />
        <FiltroSelect
          rotulo="Status"
          valor={status}
          aoMudar={setStatus}
          opcoes={statusTodos.map((s) => ({ valor: s, rotulo: rotuloStatusRegra(s) }))}
        />
      </div>
      {filtradas.length === 0 ? (
        <EstadoVazio
          icone="balanca"
          titulo="Nenhuma regra encontrada"
          descricao="Ajuste os filtros para ver outras regras."
          acao={
            <Button
              variant="outline"
              onClick={() => {
                setTributo(TODOS);
                setRegime(TODOS);
                setStatus(TODOS);
              }}
            >
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <>
          <div className="vidro hidden overflow-hidden rounded-2xl md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Regra</TableHead>
                  <TableHead>Tributo</TableHead>
                  <TableHead>Regime</TableHead>
                  <TableHead>Vigência</TableHead>
                  <TableHead>Versão</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Proposta por</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtradas.map((r) => (
                  <TableRow
                    key={r.id}
                    className="cursor-pointer"
                    onClick={() => abrir(r.id)}
                    tabIndex={0}
                    onKeyDown={(e) => e.key === "Enter" && abrir(r.id)}
                  >
                    <TableCell className="font-medium">{r.nome}</TableCell>
                    <TableCell>{r.tributo}</TableCell>
                    <TableCell>{r.regime}</TableCell>
                    <TableCell className="tabular whitespace-nowrap">{vigencia(r)}</TableCell>
                    <TableCell className="tabular">v{r.versao}</TableCell>
                    <TableCell>
                      <StatusRegra status={r.status} />
                    </TableCell>
                    <TableCell>
                      <PropostaPor r={r} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-2 md:hidden">
            {filtradas.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => abrir(r.id)}
                  className="vidro w-full space-y-2 rounded-2xl p-4 text-left"
                >
                  <p className="font-medium">{r.nome}</p>
                  <p className="text-sm text-muted-foreground">
                    {r.tributo} · {r.regime} · v{r.versao}
                  </p>
                  <p className="tabular text-xs text-muted-foreground">Vigência {vigencia(r)}</p>
                  <div className="flex flex-wrap gap-2">
                    <StatusRegra status={r.status} />
                    <PropostaPor r={r} />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
