import Link from "next/link";
import { BotaoMarcar } from "@/components/Reserva";
import { Simbolo } from "@/components/Marca";

// Contactos da clínica.
const INSTAGRAM = "https://www.instagram.com/carsillclinic_/";
const WHATSAPP = "https://wa.me/message/FVJXJO2U6T2VD1";
const MAPA = "https://www.google.com/maps/search/?api=1&query=Av.+Estados+Unidos+da+Am%C3%A9rica+48B,+1700-165+Lisboa";

export function Cabecalho() {
  return (
      <header className="sticky top-0 z-40 border-b border-ouro/20 bg-creme/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3" aria-label="Carsill Clinic, início">
            <Simbolo className="h-7 w-auto" />
            <span className="font-serif text-2xl font-light tracking-wide texto-ouro">Carsill</span>
          </Link>
          <nav className="hidden gap-9 md:flex">
            {[["Tratamentos", "/tratamentos"], ["Preços", "/#precos"], ["Cartão", "/#cartao"], ["A clínica", "/#clinica"], ["Contacto", "#contacto"]].map(([t, h]) => (
              <a key={h} href={h} className="sublinha rotulo text-tinta-suave hover:text-tinta">{t}</a>
            ))}
          </nav>
          <BotaoMarcar className="btn btn-cheio !px-5 !py-3" />
        </div>
      </header>
  );
}

export function Rodape() {
  return (
    <>
      <footer id="contacto" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <p className="font-serif text-3xl font-light texto-ouro">Carsill</p>
            <p className="rotulo mt-1 text-tinta-suave">Clinic</p>
          </div>
          <div className="text-sm leading-loose text-tinta-suave">
            <p className="rotulo mb-2 text-tinta">Horário</p>
            <p>Segunda a sábado, 8h às 19h</p>
            <p className="rotulo mb-2 mt-6 text-tinta">Morada</p>
            <a href={MAPA} target="_blank" rel="noopener noreferrer" className="hover:text-tinta">
              Av. Estados Unidos da América, 48B
              <br />
              1700-165 Lisboa
            </a>
          </div>
          <div className="text-sm leading-loose text-tinta-suave">
            <p className="rotulo mb-2 text-tinta">Contacto</p>
            <p><a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="hover:text-tinta">WhatsApp 937 056 188</a></p>
            <p><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="hover:text-tinta">@carsillclinic_</a></p>
          </div>
        </div>
        <p className="mt-16 flex flex-wrap gap-x-6 gap-y-2 text-xs text-tinta-suave">
          <span>© 2026 Carsill Clinic</span>
          <Link href="/aderir" className="hover:text-tinta">Cartão de cliente</Link>
          <Link href="/privacidade" className="hover:text-tinta">Privacidade</Link>
        </p>
      </footer>

      <a
        href={WHATSAPP}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar connosco por WhatsApp"
        className="fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105"
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
          <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.05-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.79-1.31l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.01c0-5.2 4.23-9.43 9.43-9.43a9.4 9.4 0 0 1 9.42 9.44c0 5.2-4.23 9.43-9.43 9.43m8.02-17.45A11.27 11.27 0 0 0 12.05.75C5.8.75.7 5.84.7 12.1c0 2 .52 3.95 1.52 5.67L.6 23.25l5.6-1.47a11.3 11.3 0 0 0 5.85 1.49c6.25 0 11.34-5.09 11.34-11.35 0-3.03-1.18-5.88-3.32-8.02" />
        </svg>
      </a>
    </>
  );
}
