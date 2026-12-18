-- Clínica fictícia "carsill-demo" com clientes inventadas, para ver o cartão a funcionar
-- (pré-visualização da Vercel com NEXT_PUBLIC_CLINIC_SLUG=carsill-demo).
-- Não toca na clínica real: tudo fica ligado à clínica carsill-demo. Pode correr-se outra vez:
-- apaga e recria só os dados da demo.
-- Os membros da clínica real ganham acesso à demo, para entrarem com a mesma conta.

do $$
declare
  v_real uuid := (select id from clinics where slug = 'carsill');
  v_demo uuid;
  v_cat  record;
  v_new_cat uuid;
  v_staff uuid;
  v_cli uuid;
  v_svc record;
  r record;
  v_quando timestamptz;
  v_total int;
  v_selos int;
  v_premio uuid;
  v_lote record;
  v_falta int;
  v_q int;
  v_red uuid;
begin
  if v_real is null then raise exception 'clínica carsill não existe'; end if;

  -- Recomeçar a demo do zero
  delete from clinics where slug = 'carsill-demo';
  insert into clinics (slug, name, timezone, email, phone)
  select 'carsill-demo', 'Carsill Clinic (demonstração)', timezone, email, phone from clinics where id = v_real
  returning id into v_demo;   -- o gatilho cria as regras e os prémios por omissão

  insert into clinic_members (clinic_id, user_id, role)
  select v_demo, user_id, role from clinic_members where clinic_id = v_real;

  insert into staff (clinic_id, name) values (v_demo, 'Profissional') returning id into v_staff;
  insert into working_hours (clinic_id, staff_id, weekday, start_time, end_time)
  select v_demo, v_staff, d, '08:00', '19:00' from generate_series(1, 6) d;

  -- Mesma lista de tratamentos e preços da clínica real (fonte única: tabela services)
  for v_cat in select * from service_categories where clinic_id = v_real order by position loop
    insert into service_categories (clinic_id, name, position) values (v_demo, v_cat.name, v_cat.position) returning id into v_new_cat;
    insert into services (clinic_id, category_id, slug, name, description, duration_min, buffer_min, price_cents, starting_at, bookable, active, position, return_after_days)
    select v_demo, v_new_cat, slug, name, description, duration_min, buffer_min, price_cents, starting_at, bookable, active, position, return_after_days
      from services where category_id = v_cat.id;
  end loop;

  -- Clientes fictícias: (nome, telemóvel, aniversário, consentimento, dias desde a adesão, visitas "dias atrás:serviço")
  for r in select * from (values
    ('Ana Ferreira',     '+351910000101', make_date(1990, extract(month from now())::int, 12), true,  200, array['160:manutencao-gel','95:reposicao-gel','60:manutencao-gel','3:manutencao-gel']),
    ('Beatriz Santos',   '+351910000102', date '1987-03-22', true,  150, array['140:extensao-gel','70:reposicao-gel','12:reposicao-gel']),
    ('Carla Mendes',     '+351910000103', date '1995-07-04', true,  120, array['80:brow-lamination','45:limpeza-pele']),
    ('Daniela Costa',    '+351910000104', make_date(1992, extract(month from now())::int, 28), true, 90, array['85:sobrancelhas','62:sobrancelhas','40:henna','20:sobrancelhas','6:sobrancelhas']),
    ('Eduarda Lopes',    '+351910000105', date '1980-11-15', false, 100, array['95:massagem-relaxante','35:massagem-drenagem']),
    ('Filipa Rocha',     '+351910000106', date '1999-01-30', true,  60,  array['55:manicure-tradicional','25:manicure-blindagem','2:manicure-tradicional']),
    ('Gabriela Nunes',   '+351910000107', date '1985-05-19', true,  210, array['205:massagem-modeladora','170:massagem-modeladora','140:massagem-modeladora','100:radiofrequencia','75:radiofrequencia']),
    ('Helena Martins',   '+351910000108', date '1993-09-09', true,  30,  array['28:primeira-aplicacao-gel','9:manutencao-gel']),
    ('Inês Carvalho',    '+351910000109', date '2000-04-02', true,  15,  array['14:pedicure-blindagem']),
    ('Joana Pereira',    '+351910000110', date '1978-06-25', true,  5,   array[]::text[]),
    ('Luísa Gomes',      '+351910000111', date '1991-02-14', true,  130, array['90:sessao-classica','50:massagem-relaxante']),
    ('Mariana Ribeiro',  '+351910000112', date '1996-08-08', true,  45,  array['44:buco','30:buco','16:buco','1:buco'])
  ) as t(nome, telefone, aniversario, consentimento, aderiu_dias, visitas)
  loop
    insert into clients (clinic_id, name, phone, email, birthday, marketing_ok, created_at,
                         card_token, card_code, card_joined_at)
    values (v_demo, r.nome, r.telefone, lower(split_part(r.nome, ' ', 1)) || '@exemplo.pt', r.aniversario, r.consentimento,
            now() - make_interval(days => r.aderiu_dias),
            'demo-' || lower(translate(split_part(r.nome, ' ', 1), 'íúê', 'iue')) || '-cartao-ficticio-0000', upper(left(translate(r.nome, 'íê ', 'ie'), 4)) || '26',
            now() - make_interval(days => r.aderiu_dias))
    returning id into v_cli;

    insert into stamp_movements (clinic_id, client_id, kind, stamps, remaining, expires_at, created_at)
    values (v_demo, v_cli, 'boas_vindas', 1, 1, now() - make_interval(days => r.aderiu_dias) + interval '12 months', now() - make_interval(days => r.aderiu_dias));

    for i in 1 .. coalesce(array_length(r.visitas, 1), 0) loop
      v_quando := now() - make_interval(days => split_part(r.visitas[i], ':', 1)::int) + interval '3 hours';
      select * into v_svc from services where clinic_id = v_demo and slug = split_part(r.visitas[i], ':', 2);
      v_total := v_svc.price_cents;
      v_selos := cartao_selos_visita(v_total, 1000, 1, 2, extract(month from r.aniversario) = extract(month from v_quando at time zone 'Europe/Lisbon'));
      insert into stamp_movements (clinic_id, client_id, kind, stamps, remaining, expires_at, amount_cents, items, birthday_bonus, created_at, created_by_email)
      values (v_demo, v_cli, 'visita', v_selos, v_selos, v_quando + interval '12 months', v_total,
              jsonb_build_array(jsonb_build_object('service_id', v_svc.id, 'name', v_svc.name, 'price_cents', v_svc.price_cents)),
              extract(month from r.aniversario) = extract(month from v_quando at time zone 'Europe/Lisbon'), v_quando, 'equipa@carsill.pt');
    end loop;
  end loop;

  -- A Gabriela já trocou um prémio (sobrancelhas) há 70 dias
  select id into v_cli from clients where clinic_id = v_demo and phone = '+351910000107';
  select id into v_premio from loyalty_rewards where clinic_id = v_demo and name = 'Sobrancelhas';
  insert into stamp_movements (clinic_id, client_id, kind, stamps, reward_id, reward_name, created_at, created_by_email)
  values (v_demo, v_cli, 'premio', -15, v_premio, 'Sobrancelhas', now() - interval '70 days', 'equipa@carsill.pt')
  returning id into v_red;
  v_falta := 15;
  for v_lote in select id, remaining from stamp_movements where client_id = v_cli and stamps > 0 and created_at < now() - interval '70 days' order by expires_at loop
    exit when v_falta = 0;
    v_q := least(v_falta, v_lote.remaining);
    update stamp_movements set remaining = remaining - v_q where id = v_lote.id;
    insert into stamp_consumptions (redeem_id, lot_id, qty) values (v_red, v_lote.id, v_q);
    v_falta := v_falta - v_q;
  end loop;

  -- A Inês veio indicada pela Helena e já fez a primeira visita: indicação por confirmar
  update clients set referred_by = (select id from clients where clinic_id = v_demo and phone = '+351910000108')
   where clinic_id = v_demo and phone = '+351910000109';
  insert into referrals (clinic_id, referrer_id, referee_id)
  select v_demo, (select id from clients where clinic_id = v_demo and phone = '+351910000108'),
                 (select id from clients where clinic_id = v_demo and phone = '+351910000109');

  -- Uma cliente antiga do CRM, sem cartão e com consentimento (aparece em "Convidar")
  insert into clients (clinic_id, name, phone, birthday, marketing_ok) values (v_demo, 'Rita Almeida', '+351910000113', date '1988-10-10', true)
  returning id into v_cli;
  insert into appointments (clinic_id, staff_id, service_id, client_id, period, status, source, price_cents, paid_at)
  select v_demo, v_staff, s.id, v_cli, tstzrange(now() - interval '20 days', now() - interval '20 days' + interval '90 minutes'), 'done', 'painel', s.price_cents, now() - interval '20 days'
    from services s where s.clinic_id = v_demo and s.slug = 'manicure-blindagem';
end $$;
