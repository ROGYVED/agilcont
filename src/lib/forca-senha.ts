/** Força da senha de 0 a 4. */
export function forcaSenha(s: string) {
  let p = 0;
  if (s.length >= 8) p++;
  if (s.length >= 12) p++;
  if (/[a-z]/.test(s) && /[A-Z]/.test(s)) p++;
  if (/\d/.test(s) && /[^A-Za-z0-9]/.test(s)) p++;
  return Math.min(p, 4);
}
export const rotulosForca = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"];
