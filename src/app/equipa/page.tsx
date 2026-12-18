import type { Metadata, Viewport } from "next";
import { Equipa } from "@/components/cartao/Equipa";

export const metadata: Metadata = {
  title: "Equipa · Cartão Carsill",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#F2EDE9" };

export default function PaginaEquipa() {
  return <Equipa />;
}
