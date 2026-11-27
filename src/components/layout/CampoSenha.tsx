import { forwardRef, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { forcaSenha, rotulosForca } from "@/lib/forca-senha";
import { cn } from "@/lib/utils";

const cores = ["bg-destructive", "bg-destructive", "bg-warning", "bg-sky", "bg-primary"];

/** Campo de senha com mostrar/ocultar e, opcionalmente, indicador de força. */
export const CampoSenha = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { forca?: string }
>(function CampoSenha({ forca, className, ...rest }, ref) {
  const [ver, setVer] = useState(false);
  const f = forca !== undefined ? forcaSenha(forca) : null;
  return (
    <div className="space-y-1.5">
      <div className="relative">
        <Input
          ref={ref}
          type={ver ? "text" : "password"}
          className={cn("pr-10", className)}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVer(!ver)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
          aria-label={ver ? "Ocultar senha" : "Mostrar senha"}
        >
          {ver ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {f !== null && (
        <div className="space-y-1" aria-live="polite">
          <div className="flex gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-full bg-muted transition-colors",
                  i < f && cores[f],
                )}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Força: {rotulosForca[f]}</p>
        </div>
      )}
    </div>
  );
});

export const senhaNova = { min: 10, msg: "Use pelo menos 10 caracteres." };
