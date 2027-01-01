import { useId } from "react";
import { PALAVRA, SIMBOLO } from "./marca-tracos";

const Ouro = ({ id, x, y }: { id: string; x: number; y: number }) => (
  <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={x} y2={y}>
    <stop offset="0" stopColor="#e8c48e" /><stop offset=".55" stopColor="#d9a86a" /><stop offset="1" stopColor="#c0874c" />
  </linearGradient>
);

// Símbolo Carsill vetorizado a partir do logo original.
export function Simbolo({ className = "", titulo, traco = 7.4 }: { className?: string; titulo?: string; traco?: number }) {
  const id = useId().replace(/[^\w-]/g, "");
  return (
    <svg viewBox="0 0 411 478" fill="none" className={className} role={titulo ? "img" : undefined} aria-label={titulo} aria-hidden={titulo ? undefined : true}>
      <defs><Ouro id={id} x={123} y={478} /></defs>
      <g stroke={`url(#${id})`} strokeWidth={traco} strokeLinejoin="round">
        {SIMBOLO.map((d) => <path key={d.slice(0, 24)} d={d} pathLength={1} />)}
      </g>
    </svg>
  );
}

// A palavra "Carsill" com a letra do logótipo original.
export function Palavra({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 100" className={className} fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={PALAVRA} /></svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center ${className}`} role="img" aria-label="Carsill Clinic">
      <Simbolo className="w-[42%]" />
      <Palavra className="mt-[8%] w-[86%] text-ouro" />
      <span className="mt-[6%] text-[0.95em] tracking-[0.55em] text-ouro-escuro">CLINIC</span>
    </div>
  );
}
