import type { Metadata } from "next";
import { PaginaSimples } from "@/components/cartao/Simples";
import { obterRegras, porPreencher } from "@/lib/cartao-servidor";

export const metadata: Metadata = { title: "Política de privacidade · Carsill Clinic" };

export default async function Privacidade() {
  const { regras: r } = await obterRegras();
  const email = porPreencher(r?.email_legal, "Email");
  return (
    <PaginaSimples largura="max-w-2xl">
      <article className="space-y-5 leading-relaxed [&_h2]:mt-8 [&_h2]:font-serif [&_h2]:text-2xl">
        <h1 className="font-serif text-4xl font-light">Política de privacidade</h1>
        <p className="text-sm text-tinta-suave">Última atualização: dezembro de 2026</p>

        <h2>Quem trata os seus dados</h2>
        <p>
          {porPreencher(r?.nome_legal, "Nome legal")}, NIF {porPreencher(r?.nif, "NIF")}, com o nome comercial Carsill Clinic, Av. Estados Unidos da
          América, 48B, 1700-165 Lisboa. Contacto: {email}.
        </p>

        <h2>Que dados guardamos</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Nome, número de telemóvel, email e data de nascimento.</li>
          <li>Se aceitou ou não receber mensagens nossas.</li>
          <li>As suas visitas: data, tratamentos feitos, valor pago e selos do cartão de cliente.</li>
          <li>As marcações feitas connosco e notas de atendimento que a equipa registe.</li>
        </ul>
        <p>Não pedimos nem guardamos dados de saúde através do site ou do cartão. Não guardamos a sua localização.</p>

        <h2>Para que usamos</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Gerir o seu cartão de cliente e os prémios (execução do contrato do programa, a que adere voluntariamente).</li>
          <li>Gerir as marcações e o histórico de atendimento (execução do serviço que nos pede).</li>
          <li>Enviar lembretes do cartão, parabéns de aniversário e convites para voltar, por WhatsApp, só se tiver dado o seu consentimento. Pode retirá-lo a qualquer momento, sem afetar o cartão.</li>
        </ul>

        <h2>Quem mais tem acesso</h2>
        <p>
          Só a equipa da Carsill. Os dados ficam guardados em servidores na União Europeia (Supabase, Irlanda) e o site é servido pela Vercel. Estes
          prestadores tratam os dados apenas por nossa conta. Não vendemos nem cedemos os seus dados a terceiros.
        </p>

        <h2>Durante quanto tempo</h2>
        <p>
          Enquanto for nossa cliente. Os selos expiram ao fim de {r?.validade_meses ?? 12} meses. Pode pedir a qualquer momento que apaguemos todos os
          seus dados: a equipa apaga a ficha, as marcações e os selos de uma só vez.
        </p>

        <h2>Os seus direitos</h2>
        <p>
          Pode pedir para ver, corrigir, levar consigo ou apagar os seus dados, opor-se ao seu tratamento e retirar o consentimento, escrevendo para {email}
          {" "}ou pelo WhatsApp 937 056 188. Respondemos no prazo de um mês. Pode também apresentar queixa à Comissão Nacional de Proteção de Dados (www.cnpd.pt).
        </p>

        <h2>O link do seu cartão</h2>
        <p>
          O link do cartão é pessoal: quem o tiver consegue ver os seus selos e o seu primeiro nome, mas não o seu telemóvel nem o seu email. Não o
          partilhe. Se o perder, pedimos-lhe no balcão que confirme quem é e enviamos-lhe o link por WhatsApp.
        </p>
      </article>
    </PaginaSimples>
  );
}
