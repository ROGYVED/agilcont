import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Loader2, MailQuestion } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LayoutAcesso } from "@/components/layout/LayoutAcesso";
import { CampoCNPJ, estadoCNPJ } from "@/components/agil";
import { qSessao } from "@/contexts/papel";
import { completarCadastroEscritorio, destinoDaSessao, sair } from "@/services";
import { useSeguirAcesso } from "@/hooks/use-seguir-acesso";
import { mensagemErro } from "@/lib/acesso";
import { validarTelefone } from "@/lib/formatos";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/primeiro-acesso")({
  ssr: false,
  head: () => meta("Primeiro acesso", "Crie o seu escritório ou peça um convite ao administrador."),
  beforeLoad: async ({ context }) => {
    const s = await context.queryClient.ensureQueryData(qSessao);
    if (!s) throw redirect({ to: "/login" });
    const destino = destinoDaSessao(s);
    if (destino && destino !== "/primeiro-acesso") throw redirect({ to: destino });
    if (s.atual) throw redirect({ to: "/painel" });
  },
  component: PrimeiroAcesso,
});

function PrimeiroAcesso() {
  const seguir = useSeguirAcesso();
  const { data: sessao } = useSuspenseQuery(qSessao);
  const [nome, setNome] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [cidade, setCidade] = useState("");
  const [uf, setUf] = useState("");
  const [email, setEmail] = useState(sessao?.email ?? "");
  const [telefone, setTelefone] = useState("");
  const [nomeUsuario, setNomeUsuario] = useState(sessao?.nome ?? "");
  const [crc, setCrc] = useState(sessao?.crc ?? "");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const valido =
    nome.trim().length >= 2 &&
    estadoCNPJ(cnpj) === "valido" &&
    cidade.trim().length >= 2 &&
    /^[A-Za-z]{2}$/.test(uf) &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) &&
    validarTelefone(telefone) &&
    nomeUsuario.trim().length >= 2;
  if (sessao?.administradorSistema) {
    return (
      <LayoutAcesso>
        <h1 className="text-2xl font-semibold">Administrador global</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Seu acesso master não exige criar um escritório nem cadastrar uma empresa.
        </p>
        <div className="mt-5 rounded-xl border bg-background-soft p-4 text-sm">
          Ainda não há escritórios cadastrados. Quando houver, você poderá acessá-los pelo sistema.
        </div>
        {erro && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {erro}
          </p>
        )}
        <Button
          variant="assinatura"
          className="mt-5 w-full"
          disabled={enviando}
          onClick={async () => {
            setErro("");
            setEnviando(true);
            try {
              await seguir();
            } catch (e) {
              setErro(mensagemErro(e));
            } finally {
              setEnviando(false);
            }
          }}
        >
          {enviando && <Loader2 className="animate-spin" />}Atualizar escritórios
        </Button>
        <button
          className="mt-4 w-full text-sm text-muted-foreground hover:text-foreground"
          onClick={async () => {
            await sair();
            window.location.assign("/login");
          }}
        >
          Sair
        </button>
      </LayoutAcesso>
    );
  }
  return (
    <LayoutAcesso>
      <h1 className="text-2xl font-semibold">Primeiro acesso</h1>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">
        Complete os dados do escritório e do responsável para começar.
      </p>
      <form
        className="space-y-3"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valido) return;
          setEnviando(true);
          setErro("");
          try {
            await completarCadastroEscritorio({
              nome,
              cnpj,
              cidade,
              uf,
              email,
              telefone: telefone.replace(/\D/g, ""),
              nomeUsuario,
              crc,
            });
            await seguir();
          } catch (x) {
            setErro(mensagemErro(x));
          } finally {
            setEnviando(false);
          }
        }}
      >
        <h2 className="flex items-center gap-2 font-semibold">
          <Building2 className="size-4 text-secondary" />
          Criar escritório
        </h2>
        <div className="space-y-1.5">
          <Label htmlFor="pa-responsavel">Nome completo do responsável</Label>
          <Input
            id="pa-responsavel"
            autoComplete="name"
            value={nomeUsuario}
            onChange={(e) => setNomeUsuario(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pa-crc">CRC (opcional)</Label>
          <Input id="pa-crc" value={crc} onChange={(e) => setCrc(e.target.value)} maxLength={40} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pa-nome">Nome do escritório</Label>
          <Input id="pa-nome" value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pa-cnpj">CNPJ</Label>
          <CampoCNPJ id="pa-cnpj" value={cnpj} onChange={setCnpj} />
        </div>
        <div className="grid grid-cols-[1fr_5rem] gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="pa-cidade">Cidade</Label>
            <Input id="pa-cidade" value={cidade} onChange={(e) => setCidade(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pa-uf">UF</Label>
            <Input
              id="pa-uf"
              maxLength={2}
              value={uf}
              onChange={(e) => setUf(e.target.value.toUpperCase())}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pa-email">E-mail do escritório</Label>
          <Input
            id="pa-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pa-telefone">Telefone do escritório</Label>
          <Input
            id="pa-telefone"
            type="tel"
            autoComplete="tel"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="(11) 99999-9999"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          A verificação em duas etapas é opcional e pode ser ativada depois em Configurações →
          Segurança.
        </p>
        {erro && (
          <p role="alert" className="text-sm text-destructive">
            {erro}
          </p>
        )}
        <Button
          type="submit"
          variant="assinatura"
          className="w-full"
          disabled={!valido || enviando}
        >
          {enviando && <Loader2 className="animate-spin" />}Criar escritório
        </Button>
      </form>
      <div className="mt-6 flex gap-3 rounded-xl border bg-background-soft p-4 text-sm">
        <MailQuestion className="size-5 shrink-0 text-secondary" />
        <p>
          Seu escritório já usa o ÁgilConte? Peça um convite ao administrador do seu escritório.
        </p>
      </div>
      <button
        className="mt-4 w-full text-sm text-muted-foreground hover:text-foreground"
        onClick={async () => {
          await sair();
          window.location.assign("/login");
        }}
      >
        Sair
      </button>
    </LayoutAcesso>
  );
}
