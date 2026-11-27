import { Link } from "@tanstack/react-router";
import { Hammer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CartaoVidro } from "./CartaoVidro";
import { IconeVazio3D } from "@/components/cena3d/IconeVazio3D";

export function EmConstrucao({ titulo, descricao }: { titulo: string; descricao?: string }) {
  return (
    <div className="mx-auto max-w-xl py-10">
      <CartaoVidro className="flex flex-col items-center gap-4 p-8 text-center">
        <IconeVazio3D tipo="calculadora" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/40 bg-warning-soft px-3 py-1 text-xs font-medium text-warning-strong">
          <Hammer className="size-3.5" /> Em construção
        </span>
        <h1 className="text-2xl font-semibold">{titulo}</h1>
        <p className="text-sm text-muted-foreground">
          {descricao ?? "Esta tela será entregue em uma próxima etapa."}
        </p>
        <Button asChild variant="outline">
          <Link to="/painel">Voltar ao Painel</Link>
        </Button>
      </CartaoVidro>
    </div>
  );
}
