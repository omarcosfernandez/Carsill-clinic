// Classificação interna de fiabilidade da cliente, com regras simples e visíveis.
// Conta só os últimos 6 meses e só o que foi registado no painel.
export type Factos = {
  visits: number;
  no_shows_6m: number;
  late_cancels_6m: number;
  cancels_6m: number;
};

export type Nivel = "sem-historico" | "fiavel" | "atencao" | "risco";

export const REGRAS = [
  "Risco: 2 ou mais faltas, ou 3 ou mais cancelamentos em cima da hora (menos de 24h).",
  "Atenção: 1 falta, 2 cancelamentos em cima da hora, ou 3 cancelamentos no total.",
  "Fiável: já veio e não tem nada disto.",
  "Tudo conta nos últimos 6 meses.",
];

export function classificar(f: Factos): { nivel: Nivel; motivo: string } {
  const faltas = Number(f.no_shows_6m);
  const tardios = Number(f.late_cancels_6m);
  const cancel = Number(f.cancels_6m);
  const partes = [
    faltas && `${faltas} ${faltas === 1 ? "falta" : "faltas"}`,
    tardios && `${tardios} ${tardios === 1 ? "cancelamento" : "cancelamentos"} em cima da hora`,
    cancel - tardios > 0 && `${cancel - tardios} com antecedência`,
  ].filter(Boolean);
  const motivo = partes.length ? `${partes.join(", ")} nos últimos 6 meses` : "Sem faltas nem cancelamentos nos últimos 6 meses";

  if (faltas >= 2 || tardios >= 3) return { nivel: "risco", motivo };
  if (faltas === 1 || tardios === 2 || cancel >= 3) return { nivel: "atencao", motivo };
  if (Number(f.visits) === 0) return { nivel: "sem-historico", motivo: "Ainda não veio nenhuma vez" };
  return { nivel: "fiavel", motivo };
}

const ESTILO: Record<Nivel, [string, string]> = {
  "sem-historico": ["Nova", "border-tinta/20 text-tinta-suave"],
  fiavel: ["Fiável", "border-emerald-700/40 text-emerald-800"],
  atencao: ["Atenção", "border-amber-600/50 text-amber-800 bg-amber-50"],
  risco: ["Risco", "border-red-700/50 text-red-800 bg-red-50"],
};

export function Etiqueta({ factos, detalhe = false }: { factos: Factos; detalhe?: boolean }) {
  const { nivel, motivo } = classificar(factos);
  const [nome, classe] = ESTILO[nivel];
  return (
    <span className="inline-flex flex-wrap items-baseline gap-2">
      <span title={motivo} className={`border px-2 py-0.5 text-[0.65rem] uppercase tracking-widest ${classe}`}>{nome}</span>
      {detalhe && <span className="text-sm text-tinta-suave">{motivo}</span>}
    </span>
  );
}
