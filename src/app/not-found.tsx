import Link from "next/link";
import { Cabecalho, Rodape } from "@/components/Moldura";
import { MarcacaoProvider } from "@/components/site/Marcacao";
import { obterCatalogo } from "@/lib/catalogo-servidor";

export default async function NaoEncontrada() {
  return (
    <div className="site">
      <MarcacaoProvider catalogo={await obterCatalogo()}>
        <Cabecalho />
        <main id="conteudo" className="perdida">
          <h1>Esta página já não existe.</h1>
          <p>O endereço pode ter mudado. Os tratamentos e os preços continuam todos aqui.</p>
          <Link className="btn-site cor" href="/tratamentos">Ver tratamentos</Link>
        </main>
        <Rodape />
      </MarcacaoProvider>
    </div>
  );
}
