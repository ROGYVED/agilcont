import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CabecalhoPagina,
  CampoCNPJ,
  CartaoVidro,
  OrigemBadge,
  estadoCNPJ,
  rotulosRegime,
} from "@/components/agil";
import { criarEmpresa, listarMembros, consultarCNPJ, type NovaEmpresa as Nova } from "@/services";
import type { Regime, SituacaoCadastral } from "@/services";
import { usePapel, useSessao } from "@/contexts/papel";
import { mensagemErro } from "@/lib/acesso";
import { formatarDataHora, apenasDigitos } from "@/lib/formatos";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/_sistema/empresas/nova")({
  head: () => meta("Nova empresa", "Cadastre uma empresa atendida pelo escritório."),
  component: NovaEmpresa,
});

const situacoes: { valor: SituacaoCadastral; rotulo: string }[] = [
  { valor: "ativa", rotulo: "Ativa" },
  { valor: "inapta", rotulo: "Inapta" },
  { valor: "baixada", rotulo: "Baixada" },
  { valor: "suspensa", rotulo: "Suspensa" },
  { valor: "nula", rotulo: "Nula" },
];
const textos = [
  ["razaoSocial", "Razão social *"],
  ["nomeFantasia", "Nome fantasia"],
  ["cnaePrincipal", "CNAE principal"],
  ["naturezaJuridica", "Natureza jurídica"],
  ["municipio", "Município"],
  ["uf", "UF"],
  ["abertura", "Data de abertura"],
] as const;
const vazio: Nova = {
  cnpj: "",
  razaoSocial: "",
  nomeFantasia: "",
  regimeAtual: "nao_sei",
  situacao: "",
  responsavelId: "",
  cnaePrincipal: "",
  cnaesSecundarios: [],
  naturezaJuridica: "",
  municipio: "",
  uf: "",
  abertura: "",
  optanteSimples: false,
  optanteMei: false,
};
const NENHUM = "__nenhum";

function NovaEmpresa() {
  const { permissoes } = usePapel();
  const sessao = useSessao();
  const esc = sessao.atual.escritorioId;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: membros = [] } = useQuery({
    queryKey: ["membros", esc],
    queryFn: () => listarMembros(esc),
  });
  const [v, setV] = useState<Nova>(vazio);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [consultando, setConsultando] = useState(false);
  const [consultaCnpj, setConsultaCnpj] = useState<{
    fonte: string;
    consultadoEm: string;
  } | null>(null);
  const valido = estadoCNPJ(v.cnpj) === "valido";
  const pode = valido && v.razaoSocial.trim().length >= 2 && (!v.uf || /^[A-Za-z]{2}$/.test(v.uf));

  function alterarCnpj(cnpj: string) {
    const mudou = apenasDigitos(cnpj) !== apenasDigitos(v.cnpj);
    setV(mudou ? { ...vazio, cnpj } : { ...v, cnpj });
    setConsultaCnpj(null);
  }

  function editarEmpresa(atualizacao: Partial<Nova>) {
    setV((atual) => ({ ...atual, ...atualizacao }));
    setConsultaCnpj(null);
  }

  if (!permissoes.podeEditar)
    return (
      <CartaoVidro className="mx-auto max-w-xl text-center">
        <p className="text-sm text-muted-foreground">
          O papel Somente leitura não cadastra empresas.
        </p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/empresas">Voltar às empresas</Link>
        </Button>
      </CartaoVidro>
    );

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!pode) return;
    setSalvando(true);
    setErro("");
    try {
      const id = await criarEmpresa(esc, sessao.userId, v);
      await qc.invalidateQueries({ queryKey: ["empresas", esc] });
      toast.success("Empresa cadastrada.");
      navigate({ to: "/empresas/$id", params: { id } });
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setSalvando(false);
    }
  }

  async function consultar() {
    if (!valido) return;
    setConsultando(true);
    setErro("");
    try {
      const r = await consultarCNPJ(v.cnpj);
      if (!r.encontrada) {
        setConsultaCnpj(null);
        setErro(
          "A fonte pública não encontrou este CNPJ. Confira ou preencha os dados manualmente.",
        );
        return;
      }
      const e = r.empresa;
      setV({
        ...v,
        razaoSocial: e.razaoSocial,
        nomeFantasia: e.nomeFantasia,
        cnaePrincipal: e.cnaePrincipal,
        cnaesSecundarios: e.cnaesSecundarios,
        naturezaJuridica: e.naturezaJuridica,
        municipio: e.municipio,
        uf: e.uf,
        situacao: e.situacao,
        abertura: e.abertura,
        regimeAtual: e.optanteMei ? "mei" : e.optanteSimples ? "simples" : "nao_sei",
        optanteSimples: e.optanteSimples,
        optanteMei: e.optanteMei,
      });
      setConsultaCnpj({ fonte: r.fonte, consultadoEm: r.consultadoEm });
      toast.success("Dados públicos encontrados. Revise as informações antes de cadastrar.");
    } catch (x) {
      setErro(mensagemErro(x));
    } finally {
      setConsultando(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <CabecalhoPagina
        titulo="Nova empresa"
        descricao="Informe o CNPJ e preencha os dados da empresa."
      />
      <form onSubmit={salvar} noValidate>
        <CartaoVidro>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <Label htmlFor="cnpj" className="mb-1.5 block">
                CNPJ *
              </Label>
              <CampoCNPJ value={v.cnpj} onChange={alterarCnpj} />
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="sm:mt-6">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!valido || consultando}
                    onClick={consultar}
                  >
                    {consultando ? <Loader2 className="animate-spin" /> : <Search />}
                    Consultar
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>Consultar dados públicos pelo CNPJ</TooltipContent>
            </Tooltip>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Consulta pública pela BrasilAPI. Confira os dados; eles só serão cadastrados quando você
            confirmar o formulário.
          </p>
          {consultaCnpj && (
            <p className="mt-2 text-xs text-muted-foreground">
              Fonte: {consultaCnpj.fonte} · consultado em{" "}
              {formatarDataHora(consultaCnpj.consultadoEm)}.
            </p>
          )}
        </CartaoVidro>

        <CartaoVidro className="mt-4">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">Dados da empresa</h2>
            <OrigemBadge origem={consultaCnpj ? "base_cnpj" : "usuario"} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {textos.map(([k, rotulo]) => (
              <div
                key={k}
                className={k === "razaoSocial" ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}
              >
                <Label htmlFor={k}>{rotulo}</Label>
                <Input
                  id={k}
                  type={k === "abertura" ? "date" : "text"}
                  value={v[k]}
                  maxLength={k === "uf" ? 2 : k === "abertura" ? undefined : 200}
                  onChange={(e) =>
                    editarEmpresa({
                      [k]: k === "uf" ? e.target.value.toUpperCase() : e.target.value,
                    })
                  }
                />
              </div>
            ))}
            <div className="space-y-1.5">
              <Label>Regime atual</Label>
              <Select
                value={v.regimeAtual}
                onValueChange={(r) => editarEmpresa({ regimeAtual: r as Regime })}
              >
                <SelectTrigger aria-label="Regime atual" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(rotulosRegime) as Regime[]).map((r) => (
                    <SelectItem key={r} value={r}>
                      {r === "nao_sei" ? "Não sei" : rotulosRegime[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Situação cadastral</Label>
              <Select
                value={v.situacao || NENHUM}
                onValueChange={(s) =>
                  editarEmpresa({ situacao: s === NENHUM ? "" : (s as SituacaoCadastral) })
                }
              >
                <SelectTrigger aria-label="Situação cadastral" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NENHUM}>Pendente</SelectItem>
                  {situacoes.map((s) => (
                    <SelectItem key={s.valor} value={s.valor}>
                      {s.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {consultaCnpj && v.situacao && v.situacao !== "ativa" && (
              <p
                role="status"
                className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
              >
                A fonte pública retornou a situação cadastral{" "}
                <strong>
                  {situacoes.find((s) => s.valor === v.situacao)?.rotulo ?? v.situacao}
                </strong>
                . Confira a situação antes de cadastrar.
              </p>
            )}
            {consultaCnpj && v.cnaesSecundarios.length > 0 && (
              <div className="space-y-1.5 sm:col-span-2">
                <Label>CNAEs secundários</Label>
                <p className="text-sm text-muted-foreground">{v.cnaesSecundarios.join("; ")}</p>
              </div>
            )}
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Responsável</Label>
              <Select
                value={v.responsavelId || NENHUM}
                onValueChange={(r) => editarEmpresa({ responsavelId: r === NENHUM ? "" : r })}
              >
                <SelectTrigger aria-label="Responsável" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NENHUM}>Sem responsável</SelectItem>
                  {membros
                    .filter((m) => m.ativo)
                    .map((m) => (
                      <SelectItem key={m.userId} value={m.userId}>
                        {m.nome}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="simples"
                checked={v.optanteSimples}
                onCheckedChange={(c) => editarEmpresa({ optanteSimples: c })}
              />
              <Label htmlFor="simples">Optante pelo Simples Nacional</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="mei"
                checked={v.optanteMei}
                onCheckedChange={(c) => editarEmpresa({ optanteMei: c })}
              />
              <Label htmlFor="mei">Optante pelo MEI</Label>
            </div>
          </div>
          {erro && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {erro}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button asChild variant="outline">
              <Link to="/empresas">Cancelar</Link>
            </Button>
            <Button type="submit" variant="assinatura" disabled={!pode || salvando}>
              {salvando && <Loader2 className="animate-spin" />}Cadastrar empresa
            </Button>
          </div>
        </CartaoVidro>
      </form>
    </div>
  );
}
