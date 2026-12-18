"use client";

// Painel da dona: quem voltou e quem sumiu, ticket médio, tratamentos mais feitos, prémios e aniversários.
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/agenda";
import { usePainel } from "@/components/Painel";
import { Erro, TZ, dataNumerica, euros } from "@/components/painel/util";

type Linha = {
  id: string; name: string; phone: string; email: string | null; birthday: string | null; marketing_ok: boolean;
  card_joined_at: string; saldo: number; ultima_visita: string | null; visitas: number; total_cents: number; premios_entregues: number;
};
type Visita = { client_id: string; amount_cents: number; items: { name: string }[] | null; created_at: string };

const DIA = 86400e3;

export function CartaoPainel() {
  const sb = supabase()!;
  const { clinica, abrirCliente } = usePainel();
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [premio, setPremio] = useState(15);
  const [erro, setErro] = useState(false);
  const [agora, setAgora] = useState(0);

  useEffect(() => {
    const desde = new Date(Date.now() - 90 * DIA).toISOString();
    Promise.all([
      sb.from("cartao_resumo").select("*").eq("clinic_id", clinica).order("name"),
      sb.from("stamp_movements").select("client_id, amount_cents, items, created_at").eq("clinic_id", clinica)
        .eq("kind", "visita").is("voided_at", null).gte("created_at", desde),
      sb.from("loyalty_settings").select("selos_premio").eq("clinic_id", clinica).maybeSingle(),
    ]).then(([r, v, s]) => {
      if (r.error || v.error) return setErro(true);
      setAgora(Date.now());
      setLinhas(r.data as Linha[]);
      setVisitas(v.data as Visita[]);
      if (s.data) setPremio(s.data.selos_premio);
    });
  }, [sb, clinica]);

  const k = useMemo(() => {
    if (!linhas) return null;
    const dias = (l: Linha) => (l.ultima_visita ? (agora - new Date(l.ultima_visita).getTime()) / DIA : null);
    const mes = Number(new Date(agora).toLocaleDateString("en-CA", { timeZone: TZ, month: "2-digit" }));
    const contagem = new Map<string, number>();
    for (const v of visitas) for (const i of v.items ?? []) contagem.set(i.name, (contagem.get(i.name) ?? 0) + 1);
    const total90 = visitas.reduce((t, v) => t + v.amount_cents, 0);
    return {
      recentes: linhas.filter((l) => dias(l) !== null && dias(l)! <= 7),
      meio: linhas.filter((l) => dias(l) !== null && dias(l)! > 7 && dias(l)! <= 30),
      sumiram: linhas.filter((l) => dias(l) !== null && dias(l)! > 30).sort((a, b) => dias(b)! - dias(a)!),
      semVisita: linhas.filter((l) => dias(l) === null),
      ticket90: visitas.length ? Math.round(total90 / visitas.length) : null,
      visitas90: visitas.length,
      top: [...contagem.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6),
      porEntregar: linhas.filter((l) => l.saldo >= premio),
      aUmSelo: linhas.filter((l) => l.saldo % premio === premio - 1),
      aniversarios: linhas.filter((l) => l.birthday && Number(l.birthday.slice(5, 7)) === mes)
        .sort((a, b) => a.birthday!.slice(8).localeCompare(b.birthday!.slice(8))),
    };
  }, [linhas, visitas, premio, agora]);

  function exportar() {
    if (!linhas) return;
    const cab = ["Nome", "Telemóvel", "Email", "Data de nascimento", "Aceita mensagens", "Aderiu", "Selos", "Visitas", "Total pago (€)", "Última visita", "Prémios entregues"];
    const cel = (v: string | number | null) => `"${String(v ?? "").replaceAll('"', '""')}"`;
    const data = (t: string | null) => (t ? dataNumerica(new Date(t)) : "");
    const corpo = linhas.map((l) => [
      l.name, l.phone, l.email, l.birthday ? l.birthday.split("-").reverse().join("/") : "", l.marketing_ok ? "Sim" : "Não",
      data(l.card_joined_at), l.saldo, l.visitas, (l.total_cents / 100).toFixed(2).replace(".", ","), data(l.ultima_visita), l.premios_entregues,
    ].map(cel).join(";"));
    // ";" e BOM: o Excel em português abre com acentos e colunas certas
    const blob = new Blob(["\uFEFF" + [cab.map(cel).join(";"), ...corpo].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `cartao-clientes-${new Date().toLocaleDateString("en-CA", { timeZone: TZ })}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  if (erro) return <Erro>Não foi possível carregar o cartão de cliente.</Erro>;
  if (!k || !linhas) return <p className="text-tinta-suave">A carregar…</p>;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl font-light">Cartão de cliente</h1>
        <button onClick={exportar} className="btn btn-linha !px-5 !py-3">Exportar CSV</button>
      </div>
      <p className="mt-2 text-sm text-tinta-suave">{linhas.length} {linhas.length === 1 ? "cliente aderiu" : "clientes aderiram"} ao cartão.</p>

      <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-ouro/30 py-6 sm:grid-cols-4">
        {[
          ["Vieram nos últimos 7 dias", String(k.recentes.length)],
          ["Há 8 a 30 dias", String(k.meio.length)],
          ["Há mais de 30 dias", String(k.sumiram.length)],
          ["Ticket médio (90 dias)", euros(k.ticket90)],
        ].map(([t, v]) => (
          <div key={t}>
            <dt className="rotulo text-tinta-suave">{t}</dt>
            <dd className="mt-1 font-serif text-3xl">{v}</dd>
          </div>
        ))}
      </dl>
      {k.semVisita.length > 0 && <p className="mt-3 text-xs text-tinta-suave">{k.semVisita.length} aderiram mas ainda não registaram nenhuma visita com o cartão.</p>}

      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <Lista titulo="Prémios por entregar" vazio="Nenhum prémio por entregar." itens={k.porEntregar.map((l) => [l, `${Math.floor(l.saldo / premio)} prémio(s)`])} abrir={abrirCliente} />
        <Lista titulo="A 1 selo do prémio" vazio="Ninguém a 1 selo." itens={k.aUmSelo.map((l) => [l, `${l.saldo % premio}/${premio}`])} abrir={abrirCliente} />
        <Lista titulo="Aniversariantes do mês" vazio="Nenhum aniversário este mês." itens={k.aniversarios.map((l) => [l, `dia ${Number(l.birthday!.slice(8))}`])} abrir={abrirCliente} />
        <section>
          <h2 className="rotulo text-ouro-escuro">Tratamentos mais feitos (90 dias)</h2>
          {k.top.length === 0 ? <p className="mt-2 text-sm text-tinta-suave/70">Sem visitas registadas.</p> : (
            <ol className="mt-2 divide-y divide-ouro/20">
              {k.top.map(([nome, n]) => (
                <li key={nome} className="flex justify-between py-2 text-sm"><span>{nome}</span><span className="text-tinta-suave">{n}</span></li>
              ))}
            </ol>
          )}
          <p className="mt-2 text-xs text-tinta-suave">{k.visitas90} visitas com cartão nos últimos 90 dias.</p>
        </section>
        <Lista
          titulo="Sumiram: mais de 30 dias sem vir"
          vazio="Ninguém."
          itens={k.sumiram.map((l) => [l, `última a ${dataNumerica(new Date(l.ultima_visita!))}`])}
          abrir={abrirCliente}
        />
        <Lista titulo="Voltaram nos últimos 7 dias" vazio="Ninguém esta semana." itens={k.recentes.map((l) => [l, dataNumerica(new Date(l.ultima_visita!))])} abrir={abrirCliente} />
      </div>
      <p className="mt-10 text-xs text-tinta-suave">As mensagens para estas clientes estão em &quot;Para contactar&quot;, só para quem deu consentimento.</p>
    </div>
  );
}

function Lista({ titulo, vazio, itens, abrir }: { titulo: string; vazio: string; itens: [Linha, string][]; abrir: (id: string) => void }) {
  return (
    <section>
      <h2 className="rotulo text-ouro-escuro">{titulo} {itens.length > 0 && `(${itens.length})`}</h2>
      {itens.length === 0 ? <p className="mt-2 text-sm text-tinta-suave/70">{vazio}</p> : (
        <ul className="mt-2 divide-y divide-ouro/20">
          {itens.slice(0, 12).map(([l, d]) => (
            <li key={l.id}>
              <button onClick={() => abrir(l.id)} className="flex w-full justify-between gap-3 py-2 text-left text-sm hover:text-ouro-escuro">
                <span className="font-serif text-lg">{l.name}</span><span className="text-tinta-suave">{d}</span>
              </button>
            </li>
          ))}
          {itens.length > 12 && <li className="py-2 text-xs text-tinta-suave">e mais {itens.length - 12} (veja no CSV)</li>}
        </ul>
      )}
    </section>
  );
}
