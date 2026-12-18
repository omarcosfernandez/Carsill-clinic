-- Carsill · Cartão de cliente (selos).
-- Só ACRESCENTA tabelas, colunas e funções: nada do que o site e o painel já usam muda.
-- Regras editáveis em loyalty_settings (uma linha por clínica). Os cálculos vivem aqui,
-- na base de dados, para que nenhum aparelho consiga dar selos fora das regras.
-- Testes: supabase/tests/cartao.sql

-- ---------------------------------------------------------------
-- Regras do programa e textos (editáveis no painel)
-- ---------------------------------------------------------------
create table loyalty_settings (
  clinic_id                 uuid primary key references clinics(id) on delete cascade,
  euros_por_selo_cents      int  not null default 1000 check (euros_por_selo_cents > 0),
  min_selos_visita          int  not null default 1  check (min_selos_visita >= 0),
  selos_premio              int  not null default 15 check (selos_premio > 0),
  selos_boas_vindas         int  not null default 1  check (selos_boas_vindas >= 0),
  selos_indicacao           int  not null default 2  check (selos_indicacao >= 0),   -- para quem indica
  selos_indicada            int  not null default 0  check (selos_indicada >= 0),    -- extra para a amiga, além das boas-vindas
  multiplicador_aniversario int  not null default 2  check (multiplicador_aniversario >= 1),
  validade_meses            int  not null default 12 check (validade_meses > 0),
  anular_minutos            int  not null default 10 check (anular_minutos >= 0),
  confirmar_acima           int  not null default 10 check (confirmar_acima >= 0),
  dias_sem_visita           int  not null default 30 check (dias_sem_visita > 0),
  msg_convite      text not null default 'Olá, [Nome]! O cartão de cliente da Carsill já está disponível no telemóvel. Guarde-o aqui: [link]. Ganha 1 selo de boas-vindas e, aos 15 selos, escolhe o seu mimo.',
  msg_sem_visita   text not null default 'Sentimos a sua falta na Carsill. Marque a próxima visita e continue a juntar selos.',
  msg_falta_um     text not null default 'Está a 1 selo do seu mimo na Carsill. Na próxima visita, o prémio é seu.',
  msg_aniversario  text not null default 'Parabéns, [Nome]! Este mês, na Carsill, os seus selos contam a dobrar.',
  -- Dados legais para a política de privacidade e as regras (a preencher pela clínica)
  nome_legal  text,
  nif         text,
  email_legal text,
  updated_at  timestamptz not null default now()
);

create table loyalty_rewards (
  id         uuid primary key default gen_random_uuid(),
  clinic_id  uuid not null references clinics(id) on delete cascade,
  name       text not null,
  max_cents  int  check (max_cents >= 0),
  active     boolean not null default true,
  position   int  not null default 0
);

-- ---------------------------------------------------------------
-- Cartão: liga-se à ficha de cliente que já existe (sem 2.ª lista de clientes)
-- ---------------------------------------------------------------
alter table clients
  add column if not exists card_token     text unique,   -- link secreto do cartão
  add column if not exists card_code      text unique,   -- código público "Traga uma amiga"
  add column if not exists card_joined_at timestamptz,
  add column if not exists referred_by    uuid references clients(id) on delete set null;

-- Cada movimento de selos. Os ganhos são "lotes" com validade própria;
-- um prémio gasta selos dos lotes mais antigos primeiro (stamp_consumptions).
create table stamp_movements (
  id              uuid primary key default gen_random_uuid(),
  clinic_id       uuid not null references clinics(id) on delete cascade,
  client_id       uuid not null references clients(id) on delete cascade,
  kind            text not null check (kind in ('visita','boas_vindas','indicacao','premio')),
  stamps          int  not null,                 -- positivo = ganho; negativo = prémio
  remaining       int  not null default 0,       -- ganhos: quantos selos deste lote ainda valem
  expires_at      timestamptz,                   -- ganhos: fim da validade
  amount_cents    int  check (amount_cents >= 0),
  items           jsonb,                         -- visita: [{service_id, name, price_cents}]
  birthday_bonus  boolean not null default false,
  reward_id       uuid references loyalty_rewards(id) on delete set null,
  reward_name     text,
  appointment_id  uuid references appointments(id) on delete set null,
  created_by      uuid references auth.users(id) on delete set null,
  created_by_email text,
  created_at      timestamptz not null default clock_timestamp(),
  voided_at       timestamptz,
  voided_by_email text,
  check ((stamps >= 0 and kind <> 'premio') or (stamps < 0 and kind = 'premio')),
  check (remaining >= 0 and remaining <= greatest(stamps, 0))
);
create index on stamp_movements (client_id, created_at desc);
create index on stamp_movements (clinic_id, created_at desc);

create table stamp_consumptions (
  redeem_id uuid not null references stamp_movements(id) on delete cascade,
  lot_id    uuid not null references stamp_movements(id) on delete cascade,
  qty       int  not null check (qty > 0),
  primary key (redeem_id, lot_id)
);

create table referrals (
  id           uuid primary key default gen_random_uuid(),
  clinic_id    uuid not null references clinics(id) on delete cascade,
  referrer_id  uuid not null references clients(id) on delete cascade,
  referee_id   uuid not null unique references clients(id) on delete cascade,
  status       text not null default 'pendente' check (status in ('pendente','confirmada')),
  movement_id  uuid references stamp_movements(id) on delete set null,
  created_at   timestamptz not null default now(),
  confirmed_at timestamptz,
  confirmed_by_email text,
  check (referrer_id <> referee_id)
);

-- ---------------------------------------------------------------
-- Segurança: o público só lê regras e prémios; a equipa só lê a própria clínica.
-- Ninguém grava diretamente nas tabelas: só através das funções abaixo.
-- ---------------------------------------------------------------
alter table loyalty_settings   enable row level security;
alter table loyalty_rewards    enable row level security;
alter table stamp_movements    enable row level security;
alter table stamp_consumptions enable row level security;
alter table referrals          enable row level security;

create policy pub_read  on loyalty_settings for select using (true);
create policy own_write on loyalty_settings for update using (is_member(clinic_id)) with check (is_member(clinic_id));
create policy pub_read  on loyalty_rewards  for select using (active or is_member(clinic_id));
create policy own_all   on loyalty_rewards  for all using (is_member(clinic_id)) with check (is_member(clinic_id));
create policy own_read  on stamp_movements  for select using (is_member(clinic_id));
create policy own_read  on referrals        for select using (is_member(clinic_id));
create policy own_read  on stamp_consumptions for select using (
  exists (select 1 from stamp_movements m where m.id = redeem_id and is_member(m.clinic_id)));

-- ---------------------------------------------------------------
-- Funções internas
-- ---------------------------------------------------------------
create or replace function _cartao_regras(p_clinic uuid) returns loyalty_settings
language plpgsql stable security definer set search_path = public as $$
declare r loyalty_settings;
begin
  select * into r from loyalty_settings where clinic_id = p_clinic;
  if r.clinic_id is null then raise exception 'sem_regras'; end if;
  return r;
end $$;

-- Cada clínica nova recebe as regras e os prémios por omissão.
create or replace function _cartao_clinica_nova() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into loyalty_settings (clinic_id) values (new.id) on conflict do nothing;
  insert into loyalty_rewards (clinic_id, name, max_cents, position)
  values (new.id, 'Sobrancelhas', 1500, 1), (new.id, 'Manicure tradicional', 1500, 2),
         (new.id, 'Henna', 1500, 3), (new.id, 'Buço', 1500, 4);
  return new;
end $$;
create trigger cartao_clinica_nova after insert on clinics for each row execute function _cartao_clinica_nova();

-- Quantos selos vale uma visita. Pura: testável sem tocar em dados.
-- 1 selo por cada X € (arredondado para baixo), mínimo por visita paga, a dobrar no mês de aniversário.
create or replace function cartao_selos_visita(
  p_amount_cents int, p_euros_por_selo_cents int, p_minimo int,
  p_multiplicador int, p_aniversario boolean
) returns int language sql immutable as $$
  select case when coalesce(p_amount_cents, 0) <= 0 then 0
    else greatest(p_minimo, p_amount_cents / p_euros_por_selo_cents)
         * case when p_aniversario then p_multiplicador else 1 end
  end;
$$;

-- A cliente faz anos neste mês (no fuso da clínica)?
create or replace function _cartao_mes_aniversario(p_birthday date, p_quando timestamptz, p_tz text)
returns boolean language sql stable as $$
  select p_birthday is not null
     and extract(month from p_birthday) = extract(month from (p_quando at time zone p_tz));
$$;

create or replace function _cartao_saldo(p_client uuid, p_quando timestamptz default now()) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(remaining), 0)::int from stamp_movements
   where client_id = p_client and stamps > 0 and voided_at is null and expires_at > p_quando;
$$;

create or replace function _cartao_ganhar(
  p_client uuid, p_kind text, p_stamps int, p_extra jsonb default '{}'::jsonb
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_c clients; r loyalty_settings; v_id uuid;
begin
  select * into v_c from clients where id = p_client;
  r := _cartao_regras(v_c.clinic_id);
  insert into stamp_movements (clinic_id, client_id, kind, stamps, remaining, expires_at,
                               amount_cents, items, birthday_bonus, appointment_id, created_by, created_by_email)
  values (v_c.clinic_id, p_client, p_kind, p_stamps, p_stamps, now() + make_interval(months => r.validade_meses),
          (p_extra->>'amount_cents')::int, p_extra->'items', coalesce((p_extra->>'birthday_bonus')::boolean, false),
          (p_extra->>'appointment_id')::uuid, auth.uid(), auth.jwt()->>'email')
  returning id into v_id;
  return v_id;
end $$;

create or replace function _cartao_novo_token() returns text language sql volatile as $$
  select translate(rtrim(encode(extensions.gen_random_bytes(24), 'base64'), '='), '+/', '-_');
$$;

-- Código curto e legível para "Traga uma amiga" (sem 0/O/1/I para não confundir)
create or replace function _cartao_novo_codigo() returns text language plpgsql volatile as $$
declare a text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; v text;
begin
  loop
    v := '';
    for i in 1..6 loop v := v || substr(a, 1 + floor(random() * length(a))::int, 1); end loop;
    exit when not exists (select 1 from clients where card_code = v);
  end loop;
  return v;
end $$;

-- Dá o cartão a uma ficha que ainda não o tem (link, código e selo de boas-vindas).
create or replace function _cartao_emitir(p_client uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_c clients; r loyalty_settings;
begin
  select * into v_c from clients where id = p_client for update;
  if v_c.card_token is not null then return v_c.card_token; end if;
  r := _cartao_regras(v_c.clinic_id);
  update clients set card_token = _cartao_novo_token(), card_code = _cartao_novo_codigo(), card_joined_at = now()
   where id = p_client returning * into v_c;
  if r.selos_boas_vindas > 0 then perform _cartao_ganhar(p_client, 'boas_vindas', r.selos_boas_vindas); end if;
  return v_c.card_token;
end $$;

create or replace function _exigir_membro(p_clinic uuid) returns void language plpgsql stable as $$
begin
  if p_clinic is null or not is_member(p_clinic) then raise exception 'not_allowed'; end if;
end $$;

-- ---------------------------------------------------------------
-- Público: aderir e ver o próprio cartão (pelo link secreto)
-- ---------------------------------------------------------------
create or replace function cartao_aderir(
  p_clinic_slug text, p_name text, p_phone text, p_email text, p_birthday date,
  p_marketing_ok boolean, p_ref_code text default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_clinic uuid; v_c clients; v_ref clients; r loyalty_settings; v_token text;
begin
  select id into v_clinic from clinics where slug = p_clinic_slug;
  if v_clinic is null then raise exception 'clinic_not_found'; end if;
  if length(trim(coalesce(p_name, ''))) < 2 or length(p_name) > 80 then raise exception 'nome_invalido'; end if;
  if p_phone !~ '^\+\d{9,15}$' then raise exception 'telefone_invalido'; end if;
  if p_email is not null and p_email <> '' and p_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'email_invalido'; end if;
  if p_birthday is null or p_birthday > current_date or p_birthday < date '1900-01-01' then raise exception 'data_invalida'; end if;

  select * into v_c from clients where clinic_id = v_clinic and phone = p_phone;
  -- Nunca devolver o cartão de uma ficha que já existe: quem souber o número de outra pessoa
  -- veria o cartão dela. A equipa ativa-o no balcão e envia o link por WhatsApp.
  if v_c.id is not null then
    return jsonb_build_object('estado', case when v_c.card_token is not null then 'ja_tem' else 'ja_cliente' end);
  end if;

  r := _cartao_regras(v_clinic);
  insert into clients (clinic_id, name, phone, email, birthday, marketing_ok)
  values (v_clinic, trim(p_name), p_phone, nullif(trim(coalesce(p_email, '')), ''), p_birthday, coalesce(p_marketing_ok, false))
  returning * into v_c;
  v_token := _cartao_emitir(v_c.id);

  if p_ref_code is not null and p_ref_code <> '' then
    select * into v_ref from clients where clinic_id = v_clinic and card_code = upper(trim(p_ref_code));
    if v_ref.id is not null then
      update clients set referred_by = v_ref.id where id = v_c.id;
      insert into referrals (clinic_id, referrer_id, referee_id) values (v_clinic, v_ref.id, v_c.id);
    end if;
  end if;

  return jsonb_build_object('estado', 'novo', 'token', v_token);
end $$;

-- Só para o servidor do site assinar o QR que muda: devolve o id da cliente deste link.
create or replace function cartao_id(p_token text) returns uuid
language sql stable security definer set search_path = public as $$
  select id from clients where card_token = p_token and p_token is not null and length(p_token) >= 20;
$$;

create or replace function cartao_ver(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_c clients; r loyalty_settings; v_tz text; v_saldo int;
begin
  if p_token is null or length(p_token) < 20 then return null; end if;
  select * into v_c from clients where card_token = p_token;
  if v_c.id is null then return null; end if;
  r := _cartao_regras(v_c.clinic_id);
  select timezone into v_tz from clinics where id = v_c.clinic_id;
  v_saldo := _cartao_saldo(v_c.id);
  -- Nunca devolve telemóvel nem email: quem tiver o link só vê selos e o primeiro nome.
  return jsonb_build_object(
    'primeiro_nome', split_part(trim(v_c.name), ' ', 1),
    'codigo', v_c.card_code,
    'aderiu', v_c.card_joined_at,
    'saldo', v_saldo,
    'selos_premio', r.selos_premio,
    'premios', v_saldo / r.selos_premio,
    'no_cartao', v_saldo % r.selos_premio,
    'mes_aniversario', _cartao_mes_aniversario(v_c.birthday, now(), v_tz),
    'regras', jsonb_build_object('euros_por_selo_cents', r.euros_por_selo_cents, 'validade_meses', r.validade_meses,
                                 'selos_indicacao', r.selos_indicacao, 'multiplicador_aniversario', r.multiplicador_aniversario),
    'lista_premios', coalesce((select jsonb_agg(jsonb_build_object('nome', name, 'max_cents', max_cents) order by position)
                                 from loyalty_rewards where clinic_id = v_c.clinic_id and active), '[]'::jsonb),
    'a_expirar', (select jsonb_build_object('selos', sum(remaining), 'data', min(expires_at))
                    from stamp_movements
                   where client_id = v_c.id and stamps > 0 and voided_at is null and remaining > 0
                     and expires_at > now() and expires_at < now() + interval '60 days'),
    'movimentos', coalesce((select jsonb_agg(x order by x->>'quando' desc) from (
        select jsonb_build_object('quando', created_at, 'tipo', kind, 'selos', stamps, 'premio', reward_name, 'aniversario', birthday_bonus) x
          from stamp_movements where client_id = v_c.id and voided_at is null
         order by created_at desc limit 12) t), '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------
-- Equipa (/equipa): só membros da clínica
-- ---------------------------------------------------------------
create or replace function equipa_cartao(p_client uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_c clients; r loyalty_settings; v_tz text; v_saldo int; v_ult stamp_movements;
begin
  select * into v_c from clients where id = p_client;
  perform _exigir_membro(v_c.clinic_id);
  r := _cartao_regras(v_c.clinic_id);
  select timezone into v_tz from clinics where id = v_c.clinic_id;
  v_saldo := _cartao_saldo(v_c.id);
  select * into v_ult from stamp_movements where client_id = v_c.id and voided_at is null order by created_at desc limit 1;
  return jsonb_build_object(
    'id', v_c.id, 'nome', v_c.name, 'telefone', v_c.phone, 'token', v_c.card_token, 'aderiu', v_c.card_joined_at,
    'saldo', v_saldo, 'selos_premio', r.selos_premio, 'premios', v_saldo / r.selos_premio,
    'mes_aniversario', _cartao_mes_aniversario(v_c.birthday, now(), v_tz),
    'ultimo', case when v_ult.id is not null then jsonb_build_object(
        'id', v_ult.id, 'tipo', v_ult.kind, 'selos', v_ult.stamps, 'quando', v_ult.created_at, 'quem', v_ult.created_by_email,
        'anulavel_ate', v_ult.created_at + make_interval(mins => r.anular_minutos)) end,
    'indicacoes', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'amiga', a.name, 'estado', f.status,
                                'visitou', exists (select 1 from stamp_movements m where m.client_id = a.id and m.kind = 'visita' and m.voided_at is null)))
                             from referrals f join clients a on a.id = f.referee_id
                            where f.referrer_id = v_c.id and f.status = 'pendente'), '[]'::jsonb),
    'indicada_por', (select jsonb_build_object('id', f.id, 'quem', i.name, 'estado', f.status)
                       from referrals f join clients i on i.id = f.referrer_id where f.referee_id = v_c.id)
  );
end $$;

-- Regista uma visita paga. p_simular = só calcula (para mostrar antes de confirmar).
create or replace function equipa_registar_visita(
  p_client uuid, p_items jsonb, p_amount_cents int, p_confirmar boolean default false, p_simular boolean default false
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_c clients; r loyalty_settings; v_tz text; v_aniv boolean; v_selos int; v_appt uuid; v_id uuid;
begin
  select * into v_c from clients where id = p_client;
  perform _exigir_membro(v_c.clinic_id);
  if v_c.card_token is null then raise exception 'sem_cartao'; end if;
  if p_amount_cents is null or p_amount_cents <= 0 then raise exception 'valor_invalido'; end if;
  r := _cartao_regras(v_c.clinic_id);
  select timezone into v_tz from clinics where id = v_c.clinic_id;
  v_aniv := _cartao_mes_aniversario(v_c.birthday, now(), v_tz);
  v_selos := cartao_selos_visita(p_amount_cents, r.euros_por_selo_cents, r.min_selos_visita, r.multiplicador_aniversario, v_aniv);

  if p_simular then
    return jsonb_build_object('selos', v_selos, 'aniversario', v_aniv, 'precisa_confirmacao', v_selos > r.confirmar_acima);
  end if;
  if v_selos > r.confirmar_acima and not coalesce(p_confirmar, false) then raise exception 'precisa_confirmacao'; end if;

  -- Se a cliente tem marcação hoje na agenda, fica concluída com o mesmo valor (não se escreve duas vezes).
  select id into v_appt from appointments
   where client_id = p_client and status in ('booked','confirmed')
     and (lower(period) at time zone v_tz)::date = (now() at time zone v_tz)::date
   order by lower(period) limit 1;
  if v_appt is not null then
    update appointments set status = 'done', price_cents = p_amount_cents, paid_at = now() where id = v_appt;
  end if;

  v_id := _cartao_ganhar(p_client, 'visita', v_selos, jsonb_build_object(
    'amount_cents', p_amount_cents, 'items', coalesce(p_items, '[]'::jsonb), 'birthday_bonus', v_aniv, 'appointment_id', v_appt));
  return jsonb_build_object('id', v_id, 'selos', v_selos, 'aniversario', v_aniv, 'saldo', _cartao_saldo(p_client),
                            'marcacao_concluida', v_appt is not null);
end $$;

-- Entrega um prémio: gasta os selos dos lotes que expiram primeiro.
create or replace function equipa_entregar_premio(p_client uuid, p_reward uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_c clients; r loyalty_settings; v_rw loyalty_rewards; v_falta int; v_id uuid; v_lote record; v_q int;
begin
  select * into v_c from clients where id = p_client for update;
  perform _exigir_membro(v_c.clinic_id);
  r := _cartao_regras(v_c.clinic_id);
  select * into v_rw from loyalty_rewards where id = p_reward and clinic_id = v_c.clinic_id and active;
  if v_rw.id is null then raise exception 'premio_invalido'; end if;
  if _cartao_saldo(p_client) < r.selos_premio then raise exception 'saldo_insuficiente'; end if;

  insert into stamp_movements (clinic_id, client_id, kind, stamps, reward_id, reward_name, created_by, created_by_email)
  values (v_c.clinic_id, p_client, 'premio', -r.selos_premio, v_rw.id, v_rw.name, auth.uid(), auth.jwt()->>'email')
  returning id into v_id;

  v_falta := r.selos_premio;
  for v_lote in
    select id, remaining from stamp_movements
     where client_id = p_client and stamps > 0 and voided_at is null and remaining > 0 and expires_at > now()
     order by expires_at, created_at for update
  loop
    exit when v_falta = 0;
    v_q := least(v_falta, v_lote.remaining);
    update stamp_movements set remaining = remaining - v_q where id = v_lote.id;
    insert into stamp_consumptions (redeem_id, lot_id, qty) values (v_id, v_lote.id, v_q);
    v_falta := v_falta - v_q;
  end loop;

  return jsonb_build_object('id', v_id, 'saldo', _cartao_saldo(p_client));
end $$;

-- Anula o último movimento da cliente, até X minutos depois.
create or replace function equipa_anular(p_movement uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_m stamp_movements; r loyalty_settings; v_ult uuid; v_k record;
begin
  select * into v_m from stamp_movements where id = p_movement for update;
  perform _exigir_membro(v_m.clinic_id);
  if v_m.voided_at is not null then raise exception 'ja_anulado'; end if;
  r := _cartao_regras(v_m.clinic_id);
  select id into v_ult from stamp_movements where client_id = v_m.client_id and voided_at is null order by created_at desc limit 1;
  if v_ult <> v_m.id then raise exception 'nao_e_o_ultimo'; end if;
  if now() > v_m.created_at + make_interval(mins => r.anular_minutos) then raise exception 'fora_do_prazo'; end if;

  if v_m.stamps > 0 then
    if v_m.remaining <> v_m.stamps then raise exception 'ja_usado'; end if;
    update stamp_movements set remaining = 0 where id = v_m.id;
    if v_m.appointment_id is not null then
      update appointments set status = 'confirmed', price_cents = null, paid_at = null where id = v_m.appointment_id;
    end if;
    update referrals set status = 'pendente', movement_id = null, confirmed_at = null, confirmed_by_email = null
     where movement_id = v_m.id;
  else
    for v_k in select lot_id, qty from stamp_consumptions where redeem_id = v_m.id loop
      update stamp_movements set remaining = remaining + v_k.qty where id = v_k.lot_id;
    end loop;
    delete from stamp_consumptions where redeem_id = v_m.id;
  end if;

  update stamp_movements set voided_at = now(), voided_by_email = auth.jwt()->>'email' where id = v_m.id;
  return jsonb_build_object('saldo', _cartao_saldo(v_m.client_id));
end $$;

-- Confirma "Traga uma amiga": só depois da primeira visita paga da amiga.
create or replace function equipa_confirmar_indicacao(p_referral uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_f referrals; r loyalty_settings; v_id uuid;
begin
  select * into v_f from referrals where id = p_referral for update;
  perform _exigir_membro(v_f.clinic_id);
  if v_f.status <> 'pendente' then raise exception 'ja_confirmada'; end if;
  if not exists (select 1 from stamp_movements where client_id = v_f.referee_id and kind = 'visita' and voided_at is null) then
    raise exception 'amiga_sem_visita';
  end if;
  r := _cartao_regras(v_f.clinic_id);
  v_id := _cartao_ganhar(v_f.referrer_id, 'indicacao', r.selos_indicacao);
  if r.selos_indicada > 0 then perform _cartao_ganhar(v_f.referee_id, 'indicacao', r.selos_indicada); end if;
  update referrals set status = 'confirmada', movement_id = v_id, confirmed_at = now(), confirmed_by_email = auth.jwt()->>'email'
   where id = v_f.id;
  return jsonb_build_object('selos', r.selos_indicacao);
end $$;

-- Ativa o cartão de uma cliente que já existia no CRM (balcão ou "Convidar"). Devolve o link secreto.
create or replace function equipa_ativar_cartao(p_client uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_c clients;
begin
  select * into v_c from clients where id = p_client;
  perform _exigir_membro(v_c.clinic_id);
  return _cartao_emitir(p_client);
end $$;

-- RGPD: apagar todos os dados de uma cliente (ficha, marcações, selos, indicações). Só a dona.
create or replace function painel_apagar_cliente(p_client uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_c clients;
begin
  select * into v_c from clients where id = p_client;
  if v_c.id is null or not exists (select 1 from clinic_members where clinic_id = v_c.clinic_id and user_id = auth.uid() and role = 'owner') then
    raise exception 'not_allowed';
  end if;
  update stamp_movements set appointment_id = null where client_id = p_client;
  delete from appointments where client_id = p_client;
  delete from clients where id = p_client;   -- selos, consumos e indicações saem em cascata
end $$;

-- ---------------------------------------------------------------
-- Resumo por cliente com cartão (painel). security_invoker: aplica as regras RLS de quem consulta.
-- ---------------------------------------------------------------
create or replace view cartao_resumo with (security_invoker = true) as
select
  c.id, c.clinic_id, c.name, c.phone, c.email, c.birthday, c.marketing_ok, c.card_token, c.card_joined_at, c.last_contacted_at,
  coalesce(sum(m.remaining) filter (where m.stamps > 0 and m.voided_at is null and m.expires_at > now()), 0)::int as saldo,
  max(m.created_at) filter (where m.kind = 'visita' and m.voided_at is null)      as ultima_visita,
  count(m.id) filter (where m.kind = 'visita' and m.voided_at is null)::int        as visitas,
  coalesce(sum(m.amount_cents) filter (where m.kind = 'visita' and m.voided_at is null), 0)::int as total_cents,
  count(m.id) filter (where m.kind = 'premio' and m.voided_at is null)::int        as premios_entregues
from clients c
left join stamp_movements m on m.client_id = c.id
where c.card_token is not null
group by c.id;

grant select on cartao_resumo to authenticated;
revoke all on cartao_resumo from anon;

-- Permissões das funções
revoke all on function _cartao_regras(uuid), _cartao_saldo(uuid, timestamptz), _cartao_ganhar(uuid, text, int, jsonb),
  _cartao_emitir(uuid), _cartao_novo_token(), _cartao_novo_codigo(), _exigir_membro(uuid) from public, anon, authenticated;
revoke all on function cartao_aderir(text, text, text, text, date, boolean, text), cartao_ver(text), cartao_id(text) from public;
grant execute on function cartao_aderir(text, text, text, text, date, boolean, text), cartao_ver(text), cartao_id(text) to anon, authenticated;
revoke all on function equipa_cartao(uuid), equipa_registar_visita(uuid, jsonb, int, boolean, boolean),
  equipa_entregar_premio(uuid, uuid), equipa_anular(uuid), equipa_confirmar_indicacao(uuid), equipa_ativar_cartao(uuid),
  painel_apagar_cliente(uuid) from public, anon;
grant execute on function equipa_cartao(uuid), equipa_registar_visita(uuid, jsonb, int, boolean, boolean),
  equipa_entregar_premio(uuid, uuid), equipa_anular(uuid), equipa_confirmar_indicacao(uuid), equipa_ativar_cartao(uuid),
  painel_apagar_cliente(uuid) to authenticated;

-- Regras e prémios iniciais de cada clínica que já existe
insert into loyalty_settings (clinic_id) select id from clinics on conflict do nothing;
insert into loyalty_rewards (clinic_id, name, max_cents, position)
select c.id, x.name, 1500, x.pos from clinics c,
  (values ('Sobrancelhas', 1), ('Manicure tradicional', 2), ('Henna', 3), ('Buço', 4)) as x(name, pos)
where not exists (select 1 from loyalty_rewards r where r.clinic_id = c.id);
