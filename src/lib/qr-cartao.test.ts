import { test } from "node:test";
import assert from "node:assert/strict";
import { gerarQr, lerQr } from "./qr-cartao.ts";

const S = "segredo-de-teste-com-mais-de-32-caracteres";
const ID = "3f1c2a9e-0b7d-4c1e-9a55-2d0f6b8e1c44";
const T = Date.UTC(2026, 11, 18, 10, 0, 0);

test("QR acabado de gerar é aceite e devolve a cliente certa", () => {
  const { valor } = gerarQr(S, ID, T);
  assert.deepEqual(lerQr(S, valor, T + 5000), { ok: true, clienteId: ID });
});

test("QR com mais de 1 minuto é recusado (fotografia antiga)", () => {
  const { valor } = gerarQr(S, ID, T);
  assert.deepEqual(lerQr(S, valor, T + 61_000), { ok: false, motivo: "expirado" });
});

test("QR com outra cliente ou outra validade é recusado (falsificado)", () => {
  const { valor } = gerarQr(S, ID, T);
  const [p, , exp, sig] = valor.split(".");
  assert.equal(lerQr(S, [p, "00000000-0000-0000-0000-000000000000", exp, sig].join("."), T).ok, false);
  assert.equal(lerQr(S, [p, ID, String(Number(exp) + 3600), sig].join("."), T).ok, false);
});

test("QR assinado com outro segredo é recusado", () => {
  const { valor } = gerarQr("outro-segredo-qualquer-com-32-caracteres!", ID, T);
  assert.deepEqual(lerQr(S, valor, T), { ok: false, motivo: "invalido" });
});

test("texto que não é um cartão é recusado", () => {
  assert.equal(lerQr(S, "https://exemplo.pt", T).ok, false);
});
