// A app da equipa envia o texto lido do QR; aqui confirma-se a assinatura e a validade.
// Só devolve o id da cliente: os dados dela só se leem com sessão da equipa (regras da base).
import { lerQr, segredoQr } from "@/lib/qr-cartao";

export async function POST(request: Request) {
  const { valor } = (await request.json().catch(() => ({}))) as { valor?: string };
  const r = lerQr(segredoQr(), String(valor ?? ""));
  return Response.json(r, { status: r.ok ? 200 : 400, headers: { "Cache-Control": "no-store" } });
}
