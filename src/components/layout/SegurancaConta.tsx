import { useState } from "react";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { KeyRound, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CartaoVidro } from "@/components/agil";
import { Button } from "@/components/ui/button";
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
import { CadastroFator } from "@/components/layout/CadastroFator";
import { qSessao } from "@/contexts/papel";
import { mensagemErro } from "@/lib/acesso";
import { formatarDataHora } from "@/lib/formatos";
import { listarFatores, removerFator } from "@/services";

const qFatores = queryOptions({
  queryKey: ["fatores"],
  queryFn: listarFatores,
});

export function SegurancaConta() {
  const { data: sessao } = useSuspenseQuery(qSessao);
  const { data: fatores } = useSuspenseQuery(qFatores);
  const qc = useQueryClient();
  const verificados = fatores.filter((f) => f.status === "verified");
  const [novo, setNovo] = useState(false);
  const [remover, setRemover] = useState<string | null>(null);
  if (!sessao) throw new Error("Sessão não autenticada.");

  const recarregar = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["fatores"] }),
      qc.invalidateQueries({ queryKey: ["sessao"] }),
    ]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <CartaoVidro className="space-y-4">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-5 text-primary-strong" />
            Verificação em duas etapas
          </h2>
          <p className="text-sm text-muted-foreground">
            {verificados.length
              ? "Ativa. Você confirmará um código nos próximos acessos."
              : "Opcional. Ative para exigir um código do autenticador nos próximos acessos."}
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
            {verificados.length ? "Cadastrar autenticador reserva" : "Ativar 2FA"}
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
                : verificados.length <= 1
                  ? "Este é o seu único autenticador. Ao removê-lo, o 2FA ficará desativado e os próximos acessos não pedirão código."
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
                setRemover(null);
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
