// Gera supabase/seed.sql a partir de src/data/catalogo.ts
// Uso: npx tsx scripts/gerar-seed.ts > supabase/seed.sql
import { catalogo } from "../src/data/catalogo";

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const out: string[] = [
  "-- Gerado por scripts/gerar-seed.ts. Não editar à mão.",
  "insert into clinics (slug, name) values ('carsill', 'Carsill Clinic') on conflict (slug) do nothing;",
  "insert into staff (clinic_id, name) select id, 'Profissional' from clinics where slug = 'carsill'",
  "  and not exists (select 1 from staff s where s.clinic_id = clinics.id);",
  "-- Horário provisório: seg. a sáb., 8h às 19h (dias por confirmar)",
  "insert into working_hours (clinic_id, staff_id, weekday, start_time, end_time)",
  "select s.clinic_id, s.id, d, '08:00', '19:00' from staff s join clinics c on c.id = s.clinic_id,",
  "  generate_series(1, 6) d where c.slug = 'carsill'",
  "  and not exists (select 1 from working_hours w where w.staff_id = s.id);",
];
catalogo.forEach((cat, ci) => {
  out.push(
    `insert into service_categories (clinic_id, name, position) select id, ${q(cat.nome)}, ${ci} from clinics where slug = 'carsill'`,
    `  and not exists (select 1 from service_categories x where x.clinic_id = clinics.id and x.name = ${q(cat.nome)});`,
  );
  cat.servicos.forEach((s, si) => {
    out.push(
      `insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)`,
      `select c.id, sc.id, ${q(s.id)}, ${q(s.nome)}, ${s.duracaoMin}, ${s.precoCents ?? "null"}, ${!!s.aPartirDe}, ${s.reservavel !== false}, ${si}, ${s.retornoDias ?? "null"}`,
      `from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = ${q(cat.nome)} where c.slug = 'carsill'`,
      `on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,`,
      `  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,`,
      `  return_after_days = excluded.return_after_days;`,
    );
  });
});
console.log(out.join("\n"));
