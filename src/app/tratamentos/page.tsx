import type { Metadata } from "next";
import Link from "next/link";
import { preco } from "@/data/catalogo";
import { categorias, conteudos } from "@/data/conteudo";
import { obterCatalogo } from "@/lib/catalogo-servidor";
import { WHATSAPP } from "@/lib/contactos";
import { MarcacaoProvider } from "@/components/site/Marcacao";
import { Cabecalho, Rodape } from "@/components/Moldura";

export const metadata: Metadata = {
  title: "Tratamentos · Carsill Clinic Lisboa",
  description:
    "Conheça cada tratamento da Carsill Clinic em Lisboa: unhas de gel, manicure, pedicure, sobrancelhas, limpeza de pele, massagens e radiofrequência.",
  alternates: { canonical: "/tratamentos" },
};

export default async function Tratamentos() {
  const catalogo = await obterCatalogo();
  const servicos = new Map(catalogo.flatMap((c) => c.servicos).map((s) => [s.slug, s]));

  return (
    <div className="site">
      <MarcacaoProvider catalogo={catalogo}>
        <Cabecalho />
        <main id="conteudo" className="indice">
          <h1>Conheça cada tratamento antes de marcar.</h1>
          <p>
            O que é, como decorre e que cuidados ter depois. Se ficar com dúvidas, <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">fale connosco por WhatsApp</a>.
          </p>
          {(Object.keys(categorias) as (keyof typeof categorias)[]).map((id) => (
            <section key={id} id={id}>
              <div>
                <h2>{categorias[id].nome}</h2>
                <p>{categorias[id].intro}</p>
              </div>
              <ul>
                {conteudos.filter((c) => c.categoria === id).map((c) => {
                  const s = servicos.get(c.slug);
                  return (
                    <li key={c.slug}>
                      <Link href={`/tratamentos/${c.slug}`}><b>{s?.nome ?? c.slug}</b><i>{s ? preco(s) : ""}</i><small>{c.resumo}</small></Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </main>
        <Rodape />
      </MarcacaoProvider>
    </div>
  );
}
