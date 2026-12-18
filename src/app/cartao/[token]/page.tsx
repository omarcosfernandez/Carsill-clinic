import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { PaginaSimples } from "@/components/cartao/Simples";
import { Cartao } from "@/components/cartao/Cartao";

// O link é o cartão: não indexar e não o enviar a outros sites como "referrer".
// O manifesto (ícone no ecrã principal) é posto pelo próprio cartão, porque depende do link.
export const metadata: Metadata = {
  title: "O meu cartão · Carsill",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  appleWebApp: { capable: true, title: "Carsill", statusBarStyle: "default" },
  icons: { apple: "/cartao/icone-180.png" },
};

export const viewport: Viewport = { themeColor: "#F2EDE9" };

export default function PaginaCartao() {
  return (
    <PaginaSimples>
      <Suspense fallback={<p className="text-tinta-suave">A abrir o cartão…</p>}>
        <Cartao />
      </Suspense>
    </PaginaSimples>
  );
}
