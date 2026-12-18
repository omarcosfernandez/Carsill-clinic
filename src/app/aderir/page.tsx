import type { Metadata } from "next";
import { Suspense } from "react";
import { PaginaSimples } from "@/components/cartao/Simples";
import { Aderir } from "@/components/cartao/Aderir";

export const metadata: Metadata = {
  title: "Cartão de cliente · Carsill Clinic",
  description: "Junte selos a cada visita à Carsill Clinic e troque-os por um mimo.",
};

export default function PaginaAderir() {
  return (
    <PaginaSimples>
      <Suspense>
        <Aderir />
      </Suspense>
    </PaginaSimples>
  );
}
