"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/agenda";
import { usePainel } from "@/components/Painel";
import { Etiqueta, REGRAS } from "@/components/painel/fiabilidade";
import { CartaoFicha, ApagarCliente } from "@/components/painel/CartaoFicha";
import {
  Campo, Erro, ESTADOS, classeInput, dataCurta, euros, lerInstante, lerPeriodo, linkWhatsApp, nomeMetodo, normalizarTelefone,
} from "@/components/painel/util";

export type ResumoCliente = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  birthday: string | null;
  marketing_ok: boolean;
  notes: string | null;
  visits: number;
  total_cents: number;
  last_visit: string | null;
  next_visit: string | null;
  no_shows: number;
  last_service: string | null;
  return_due: string | null;
  last_contacted_at: string | null;
  no_shows_6m: number;
  late_cancels_6m: number;
  cancels_6m: number;
  visits_6m: number;
};

const dataOuTraco = (t: string | null) => (t ? dataCurta(lerInstante(t)) : "—");
const semAcentos = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function Clientes({ selecionado, onSelecionar }: { selecionado: string | null; onSelecionar: (id: string | null) => void }) {
  const sb = supabase()!;
  const { clinica } = usePainel();
  const [lista, setLista] = useState<ResumoCliente[] | null>(null);
  const [erro, setErro] = useState(false);
  const [busca, setBusca] = useState("");
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    sb.from("client_overview").select("*").eq("clinic_id", clinica).order("name")
      .then(({ data, error }) => { if (error) setErro(true); else setLista(data as ResumoCliente[]); });
  }, [sb, clinica, versao]);

  const filtrados = useMemo(() => {
    const q = semAcentos(busca.trim());
    const d = busca.replace(/\D/g, "");
    return (lista ?? []).filter((c) => !q || semAcentos(c.name).includes(q) || (d.length >= 3 && c.phone.includes(d)));
  }, [lista, busca]);

  const atual = lista?.find((c) => c.id === selecionado);
  if (selecionado && atual) {
    return <Ficha c={atual} voltar={() => onSelecionar(null)} onGravada={() => setVersao((v) => v + 1)} onApagada={() => { onSelecionar(null); setVersao((v) => v + 1); }} />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-light">Clientes</h1>
        {lista && <span className="text-sm text-tinta-suave">{lista.length} no total</span>}
      </div>
      <input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Procurar por nome ou telemóvel"
        className={`${classeInput} mt-6`}
        aria-label="Procurar cliente"
      />
      {erro && <Erro>Não foi possível carregar as clientes.</Erro>}
      {lista === null && !erro && <p className="mt-6 text-tinta-suave">A carregar…</p>}
      {lista?.length === 0 && <p className="mt-6 text-tinta-suave">Ainda não há clientes. Aparecem aqui quando regista a primeira marcação.</p>}
      <ul className="mt-4 divide-y divide-ouro/20">
        {filtrados.map((c) => (
          <li key={c.id}>
            <button onClick={() => onSelecionar(c.id)} className="flex w-full flex-wrap items-baseline justify-between gap-x-4 py-3 text-left hover:text-ouro-escuro">
              <span>
                <span className="font-serif text-xl">{c.name}</span>
                <span className="ml-3"><Etiqueta factos={c} /></span>
                <span className="ml-3 text-sm text-tinta-suave">{c.phone}</span>
              </span>
              <span className="text-sm text-tinta-suave">
                {c.visits} {c.visits === 1 ? "visita" : "visitas"} · última {dataOuTraco(c.last_visit)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

type Historico = { id: string; inicio: Date; estado: string; servico: string; pago: number | null; metodo: string | null; quem: string | null; tarde: boolean };

function Ficha({ c, voltar, onGravada, onApagada }: { c: ResumoCliente; voltar: () => void; onGravada: () => void; onApagada: () => void }) {
  const sb = supabase()!;
  const [historico, setHistorico] = useState<Historico[] | null>(null);
  const [estado, setEstado] = useState<"" | "a gravar" | "gravado" | "erro" | "telefone">("");

  useEffect(() => {
    sb.from("appointments").select("id, period, status, price_cents, payment_method, cancelled_by, late_cancel, services(name)").eq("client_id", c.id)
      .then(({ data }) => {
        const h = (data ?? []).map((a) => ({
          id: a.id,
          inicio: lerPeriodo(a.period).inicio,
          estado: a.status,
          servico: (a.services as unknown as { name: string } | null)?.name ?? "",
          pago: a.price_cents,
          metodo: a.payment_method,
          quem: a.cancelled_by,
          tarde: a.late_cancel,
        }));
        setHistorico(h.sort((a, b) => b.inicio.getTime() - a.inicio.getTime()));
      });
  }, [sb, c.id]);

  async function gravar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const phone = normalizarTelefone(String(f.get("phone")));
    if (!phone) return setEstado("telefone");
    setEstado("a gravar");
    const { error } = await sb.from("clients").update({
      name: String(f.get("name")).trim(),
      phone,
      email: String(f.get("email")).trim() || null,
      birthday: String(f.get("birthday")) || null,
      marketing_ok: f.get("marketing_ok") === "on",
      notes: String(f.get("notes")).trim() || null,
    }).eq("id", c.id);
    setEstado(error ? "erro" : "gravado");
    if (!error) onGravada();
  }

  const ticket = c.visits ? Math.round(c.total_cents / c.visits) : null;

  return (
    <div>
      <button onClick={voltar} className="rotulo text-tinta-suave hover:text-tinta">← Todas as clientes</button>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-light">{c.name}</h1>
        <a href={linkWhatsApp(c.phone)} target="_blank" rel="noopener noreferrer" className="btn btn-linha !px-5 !py-3">WhatsApp</a>
      </div>
      <div className="mt-3"><Etiqueta factos={c} detalhe /></div>
      <details className="mt-2 text-xs text-tinta-suave">
        <summary className="cursor-pointer">Como é calculada</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">{REGRAS.map((r) => <li key={r}>{r}</li>)}</ul>
        <p className="mt-2">Classificação interna. Só conta o que foi registado no painel. A cliente tem direito a ver os dados que guardamos sobre ela (RGPD).</p>
      </details>

      <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-ouro/30 py-6 sm:grid-cols-4">
        {[
          ["Visitas", String(c.visits)],
          ["Total gasto", euros(c.total_cents)],
          ["Valor médio", euros(ticket)],
          ["Faltas", String(c.no_shows)],
          ["Última visita", dataOuTraco(c.last_visit)],
          ["Último tratamento", c.last_service ?? "—"],
          ["Voltar a partir de", dataOuTraco(c.return_due)],
          ["Próxima marcação", dataOuTraco(c.next_visit)],
        ].map(([t, v]) => (
          <div key={t}>
            <dt className="rotulo text-tinta-suave">{t}</dt>
            <dd className="mt-1 font-serif text-2xl">{v}</dd>
          </div>
        ))}
      </dl>

      <form onSubmit={gravar} className="mt-8 grid gap-5 sm:grid-cols-2" key={c.id}>
        <Campo rotulo="Nome" name="name" defaultValue={c.name} required />
        <Campo rotulo="Telemóvel" name="phone" type="tel" defaultValue={c.phone} required />
        <Campo rotulo="Email (opcional)" name="email" type="email" defaultValue={c.email ?? ""} />
        <Campo rotulo="Data de aniversário" name="birthday" type="date" defaultValue={c.birthday ?? ""} />
        <label className="block sm:col-span-2">
          <span className="rotulo text-tinta-suave">Notas (alergias, preferências…)</span>
          <textarea name="notes" defaultValue={c.notes ?? ""} rows={3} className={classeInput} />
        </label>
        <label className="flex gap-3 text-sm leading-relaxed text-tinta-suave sm:col-span-2">
          <input type="checkbox" name="marketing_ok" defaultChecked={c.marketing_ok} className="mt-1 accent-ouro-escuro" />
          A cliente aceitou receber mensagens da clínica (aniversário, lembretes de retorno, novidades). Sem isto, não aparece em &quot;Para contactar&quot;.
        </label>
        {estado === "telefone" && <p className="text-sm text-red-800 sm:col-span-2">Telemóvel inválido.</p>}
        {estado === "erro" && <p className="text-sm text-red-800 sm:col-span-2">Não foi possível gravar. Esse telemóvel pode já pertencer a outra cliente.</p>}
        <div className="flex items-center gap-4 sm:col-span-2">
          <button type="submit" disabled={estado === "a gravar"} className="btn btn-cheio">{estado === "a gravar" ? "A gravar…" : "Gravar ficha"}</button>
          {estado === "gravado" && <span className="text-sm text-ouro-escuro">Gravado.</span>}
        </div>
      </form>

      <CartaoFicha clienteId={c.id} nome={c.name} telefone={c.phone} />

      <h2 className="rotulo mt-12 text-ouro-escuro">Histórico</h2>
      {historico === null && <p className="mt-2 text-tinta-suave">A carregar…</p>}
      {historico?.length === 0 && <p className="mt-2 text-sm text-tinta-suave">Sem marcações.</p>}
      <ul className="mt-2 divide-y divide-ouro/20">
        {historico?.map((h) => (
          <li key={h.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3 text-sm">
            <span><span className="font-serif text-lg">{dataCurta(h.inicio)}</span> · {h.servico}</span>
            <span className="text-tinta-suave">
              {ESTADOS[h.estado]}{h.estado === "done" && ` · ${euros(h.pago)} · ${nomeMetodo(h.metodo)}`}
              {h.estado === "cancelled" && h.quem && ` pela ${h.quem === "cliente" ? "cliente" : "clínica"}${h.tarde ? ", em cima da hora" : ""}`}
            </span>
          </li>
        ))}
      </ul>

      <ApagarCliente clienteId={c.id} nome={c.name} onApagada={onApagada} />
    </div>
  );
}
