"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CLINICA, supabase } from "@/lib/agenda";
import { Campo, normalizarTelefone } from "@/components/painel/util";

type Estado = { tipo: "form" } | { tipo: "a enviar" } | { tipo: "ja_tem" } | { tipo: "ja_cliente" } | { tipo: "erro"; msg: string };

const ERROS: Record<string, string> = {
  nome_invalido: "Escreva o seu nome.",
  telefone_invalido: "O número de telemóvel não parece certo.",
  email_invalido: "O email não parece certo.",
  data_invalida: "Verifique a data de nascimento.",
};

export function Aderir() {
  const router = useRouter();
  const amiga = useSearchParams().get("amiga")?.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8) ?? "";
  const [estado, setEstado] = useState<Estado>({ tipo: "form" });

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const telefone = normalizarTelefone(String(f.get("telefone")));
    if (!telefone) return setEstado({ tipo: "erro", msg: ERROS.telefone_invalido });
    const sb = supabase();
    if (!sb) return setEstado({ tipo: "erro", msg: "O cartão ainda não está disponível. Tente mais tarde." });
    setEstado({ tipo: "a enviar" });
    const { data, error } = await sb.rpc("cartao_aderir", {
      p_clinic_slug: CLINICA,
      p_name: String(f.get("nome")).trim(),
      p_phone: telefone,
      p_email: String(f.get("email")).trim() || null,
      p_birthday: String(f.get("nascimento")) || null,
      p_marketing_ok: f.get("mensagens") === "on",
      p_ref_code: amiga || null,
    });
    if (error) {
      const k = Object.keys(ERROS).find((x) => error.message.includes(x));
      return setEstado({ tipo: "erro", msg: k ? ERROS[k] : "Não foi possível criar o cartão. Tente de novo." });
    }
    const r = data as { estado: string; token?: string };
    if (r.estado === "novo" && r.token) return router.replace(`/cartao/${r.token}?novo=1`);
    setEstado({ tipo: r.estado === "ja_tem" ? "ja_tem" : "ja_cliente" });
  }

  if (estado.tipo === "ja_tem" || estado.tipo === "ja_cliente") {
    return (
      <div className="space-y-5">
        <h1 className="font-serif text-4xl font-light">{estado.tipo === "ja_tem" ? "Já tem cartão" : "Já é nossa cliente"}</h1>
        <p className="leading-relaxed text-tinta-suave">
          {estado.tipo === "ja_tem"
            ? "Este número já tem um cartão de cliente. Peça no balcão e enviamos-lhe o link por WhatsApp."
            : "Este número já está na nossa ficha de clientes. Peça no balcão para ativar o seu cartão: enviamos-lhe o link por WhatsApp."}
        </p>
        <p className="text-sm text-tinta-suave">Por segurança, nunca mostramos um cartão só com o número de telemóvel.</p>
        <button onClick={() => setEstado({ tipo: "form" })} className="text-sm text-tinta-suave underline">Voltar</button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-6">
      <div>
        <p className="rotulo text-ouro-escuro">Carsill Clinic</p>
        <h1 className="mt-2 font-serif text-4xl font-light leading-tight">O seu cartão de cliente</h1>
        <p className="mt-3 leading-relaxed text-tinta-suave">
          Ganhe 1 selo por cada 10 € e 1 selo de boas-vindas já hoje. Aos 15 selos, escolhe o seu mimo. O cartão fica no seu telemóvel.
        </p>
        {amiga && <p className="mt-3 text-sm text-ouro-escuro">Veio pela mão de uma amiga. Bem-vinda!</p>}
      </div>
      <Campo rotulo="Nome" name="nome" autoComplete="name" required minLength={2} maxLength={80} />
      <Campo rotulo="Telemóvel" name="telefone" type="tel" inputMode="tel" autoComplete="tel" placeholder="912 345 678" required />
      <Campo rotulo="Email" name="email" type="email" autoComplete="email" required />
      <Campo rotulo="Data de nascimento" name="nascimento" type="date" autoComplete="bday" required max={new Date().toISOString().slice(0, 10)} />
      <p className="-mt-3 text-xs text-tinta-suave">No mês do seu aniversário, os selos contam a dobrar.</p>
      <label className="flex gap-3 text-sm leading-relaxed text-tinta-suave">
        <input type="checkbox" name="mensagens" className="mt-1 h-4 w-4 shrink-0 accent-ouro-escuro" />
        Aceito receber mensagens da Carsill por WhatsApp (lembretes do cartão e aniversário). Posso desistir a qualquer momento.
      </label>
      {estado.tipo === "erro" && <p className="text-sm text-red-800" role="alert">{estado.msg}</p>}
      <button type="submit" disabled={estado.tipo === "a enviar"} className="btn btn-cheio w-full">
        {estado.tipo === "a enviar" ? "A criar…" : "Criar o meu cartão"}
      </button>
      <p className="text-xs leading-relaxed text-tinta-suave">
        Ao criar o cartão aceita as <Link href="/regras-cartao" className="underline">regras do programa</Link>. Saiba como tratamos os seus dados na{" "}
        <Link href="/privacidade" className="underline">política de privacidade</Link>.
      </p>
    </form>
  );
}
