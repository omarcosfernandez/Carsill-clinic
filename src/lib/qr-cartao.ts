// QR pessoal do cartão: muda a cada minuto e é assinado no servidor com CARTAO_QR_SEGREDO
// (variável de ambiente da Vercel). Uma fotografia antiga do QR deixa de servir.
// Formato: CS1.<id da cliente>.<expira em segundos>.<assinatura>
import { createHmac, timingSafeEqual } from "node:crypto";

export const VALIDADE_QR_S = 60;
const PREFIXO = "CS1";

const assinar = (segredo: string, corpo: string) =>
  createHmac("sha256", segredo).update(corpo).digest("base64url").slice(0, 27);

export function gerarQr(segredo: string, clienteId: string, agoraMs = Date.now()) {
  const exp = Math.floor(agoraMs / 1000) + VALIDADE_QR_S;
  const corpo = `${PREFIXO}.${clienteId}.${exp}`;
  return { valor: `${corpo}.${assinar(segredo, corpo)}`, expira: exp * 1000 };
}

export type LeituraQr = { ok: true; clienteId: string } | { ok: false; motivo: "invalido" | "expirado" };

export function lerQr(segredo: string, valor: string, agoraMs = Date.now()): LeituraQr {
  const partes = valor.trim().split(".");
  if (partes.length !== 4 || partes[0] !== PREFIXO) return { ok: false, motivo: "invalido" };
  const [, id, exp, sig] = partes;
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^\d+$/.test(exp)) return { ok: false, motivo: "invalido" };
  const certo = Buffer.from(assinar(segredo, `${PREFIXO}.${id}.${exp}`));
  const dado = Buffer.from(sig);
  if (certo.length !== dado.length || !timingSafeEqual(certo, dado)) return { ok: false, motivo: "invalido" };
  if (Number(exp) * 1000 < agoraMs) return { ok: false, motivo: "expirado" };
  return { ok: true, clienteId: id };
}

export function segredoQr() {
  const s = process.env.CARTAO_QR_SEGREDO;
  if (!s || s.length < 32) throw new Error("CARTAO_QR_SEGREDO em falta (mínimo 32 caracteres)");
  return s;
}
