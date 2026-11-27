import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { LayoutAcesso } from "@/components/layout/LayoutAcesso";
import { registrarEvento, verificarDesafio } from "@/services";
import { useSeguirAcesso } from "@/hooks/use-seguir-acesso";
import { mensagemErro } from "@/lib/acesso";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/login/2fa")({
  ssr: false,
  head: () =>
    meta("Verificação em duas etapas", "Confirme o código do seu aplicativo autenticador."),
  component: DoisFatores,
});

function DoisFatores() {
  const seguir = useSeguirAcesso();
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const confirmar = async (c: string) => {
    if (enviando) return;
    setEnviando(true);
    setErro("");
    try {
      await verificarDesafio(c);
      const s = await seguir();
      if (s?.atual)
        void registrarEvento(s.atual.escritorioId, "login", "login.2fa").catch(() => {});
    } catch (e) {
      setErro(mensagemErro(e, "Código inválido. Confira o aplicativo e tente de novo."));
      setCodigo("");
    } finally {
      setEnviando(false);
    }
  };
  return (
    <LayoutAcesso>
      <div className="mb-1 flex items-center gap-2">
        <ShieldCheck className="size-5 text-primary-strong" />
        <h1 className="text-2xl font-semibold">Verificação em duas etapas</h1>
      </div>
      <p className="mb-6 text-sm text-muted-foreground">
        Digite o código de 6 dígitos do seu aplicativo autenticador. Se tiver um autenticador
        reserva, o código dele também vale.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (codigo.length === 6) void confirmar(codigo);
        }}
        className="space-y-5"
      >
        <InputOTP
          maxLength={6}
          value={codigo}
          onChange={(v) => {
            setCodigo(v);
            if (v.length === 6) void confirmar(v);
          }}
          autoFocus
          aria-label="Código de verificação"
          containerClassName="justify-center"
        >
          <InputOTPGroup className="gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <InputOTPSlot
                key={i}
                index={i}
                className="size-12 rounded-xl border text-lg font-semibold tabular first:rounded-xl last:rounded-xl"
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {erro && (
          <p role="alert" className="text-center text-sm text-destructive">
            {erro}
          </p>
        )}
        <Button
          type="submit"
          variant="assinatura"
          size="lg"
          className="w-full"
          disabled={codigo.length < 6 || enviando}
        >
          {enviando && <Loader2 className="animate-spin" />}Confirmar
        </Button>
      </form>
      <p className="mt-3 text-center text-sm">
        <Link to="/login" className="text-muted-foreground hover:text-foreground">
          Voltar ao login
        </Link>
      </p>
    </LayoutAcesso>
  );
}
