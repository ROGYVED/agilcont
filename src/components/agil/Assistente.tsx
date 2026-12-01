import { Bot, Sparkles } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

export function Assistente({ rotuloBotao = "Assistente" }: { rotuloBotao?: string }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">
          <Bot />
          {rotuloBotao}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-4 sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Sparkles className="size-5 text-secondary" />
            Assistente
          </SheetTitle>
          <SheetDescription>
            O assistente automatizado está desativado nesta versão de produção.
          </SheetDescription>
        </SheetHeader>
        <div className="rounded-xl border bg-muted p-4 text-sm text-muted-foreground">
          <p>
            As respostas automáticas ainda não foram validadas para uso com dados fiscais reais.
            Nenhum dado do diagnóstico será enviado a um provedor externo.
          </p>
          <p className="mt-2">
            Consulte o pré-diagnóstico e peça a revisão do contador responsável.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
