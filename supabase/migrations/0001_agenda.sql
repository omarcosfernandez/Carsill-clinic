-- Carsill · Etapa 1: agenda online
-- Multi-clínica desde o início: toda tabela tem clinic_id.
-- Fuso padrão: Europe/Lisbon. Horários guardados em timestamptz (UTC).

create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------
-- Clínicas e equipa
-- ---------------------------------------------------------------
create table clinics (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,              -- ex.: 'carsill'
  name        text not null,
  timezone    text not null default 'Europe/Lisbon',
  email       text,
  phone       text,
  created_at  timestamptz not null default now()
);

-- Quem tem acesso ao painel da clínica (liga ao auth.users do Supabase)
create table clinic_members (
  clinic_id   uuid not null references clinics(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null default 'owner' check (role in ('owner','staff')),
  primary key (clinic_id, user_id)
);

-- Profissionais que atendem (hoje: 1). Separado de clinic_members
-- porque nem todo profissional precisa de login e vice-versa.
create table staff (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references clinics(id) on delete cascade,
  name        text not null,
  active      boolean not null default true
);

-- ---------------------------------------------------------------
-- Serviços
-- ---------------------------------------------------------------
create table service_categories (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references clinics(id) on delete cascade,
  name        text not null,                     -- Unhas, Faciais, Corporais
  position    int  not null default 0
);

create table services (
  id            uuid primary key default gen_random_uuid(),
  clinic_id     uuid not null references clinics(id) on delete cascade,
  category_id   uuid references service_categories(id) on delete set null,
  slug          text not null,                   -- chave estável usada no site
  name          text not null,
  description   text,
  duration_min  int  not null check (duration_min > 0),
  buffer_min    int  not null default 0 check (buffer_min >= 0),  -- limpeza entre clientes
  price_cents   int  check (price_cents >= 0),                    -- null = "sob consulta"
  starting_at   boolean not null default false,  -- preço "a partir de"
  bookable      boolean not null default true,   -- false = só como extra (ex. acréscimos)
  active        boolean not null default true,
  position      int  not null default 0,
  unique (clinic_id, slug)
);

-- ---------------------------------------------------------------
-- Disponibilidade
-- ---------------------------------------------------------------
-- Horário semanal recorrente (pode haver vários blocos por dia, ex. manhã e tarde)
create table working_hours (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references clinics(id) on delete cascade,
  staff_id    uuid not null references staff(id) on delete cascade,
  weekday     int  not null check (weekday between 0 and 6),  -- 0 = domingo
  start_time  time not null,
  end_time    time not null,
  check (end_time > start_time)
);

-- Bloqueios pontuais: férias, almoço, consulta marcada por fora
create table time_off (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references clinics(id) on delete cascade,
  staff_id    uuid not null references staff(id) on delete cascade,
  period      tstzrange not null,
  reason      text
);

-- ---------------------------------------------------------------
-- Clientes e marcações
-- ---------------------------------------------------------------
create table clients (
  id            uuid primary key default gen_random_uuid(),
  clinic_id     uuid not null references clinics(id) on delete cascade,
  name          text not null,
  phone         text not null,                   -- E.164, ex. +351912345678
  email         text,
  marketing_ok  boolean not null default false,  -- consentimento RGPD explícito
  created_at    timestamptz not null default now(),
  unique (clinic_id, phone)
);

create type appointment_status as enum
  ('booked','confirmed','cancelled','no_show','done');

create table appointments (
  id           uuid primary key default gen_random_uuid(),
  clinic_id    uuid not null references clinics(id) on delete cascade,
  staff_id     uuid not null references staff(id),
  service_id   uuid not null references services(id),
  client_id    uuid not null references clients(id),
  period       tstzrange not null,               -- inclui o buffer do serviço
  status       appointment_status not null default 'booked',
  source       text not null default 'site' check (source in ('site','painel','whatsapp','ia')),
  notes        text,
  created_at   timestamptz not null default now(),
  -- Impede duas marcações sobrepostas para o mesmo profissional
  exclude using gist (staff_id with =, period with &&)
    where (status in ('booked','confirmed'))
);

create index on appointments (clinic_id, lower(period));

-- ---------------------------------------------------------------
-- Horários livres: usado pelo site e, mais tarde, pelo agente de IA
-- ---------------------------------------------------------------
create or replace function available_slots(
  p_clinic_slug text,
  p_service_id  uuid,
  p_day         date,
  p_step_min    int default 15
) returns table (staff_id uuid, slot_start timestamptz)
language sql stable security definer set search_path = public as $$
  with c as (select id, timezone from clinics where slug = p_clinic_slug),
  s as (
    select sv.* from services sv, c
    where sv.id = p_service_id and sv.clinic_id = c.id and sv.active and sv.bookable
  ),
  windows as (
    select wh.staff_id,
           ((p_day + wh.start_time) at time zone c.timezone) as w_start,
           ((p_day + wh.end_time)   at time zone c.timezone) as w_end
    from working_hours wh
    join staff st on st.id = wh.staff_id and st.active
    join c on c.id = wh.clinic_id
    where wh.weekday = extract(dow from p_day)
  ),
  candidates as (
    select w.staff_id,
           g as slot_start,
           tstzrange(g, g + make_interval(mins => s.duration_min + s.buffer_min)) as slot
    from windows w, s,
         generate_series(w.w_start,
                         w.w_end - make_interval(mins => s.duration_min),
                         make_interval(mins => p_step_min)) g
  )
  select cd.staff_id, cd.slot_start
  from candidates cd
  where cd.slot_start > now() + interval '2 hours'      -- antecedência mínima
    and not exists (select 1 from appointments a
                    where a.staff_id = cd.staff_id
                      and a.status in ('booked','confirmed')
                      and a.period && cd.slot)
    and not exists (select 1 from time_off t
                    where t.staff_id = cd.staff_id and t.period && cd.slot)
  order by cd.slot_start;
$$;

-- Marcação pública (site). Revalida o horário dentro da transação;
-- a exclusion constraint garante que duas pessoas não ficam com o mesmo slot.
create or replace function book_appointment(
  p_clinic_slug text,
  p_service_id  uuid,
  p_staff_id    uuid,
  p_start       timestamptz,
  p_name        text,
  p_phone       text,
  p_email       text default null,
  p_marketing_ok boolean default false
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_clinic  uuid;
  v_client  uuid;
  v_svc     services;
  v_id      uuid;
begin
  select id into v_clinic from clinics where slug = p_clinic_slug;
  if v_clinic is null then raise exception 'clinic_not_found'; end if;

  select * into v_svc from services
   where id = p_service_id and clinic_id = v_clinic and active and bookable;
  if v_svc.id is null then raise exception 'service_not_found'; end if;

  if not exists (
    select 1 from available_slots(p_clinic_slug, p_service_id,
                                  (p_start at time zone (select timezone from clinics where id = v_clinic))::date)
    where staff_id = p_staff_id and slot_start = p_start
  ) then
    raise exception 'slot_unavailable';
  end if;

  insert into clients (clinic_id, name, phone, email, marketing_ok)
  values (v_clinic, p_name, p_phone, p_email, p_marketing_ok)
  on conflict (clinic_id, phone) do update
     set name = excluded.name,
         email = coalesce(excluded.email, clients.email),
         marketing_ok = clients.marketing_ok or excluded.marketing_ok
  returning id into v_client;

  insert into appointments (clinic_id, staff_id, service_id, client_id, period, source)
  values (v_clinic, p_staff_id, p_service_id, v_client,
          tstzrange(p_start, p_start + make_interval(mins => v_svc.duration_min + v_svc.buffer_min)),
          'site')
  returning id into v_id;

  return v_id;
end $$;

-- ---------------------------------------------------------------
-- Segurança (RLS): o público só lê catálogo; o painel só vê a própria clínica
-- ---------------------------------------------------------------
create or replace function is_member(p_clinic uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from clinic_members
                 where clinic_id = p_clinic and user_id = auth.uid());
$$;

alter table clinics            enable row level security;
alter table clinic_members     enable row level security;
alter table staff              enable row level security;
alter table service_categories enable row level security;
alter table services           enable row level security;
alter table working_hours      enable row level security;
alter table time_off           enable row level security;
alter table clients            enable row level security;
alter table appointments       enable row level security;

-- Catálogo público
create policy pub_read on clinics            for select using (true);
create policy pub_read on staff              for select using (active);
create policy pub_read on service_categories for select using (true);
create policy pub_read on services           for select using (active);

-- Painel: membros gerem tudo da sua clínica
create policy own_members on clinic_members for select using (user_id = auth.uid());
create policy staff_all   on staff              for all using (is_member(clinic_id)) with check (is_member(clinic_id));
create policy cat_all     on service_categories for all using (is_member(clinic_id)) with check (is_member(clinic_id));
create policy svc_all     on services           for all using (is_member(clinic_id)) with check (is_member(clinic_id));
create policy wh_all      on working_hours      for all using (is_member(clinic_id)) with check (is_member(clinic_id));
create policy off_all     on time_off           for all using (is_member(clinic_id)) with check (is_member(clinic_id));
create policy cli_all     on clients            for all using (is_member(clinic_id)) with check (is_member(clinic_id));
create policy appt_all    on appointments       for all using (is_member(clinic_id)) with check (is_member(clinic_id));

-- Clientes e marcações nunca são lidos pelo público; só via book_appointment
revoke all on function book_appointment(text,uuid,uuid,timestamptz,text,text,text,boolean) from public;
grant execute on function book_appointment(text,uuid,uuid,timestamptz,text,text,text,boolean) to anon, authenticated;
grant execute on function available_slots(text,uuid,date,int) to anon, authenticated;
