"use client";

// Provador de unhas: a mão 3D só é descarregada depois de a página estar pronta; até lá há uma imagem igual.
import { useCallback, useEffect, useRef, useState } from "react";
import { euros } from "@/data/catalogo";
import { ACABAMENTOS, baseGel, CORES, EXTRA, FORMAS, PELES, TAMANHOS, type Prova } from "@/data/provador";
import { MARCACAO_AUTOMATICA } from "@/lib/contactos";
import { juntarUnhas, provar, useVisita } from "@/lib/visita";
import { useMarcacao } from "./Marcacao";

type Mao = NonNullable<ReturnType<typeof import("@/visual/mao").criarMao>>;
const GRUPOS = [["cor", "Cor"], ["forma", "Forma"], ["tamanho", "Comprimento"], ["pele", "Tom de pele"], ["acabamento", "Acabamento"]] as const;
const limita = (n: number) => Math.max(-1, Math.min(1, n));
const enquadre = () => (innerWidth <= 860 ? { altura: 13.6, cx: -1.5, cy: 13.6, roda: 0.1 } : { altura: 19.5, cx: -0.6, cy: 11.2, roda: 0.17 });
const paraMao = (p: Prova) => ({
  forma: p.forma, livre: TAMANHOS[p.tamanho].livre, cor: CORES[p.cor][1], pele: PELES[p.pele][1],
  acabamento: p.acabamento, destaque: [0, 1, 2, 3, 4], enquadre: enquadre(),
});

export function Provador({ children, halo }: { children: React.ReactNode; halo: React.ReactNode }) {
  const { prova } = useVisita();
  const { servicos, abrir, precoUnhas } = useMarcacao();
  const [aba, setAba] = useState<string>("cor");
  const [pronta, setPronta] = useState(false);
  const tela = useRef<HTMLCanvasElement>(null), palco = useRef<HTMLDivElement>(null), mao = useRef<Mao | null>(null), pedida = useRef(false);
  const ultima = useRef(prova);

  const trazer = useCallback(async () => {
    if (pedida.current) return;
    pedida.current = true;
    try {
      const { criarMao } = await import("@/visual/mao");
      if (!tela.current) return;
      mao.current = criarMao(tela.current, paraMao(ultima.current));
      if (!mao.current) return;
      tela.current.addEventListener("perdida", () => setPronta(false));
      setPronta(true);
    } catch (e) {
      console.warn("Mão 3D indisponível, fica a imagem.", e);
    }
  }, []);

  useEffect(() => {
    ultima.current = prova;
    mao.current?.mudar(paraMao(prova));
  }, [prova]);

  useEffect(() => {
    const calma = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
    const ir = () => calma(() => void trazer(), { timeout: 1500 });
    if (document.readyState === "complete") ir(); else addEventListener("load", ir, { once: true });
    const medir = () => mao.current?.mudar({ enquadre: enquadre() });
    addEventListener("resize", medir);
    return () => { removeEventListener("load", ir); removeEventListener("resize", medir); mao.current?.parar(); mao.current = null; pedida.current = false; };
  }, [trazer]);

  const apontar = (ev: React.PointerEvent) => {
    const r = palco.current!.getBoundingClientRect();
    mao.current?.apontar(limita(((ev.clientX - r.left) / r.width) * 2 - 1), limita(((ev.clientY - r.top) / r.height) * 2 - 1));
  };
  const unhas = { ...prova, base: baseGel(prova.tamanho) };
  const querer = () => {
    if (MARCACAO_AUTOMATICA) return abrir(unhas.base);
    juntarUnhas(unhas);
    mao.current?.lampada();
    setTimeout(() => abrir(), pronta ? 700 : 0);
  };
  const extra = servicos.get(EXTRA)?.precoCents;
  const escolha = <K extends keyof Prova>(g: K, v: Prova[K]) => ({ type: "button" as const, "aria-pressed": prova[g] === v, onClick: () => provar({ [g]: v }) });
  const grupo = (g: string) => ({ "data-g": g, className: aba === g ? "ativo" : undefined });

  return (
    <section id="unhas" className="provador" onPointerMove={apontar} onPointerLeave={() => mao.current?.apontar(0, 0)}>
      <div className={`palco${pronta ? " pronta" : ""}`} ref={palco}>
        {halo}
        <picture>
          <source media="(max-width:860px)" srcSet="/site/mao-telemovel.webp" />
          <img className="mao" src="/site/mao.webp" alt="" width={1000} height={1000} fetchPriority="high" />
        </picture>
        <canvas className="mao" ref={tela} role="img" aria-label="Mão com as unhas na cor, forma e acabamento escolhidos" />
      </div>
      <div className="texto">{children}</div>
      <div className="escolhas" role="group" aria-label="As suas unhas" onPointerDown={() => void trazer()}>
        <div className="separadores">
          {GRUPOS.map(([g, n]) => <button key={g} type="button" aria-pressed={aba === g} onClick={() => setAba(g)}>{n}</button>)}
        </div>
        <fieldset {...grupo("cor")}>
          <legend>Cor <span>{CORES[prova.cor][0]}</span></legend>
          <div className="amostras">
            {CORES.map(([n, c], i) => <button key={n} {...escolha("cor", i)} aria-label={n} title={n} style={{ "--c": c } as React.CSSProperties} />)}
          </div>
        </fieldset>
        <fieldset {...grupo("forma")}>
          <legend>Forma</legend>
          <div className="opcoes">
            {(Object.keys(FORMAS) as Prova["forma"][]).map((k) => (
              <button key={k} {...escolha("forma", k)}><svg viewBox="0 0 15 24" aria-hidden="true"><path d={FORMAS[k].desenho} /></svg>{FORMAS[k].nome}</button>
            ))}
          </div>
        </fieldset>
        <fieldset {...grupo("tamanho")}>
          <legend>Comprimento</legend>
          <div className="opcoes">
            {(Object.keys(TAMANHOS) as Prova["tamanho"][]).map((k) => <button key={k} {...escolha("tamanho", k)}>{TAMANHOS[k].nome}</button>)}
          </div>
        </fieldset>
        <fieldset {...grupo("pele")}>
          <legend>O seu tom de pele</legend>
          <div className="amostras peles">
            {PELES.map(([n, c], i) => <button key={n} {...escolha("pele", i)} aria-label={`Pele ${n}`} title={`Pele ${n}`} style={{ "--c": c } as React.CSSProperties} />)}
          </div>
        </fieldset>
        <fieldset {...grupo("acabamento")}>
          <legend>Acabamento {extra != null && <span>francesinha mais {euros(extra)}</span>}</legend>
          <div className="opcoes">
            {(Object.keys(ACABAMENTOS) as Prova["acabamento"][]).map((k) => <button key={k} {...escolha("acabamento", k)}>{ACABAMENTOS[k]}</button>)}
          </div>
        </fieldset>
        <div className="fecho">
          <p aria-live="polite"><span>{servicos.get(unhas.base)?.nome}</span><strong>{euros(precoUnhas(unhas))}</strong></p>
          <button type="button" className="btn-site cor" onClick={querer}>Quero estas unhas</button>
        </div>
        <p className="nota">Simulação com cores de exemplo. A cor e o valor confirmam-se consigo.</p>
      </div>
    </section>
  );
}
