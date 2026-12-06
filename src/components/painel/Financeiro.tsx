"use client";

// Resumo de receitas do mês, a partir das marcações concluídas.
// Controlo interno: não substitui a faturação certificada pela Autoridade Tributária.
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/agenda";
import { usePainel } from "@/components/Painel";
import { Erro, METODOS, TZ, diaLisboa, euros, lerPeriodo, lisboaParaISO } from "@/components/painel/util";

type Linha = { estado: string; servico: string; pago: number | null; metodo: string | null };

const somaMes = (mes: string, n: number) => {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};
const nomeMes = (mes: string) => {
  const t = new Date(`${mes}-15T12:00:00Z`).toLocaleDateString("pt-PT", { timeZone: TZ, month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function Financeiro() {
  const sb = supabase()!;
  const { clinica } = usePainel();
  const esteMes = useMemo(() => diaLisboa(new Date()).slice(0, 7), []);
  const [mes, setMes] = useState(esteMes);
  const [linhas, setLinhas] = useState<Linha[] | null>(null);
  const [anterior, setAnterior] = useState<number | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let vivo = true;
    const carregar = (m: string) =>
      sb.from("appointments")
        .select("period, status, price_cents, payment_method, services(name)")
        .eq("clinic_id", clinica)
        .in("status", ["done", "no_show"])
        .overlaps("period", `[${lisboaParaISO(`${m}-01`, "00:00")},${lisboaParaISO(`${somaMes(m, 1)}-01`, "00:00")})`);
    Promise.all([carregar(mes), carregar(somaMes(mes, -1))]).then(([atual, ant]) => {
      if (!vivo) return;
      if (atual.error || ant.error) return setErro(true);
      setErro(false);
      const inicioMes = lisboaParaISO(`${mes}-01`, "00:00");
      setLinhas(
        (atual.data ?? [])
          .filter((a) => lerPeriodo(a.period).inicio.toISOString() >= inicioMes) // só marcações que começam neste mês
          .map((a) => ({
            estado: a.status,
            servico: (a.services as unknown as { name: string } | null)?.name ?? "",
            pago: a.price_cents,
            metodo: a.payment_method,
          })),
      );
      const inicioAnt = lisboaParaISO(`${somaMes(mes, -1)}-01`, "00:00");
      setAnterior(
        (ant.data ?? [])
          .filter((a) => a.status === "done" && lerPeriodo(a.period).inicio.toISOString() >= inicioAnt && lerPeriodo(a.period).inicio.toISOString() < inicioMes)
          .reduce((s, a) => s + (a.price_cents ?? 0), 0),
      );
    });
    return () => { vivo = false; };
  }, [sb, clinica, mes]);

  const resumo = useMemo(() => {
    if (!linhas) return null;
    const feitas = linhas.filter((l) => l.estado === "done");
    const total = feitas.reduce((s, l) => s + (l.pago ?? 0), 0);
    const porMetodo = METODOS.map(([k, n]) => [n, feitas.filter((l) => l.metodo === k).reduce((s, l) => s + (l.pago ?? 0), 0)] as const).filter(([, v]) => v > 0);
    const mapa = new Map<string, { n: number; v: number }>();
    for (const l of feitas) {
      const x = mapa.get(l.servico) ?? { n: 0, v: 0 };
      mapa.set(l.servico, { n: x.n + 1, v: x.v + (l.pago ?? 0) });
    }
    const porServico = [...mapa.entries()].sort((a, b) => b[1].v - a[1].v);
    return { total, atendimentos: feitas.length, faltas: linhas.length - feitas.length, ticket: feitas.length ? Math.round(total / feitas.length) : null, porMetodo, porServico };
  }, [linhas]);

  const variacao = resumo && anterior ? Math.round(((resumo.total - anterior) / anterior) * 100) : null;

  return (
    <div>
      <h1 className="font-serif text-4xl font-light">Financeiro</h1>
      <div className="mt-6 flex items-center justify-between border-y border-ouro/30 py-3 text-sm">
        <button onClick={() => setMes(somaMes(mes, -1))} aria-label="Mês anterior" className="px-2 text-lg hover:text-ouro-escuro">←</button>
        <span className="rotulo whitespace-nowrap text-tinta">{nomeMes(mes)}</span>
        <button onClick={() => setMes(somaMes(mes, 1))} disabled={mes >= esteMes} aria-label="Mês seguinte" className="px-2 text-lg hover:text-ouro-escuro disabled:opacity-30">→</button>
      </div>

      {erro && <Erro>Não foi possível carregar os dados.</Erro>}
      {!resumo && !erro && <p className="mt-6 text-tinta-suave">A carregar…</p>}
      {resumo && (
        <>
          <dl className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              ["Recebido", euros(resumo.total), variacao != null ? `${variacao >= 0 ? "+" : ""}${variacao}% vs. mês anterior` : null],
              ["Atendimentos", String(resumo.atendimentos), null],
              ["Valor médio", euros(resumo.ticket), null],
              ["Faltas", String(resumo.faltas), null],
            ].map(([t, v, s]) => (
              <div key={t}>
                <dt className="rotulo text-tinta-suave">{t}</dt>
                <dd className="mt-1 font-serif text-3xl">{v}</dd>
                {s && <dd className="text-xs text-tinta-suave">{s}</dd>}
              </div>
            ))}
          </dl>

          <div className="mt-12 grid gap-12 sm:grid-cols-2">
            <section>
              <h2 className="rotulo text-ouro-escuro">Por tratamento</h2>
              {resumo.porServico.length === 0 && <p className="mt-2 text-sm text-tinta-suave/70">Sem atendimentos concluídos.</p>}
              <ul className="mt-2 divide-y divide-ouro/20">
                {resumo.porServico.map(([nome, { n, v }]) => (
                  <li key={nome} className="flex justify-between gap-4 py-2 text-sm">
                    <span>{nome} <span className="text-tinta-suave">× {n}</span></span>
                    <span>{euros(v)}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="rotulo text-ouro-escuro">Por forma de pagamento</h2>
              {resumo.porMetodo.length === 0 && <p className="mt-2 text-sm text-tinta-suave/70">Sem pagamentos.</p>}
              <ul className="mt-2 divide-y divide-ouro/20">
                {resumo.porMetodo.map(([n, v]) => (
                  <li key={n} className="flex justify-between gap-4 py-2 text-sm"><span>{n}</span><span>{euros(v)}</span></li>
                ))}
              </ul>
            </section>
          </div>

          <p className="mt-12 text-xs leading-relaxed text-tinta-suave">
            Conta a partir das marcações concluídas no painel. É um controlo interno: as faturas continuam a ter de ser emitidas num programa de faturação certificado ou no Portal das Finanças.
          </p>
        </>
      )}
    </div>
  );
}
