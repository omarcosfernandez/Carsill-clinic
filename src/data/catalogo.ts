// Catálogo inicial da Carsill (tabela de preços de dez. 2026).
// Fonte de verdade em produção: tabela `services` no Supabase (ver supabase/seed.sql).
// Este ficheiro serve de fallback para pré-visualizar o site sem base de dados.
// DURAÇÕES SÃO ESTIMATIVAS: confirmar com a clínica.

export type Servico = {
  id: string;
  slug: string;
  nome: string;
  duracaoMin: number;
  precoCents: number | null;
  aPartirDe?: boolean;
  reservavel?: boolean; // false = só como extra
  retornoDias?: number; // dias até sugerir nova visita (ESTIMATIVA, confirmar com a clínica)
};

export type Categoria = { id: string; nome: string; servicos: Servico[] };

export const catalogo: Categoria[] = [
  {
    id: "unhas",
    nome: "Unhas",
    servicos: [
      { id: "manicure-tradicional", slug: "manicure-tradicional", nome: "Manicure tradicional", duracaoMin: 90, precoCents: 1000, retornoDias: 14 },
      { id: "pedicure-tradicional", slug: "pedicure-tradicional", nome: "Pedicure tradicional", duracaoMin: 90, precoCents: 2600, retornoDias: 28 },
      { id: "tratamento-calosidades", slug: "tratamento-calosidades", nome: "Tratamento de calosidades", duracaoMin: 90, precoCents: 2000, retornoDias: 30 },
      { id: "manicure-blindagem", slug: "manicure-blindagem", nome: "Manicure blindagem", duracaoMin: 90, precoCents: 2300, retornoDias: 21 },
      { id: "pedicure-blindagem", slug: "pedicure-blindagem", nome: "Pedicure blindagem", duracaoMin: 90, precoCents: 2900, retornoDias: 28 },
      { id: "manutencao-gel", slug: "manutencao-gel", nome: "Manutenção em gel", duracaoMin: 90, precoCents: 3500, retornoDias: 21 },
      { id: "reposicao-gel", slug: "reposicao-gel", nome: "Reposição de gel", duracaoMin: 90, precoCents: 4000, retornoDias: 21 },
      { id: "primeira-aplicacao-gel", slug: "primeira-aplicacao-gel", nome: "Primeira aplicação de gel", duracaoMin: 90, precoCents: 4200, retornoDias: 21 },
      { id: "extensao-gel", slug: "extensao-gel", nome: "Extensão em gel", duracaoMin: 90, precoCents: 5000, retornoDias: 21 },
      { id: "acrescimos", slug: "acrescimos", nome: "Acréscimos (francesinha ou nail design)", duracaoMin: 15, precoCents: 350, reservavel: false },
    ],
  },
  {
    id: "faciais",
    nome: "Tratamentos faciais",
    servicos: [
      { id: "sobrancelhas", slug: "sobrancelhas", nome: "Sobrancelhas", duracaoMin: 30, precoCents: 1500, retornoDias: 21 },
      { id: "brow-lamination", slug: "brow-lamination", nome: "Brow lamination", duracaoMin: 90, precoCents: 4500, retornoDias: 42 },
      { id: "buco", slug: "buco", nome: "Buço", duracaoMin: 30, precoCents: 600, retornoDias: 21 },
      { id: "henna", slug: "henna", nome: "Henna", duracaoMin: 90, precoCents: 1500, retornoDias: 21 },
      { id: "limpeza-pele", slug: "limpeza-pele", nome: "Limpeza de pele", duracaoMin: 90, precoCents: 5000, aPartirDe: true, retornoDias: 30 },
    ],
  },
  {
    id: "corporais",
    nome: "Tratamentos corporais",
    servicos: [
      { id: "massagem-relaxante", slug: "massagem-relaxante", nome: "Massagem relaxante", duracaoMin: 90, precoCents: 6000, retornoDias: 30 },
      { id: "massagem-drenagem", slug: "massagem-drenagem", nome: "Massagem drenagem", duracaoMin: 90, precoCents: 5000, retornoDias: 14 },
      { id: "massagem-modeladora", slug: "massagem-modeladora", nome: "Massagem modeladora", duracaoMin: 90, precoCents: 4500, aPartirDe: true, retornoDias: 14 },
      { id: "sessao-classica", slug: "sessao-classica", nome: "Sessão clássica", duracaoMin: 90, precoCents: 5500, retornoDias: 30 },
      { id: "radiofrequencia", slug: "radiofrequencia", nome: "Sessão de radiofrequência", duracaoMin: 90, precoCents: 3500, aPartirDe: true, retornoDias: 14 },
    ],
  },
];

export const euros = (cents: number) =>
  `${(cents / 100).toLocaleString("pt-PT", { minimumFractionDigits: cents % 100 ? 2 : 0 })} €`;
export const preco = (s: Servico) => (s.precoCents == null ? "Sob consulta" : `${s.aPartirDe ? "desde " : ""}${euros(s.precoCents)}`);
