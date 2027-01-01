"use client";

// Sobrancelha que se penteia e linhas que respondem à massagem. O código só chega quando estão quase à vista.
import { useEffect, useRef } from "react";
import { preco } from "@/data/catalogo";
import { PELES } from "@/data/provador";
import { useVisita } from "@/lib/visita";
import { useEscolha, useMarcacao } from "./Marcacao";

type Toque = typeof import("@/visual/toque");

function useDesenho<T extends { parar: () => void }>(criar: (t: Toque, c: HTMLCanvasElement) => T, pronto?: (d: T) => void) {
  const tela = useRef<HTMLCanvasElement>(null), desenho = useRef<T | null>(null);
  const f = useRef({ criar, pronto });
  useEffect(() => { f.current = { criar, pronto }; });
  useEffect(() => {
    const c = tela.current;
    if (!c) return;
    let vivo = true;
    const o = new IntersectionObserver((e) => {
      if (!e[0].isIntersecting) return;
      o.disconnect();
      void import("@/visual/toque").then((t) => {
        if (!vivo) return;
        desenho.current = f.current.criar(t, c);
        f.current.pronto?.(desenho.current);
      });
    }, { rootMargin: "300px" });
    o.observe(c);
    return () => { vivo = false; o.disconnect(); desenho.current?.parar(); desenho.current = null; };
  }, []);
  return { tela, desenho };
}

// "fixo" mostra um efeito nas páginas de tratamento; sem ele, segue o que a cliente juntou à visita.
export function Sobrancelha({ fixo }: { fixo?: string }) {
  const { itens, prova } = useVisita();
  const pele = useRef(PELES[prova.pele][1]);
  const tem = (s: string) => fixo === s || itens.includes(s);
  const estado = { design: !!fixo || tem("sobrancelhas"), laminar: tem("brow-lamination"), henna: tem("henna") };
  const { tela, desenho } = useDesenho((t, c) => t.criarSobrancelha(c, () => pele.current), (d) => d.tratar(estado));
  useEffect(() => { desenho.current?.tratar(estado); });
  useEffect(() => { pele.current = PELES[prova.pele][1]; desenho.current?.pele(); }, [prova.pele, desenho]);
  return <canvas ref={tela} role="img" aria-label="Desenho de uma sobrancelha que se penteia com o dedo" />;
}

const MODOS = ["drenagem", "relaxante", "modeladora"];
const modoDe = (slug?: string) => { const m = slug?.replace("massagem-", ""); return m && MODOS.includes(m) ? m : "relaxante"; };

export function Linhas({ modo }: { modo?: string }) {
  const { itens } = useVisita();
  const m = modoDe(modo ?? itens.find((i) => MODOS.includes(modoDe(i)) && i.startsWith("massagem-")));
  const { tela, desenho } = useDesenho((t, c) => t.criarMassagem(c, m));
  useEffect(() => { desenho.current?.modo(m); }, [m, desenho]);
  return <canvas ref={tela} role="img" aria-label="Linhas douradas em forma de corpo que respondem ao toque" />;
}

export function Servicos({ lista }: { lista: [slug: string, texto: string][] }) {
  return <div className="servicos">{lista.map(([s, t]) => <Servico key={s} slug={s} texto={t} />)}</div>;
}
function Servico({ slug, texto }: { slug: string; texto: string }) {
  const s = useMarcacao().servicos.get(slug), { on, alternar } = useEscolha(slug);
  if (!s) return null;
  return (
    <button type="button" aria-pressed={on} onClick={alternar}>
      <b>{s.nome}</b><i>{preco(s)}</i><small>{texto}</small><em>{on ? "Na sua visita. Tirar" : "Juntar à visita"}</em>
    </button>
  );
}
