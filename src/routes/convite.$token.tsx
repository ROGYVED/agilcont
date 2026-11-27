import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Building2, Loader2, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LayoutAcesso } from "@/components/layout/LayoutAcesso";
import { Selo } from "@/components/agil";
import { aceitarConvite, obterConviteBanco, sair } from "@/services";
import { qSessao, rotulosPapel } from "@/contexts/papel";
import { useSeguirAcesso } from "@/hooks/use-seguir-acesso";
import { mensagemErro } from "@/lib/acesso";
import { formatarDataHora } from "@/lib/formatos";
import { meta } from "@/lib/meta";

const qConvite = (token: string) =>
  queryOptions({ queryKey: ["convite", token], queryFn: () => obterConviteBanco(token) });

export const Route = createFileRoute("/convite/$token")({
  ssr: false,
  head: () => meta("Aceitar convite", "Entre para a equipe do escritório no ÁgilConte."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(qConvite(params.token)),
  pendingComponent: () => (
    <LayoutAcesso>
      <Skeleton className="h-64 rounded-xl" />
    </LayoutAcesso>
  ),
  errorComponent: () => (
    <LayoutAcesso>
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar o convite. Atualize a página.
      </p>
    </LayoutAcesso>
  ),
  component: Convite,
});

function Convite() {
  const { token } = Route.useParams();
  const { data: convite } = useSuspenseQuery(qConvite(token));
  const { data: sessao, isLoading } = useQuery(qSessao);
  const seguir = useSeguirAcesso();
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const voltar = `/convite/${token}`;

  if (!convite || !convite.valido) {
    return (
      <LayoutAcesso>
        <h1 className="text-2xl font-semibold">Convite inválido ou expirado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {convite
            ? "Este convite já foi usado ou passou da validade de 7 dias."
            : "Não encontramos este convite."}{" "}
          Peça ao administrador do escritório um novo convite.
        </p>
        <Button asChild variant="outline" className="mt-6 w-full">
          <Link to="/login">Ir para o login</Link>
        </Button>
      </LayoutAcesso>
    );
  }
  const outroEmail = sessao && sessao.email.toLowerCase() !== convite.email.toLowerCase();
  return (
    <LayoutAcesso>
      <h1 className="text-2xl font-semibold">Você foi convidado</h1>
      <div className="my-5 space-y-2 rounded-xl border bg-background-soft p-4 text-sm">
        <p className="flex items-center gap-2">
          <Building2 className="size-4 text-secondary" />
          <span className="font-medium">{convite.escritorio}</span>
        </p>
        <p className="flex items-center gap-2">
          <UserCheck className="size-4 text-secondary" />
          Papel atribuído: <Selo tom="azul">{rotulosPapel[convite.papel]}</Selo>
        </p>
        <p className="text-muted-foreground">
          Convite enviado por {convite.convidado_por} para {convite.email}
        </p>
        <p className="tabular text-muted-foreground">
          Válido até {formatarDataHora(convite.expira_em)}
        </p>
      </div>
      {isLoading ? (
        <Skeleton className="h-11 rounded-xl" />
      ) : !sessao ? (
        <div className="space-y-2">
          <Button asChild variant="assinatura" size="lg" className="w-full">
            <Link to="/cadastro" search={{ voltar, email: convite.email }}>
              Criar conta
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="w-full">
            <Link to="/login" search={{ voltar }}>
              Entrar
            </Link>
          </Button>
        </div>
      ) : outroEmail ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-warning-strong">
            Você está conectado como {sessao.email}. Este convite foi enviado para outro e-mail.
          </p>
          <Button
            variant="outline"
            className="w-full"
            onClick={async () => {
              await sair();
            }}
          >
            Sair e entrar com outro e-mail
          </Button>
        </div>
      ) : !sessao.emailConfirmado ? (
        <p className="text-sm text-warning-strong">
          Confirme o seu e-mail pelo link que enviamos e volte a esta página para aceitar.
        </p>
      ) : (
        <div className="space-y-3">
          {["administrador", "contador"].includes(convite.papel) && (
            <p className="text-xs text-muted-foreground">
              Com este papel, a verificação em duas etapas será configurada em seguida.
            </p>
          )}
          {erro && (
            <p role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          )}
          <Button
            variant="assinatura"
            size="lg"
            className="w-full"
            disabled={enviando}
            onClick={async () => {
              setEnviando(true);
              setErro("");
              try {
                await aceitarConvite(token);
                await seguir();
              } catch (e) {
                setErro(mensagemErro(e));
              } finally {
                setEnviando(false);
              }
            }}
          >
            {enviando && <Loader2 className="animate-spin" />}Aceitar convite
          </Button>
        </div>
      )}
    </LayoutAcesso>
  );
}
