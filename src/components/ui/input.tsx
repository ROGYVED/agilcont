import * as React from "react";

import { mascararTelefone } from "@/lib/formatos";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  (
    {
      className,
      type,
      onChange,
      onBlur,
      autoCapitalize,
      spellCheck,
      inputMode,
      lang,
      maxLength,
      ...props
    },
    ref,
  ) => {
    const aoMudar = (evento: React.ChangeEvent<HTMLInputElement>) => {
      if (type === "tel") evento.currentTarget.value = mascararTelefone(evento.currentTarget.value);
      if (type === "email") evento.currentTarget.value = evento.currentTarget.value.toLowerCase();
      onChange?.(evento);
    };

    return (
      <input
        {...props}
        type={type}
        autoCapitalize={type === "email" ? (autoCapitalize ?? "none") : autoCapitalize}
        spellCheck={type === "email" ? (spellCheck ?? false) : spellCheck}
        inputMode={type === "email" ? (inputMode ?? "email") : inputMode}
        lang={type === "date" || type === "month" ? (lang ?? "pt-BR") : lang}
        maxLength={maxLength ?? (type === "email" ? 320 : undefined)}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        onChange={aoMudar}
        onBlur={onBlur}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
