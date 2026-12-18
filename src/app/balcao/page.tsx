import type { Metadata } from "next";
import QRCode from "qrcode";
import { cacheLife } from "next/cache";
import { Simbolo } from "@/components/Marca";
import { linkAderir } from "@/lib/cartao";

// Cartaz A5 para o balcão. Para gerar o PDF: npm run cartaz (ver README).
export const metadata: Metadata = { title: "Cartaz do balcão · Carsill", robots: { index: false, follow: false } };

async function qrAdesao() {
  "use cache";
  cacheLife("days");
  return QRCode.toString(linkAderir(), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#2B2420", light: "#00000000" } });
}

export default async function Balcao() {
  const svg = await qrAdesao();
  return (
    <>
      <style>{`@page { size: A5; margin: 0 } @media print { html, body { background: #F2EDE9 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact } }`}</style>
      <div className="mx-auto flex h-[210mm] w-[148mm] flex-col items-center justify-between bg-creme px-[14mm] py-[12mm] text-center">
        {/* Sem o dourado em degradê do site: na impressão para PDF esse efeito deixa riscos à volta do texto */}
        <div className="flex flex-col items-center">
          <Simbolo className="w-[18mm]" />
          <span className="mt-[2mm] font-serif text-[22pt] font-light leading-none text-ouro-escuro">Carsill</span>
          <span className="mt-[1.5mm] text-[6pt] tracking-[0.55em] text-ouro-escuro">CLINIC</span>
        </div>
        <div>
          <p className="rotulo text-ouro-escuro">Cartão de cliente</p>
          <h1 className="mt-2 font-serif text-[30pt] font-light leading-tight">Junte selos.<br />Ganhe um mimo.</h1>
        </div>
        <div className="flex flex-col items-center">
          <div className="h-[52mm] w-[52mm] [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="mt-3 text-[9pt] text-tinta-suave">Aponte a câmara do telemóvel ao código</p>
        </div>
        <ul className="w-full space-y-[2mm] border-y border-ouro/40 py-[4mm] text-[9.5pt] leading-snug">
          <li>1 selo por cada 10 € · 1 selo de boas-vindas</li>
          <li>Aos 15 selos, escolha um serviço até 15 €</li>
          <li>Traga uma amiga: ganha 2 selos</li>
          <li>No mês de aniversário, os selos contam a dobrar</li>
        </ul>
        <p className="text-[7.5pt] leading-relaxed text-tinta-suave">
          Selos válidos 12 meses. O prémio não se troca por dinheiro. Regras completas em carsill.vercel.app/regras-cartao
          <br />Av. Estados Unidos da América, 48B, Lisboa · WhatsApp 937 056 188
        </p>
      </div>
    </>
  );
}
