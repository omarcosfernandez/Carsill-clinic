import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { preco } from "@/data/catalogo";
import { categorias, conteudoPorSlug, conteudos } from "@/data/conteudo";
import { obterCatalogo } from "@/lib/catalogo-servidor";
import { BotaoMarcar, ReservaProvider } from "@/components/Reserva";
import { Cabecalho, Rodape } from "@/components/Moldura";

export function generateStaticParams() {
  return conteudos.map((c) => ({ slug: c.slug }));
}

async function dados(slug: string) {
  const conteudo = conteudoPorSlug(slug);
  if (!conteudo) notFound();
  const catalogo = await obterCatalogo();
  const servico = catalogo.flatMap((c) => c.servicos).find((s) => s.slug === slug);
  return { conteudo, catalogo, servico };
}

export async function generateMetadata({ params }: PageProps<"/tratamentos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { conteudo, servico } = await dados(slug);
  return {
    title: `${servico?.nome ?? slug} em Lisboa · Carsill Clinic`,
    description: conteudo.resumo,
  };
}

export default async function Tratamento({ params }: PageProps<"/tratamentos/[slug]">) {
  const { slug } = await params;
  const { conteudo: c, catalogo, servico } = await dados(slug);
  const nome = servico?.nome ?? slug;
  const reservavel = servico && servico.reservavel !== false;
  const relacionados = conteudos.filter((x) => x.categoria === c.categoria && x.slug !== c.slug).slice(0, 3);
  const nomes = new Map(catalogo.flatMap((k) => k.servicos).map((s) => [s.slug, s.nome]));

  return (
    <ReservaProvider catalogo={catalogo}>
      <Cabecalho />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <nav className="rotulo text-tinta-suave" aria-label="Caminho">
          <Link href="/tratamentos" className="hover:text-tinta">Tratamentos</Link>
          <span className="mx-2">/</span>
          <Link href={`/tratamentos#${c.categoria}`} className="hover:text-tinta">{categorias[c.categoria].nome}</Link>
        </nav>

        <h1 className="mt-6 font-serif text-5xl font-light leading-tight md:text-6xl">{nome}</h1>
        <p className="mt-4 text-lg leading-relaxed text-tinta-suave">{c.resumo}</p>

        {servico && (
          <div className="mt-8 flex flex-wrap items-center gap-6 border-y border-ouro/30 py-5">
            <span className="font-serif text-3xl">{preco(servico)}</span>
            {reservavel && <span className="text-sm text-tinta-suave">{servico.duracaoMin} min</span>}
            {reservavel ? (
              <BotaoMarcar servicoId={servico.id} className="btn btn-cheio ml-auto">Marcar {nome.toLowerCase()}</BotaoMarcar>
            ) : (
              <span className="ml-auto text-sm text-tinta-suave">Extra, escolhido durante um serviço de unhas</span>
            )}
          </div>
        )}

        <Seccao titulo="O que é">
          {c.oQueE.map((t) => <p key={t}>{t}</p>)}
        </Seccao>

        <Seccao titulo="Como decorre">
          <ol className="list-decimal space-y-2 pl-5 marker:text-ouro-escuro">
            {c.comoDecorre.map((t) => <li key={t}>{t}</li>)}
          </ol>
        </Seccao>

        {c.indicadoPara && (
          <Seccao titulo="Para quem é indicado">
            <ul className="list-disc space-y-2 pl-5 marker:text-ouro-escuro">
              {c.indicadoPara.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </Seccao>
        )}

        {c.cuidados && (
          <Seccao titulo="Cuidados depois">
            <ul className="list-disc space-y-2 pl-5 marker:text-ouro-escuro">
              {c.cuidados.map((t) => <li key={t}>{t}</li>)}
            </ul>
          </Seccao>
        )}

        {c.historia && (
          <Seccao titulo="Um pouco de história">
            <p>{c.historia}</p>
          </Seccao>
        )}

        {c.perguntas && (
          <Seccao titulo="Perguntas frequentes">
            <dl className="space-y-5">
              {c.perguntas.map((q) => (
                <div key={q.p}>
                  <dt className="font-medium text-tinta">{q.p}</dt>
                  <dd className="mt-1">{q.r}</dd>
                </div>
              ))}
            </dl>
          </Seccao>
        )}

        {reservavel && (
          <div className="mt-16 bg-creme-escuro/60 p-8 text-center">
            <p className="font-serif text-3xl font-light">Pronta para marcar?</p>
            <BotaoMarcar servicoId={servico.id} className="btn btn-cheio mt-6">Escolher dia e hora</BotaoMarcar>
          </div>
        )}

        {relacionados.length > 0 && (
          <section className="mt-16">
            <h2 className="rotulo text-ouro-escuro">Também em {categorias[c.categoria].nome.toLowerCase()}</h2>
            <ul className="mt-4 divide-y divide-ouro/20">
              {relacionados.map((r) => (
                <li key={r.slug}>
                  <Link href={`/tratamentos/${r.slug}`} className="flex items-baseline justify-between gap-4 py-3 hover:text-ouro-escuro">
                    <span className="font-serif text-xl">{nomes.get(r.slug) ?? r.slug}</span>
                    <span className="text-sm text-tinta-suave">{r.resumo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <Rodape />
    </ReservaProvider>
  );
}

function Seccao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="font-serif text-3xl font-light texto-ouro">{titulo}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-tinta-suave">{children}</div>
    </section>
  );
}
