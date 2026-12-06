"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { preco, type Categoria, type Servico } from "@/data/catalogo";
import { Simbolo } from "@/components/Marca";
import { horariosLivres, marcar, modoDemo, MARCACAO_AUTOMATICA, WHATSAPP_NUMERO, type Slot } from "@/lib/agenda";

type Ctx = { abrir: (servicoId?: string) => void };
const ReservaCtx = createContext<Ctx>({ abrir: () => {} });
export const useReserva = () => useContext(ReservaCtx);

const TZ = "Europe/Lisbon";
const diaISO = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-PT", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const dataLonga = (iso: string) => {
  const t = new Date(iso).toLocaleDateString("pt-PT", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function ReservaProvider({ catalogo, children }: { catalogo: Categoria[]; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const [inicial, setInicial] = useState<string | undefined>();
  const abrir = useCallback((id?: string) => {
    setInicial(id);
    setAberto(true);
  }, []);
  return (
    <ReservaCtx.Provider value={{ abrir }}>
      {children}
      {aberto && <Modal catalogo={catalogo} servicoInicial={inicial} fechar={() => setAberto(false)} />}
    </ReservaCtx.Provider>
  );
}

export function BotaoMarcar({ servicoId, className = "btn btn-cheio", children = "Marcar" }: {
  servicoId?: string; className?: string; children?: React.ReactNode;
}) {
  const { abrir } = useReserva();
  return (
    <button type="button" className={className} onClick={() => abrir(servicoId)}>
      {children}
    </button>
  );
}

type Passo = "servico" | "horario" | "dados" | "feito" | "pedido";
const depoisDoServico: Passo = MARCACAO_AUTOMATICA ? "horario" : "pedido";

function Modal({ catalogo, servicoInicial, fechar }: { catalogo: Categoria[]; servicoInicial?: string; fechar: () => void }) {
  const todos = useMemo(() => catalogo.flatMap((c) => c.servicos), [catalogo]);
  const [servico, setServico] = useState<Servico | undefined>(() => todos.find((s) => s.id === servicoInicial));
  const [passo, setPasso] = useState<Passo>(servico ? depoisDoServico : "servico");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    caixa.current?.focus();
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [fechar]);

  const voltar = passo === "horario" || passo === "pedido" ? () => setPasso("servico") : passo === "dados" ? () => setPasso("horario") : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-tinta/40 backdrop-blur-sm sm:items-center" onClick={fechar}>
      <div
        ref={caixa}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Marcar tratamento"
        onClick={(e) => e.stopPropagation()}
        className="surgir flex max-h-[92dvh] w-full flex-col bg-creme shadow-2xl outline-none sm:max-w-lg"
      >
        <header className="flex items-center justify-between border-b border-ouro/30 px-6 py-4">
          {voltar ? (
            <button onClick={voltar} className="rotulo text-tinta-suave hover:text-tinta">← Voltar</button>
          ) : (
            <span className="rotulo text-tinta-suave">Marcação</span>
          )}
          <button onClick={fechar} aria-label="Fechar" className="text-2xl leading-none text-tinta-suave hover:text-tinta">×</button>
        </header>

        {MARCACAO_AUTOMATICA && modoDemo() && passo !== "feito" && (
          <p className="bg-ouro-claro/30 px-6 py-2 text-xs text-tinta-suave">Modo demonstração: nenhuma marcação é gravada.</p>
        )}

        <div className="overflow-y-auto px-6 py-6">
          {passo === "servico" && (
            <EscolherServico catalogo={catalogo} onEscolher={(s) => { setServico(s); setSlot(null); setPasso(depoisDoServico); }} />
          )}
          {passo === "pedido" && servico && <PedidoWhatsApp servico={servico} />}
          {passo === "horario" && ocupado && (
            <p className="mb-4 text-sm text-red-800" role="alert">Esse horário acabou de ser ocupado. Escolha outro, por favor.</p>
          )}
          {passo === "horario" && servico && (
            <EscolherHorario servico={servico} onEscolher={(s) => { setSlot(s); setOcupado(false); setPasso("dados"); }} />
          )}
          {passo === "dados" && servico && slot && (
            <Dados servico={servico} slot={slot} onFeito={() => setPasso("feito")} onIndisponivel={() => { setSlot(null); setOcupado(true); setPasso("horario"); }} />
          )}
          {passo === "feito" && servico && slot && <Feito servico={servico} slot={slot} fechar={fechar} />}
        </div>
      </div>
    </div>
  );
}

function EscolherServico({ catalogo, onEscolher }: { catalogo: Categoria[]; onEscolher: (s: Servico) => void }) {
  return (
    <div>
      <h2 className="mb-6 font-serif text-3xl font-light">Que tratamento deseja?</h2>
      {catalogo.map((cat) => (
        <section key={cat.id} className="mb-6">
          <h3 className="rotulo mb-2 text-ouro-escuro">{cat.nome}</h3>
          <ul className="divide-y divide-ouro/20">
            {cat.servicos.filter((s) => s.reservavel !== false).map((s) => (
              <li key={s.id}>
                <button onClick={() => onEscolher(s)} className="flex w-full items-baseline justify-between gap-4 py-3 text-left hover:text-ouro-escuro">
                  <span>
                    {s.nome}
                    <span className="ml-2 text-xs text-tinta-suave">{s.duracaoMin} min</span>
                  </span>
                  <span className="shrink-0 text-sm">{preco(s)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function EscolherHorario({ servico, onEscolher }: { servico: Servico; onEscolher: (s: Slot) => void }) {
  const dias = useMemo(() => {
    const hoje = new Date();
    return Array.from({ length: 21 }, (_, i) => {
      const d = new Date(hoje);
      d.setDate(hoje.getDate() + i);
      return d;
    });
  }, []);
  const [dia, setDia] = useState(diaISO(dias[0]));
  const [resultado, setResultado] = useState<{ dia: string; slots?: Slot[]; erro?: boolean } | null>(null);
  const [escolhido, setEscolhido] = useState(false); // até a pessoa tocar num dia, salta dias sem vagas
  const atual = resultado?.dia === dia ? resultado : null;
  const slots = atual?.slots ?? null;
  const erro = !!atual?.erro;

  useEffect(() => {
    let vivo = true;
    horariosLivres(servico.id, servico.duracaoMin, dia)
      .then((s) => {
        if (!vivo) return;
        const i = dias.findIndex((d) => diaISO(d) === dia);
        if (!escolhido && s.length === 0 && i >= 0 && i < 6) setDia(diaISO(dias[i + 1]));
        else setResultado({ dia, slots: s });
      })
      .catch(() => vivo && setResultado({ dia, erro: true }));
    return () => { vivo = false; };
  }, [servico, dia, dias, escolhido]);

  return (
    <div>
      <p className="rotulo text-ouro-escuro">{servico.nome}</p>
      <h2 className="mb-5 mt-1 font-serif text-3xl font-light">Escolha dia e hora</h2>

      <div className="-mx-6 mb-6 flex gap-2 overflow-x-auto px-6 pb-2" role="listbox" aria-label="Dia">
        {dias.map((d) => {
          const iso = diaISO(d);
          const ativo = iso === dia;
          return (
            <button
              key={iso}
              role="option"
              aria-selected={ativo}
              onClick={() => { setEscolhido(true); setDia(iso); }}
              className={`flex w-14 shrink-0 flex-col items-center border py-2 transition ${ativo ? "border-tinta bg-tinta text-creme" : "border-ouro/40 hover:border-tinta"}`}
            >
              <span className="text-[0.6rem] uppercase tracking-widest">{d.toLocaleDateString("pt-PT", { weekday: "long", timeZone: TZ }).slice(0, 3)}</span>
              <span className="font-serif text-xl">{d.toLocaleDateString("pt-PT", { day: "numeric", timeZone: TZ })}</span>
            </button>
          );
        })}
      </div>

      {erro && <p className="text-sm text-red-800">Não foi possível carregar os horários. Tente de novo.</p>}
      {!erro && slots === null && <p className="text-sm text-tinta-suave">A carregar horários…</p>}
      {slots?.length === 0 && <p className="text-sm text-tinta-suave">Sem horários livres neste dia. Experimente outro.</p>}
      {slots && slots.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {slots.map((s) => (
            <button key={s.inicio + s.staffId} onClick={() => onEscolher(s)} className="border border-ouro/40 py-2 text-sm hover:border-tinta hover:bg-tinta hover:text-creme">
              {hora(s.inicio)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Dados({ servico, slot, onFeito, onIndisponivel }: {
  servico: Servico; slot: Slot; onFeito: () => void; onIndisponivel: () => void;
}) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const tel = String(f.get("telefone")).replace(/[\s-]/g, "");
    const telefone = tel.startsWith("+") ? tel : tel.startsWith("00") ? `+${tel.slice(2)}` : `+351${tel}`;
    if (!/^\+\d{9,15}$/.test(telefone)) return setErro("Indique um telemóvel válido.");
    setEnviando(true);
    setErro(null);
    try {
      await marcar({
        servicoId: servico.id,
        slot,
        nome: String(f.get("nome")).trim(),
        telefone,
        email: String(f.get("email") || "").trim() || undefined,
        marketing: f.get("marketing") === "on",
      });
      onFeito();
    } catch (err) {
      if (err instanceof Error && err.message === "slot_unavailable") {
        onIndisponivel();
      } else {
        setErro("Não foi possível concluir a marcação. Tente de novo.");
      }
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      <div className="border-y border-ouro/30 py-4">
        <p className="font-serif text-2xl font-light">{servico.nome}</p>
        <p className="mt-1 text-sm text-tinta-suave">{dataLonga(slot.inicio)} · {hora(slot.inicio)} · {preco(servico)}</p>
      </div>
      <Campo nome="nome" rotulo="Nome" autoComplete="name" required />
      <Campo nome="telefone" rotulo="Telemóvel" type="tel" autoComplete="tel" required placeholder="912 345 678" />
      <Campo nome="email" rotulo="Email (opcional)" type="email" autoComplete="email" />
      <label className="flex gap-3 text-xs leading-relaxed text-tinta-suave">
        <input type="checkbox" name="marketing" className="mt-0.5 accent-ouro-escuro" />
        Aceito receber novidades e promoções da Carsill Clinic. Pode cancelar a qualquer momento.
      </label>
      {erro && <p className="text-sm text-red-800" role="alert">{erro}</p>}
      <button type="submit" disabled={enviando} className="btn btn-cheio w-full">
        {enviando ? "A marcar…" : "Confirmar marcação"}
      </button>
      <p className="text-center text-[0.68rem] text-tinta-suave">
        Os seus dados são usados apenas para gerir a marcação, segundo o RGPD.
      </p>
    </form>
  );
}

function Campo({ nome, rotulo, ...rest }: { nome: string; rotulo: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="rotulo text-tinta-suave">{rotulo}</span>
      <input name={nome} {...rest} className="mt-1 w-full border-b border-tinta/30 bg-transparent py-2 outline-none focus:border-ouro-escuro" />
    </label>
  );
}

function Feito({ servico, slot, fechar }: { servico: Servico; slot: Slot; fechar: () => void }) {
  return (
    <div className="py-6 text-center">
      <Simbolo className="mx-auto mb-6 h-20 w-auto" />
      <h2 className="font-serif text-4xl font-light">Até breve</h2>
      <p className="mt-4 text-tinta-suave">
        {servico.nome}
        <br />
        {dataLonga(slot.inicio)}, às {hora(slot.inicio)}
      </p>
      <p className="mt-4 text-xs text-tinta-suave">
        Precisa de remarcar?{" "}
        <a href="https://wa.me/message/FVJXJO2U6T2VD1" target="_blank" rel="noopener noreferrer" className="underline hover:text-tinta">Fale connosco por WhatsApp</a>.
      </p>
      <button onClick={fechar} className="btn btn-linha mt-8">Fechar</button>
    </div>
  );
}

const PERIODOS = ["Manhã", "Tarde", "Indiferente"] as const;

// Marcação por WhatsApp: o cliente indica preferências e a mensagem segue já escrita.
function PedidoWhatsApp({ servico }: { servico: Servico }) {
  const dias = useMemo(() => {
    const hoje = new Date();
    const out: Date[] = [];
    for (let i = 0; out.length < 14 && i < 21; i++) {
      const d = new Date(hoje);
      d.setDate(hoje.getDate() + i);
      if (d.getDay() !== 0) out.push(d);
    }
    return out;
  }, []);
  const [dia, setDia] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number]>("Indiferente");
  const [nome, setNome] = useState("");

  const linhas = [`Olá! Gostaria de marcar: ${servico.nome}.`];
  if (dia) linhas.push(`Dia preferido: ${dataLonga(`${dia}T12:00:00`)}.`);
  if (periodo !== "Indiferente") linhas.push(`Período: ${periodo.toLowerCase()}.`);
  if (nome.trim()) linhas.push(`Nome: ${nome.trim()}.`);
  const href = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(linhas.join("\n"))}`;

  return (
    <div>
      <p className="rotulo text-ouro-escuro">{servico.nome} · {preco(servico)}</p>
      <h2 className="mb-2 mt-1 font-serif text-3xl font-light">Quando lhe dá jeito?</h2>
      <p className="mb-6 text-sm text-tinta-suave">Envie o pedido por WhatsApp e confirmamos consigo o horário.</p>

      <p className="rotulo mb-2 text-tinta-suave">Dia preferido (opcional)</p>
      <div className="-mx-6 mb-6 flex gap-2 overflow-x-auto px-6 pb-2" role="listbox" aria-label="Dia preferido">
        {dias.map((d) => {
          const iso = diaISO(d);
          const ativo = iso === dia;
          return (
            <button
              key={iso}
              role="option"
              aria-selected={ativo}
              onClick={() => setDia(ativo ? null : iso)}
              className={`flex w-14 shrink-0 flex-col items-center border py-2 transition ${ativo ? "border-tinta bg-tinta text-creme" : "border-ouro/40 hover:border-tinta"}`}
            >
              <span className="text-[0.6rem] uppercase tracking-widest">{d.toLocaleDateString("pt-PT", { weekday: "long", timeZone: TZ }).slice(0, 3)}</span>
              <span className="font-serif text-xl">{d.toLocaleDateString("pt-PT", { day: "numeric", timeZone: TZ })}</span>
            </button>
          );
        })}
      </div>

      <p className="rotulo mb-2 text-tinta-suave">Período</p>
      <div className="mb-6 grid grid-cols-3 gap-2">
        {PERIODOS.map((p) => (
          <button
            key={p}
            onClick={() => setPeriodo(p)}
            aria-pressed={p === periodo}
            className={`border py-2 text-sm transition ${p === periodo ? "border-tinta bg-tinta text-creme" : "border-ouro/40 hover:border-tinta"}`}
          >
            {p}
          </button>
        ))}
      </div>

      <label className="mb-8 block">
        <span className="rotulo text-tinta-suave">Nome (opcional)</span>
        <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" className="mt-1 w-full border-b border-tinta/30 bg-transparent py-2 outline-none focus:border-ouro-escuro" />
      </label>

      <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-cheio w-full">
        Continuar no WhatsApp
      </a>
    </div>
  );
}
