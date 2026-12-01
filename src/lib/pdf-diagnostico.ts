import { jsPDF } from "jspdf";

interface EntradaPDF {
  titulo: string;
  empresa: string;
  cnpj: string;
  versao: number;
  status: string;
  premissas: string[];
  limitacoes: string[];
  memoria: Array<{ etapa: string; descricao: string; regra: string; referencia: string }>;
  resultados: Array<{
    regime: string;
    resultado: "A" | "B" | "C";
    tributosMensais?: number;
    tributosAnuais?: number;
    aliquotaEfetiva?: number;
    faltando?: string[];
  }>;
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);

export function gerarPDFDiagnostico(e: EntradaPDF) {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const largura = pdf.internal.pageSize.getWidth();
  let y = 18;
  const linha = (texto: string, tamanho = 10, negrito = false) => {
    pdf.setFont("helvetica", negrito ? "bold" : "normal");
    pdf.setFontSize(tamanho);
    const linhas = pdf.splitTextToSize(texto, largura - 28) as string[];
    for (const item of linhas) {
      if (y > 278) {
        pdf.addPage();
        y = 18;
      }
      pdf.text(item, 14, y);
      y += tamanho * 0.42;
    }
  };

  linha(e.titulo, 18, true);
  y += 2;
  linha(`${e.empresa} · ${e.cnpj}`, 11, true);
  linha(`Versão ${e.versao} · ${e.status}`, 9);
  y += 5;
  linha("Resumo dos regimes", 13, true);
  for (const r of e.resultados) {
    const valor = r.tributosAnuais === undefined ? "Inconclusivo" : formatarMoeda(r.tributosAnuais);
    const mensal =
      r.tributosMensais === undefined
        ? "mensal não disponível"
        : `${formatarMoeda(r.tributosMensais)}/mês (média)`;
    const aliquota =
      r.aliquotaEfetiva === undefined
        ? ""
        : ` — alíquota efetiva ${r.aliquotaEfetiva.toLocaleString("pt-BR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}%`;
    linha(`${r.regime.toUpperCase()} — ${r.resultado} — ${valor} — ${mensal}${aliquota}`, 10, true);
    if (r.faltando?.length) linha(`Faltando: ${r.faltando.join("; ")}`, 9);
  }
  y += 4;
  linha("Premissas", 13, true);
  e.premissas.forEach((p) => linha(`• ${p}`, 9));
  y += 4;
  linha("Limitações", 13, true);
  e.limitacoes.forEach((p) => linha(`• ${p}`, 9));
  y += 4;
  linha("Memória de cálculo", 13, true);
  e.memoria.forEach((m) => linha(`${m.etapa}: ${m.descricao} | ${m.regra} | ${m.referencia}`, 8));
  y += 5;
  linha(
    "Documento gerado pelo ÁgilConte. Resultados sujeitos à revisão do contador responsável.",
    8,
  );
  pdf.save(`agilconte-relatorio-v${e.versao}.pdf`);
}
