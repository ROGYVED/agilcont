import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { iniciarCadastroFator, verificarFator } from "@/services";
import { mensagemErro } from "@/lib/acesso";

/** Cadastro de um autenticador TOTP: QR real, segredo e verificação do primeiro código. */
export function CadastroFator({
  nome,
  aoConcluir,
}: {
  nome: string;
  aoConcluir: () => void | Promise<void>;
}) {
  const [dados, setDados] = useState<{ factorId: string; qr: string; segredo: string } | null>(
    null,
  );
  const [erro, setErro] = useState("");
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    let vivo = true;
    iniciarCadastroFator(nome)
      .then((d) => vivo && setDados(d))
      .catch(
        (e) =>
          vivo && setErro(mensagemErro(e, "Não foi possível iniciar o cadastro do autenticador.")),
      );
    return () => {
      vivo = false;
    };
  }, [nome]);
  const confirmar = async (c: string) => {
    if (!dados || enviando) return;
    setEnviando(true);
    setErro("");
    try {
      await verificarFator(dados.factorId, c);
      await aoConcluir();
    } catch (e) {
      setErro(mensagemErro(e, "Código inválido. Confira o aplicativo e tente de novo."));
      setCodigo("");
    } finally {
      setEnviando(false);
    }
  };
  if (!dados)
    return erro ? (
      <p role="alert" className="text-sm text-destructive">
        {erro}
      </p>
    ) : (
      <Skeleton className="mx-auto size-44 rounded-xl" />
    );
  return (
    <div className="space-y-4">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
        <li>
          Abra o aplicativo autenticador (Google Authenticator, Microsoft Authenticator, 1Password
          etc.).
        </li>
        <li>Escaneie o QR code ou digite a chave.</li>
        <li>Digite o código de 6 dígitos gerado.</li>
      </ol>
      <div className="flex flex-col items-center gap-2">
        <img
          src={dados.qr}
          alt="QR code para cadastrar o autenticador"
          className="size-44 rounded-xl bg-white p-2"
        />
        <p className="text-xs text-muted-foreground">
          Chave:{" "}
          <span className="tabular select-all break-all font-mono text-foreground">
            {dados.segredo}
          </span>
        </p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (codigo.length === 6) void confirmar(codigo);
        }}
        className="space-y-3"
      >
        <InputOTP
          maxLength={6}
          value={codigo}
          onChange={(v) => {
            setCodigo(v);
            if (v.length === 6) void confirmar(v);
          }}
          aria-label="Código do autenticador"
          containerClassName="justify-center"
        >
          <InputOTPGroup className="gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <InputOTPSlot
                key={i}
                index={i}
                className="size-11 rounded-xl border text-lg font-semibold tabular first:rounded-xl last:rounded-xl"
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
          className="w-full"
          disabled={codigo.length < 6 || enviando}
        >
          {enviando && <Loader2 className="animate-spin" />}Verificar e ativar
        </Button>
      </form>
    </div>
  );
}
