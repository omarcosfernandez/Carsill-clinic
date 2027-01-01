"use client";

// Marcação. Por omissão, tudo o que a cliente escolhe entra em "A sua visita" e sai num pedido de WhatsApp.
// Com NEXT_PUBLIC_MARCACAO=agenda, os mesmos botões abrem a agenda automática.
import dynamic from "next/dynamic";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { euros, preco, type Categoria, type Servico } from "@/data/catalogo";
import { BASES_GEL, claro, CORES, descreve, EXTRA, PELES } from "@/data/provador";
import { MARCACAO_AUTOMATICA, WHATSAPP } from "@/lib/contactos";
import { juntar, mudarVisita, tirar, useVisita, type Unhas } from "@/lib/visita";

const Reserva = dynamic(() => import("@/components/Reserva"), { ssr: false });

type Ctx = { servicos: Map<string, Servico>; abrir: (slug?: string) => void; precoUnhas: (u: Unhas) => number };
const MarcacaoCtx = createContext<Ctx>({ servicos: new Map(), abrir: () => {}, precoUnhas: () => 0 });
export const useMarcacao = () => useContext(MarcacaoCtx);

export function MarcacaoProvider({ catalogo, children }: { catalogo: Categoria[]; children: React.ReactNode }) {
  const servicos = useMemo(() => new Map(catalogo.flatMap((c) => c.servicos).map((s) => [s.slug, s])), [catalogo]);
  const [agenda, setAgenda] = useState<{ id?: string } | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const { prova } = useVisita();

  // O site veste a cor de verniz e o tom de pele escolhidos.
  useEffect(() => {
    const s = document.documentElement.style, gel = CORES[prova.cor][1], pele = PELES[prova.pele][1];
    s.setProperty("--gel", gel); s.setProperty("--sobre-gel", claro(gel) ? "#1a1412" : "#fff");
    s.setProperty("--pele", pele); s.setProperty("--sobre-pele", claro(pele) ? "#1a1412" : "#fbf4ee");
  }, [prova.cor, prova.pele]);

  const abrir = useCallback((slug?: string) => {
    if (MARCACAO_AUTOMATICA) return setAgenda({ id: slug && servicos.get(slug)?.id });
    if (slug) juntar(slug);
    if (!dialogo.current?.open) dialogo.current?.showModal();
  }, [servicos]);
  const precoUnhas = useCallback(
    (u: Unhas) => (servicos.get(u.base)?.precoCents ?? 0) + (u.acabamento === "brilho" ? 0 : servicos.get(EXTRA)?.precoCents ?? 0),
    [servicos],
  );
  const valor = useMemo(() => ({ servicos, abrir, precoUnhas }), [servicos, abrir, precoUnhas]);

  return (
    <MarcacaoCtx.Provider value={valor}>
      {children}
      {MARCACAO_AUTOMATICA ? (
        agenda && <Reserva catalogo={catalogo} servicoInicial={agenda.id} fechar={() => setAgenda(null)} />
      ) : (
        <>
          <Barra />
          <Pedido ref={dialogo} />
        </>
      )}
    </MarcacaoCtx.Provider>
  );
}

function useTotal() {
  const v = useVisita(), { servicos, precoUnhas } = useMarcacao();
  const lista = v.itens.map((s) => servicos.get(s)).filter((s) => s !== undefined);
  const cents = lista.reduce((t, s) => t + (s.precoCents ?? 0), 0) + (v.unhas ? precoUnhas(v.unhas) : 0);
  const aberto = lista.some((s) => s.aPartirDe || s.precoCents == null);
  return { n: lista.length + (v.unhas ? 1 : 0), lista, total: `${aberto ? "desde " : ""}${euros(cents)}` };
}

export function BotaoVisita() {
  const { abrir } = useMarcacao(), { n } = useTotal();
  return (
    <button type="button" className="visita" onClick={() => abrir()}>
      {MARCACAO_AUTOMATICA ? "Marcar" : n ? <>A sua visita <b>{n}</b></> : "Marcar"}
    </button>
  );
}

// Botão que marca um tratamento concreto.
export function BotaoMarcar({ slug, className = "btn-site cor", children }: { slug?: string; className?: string; children: React.ReactNode }) {
  const { abrir } = useMarcacao();
  return <button type="button" className={className} onClick={() => abrir(slug)}>{children}</button>;
}

// Junta ou tira um tratamento sem sair do sítio (lista de preços, sobrancelhas, massagens).
export function useEscolha(slug: string) {
  const { itens, unhas } = useVisita(), { abrir } = useMarcacao();
  const on = itens.includes(slug) || unhas?.base === slug;
  const alternar = () => {
    if (MARCACAO_AUTOMATICA) return abrir(slug);
    if (!on) return juntar(slug);
    if (unhas?.base === slug) mudarVisita(() => ({ unhas: null }));
    else tirar(slug);
  };
  return { on, alternar };
}

export function BotaoJuntar({ slug, nome }: { slug: string; nome: string }) {
  const { on, alternar } = useEscolha(slug);
  return (
    <button type="button" className="mais" aria-pressed={on} aria-label={`${on ? "Tirar" : "Juntar"} ${nome}`} onClick={alternar}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" /></svg>
    </button>
  );
}

function Barra() {
  const { abrir } = useMarcacao(), { n, total } = useTotal();
  if (!n) return null;
  return (
    <button type="button" className="barra" onClick={() => abrir()}>
      <span><b>{n}</b> na sua visita</span><strong>{total}</strong>
    </button>
  );
}

const PERIODOS = ["Indiferente", "Manhã", "Tarde"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const porExtenso = (d: Date) => d.toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" });
const FERIADOS = /-(01-01|12-25)$/;
function proximosDias() {
  const h = new Date(), l: Date[] = [];
  for (let i = 1; l.length < 14; i++) {
    const d = new Date(h.getFullYear(), h.getMonth(), h.getDate() + i);
    if (d.getDay() && !FERIADOS.test(iso(d))) l.push(d);
  }
  return l;
}

function Pedido({ ref }: { ref: React.RefObject<HTMLDialogElement | null> }) {
  const v = useVisita(), { servicos, precoUnhas } = useMarcacao(), { n, lista, total } = useTotal();
  const [dias, setDias] = useState<Date[]>([]);
  const u = v.unhas;

  // Os dias dependem do relógio de quem visita: calculam-se ao abrir, nunca no servidor.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const o = new MutationObserver(() => d.open && setDias(proximosDias()));
    o.observe(d, { attributes: true, attributeFilter: ["open"] });
    return () => o.disconnect();
  }, [ref]);

  const linhas = ["Olá! Gostaria de marcar:"];
  if (u) linhas.push(`- ${servicos.get(u.base)?.nome}: ${descreve(u)}`);
  lista.forEach((s) => linhas.push(`- ${s.nome}`));
  linhas.push(`Total indicado no site: ${total}`);
  if (v.dia) linhas.push(`Dia preferido: ${porExtenso(new Date(`${v.dia}T12:00`))}`);
  if (v.periodo !== "Indiferente") linhas.push(`Período: ${v.periodo.toLowerCase()}`);
  if (v.nome.trim()) linhas.push(`Nome: ${v.nome.trim()}`);

  return (
    <dialog ref={ref} className="site pedido" aria-labelledby="pedido-titulo" onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
      <header>
        <h2 id="pedido-titulo">A sua visita</h2>
        <button type="button" className="fechar" aria-label="Fechar" onClick={() => ref.current?.close()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
        </button>
      </header>
      <div className="conteudo">
        {n === 0 && (
          <p>
            Ainda não escolheu nada. <Link href="/#unhas" onClick={() => ref.current?.close()}>Prove umas unhas</Link> ou{" "}
            <Link href="/#precos" onClick={() => ref.current?.close()}>escolha um tratamento</Link>. Se preferir, escreva-nos diretamente.
          </p>
        )}
        {n > 0 && (
          <>
            <ul className="itens">
              {u && (
                <li>
                  <b>{servicos.get(u.base)?.nome}</b><span>{euros(precoUnhas(u))}</span>
                  <small>{descreve(u)}</small>
                  <button type="button" aria-label="Tirar as unhas" onClick={() => mudarVisita(() => ({ unhas: null }))}>Tirar</button>
                  <div className="opcoes" role="group" aria-label="Já tem gel nas unhas?">
                    {BASES_GEL.filter(([s]) => servicos.has(s)).map(([s, t]) => (
                      <button key={s} type="button" aria-pressed={u.base === s} onClick={() => mudarVisita(() => ({ unhas: { ...u, base: s } }))}>{t}</button>
                    ))}
                  </div>
                </li>
              )}
              {lista.map((s) => (
                <li key={s.slug}>
                  <b>{s.nome}</b><span>{preco(s)}</span><small />
                  <button type="button" aria-label={`Tirar ${s.nome}`} onClick={() => tirar(s.slug)}>Tirar</button>
                </li>
              ))}
            </ul>
            <fieldset>
              <legend>Dia preferido (opcional)</legend>
              <div className="dias">
                {dias.map((d) => (
                  <button key={iso(d)} type="button" aria-label={porExtenso(d)} aria-pressed={v.dia === iso(d)} onClick={() => mudarVisita((x) => ({ dia: x.dia === iso(d) ? null : iso(d) }))}>
                    {d.toLocaleDateString("pt-PT", { weekday: "short" }).slice(0, 3)}<b>{d.getDate()}</b>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Período</legend>
              <div className="opcoes">
                {PERIODOS.map((p) => <button key={p} type="button" aria-pressed={v.periodo === p} onClick={() => mudarVisita(() => ({ periodo: p }))}>{p}</button>)}
              </div>
            </fieldset>
            <label htmlFor="pedido-nome">Nome (opcional)</label>
            <input id="pedido-nome" autoComplete="name" value={v.nome} onChange={(e) => mudarVisita(() => ({ nome: e.target.value }))} />
          </>
        )}
      </div>
      <footer>
        {n > 0 && <p>Total <strong>{total}</strong></p>}
        <a className="btn-site cor" target="_blank" rel="noopener noreferrer" href={n ? `${WHATSAPP}?text=${encodeURIComponent(linhas.join("\n"))}` : WHATSAPP}>
          {n ? "Enviar por WhatsApp" : "Falar por WhatsApp"}
        </a>
        {n > 0 && <small>Abre a conversa com o pedido escrito. Só segue quando carregar em enviar, e o horário é confirmado por nós.</small>}
      </footer>
    </dialog>
  );
}
