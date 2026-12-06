import type { Metadata } from "next";
import { Painel } from "@/components/Painel";

export const metadata: Metadata = {
  title: "Painel · Carsill Clinic",
  robots: { index: false, follow: false },
};

export default function PaginaPainel() {
  return <Painel />;
}
