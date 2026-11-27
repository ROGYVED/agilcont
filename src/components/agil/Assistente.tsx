import { useState } from "react";
import { Bot, BookOpen, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listarSugestoesAssistente, perguntarAssistente, obterAvisoAssistente } from "@/services";
import type { RespostaAssistente } from "@/services";
import { usePapel } from "@/contexts/papel";

/** Painel lateral do assistente: respostas fixas do mock, sem IA real. */
export function Assistente({ rotuloBotao = "Abrir assistente" }: { rotuloBotao?: string }) {
  const { permissoes } = usePapel();
  const [carregando, setCarregando] = useState(false);
  const [conversa, setConversa] = useState<RespostaAssistente[]>([]);
  const [acao, setAcao] = useState<{ rotulo: string; confirmacao: string } | null>(null);

  async function perguntar(p: string) {
    setCarregando(true);
    try {
      const r = await perguntarAssistente(p);
      setConversa((c) => [...c, r]);
    } catch {
      toast.error("Não foi possível obter a explicação. Tente novamente.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">
          <Bot />
          {rotuloBotao}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-4 overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-secondary" />
            Assistente
          </SheetTitle>
          <SheetDescription>{obterAvisoAssistente()}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-2">
          {listarSugestoesAssistente().map((s) => (
            <Button
              key={s}
              variant="outline"
              className="h-auto justify-start whitespace-normal py-2 text-left"
              disabled={carregando}
              onClick={() => perguntar(s)}
            >
              {s}
            </Button>
          ))}
        </div>
        <div className="flex-1 space-y-4" aria-live="polite">
          {conversa.length === 0 && !carregando && (
            <p className="text-sm text-muted-foreground">Escolha uma sugestão para começar.</p>
          )}
          {conversa.map((r, i) => (
            <div key={i} className="space-y-2">
              <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-secondary px-3 py-2 text-sm text-secondary-foreground">
                {r.pergunta}
              </p>
              <div className="space-y-3 rounded-2xl rounded-bl-sm border bg-background-soft p-3 text-sm">
                <p>{r.resposta}</p>
                {r.fontes.length > 0 && (
                  <div>
                    <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
                      <BookOpen className="size-3.5" />
                      Fontes
                    </p>
                    <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">
                      {r.fontes.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {permissoes.podeEditar &&
                  r.acoes.map((a) => (
                    <Button key={a.rotulo} size="sm" variant="outline" onClick={() => setAcao(a)}>
                      {a.rotulo}
                    </Button>
                  ))}
              </div>
            </div>
          ))}
          {carregando && (
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          )}
        </div>
        <p className="rounded-xl border bg-muted px-3 py-2 text-xs text-muted-foreground">
          {obterAvisoAssistente()}
        </p>
      </SheetContent>
      <AlertDialog open={!!acao} onOpenChange={(o) => !o && setAcao(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{acao?.rotulo}</AlertDialogTitle>
            <AlertDialogDescription>{acao?.confirmacao}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => toast.success("Ação registrada (simulação).")}>
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}
