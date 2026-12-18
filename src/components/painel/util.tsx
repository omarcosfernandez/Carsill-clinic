// Utilitários partilhados pelo painel da clínica.
export const TZ = "Europe/Lisbon";

export type Servico = { id: string; name: string; duration_min: number; price_cents: number | null };

// "2026-12-09" no fuso de Lisboa
export const diaLisboa = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
export const horaLisboa = (d: Date) => d.toLocaleTimeString("pt-PT", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
export const dataCurta = (d: Date) => d.toLocaleDateString("pt-PT", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
export const tituloDia = (iso: string) => {
  const t = new Date(`${iso}T12:00:00Z`).toLocaleDateString("pt-PT", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
export const somaDias = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const euros = (cents: number | null | undefined) =>
  cents == null ? "—" : (cents / 100).toLocaleString("pt-PT", { style: "currency", currency: "EUR", minimumFractionDigits: cents % 100 ? 2 : 0 });
export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] ?? "";

// Postgres devolve "2026-12-07 10:00:00+00"; o JavaScript precisa de "2026-12-07T10:00:00+00:00".
export const lerInstante = (t: string) => new Date(t.trim().replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00"));
export function lerPeriodo(p: string) {
  const [i, f] = String(p).replace(/[[\]()"]/g, "").split(",");
  return { inicio: lerInstante(i), fim: lerInstante(f) };
}

// Converte dia + hora de Lisboa para um instante UTC, seja qual for o fuso do aparelho.
export function lisboaParaISO(dia: string, hora: string) {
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
export function normalizarTelefone(v: string) {
  const t = v.replace(/[\s-]/g, "");
  const n = t.startsWith("+") ? t : t.startsWith("00") ? `+${t.slice(2)}` : `+351${t}`;
  return /^\+\d{9,15}$/.test(n) ? n : null;
}

export const linkWhatsApp = (telefone: string, texto?: string) =>
  `https://wa.me/${telefone.replace(/\D/g, "")}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;

export const METODOS = [
  ["dinheiro", "Dinheiro"],
  ["mbway", "MB Way"],
  ["multibanco", "Multibanco"],
  ["transferencia", "Transferência"],
  ["outro", "Outro"],
] as const;
export const nomeMetodo = (m: string | null) => METODOS.find(([k]) => k === m)?.[1] ?? "—";

export const ESTADOS: Record<string, string> = {
  booked: "Marcada",
  confirmed: "Confirmada",
  done: "Concluída",
  no_show: "Faltou",
  cancelled: "Cancelada",
};

export const classeInput = "mt-1 w-full border-b border-tinta/30 bg-transparent py-2 outline-none focus:border-ouro-escuro";

export function Campo({ rotulo, className, ...rest }: { rotulo: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="rotulo text-tinta-suave">{rotulo}</span>
      <input {...rest} className={classeInput} />
    </label>
  );
}

export function Erro({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 text-sm text-red-800" role="alert">{children}</p>;
}

// dd/mm/aaaa no fuso de Lisboa
export const dataNumerica = (d: Date) => d.toLocaleDateString("pt-PT", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" });
