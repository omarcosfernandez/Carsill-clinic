import Link from "next/link";
import { Cabecalho, Rodape } from "@/components/Moldura";
import { Simbolo } from "@/components/Marca";
import { BotaoJuntar, MarcacaoProvider } from "@/components/site/Marcacao";
import { Provador } from "@/components/site/Provador";
import { Linhas, Servicos, Sobrancelha } from "@/components/site/Toque";
import { euros, preco } from "@/data/catalogo";
import { INSTAGRAM, MAPA, SITE, WHATSAPP } from "@/lib/contactos";
import { obterCatalogo } from "@/lib/catalogo-servidor";
import { obterRegras } from "@/lib/cartao-servidor";

const fora = { target: "_blank", rel: "noopener noreferrer" };
const PERGUNTAS: [p: string, r: string][] = [
  ["Como faço a marcação?", "Junte o que quer à sua visita e envie o pedido por WhatsApp. Diga o dia e o período que prefere e respondemos pessoalmente com um horário."],
  ["O preço do site é o que vou pagar?", "Os preços são os da nossa tabela. Os que dizem “desde” variam com o tratamento: confirmamos o valor consigo por WhatsApp."],
  ["O gel estraga a unha natural?", "Uma aplicação e uma remoção bem feitas, com a manutenção em dia, respeitam a unha natural. O que costuma danificar a unha é arrancar o gel ou deixar passar demasiado tempo entre manutenções."],
  ["Tenho alergias ou pele sensível. Posso fazer?", "Avise na marcação. No brow lamination, por exemplo, pode ser feito um teste de sensibilidade antes do tratamento."],
];

export default async function Home() {
  const [catalogo, { regras }] = await Promise.all([obterCatalogo(), obterRegras()]);
  const selos = regras?.selos_premio ?? 15, amiga = regras?.selos_indicacao ?? 2, porSelo = euros(regras?.euros_por_selo_cents ?? 1000);

  return (
    <div className="site">
      <MarcacaoProvider catalogo={catalogo}>
        <Cabecalho />
        <main id="conteudo">
          <Provador halo={<Simbolo className="halo" traco={2.6} />}>
            <h1>Prove as unhas antes de as fazer.</h1>
            <p>Clínica de estética em Lisboa. Escolha a cor e a forma no seu tom de pele, veja o preço e marque por WhatsApp.</p>
          </Provador>

          <section className="casa">
            <p className="anos"><span>17</span> anos de experiência, um atendimento de cada vez.</p>
            <div>
              <p>É atendida por uma só profissional, do primeiro ao último minuto. As unhas de gel finas e naturais são a especialidade da casa.</p>
              <p>Os resultados, os antes e depois e as opiniões das clientes estão no Instagram.</p>
              <a className="btn-site linha" href={INSTAGRAM} {...fora}>Ver resultados no Instagram</a>
            </div>
          </section>

          <section id="sobrancelhas" className="olhar">
            <div className="texto">
              <h2>Penteie a sobrancelha com o dedo.</h2>
              <p>É isto que o brow lamination faz: orienta os pelos na direção certa. Junte o design ou a henna e veja a diferença no desenho.</p>
            </div>
            <Sobrancelha />
            <Servicos lista={[
              ["sobrancelhas", "Tira os pelos a mais e define a forma."],
              ["brow-lamination", "Pelos penteados para cima, mais cheios e uniformes."],
              ["henna", "Preenche pequenas falhas com cor temporária."],
            ]} />
          </section>

          <section id="corpo" className="massagens">
            <Linhas />
            <div className="texto">
              <h2>Que pressão pede o seu corpo?</h2>
              <p>Escolha uma massagem e passe a mão pelas linhas. Cada uma responde com o seu ritmo.</p>
            </div>
            <Servicos lista={[
              ["massagem-drenagem", "Pressão leve, movimentos lentos e rítmicos."],
              ["massagem-relaxante", "Movimentos longos, contínuos e envolventes."],
              ["massagem-modeladora", "Manobras firmes e rápidas."],
            ]} />
          </section>

          <section id="precos" className="precos">
            <span id="tratamentos" />
            <h2>Preços à vista, sem perguntar.</h2>
            <p>Toque no nome para saber como decorre cada tratamento, ou no + para o juntar à sua visita.</p>
            <div className="tabela">
              {catalogo.map((c) => (
                <div key={c.id}>
                  <h3>{c.nome}</h3>
                  <ul>
                    {c.servicos.map((s) => (
                      <li key={s.id}>
                        <Link href={`/tratamentos/${s.slug}`}>{s.nome}</Link>
                        <span>{s.reservavel === false ? `mais ${preco(s)}` : preco(s)}</span>
                        {s.reservavel !== false && <BotaoJuntar slug={s.slug} nome={s.nome} />}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section id="cartao" className="fidelidade">
            <div>
              <h2>{selos} selos, um mimo.</h2>
              <p>
                Um selo por cada {porSelo} e o primeiro é oferecido. A dobrar no mês do seu aniversário, e mais {amiga} por cada amiga que trouxer. Fica no
                telemóvel, sem instalar nada.
              </p>
              <Link className="btn-site claro" href="/aderir">Aderir ao cartão</Link>
              <Link className="solta" href="/regras-cartao">Ver as regras</Link>
            </div>
            <div className="selos" role="img" aria-label={`Exemplo de cartão com 1 de ${selos} selos`}>
              {Array.from({ length: selos }, (_, i) => <i key={i} className={i ? undefined : "on"} />)}
            </div>
          </section>

          <section className="perguntas">
            <h2>Antes de marcar</h2>
            <div>
              {PERGUNTAS.map(([p, r]) => <details key={p}><summary>{p}</summary><p>{r}</p></details>)}
            </div>
          </section>
        </main>
        <Rodape />
      </MarcacaoProvider>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(DADOS).replace(/</g, "\\u003c") }} />
    </div>
  );
}

// Dados para o Google e o Maps reconhecerem a clínica.
const DADOS = {
  "@context": "https://schema.org",
  "@type": "BeautySalon",
  name: "Carsill Clinic",
  url: SITE,
  image: `${SITE}/opengraph-image.jpg`,
  telephone: "+351 937 056 188",
  address: { "@type": "PostalAddress", streetAddress: "Av. Estados Unidos da América, 48B", postalCode: "1700-165", addressLocality: "Lisboa", addressCountry: "PT" },
  openingHours: "Mo-Sa 08:00-19:00",
  hasMap: MAPA,
  sameAs: [INSTAGRAM, WHATSAPP],
};
