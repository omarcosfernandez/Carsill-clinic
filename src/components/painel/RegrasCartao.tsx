"use client";

// Regras, prémios, textos das mensagens e dados legais do cartão: editáveis sem mexer no código.
import { useEffect, useState } from "react";
import { supabase } from "@/lib/agenda";
import { usePainel } from "@/components/Painel";
import { type Premio, type Regras } from "@/lib/cartao";
import { Campo, Erro, classeInput } from "@/components/painel/util";

const NUMEROS: [keyof Regras, string, string?][] = [
  ["euros_por_selo_cents", "1 selo por cada (€)", "euros"],
  ["min_selos_visita", "Mínimo de selos por visita paga"],
  ["selos_premio", "Selos para 1 prémio"],
  ["selos_boas_vindas", "Selos de boas-vindas"],
  ["selos_indicacao", "Selos para quem indica uma amiga"],
  ["selos_indicada", "Selos extra para a amiga (além das boas-vindas)"],
  ["multiplicador_aniversario", "Multiplicador no mês de aniversário"],
  ["validade_meses", "Validade de cada selo (meses)"],
  ["anular_minutos", "Minutos para anular um movimento"],
  ["confirmar_acima", "Pedir confirmação extra acima de (selos)"],
  ["dias_sem_visita", "Dias sem visita para \"Sentimos a sua falta\""],
];

const MENSAGENS: [keyof Regras, string][] = [
  ["msg_convite", "Convite para o cartão"],
  ["msg_sem_visita", "Sem visitas há algum tempo"],
  ["msg_falta_um", "Falta 1 selo"],
  ["msg_aniversario", "Aniversário"],
];

export function RegrasCartao() {
  const sb = supabase()!;
  const { clinica } = usePainel();
  const [r, setR] = useState<Regras | null>(null);
  const [premios, setPremios] = useState<Premio[]>([]);
  const [estado, setEstado] = useState<"" | "a gravar" | "gravado" | "erro">("");

  useEffect(() => {
    sb.from("loyalty_settings").select("*").eq("clinic_id", clinica).single().then(({ data }) => setR(data as Regras));
    sb.from("loyalty_rewards").select("*").eq("clinic_id", clinica).order("position").then(({ data }) => setPremios((data ?? []) as Premio[]));
  }, [sb, clinica]);

  async function gravar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const mudancas: Record<string, unknown> = { updated_at: new Date().toISOString() };
    for (const [k, , tipo] of NUMEROS) {
      const v = Number(String(f.get(k)).replace(",", "."));
      if (!Number.isFinite(v) || v < 0) return setEstado("erro");
      mudancas[k] = tipo === "euros" ? Math.round(v * 100) : Math.round(v);
    }
    for (const [k] of MENSAGENS) mudancas[k] = String(f.get(k)).trim();
    for (const k of ["nome_legal", "nif", "email_legal"]) mudancas[k] = String(f.get(k)).trim() || null;
    setEstado("a gravar");
    const { error } = await sb.from("loyalty_settings").update(mudancas).eq("clinic_id", clinica);
    if (error) return setEstado("erro");
    for (const p of premios) {
      const dados = { clinic_id: clinica, name: p.name.trim(), max_cents: p.max_cents, active: p.active, position: p.position };
      const q = p.id.startsWith("novo-") ? sb.from("loyalty_rewards").insert(dados) : sb.from("loyalty_rewards").update(dados).eq("id", p.id);
      if (dados.name && (await q).error) return setEstado("erro");
    }
    const { data } = await sb.from("loyalty_rewards").select("*").eq("clinic_id", clinica).order("position");
    setPremios((data ?? []) as Premio[]);
    setEstado("gravado");
  }

  if (!r) return <p className="text-tinta-suave">A carregar…</p>;
  const mudarPremio = (i: number, p: Partial<Premio>) => setPremios((l) => l.map((x, j) => (j === i ? { ...x, ...p } : x)));

  return (
    <form onSubmit={gravar} className="space-y-12">
      <div>
        <h1 className="font-serif text-4xl font-light">Regras do cartão</h1>
        <p className="mt-2 text-sm text-tinta-suave">As mudanças valem para os próximos movimentos. Os selos já dados não mudam.</p>
      </div>

      <section className="grid gap-5 sm:grid-cols-2">
        {NUMEROS.map(([k, rotulo, tipo]) => (
          <Campo key={k} rotulo={rotulo} name={k} inputMode="decimal" required
            defaultValue={tipo === "euros" ? String((r[k] as number) / 100).replace(".", ",") : String(r[k])} />
        ))}
      </section>

      <section>
        <h2 className="rotulo text-ouro-escuro">Prémios à escolha</h2>
        <ul className="mt-3 space-y-3">
          {premios.map((p, i) => (
            <li key={p.id} className="grid grid-cols-[1fr_6rem_auto] items-end gap-4">
              <input value={p.name} onChange={(e) => mudarPremio(i, { name: e.target.value })} className={classeInput} aria-label="Nome do prémio" />
              <label className="text-sm">
                <span className="sr-only">Valor máximo</span>
                <input
                  value={p.max_cents == null ? "" : String(p.max_cents / 100)}
                  onChange={(e) => mudarPremio(i, { max_cents: e.target.value ? Math.round(Number(e.target.value.replace(",", ".")) * 100) : null })}
                  inputMode="decimal" placeholder="até €" className={classeInput}
                />
              </label>
              <label className="flex items-center gap-2 pb-2 text-sm text-tinta-suave">
                <input type="checkbox" checked={p.active} onChange={(e) => mudarPremio(i, { active: e.target.checked })} className="accent-ouro-escuro" />
                Ativo
              </label>
            </li>
          ))}
        </ul>
        <button type="button" className="mt-3 text-sm text-tinta-suave underline"
          onClick={() => setPremios((l) => [...l, { id: `novo-${Date.now()}`, name: "", max_cents: 1500, active: true, position: l.length + 1 }])}>
          Acrescentar prémio
        </button>
      </section>

      <section className="space-y-5">
        <div>
          <h2 className="rotulo text-ouro-escuro">Textos das mensagens</h2>
          <p className="mt-1 text-xs text-tinta-suave">[Nome] é trocado pelo primeiro nome da cliente e [link] pelo link do cartão dela.</p>
        </div>
        {MENSAGENS.map(([k, rotulo]) => (
          <label key={k} className="block">
            <span className="rotulo text-tinta-suave">{rotulo}</span>
            <textarea name={k} defaultValue={String(r[k] ?? "")} rows={3} required className={classeInput} />
          </label>
        ))}
      </section>

      <section className="grid gap-5 sm:grid-cols-3">
        <h2 className="rotulo text-ouro-escuro sm:col-span-3">Dados legais (aparecem na privacidade e nas regras)</h2>
        <Campo rotulo="Nome legal" name="nome_legal" defaultValue={r.nome_legal ?? ""} />
        <Campo rotulo="NIF" name="nif" defaultValue={r.nif ?? ""} />
        <Campo rotulo="Email" name="email_legal" type="email" defaultValue={r.email_legal ?? ""} />
      </section>

      {estado === "erro" && <Erro>Não foi possível gravar. Verifique os números.</Erro>}
      <div className="sticky bottom-0 flex items-center gap-4 border-t border-ouro/30 bg-creme py-4">
        <button type="submit" disabled={estado === "a gravar"} className="btn btn-cheio">{estado === "a gravar" ? "A gravar…" : "Gravar regras"}</button>
        {estado === "gravado" && <span className="text-sm text-ouro-escuro">Gravado.</span>}
      </div>
    </form>
  );
}
