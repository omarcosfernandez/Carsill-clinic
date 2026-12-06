import { cacheLife } from "next/cache";
import { catalogo as catalogoLocal, type Categoria } from "@/data/catalogo";
import { CLINICA, supabase } from "@/lib/agenda";

export async function obterCatalogo(): Promise<Categoria[]> {
  "use cache";
  cacheLife("minutes"); // mudanças de preço aparecem no site em poucos minutos
  const sb = supabase();
  if (!sb) return catalogoLocal;
  const { data, error } = await sb
    .from("service_categories")
    .select("id, name, position, services(id, slug, name, duration_min, price_cents, starting_at, bookable, position), clinics!inner(slug)")
    .eq("clinics.slug", CLINICA)
    .order("position");
  if (error) throw error;
  return (data ?? []).map((c) => ({
    id: c.id,
    nome: c.name,
    servicos: [...(c.services ?? [])]
      .sort((a, b) => a.position - b.position)
      .map((s) => ({
        id: s.id,
        slug: s.slug,
        nome: s.name,
        duracaoMin: s.duration_min,
        precoCents: s.price_cents,
        aPartirDe: s.starting_at,
        reservavel: s.bookable,
      })),
  }));
}
