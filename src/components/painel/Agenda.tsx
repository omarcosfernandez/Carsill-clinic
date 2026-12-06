"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/agenda";
import { usePainel } from "@/components/Painel";
import { Etiqueta, type Factos } from "@/components/painel/fiabilidade";
import {
  Campo, Erro, ESTADOS, METODOS, classeInput, diaLisboa, euros, horaLisboa, lerPeriodo, linkWhatsApp,
  lisboaParaISO, nomeMetodo, normalizarTelefone, somaDias, tituloDia, type Servico,
} from "@/components/painel/util";

type Marcacao = {
  id: string;
  inicio: Date;
  fim: Date;
  estado: string;
  servico: string;
  precoServico: number | null;
  clienteId: string;
  cliente: string;
  telefone: string;
  notas: string | null;
  pago: number | null;
  metodo: string | null;
  quem: string | null;
  tarde: boolean;
};

export function Agenda() {
  const sb = supabase()!;
  const { clinica, servicos } = usePainel();
  const hoje = useMemo(() => diaLisboa(new Date()), []);
  const [inicioSemana, setInicioSemana] = useState(hoje);
  const [marcacoes, setMarcacoes] = useState<Marcacao[] | null>(null);
  const [factos, setFactos] = useState<Record<string, Factos>>({});
  const [erro, setErro] = useState(false);
  const [formAberto, setFormAberto] = useState(false);
  const [versao, setVersao] = useState(0);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);

  useEffect(() => {
    let vivo = true;
    const de = lisboaParaISO(inicioSemana, "00:00");
    const ate = lisboaParaISO(somaDias(inicioSemana, 7), "00:00");
    sb.from("appointments")
      .select("id, period, status, notes, price_cents, payment_method, cancelled_by, late_cancel, services(name, price_cents), clients(id, name, phone)")
      .eq("clinic_id", clinica)
      .overlaps("period", `[${de},${ate})`)
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error) return setErro(true);
        setErro(false);
        const lista = (data ?? []).map((a) => {
          const svc = a.services as unknown as { name: string; price_cents: number | null } | null;
          const cli = a.clients as unknown as { id: string; name: string; phone: string } | null;
          return {
            id: a.id,
            ...lerPeriodo(a.period),
            estado: a.status,
            servico: svc?.name ?? "",
            precoServico: svc?.price_cents ?? null,
            clienteId: cli?.id ?? "",
            cliente: cli?.name ?? "",
            telefone: cli?.phone ?? "",
            notas: a.notes,
            pago: a.price_cents,
            metodo: a.payment_method,
            quem: a.cancelled_by,
            tarde: a.late_cancel,
          };
        });
        setMarcacoes(lista.sort((a, b) => a.inicio.getTime() - b.inicio.getTime()));
        const ids = [...new Set(lista.map((m) => m.clienteId).filter(Boolean))];
        if (ids.length)
          sb.from("client_overview").select("id, visits, no_shows_6m, late_cancels_6m, cancels_6m").in("id", ids)
            .then(({ data: f }) => vivo && setFactos(Object.fromEntries((f ?? []).map((x) => [x.id, x as Factos]))));
      });
    return () => { vivo = false; };
  }, [sb, clinica, inicioSemana, versao]);

  async function atualizar(id: string, campos: Record<string, unknown>) {
    const { error } = await sb.from("appointments").update(campos).eq("id", id);
    if (error) setErro(true);
    recarregar();
  }

  const dias = Array.from({ length: 7 }, (_, i) => somaDias(inicioSemana, i));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-light">Agenda</h1>
        <button onClick={() => setFormAberto((v) => !v)} className="btn btn-cheio">
          {formAberto ? "Fechar" : "Nova marcação"}
        </button>
      </div>

      {formAberto && (
        <NovaMarcacao
          servicos={servicos}
          diaInicial={hoje}
          onGravada={(dia) => {
            setFormAberto(false);
            if (dia < inicioSemana || dia >= somaDias(inicioSemana, 7)) setInicioSemana(dia);
            recarregar();
          }}
        />
      )}

      <div className="mt-8 flex items-center justify-between border-y border-ouro/30 py-3 text-sm">
        <button onClick={() => setInicioSemana(somaDias(inicioSemana, -7))} className="rotulo hover:text-ouro-escuro">← Anterior</button>
        {inicioSemana !== hoje && <button onClick={() => setInicioSemana(hoje)} className="rotulo text-ouro-escuro">Hoje</button>}
        <button onClick={() => setInicioSemana(somaDias(inicioSemana, 7))} className="rotulo hover:text-ouro-escuro">Seguinte →</button>
      </div>

      {erro && <Erro>Não foi possível carregar ou gravar. Tente de novo.</Erro>}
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
                {doDia.map((m) => <Linha key={m.id} m={m} factos={factos[m.clienteId]} atualizar={(c) => atualizar(m.id, c)} />)}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function Linha({ m, factos, atualizar }: { m: Marcacao; factos?: Factos; atualizar: (campos: Record<string, unknown>) => void }) {
  const { abrirCliente } = usePainel();
  const [acao, setAcao] = useState<null | "concluir" | "cancelar">(null);
  const ativa = m.estado === "booked" || m.estado === "confirmed";

  return (
    <li className={`py-3 ${m.estado === "no_show" || m.estado === "cancelled" ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="w-28 shrink-0 font-serif text-xl">{horaLisboa(m.inicio)}–{horaLisboa(m.fim)}</span>
        <span className="min-w-0 flex-1">
          <button onClick={() => abrirCliente(m.clienteId)} className="text-left hover:text-ouro-escuro">
            <span className="underline decoration-ouro/40 underline-offset-4">{m.cliente}</span> · {m.servico}
          </button>
          {factos && <span className="ml-2"><Etiqueta factos={factos} /></span>}
          <a href={linkWhatsApp(m.telefone)} target="_blank" rel="noopener noreferrer" className="block text-sm text-tinta-suave underline hover:text-tinta">{m.telefone}</a>
          {m.notas && <span className="block text-sm text-tinta-suave">{m.notas}</span>}
          {m.estado === "done" && <span className="block text-sm text-ouro-escuro">Concluída · {euros(m.pago)} · {nomeMetodo(m.metodo)}</span>}
          {m.estado === "no_show" && <span className="block text-sm text-red-800">Faltou</span>}
          {m.estado === "cancelled" && (
            <span className="block text-sm text-red-800">
              Cancelada{m.quem && ` pela ${m.quem === "cliente" ? "cliente" : "clínica"}`}{m.tarde && ", em cima da hora"}
            </span>
          )}
        </span>
        {ativa && acao === null && (
          <span className="flex gap-4">
            <button onClick={() => setAcao("concluir")} className="rotulo text-ouro-escuro hover:text-tinta">Concluir</button>
            <button onClick={() => atualizar({ status: "no_show" })} className="rotulo text-tinta-suave hover:text-red-800">Faltou</button>
            <button onClick={() => setAcao("cancelar")} className="rotulo text-tinta-suave hover:text-red-800">Cancelou</button>
          </span>
        )}
        {!ativa && (
          <button onClick={() => atualizar({ status: "confirmed", price_cents: null, payment_method: null, paid_at: null, cancelled_by: null, late_cancel: false, cancelled_at: null })} className="rotulo text-tinta-suave hover:text-tinta" title={`Estado atual: ${ESTADOS[m.estado]}`}>
            Desfazer
          </button>
        )}
        {acao === "cancelar" && (
          <span className="flex w-full flex-wrap gap-x-4 gap-y-2 text-sm sm:w-auto">
            <span className="text-tinta-suave">Quem cancelou?</span>
            {([
              ["Cliente, com antecedência", "cliente", false],
              ["Cliente, em cima da hora (menos de 24h)", "cliente", true],
              ["A clínica", "clinica", false],
            ] as const).map(([rotulo, quem, tarde]) => (
              <button
                key={rotulo}
                onClick={() => { setAcao(null); atualizar({ status: "cancelled", cancelled_by: quem, late_cancel: tarde, cancelled_at: new Date().toISOString() }); }}
                className="text-red-800 underline"
              >
                {rotulo}
              </button>
            ))}
            <button onClick={() => setAcao(null)} className="text-tinta-suave underline">Voltar</button>
          </span>
        )}
      </div>
      {acao === "concluir" && <Concluir preco={m.precoServico} onCancelar={() => setAcao(null)} onGravar={(c) => { setAcao(null); atualizar(c); }} />}
    </li>
  );
}

function Concluir({ preco, onGravar, onCancelar }: {
  preco: number | null; onGravar: (campos: Record<string, unknown>) => void; onCancelar: () => void;
}) {
  function gravar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const valor = Math.round(Number(String(f.get("valor")).replace(",", ".")) * 100);
    if (!Number.isFinite(valor) || valor < 0) return;
    onGravar({ status: "done", price_cents: valor, payment_method: f.get("metodo"), paid_at: new Date().toISOString() });
  }
  return (
    <form onSubmit={gravar} className="mt-3 grid gap-4 border border-ouro/30 bg-creme-escuro/40 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <Campo rotulo="Valor pago (€)" name="valor" inputMode="decimal" defaultValue={preco != null ? String(preco / 100).replace(".", ",") : ""} required />
      <label className="block">
        <span className="rotulo text-tinta-suave">Pagamento</span>
        <select name="metodo" defaultValue="mbway" className={classeInput}>
          {METODOS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
      </label>
      <span className="flex gap-3">
        <button type="submit" className="btn btn-cheio !px-5 !py-3">Gravar</button>
        <button type="button" onClick={onCancelar} className="text-sm text-tinta-suave underline">Voltar</button>
      </span>
    </form>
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
        <select name="servico" required className={classeInput}>
          {servicos.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.duration_min} min)</option>)}
        </select>
      </label>
      <Campo rotulo="Dia" name="dia" type="date" defaultValue={diaInicial} required />
      <Campo rotulo="Hora" name="hora" type="time" step={900} min="08:00" max="19:00" defaultValue="10:00" required />
      <Campo rotulo="Nome da cliente" name="nome" autoComplete="off" required />
      <Campo rotulo="Telemóvel" name="telefone" type="tel" placeholder="912 345 678" required />
      <Campo rotulo="Notas (opcional)" name="notas" className="sm:col-span-2" />
      {erro && <p className="text-sm text-red-800 sm:col-span-2" role="alert">{erro}</p>}
      <button type="submit" disabled={aGravar} className="btn btn-cheio sm:col-span-2">{aGravar ? "A gravar…" : "Gravar marcação"}</button>
    </form>
  );
}
