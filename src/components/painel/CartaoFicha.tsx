"use client";

// Na ficha da cliente: o cartão (selos e movimentos) e o botão RGPD para apagar todos os dados.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/agenda";
import { usePainel } from "@/components/Painel";
import { NOME_MOVIMENTO, linkCartao, preencherMensagem, traduzirErro } from "@/lib/cartao";
import { Erro, classeInput, dataNumerica, euros, horaLisboa, linkWhatsApp, primeiroNome } from "@/components/painel/util";

type Mov = {
  id: string; kind: string; stamps: number; amount_cents: number | null; reward_name: string | null; birthday_bonus: boolean;
  created_at: string; created_by_email: string | null; voided_at: string | null; voided_by_email: string | null; expires_at: string | null;
};

export function CartaoFicha({ clienteId, nome, telefone }: { clienteId: string; nome: string; telefone: string }) {
  const sb = supabase()!;
  const { clinica } = usePainel();
  const [info, setInfo] = useState<{ token: string | null; saldo: number; premio: number; convite: string } | null>(null);
  const [movs, setMovs] = useState<Mov[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(
    () => Promise.all([
      sb.from("cartao_resumo").select("card_token, saldo").eq("id", clienteId).maybeSingle(),
      sb.from("stamp_movements").select("*").eq("client_id", clienteId).order("created_at", { ascending: false }).limit(30),
      sb.from("loyalty_settings").select("selos_premio, msg_convite").eq("clinic_id", clinica).single(),
    ]).then(([c, m, r]) => {
      setInfo({ token: c.data?.card_token ?? null, saldo: c.data?.saldo ?? 0, premio: r.data?.selos_premio ?? 15, convite: r.data?.msg_convite ?? "" });
      setMovs((m.data ?? []) as Mov[]);
    }),
    [sb, clienteId, clinica],
  );
  useEffect(() => { void carregar(); }, [carregar]);

  async function enviarLink() {
    if (!info) return;
    const janela = window.open("", "_blank");
    let token = info.token;
    if (!token) {
      const { data, error } = await sb.rpc("equipa_ativar_cartao", { p_client: clienteId });
      if (error) { janela?.close(); return setErro(traduzirErro(error.message)); }
      token = data as string;
      carregar();
    }
    const url = linkWhatsApp(telefone, preencherMensagem(info.convite, primeiroNome(nome), linkCartao(token)));
    if (janela) janela.location.href = url;
  }

  if (!info) return null;
  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 className="rotulo text-ouro-escuro">Cartão de cliente</h2>
        <button onClick={enviarLink} className="rotulo text-tinta-suave hover:text-tinta">
          {info.token ? "Enviar link por WhatsApp" : "Ativar cartão e enviar por WhatsApp"}
        </button>
      </div>
      {erro && <Erro>{erro}</Erro>}
      {!info.token ? (
        <p className="mt-2 text-sm text-tinta-suave">Ainda não tem cartão.</p>
      ) : (
        <>
          <p className="mt-2 font-serif text-2xl">
            {info.saldo % info.premio}/{info.premio} selos
            {info.saldo >= info.premio && <span className="ml-3 text-base text-ouro-escuro">{Math.floor(info.saldo / info.premio)} prémio(s) por entregar</span>}
          </p>
          <ul className="mt-2 divide-y divide-ouro/20 text-sm">
            {movs.map((m) => (
              <li key={m.id} className={`flex flex-wrap justify-between gap-x-4 py-2 ${m.voided_at ? "text-tinta-suave line-through" : ""}`}>
                <span>
                  {dataNumerica(new Date(m.created_at))} {horaLisboa(new Date(m.created_at))} · {m.kind === "premio" ? `Prémio: ${m.reward_name}` : NOME_MOVIMENTO[m.kind]}
                  {m.amount_cents ? ` · ${euros(m.amount_cents)}` : ""}{m.birthday_bonus ? " · a dobrar" : ""}
                </span>
                <span className="text-tinta-suave">
                  {m.stamps > 0 ? `+${m.stamps}` : m.stamps} · {m.created_by_email ?? "adesão no site"}{m.voided_at ? ` · anulado por ${m.voided_by_email}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function ApagarCliente({ clienteId, nome, onApagada }: { clienteId: string; nome: string; onApagada: () => void }) {
  const sb = supabase()!;
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  async function apagar() {
    const { error } = await sb.rpc("painel_apagar_cliente", { p_client: clienteId });
    if (error) return setErro(error.message.includes("not_allowed") ? "Só a dona da clínica pode apagar clientes." : "Não foi possível apagar.");
    onApagada();
  }
  return (
    <details className="mt-16 border-t border-ouro/30 pt-6 text-sm">
      <summary className="cursor-pointer text-red-800">Apagar todos os dados desta cliente (RGPD)</summary>
      <p className="mt-3 max-w-xl leading-relaxed text-tinta-suave">
        Apaga a ficha, as marcações, os pagamentos registados, os selos e as indicações. Não dá para desfazer. Exporte antes o CSV se precisar de guardar algum registo.
      </p>
      <label className="mt-4 block max-w-sm">
        <span className="rotulo text-tinta-suave">Escreva o nome &quot;{nome}&quot; para confirmar</span>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} className={classeInput} />
      </label>
      {erro && <Erro>{erro}</Erro>}
      <button onClick={apagar} disabled={texto.trim() !== nome.trim()} className="btn mt-4 border border-red-800 text-red-800 hover:bg-red-800 hover:text-creme">
        Apagar para sempre
      </button>
    </details>
  );
}
