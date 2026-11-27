import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { apenasDigitos, mascararCNPJ, validarCNPJ } from "@/lib/formatos";
import { cn } from "@/lib/utils";

export function CNPJ({ valor, className }: { valor: string; className?: string }) {
  return <span className={cn("tabular whitespace-nowrap", className)}>{mascararCNPJ(valor)}</span>;
}

type EstadoCNPJ = "vazio" | "incompleto" | "invalido" | "valido";
export function estadoCNPJ(v: string): EstadoCNPJ {
  const d = apenasDigitos(v);
  if (!d.length) return "vazio";
  if (d.length < 14) return "incompleto";
  return validarCNPJ(d) ? "valido" : "invalido";
}

interface CampoProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string;
  onChange: (v: string) => void;
}
/** Campo com máscara e validação do dígito verificador em tempo real. */
export const CampoCNPJ = forwardRef<HTMLInputElement, CampoProps>(function CampoCNPJ(
  { value, onChange, className, id = "cnpj", ...rest },
  ref,
) {
  const [tocado, setTocado] = useState(false);
  const estado = estadoCNPJ(value);
  const erro = estado === "invalido" || (tocado && estado === "incompleto");
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Input
          ref={ref}
          id={id}
          inputMode="numeric"
          placeholder="00.000.000/0000-00"
          value={value}
          onChange={(e) => onChange(mascararCNPJ(e.target.value))}
          onBlur={() => setTocado(true)}
          aria-invalid={erro}
          aria-describedby={`${id}-ajuda`}
          className={cn(
            "tabular pr-9",
            erro && "border-destructive focus-visible:ring-destructive/40",
            className,
          )}
          {...rest}
        />
        {estado === "valido" && (
          <CheckCircle2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-primary-strong" />
        )}
        {erro && (
          <AlertCircle className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-destructive" />
        )}
      </div>
      <p
        id={`${id}-ajuda`}
        className={cn("text-xs", erro ? "text-destructive" : "text-muted-foreground")}
      >
        {estado === "invalido" &&
          "CNPJ inválido: os dígitos verificadores não conferem. Revise os números digitados."}
        {estado === "incompleto" && tocado && "O CNPJ tem 14 dígitos."}
        {estado === "valido" && "CNPJ válido."}
        {(estado === "vazio" || (estado === "incompleto" && !tocado)) &&
          "Digite os 14 números; a pontuação é automática."}
      </p>
    </div>
  );
});
