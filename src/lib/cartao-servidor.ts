import { cacheLife } from "next/cache";
import { CLINICA, supabase } from "@/lib/agenda";
import type { Premio, Regras } from "@/lib/cartao";

// Regras atuais do cartão (para as páginas públicas). Mudanças no painel aparecem em poucos minutos.
export async function obterRegras(): Promise<{ regras: Regras | null; premios: Premio[] }> {
  "use cache";
  cacheLife("minutes");
  const sb = supabase();
  if (!sb) return { regras: null, premios: [] };
  const { data: c } = await sb.from("clinics").select("id").eq("slug", CLINICA).maybeSingle();
  if (!c) return { regras: null, premios: [] };
  const [r, p] = await Promise.all([
    sb.from("loyalty_settings").select("*").eq("clinic_id", c.id).maybeSingle(),
    sb.from("loyalty_rewards").select("*").eq("clinic_id", c.id).eq("active", true).order("position"),
  ]);
  return { regras: (r.data as Regras | null) ?? null, premios: (p.data ?? []) as Premio[] };
}

// Campo legal ainda por preencher no painel: fica visível como tal, para não passar despercebido.
export const porPreencher = (v: string | null | undefined, rotulo: string) => v?.trim() || `[${rotulo} por preencher]`;
