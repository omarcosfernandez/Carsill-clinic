import type { Metadata } from "next";
import Link from "next/link";
import { preco } from "@/data/catalogo";
import { categorias, conteudos } from "@/data/conteudo";
import { obterCatalogo } from "@/lib/catalogo-servidor";
import { ReservaProvider } from "@/components/Reserva";
import { Cabecalho, Rodape } from "@/components/Moldura";

export const metadata: Metadata = {
  title: "Tratamentos · Carsill Clinic Lisboa",
  description:
    "Conheça cada tratamento da Carsill Clinic em Lisboa: unhas de gel, manicure, pedicure, sobrancelhas, limpeza de pele, massagens e radiofrequência.",
};

export default async function Tratamentos() {
  const catalogo = await obterCatalogo();
  const servicos = new Map(catalogo.flatMap((c) => c.servicos).map((s) => [s.slug, s]));

  return (
    <ReservaProvider catalogo={catalogo}>
      <Cabecalho />
      <main className="mx-auto max-w-6xl px-6 py-20">
        <p className="rotulo text-ouro-escuro">Tratamentos</p>
        <h1 className="mt-4 max-w-3xl font-serif text-5xl font-light md:text-6xl">Conheça cada tratamento antes de marcar.</h1>
        <p className="mt-6 max-w-2xl leading-relaxed text-tinta-suave">
          O que é, como decorre e que cuidados ter depois. Se tiver alguma dúvida que não esteja aqui, fale connosco por WhatsApp.
        </p>

        {(Object.keys(categorias) as (keyof typeof categorias)[]).map((id) => (
          <section key={id} id={id} className="mt-20 scroll-mt-24">
            <h2 className="border-b border-ouro/40 pb-3 font-serif text-4xl font-light texto-ouro">{categorias[id].nome}</h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-tinta-suave">{categorias[id].intro}</p>
            <div className="mt-8 grid gap-px bg-ouro/20 sm:grid-cols-2 lg:grid-cols-3">
              {conteudos
                .filter((c) => c.categoria === id)
                .map((c) => {
                  const s = servicos.get(c.slug);
                  return (
                    <Link key={c.slug} href={`/tratamentos/${c.slug}`} className="group flex flex-col bg-creme p-6 transition hover:bg-creme-escuro/60">
                      <span className="font-serif text-2xl">{s?.nome ?? c.slug}</span>
                      <span className="mt-2 flex-1 text-sm leading-relaxed text-tinta-suave">{c.resumo}</span>
                      <span className="mt-4 flex items-baseline justify-between text-sm">
                        <span>{s ? preco(s) : ""}</span>
                        <span className="rotulo text-ouro-escuro group-hover:text-tinta">Saber mais →</span>
                      </span>
                    </Link>
                  );
                })}
            </div>
          </section>
        ))}
      </main>
      <Rodape />
    </ReservaProvider>
  );
}
