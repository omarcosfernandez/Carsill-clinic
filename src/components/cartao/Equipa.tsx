"use client";

// App da equipa (/equipa): ler o QR do cartão, dar selos, entregar prémios, anular e confirmar indicações.
// Pensada para o telemóvel. Todas as gravações passam por funções da base que verificam a sessão.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { Simbolo } from "@/components/Marca";
import { Entrar } from "@/components/Painel";
import { CLINICA, supabase } from "@/lib/agenda";
import { type Premio, type Regras, linkCartao, preencherMensagem, traduzirErro, NOME_MOVIMENTO } from "@/lib/cartao";
import { classeInput, euros, horaLisboa, linkWhatsApp, primeiroNome } from "@/components/painel/util";

type ServicoEquipa = { id: string; name: string; price_cents: number | null; categoria: string };

type CartaoEquipa = {
  id: string;
  nome: string;
  telefone: string;
  token: string | null;
  saldo: number;
  selos_premio: number;
  premios: number;
  mes_aniversario: boolean;
  ultimo: { id: string; tipo: string; selos: number; quando: string; quem: string | null; anulavel_ate: string } | null;
  indicacoes: { id: string; amiga: string; estado: string; visitou: boolean }[];
  indicada_por: { id: string; quem: string; estado: string } | null;
};

type Dados = { clinica: string; servicos: ServicoEquipa[]; regras: Regras; premios: Premio[] };

export function Equipa() {
  const sb = supabase();
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  return (
    <div className="min-h-dvh">
      <header className="border-b border-ouro/20">
        <div className="mx-auto flex max-w-md items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <Simbolo className="h-7 w-auto" />
            <span className="font-serif text-2xl font-light texto-ouro">Carsill</span>
            <span className="rotulo ml-1 text-tinta-suave">Equipa</span>
          </div>
          {sessao && <button onClick={() => sb?.auth.signOut()} className="rotulo text-tinta-suave">Sair</button>}
        </div>
      </header>
      {!sb && <p className="mx-auto max-w-md px-5 py-10 text-tinta-suave">A app da equipa precisa da base de dados configurada.</p>}
      {sb && sessao === null && <Entrar />}
      {sb && sessao && <Area sb={sb} />}
    </div>
  );
}

function Area({ sb }: { sb: SupabaseClient }) {
  const [dados, setDados] = useState<Dados | null | undefined>(undefined);
  const [cliente, setCliente] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: c } = await sb.from("clinics").select("id").eq("slug", CLINICA).single();
      const { data: m } = await sb.from("clinic_members").select("clinic_id").eq("clinic_id", c?.id ?? "").maybeSingle();
      if (!c || !m) return setDados(null);
      const [s, r, p] = await Promise.all([
        sb.from("services").select("id, name, price_cents, position, service_categories(name, position)").eq("clinic_id", c.id).eq("active", true),
        sb.from("loyalty_settings").select("*").eq("clinic_id", c.id).single(),
        sb.from("loyalty_rewards").select("*").eq("clinic_id", c.id).eq("active", true).order("position"),
      ]);
      type Linha = { id: string; name: string; price_cents: number | null; position: number; service_categories: { name: string; position: number } | null };
      const servicos = ((s.data ?? []) as unknown as Linha[])
        .sort((a, b) => (a.service_categories?.position ?? 0) - (b.service_categories?.position ?? 0) || a.position - b.position)
        .map((x) => ({ id: x.id, name: x.name, price_cents: x.price_cents, categoria: x.service_categories?.name ?? "" }));
      setDados({ clinica: c.id, servicos, regras: r.data as Regras, premios: (p.data ?? []) as Premio[] });
    })();
  }, [sb]);

  if (dados === undefined) return <p className="mx-auto max-w-md px-5 py-10 text-tinta-suave">A carregar…</p>;
  if (dados === null) return <p className="mx-auto max-w-md px-5 py-10 text-tinta-suave">Esta conta não tem acesso à equipa da clínica.</p>;

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      {cliente ? (
        <Cliente sb={sb} id={cliente} dados={dados} voltar={() => setCliente(null)} />
      ) : (
        <Inicio sb={sb} clinica={dados.clinica} abrir={setCliente} />
      )}
    </main>
  );
}

// ---------------------------------------------------------------
// Início: ler QR ou procurar
// ---------------------------------------------------------------
function Inicio({ sb, clinica, abrir }: { sb: SupabaseClient; clinica: string; abrir: (id: string) => void }) {
  const [aLer, setALer] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [resultados, setResultados] = useState<{ id: string; name: string; phone: string; card_token: string | null }[]>([]);

  useEffect(() => {
    const q = busca.trim();
    if (q.length < 2) return;
    const t = setTimeout(async () => {
      const digitos = q.replace(/\D/g, "");
      const filtro = digitos.length >= 3 ? `phone.ilike.%${digitos}%` : `name.ilike.%${q.replace(/[%,()]/g, "")}%`;
      const { data } = await sb.from("clients").select("id, name, phone, card_token").eq("clinic_id", clinica).or(filtro).order("name").limit(8);
      setResultados(data ?? []);
    }, 250);
    return () => clearTimeout(t);
  }, [sb, clinica, busca]);

  async function lido(valor: string) {
    setALer(false);
    const r = await fetch("/api/equipa/qr", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ valor }) });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; clienteId?: string; motivo?: string };
    if (j.ok && j.clienteId) { setErro(null); abrir(j.clienteId); }
    else setErro(j.motivo === "expirado" ? "Este QR já expirou. Peça à cliente para abrir o cartão outra vez." : "Este QR não é de um cartão Carsill.");
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-4xl font-light">Cartão de cliente</h1>
        <p className="mt-2 text-sm text-tinta-suave">Leia o QR do cartão da cliente ou procure pelo nome.</p>
      </div>
      {aLer ? <Leitor onLido={lido} fechar={() => setALer(false)} /> : (
        <button onClick={() => { setErro(null); setALer(true); }} className="btn btn-cheio w-full !py-5">Ler QR do cartão</button>
      )}
      {erro && <p className="text-sm text-red-800" role="alert">{erro}</p>}
      <div>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar por nome ou telemóvel" className={classeInput} aria-label="Procurar cliente" />
        <ul className="mt-2 divide-y divide-ouro/20">
          {(busca.trim().length >= 2 ? resultados : []).map((c) => (
            <li key={c.id}>
              <button onClick={() => abrir(c.id)} className="flex w-full items-baseline justify-between gap-3 py-3 text-left">
                <span className="font-serif text-xl">{c.name}</span>
                <span className="text-xs text-tinta-suave">{c.card_token ? c.phone : "sem cartão"}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Leitor({ onLido, fechar }: { onLido: (valor: string) => void; fechar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const lidoRef = useRef(onLido);
  useEffect(() => { lidoRef.current = onLido; }, [onLido]);

  useEffect(() => {
    let parar: (() => void) | undefined;
    let cancelado = false;
    (async () => {
      const { default: QrScanner } = await import("qr-scanner");
      if (cancelado || !video.current) return;
      const leitor = new QrScanner(video.current, (r) => { leitor.stop(); lidoRef.current(r.data); }, {
        preferredCamera: "environment",
        maxScansPerSecond: 8,
        highlightScanRegion: true,
        returnDetailedScanResult: true,
      });
      parar = () => leitor.destroy();
      try { await leitor.start(); } catch { setErro("Não foi possível abrir a câmara. Autorize o acesso à câmara no browser ou procure a cliente pelo nome."); }
    })();
    return () => { cancelado = true; parar?.(); };
  }, []);

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden bg-tinta">
        <video ref={video} className="aspect-square w-full object-cover" muted playsInline />
      </div>
      {erro && <p className="text-sm text-red-800" role="alert">{erro}</p>}
      <button onClick={fechar} className="btn btn-linha w-full">Cancelar</button>
    </div>
  );
}

// ---------------------------------------------------------------
// Cliente: selos, prémio, anular, indicações
// ---------------------------------------------------------------
function Cliente({ sb, id, dados, voltar }: { sb: SupabaseClient; id: string; dados: Dados; voltar: () => void }) {
  const [c, setC] = useState<CartaoEquipa | null>(null);
  const [modo, setModo] = useState<"" | "visita" | "premio">("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [agora, setAgora] = useState(() => Date.now());

  const carregar = useCallback(
    () => sb.rpc("equipa_cartao", { p_client: id }).then(({ data, error }) => {
      if (error) setErro(traduzirErro(error.message)); else setC(data as CartaoEquipa);
    }),
    [sb, id],
  );
  useEffect(() => {
    sb.rpc("equipa_cartao", { p_client: id }).then(({ data, error }) => {
      if (error) setErro(traduzirErro(error.message)); else setC(data as CartaoEquipa);
    });
  }, [sb, id]);
  useEffect(() => { const t = setInterval(() => setAgora(Date.now()), 15_000); return () => clearInterval(t); }, []);

  async function chamar(fn: string, args: Record<string, unknown>, ok: (d: Record<string, unknown>) => string) {
    setErro(null);
    const { data, error } = await sb.rpc(fn, args);
    if (error) { setErro(traduzirErro(error.message)); return false; }
    setAviso(ok((data ?? {}) as Record<string, unknown>));
    setModo("");
    await carregar();
    return true;
  }

  function enviarLink(token: string) {
    if (!c) return;
    const texto = preencherMensagem(dados.regras.msg_convite, primeiroNome(c.nome), linkCartao(token));
    window.open(linkWhatsApp(c.telefone, texto), "_blank", "noopener");
  }

  async function ativar() {
    const janela = window.open("", "_blank");   // abrir já, antes de esperar pela base (o iPhone bloqueia janelas abertas depois)
    const { data, error } = await sb.rpc("equipa_ativar_cartao", { p_client: id });
    if (error || !c) { janela?.close(); return setErro(traduzirErro(error?.message ?? "")); }
    const texto = preencherMensagem(dados.regras.msg_convite, primeiroNome(c.nome), linkCartao(data as string));
    if (janela) janela.location.href = linkWhatsApp(c.telefone, texto);
    setAviso("Cartão ativado, com 1 selo de boas-vindas. Envie a mensagem no WhatsApp.");
    await carregar();
  }

  if (!c) return <div className="space-y-4"><Voltar voltar={voltar} />{erro ? <p className="text-red-800">{erro}</p> : <p className="text-tinta-suave">A carregar…</p>}</div>;

  const anulavel = c.ultimo && new Date(c.ultimo.anulavel_ate).getTime() > agora;
  const noCartao = c.saldo % c.selos_premio;

  return (
    <div className="space-y-6">
      <Voltar voltar={voltar} />
      <div>
        <h1 className="font-serif text-4xl font-light">{c.nome}</h1>
        <p className="mt-1 text-sm text-tinta-suave">{c.telefone}</p>
      </div>

      {!c.token ? (
        <div className="space-y-3 border border-ouro/40 p-5">
          <p className="text-sm leading-relaxed">Esta cliente ainda não tem cartão. Ao ativar, ganha o selo de boas-vindas e recebe o link por WhatsApp.</p>
          <button onClick={ativar} className="btn btn-cheio w-full">Ativar cartão e enviar por WhatsApp</button>
        </div>
      ) : (
        <>
          <div className="flex items-end justify-between border-y border-ouro/30 py-4">
            <div>
              <p className="rotulo text-tinta-suave">Selos</p>
              <p className="font-serif text-4xl">{noCartao}<span className="text-xl text-tinta-suave">/{c.selos_premio}</span></p>
            </div>
            <div className="text-right text-sm">
              {c.premios > 0 && <p className="font-medium text-ouro-escuro">{c.premios === 1 ? "1 prémio por entregar" : `${c.premios} prémios por entregar`}</p>}
              {c.mes_aniversario && <p className="text-ouro-escuro">Mês de aniversário: selos a dobrar</p>}
            </div>
          </div>

          {aviso && <p className="bg-creme-escuro p-3 text-sm" role="status">{aviso}</p>}
          {erro && <p className="text-sm text-red-800" role="alert">{erro}</p>}

          {modo === "visita" && <RegistarVisita sb={sb} c={c} servicos={dados.servicos} chamar={chamar} cancelar={() => setModo("")} />}
          {modo === "premio" && (
            <div className="space-y-3">
              <p className="rotulo text-ouro-escuro">Que prémio escolheu?</p>
              {dados.premios.map((p) => (
                <button key={p.id} onClick={() => chamar("equipa_entregar_premio", { p_client: c.id, p_reward: p.id }, () => `Prémio entregue: ${p.name}.`)} className="btn btn-linha w-full">
                  {p.name}
                </button>
              ))}
              <button onClick={() => setModo("")} className="w-full text-center text-sm text-tinta-suave underline">Cancelar</button>
            </div>
          )}
          {modo === "" && (
            <div className="grid gap-3">
              <button onClick={() => { setAviso(null); setModo("visita"); }} className="btn btn-cheio w-full !py-5">Dar selos (visita paga)</button>
              {c.premios > 0 && <button onClick={() => { setAviso(null); setModo("premio"); }} className="btn btn-linha w-full">Entregar prémio</button>}
              {anulavel && c.ultimo && (
                <button
                  onClick={() => chamar("equipa_anular", { p_movement: c.ultimo!.id }, () => "Movimento anulado.")}
                  className="btn btn-linha w-full !border-red-800 !text-red-800"
                >
                  Anular: {NOME_MOVIMENTO[c.ultimo.tipo]} {c.ultimo.selos > 0 ? `+${c.ultimo.selos}` : c.ultimo.selos} às {horaLisboa(new Date(c.ultimo.quando))}
                </button>
              )}
              <button onClick={() => enviarLink(c.token!)} className="text-sm text-tinta-suave underline">Enviar o link do cartão por WhatsApp</button>
            </div>
          )}

          {c.indicacoes.length > 0 && (
            <div className="space-y-3 border-t border-ouro/30 pt-5">
              <p className="rotulo text-ouro-escuro">Amigas que indicou</p>
              {c.indicacoes.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-3 text-sm">
                  <span>{f.amiga}{!f.visitou && <span className="text-tinta-suave"> · ainda sem visita</span>}</span>
                  <button
                    disabled={!f.visitou}
                    onClick={() => chamar("equipa_confirmar_indicacao", { p_referral: f.id }, (d) => `Indicação confirmada: +${d.selos} selos.`)}
                    className="btn btn-linha !px-4 !py-2"
                  >
                    Confirmar
                  </button>
                </div>
              ))}
            </div>
          )}
          {c.indicada_por && c.indicada_por.estado === "pendente" && (
            <p className="text-xs text-tinta-suave">Veio indicada por {c.indicada_por.quem}. Depois desta visita, abra o cartão de {primeiroNome(c.indicada_por.quem)} para confirmar a indicação.</p>
          )}
        </>
      )}
    </div>
  );
}

const Voltar = ({ voltar }: { voltar: () => void }) => (
  <button onClick={voltar} className="rotulo text-tinta-suave">← Ler outro cartão</button>
);

const paraCents = (v: string) => {
  const n = Number(v.replace(/\s|€/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null;
};
const paraTexto = (cents: number | null) => (cents == null ? "" : (cents / 100).toLocaleString("pt-PT", { minimumFractionDigits: cents % 100 ? 2 : 0 }));

function RegistarVisita({ sb, c, servicos, chamar, cancelar }: {
  sb: SupabaseClient;
  c: CartaoEquipa;
  servicos: ServicoEquipa[];
  chamar: (fn: string, args: Record<string, unknown>, ok: (d: Record<string, unknown>) => string) => Promise<boolean>;
  cancelar: () => void;
}) {
  const [escolhidos, setEscolhidos] = useState<Record<string, string>>({});   // id → preço em texto
  const [previsao, setPrevisao] = useState<{ selos: number; aniversario: boolean; precisa_confirmacao: boolean } | null>(null);
  const [confirmar, setConfirmar] = useState(false);

  const itens = useMemo(
    () => Object.entries(escolhidos).map(([sid, preco]) => ({ service_id: sid, name: servicos.find((s) => s.id === sid)?.name ?? "", price_cents: paraCents(preco) })),
    [escolhidos, servicos],
  );
  const total = itens.reduce((t, i) => t + (i.price_cents ?? 0), 0);
  const precoInvalido = itens.some((i) => i.price_cents == null);

  useEffect(() => {
    if (!total) return;
    const t = setTimeout(async () => {
      const { data } = await sb.rpc("equipa_registar_visita", { p_client: c.id, p_items: itens, p_amount_cents: total, p_simular: true });
      setPrevisao(data as typeof previsao);
    }, 200);
    return () => clearTimeout(t);
  }, [sb, c.id, itens, total]);

  const alternar = (s: ServicoEquipa) =>
    setEscolhidos((e) => {
      const n = { ...e };
      if (s.id in n) delete n[s.id]; else n[s.id] = paraTexto(s.price_cents);
      return n;
    });

  async function gravar() {
    if (previsao?.precisa_confirmacao && !confirmar) return setConfirmar(true);
    await chamar("equipa_registar_visita", { p_client: c.id, p_items: itens, p_amount_cents: total, p_confirmar: confirmar }, (d) =>
      `+${d.selos} ${d.selos === 1 ? "selo" : "selos"}${d.aniversario ? " (a dobrar, mês de aniversário)" : ""}.${d.marcacao_concluida ? " A marcação de hoje ficou concluída na agenda." : ""}`);
  }

  return (
    <div className="space-y-4">
      <p className="rotulo text-ouro-escuro">Tratamentos feitos hoje</p>
      <ul className="divide-y divide-ouro/15">
        {servicos.map((s, i) => {
          const titulo = i === 0 || servicos[i - 1].categoria !== s.categoria ? s.categoria : null;
          const marcado = s.id in escolhidos;
          return (
            <li key={s.id}>
              {titulo && <p className="rotulo pb-1 pt-4 text-tinta-suave">{titulo}</p>}
              <div className="flex items-center gap-3 py-2">
                <label className="flex flex-1 items-center gap-3 text-sm">
                  <input type="checkbox" checked={marcado} onChange={() => alternar(s)} className="h-5 w-5 accent-ouro-escuro" />
                  {s.name}
                </label>
                {marcado ? (
                  <label className="flex items-center gap-1 text-sm">
                    <input
                      value={escolhidos[s.id]}
                      onChange={(e) => setEscolhidos((x) => ({ ...x, [s.id]: e.target.value }))}
                      inputMode="decimal"
                      aria-label={`Preço de ${s.name}`}
                      className="w-16 border-b border-tinta/30 bg-transparent py-1 text-right outline-none focus:border-ouro-escuro"
                    />
                    €
                  </label>
                ) : (
                  <span className="text-xs text-tinta-suave">{euros(s.price_cents)}</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="sticky bottom-0 -mx-5 space-y-3 border-t border-ouro/30 bg-creme px-5 py-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-tinta-suave">Total pago</span>
          <span className="font-serif text-2xl">{euros(total)}</span>
        </div>
        {previsao && total > 0 && (
          <p className="text-sm">
            Vai dar <strong>{previsao.selos} {previsao.selos === 1 ? "selo" : "selos"}</strong>
            {previsao.aniversario && " (a dobrar: mês de aniversário)"}.
          </p>
        )}
        {confirmar && (
          <p className="bg-creme-escuro p-3 text-sm" role="alert">
            São {previsao?.selos} selos de uma vez para {primeiroNome(c.nome)}. Confirme que o valor de {euros(total)} está certo.
          </p>
        )}
        <button onClick={gravar} disabled={!total || precoInvalido} className="btn btn-cheio w-full">
          {confirmar ? "Sim, está certo" : "Confirmar selos"}
        </button>
        <button onClick={cancelar} className="w-full text-center text-sm text-tinta-suave underline">Cancelar</button>
      </div>
    </div>
  );
}
