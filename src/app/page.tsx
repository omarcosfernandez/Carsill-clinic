import Image from "next/image";
import Link from "next/link";
import { MARCACAO_AUTOMATICA } from "@/lib/agenda";
import { preco } from "@/data/catalogo";
import { obterCatalogo } from "@/lib/catalogo-servidor";
import { BotaoMarcar, ReservaProvider } from "@/components/Reserva";
import { Simbolo } from "@/components/Marca";
import { Cabecalho, Rodape } from "@/components/Moldura";
import { Movimento } from "@/components/Movimento";
import { obterRegras } from "@/lib/cartao-servidor";
import { euros } from "@/components/painel/util";

// Fotos de banco de imagens (Pexels, uso livre) enquanto a clínica não envia as suas.
// Para trocar: substituir o número da foto ou apontar para uma imagem em /public.
const foto = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg`;
const FOTOS = {
  topo: foto(41062012), // mão com manicure nude
  gelA: foto(36207029), // nail art com folha de ouro
  gelB: foto(17280274), // manicure nude com brilho
  clinica: foto(34220297), // sala de tratamento
};
const FOTO_CATEGORIA: Record<string, { src: string; alt: string }> = {
  unhas: { src: foto(19239100), alt: "Manicure em curso, com lima de unhas" },
  faciais: { src: foto(33580445), alt: "Esteticista a desenhar as sobrancelhas de uma cliente" },
  corporais: { src: foto(35546242), alt: "Sala de massagem com luz suave" },
};
const GEL = ["manutencao-gel", "reposicao-gel", "primeira-aplicacao-gel", "extensao-gel", "manicure-blindagem"];

export default async function Home() {
  const [catalogo, { regras }] = await Promise.all([obterCatalogo(), obterRegras()]);
  const selosPremio = regras?.selos_premio ?? 15;
  const porSelo = euros(regras?.euros_por_selo_cents ?? 1000);
  const selosAmiga = regras?.selos_indicacao ?? 2;
  const todos = catalogo.flatMap((c) => c.servicos);
  const gel = GEL.map((id) => todos.find((s) => s.id === id || s.slug === id)).filter((s) => s !== undefined);
  const desde = todos.filter((s) => s.precoCents != null && s.reservavel !== false).reduce((m, s) => Math.min(m, s.precoCents!), Infinity);

  return (
    <ReservaProvider catalogo={catalogo}>
      <Cabecalho />
      <Movimento>
        <main>
          {/* Topo */}
          <section className="mx-auto grid max-w-6xl items-end gap-12 px-6 pb-16 pt-12 md:min-h-[calc(100svh-4.5rem)] md:grid-cols-[1.05fr_0.95fr] md:gap-16 md:pt-16">
            <div className="md:pb-10">
              <p data-entrada className="rotulo text-ouro-escuro">17 anos de experiência · Lisboa</p>
              <h1 data-entrada className="mt-6 font-serif text-[clamp(3.2rem,8vw,7rem)] font-light leading-[0.98] tracking-[-0.01em]">
                Cuidado que se <em className="texto-ouro">sente</em> na pele.
              </h1>
              <p data-entrada className="mt-8 max-w-md text-[1.02rem] leading-relaxed text-tinta-suave">
                Estética para mulheres que querem resultados reais. Especialista em unhas de gel com naturalidade, tratamentos de rosto
                e corpo, com atenção individual do início ao fim.
              </p>
              <div data-entrada className="mt-10 flex flex-wrap gap-3">
                <BotaoMarcar className="btn btn-cheio">Marcar tratamento</BotaoMarcar>
                <a href="#precos" className="btn btn-linha">Ver preços</a>
              </div>
              <dl data-entrada className="mt-14 grid max-w-lg grid-cols-3 gap-6 border-t border-ouro/30 pt-6">
                <div>
                  <dt className="text-xs text-tinta-suave">Horário</dt>
                  <dd className="mt-1 font-serif text-xl">Seg. a sáb.<br />8h às 19h</dd>
                </div>
                <div>
                  <dt className="text-xs text-tinta-suave">Tratamentos</dt>
                  <dd className="mt-1 font-serif text-xl">Desde {Number.isFinite(desde) ? `${desde / 100} €` : "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-tinta-suave">Onde</dt>
                  <dd className="mt-1 font-serif text-xl">Av. EUA,<br />Lisboa</dd>
                </div>
              </dl>
            </div>

            <div className="relative mx-auto w-full max-w-md md:max-w-none">
              <div aria-hidden="true" className="absolute -right-3 -top-3 bottom-3 left-3 rounded-t-full border border-ouro/50" />
              <div data-entrada-foto className="relative aspect-[3/4] overflow-hidden rounded-t-full bg-creme-escuro md:aspect-auto md:h-[min(78svh,720px)]">
                <Image src={FOTOS.topo} alt="Mão com manicure nude, de unhas cuidadas" fill priority sizes="(max-width: 768px) 90vw, 45vw" className="object-cover object-[50%_40%]" />
              </div>
              <div className="absolute -bottom-6 left-4 flex items-center gap-4 bg-creme px-5 py-4 shadow-[0_18px_40px_-20px_rgba(43,36,32,.45)] md:-left-10">
                <Simbolo className="h-9 w-auto" />
                <div>
                  <p className="text-xs text-tinta-suave">A especialidade da casa</p>
                  <p className="font-serif text-xl leading-tight">Unhas de gel naturais</p>
                </div>
              </div>
            </div>
          </section>

          {/* Especialidade: unhas de gel */}
          <section className="mt-16 bg-tinta text-creme">
            <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 py-24 md:grid-cols-2 md:py-32">
              <div className="relative order-2 h-[440px] md:order-1 md:h-[560px]">
                <div className="absolute left-0 top-0 h-[78%] w-[66%] overflow-hidden" data-revelar>
                  <Image src={FOTOS.gelA} alt="Unhas com nail art em folha de ouro" fill sizes="(max-width: 768px) 60vw, 30vw" className="scale-[1.12] object-cover" data-paralaxe />
                </div>
                <div className="absolute bottom-0 right-0 h-[56%] w-[52%] overflow-hidden border-[6px] border-tinta" data-revelar>
                  <Image src={FOTOS.gelB} alt="Manicure nude com brilho discreto" fill sizes="(max-width: 768px) 50vw, 25vw" className="scale-[1.12] object-cover" data-paralaxe />
                </div>
              </div>
              <div className="order-1 md:order-2">
                <div data-desenhar className="w-14"><Simbolo className="h-auto w-full" /></div>
                <h2 data-revelar className="mt-8 font-serif text-[clamp(2.6rem,5vw,4.2rem)] font-light leading-[1.02]">
                  Unhas de gel <em className="texto-ouro">com naturalidade.</em>
                </h2>
                <p data-revelar className="mt-6 max-w-md leading-relaxed text-creme/75">
                  Unhas finas, fortes e com aspeto natural. Cada aplicação começa pela preparação cuidada da unha e da cutícula: é isso que
                  faz o gel durar sem estragar a unha.
                </p>
                <ul data-revelar className="mt-10 max-w-md divide-y divide-creme/15 border-y border-creme/15">
                  {gel.map((s) => (
                    <li key={s.id} className="flex items-baseline justify-between gap-4 py-3.5">
                      <Link href={`/tratamentos/${s.slug}`} className="underline-offset-4 hover:underline">{s.nome}</Link>
                      <span className="flex items-baseline gap-5">
                        <span className="whitespace-nowrap font-serif text-xl">{preco(s)}</span>
                        <BotaoMarcar servicoId={s.id} className="seta rotulo text-ouro-claro hover:text-creme">Marcar</BotaoMarcar>
                      </span>
                    </li>
                  ))}
                </ul>
                <p data-revelar className="mt-4 text-xs text-creme/60">Francesinha ou nail design: mais 3,50 €, escolhido na marcação.</p>
              </div>
            </div>
          </section>

          {/* Tratamentos e preços */}
          <section id="precos" className="scroll-mt-20">
            <span id="tratamentos" className="block scroll-mt-20" aria-hidden="true" />
            <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p data-revelar className="rotulo text-ouro-escuro">Tratamentos e preços</p>
                  <h2 data-revelar className="mt-4 font-serif text-[clamp(2.4rem,4.6vw,3.8rem)] font-light leading-[1.05]">Escolha o seu momento.</h2>
                </div>
                <p data-revelar className="max-w-sm text-sm leading-relaxed text-tinta-suave">
                  Toque em “Marcar” no tratamento que quer. {MARCACAO_AUTOMATICA ? "Escolhe o dia e a hora logo a seguir." : "Confirmamos o horário consigo por WhatsApp."}
                </p>
              </div>

              <div className="mt-16 grid gap-14 lg:grid-cols-3 lg:gap-10">
                {catalogo.map((cat) => {
                  const f = FOTO_CATEGORIA[cat.id];
                  return (
                    <div key={cat.id} data-revelar>
                      {f && (
                        <div className="relative mb-7 aspect-[4/3] overflow-hidden rounded-t-[160px] bg-creme-escuro">
                          <Image src={f.src} alt={f.alt} fill sizes="(max-width: 1024px) 90vw, 30vw" className="object-cover transition duration-700 hover:scale-[1.04]" />
                        </div>
                      )}
                      <h3 className="border-b border-ouro/40 pb-3 font-serif text-3xl font-light">
                        <Link href={`/tratamentos#${cat.id}`} className="texto-ouro hover:opacity-80">{cat.nome}</Link>
                      </h3>
                      <ul>
                        {cat.servicos.map((s) => (
                          <li key={s.id} className="flex items-baseline justify-between gap-4 border-b border-ouro/15 py-3">
                            <div>
                              <Link href={`/tratamentos/${s.slug}`} className="text-[0.95rem] underline-offset-4 hover:underline">{s.nome}</Link>
                              <p className="text-xs text-tinta-suave">
                                {s.reservavel === false ? "Extra, adicionado na marcação" : `${s.duracaoMin} min`}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-baseline gap-4">
                              <span className="whitespace-nowrap font-serif text-lg">{preco(s)}</span>
                              {s.reservavel !== false && (
                                <BotaoMarcar servicoId={s.id} className="seta rotulo text-ouro-escuro hover:text-tinta">Marcar</BotaoMarcar>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
              <p data-revelar className="mt-12 text-sm text-tinta-suave">
                Quer saber como decorre cada tratamento antes de marcar?{" "}
                <Link href="/tratamentos" className="text-tinta underline underline-offset-4 hover:text-ouro-escuro">Conheça cada tratamento</Link>.
              </p>
            </div>
          </section>

          {/* Cartão de cliente */}
          <section id="cartao" className="scroll-mt-20 border-t border-ouro/20">
            <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 py-24 md:grid-cols-2 md:py-32">
              <div>
                <p data-revelar className="rotulo text-ouro-escuro">Cartão de cliente</p>
                <h2 data-revelar className="mt-4 font-serif text-[clamp(2.4rem,4.6vw,3.8rem)] font-light leading-[1.05]">
                  Cada visita <em className="texto-ouro">conta.</em>
                </h2>
                <p data-revelar className="mt-6 max-w-md leading-relaxed text-tinta-suave">
                  Junte selos no telemóvel, sem aplicação para instalar. Adira num minuto: o primeiro selo é oferecido.
                </p>
                <ul className="mt-10 grid max-w-md gap-0 border-t border-ouro/30">
                  {[
                    [`1 selo`, `por cada ${porSelo} pagos`],
                    [`${selosPremio} selos`, "um mimo à sua escolha"],
                    ["A dobrar", "no mês do seu aniversário"],
                    [`${selosAmiga} selos`, "por cada amiga que trouxer"],
                  ].map(([a, b]) => (
                    <li key={b} data-revelar className="grid grid-cols-[7.5rem_1fr] items-baseline gap-4 border-b border-ouro/30 py-4">
                      <span className="font-serif text-2xl texto-ouro">{a}</span>
                      <span className="text-sm text-tinta-suave">{b}</span>
                    </li>
                  ))}
                </ul>
                <div data-revelar className="mt-10 flex flex-wrap gap-3">
                  <Link href="/aderir" className="btn btn-cheio">Aderir ao cartão</Link>
                  <Link href="/regras-cartao" className="btn btn-linha">Ver as regras</Link>
                </div>
              </div>

              <div data-revelar className="relative mx-auto w-full max-w-sm">
                <div className="rounded-[28px] bg-tinta p-7 text-creme shadow-[0_40px_80px_-40px_rgba(43,36,32,.7)]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Simbolo className="h-8 w-auto" />
                      <span className="font-serif text-2xl font-light texto-ouro">Carsill</span>
                    </div>
                    <span className="text-xs text-creme/60">Cartão de cliente</span>
                  </div>
                  <p className="mt-8 font-serif text-3xl font-light">Olá, Ana</p>
                  <p className="text-sm text-creme/60">Faltam {selosPremio - 9} selos para o seu mimo</p>
                  <div className="mt-6 grid grid-cols-5 gap-2.5" aria-label={`9 de ${selosPremio} selos`} role="img">
                    {Array.from({ length: selosPremio }, (_, i) => (
                      <span
                        key={i}
                        className={`aspect-square rounded-full border ${i < 9 ? "border-transparent bg-gradient-to-br from-ouro-claro to-ouro-escuro" : "border-creme/25"}`}
                      />
                    ))}
                  </div>
                  <div className="mt-8 flex items-center justify-between border-t border-creme/15 pt-5 text-xs text-creme/60">
                    <span>Mostre o QR no balcão</span>
                    <span className="grid h-10 w-10 grid-cols-3 gap-[2px] rounded bg-creme p-1" aria-hidden="true">
                      {[1, 0, 1, 0, 1, 1, 1, 1, 0].map((on, i) => <span key={i} className={on ? "bg-tinta" : ""} />)}
                    </span>
                  </div>
                </div>
                <p className="mt-4 text-center text-xs text-tinta-suave">Exemplo de cartão</p>
              </div>
            </div>
          </section>

          {/* A clínica */}
          <section id="clinica" className="scroll-mt-20 bg-creme-escuro/60">
            <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 py-24 md:grid-cols-[0.9fr_1.1fr] md:py-32">
              <div className="relative aspect-[4/5] overflow-hidden rounded-t-full bg-creme-escuro" data-revelar>
                <Image src={FOTOS.clinica} alt="Sala de tratamento calma, em tons claros" fill sizes="(max-width: 768px) 90vw, 40vw" className="scale-[1.12] object-cover" data-paralaxe />
              </div>
              <div>
                <p data-revelar className="rotulo text-ouro-escuro">A clínica</p>
                <div data-revelar className="mt-6 flex items-end gap-5">
                  <span className="font-serif text-[clamp(6rem,14vw,10rem)] font-light leading-[0.8] texto-ouro">17</span>
                  <span className="pb-2 font-serif text-2xl leading-tight">anos de experiência,<br />toda a atenção para si.</span>
                </div>
                <ol className="mt-14 grid gap-8">
                  {[
                    ...(MARCACAO_AUTOMATICA
                      ? [
                          ["Marque online", "Escolha tratamento, dia e hora. Sem chamadas nem esperas."],
                          ["Horário garantido", "A marcação fica confirmada na hora, sem trocas de mensagens."],
                        ]
                      : [
                          ["Escolha o tratamento", "Veja os tratamentos e os preços, e diga-nos o dia que prefere."],
                          ["Confirmamos por WhatsApp", "Respondemos pessoalmente com o horário que melhor lhe serve."],
                        ]),
                    ["Venha relaxar", "Atendimento individual, sem pressa, do primeiro ao último minuto."],
                  ].map(([t, d], i) => (
                    <li key={t} data-revelar className="grid grid-cols-[3rem_1fr] gap-4 border-t border-ouro/30 pt-5">
                      <span className="font-serif text-2xl texto-ouro">{String(i + 1).padStart(2, "0")}</span>
                      <div>
                        <h3 className="font-serif text-2xl">{t}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-tinta-suave">{d}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>

          {/* Chamada final */}
          <section className="bg-tinta text-creme">
            <div className="mx-auto flex max-w-6xl flex-col items-center px-6 py-28 text-center">
              <div data-desenhar className="w-16"><Simbolo className="h-auto w-full" /></div>
              <h2 data-revelar className="mt-10 font-serif text-[clamp(2.8rem,6vw,5rem)] font-light leading-[1.02]">
                Reserve o seu <em className="texto-ouro">momento.</em>
              </h2>
              <p data-revelar className="mt-6 max-w-md text-creme/70">Segunda a sábado, das 8h às 19h, na Av. Estados Unidos da América, 48B.</p>
              <div data-revelar className="mt-10">
                <BotaoMarcar className="btn bg-ouro text-tinta hover:bg-ouro-claro">Marcar agora</BotaoMarcar>
              </div>
            </div>
          </section>
        </main>
      </Movimento>
      <Rodape />
    </ReservaProvider>
  );
}
