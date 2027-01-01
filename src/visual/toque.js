// Sobrancelha e massagem: canvas 2D, sem bibliotecas. Param sozinhos quando nada mexe.
const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
let sem = 7; const al = () => ((sem = (sem * 16807) % 2147483647) - 1) / 2147483646;
const mistura = (h, k, t) => { const p = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)); const a = p(h), b = p(k); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join()})`; };
function tela(cv, desenha) {
  const c = cv.getContext("2d"); let q = 0, vis = true, W = 0, H = 0;
  const pedir = () => { if (!q && vis) q = requestAnimationFrame((t) => { q = 0; if (desenha(c, W, H, t)) pedir(); }); };
  const ro = new ResizeObserver(() => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); pedir(); });
  const io = new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis) pedir(); });
  ro.observe(cv); io.observe(cv);
  pedir.parar = () => { vis = false; cancelAnimationFrame(q); ro.disconnect(); io.disconnect(); };
  return pedir;
}

export function criarSobrancelha(cv, corPele) {
  // Espinha da sobrancelha em unidades 1000 x 620: x, y, meia largura, ângulo natural, ângulo laminado
  const E = [[150, 262, 34, -1.45, -1.5], [240, 238, 43, -1.05, -1.3], [370, 198, 42, -0.72, -1.05], [510, 158, 38, -0.5, -0.82], [640, 136, 31, -0.28, -0.55], [760, 150, 20, 0.12, -0.05], [850, 188, 10, 0.42, 0.34], [905, 226, 3, 0.62, 0.6]];
  const em = (t) => { const f = t * (E.length - 1), i = Math.min(E.length - 2, f | 0), k = f - i; return E[i].map((v, j) => v + (E[i + 1][j] - v) * k); };
  const pelos = [];
  for (let i = 0; i < 620; i++) {
    const t = al() ** 0.93, s = al() * 2 - 1, [x, y, w, an, la] = em(t);
    if (al() < 0.3 && Math.sin(t * 21 + s * 2.5) > 0.45) continue; // pequenas falhas naturais
    const a = an + (al() - 0.5) * 1.05;
    pelos.push({ x: x + (al() - 0.5) * 12, y: y + s * w + 12, a, na: a, la: la + (al() - 0.5) * 0.16 + s * 0.12, l: (34 + al() * 26) * (1 - t * 0.42), g: 1.3 + al() * 1.5, v: 0 });
  }
  for (let i = 0; i < 74; i++) { // pelos a mais, fora da forma
    const t = al(), [x, y, w] = em(t), cima = al() < 0.35;
    pelos.push({ fora: true, x: x + (al() - 0.5) * 60, y: y + (cima ? -(w + 12 + al() * 22) : w + 26 + al() * 52), a: al() * 1.6 - 1.1, l: 13 + al() * 15, g: 1 + al() * 0.7, v: 0, q: 0, na: 0 });
  }
  let trat = {}, henna = 0; const p = { x: 0, y: 0, on: false };
  const pedir = tela(cv, (c, W, H) => {
    const k = W / 1000; let mexe = false; const pele = corPele();
    const chega = (a, b, f) => { const d = b - a; if (Math.abs(d) < 0.004) return b; mexe = true; return a + d * (reduz ? 1 : f); };
    c.clearRect(0, 0, W, H); c.save(); c.scale(k, k); c.lineCap = "round";
    // relevo: arcada, pálpebra e linha de pestanas
    const luz = c.createRadialGradient(560, 270, 20, 540, 300, 310); luz.addColorStop(0, "rgba(255,246,236,.42)"); luz.addColorStop(1, "rgba(255,246,236,0)"); c.fillStyle = luz; c.fillRect(0, 0, 1000, 620);
    const curva = () => { c.beginPath(); c.moveTo(225, 455); c.bezierCurveTo(330, 540, 640, 570, 835, 425); };
    const som = mistura(pele, "#4a1d12", 0.55);
    const pal = c.createLinearGradient(0, 325, 0, 440); pal.addColorStop(0, som); pal.addColorStop(1, "rgba(120,60,40,0)"); c.save(); c.globalAlpha = 0.34; c.fillStyle = pal; c.beginPath(); c.moveTo(232, 412); c.bezierCurveTo(340, 316, 620, 296, 838, 384); c.lineTo(835, 425); c.bezierCurveTo(640, 570, 330, 540, 225, 455); c.fill(); c.restore();
    c.strokeStyle = som; c.globalAlpha = 0.55; c.lineWidth = 2; c.beginPath(); c.moveTo(232, 412); c.bezierCurveTo(340, 316, 620, 296, 838, 384); c.stroke();
    c.globalAlpha = 1; c.strokeStyle = "#23140e"; c.lineWidth = 5; curva(); c.stroke();
    for (let i = 0; i < 46; i++) { const t = 0.04 + (i / 45) * 0.95, u = 1 - t, x = u ** 3 * 225 + 3 * u * u * t * 330 + 3 * u * t * t * 640 + t ** 3 * 835, y = u ** 3 * 455 + 3 * u * u * t * 540 + 3 * u * t * t * 570 + t ** 3 * 425, l = 34 + 34 * Math.sin(t * 2.6) + (i % 3) * 5, dx = (t - 0.42) * 62; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + dx * 0.35, y + l * 0.72, x + dx, y + l * 0.86); c.stroke(); }
    // henna: tinge a pele por baixo
    henna = chega(henna, trat.henna ? 1 : 0, 0.07);
    if (henna > 0.01) { c.strokeStyle = "#4a2a1c"; c.fillStyle = "#4a2a1c"; for (const [g, a] of [[1.12, 0.16], [0.92, 0.26], [0.7, 0.26]]) { c.globalAlpha = a * henna; c.beginPath(); for (let i = 0; i <= 30; i++) { const [x, y, w] = em(i / 30); c.lineTo(x, y - w * g); } for (let i = 30; i >= 0; i--) { const [x, y, w] = em(i / 30); c.lineTo(x, y + w * g + 4); } c.fill(); } c.globalAlpha = 1; }
    const tom = mistura("#4c2f20", "#1f110b", 0.25 + henna * 0.75);
    c.strokeStyle = tom;
    for (const h of pelos) {
      let y = h.y, al_ = 1;
      if (h.fora) { h.q = chega(h.q, trat.design ? 1 : 0, 0.05 + h.g * 0.03); if (h.q > 0.985) continue; y += h.q * h.q * 210; al_ = 1 - h.q; }
      else if (trat.laminar) h.a = chega(h.a, h.la, 0.09);
      const l = h.l * (trat.laminar && !h.fora ? 1.12 : 1), cs = Math.cos(h.a), sn = Math.sin(h.a), dob = h.fora ? 0.1 : 0.22;
      c.globalAlpha = al_ * 0.9; c.lineWidth = h.g; c.beginPath(); c.moveTo(h.x, y); c.quadraticCurveTo(h.x + (cs * 0.5 + sn * dob) * l, y + (sn * 0.5 - cs * dob) * l, h.x + cs * l, y + sn * l); c.stroke();
    }
    c.restore(); return mexe;
  });
  cv.addEventListener("pointermove", (ev) => {
    const r = cv.getBoundingClientRect(), k = r.width / 1000, x = (ev.clientX - r.left) / k, y = (ev.clientY - r.top) / k, dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
    if (p.on && d > 1.5 && d < 260) {
      const a = Math.atan2(dy, dx), raio = 62;
      for (const h of pelos) { if (h.fora) continue; const m = Math.hypot(h.x - x, h.y - 14 - y); if (m > raio) continue; let q = a - h.a; q = Math.atan2(Math.sin(q), Math.cos(q)); h.a += q * 0.34 * (1 - m / raio) * Math.min(1, d / 12); }
      pedir();
    }
    p.x = x; p.y = y; p.on = true;
  });
  cv.addEventListener("pointerleave", () => (p.on = false));
  return {
    tratar(t) { if (trat.laminar && !t.laminar) pelos.forEach((h) => { if (!h.fora) h.a = h.na; }); trat = t; pedir(); },
    pele: pedir,
    parar: pedir.parar,
  };
}

export function criarMassagem(cv, inicial = "relaxante") {
  const GX = 72, GY = 26, N = GX * GY; let a = new Float32Array(N), v = new Float32Array(N); const no_ = new Float32Array(N);
  const MODOS = { drenagem: { vel: 0.1, am: 0.93, f: 0.55, raio: 3, passo: 2600 }, relaxante: { vel: 0.17, am: 0.975, f: 0.75, raio: 5.5, passo: 3400 }, modeladora: { vel: 0.3, am: 0.94, f: 1.5, raio: 2.4, passo: 900 } };
  let m = MODOS[inicial], nome = inicial, demo = -1; const p = { x: 0, y: 0, on: false };
  const tensa = () => { for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const x = i / GX, y = j / GY; no_[j * GX + i] = [[0.2, 0.3, 0.07], [0.43, 0.34, 0.06], [0.66, 0.24, 0.08]].reduce((s, [cx, cy, r]) => s + Math.exp(-((x - cx) ** 2 + ((y - cy) * 0.6) ** 2) / (r * r)), 0); } };
  tensa();
  const toca = (gx, gy, f) => { const R = m.raio; for (let j = Math.max(0, (gy - R * 2) | 0); j < Math.min(GY, gy + R * 2); j++) for (let i = Math.max(0, (gx - R * 2) | 0); i < Math.min(GX, gx + R * 2); i++) { const g = Math.exp(-((i - gx) ** 2 + ((j - gy) * 1.3) ** 2) / (R * R)); v[j * GX + i] += g * f; no_[j * GX + i] *= 1 - g * 0.09 * Math.min(1, Math.abs(f) * 2); } };
  const mont = (x) => 0.62 * Math.exp(-(((x - 0.2) / 0.105) ** 2)) + 0.25 * Math.exp(-(((x - 0.4) / 0.13) ** 2)) + 0.96 * Math.exp(-(((x - 0.655) / 0.125) ** 2)) + 0.34 * Math.exp(-(((x - 0.88) / 0.14) ** 2)) + 0.13 * Math.exp(-(((x - 0.045) / 0.05) ** 2));
  const pedir = tela(cv, (c, W, H, agora) => {
    if (demo >= 0) {
      const t = agora - demo;
      if (t > 5200 || reduz) demo = -1; else {
        const f = (t % m.passo) / m.passo, ida = nome === "drenagem" ? 0.8 - f * 0.65 : nome === "relaxante" ? 0.5 - 0.36 * Math.cos((t / m.passo) * Math.PI) : 0.655 + 0.09 * Math.sin((t / m.passo) * 6.28);
        toca(ida * GX, (nome === "modeladora" ? 0.25 + 0.12 * Math.cos((t / m.passo) * 6.28) : 0.3) * GY, m.f * 0.34 * (nome === "drenagem" ? Math.sin(f * Math.PI) : 1));
      }
    }
    let en = 0;
    for (let j = 1; j < GY - 1; j++) for (let i = 1; i < GX - 1; i++) { const q = j * GX + i, l = (a[q - 1] + a[q + 1] + a[q - GX] + a[q + GX]) / 4 - a[q]; v[q] = (v[q] + l * m.vel * 2 - a[q] * 0.012) * m.am; }
    for (let q = 0; q < N; q++) { a[q] = Math.max(-9, Math.min(9, a[q] + v[q])); en = Math.max(en, Math.abs(a[q]), Math.abs(v[q])); }
    c.clearRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#a8733f"); g.addColorStop(0.35, "#e6c391"); g.addColorStop(0.7, "#c8955a"); g.addColorStop(1, "#8f5f30"); c.strokeStyle = g;
    const L = W < 700 ? 30 : 44, P = W < 700 ? 90 : 150;
    for (let k = 0; k < L; k++) {
      const f = k / (L - 1), oc = (1 - f) ** 1.25; c.lineWidth = 0.8 + 1.1 * (1 - f); c.globalAlpha = 0.95 - 0.6 * f; c.beginPath();
      for (let i = 0; i <= P; i++) {
        const x = i / P, gx = x * (GX - 1), gy = f * (GY - 1), ix = Math.min(GX - 2, gx | 0), iy = Math.min(GY - 2, gy | 0), fx = gx - ix, fy = gy - iy, q = iy * GX + ix;
        const bi = (z) => (z[q] * (1 - fx) + z[q + 1] * fx) * (1 - fy) + (z[q + GX] * (1 - fx) + z[q + GX + 1] * fx) * fy;
        const y = H * (0.6 + 0.4 * f) - mont(x) * H * 0.56 * oc + bi(a) * H * 0.02 + bi(no_) * Math.sin(i * 1.9 + k * 2.3) * Math.sin(i * 0.7 + k) * H * 0.017 + Math.sin(x * 9 + k * 0.35) * H * 0.004;
        if (i) c.lineTo(x * W, y); else c.moveTo(0, y);
      }
      c.stroke();
    }
    c.globalAlpha = 1; return demo >= 0 || en > 0.02;
  });
  cv.addEventListener("pointermove", (ev) => {
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height; demo = -1;
    // do ecrã para a linha: inverte a altura do corpo
    let f = 0, md = 9; for (let i = 0; i <= 24; i++) { const t = i / 24, d = Math.abs(0.6 + 0.4 * t - mont(x) * 0.56 * (1 - t) ** 1.25 - y); if (d < md) { md = d; f = t; } }
    if (p.on && md < 0.12) { toca(x * GX, f * GY, m.f * Math.min(1, Math.hypot(x - p.x, y - p.y) * 26)); pedir(); }
    p.x = x; p.y = y; p.on = true;
  });
  cv.addEventListener("pointerleave", () => (p.on = false));
  const api = { modo(n) { if (n === nome && demo >= 0) return; if (n !== nome) tensa(); nome = n; m = MODOS[n]; demo = performance.now(); pedir(); }, parar() { io.disconnect(); pedir.parar(); } };
  const io = new IntersectionObserver((e) => { if (e[0].intersectionRatio > 0.5) { io.disconnect(); demo = -1; api.modo(nome); } }, { threshold: 0.51 });
  io.observe(cv);
  return api;
}
