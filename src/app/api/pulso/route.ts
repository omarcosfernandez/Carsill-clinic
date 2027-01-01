import { connection } from "next/server";
import { supabase } from "@/lib/agenda";

// Chamada uma vez por dia pela Vercel (ver vercel.json). O plano gratuito do Supabase põe a base de dados
// em pausa ao fim de uma semana sem uso, e com ela param o painel e o cartão de cliente.
export async function GET() {
  await connection();
  const sb = supabase();
  if (!sb) return Response.json({ ok: false }, { status: 503 });
  const { error } = await sb.from("clinics").select("id").limit(1);
  return Response.json({ ok: !error }, { status: error ? 503 : 200 });
}
