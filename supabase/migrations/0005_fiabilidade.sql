-- Carsill · Classificação interna de fiabilidade (faltas e cancelamentos).
-- Regras aplicadas no painel (src/components/painel/fiabilidade.ts); aqui ficam só os factos.

alter table appointments
  add column if not exists cancelled_by text check (cancelled_by in ('cliente','clinica')),
  add column if not exists late_cancel  boolean not null default false,  -- cliente cancelou com menos de 24h
  add column if not exists cancelled_at timestamptz;

create or replace view client_overview with (security_invoker = true) as
select
  c.id, c.clinic_id, c.name, c.phone, c.email, c.birthday, c.marketing_ok, c.notes, c.created_at,
  count(a.id) filter (where a.status = 'done')                       as visits,
  coalesce(sum(a.price_cents) filter (where a.status = 'done'), 0)   as total_cents,
  max(lower(a.period)) filter (where a.status = 'done')              as last_visit,
  min(lower(a.period)) filter (where a.status in ('booked','confirmed') and lower(a.period) > now()) as next_visit,
  count(a.id) filter (where a.status = 'no_show')                    as no_shows,
  (select s.name from appointments a2 join services s on s.id = a2.service_id
    where a2.client_id = c.id and a2.status = 'done' order by lower(a2.period) desc limit 1) as last_service,
  (select lower(a2.period) + make_interval(days => s.return_after_days)
     from appointments a2 join services s on s.id = a2.service_id
    where a2.client_id = c.id and a2.status = 'done' order by lower(a2.period) desc limit 1) as return_due,
  c.last_contacted_at,
  -- Últimos 6 meses, para a classificação de fiabilidade
  count(a.id) filter (where a.status = 'no_show' and lower(a.period) > now() - interval '6 months') as no_shows_6m,
  count(a.id) filter (where a.status = 'cancelled' and a.cancelled_by = 'cliente' and a.late_cancel
                        and lower(a.period) > now() - interval '6 months') as late_cancels_6m,
  count(a.id) filter (where a.status = 'cancelled' and a.cancelled_by = 'cliente'
                        and lower(a.period) > now() - interval '6 months') as cancels_6m,
  count(a.id) filter (where a.status = 'done' and lower(a.period) > now() - interval '6 months') as visits_6m
from clients c
left join appointments a on a.client_id = c.id
group by c.id;
