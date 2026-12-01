import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Copy, KeyRound, Loader2, MailPlus, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CabecalhoPagina, CartaoVidro, CNPJ, ErroRota, Selo } from "@/components/agil";
import { CadastroFator } from "@/components/layout/CadastroFator";
import {
  alterarMembro,
  cancelarConvite,
  criarConvite,
  listarConvitesPendentes,
  listarFatores,
  listarMembros,
  obterEscritorioBanco,
  removerFator,
  salvarEscritorio,
  salvarPerfil,
} from "@/services";
import type { Membro, Papel } from "@/services";
import { rotulosPapel, usePapel, useSessao } from "@/contexts/papel";
import { mensagemErro } from "@/lib/acesso";
import { apenasDigitos, formatarDataHora, mascararTelefone } from "@/lib/formatos";
import { meta } from "@/lib/meta";

const qEsc = (id: string) =>
  queryOptions({ queryKey: ["escritorio", id], queryFn: () => obterEscritorioBanco(id) });
const qMembros = (id: string) =>
  queryOptions({ queryKey: ["membros", id], queryFn: () => listarMembros(id) });
const qConvites = (id: string) =>
  queryOptions({ queryKey: ["convites", id], queryFn: () => listarConvitesPendentes(id) });
const qFatores = queryOptions({ queryKey: ["fatores"], queryFn: listarFatores });

export const Route = createFileRoute("/_sistema/configuracoes")({
  head: () => meta("Configurações", "Escritório, usuários e papéis, perfil e segurança."),
  pendingComponent: Carregando,
  errorComponent: ErroRota,
  component: Pagina,
});

function Carregando() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-80 rounded-xl" />
      <Skeleton className="h-80 rounded-2xl" />
    </div>
  );
}
function Campo({ id, rotulo, children }: { id: string; rotulo: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
    </div>
  );
}

function Pagina() {
  return (
    <div>
      <CabecalhoPagina titulo="Configurações" />
      <Tabs defaultValue="escritorio">
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList>
            <TabsTrigger value="escritorio">Escritório</TabsTrigger>
            <TabsTrigger value="usuarios">Usuários e papéis</TabsTrigger>
            <TabsTrigger value="perfil">Perfil</TabsTrigger>
            <TabsTrigger value="seguranca">Segurança</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="escritorio" className="mt-4">
          <AbaEscritorio />
        </TabsContent>
        <TabsContent value="usuarios" className="mt-4">
          <AbaUsuarios />
        </TabsContent>
        <TabsContent value="perfil" className="mt-4">
          <AbaPerfil />
        </TabsContent>
        <TabsContent value="seguranca" className="mt-4">
          <AbaSeguranca />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AbaEscritorio() {
  const { atual } = useSessao();
  const { permissoes } = usePapel();
  const qc = useQueryClient();
  const { data: esc } = useSuspenseQuery(qEsc(atual.escritorioId));
  const [v, setV] = useState({
    nome: esc.nome,
    cidade: esc.cidade ?? "",
    uf: esc.uf ?? "",
    email: esc.email ?? "",
    telefone: mascararTelefone(esc.telefone ?? ""),
    cor_relatorio: esc.cor_relatorio,
  });
  const [salvando, setSalvando] = useState(false);
  const ro = !permissoes.gerenciarMembros;
  const campo = (k: keyof typeof v) => ({
    value: v[k],
    disabled: ro,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setV({ ...v, [k]: k === "uf" ? e.target.value.toUpperCase() : e.target.value }),
  });
  async function salvar() {
    if (v.nome.trim().length < 2) {
      toast.error("Informe o nome do escritório.");
      return;
    }
    setSalvando(true);
    try {
      await salvarEscritorio(esc.id, {
        nome: v.nome.trim(),
        cidade: v.cidade.trim() || null,
        uf: v.uf.trim() || null,
        email: v.email.trim().toLowerCase() || null,
        telefone: apenasDigitos(v.telefone) || null,
        cor_relatorio: v.cor_relatorio,
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["escritorio"] }),
        qc.invalidateQueries({ queryKey: ["sessao"] }),
      ]);
      toast.success("Dados do escritório salvos.");
    } catch (e) {
      toast.error(mensagemErro(e));
    } finally {
      setSalvando(false);
    }
  }
  return (
    <CartaoVidro className="max-w-3xl space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="esc-nome" rotulo="Nome do escritório">
          <Input id="esc-nome" {...campo("nome")} />
        </Campo>
        <Campo id="esc-cnpj" rotulo="CNPJ">
          <div
            id="esc-cnpj"
            className="flex h-10 items-center rounded-md border bg-muted/40 px-3 text-sm"
          >
            <CNPJ valor={esc.cnpj} />
          </div>
        </Campo>
        <Campo id="esc-cidade" rotulo="Cidade">
          <Input id="esc-cidade" {...campo("cidade")} />
        </Campo>
        <Campo id="esc-uf" rotulo="UF">
          <Input id="esc-uf" maxLength={2} {...campo("uf")} />
        </Campo>
        <Campo id="esc-email" rotulo="E-mail">
          <Input id="esc-email" type="email" {...campo("email")} />
        </Campo>
        <Campo id="esc-tel" rotulo="Telefone">
          <Input id="esc-tel" type="tel" {...campo("telefone")} />
        </Campo>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="esc-cor">Cor principal do relatório</Label>
        <div className="flex items-center gap-3">
          <input
            id="esc-cor"
            type="color"
            value={v.cor_relatorio}
            disabled={ro}
            onChange={(e) => setV({ ...v, cor_relatorio: e.target.value })}
            className="h-10 w-14 cursor-pointer rounded-lg border bg-background"
          />
          <span className="tabular text-sm uppercase">{v.cor_relatorio}</span>
          <span
            className="h-2 flex-1 rounded-full"
            style={{ background: v.cor_relatorio }}
            aria-hidden
          />
        </div>
      </div>
      {ro ? (
        <p className="text-xs text-muted-foreground">
          Somente o administrador edita os dados do escritório.
        </p>
      ) : (
        <Button variant="assinatura" onClick={salvar} disabled={salvando}>
          {salvando && <Loader2 className="animate-spin" />}Salvar
        </Button>
      )}
    </CartaoVidro>
  );
}

function AbaUsuarios() {
  const sessao = useSessao();
  const id = sessao.atual.escritorioId;
  const { permissoes } = usePapel();
  const qc = useQueryClient();
  const { data: membros } = useSuspenseQuery(qMembros(id));
  const admin = permissoes.gerenciarMembros;
  const [convidar, setConvidar] = useState(false);
  const [email, setEmail] = useState("");
  const [papelConvite, setPapelConvite] = useState<Papel>("analista");
  const [erro, setErro] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [desativar, setDesativar] = useState<Membro | null>(null);

  const recarregar = () => qc.invalidateQueries({ queryKey: ["membros", id] });
  async function mudar(m: Membro, v: { papel?: Papel; ativo?: boolean }) {
    try {
      await alterarMembro(id, m.userId, v);
      toast.success(
        v.papel
          ? `Papel de ${m.nome} alterado para ${rotulosPapel[v.papel]}.`
          : v.ativo
            ? `${m.nome} foi reativado.`
            : `${m.nome} foi desativado.`,
      );
    } catch (e) {
      toast.error(mensagemErro(e));
    }
    await recarregar();
  }
  async function enviarConvite() {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setErro("Informe um e-mail válido.");
      return;
    }
    setEnviando(true);
    try {
      const token = await criarConvite(id, email.trim(), papelConvite);
      setLink(`${window.location.origin}/convite/${token}`);
      await qc.invalidateQueries({ queryKey: ["convites", id] });
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  }
  const fecharConvite = (o: boolean) => {
    setConvidar(o);
    if (!o) {
      setLink(null);
      setEmail("");
      setErro("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {membros.filter((m) => m.ativo).length} membros ativos
          </p>
          {admin && (
            <Button variant="assinatura" onClick={() => setConvidar(true)}>
              <MailPlus />
              Convidar
            </Button>
          )}
        </div>
        <ul className="space-y-2">
          {membros.map((u) => {
            const eu = u.userId === sessao.userId;
            return (
              <li
                key={u.userId}
                className="vidro flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary-soft text-sm font-semibold text-secondary">
                    {u.iniciais}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {u.nome}{" "}
                      {eu && (
                        <Selo tom="azul" className="ml-1">
                          Você
                        </Selo>
                      )}{" "}
                      {!u.ativo && (
                        <Selo tom="neutro" className="ml-1">
                          Desativado
                        </Selo>
                      )}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">{u.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={u.papel}
                    disabled={!admin || !u.ativo || eu}
                    onValueChange={(v) => void mudar(u, { papel: v as Papel })}
                  >
                    <SelectTrigger
                      aria-label={`Papel de ${u.nome}`}
                      className="h-9 w-full rounded-xl bg-background sm:w-52"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(rotulosPapel) as Papel[]).map((p) => (
                        <SelectItem key={p} value={p}>
                          {rotulosPapel[p]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {admin &&
                    !eu &&
                    (u.ativo ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={() => setDesativar(u)}
                      >
                        Desativar
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void mudar(u, { ativo: true })}
                      >
                        Reativar
                      </Button>
                    ))}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {admin && <ConvitesPendentes escritorioId={id} />}

      <Dialog open={convidar} onOpenChange={fecharConvite}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convidar membro</DialogTitle>
            <DialogDescription>
              O convite vale por 7 dias e só pode ser aceito pelo dono do e-mail informado.
            </DialogDescription>
          </DialogHeader>
          {link ? (
            <div className="space-y-3">
              <p
                role="alert"
                className="rounded-xl border border-warning/50 bg-warning-soft p-3 text-sm text-warning-strong"
              >
                Copie agora; ele não será mostrado de novo.
              </p>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={link}
                  aria-label="Link do convite"
                  className="font-mono text-xs"
                  onFocus={(e) => e.target.select()}
                />
                <Button
                  variant="outline"
                  onClick={async () => {
                    await navigator.clipboard.writeText(link);
                    toast.success("Link copiado.");
                  }}
                >
                  <Copy />
                  Copiar
                </Button>
              </div>
              <DialogFooter>
                <Button variant="assinatura" onClick={() => fecharConvite(false)}>
                  Concluir
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <Campo id="conv-email" rotulo="E-mail">
                  <Input
                    id="conv-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setErro("");
                    }}
                    aria-invalid={!!erro}
                  />
                </Campo>
                <div className="space-y-1.5">
                  <Label>Papel</Label>
                  <Select value={papelConvite} onValueChange={(v) => setPapelConvite(v as Papel)}>
                    <SelectTrigger aria-label="Papel do convite" className="rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(rotulosPapel) as Papel[]).map((p) => (
                        <SelectItem key={p} value={p}>
                          {rotulosPapel[p]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {erro && (
                  <p role="alert" className="text-sm text-destructive">
                    {erro}
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => fecharConvite(false)}>
                  Cancelar
                </Button>
                <Button variant="assinatura" onClick={enviarConvite} disabled={enviando}>
                  {enviando && <Loader2 className="animate-spin" />}Gerar convite
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!desativar} onOpenChange={(o) => !o && setDesativar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar {desativar?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              A pessoa perde o acesso imediatamente. O histórico e a auditoria são mantidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (desativar) void mudar(desativar, { ativo: false });
              }}
            >
              Desativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ConvitesPendentes({ escritorioId }: { escritorioId: string }) {
  const qc = useQueryClient();
  const { data: convites } = useSuspenseQuery(qConvites(escritorioId));
  return (
    <CartaoVidro className="space-y-3">
      <h2 className="font-semibold">Convites pendentes</h2>
      {convites.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum convite pendente.</p>
      ) : (
        <ul className="space-y-2">
          {convites.map((c) => {
            const expirado = new Date(c.expira_em) < new Date();
            return (
              <li
                key={c.id}
                className="flex flex-col gap-2 rounded-xl border bg-background p-3 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {c.email}{" "}
                    <Selo tom="azul" className="ml-1">
                      {rotulosPapel[c.papel]}
                    </Selo>{" "}
                    {expirado && (
                      <Selo tom="neutro" className="ml-1">
                        Expirado
                      </Selo>
                    )}
                  </p>
                  <p className="tabular text-xs text-muted-foreground">
                    Válido até {formatarDataHora(c.expira_em)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      await cancelarConvite(c.id);
                      toast.success("Convite cancelado.");
                    } catch (e) {
                      toast.error(mensagemErro(e));
                    }
                    await qc.invalidateQueries({ queryKey: ["convites", escritorioId] });
                  }}
                >
                  Cancelar
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </CartaoVidro>
  );
}

function AbaPerfil() {
  const sessao = useSessao();
  const qc = useQueryClient();
  const [nome, setNome] = useState(sessao.nome);
  const [crc, setCrc] = useState(sessao.crc ?? "");
  const [salvando, setSalvando] = useState(false);
  return (
    <CartaoVidro className="max-w-xl space-y-4">
      <Campo id="pf-nome" rotulo="Nome">
        <Input
          id="pf-nome"
          value={nome}
          maxLength={200}
          onChange={(e) => setNome(e.target.value)}
        />
      </Campo>
      <Campo id="pf-email" rotulo="E-mail">
        <Input id="pf-email" type="email" value={sessao.email} disabled />
      </Campo>
      <Campo id="pf-crc" rotulo="CRC">
        <Input
          id="pf-crc"
          value={crc}
          maxLength={40}
          onChange={(e) => setCrc(e.target.value)}
          placeholder="Pendente"
        />
      </Campo>
      <Button
        variant="assinatura"
        disabled={salvando}
        onClick={async () => {
          setSalvando(true);
          try {
            await salvarPerfil(sessao.userId, nome.trim(), crc.trim() || null);
            await qc.invalidateQueries({ queryKey: ["sessao"] });
            toast.success("Perfil salvo.");
          } catch (e) {
            toast.error(mensagemErro(e));
          } finally {
            setSalvando(false);
          }
        }}
      >
        {salvando && <Loader2 className="animate-spin" />}Salvar
      </Button>
    </CartaoVidro>
  );
}

function AbaSeguranca() {
  const sessao = useSessao();
  const qc = useQueryClient();
  const { data: fatores } = useSuspenseQuery(qFatores);
  const verificados = fatores.filter((f) => f.status === "verified");
  const [novo, setNovo] = useState(false);
  const [remover, setRemover] = useState<string | null>(null);
  const recarregar = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["fatores"] }),
      qc.invalidateQueries({ queryKey: ["sessao"] }),
    ]);
  const obrigatorio = sessao.atual.papel === "administrador" || sessao.atual.papel === "contador";
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <CartaoVidro className="space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-5 text-primary-strong" />
            Verificação em duas etapas
          </h2>
          <p className="text-sm text-muted-foreground">
            {verificados.length ? "Ativa." : "Inativa."} Cadastre um segundo autenticador como
            reserva, caso perca o primeiro aparelho.
          </p>
        </div>
        {verificados.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum autenticador cadastrado.</p>
        ) : (
          <ul className="space-y-2">
            {verificados.map((f, i) => (
              <li
                key={f.id}
                className="flex items-center gap-3 rounded-xl border bg-background p-3"
              >
                <KeyRound className="size-5 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">
                    {i === 0 ? "Autenticador principal" : "Autenticador reserva"}
                  </p>
                  <p className="tabular text-xs text-muted-foreground">
                    Cadastrado em {formatarDataHora(f.created_at)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  aria-label="Remover autenticador"
                  onClick={() => setRemover(f.id)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {novo ? (
          <div className="rounded-xl border p-4">
            <CadastroFator
              nome={verificados.length ? "Reserva" : "Autenticador"}
              aoConcluir={async () => {
                setNovo(false);
                await recarregar();
                toast.success("Autenticador cadastrado.");
              }}
            />
            <Button variant="ghost" className="mt-2 w-full" onClick={() => setNovo(false)}>
              Cancelar
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            onClick={() => setNovo(true)}
            disabled={verificados.length > 0 && sessao.aal !== "aal2"}
          >
            <Plus />
            {verificados.length ? "Cadastrar autenticador reserva" : "Cadastrar autenticador"}
          </Button>
        )}
      </CartaoVidro>
      <AlertDialog open={!!remover} onOpenChange={(o) => !o && setRemover(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover este autenticador?</AlertDialogTitle>
            <AlertDialogDescription>
              {sessao.aal !== "aal2"
                ? "Para remover, entre novamente confirmando o código de 2FA."
                : obrigatorio && verificados.length <= 1
                  ? "Este é o seu único autenticador. Sem ele, você não acessa os dados do escritório até cadastrar outro."
                  : "Os códigos deste aplicativo deixam de valer."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={sessao.aal !== "aal2"}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                const id = remover;
                if (!id) return;
                try {
                  await removerFator(id);
                  toast.success("Autenticador removido.");
                } catch (e) {
                  toast.error(mensagemErro(e));
                }
                await recarregar();
              }}
            >
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
