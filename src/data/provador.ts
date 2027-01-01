// O que a visitante pode provar. As cores são exemplos: trocar pelas da clínica quando a lista chegar.
// A mão já sabe desenhar também "ouro" (folha de ouro) e "gato" (olho de gato). Para os oferecer,
// basta juntá-los a ACABAMENTOS depois de a clínica confirmar que os faz e a que preço.
export const CORES: [nome: string, cor: string][] = [
  ["Cereja", "#8f0f2b"], ["Vinho", "#4a0c1d"], ["Coral", "#e44d37"], ["Rosa antigo", "#c27571"], ["Nude", "#cf9f88"],
  ["Leite", "#f3e4db"], ["Café", "#4a2a1e"], ["Garrafa", "#0f4a37"], ["Noite", "#16234f"], ["Preto", "#171314"],
];
export const PELES: [nome: string, cor: string][] = [
  ["muito clara", "#f1d9c8"], ["clara", "#e6c3ac"], ["média", "#cf9a78"], ["morena", "#ac7650"], ["escura", "#80513a"], ["muito escura", "#523225"],
];
export const FORMAS = {
  amendoa: { nome: "Amendoada", desenho: "M7.5 0C11 6 14 11 14 17q0 6-6.5 6T1 17C1 11 4 6 7.5 0Z" },
  oval: { nome: "Oval", desenho: "M7.5 1C12 1 14 6 14 12v5q0 6-6.5 6T1 17v-5C1 6 3 1 7.5 1Z" },
  quadrada: { nome: "Quadrada", desenho: "M2.5 2h10Q14 2 14 3.5V17q0 6-6.5 6T1 17V3.5Q1 2 2.5 2Z" },
  bailarina: { nome: "Bailarina", desenho: "M4.5 0h6L14 11v6q0 6-6.5 6T1 17v-6Z" },
} as const;
export const TAMANHOS = {
  natural: { nome: "Natural", livre: 0.32 },
  medio: { nome: "Médio", livre: 0.8 },
  longo: { nome: "Longo", livre: 1.35 },
} as const;
export const ACABAMENTOS = { brilho: "Brilho", francesinha: "Francesinha" } as const;

export type Prova = {
  cor: number;
  pele: number;
  forma: keyof typeof FORMAS;
  tamanho: keyof typeof TAMANHOS;
  acabamento: keyof typeof ACABAMENTOS;
};

// Serviços de gel possíveis para umas unhas provadas, com a pergunta tal como a cliente a entende.
export const BASES_GEL = [
  ["primeira-aplicacao-gel", "É a primeira vez"],
  ["manutencao-gel", "Já tenho, manutenção"],
  ["reposicao-gel", "Trocar o gel"],
  ["extensao-gel", "Quero alongar"],
] as const;
export const baseGel = (t: Prova["tamanho"]) => (t === "natural" ? "primeira-aplicacao-gel" : "extensao-gel");
export const EXTRA = "acrescimos";

export const claro = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19;
};
export const descreve = (p: Prova) =>
  [`cor ${CORES[p.cor][0].toLowerCase()}`, `forma ${FORMAS[p.forma].nome.toLowerCase()}`, `comprimento ${TAMANHOS[p.tamanho].nome.toLowerCase()}`,
    ...(p.acabamento === "brilho" ? [] : [ACABAMENTOS[p.acabamento].toLowerCase()])].join(", ");
