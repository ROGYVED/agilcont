/** Converte dígitos digitados em valor (centavos) e texto formatado pt-BR. */
export function mascararMoeda(entrada: string) {
  const d = entrada.replace(/\D/g, "").slice(0, 14);
  if (!d) return "";
  return (Number(d) / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
export function lerMoeda(texto: string) {
  const d = texto.replace(/\D/g, "");
  return d ? Number(d) / 100 : 0;
}
