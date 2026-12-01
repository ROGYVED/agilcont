const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const pct = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatarMoeda = (v: number) => moeda.format(v);
export const formatarPercentual = (v: number) => `${pct.format(v)}%`;
export const formatarData = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
};
export const formatarDataHora = (iso: string) => {
  const dt = new Date(iso);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  })
    .format(dt)
    .replace(",", "");
};

export const apenasDigitos = (s: string) => s.replace(/\D/g, "");

export function mascararTelefone(valor: string) {
  const entrada = apenasDigitos(valor);
  const internacional = entrada.startsWith("55") && entrada.length > 11;
  const digitos = entrada.slice(0, internacional ? 13 : 11);
  const nacional = internacional ? digitos.slice(2) : digitos;
  const ddd = nacional.slice(0, 2);
  const numero = nacional.slice(2);
  const prefixo = internacional ? "+55 " : "";

  if (!ddd) return prefixo;
  if (ddd.length < 2) return `${prefixo}(${ddd}`;
  if (!numero) return `${prefixo}(${ddd})`;
  if (nacional.length <= 6) return `${prefixo}(${ddd}) ${numero}`;

  const tamanhoLocal = nacional.length === 11 ? 5 : 4;
  return `${prefixo}(${ddd}) ${numero.slice(0, tamanhoLocal)}-${numero.slice(tamanhoLocal)}`;
}

export function validarTelefone(valor: string) {
  const tamanho = apenasDigitos(valor).length;
  return tamanho >= 10 && tamanho <= 13;
}

export function mascararCNPJ(valor: string) {
  const d = apenasDigitos(valor).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

/** Valida os dígitos verificadores do CNPJ. */
export function validarCNPJ(valor: string) {
  const d = apenasDigitos(valor);
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const calc = (base: string, pesos: number[]) => {
    const soma = base.split("").reduce((acc, n, i) => acc + Number(n) * (pesos[i] ?? 0), 0);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const p2 = [6, ...p1];
  const d1 = calc(d.slice(0, 12), p1);
  const d2 = calc(d.slice(0, 12) + d1, p2);
  return d.endsWith(`${d1}${d2}`);
}

export function saudacao(hora: number) {
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}
