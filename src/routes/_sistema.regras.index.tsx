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
  CabecalhoPagina,
  CartaoVidro,
  ErroRota,
  EstadoVazio,
  FiltroSelect,
  EsqueletoLista,
  StatusRegra,
  TODOS,
  rotuloStatusRegra,
} from "@/components/agil";
import { listarRegrasBanco } from "@/services";
import type { StatusRegra as TStatus } from "@/services";
import { meta } from "@/lib/meta";

const qRegras = queryOptions({ queryKey: ["regras"], queryFn: listarRegrasBanco });

export const Route = createFileRoute("/_sistema/regras/")({
  head: () => meta("Base de regras", "Regras tributárias reais, com fonte e status de validação."),
  loader: ({ context }) => context.queryClient.ensureQueryData(qRegras),
  pendingComponent: () => <EsqueletoLista n={6} />,
  errorComponent: ErroRota,
  component: Pagina,
});

const statusTodos: TStatus[] = ["proposta", "em_revisao", "aprovada", "rejeitada", "substituida"];
const opcoesUnicas = (valores: string[]) =>
  [...new Set(valores)].map((valor) => ({ valor, rotulo: valor }));

function Pagina() {
  const { data: regras } = useSuspenseQuery(qRegras);
  const navigate = useNavigate();
  const [tributo, setTributo] = useState(TODOS);
  const [regime, setRegime] = useState(TODOS);
  const [status, setStatus] = useState(TODOS);
  const filtradas = useMemo(
    () =>
      regras.filter(
        (regra) =>
          (tributo === TODOS || regra.tributo === tributo) &&
          (regime === TODOS || regra.regime === regime) &&
          (status === TODOS || regra.status === status),
      ),
    [regras, tributo, regime, status],
  );
  const abrir = (id: string) => navigate({ to: "/regras/$id", params: { id } });

  return (
    <div className="space-y-4">
      <CabecalhoPagina
        titulo="Base de regras"
        descricao="Apenas regras registradas no banco são exibidas. Uma regra só pode ser aprovada após validação da fonte legal e dos casos de teste."
      />
      <CartaoVidro className="border-warning/40">
        <p className="text-sm text-muted-foreground">
          Regras aprovadas disponíveis:{" "}
          {regras.filter((regra) => regra.status === "aprovada").length}. O motor fiscal permanece
          inconclusivo enquanto os modelos tributários completos não forem validados.
        </p>
      </CartaoVidro>
      <div className="grid gap-2 sm:flex">
        <FiltroSelect
          rotulo="Tributo"
          valor={tributo}
          aoMudar={setTributo}
          opcoes={opcoesUnicas(regras.map((regra) => regra.tributo))}
        />
        <FiltroSelect
          rotulo="Regime"
          valor={regime}
          aoMudar={setRegime}
          opcoes={opcoesUnicas(regras.map((regra) => regra.regime))}
        />
        <FiltroSelect
          rotulo="Status"
          valor={status}
          aoMudar={setStatus}
          opcoes={statusTodos.map((valor) => ({ valor, rotulo: rotuloStatusRegra(valor) }))}
        />
      </div>
      {filtradas.length === 0 ? (
        <EstadoVazio
          icone="balanca"
          titulo={regras.length ? "Nenhuma regra encontrada" : "Nenhuma regra cadastrada"}
          descricao={
            regras.length
              ? "Ajuste os filtros para ver outras regras."
              : "Não há regras fiscais validadas no banco. Nenhum cálculo tributário numérico será apresentado."
          }
          acao={
            regras.length > 0 && (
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
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-background-soft">
                <TableHead>Regra</TableHead>
                <TableHead>Tributo</TableHead>
                <TableHead>Regime</TableHead>
                <TableHead>Vigência</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtradas.map((regra) => (
                <TableRow
                  key={regra.id}
                  className="cursor-pointer"
                  onClick={() => abrir(regra.id)}
                  tabIndex={0}
                  onKeyDown={(event) => event.key === "Enter" && abrir(regra.id)}
                >
                  <TableCell className="font-medium">{regra.nome}</TableCell>
                  <TableCell>{regra.tributo}</TableCell>
                  <TableCell>{regra.regime}</TableCell>
                  <TableCell className="tabular whitespace-nowrap">
                    {regra.vigente_de}
                    {regra.vigente_ate ? ` – ${regra.vigente_ate}` : " – vigente"}
                  </TableCell>
                  <TableCell>
                    <StatusRegra status={regra.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
