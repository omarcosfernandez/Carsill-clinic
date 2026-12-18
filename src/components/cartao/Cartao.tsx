"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { Simbolo } from "@/components/Marca";
import { supabase } from "@/lib/agenda";
import { type CartaoPublico, NOME_MOVIMENTO, linkAderir } from "@/lib/cartao";
import { dataNumerica, euros } from "@/components/painel/util";

export function Cartao() {
  const { token } = useParams<{ token: string }>();
  const novo = useSearchParams().get("novo") === "1";
  const [c, setC] = useState<CartaoPublico | null | undefined>(() => (supabase() ? undefined : null));

  const carregar = useCallback(() => {
    supabase()?.rpc("cartao_ver", { p_token: token }).then(({ data }) => setC((data as CartaoPublico | null) ?? null));
  }, [token]);

  useEffect(() => {
    carregar();
    // Quando a cliente volta ao cartão (por exemplo depois de receber selos), atualiza.
    const aoVoltar = () => document.visibilityState === "visible" && carregar();
    document.addEventListener("visibilitychange", aoVoltar);
    const t = setInterval(carregar, 60_000);
    return () => { document.removeEventListener("visibilitychange", aoVoltar); clearInterval(t); };
  }, [carregar]);

  if (c === undefined) return <p className="text-tinta-suave">A abrir o cartão…</p>;
  if (c === null) {
    return (
      <div className="space-y-4">
        <h1 className="font-serif text-4xl font-light">Cartão não encontrado</h1>
        <p className="text-tinta-suave">Este link não corresponde a nenhum cartão. Peça o seu link no balcão da Carsill.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <link rel="manifest" href={`/cartao/${encodeURIComponent(token)}/manifest.webmanifest`} />
      {novo && (
        <div className="border border-ouro/40 bg-creme-escuro/60 p-5 text-sm leading-relaxed">
          <p className="font-serif text-2xl">Bem-vinda, {c.primeiro_nome}!</p>
          <p className="mt-2 text-tinta-suave">Já ganhou o selo de boas-vindas. Este link é o seu cartão: guarde-o no ecrã principal (instruções abaixo).</p>
        </div>
      )}

      <section>
        <p className="rotulo text-ouro-escuro">Olá, {c.primeiro_nome}</p>
        <h1 className="mt-2 font-serif text-5xl font-light">
          {c.no_cartao}<span className="text-tinta-suave">/{c.selos_premio}</span> <span className="text-3xl">selos</span>
        </h1>
        {c.mes_aniversario && <p className="mt-2 text-sm text-ouro-escuro">Feliz aniversário! Este mês os seus selos contam a dobrar.</p>}
        <Selos cheios={c.no_cartao} total={c.selos_premio} />
        {c.premios === 0 && (
          <p className="mt-4 text-sm text-tinta-suave">
            {c.selos_premio - c.no_cartao === 1 ? "Falta 1 selo para o seu mimo." : `Faltam ${c.selos_premio - c.no_cartao} selos para o seu mimo.`}
          </p>
        )}
      </section>

      {c.premios > 0 && (
        <section className="border border-ouro-escuro bg-tinta p-6 text-creme">
          <p className="rotulo text-ouro-claro">{c.premios === 1 ? "Tem 1 prémio" : `Tem ${c.premios} prémios`}</p>
          <p className="mt-2 font-serif text-2xl font-light">Escolha o seu mimo na próxima visita:</p>
          <ul className="mt-3 space-y-1 text-sm">
            {c.lista_premios.map((p) => <li key={p.nome}>{p.nome}{p.max_cents ? ` (até ${euros(p.max_cents)})` : ""}</li>)}
          </ul>
        </section>
      )}

      <QrPessoal token={token} />

      {c.a_expirar?.selos ? (
        <p className="text-sm text-tinta-suave">
          {c.a_expirar.selos === 1 ? "1 selo expira" : `${c.a_expirar.selos} selos expiram`} a {dataNumerica(new Date(c.a_expirar.data!))}.
        </p>
      ) : null}

      <TragaAmiga codigo={c.codigo} selos={c.regras.selos_indicacao} />
      <Instalar />

      <section>
        <h2 className="rotulo text-ouro-escuro">Movimentos</h2>
        <ul className="mt-3 divide-y divide-ouro/20 text-sm">
          {c.movimentos.map((m, i) => (
            <li key={i} className="flex justify-between gap-4 py-2">
              <span>{dataNumerica(new Date(m.quando))} · {m.tipo === "premio" && m.premio ? `Prémio: ${m.premio}` : NOME_MOVIMENTO[m.tipo]}{m.aniversario ? " (a dobrar)" : ""}</span>
              <span className={m.selos < 0 ? "text-tinta-suave" : "text-ouro-escuro"}>{m.selos > 0 ? `+${m.selos}` : m.selos}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-tinta-suave">
          1 selo por cada {euros(c.regras.euros_por_selo_cents)} pagos (mínimo 1 por visita). Os selos valem {c.regras.validade_meses} meses.
          O prémio não se troca por dinheiro. <Link href="/regras-cartao" className="underline">Todas as regras</Link>.
        </p>
      </section>
    </div>
  );
}

function Selos({ cheios, total }: { cheios: number; total: number }) {
  return (
    <ol className="mt-6 grid grid-cols-5 gap-3" aria-label={`${cheios} de ${total} selos`}>
      {Array.from({ length: total }, (_, i) => (
        <li
          key={i}
          className={`flex aspect-square items-center justify-center rounded-full border ${i < cheios ? "border-ouro-escuro bg-creme-escuro" : "border-tinta/20"}`}
        >
          {i < cheios ? <Simbolo className="h-[55%] w-auto" /> : <span className="text-xs text-tinta/25">{i + 1}</span>}
        </li>
      ))}
    </ol>
  );
}

function QrPessoal({ token }: { token: string }) {
  const [svg, setSvg] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);

  useEffect(() => {
    let ativo = true;
    async function buscar() {
      try {
        const r = await fetch(`/api/cartao/qr?t=${encodeURIComponent(token)}`, { cache: "no-store" });
        if (!r.ok) throw new Error();
        const { valor } = (await r.json()) as { valor: string };
        const s = await QRCode.toString(valor, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#2B2420", light: "#FFFFFF" } });
        if (ativo) { setSvg(s); setFalhou(false); }
      } catch {
        if (ativo) { setSvg(null); setFalhou(true); }
      }
    }
    buscar();
    const t = setInterval(buscar, 30_000);
    const aoVoltar = () => document.visibilityState === "visible" && buscar();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => { ativo = false; clearInterval(t); document.removeEventListener("visibilitychange", aoVoltar); };
  }, [token]);

  return (
    <section className="flex flex-col items-center border border-ouro/30 bg-white px-6 py-8 text-center">
      <p className="rotulo text-tinta-suave">Mostre no balcão</p>
      <div className="mt-4 h-56 w-56">
        {svg ? <div className="h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} role="img" aria-label="QR do seu cartão" /> : <div className="h-full w-full animate-pulse bg-creme-escuro" />}
      </div>
      <p className="mt-4 text-xs text-tinta-suave">
        {falhou ? "Sem ligação à internet. No balcão também a encontramos pelo nome." : "O código muda sozinho a cada minuto, por segurança."}
      </p>
    </section>
  );
}

function TragaAmiga({ codigo, selos }: { codigo: string; selos: number }) {
  const [copiado, setCopiado] = useState(false);
  const link = linkAderir(codigo);
  async function partilhar() {
    const texto = `Junte selos na Carsill Clinic com o cartão de cliente: ${link}`;
    if (navigator.share) {
      try { await navigator.share({ title: "Cartão de cliente Carsill", text: texto, url: link }); } catch {}
      return;
    }
    await navigator.clipboard.writeText(link);
    setCopiado(true);
  }
  return (
    <section className="border-y border-ouro/30 py-6">
      <h2 className="font-serif text-2xl">Traga uma amiga</h2>
      <p className="mt-2 text-sm leading-relaxed text-tinta-suave">
        Partilhe o seu link. Quando a sua amiga fizer a primeira visita, ganha {selos} selos.
      </p>
      <button onClick={partilhar} className="btn btn-linha mt-4 w-full">{copiado ? "Link copiado" : "Partilhar o meu link"}</button>
    </section>
  );
}

type EventoInstalar = Event & { prompt: () => Promise<void> };

function Instalar() {
  const [sistema, setSistema] = useState<"ios" | "android" | "outro" | "instalado">("outro");
  const [evento, setEvento] = useState<EventoInstalar | null>(null);

  useEffect(() => {
    const ua = navigator.userAgent;
    const instalado = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- só se sabe o aparelho depois de abrir no browser
    setSistema(instalado ? "instalado" : /iPhone|iPad|iPod/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : "outro");
    const guardar = (e: Event) => { e.preventDefault(); setEvento(e as EventoInstalar); };
    window.addEventListener("beforeinstallprompt", guardar);
    return () => window.removeEventListener("beforeinstallprompt", guardar);
  }, []);

  if (sistema === "instalado") return null;
  return (
    <section>
      <h2 className="font-serif text-2xl">Guardar no telemóvel</h2>
      {evento ? (
        <button onClick={() => evento.prompt()} className="btn btn-cheio mt-4 w-full">Adicionar ao ecrã principal</button>
      ) : (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-tinta-suave">
          {sistema === "ios" ? (
            <>
              <li>Toque no botão Partilhar do Safari (o quadrado com a seta para cima).</li>
              <li>Escolha &quot;Adicionar ao ecrã principal&quot;.</li>
            </>
          ) : (
            <>
              <li>Abra o menu do browser (os três pontos).</li>
              <li>Escolha &quot;Adicionar ao ecrã principal&quot; ou &quot;Instalar app&quot;.</li>
            </>
          )}
          <li>O cartão passa a abrir como uma app, com o símbolo da Carsill.</li>
        </ol>
      )}
    </section>
  );
}
