import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { mascararMoeda } from "@/lib/moeda-campo";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<typeof Input>, "type" | "inputMode" | "value" | "onChange"> & {
  value: string;
  onChange: (valor: string) => void;
};

export function CampoMoeda({ value, onChange, className, maxLength, ...props }: Props) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
        R$
      </span>
      <Input
        {...props}
        type="text"
        inputMode="decimal"
        maxLength={maxLength ?? 18}
        className={cn("tabular-nums pl-9", className)}
        value={value}
        onChange={(evento) => onChange(mascararMoeda(evento.target.value))}
      />
    </div>
  );
}
