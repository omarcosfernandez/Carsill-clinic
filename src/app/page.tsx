import { preco } from "@/data/catalogo";
import { obterCatalogo } from "@/lib/catalogo-servidor";
import { BotaoMarcar, ReservaProvider } from "@/components/Reserva";
import { Logo, Simbolo } from "@/components/Marca";

// Contactos provisórios: substituir pelos reais.
const INSTAGRAM = "https://www.instagram.com/carsillclinic_/";
const WHATSAPP = "https://wa.me/";
const MAPA = "https://www.google.com/maps/search/?api=1&query=Av.+Estados+Unidos+da+Am%C3%A9rica+48B,+1700-165+Lisboa";

export default async function Home() {
  const catalogo = await obterCatalogo();

  return (
    <ReservaProvider catalogo={catalogo}>
      <header className="sticky top-0 z-40 border-b border-ouro/20 bg-creme/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a href="#" className="flex items-center gap-3" aria-label="Carsill Clinic, início">
            <Simbolo className="h-7 w-auto" />
            <span className="font-serif text-2xl font-light tracking-wide texto-ouro">Carsill</span>
          </a>
          <nav className="hidden gap-10 md:flex">
            {[["Tratamentos", "#tratamentos"], ["A clínica", "#clinica"], ["Contacto", "#contacto"]].map(([t, h]) => (
              <a key={h} href={h} className="rotulo text-tinta-suave hover:text-tinta">{t}</a>
            ))}
          </nav>
          <BotaoMarcar className="btn btn-cheio !px-5 !py-3" />
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-24 pt-16 md:grid-cols-[1.1fr_1fr] md:pt-24">
          <div className="surgir">
            <p className="rotulo text-ouro-escuro">Estética · Unhas · Bem-estar</p>
            <h1 className="mt-6 font-serif text-5xl font-light leading-[1.05] md:text-7xl">
              Cuidado que se <em className="texto-ouro">sente</em> na pele.
            </h1>
            <p className="mt-8 max-w-md leading-relaxed text-tinta-suave">
              Tratamentos de rosto, corpo e unhas num espaço calmo, com atenção individual do início ao fim.
              Escolha o tratamento e o horário em menos de um minuto.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <BotaoMarcar>Marcar tratamento</BotaoMarcar>
              <a href="#tratamentos" className="btn btn-linha">Ver preços</a>
            </div>
          </div>
          <div className="relative mx-auto w-64 md:w-80">
            <div className="absolute inset-0 -z-10 scale-125 rounded-full bg-creme-escuro" />
            <Logo className="py-10 text-[11px] md:text-[13px]" />
          </div>
        </section>

        {/* Tratamentos */}
        <section id="tratamentos" className="scroll-mt-20 border-t border-ouro/20 bg-creme-escuro/50">
          <div className="mx-auto max-w-6xl px-6 py-24">
            <p className="rotulo text-ouro-escuro">Tratamentos e preços</p>
            <h2 className="mt-4 font-serif text-4xl font-light md:text-5xl">Escolha o seu momento</h2>

            <div className="mt-16 grid gap-16 lg:grid-cols-3 lg:gap-12">
              {catalogo.map((cat) => (
                <div key={cat.id}>
                  <h3 className="border-b border-ouro/40 pb-3 font-serif text-3xl font-light texto-ouro">{cat.nome}</h3>
                  <ul>
                    {cat.servicos.map((s) => (
                      <li key={s.id} className="group flex items-baseline justify-between gap-4 border-b border-ouro/15 py-3">
                        <div>
                          <p className="text-[0.95rem]">{s.nome}</p>
                          <p className="text-xs text-tinta-suave">
                            {s.reservavel === false ? "Extra, adicionado na marcação" : `${s.duracaoMin} min`}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-baseline gap-4">
                          <span className="text-sm">{preco(s)}</span>
                          {s.reservavel !== false && (
                            <BotaoMarcar servicoId={s.id} className="rotulo text-ouro-escuro opacity-100 transition hover:text-tinta md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100">
                              Marcar
                            </BotaoMarcar>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section id="clinica" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-24">
          <p className="rotulo text-ouro-escuro">A clínica</p>
          <h2 className="mt-4 max-w-2xl font-serif text-4xl font-light md:text-5xl">Uma profissional, toda a atenção para si.</h2>
          <div className="mt-16 grid gap-12 md:grid-cols-3">
            {[
              ["01", "Marque online", "Escolha tratamento, dia e hora. Sem chamadas nem esperas."],
              ["02", "Horário garantido", "A marcação fica confirmada na hora, sem trocas de mensagens."],
              ["03", "Venha relaxar", "Atendimento individual, sem pressa, do primeiro ao último minuto."],
            ].map(([n, t, d]) => (
              <div key={n}>
                <span className="font-serif text-5xl font-light texto-ouro">{n}</span>
                <h3 className="mt-4 font-serif text-2xl">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-tinta-suave">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA final */}
        <section className="bg-tinta text-creme">
          <div className="mx-auto flex max-w-6xl flex-col items-center px-6 py-24 text-center">
            <Simbolo className="h-14 w-auto" />
            <h2 className="mt-8 font-serif text-4xl font-light md:text-5xl">Reserve o seu momento.</h2>
            <BotaoMarcar className="btn mt-10 bg-ouro text-tinta hover:bg-ouro-claro">Marcar agora</BotaoMarcar>
          </div>
        </section>
      </main>

      <footer id="contacto" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-16">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <p className="font-serif text-3xl font-light texto-ouro">Carsill</p>
            <p className="rotulo mt-1 text-tinta-suave">Clinic</p>
          </div>
          <div className="text-sm leading-loose text-tinta-suave">
            <p className="rotulo mb-2 text-tinta">Horário</p>
            <p>Segunda a sábado, 10h às 19h</p>
            <p className="rotulo mb-2 mt-6 text-tinta">Morada</p>
            <a href={MAPA} target="_blank" rel="noopener noreferrer" className="hover:text-tinta">
              Av. Estados Unidos da América, 48B
              <br />
              1700-165 Lisboa
            </a>
          </div>
          <div className="text-sm leading-loose text-tinta-suave">
            <p className="rotulo mb-2 text-tinta">Contacto</p>
            <p><a href={WHATSAPP} className="hover:text-tinta">WhatsApp</a></p>
            <p><a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="hover:text-tinta">@carsillclinic_</a></p>
          </div>
        </div>
        <p className="mt-16 text-xs text-tinta-suave">© 2026 Carsill Clinic</p>
      </footer>
    </ReservaProvider>
  );
}
