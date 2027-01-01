import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { preco } from "@/data/catalogo";
import { categorias, conteudoPorSlug, conteudos } from "@/data/conteudo";
import { obterCatalogo } from "@/lib/catalogo-servidor";
import { BotaoMarcar, MarcacaoProvider } from "@/components/site/Marcacao";
import { Linhas, Sobrancelha } from "@/components/site/Toque";
import { Simbolo } from "@/components/Marca";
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

// A mão não ilustra tratamentos de pés: nesses fica o símbolo da casa.
const PES = ["pedicure-tradicional", "pedicure-blindagem", "tratamento-calosidades"];

export async function generateMetadata({ params }: PageProps<"/tratamentos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { conteudo, servico } = await dados(slug);
  return {
    title: `${servico?.nome ?? slug} em Lisboa · Carsill Clinic`,
    description: conteudo.resumo,
    alternates: { canonical: `/tratamentos/${slug}` },
  };
}

export default async function Tratamento({ params }: PageProps<"/tratamentos/[slug]">) {
  const { slug } = await params;
  const { conteudo: c, catalogo, servico } = await dados(slug);
  const nome = servico?.nome ?? slug;
  const reservavel = servico && servico.reservavel !== false;
  const relacionados = conteudos.filter((x) => x.categoria === c.categoria && x.slug !== c.slug).slice(0, 3);
  const nomes = new Map(catalogo.flatMap((k) => k.servicos).map((s) => [s.slug, s.nome]));

  const marcar = reservavel && <BotaoMarcar slug={slug}>Juntar à visita e marcar</BotaoMarcar>;

  return (
    <div className="site">
      <MarcacaoProvider catalogo={catalogo}>
        <Cabecalho />
        <main id="conteudo" className="ficha">
          <div className={`abertura ${c.categoria}`}>
            <div>
              <nav aria-label="Caminho">
                <Link href="/tratamentos">Tratamentos</Link> / <Link href={`/tratamentos#${c.categoria}`}>{categorias[c.categoria].nome}</Link>
              </nav>
              <h1>{nome}</h1>
              <p>{c.resumo}</p>
              {servico && <p className="preco">{reservavel ? preco(servico) : `mais ${preco(servico)}`}</p>}
              {marcar || <p>Acrescenta-se a qualquer serviço de unhas.</p>}
            </div>
            {c.categoria === "faciais" ? <Sobrancelha fixo={slug} /> : c.categoria === "corporais" ? <Linhas modo={slug} /> : PES.includes(slug) ? <Simbolo className="sinal" traco={3} /> : (
              // eslint-disable-next-line @next/next/no-img-element -- já no tamanho certo
              <img src="/site/mao-telemovel.webp" alt="" width={800} height={800} />
            )}
          </div>

          <div className="leitura">
            <section>
              <h2>O que é</h2>
              <div>{c.oQueE.map((t) => <p key={t}>{t}</p>)}</div>
            </section>
            <section>
              <h2>Como decorre</h2>
              <ol>{c.comoDecorre.map((t) => <li key={t}>{t}</li>)}</ol>
            </section>
            {c.indicadoPara && (
              <section>
                <h2>Para quem é indicado</h2>
                <ul>{c.indicadoPara.map((t) => <li key={t}>{t}</li>)}</ul>
              </section>
            )}
            {c.cuidados && (
              <section>
                <h2>Cuidados depois</h2>
                <ul>{c.cuidados.map((t) => <li key={t}>{t}</li>)}</ul>
              </section>
            )}
            {c.historia && (
              <section>
                <h2>Um pouco de história</h2>
                <p>{c.historia}</p>
              </section>
            )}
            {c.perguntas && (
              <section>
                <h2>Perguntas frequentes</h2>
                <dl>{c.perguntas.map((q) => <div key={q.p}><dt>{q.p}</dt><dd>{q.r}</dd></div>)}</dl>
              </section>
            )}
            {marcar && (
              <section className="remate">
                <h2>{nome}, {preco(servico)}</h2>
                <div><p>Diga-nos o dia que prefere e confirmamos o horário por WhatsApp.</p>{marcar}</div>
              </section>
            )}
          </div>

          {relacionados.length > 0 && (
            <section className="tambem">
              <h2>Também em {categorias[c.categoria].nome.toLowerCase()}</h2>
              <ul>
                {relacionados.map((r) => (
                  <li key={r.slug}><Link href={`/tratamentos/${r.slug}`}><b>{nomes.get(r.slug) ?? r.slug}</b><small>{r.resumo}</small></Link></li>
                ))}
              </ul>
            </section>
          )}
        </main>
        <Rodape />
      </MarcacaoProvider>
    </div>
  );
}
