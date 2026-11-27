import { createFileRoute } from "@tanstack/react-router";
import { keepPreviousData, queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import { ChevronDown, ShieldCheck, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  EsqueletoLista,
  ErroRota,
  EstadoVazio,
  FiltroSelect,
  Selo,
  TODOS,
} from "@/components/agil";
import {
  listarAuditoria,
  listarEmpresasBanco,
  listarMembros,
  verificarCadeia,
  TAMANHO_PAGINA,
} from "@/services";
import { useSessao, usePapel } from "@/contexts/papel";
import { descreverEvento, rotulosTipoAuditoria } from "@/lib/auditoria";
import { formatarDataHora } from "@/lib/formatos";
import { meta } from "@/lib/meta";
import { cn } from "@/lib/utils";

const qMembros = (esc: string) =>
  queryOptions({ queryKey: ["membros", esc], queryFn: () => listarMembros(esc) });
const qEmpresas = (esc: string) =>
  queryOptions({ queryKey: ["empresas", esc], queryFn: () => listarEmpresasBanco(esc) });

export const Route = createFileRoute("/_sistema/auditoria")({
  head: () =>
    meta("Auditoria", "Registro de eventos do escritório com cadeia de registros verificável."),
  pendingComponent: () => <EsqueletoLista n={8} />,
  errorComponent: ErroRota,
  component: Pagina,
});

type Linha = Awaited<ReturnType<typeof listarAuditoria>>["linhas"][number];

function Detalhes({ e }: { e: Linha }) {
  const det = (e.detalhes ?? {}) as Record<string, unknown>;
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      <dt className="text-muted-foreground">Registro</dt>
      <dd className="tabular">nº {e.seq}</dd>
      <dt className="text-muted-foreground">Evento técnico</dt>
      <dd className="font-mono text-xs">{e.evento}</dd>
      {Object.entries(det).map(([k, v]) => (
        <Fragment key={k}>
          <dt className="capitalize text-muted-foreground">{k.replace(/_/g, " ")}</dt>
          <dd className="break-all">{Array.isArray(v) ? v.join(", ") : String(v)}</dd>
        </Fragment>
      ))}
      <dt className="text-muted-foreground">Hash</dt>
      <dd className="tabular break-all font-mono text-xs">{e.hash}</dd>
    </dl>
  );
}

function SeloCadeia({ escritorioId }: { escritorioId: string }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["auditoria", escritorioId, "cadeia"],
    queryFn: () => verificarCadeia(escritorioId),
  });
  if (isLoading)
    return (
      <Selo tom="neutro" className="px-3 py-1 text-sm">
        Verificando a cadeia…
      </Selo>
    );
  if (isError || !data)
    return (
      <Selo tom="vermelho" icone={<ShieldAlert className="size-4" />} className="px-3 py-1 text-sm">
        Não foi possível verificar a cadeia
      </Selo>
    );
  return data.integra ? (
    <Selo tom="verde" icone={<ShieldCheck className="size-4" />} className="px-3 py-1 text-sm">
      Cadeia de registros íntegra ✓ ({data.total} registros)
    </Selo>
  ) : (
    <Selo tom="vermelho" icone={<ShieldAlert className="size-4" />} className="px-3 py-1 text-sm">
      Falha na cadeia no registro nº {data.primeira_falha}
    </Selo>
  );
}

function Pagina() {
  const { atual } = useSessao();
  const { permissoes } = usePapel();
  if (!permissoes.verAuditoria) {
    return (
      <div>
        <CabecalhoPagina titulo="Auditoria" />
        <EstadoVazio
          icone="cofre"
          titulo="Acesso restrito"
          descricao="A auditoria está disponível para administrador e contador."
        />
      </div>
    );
  }
  return <Auditoria escritorioId={atual.escritorioId} />;
}

function Auditoria({ escritorioId }: { escritorioId: string }) {
  const { data: membros } = useSuspenseQuery(qMembros(escritorioId));
  const { data: empresas } = useSuspenseQuery(qEmpresas(escritorioId));
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [usuario, setUsuario] = useState(TODOS);
  const [tipo, setTipo] = useState(TODOS);
  const [empresa, setEmpresa] = useState(TODOS);
  const [pagina, setPagina] = useState(0);
  const [aberto, setAberto] = useState<number | null>(null);

  const filtro = {
    de: de || undefined,
    ate: ate || undefined,
    usuario: usuario === TODOS ? undefined : usuario,
    tipo: tipo === TODOS ? undefined : tipo,
    empresa: empresa === TODOS ? undefined : empresa,
    pagina,
  };
  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["auditoria", escritorioId, filtro],
    queryFn: () => listarAuditoria(escritorioId, filtro),
    placeholderData: keepPreviousData,
  });

  const mudar =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPagina(0);
    };
  const limpar = () => {
    setDe("");
    setAte("");
    setUsuario(TODOS);
    setTipo(TODOS);
    setEmpresa(TODOS);
    setPagina(0);
  };
  const alternar = (id: number) => setAberto((a) => (a === id ? null : id));
  const nomeU = (id: string | null) =>
    id ? (membros.find((m) => m.userId === id)?.nome ?? "Usuário removido") : "Sistema";
  const nomeE = (id: string | null) =>
    id ? (empresas.find((e) => e.id === id)?.razaoSocial ?? "") : "";
  const linhas = data?.linhas ?? [];
  const total = data?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / TAMANHO_PAGINA));

  return (
    <div>
      <CabecalhoPagina
        titulo="Auditoria"
        descricao="Eventos do escritório, do mais recente para o mais antigo. Os registros não podem ser alterados nem apagados."
        acoes={<SeloCadeia escritorioId={escritorioId} />}
      />
      <div className="mb-4 grid grid-cols-2 gap-2 lg:flex lg:flex-wrap lg:items-end">
        <div className="space-y-1">
          <Label htmlFor="de" className="text-xs">
            De
          </Label>
          <Input
            id="de"
            type="date"
            value={de}
            onChange={(e) => mudar(setDe)(e.target.value)}
            className="h-10 rounded-xl bg-background"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ate" className="text-xs">
            Até
          </Label>
          <Input
            id="ate"
            type="date"
            value={ate}
            onChange={(e) => mudar(setAte)(e.target.value)}
            className="h-10 rounded-xl bg-background"
          />
        </div>
        <div className="col-span-2 grid grid-cols-1 gap-2 sm:flex">
          <FiltroSelect
            rotulo="Usuário"
            valor={usuario}
            aoMudar={mudar(setUsuario)}
            opcoes={membros.map((u) => ({ valor: u.userId, rotulo: u.nome }))}
          />
          <FiltroSelect
            rotulo="Evento"
            valor={tipo}
            aoMudar={mudar(setTipo)}
            opcoes={Object.entries(rotulosTipoAuditoria).map(([valor, rotulo]) => ({
              valor,
              rotulo,
            }))}
          />
          <FiltroSelect
            rotulo="Empresa"
            valor={empresa}
            aoMudar={mudar(setEmpresa)}
            opcoes={empresas.map((e) => ({ valor: e.id, rotulo: e.nomeFantasia || e.razaoSocial }))}
          />
        </div>
      </div>

      {isLoading ? (
        <EsqueletoLista n={8} />
      ) : isError ? (
        <EstadoVazio
          icone="lupa"
          titulo="Não foi possível carregar a auditoria"
          acao={
            <Button variant="outline" onClick={() => refetch()}>
              Tentar de novo
            </Button>
          }
        />
      ) : linhas.length === 0 ? (
        <EstadoVazio
          icone="lupa"
          titulo="Nenhum evento encontrado"
          descricao="Não há eventos para os filtros escolhidos."
          acao={
            <Button variant="outline" onClick={limpar}>
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <div className={cn(isFetching && "opacity-70 transition-opacity")}>
          <div className="vidro hidden overflow-hidden rounded-2xl md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data e hora</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Evento</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead className="w-24 text-right">Detalhes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {linhas.map((e) => (
                  <Fragment key={e.id}>
                    <TableRow>
                      <TableCell className="tabular whitespace-nowrap">
                        {formatarDataHora(e.ocorrido_em)}
                      </TableCell>
                      <TableCell>{nomeU(e.usuario_id)}</TableCell>
                      <TableCell>
                        <p className="font-medium">{descreverEvento(e.evento)}</p>
                        <p className="text-xs text-muted-foreground">
                          {rotulosTipoAuditoria[e.tipo] ?? e.tipo}
                        </p>
                      </TableCell>
                      <TableCell>{nomeE(e.empresa_id)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-expanded={aberto === e.id}
                          onClick={() => alternar(e.id)}
                        >
                          Ver
                          <ChevronDown
                            className={cn("transition-transform", aberto === e.id && "rotate-180")}
                          />
                        </Button>
                      </TableCell>
                    </TableRow>
                    {aberto === e.id && (
                      <TableRow className="bg-background-soft hover:bg-background-soft">
                        <TableCell colSpan={5}>
                          <Detalhes e={e} />
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="space-y-2 md:hidden">
            {linhas.map((e) => (
              <li key={e.id} className="vidro rounded-2xl p-4">
                <p className="tabular text-xs text-muted-foreground">
                  {formatarDataHora(e.ocorrido_em)} · {nomeU(e.usuario_id)}
                </p>
                <p className="mt-1 font-medium">{descreverEvento(e.evento)}</p>
                <p className="text-sm text-muted-foreground">
                  {rotulosTipoAuditoria[e.tipo] ?? e.tipo}
                  {nomeE(e.empresa_id) && ` · ${nomeE(e.empresa_id)}`}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2 mt-1"
                  aria-expanded={aberto === e.id}
                  onClick={() => alternar(e.id)}
                >
                  Detalhes
                  <ChevronDown
                    className={cn("transition-transform", aberto === e.id && "rotate-180")}
                  />
                </Button>
                {aberto === e.id && (
                  <div className="mt-2 rounded-xl bg-background-soft p-3">
                    <Detalhes e={e} />
                  </div>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span className="tabular">
              {total} evento(s) · página {pagina + 1} de {paginas}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagina === 0}
                onClick={() => setPagina((p) => p - 1)}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagina + 1 >= paginas}
                onClick={() => setPagina((p) => p + 1)}
              >
                Próxima
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
