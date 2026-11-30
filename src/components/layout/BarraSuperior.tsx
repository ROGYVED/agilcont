import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, LogOut, Search, UserRound, Building2, LayoutDashboard } from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverAnchor } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Logo, CNPJ } from "@/components/agil";
import {
  listarEmpresasBanco,
  listarNotificacoesSync,
  sair,
  limparEscritorioSessao,
  selecionarEscritorioSessao,
} from "@/services";
import { rotulosPapel, useSessao } from "@/contexts/papel";
import { apenasDigitos, formatarDataHora } from "@/lib/formatos";

function BuscaGlobal() {
  const [termo, setTermo] = useState("");
  const [aberto, setAberto] = useState(false);
  const navigate = useNavigate();
  const { atual } = useSessao();
  const { data: empresas = [] } = useQuery({
    queryKey: ["empresas", atual.escritorioId],
    queryFn: () => listarEmpresasBanco(atual.escritorioId),
    enabled: termo.length > 0,
  });
  const t = termo.trim().toLowerCase(),
    d = apenasDigitos(t);
  const resultados = !t
    ? []
    : empresas
        .filter(
          (e) =>
            e.razaoSocial.toLowerCase().includes(t) ||
            e.nomeFantasia.toLowerCase().includes(t) ||
            (d.length >= 3 && apenasDigitos(e.cnpj).includes(d)),
        )
        .slice(0, 6);
  return (
    <Popover open={aberto && termo.length > 0} onOpenChange={setAberto}>
      <PopoverAnchor asChild>
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={termo}
            onChange={(e) => {
              setTermo(e.target.value);
              setAberto(true);
            }}
            onFocus={() => setAberto(true)}
            placeholder="Buscar empresa ou CNPJ"
            aria-label="Buscar empresa ou CNPJ"
            className="h-10 rounded-xl bg-background-soft pl-9"
          />
        </div>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-72 p-1"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {resultados.length === 0 ? (
          <p className="p-3 text-sm text-muted-foreground">Nenhuma empresa encontrada.</p>
        ) : (
          resultados.map((e) => (
            <button
              key={e.id}
              className="flex w-full items-start gap-2 rounded-lg p-2 text-left hover:bg-accent"
              onClick={() => {
                setAberto(false);
                setTermo("");
                navigate({ to: "/empresas/$id", params: { id: e.id } });
              }}
            >
              <Building2 className="mt-0.5 size-4 text-secondary" strokeWidth={1.75} />
              <span>
                <span className="block text-sm font-medium">{e.razaoSocial}</span>
                <CNPJ valor={e.cnpj} className="text-xs text-muted-foreground" />
              </span>
            </button>
          ))
        )}
      </PopoverContent>
    </Popover>
  );
}

export function BarraSuperior() {
  const sessao = useSessao();
  const { atual } = sessao;
  const escritorio = atual.escritorio;
  const nome = sessao.nome || sessao.email;
  const iniciais = nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const notificacoes = listarNotificacoesSync();
  async function aoSair() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await sair();
    navigate({ to: "/login", replace: true });
  }
  const naoLidas = notificacoes.filter((n) => !n.lida).length;
  return (
    <header className="vidro sticky top-0 z-30 flex h-16 items-center gap-3 rounded-none border-x-0 border-t-0 px-3 sm:px-5">
      <SidebarTrigger className="hidden md:inline-flex" />
      <Link to="/painel" className="md:hidden" aria-label="Painel">
        <Logo compacto />
      </Link>
      <div className="hidden min-w-0 lg:block">
        <p className="truncate font-display text-sm font-semibold">{escritorio.nome}</p>
        <p className="text-xs text-muted-foreground">
          {[escritorio.cidade, escritorio.uf].filter(Boolean).join("/")}
        </p>
      </div>
      <div className="flex flex-1 justify-center">
        <BuscaGlobal />
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Notificações, ${naoLidas} não lidas`}
            className="relative"
          >
            <Bell strokeWidth={1.75} />
            {naoLidas > 0 && (
              <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel>Notificações</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {notificacoes.map((n) => (
            <DropdownMenuItem key={n.id} className="flex-col items-start gap-0.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                {!n.lida && <span className="size-1.5 rounded-full bg-secondary" />}
                {n.titulo}
              </span>
              <span className="text-xs text-muted-foreground">
                {n.descricao} · {formatarDataHora(n.dataHora)}
              </span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="flex items-center gap-2 rounded-xl p-1 pr-2 hover:bg-accent"
            aria-label="Menu do usuário"
          >
            <span className="grid size-9 place-items-center rounded-full bg-assinatura-botao text-sm font-semibold text-primary-foreground">
              {iniciais}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium leading-tight">{nome}</span>
              <span className="block text-xs text-muted-foreground">
                {sessao.administradorSistema ? "Administrador global" : rotulosPapel[atual.papel]}
              </span>
            </span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel className="font-normal">
            <p className="font-medium">{nome}</p>
            <p className="text-xs text-muted-foreground">{sessao.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {sessao.administradorSistema && (
            <DropdownMenuItem
              onSelect={() => {
                limparEscritorioSessao();
                void queryClient.invalidateQueries({ queryKey: ["sessao"] });
                navigate({ to: "/master" });
              }}
            >
              <LayoutDashboard />
              Painel global
            </DropdownMenuItem>
          )}
          {sessao.administradorSistema && sessao.vinculos.length > 1 && (
            <>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Building2 />
                  Trocar escritório
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="max-h-80 overflow-y-auto">
                  <DropdownMenuRadioGroup
                    value={atual.escritorioId}
                    onValueChange={(id) => {
                      selecionarEscritorioSessao(id);
                      void queryClient.invalidateQueries({ queryKey: ["sessao"] });
                    }}
                  >
                    {sessao.vinculos.map((v) => (
                      <DropdownMenuRadioItem key={v.escritorioId} value={v.escritorioId}>
                        {v.escritorio.nome}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem asChild>
            <Link to="/configuracoes">
              <UserRound />
              Perfil
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void aoSair()}>
            <LogOut />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
