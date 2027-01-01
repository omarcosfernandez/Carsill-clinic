// A visita que a cliente vai montando. Fica guardada no separador, para não se perder entre páginas.
import { useSyncExternalStore } from "react";
import { BASES_GEL, type Prova } from "@/data/provador";

export type Unhas = Prova & { base: string };
export type Visita = { prova: Prova; unhas: Unhas | null; itens: string[]; dia: string | null; periodo: string; nome: string };

const CHAVE = "carsill-visita-1";
const INICIAL: Visita = {
  prova: { cor: 0, pele: 1, forma: "amendoa", tamanho: "medio", acabamento: "brilho" },
  unhas: null, itens: [], dia: null, periodo: "Indiferente", nome: "",
};
let atual: Visita | null = null;
const ouvintes = new Set<() => void>();

function ler(): Visita {
  if (atual) return atual;
  try {
    const g = JSON.parse(sessionStorage.getItem(CHAVE) ?? "null");
    atual = g ? { ...INICIAL, ...g } : INICIAL;
  } catch {
    atual = INICIAL;
  }
  return atual!;
}
export function mudarVisita(f: (v: Visita) => Partial<Visita>) {
  const v = ler();
  atual = { ...v, ...f(v) };
  try { sessionStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* navegação privada */ }
  ouvintes.forEach((o) => o());
}
export const useVisita = () =>
  useSyncExternalStore((o) => { ouvintes.add(o); return () => ouvintes.delete(o); }, ler, () => INICIAL);

export const provar = (p: Partial<Prova>) => mudarVisita((v) => ({ prova: { ...v.prova, ...p } }));

// Tratamentos que não fazem sentido juntos na mesma visita: escolher um tira o outro.
const GEL: string[] = BASES_GEL.map(([s]) => s);
const MASSAGENS = ["massagem-drenagem", "massagem-relaxante", "massagem-modeladora", "sessao-classica"];
const mesmoGrupo = (a: string, b: string) => [GEL, MASSAGENS].some((g) => g.includes(a) && g.includes(b));

export const tirar = (slug: string) => mudarVisita((v) => ({ itens: v.itens.filter((x) => x !== slug) }));
export const juntar = (slug: string) =>
  mudarVisita((v) => ({
    itens: [...v.itens.filter((x) => x !== slug && !mesmoGrupo(x, slug)), slug],
    unhas: GEL.includes(slug) ? null : v.unhas,
  }));
export const juntarUnhas = (u: Unhas) => mudarVisita((v) => ({ unhas: u, itens: v.itens.filter((x) => !GEL.includes(x)) }));
