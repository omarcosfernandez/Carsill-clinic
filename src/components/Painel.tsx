"use client";

// Painel da clínica: agenda, clientes, contactos para fazer voltar e financeiro.
// Só membros da clínica (tabela clinic_members) veem ou gravam dados: as regras RLS da base garantem-no.
import { createContext, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Simbolo } from "@/components/Marca";
import { CLINICA, supabase } from "@/lib/agenda";
import { Campo, type Servico } from "@/components/painel/util";
import { Agenda } from "@/components/painel/Agenda";
import { Clientes } from "@/components/painel/Clientes";
import { Contactar } from "@/components/painel/Contactar";
import { Financeiro } from "@/components/painel/Financeiro";
import { CartaoPainel } from "@/components/painel/CartaoPainel";
import { RegrasCartao } from "@/components/painel/RegrasCartao";

type Aba = "agenda" | "clientes" | "contactar" | "financeiro" | "cartao" | "regras";
const ABAS: [Aba, string][] = [
  ["agenda", "Agenda"],
  ["clientes", "Clientes"],
  ["contactar", "Para contactar"],
  ["financeiro", "Financeiro"],
  ["cartao", "Cartão"],
  ["regras", "Regras do cartão"],
];

type Ctx = { clinica: string; servicos: Servico[]; abrirCliente: (id: string) => void };
const PainelCtx = createContext<Ctx | null>(null);
export const usePainel = () => useContext(PainelCtx)!;

export function Painel() {
  const sb = supabase();
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined);
  // Se chegou pelo link do email de recuperação, o endereço traz "type=recovery".
  const [mudarPasse, setMudarPasse] = useState(() => typeof window !== "undefined" && window.location.hash.includes("type=recovery"));

  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = sb.auth.onAuthStateChange((evento, s) => {
      setSessao(s);
      // Chegou pelo link do email "Esqueci a palavra-passe": pedir logo a nova.
      if (evento === "PASSWORD_RECOVERY") setMudarPasse(true);
    });
    return () => data.subscription.unsubscribe();
  }, [sb]);

  return (
    <div className="min-h-dvh">
      <header className="border-b border-ouro/20">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Simbolo className="h-7 w-auto" />
            <span className="font-serif text-2xl font-light texto-ouro">Carsill</span>
            <span className="rotulo ml-2 hidden text-tinta-suave sm:inline">Painel</span>
          </div>
          {sessao && (
            <span className="flex gap-5">
              <button onClick={() => setMudarPasse((v) => !v)} className="rotulo whitespace-nowrap text-tinta-suave hover:text-tinta">Palavra-passe</button>
              <button onClick={() => sb?.auth.signOut()} className="rotulo text-tinta-suave hover:text-tinta">Sair</button>
            </span>
          )}
        </div>
      </header>
      {!sb && <p className="mx-auto max-w-4xl px-6 py-10 text-tinta-suave">O painel precisa da base de dados configurada.</p>}
      {sb && sessao === null && <Entrar />}
      {sb && sessao && mudarPasse && <MudarPalavraPasse fechar={() => setMudarPasse(false)} />}
      {sb && sessao && <Area />}
    </div>
  );
}

export function Entrar() {
  const [erro, setErro] = useState<string | null>(null);
  const [aEntrar, setAEntrar] = useState(false);
  const [modo, setModo] = useState<"entrar" | "esqueci" | "enviado">("entrar");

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

  async function pedirLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setAEntrar(true);
    setErro(null);
    const { error } = await supabase()!.auth.resetPasswordForEmail(String(f.get("email")).trim(), {
      redirectTo: `${window.location.origin}/painel`,
    });
    setAEntrar(false);
    if (error) return setErro("Não foi possível enviar o email. Tente daqui a uma hora.");
    setModo("enviado");
  }

  if (modo === "enviado") {
    return (
      <div className="mx-auto max-w-sm space-y-5 px-6 py-16">
        <h1 className="font-serif text-4xl font-light">Verifique o email</h1>
        <p className="text-tinta-suave">Se este email tiver acesso ao painel, vai receber um link para definir a palavra-passe. Abra-o neste aparelho.</p>
        <button onClick={() => setModo("entrar")} className="text-sm text-tinta-suave underline">Voltar</button>
      </div>
    );
  }

  return (
    <form onSubmit={modo === "entrar" ? entrar : pedirLink} className="mx-auto max-w-sm space-y-5 px-6 py-16">
      <h1 className="font-serif text-4xl font-light">{modo === "entrar" ? "Entrar" : "Nova palavra-passe"}</h1>
      {modo === "esqueci" && <p className="text-sm text-tinta-suave">Indique o seu email e enviamos um link para definir a palavra-passe.</p>}
      <Campo rotulo="Email" name="email" type="email" autoComplete="email" required />
      {modo === "entrar" && <Campo rotulo="Palavra-passe" name="password" type="password" autoComplete="current-password" required />}
      {erro && <p className="text-sm text-red-800" role="alert">{erro}</p>}
      <button type="submit" disabled={aEntrar} className="btn btn-cheio w-full">
        {modo === "entrar" ? (aEntrar ? "A entrar…" : "Entrar") : aEntrar ? "A enviar…" : "Enviar link"}
      </button>
      <button type="button" onClick={() => { setErro(null); setModo(modo === "entrar" ? "esqueci" : "entrar"); }} className="block w-full text-center text-sm text-tinta-suave underline">
        {modo === "entrar" ? "Esqueci a palavra-passe" : "Voltar a entrar"}
      </button>
    </form>
  );
}

function MudarPalavraPasse({ fechar }: { fechar: () => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  async function gravar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const nova = String(f.get("nova"));
    if (nova.length < 8) return setMsg("Use pelo menos 8 caracteres.");
    if (nova !== String(f.get("repetir"))) return setMsg("As duas palavras-passe não coincidem.");
    const { error } = await supabase()!.auth.updateUser({ password: nova });
    if (error) return setMsg("Não foi possível mudar. Tente de novo.");
    setMsg(null);
    fechar();
  }
  return (
    <form onSubmit={gravar} className="mx-auto grid max-w-4xl gap-5 border-b border-ouro/20 px-6 py-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <p className="rotulo text-ouro-escuro sm:col-span-3">Definir nova palavra-passe</p>
      <Campo rotulo="Nova palavra-passe" name="nova" type="password" autoComplete="new-password" required />
      <Campo rotulo="Repetir" name="repetir" type="password" autoComplete="new-password" required />
      <button type="submit" className="btn btn-cheio !px-5 !py-3">Gravar</button>
      {msg && <p className="text-sm text-red-800 sm:col-span-3" role="alert">{msg}</p>}
    </form>
  );
}

function Area() {
  const sb = supabase()!;
  const [clinica, setClinica] = useState<string | null | undefined>(undefined);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [aba, setAba] = useState<Aba>("agenda");
  const [cliente, setCliente] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: c } = await sb.from("clinics").select("id").eq("slug", CLINICA).single();
      const { data: m } = await sb.from("clinic_members").select("clinic_id").eq("clinic_id", c?.id ?? "").maybeSingle();
      if (!c || !m) return setClinica(null);
      setClinica(c.id);
      const { data: s } = await sb.from("services").select("id, name, duration_min, price_cents, bookable").eq("clinic_id", c.id).eq("active", true).order("position");
      setServicos((s ?? []).filter((x) => x.bookable));
    })();
  }, [sb]);

  if (clinica === undefined) return <p className="mx-auto max-w-4xl px-6 py-10 text-tinta-suave">A carregar…</p>;
  if (clinica === null) return <p className="mx-auto max-w-4xl px-6 py-10 text-tinta-suave">Esta conta não tem acesso ao painel da clínica.</p>;

  const abrirCliente = (id: string) => { setCliente(id); setAba("clientes"); };

  return (
    <PainelCtx.Provider value={{ clinica, servicos, abrirCliente }}>
      <nav className="sticky top-0 z-30 border-b border-ouro/20 bg-creme/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl gap-6 overflow-x-auto px-6">
          {ABAS.map(([id, nome]) => (
            <button
              key={id}
              onClick={() => { setAba(id); if (id === "clientes") setCliente(null); }}
              className={`rotulo shrink-0 border-b-2 py-4 ${aba === id ? "border-ouro-escuro text-tinta" : "border-transparent text-tinta-suave hover:text-tinta"}`}
            >
              {nome}
            </button>
          ))}
        </div>
      </nav>
      <main className="mx-auto max-w-4xl px-6 py-10">
        {aba === "agenda" && <Agenda />}
        {aba === "clientes" && <Clientes selecionado={cliente} onSelecionar={setCliente} />}
        {aba === "contactar" && <Contactar />}
        {aba === "financeiro" && <Financeiro />}
        {aba === "cartao" && <CartaoPainel />}
        {aba === "regras" && <RegrasCartao />}
      </main>
    </PainelCtx.Provider>
  );
}
