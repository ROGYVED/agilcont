import { useState } from "react";
import { Check, MessageSquareWarning, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
export type AcaoRevisao = "aprovar" | "ajustes" | "rejeitar";

const textos: Record<AcaoRevisao, { titulo: string; campo: string; obrigatorio: boolean }> = {
  aprovar: { titulo: "Aprovar", campo: "Comentário (opcional)", obrigatorio: false },
  ajustes: { titulo: "Pedir ajustes", campo: "Comentário (obrigatório)", obrigatorio: true },
  rejeitar: { titulo: "Rejeitar", campo: "Motivo (obrigatório)", obrigatorio: true },
};

/** Barra de revisão com Aprovar · Pedir ajustes · Rejeitar e comentário. */
export function BarraRevisao({
  titulo = "Revisão",
  rotuloAjustes = "Pedir ajustes",
  aoConfirmar,
}: {
  titulo?: string;
  rotuloAjustes?: string;
  aoConfirmar: (acao: AcaoRevisao, comentario: string) => Promise<unknown>;
}) {
  const [acao, setAcao] = useState<AcaoRevisao | null>(null);
  const [comentario, setComentario] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const abrir = (a: AcaoRevisao) => {
    setAcao(a);
    setComentario("");
    setErro("");
  };
  const t = acao ? textos[acao] : null;

  async function confirmar() {
    if (!acao || !t) return;
    if (t.obrigatorio && comentario.trim().length < 3) {
      setErro("Escreva o comentário para continuar.");
      return;
    }
    setEnviando(true);
    try {
      await aoConfirmar(acao, comentario.trim());
      setAcao(null);
    } catch {
      setErro("Não foi possível registrar. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="vidro flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm font-medium">{titulo}</p>
      <div className="grid grid-cols-1 gap-2 sm:flex">
        <Button variant="assinatura" onClick={() => abrir("aprovar")}>
          <Check />
          Aprovar
        </Button>
        <Button variant="outline" onClick={() => abrir("ajustes")}>
          <MessageSquareWarning />
          {rotuloAjustes}
        </Button>
        <Button variant="outline" className="text-destructive" onClick={() => abrir("rejeitar")}>
          <X />
          Rejeitar
        </Button>
      </div>
      <Dialog open={!!acao} onOpenChange={(o) => !o && setAcao(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{acao === "ajustes" ? rotuloAjustes : t?.titulo}</DialogTitle>
            <DialogDescription>
              A decisão fica registrada na auditoria com seu nome, data e hora.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="comentario-revisao">{t?.campo}</Label>
            <Textarea
              id="comentario-revisao"
              value={comentario}
              onChange={(e) => {
                setComentario(e.target.value);
                setErro("");
              }}
              aria-invalid={!!erro}
            />
            {erro && (
              <p role="alert" className="text-sm text-destructive">
                {erro}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAcao(null)}>
              Cancelar
            </Button>
            <Button
              variant={acao === "rejeitar" ? "destructive" : "assinatura"}
              disabled={enviando}
              onClick={confirmar}
            >
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
