// Devolve o QR pessoal (assinado, válido 1 minuto) do cartão com este link secreto.
import { supabase } from "@/lib/agenda";
import { gerarQr, segredoQr } from "@/lib/qr-cartao";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t") ?? "";
  const sb = supabase();
  if (!sb || token.length < 20) return Response.json({ erro: "invalido" }, { status: 400 });
  const { data: id, error } = await sb.rpc("cartao_id", { p_token: token });
  if (error || !id) return Response.json({ erro: "invalido" }, { status: 404 });
  return Response.json(gerarQr(segredoQr(), id as string), { headers: { "Cache-Control": "no-store" } });
}
