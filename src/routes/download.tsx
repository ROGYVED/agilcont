import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Download as DownloadIcon,
  Globe2,
  MonitorDown,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/agil";
import { Button } from "@/components/ui/button";
import { meta } from "@/lib/meta";

export const Route = createFileRoute("/download")({
  head: () =>
    meta(
      "Download do aplicativo",
      "Acesse o ÁgilConte pelo navegador. O instalador desktop será disponibilizado após validação.",
    ),
  component: Download,
});

function urlDoInstalador() {
  const valor = import.meta.env["VITE_DESKTOP_WINDOWS_DOWNLOAD_URL"]?.trim();
  if (!valor) return null;
  try {
    const url = new URL(valor);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

function Download() {
  const instalador = urlDoInstalador();
  return (
    <main className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" aria-label="ÁgilConte — início">
          <Logo />
        </Link>
        <Button asChild variant="ghost">
          <Link to="/">
            <ArrowLeft /> Voltar ao site
          </Link>
        </Button>
      </header>

      <section className="mx-auto grid max-w-5xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:items-center md:py-24">
        <div className="mx-auto grid size-40 place-items-center rounded-[2rem] border bg-card shadow-sm">
          <MonitorDown className="size-20 text-primary" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-secondary">
            APLICATIVO DESKTOP
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">
            {instalador ? "ÁgilConte para Windows" : "O instalador ainda não está disponível."}
          </h1>
          <p className="mt-4 leading-7 text-muted-foreground">
            {instalador
              ? "Baixe o instalador Windows assinado. O aplicativo requer conexão com a internet para acessar a plataforma."
              : "Estamos preparando e validando a versão para desktop. Para sua segurança, não exibimos um link de download até que exista um instalador assinado e testado."}
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border bg-card p-4">
              <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium">Download verificado</p>
              <p className="mt-1 text-sm text-muted-foreground">
                O link será publicado após validação do pacote.
              </p>
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <Globe2 className="size-5 text-primary" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium">Acesse pelo navegador</p>
              <p className="mt-1 text-sm text-muted-foreground">
                A versão web continua disponível para usuários autorizados.
              </p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            {instalador && (
              <Button asChild className="rounded-full px-6">
                <a href={instalador} rel="noreferrer">
                  <DownloadIcon /> Baixar para Windows
                </a>
              </Button>
            )}
            <Button
              asChild
              variant={instalador ? "outline" : "default"}
              className="rounded-full px-6"
            >
              <Link to="/login">Acessar versão web</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
