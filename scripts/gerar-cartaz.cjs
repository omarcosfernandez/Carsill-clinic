// Gera o PDF A5 do balcão a partir da página /balcao.
// Uso: com o site a correr (npm run dev), npm run cartaz  →  cartaz-balcao-a5.pdf
// O QR aponta para NEXT_PUBLIC_SITE_URL/aderir (por omissão https://carsill.vercel.app/aderir).
const { chromium } = require("playwright"); // npx playwright install chromium, se ainda não tiver

(async () => {
const base = process.env.BASE_URL ?? "http://localhost:3000";
const b = await chromium.launch();
const p = await b.newPage();
await p.goto(`${base}/balcao`, { waitUntil: "networkidle" });
await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: "cartaz-balcao-a5.pdf", format: "A5", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
await b.close();
console.log("cartaz-balcao-a5.pdf criado");
})();
