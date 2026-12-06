import type { Metadata } from "next";
import { Cormorant_Garamond, Montserrat } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
});
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], weight: ["300", "400", "500"] });

export const metadata: Metadata = {
  title: "Carsill Clinic · Estética, unhas e bem-estar",
  description: "Esteticista em Lisboa com 17 anos de experiência. Unhas de gel com naturalidade, tratamentos faciais e corporais. Marque pelo WhatsApp.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-PT" className={`${cormorant.variable} ${montserrat.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
