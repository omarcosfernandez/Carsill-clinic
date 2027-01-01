import "@/components/site/site.css";
import Link from "next/link";
import { Palavra, Simbolo } from "@/components/Marca";
import { BotaoVisita } from "@/components/site/Marcacao";
import { Menu } from "@/components/site/Menu";
import { INSTAGRAM, LIVRO_RECLAMACOES, MAPA, WHATSAPP } from "@/lib/contactos";

const MENU = [["Unhas", "/#unhas"], ["Sobrancelhas", "/#sobrancelhas"], ["Corpo", "/#corpo"], ["Preços", "/#precos"], ["Tratamentos", "/tratamentos"], ["Contacto", "#contacto"]];

export function Cabecalho() {
  return (
    <header className="topo">
      <a className="saltar" href="#conteudo">Saltar para o conteúdo</a>
      <Link className="marca" href="/" aria-label="Carsill Clinic, início"><Simbolo traco={13} /><Palavra /></Link>
      <nav aria-label="Principal">{MENU.map(([t, h]) => <Link key={h} href={h}>{t}</Link>)}</nav>
      <BotaoVisita />
      <button type="button" className="hamburguer" popoverTarget="menu" aria-label="Menu">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h18M3 16h18" /></svg>
      </button>
      <Menu>
        <nav aria-label="Menu">{MENU.map(([t, h]) => <Link key={h} href={h}>{t}</Link>)}</nav>
      </Menu>
    </header>
  );
}

const fora = { target: "_blank", rel: "noopener noreferrer" };
export function Rodape() {
  return (
    <footer id="contacto" className="rodape">
      <Simbolo />
      <h2>Av. Estados Unidos da América, 48B, Lisboa</h2>
      <p>Segunda a sábado, das 8h às 19h</p>
      <p className="ligacoes">
        <a href={WHATSAPP} {...fora}>WhatsApp 937 056 188</a>
        <a href={INSTAGRAM} {...fora}>Instagram @carsillclinic_</a>
        <a href={MAPA} {...fora}>Ver no mapa</a>
      </p>
      <p className="ligacoes menor">
        <span>© Carsill Clinic</span>
        <Link href="/aderir">Cartão de cliente</Link>
        <Link href="/privacidade">Privacidade</Link>
        <a href={LIVRO_RECLAMACOES} {...fora}>Livro de Reclamações</a>
      </p>
    </footer>
  );
}
