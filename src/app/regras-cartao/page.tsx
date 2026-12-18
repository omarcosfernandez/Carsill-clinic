import type { Metadata } from "next";
import { PaginaSimples } from "@/components/cartao/Simples";
import { obterRegras, porPreencher } from "@/lib/cartao-servidor";
import { euros } from "@/components/painel/util";

export const metadata: Metadata = { title: "Regras do cartão de cliente · Carsill Clinic" };

export default async function RegrasCartao() {
  const { regras: r, premios } = await obterRegras();
  const eur = euros(r?.euros_por_selo_cents ?? 1000);
  const premio = r?.selos_premio ?? 15;
  return (
    <PaginaSimples largura="max-w-2xl">
      <article className="space-y-6 leading-relaxed">
        <h1 className="font-serif text-4xl font-light">Regras do cartão de cliente</h1>
        <p className="text-tinta-suave">Programa de fidelização da {porPreencher(r?.nome_legal, "Nome legal")} (Carsill Clinic), Av. Estados Unidos da América, 48B, 1700-165 Lisboa.</p>
        <ol className="list-decimal space-y-3 pl-5">
          <li>A adesão é gratuita e feita em carsill.vercel.app/aderir. Cada pessoa tem um só cartão, ligado ao seu número de telemóvel.</li>
          <li>Ganha 1 selo por cada {eur} pagos numa visita, arredondado para baixo, com um mínimo de {r?.min_selos_visita ?? 1} selo por visita paga. Vários tratamentos na mesma visita somam-se antes de arredondar.</li>
          <li>Ao aderir, recebe {r?.selos_boas_vindas ?? 1} selo de boas-vindas.</li>
          <li>Aos {premio} selos ganha 1 prémio: um serviço à escolha entre {premios.map((p) => p.name).join(", ") || "os serviços indicados no balcão"}{premios[0]?.max_cents ? ` (até ${euros(premios[0].max_cents)})` : ""}. Ao entregar o prémio, são usados {premio} selos; os restantes continuam no cartão.</li>
          <li>Traga uma amiga: quando uma amiga adere com o seu link e faz a primeira visita paga, recebe {r?.selos_indicacao ?? 2} selos. A amiga começa com o selo de boas-vindas. A indicação é confirmada pela equipa.</li>
          <li>No mês do seu aniversário, os selos das visitas contam a dobrar.</li>
          <li>Cada selo é válido durante {r?.validade_meses ?? 12} meses a contar da data em que foi ganho. Os prémios usam primeiro os selos mais antigos.</li>
          <li>Os selos e os prémios são pessoais, não se trocam por dinheiro, não dão troco e não se acumulam com outras promoções, salvo indicação em contrário.</li>
          <li>Os selos são registados pela equipa no balcão, lendo o QR do seu cartão. Um registo errado pode ser corrigido pela equipa.</li>
          <li>A Carsill pode alterar estas regras ou terminar o programa, avisando com 30 dias de antecedência. Os selos já ganhos mantêm a validade.</li>
          <li>Pode deixar o programa e pedir que apaguemos os seus dados a qualquer momento: veja a <a href="/privacidade" className="underline">política de privacidade</a>.</li>
        </ol>
        <p className="text-sm text-tinta-suave">Dúvidas: {porPreencher(r?.email_legal, "Email")} ou WhatsApp 937 056 188.</p>
      </article>
    </PaginaSimples>
  );
}
