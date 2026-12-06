"use client";

// Painel da clínica: a profissional regista aqui as marcações que confirmou por WhatsApp.
// Só membros da clínica (tabela clinic_members) veem ou gravam dados: as regras RLS da base garantem-no.
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Simbolo } from "@/components/Marca";
import { CLINICA, supabase } from "@/lib/agenda";

const TZ = "Europe/Lisbon";

type Servico = { id: string; name: string; duration_min: number };
type Marcacao = {
  id: string;
  inicio: Date;
  fim: Date;
  servico: string;
  cliente: string;
  telefone: string;
  notas: string | null;
};

// "2026-12-09" no fuso de Lisboa
const diaLisboa = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const horaLisboa = (d: Date) => d.toLocaleTimeString("pt-PT", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const tituloDia = (iso: string) => {
  const t = new Date(`${iso}T12:00:00Z`).toLocaleDateString("pt-PT", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const somaDias = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Postgres devolve "2026-12-07 10:00:00+00"; o JavaScript precisa de "2026-12-07T10:00:00+00:00".
const lerInstante = (t: string) => new Date(t.trim().replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));

// Converte dia + hora de Lisboa para um instante UTC, seja qual for o fuso do aparelho.
function lisboaParaISO(dia: string, hora: string) {
  const alvo = Date.parse(`${dia}T${hora}:00Z`);
  let t = alvo;
  for (let i = 0; i < 2; i++) {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
        .formatToParts(new Date(t))
        .map((x) => [x.type, x.value]),
    );
    const visto = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
    t += alvo - visto;
  }
  return new Date(t).toISOString();
}

// Telemóvel em formato internacional: "912 345 678" → "+351912345678"
function normalizarTelefone(v: string) {
  const t = v.replace(/[\s-]/g, "");
  const n = t.startsWith("+") ? t : t.startsWith("00") ? `+${t.slice(2)}` : `+351${t}`;
  return /^\+\d{9,15}$/.test(n) ? n : null;
}

export function Painel() {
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
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Simbolo className="h-7 w-auto" />
            <span className="font-serif text-2xl font-light texto-ouro">Carsill</span>
            <span className="rotulo ml-2 text-tinta-suave">Painel</span>
          </div>
          {sessao && (
            <button onClick={() => sb?.auth.signOut()} className="rotulo text-tinta-suave hover:text-tinta">Sair</button>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">
        {!sb && <p className="text-tinta-suave">O painel precisa da base de dados configurada.</p>}
        {sb && sessao === null && <Entrar />}
        {sb && sessao && <Agenda />}
      </main>
    </div>
  );
}

function Entrar() {
  const [erro, setErro] = useState<string | null>(null);
  const [aEntrar, setAEntrar] = useState(false);

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setAEntrar(true);
    setErro(null);
    const { error } = await supabase()!.auth.signInWithPassword({
      email: String(f.get("email")).trim(),
      password: String(f.get("password")),
    });
    if (error) setErro("Email ou palavra-passe errados.");
    setAEntrar(false);
  }

  return (
    <form onSubmit={entrar} className="mx-auto max-w-sm space-y-5 py-10">
      <h1 className="font-serif text-4xl font-light">Entrar</h1>
      <Campo rotulo="Email" name="email" type="email" autoComplete="email" required />
      <Campo rotulo="Palavra-passe" name="password" type="password" autoComplete="current-password" required />
      {erro && <p className="text-sm text-red-800" role="alert">{erro}</p>}
      <button type="submit" disabled={aEntrar} className="btn btn-cheio w-full">{aEntrar ? "A entrar…" : "Entrar"}</button>
    </form>
  );
}

function Agenda() {
  const sb = supabase()!;
  const hoje = useMemo(() => diaLisboa(new Date()), []);
  const [inicioSemana, setInicioSemana] = useState(hoje);
  const [clinica, setClinica] = useState<string | null | undefined>(undefined);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [marcacoes, setMarcacoes] = useState<Marcacao[] | null>(null);
  const [erro, setErro] = useState(false);
  const [formAberto, setFormAberto] = useState(false);
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  // Clínica e serviços
  useEffect(() => {
    (async () => {
      const { data: c } = await sb.from("clinics").select("id").eq("slug", CLINICA).single();
      const { data: m } = await sb.from("clinic_members").select("clinic_id").eq("clinic_id", c?.id ?? "").maybeSingle();
      if (!c || !m) return setClinica(null);
      setClinica(c.id);
      const { data: s } = await sb.from("services").select("id, name, duration_min, bookable").eq("clinic_id", c.id).order("position");
      setServicos((s ?? []).filter((x) => x.bookable));
    })();
  }, [sb]);

  // Marcações da semana visível
  useEffect(() => {
    if (!clinica) return;
    let vivo = true;
    const de = lisboaParaISO(inicioSemana, "00:00");
    const ate = lisboaParaISO(somaDias(inicioSemana, 7), "00:00");
    sb.from("appointments")
      .select("id, period, notes, services(name), clients(name, phone)")
      .eq("clinic_id", clinica)
      .in("status", ["booked", "confirmed"])
      .overlaps("period", `[${de},${ate})`)
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error) return setErro(true);
        setErro(false);
        const lista = (data ?? []).map((a) => {
          const [i, f] = String(a.period).replace(/[[\]()"]/g, "").split(",");
          const svc = a.services as unknown as { name: string } | null;
          const cli = a.clients as unknown as { name: string; phone: string } | null;
          return {
            id: a.id,
            inicio: lerInstante(i),
            fim: lerInstante(f),
            servico: svc?.name ?? "",
            cliente: cli?.name ?? "",
            telefone: cli?.phone ?? "",
            notas: a.notes,
          };
        });
        setMarcacoes(lista.sort((a, b) => a.inicio.getTime() - b.inicio.getTime()));
      });
    return () => { vivo = false; };
  }, [sb, clinica, inicioSemana, versao]);

  async function cancelar(id: string) {
    const { error } = await sb.from("appointments").update({ status: "cancelled" }).eq("id", id);
    if (error) setErro(true);
    recarregar();
  }

  if (clinica === undefined) return <p className="text-tinta-suave">A carregar…</p>;
  if (clinica === null) return <p className="text-tinta-suave">Esta conta não tem acesso ao painel da clínica.</p>;

  const dias = Array.from({ length: 7 }, (_, i) => somaDias(inicioSemana, i));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-light">Marcações</h1>
        <button onClick={() => setFormAberto((v) => !v)} className="btn btn-cheio">
          {formAberto ? "Fechar" : "Nova marcação"}
        </button>
      </div>

      {formAberto && (
        <NovaMarcacao
          servicos={servicos}
          diaInicial={hoje}
          onGravada={(dia) => { setFormAberto(false); setInicioSemana(dia < inicioSemana || dia >= somaDias(inicioSemana, 7) ? dia : inicioSemana); recarregar(); }}
        />
      )}

      <div className="mt-8 flex items-center justify-between border-y border-ouro/30 py-3 text-sm">
        <button onClick={() => setInicioSemana(somaDias(inicioSemana, -7))} className="rotulo hover:text-ouro-escuro">← Anterior</button>
        {inicioSemana !== hoje && (
          <button onClick={() => setInicioSemana(hoje)} className="rotulo text-ouro-escuro">Hoje</button>
        )}
        <button onClick={() => setInicioSemana(somaDias(inicioSemana, 7))} className="rotulo hover:text-ouro-escuro">Seguinte →</button>
      </div>

      {erro && <p className="mt-4 text-sm text-red-800" role="alert">Não foi possível carregar ou gravar. Tente de novo.</p>}
      {marcacoes === null && !erro && <p className="mt-6 text-tinta-suave">A carregar…</p>}

      {marcacoes && dias.map((dia) => {
        const doDia = marcacoes.filter((m) => diaLisboa(m.inicio) === dia);
        if (doDia.length === 0 && new Date(`${dia}T12:00:00Z`).getUTCDay() === 0) return null; // domingo vazio
        return (
          <section key={dia} className="mt-8">
            <h2 className="rotulo text-ouro-escuro">{tituloDia(dia)}{dia === hoje && " · hoje"}</h2>
            {doDia.length === 0 ? (
              <p className="mt-2 text-sm text-tinta-suave/70">Sem marcações.</p>
            ) : (
              <ul className="mt-2 divide-y divide-ouro/20">
                {doDia.map((m) => <Linha key={m.id} m={m} onCancelar={() => cancelar(m.id)} />)}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function Linha({ m, onCancelar }: { m: Marcacao; onCancelar: () => void }) {
  const [confirmar, setConfirmar] = useState(false);
  return (
    <li className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3">
      <span className="w-28 shrink-0 font-serif text-xl">{horaLisboa(m.inicio)}–{horaLisboa(m.fim)}</span>
      <span className="min-w-0 flex-1">
        <span className="block">{m.cliente} · {m.servico}</span>
        <a href={`https://wa.me/${m.telefone.replace("+", "")}`} target="_blank" rel="noopener noreferrer" className="text-sm text-tinta-suave underline hover:text-tinta">{m.telefone}</a>
        {m.notas && <span className="block text-sm text-tinta-suave">{m.notas}</span>}
      </span>
      {confirmar ? (
        <span className="flex gap-3 text-sm">
          <button onClick={onCancelar} className="text-red-800 underline">Sim, cancelar</button>
          <button onClick={() => setConfirmar(false)} className="text-tinta-suave underline">Não</button>
        </span>
      ) : (
        <button onClick={() => setConfirmar(true)} className="rotulo text-tinta-suave hover:text-red-800">Cancelar</button>
      )}
    </li>
  );
}

function NovaMarcacao({ servicos, diaInicial, onGravada }: { servicos: Servico[]; diaInicial: string; onGravada: (dia: string) => void }) {
  const [erro, setErro] = useState<string | null>(null);
  const [aGravar, setAGravar] = useState(false);

  async function gravar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const telefone = normalizarTelefone(String(f.get("telefone")));
    if (!telefone) return setErro("Telemóvel inválido.");
    const dia = String(f.get("dia"));
    setAGravar(true);
    setErro(null);
    const { error } = await supabase()!.rpc("painel_marcar", {
      p_service_id: String(f.get("servico")),
      p_start: lisboaParaISO(dia, String(f.get("hora"))),
      p_name: String(f.get("nome")).trim(),
      p_phone: telefone,
      p_notes: String(f.get("notas") ?? "").trim(),
    });
    setAGravar(false);
    if (!error) return onGravada(dia);
    setErro(error.message.includes("slot_unavailable") ? "Já existe uma marcação nesse horário." : "Não foi possível gravar. Tente de novo.");
  }

  return (
    <form onSubmit={gravar} className="mt-6 grid gap-5 border border-ouro/30 bg-creme-escuro/40 p-6 sm:grid-cols-2">
      <label className="block sm:col-span-2">
        <span className="rotulo text-tinta-suave">Tratamento</span>
        <select name="servico" required className="mt-1 w-full border-b border-tinta/30 bg-transparent py-2 outline-none focus:border-ouro-escuro">
          {servicos.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.duration_min} min)</option>)}
        </select>
      </label>
      <Campo rotulo="Dia" name="dia" type="date" defaultValue={diaInicial} required />
      <Campo rotulo="Hora" name="hora" type="time" step={900} min="08:00" max="19:00" defaultValue="10:00" required />
      <Campo rotulo="Nome da cliente" name="nome" autoComplete="off" required />
      <Campo rotulo="Telemóvel" name="telefone" type="tel" placeholder="912 345 678" required />
      <label className="block sm:col-span-2">
        <span className="rotulo text-tinta-suave">Notas (opcional)</span>
        <input name="notas" className="mt-1 w-full border-b border-tinta/30 bg-transparent py-2 outline-none focus:border-ouro-escuro" />
      </label>
      {erro && <p className="text-sm text-red-800 sm:col-span-2" role="alert">{erro}</p>}
      <button type="submit" disabled={aGravar} className="btn btn-cheio sm:col-span-2">{aGravar ? "A gravar…" : "Gravar marcação"}</button>
    </form>
  );
}

function Campo({ rotulo, ...rest }: { rotulo: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="rotulo text-tinta-suave">{rotulo}</span>
      <input {...rest} className="mt-1 w-full border-b border-tinta/30 bg-transparent py-2 outline-none focus:border-ouro-escuro" />
    </label>
  );
}
