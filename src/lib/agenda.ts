// Camada de dados da agenda. Com Supabase configurado usa a base real;
// sem ele, corre em modo demonstração (para pré-visualizar o site).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const CLINICA = process.env.NEXT_PUBLIC_CLINIC_SLUG ?? "carsill";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;
export const supabase = () => (url && key ? (client ??= createClient(url, key)) : null);
export const modoDemo = () => !supabase();

// Como o cliente marca: "whatsapp" (por omissão) abre o WhatsApp da clínica com o pedido escrito,
// e a profissional confirma à mão; "agenda" usa a marcação automática com horários livres.
export const MARCACAO_AUTOMATICA = process.env.NEXT_PUBLIC_MARCACAO === "agenda";
export const WHATSAPP_NUMERO = process.env.NEXT_PUBLIC_WHATSAPP ?? "351937056188";

export type Slot = { staffId: string; inicio: string };

export async function horariosLivres(servicoId: string, duracaoMin: number, dia: string): Promise<Slot[]> {
  const sb = supabase();
  if (!sb) return slotsDemo(duracaoMin, dia);
  const { data, error } = await sb.rpc("available_slots", {
    p_clinic_slug: CLINICA,
    p_service_id: servicoId,
    p_day: dia,
  });
  if (error) throw error;
  return (data ?? []).map((r: { staff_id: string; slot_start: string }) => ({ staffId: r.staff_id, inicio: r.slot_start }));
}

export type DadosMarcacao = {
  servicoId: string;
  slot: Slot;
  nome: string;
  telefone: string;
  email?: string;
  marketing: boolean;
};

export async function marcar(d: DadosMarcacao): Promise<void> {
  const sb = supabase();
  if (!sb) {
    await new Promise((r) => setTimeout(r, 600));
    return;
  }
  const { error } = await sb.rpc("book_appointment", {
    p_clinic_slug: CLINICA,
    p_service_id: d.servicoId,
    p_staff_id: d.slot.staffId,
    p_start: d.slot.inicio,
    p_name: d.nome,
    p_phone: d.telefone,
    p_email: d.email || null,
    p_marketing_ok: d.marketing,
  });
  if (error) throw new Error(error.message.includes("slot_unavailable") ? "slot_unavailable" : error.message);
}

// Demo: seg. a sáb., 8h às 19h, intervalos de 15 min, com alguns horários "ocupados".
function slotsDemo(duracaoMin: number, dia: string): Slot[] {
  const d = new Date(`${dia}T00:00:00`);
  if (d.getDay() === 0) return [];
  const out: Slot[] = [];
  for (let m = 8 * 60; m + duracaoMin <= 19 * 60; m += 15) {
    if ((m / 15 + d.getDate()) % 5 === 0) continue;
    const t = new Date(d);
    t.setHours(Math.floor(m / 60), m % 60);
    if (t.getTime() > Date.now() + 2 * 3600e3) out.push({ staffId: "demo", inicio: t.toISOString() });
  }
  return out;
}
