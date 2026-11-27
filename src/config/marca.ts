/** Marca configurável: troque nome, símbolo e cores aqui. */
export const marca = {
  nome: "ÁgilConte",
  parteDestaque: "Ágil",
  parteBase: "Conte",
  slogan: "Inteligência tributária para escritórios contábeis",
  /** Caminho de um logo em imagem; quando nulo, usa o símbolo provisório. */
  logoUrl: null as string | null,
  cores: {
    primaria: "#3B82F6",
    primariaForte: "#60A5FA",
    secundaria: "#2563EB",
    ceu: "#38BDF8",
    texto: "#EEF2F8",
    aviso: "#F59E0B",
    perigo: "#DC2626",
    gradiente: ["#38BDF8", "#3B82F6", "#6366F1"] as const,
  },
};
