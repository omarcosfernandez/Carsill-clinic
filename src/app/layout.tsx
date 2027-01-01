import type { Metadata } from "next";
import { Cormorant_Garamond, Montserrat } from "next/font/google";
import { SITE } from "@/lib/contactos";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  display: "swap",
  style: ["normal", "italic"],
});
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["300", "400", "500"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  openGraph: { type: "website", locale: "pt_PT", siteName: "Carsill Clinic" },
  twitter: { card: "summary_large_image" },
  title: "Carsill Clinic · Estética, unhas e bem-estar",
  description: "Esteticista em Lisboa com 17 anos de experiência. Unhas de gel com naturalidade, tratamentos faciais e corporais. Prove as unhas no site, veja os preços e marque por WhatsApp.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-PT" className={`${cormorant.variable} ${montserrat.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
