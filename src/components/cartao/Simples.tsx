import Link from "next/link";
import { Simbolo } from "@/components/Marca";

// Moldura leve para as páginas do cartão (telemóvel primeiro).
export function PaginaSimples({ children, largura = "max-w-md" }: { children: React.ReactNode; largura?: string }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-ouro/20">
        <div className={`mx-auto flex ${largura} items-center justify-between px-6 py-4`}>
          <Link href="/" className="flex items-center gap-3" aria-label="Carsill Clinic, início">
            <Simbolo className="h-7 w-auto" />
            <span className="font-serif text-2xl font-light tracking-wide texto-ouro">Carsill</span>
          </Link>
          <span className="rotulo text-tinta-suave">Cartão de cliente</span>
        </div>
      </header>
      <main className={`mx-auto ${largura} px-6 py-10`}>{children}</main>
      <footer className={`mx-auto ${largura} px-6 pb-10 text-xs leading-relaxed text-tinta-suave`}>
        <Link href="/regras-cartao" className="underline">Regras do cartão</Link>
        {" · "}
        <Link href="/privacidade" className="underline">Privacidade</Link>
        {" · "}
        Av. Estados Unidos da América, 48B, Lisboa
      </footer>
    </div>
  );
}
