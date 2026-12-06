-- Carsill · Etapa 3: mini-CRM (ficha de cliente, pagamentos, retorno).
-- Controlo interno de receitas: NÃO substitui a faturação certificada pela AT.

alter table clients
  add column if not exists birthday date,
  add column if not exists notes    text;

-- Ao concluir a marcação regista-se quanto e como pagou.
alter table appointments
  add column if not exists price_cents    int check (price_cents >= 0),
  add column if not exists payment_method text check (payment_method in ('dinheiro','mbway','multibanco','transferencia','outro')),
  add column if not exists paid_at        timestamptz;

-- Intervalo sugerido até à próxima visita (null = sem lembrete de retorno).
alter table services
  add column if not exists return_after_days int check (return_after_days > 0);

-- Resumo por cliente para as listas do CRM. security_invoker: aplica as regras RLS de quem consulta.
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
    where a2.client_id = c.id and a2.status = 'done' order by lower(a2.period) desc limit 1) as return_due
from clients c
left join appointments a on a.client_id = c.id
group by c.id;

grant select on client_overview to authenticated;
revoke all on client_overview from anon;

-- Quando a clínica contactou a cliente pela última vez (para não repetir mensagens).
alter table clients add column if not exists last_contacted_at timestamptz;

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
  c.last_contacted_at
from clients c
left join appointments a on a.client_id = c.id
group by c.id;
