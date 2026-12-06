-- Gerado por scripts/gerar-seed.ts. Não editar à mão.
insert into clinics (slug, name) values ('carsill', 'Carsill Clinic') on conflict (slug) do nothing;
insert into staff (clinic_id, name) select id, 'Profissional' from clinics where slug = 'carsill'
  and not exists (select 1 from staff s where s.clinic_id = clinics.id);
-- Horário provisório: seg. a sáb., 8h às 19h (dias por confirmar)
insert into working_hours (clinic_id, staff_id, weekday, start_time, end_time)
select s.clinic_id, s.id, d, '08:00', '19:00' from staff s join clinics c on c.id = s.clinic_id,
  generate_series(1, 6) d where c.slug = 'carsill'
  and not exists (select 1 from working_hours w where w.staff_id = s.id);
insert into service_categories (clinic_id, name, position) select id, 'Unhas', 0 from clinics where slug = 'carsill'
  and not exists (select 1 from service_categories x where x.clinic_id = clinics.id and x.name = 'Unhas');
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'manicure-tradicional', 'Manicure tradicional', 90, 1000, false, true, 0, 14
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'pedicure-tradicional', 'Pedicure tradicional', 90, 2600, false, true, 1, 28
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'tratamento-calosidades', 'Tratamento de calosidades', 90, 2000, false, true, 2, 30
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'manicure-blindagem', 'Manicure blindagem', 90, 2300, false, true, 3, 21
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'pedicure-blindagem', 'Pedicure blindagem', 90, 2900, false, true, 4, 28
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'manutencao-gel', 'Manutenção em gel', 90, 3500, false, true, 5, 21
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'reposicao-gel', 'Reposição de gel', 90, 4000, false, true, 6, 21
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'primeira-aplicacao-gel', 'Primeira aplicação de gel', 90, 4200, false, true, 7, 21
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'extensao-gel', 'Extensão em gel', 90, 5000, false, true, 8, 21
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'acrescimos', 'Acréscimos (francesinha ou nail design)', 15, 350, false, false, 9, null
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Unhas' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into service_categories (clinic_id, name, position) select id, 'Tratamentos faciais', 1 from clinics where slug = 'carsill'
  and not exists (select 1 from service_categories x where x.clinic_id = clinics.id and x.name = 'Tratamentos faciais');
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'sobrancelhas', 'Sobrancelhas', 30, 1500, false, true, 0, 21
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos faciais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'brow-lamination', 'Brow lamination', 90, 4500, false, true, 1, 42
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos faciais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'buco', 'Buço', 30, 600, false, true, 2, 21
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos faciais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'henna', 'Henna', 90, 1500, false, true, 3, 21
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos faciais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'limpeza-pele', 'Limpeza de pele', 90, 5000, true, true, 4, 30
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos faciais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into service_categories (clinic_id, name, position) select id, 'Tratamentos corporais', 2 from clinics where slug = 'carsill'
  and not exists (select 1 from service_categories x where x.clinic_id = clinics.id and x.name = 'Tratamentos corporais');
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'massagem-relaxante', 'Massagem relaxante', 90, 6000, false, true, 0, 30
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos corporais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'massagem-drenagem', 'Massagem drenagem', 90, 5000, false, true, 1, 14
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos corporais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'massagem-modeladora', 'Massagem modeladora', 90, 4500, true, true, 2, 14
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos corporais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'sessao-classica', 'Sessão clássica', 90, 5500, false, true, 3, 30
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos corporais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
insert into services (clinic_id, category_id, slug, name, duration_min, price_cents, starting_at, bookable, position, return_after_days)
select c.id, sc.id, 'radiofrequencia', 'Sessão de radiofrequência', 90, 3500, true, true, 4, 14
from clinics c join service_categories sc on sc.clinic_id = c.id and sc.name = 'Tratamentos corporais' where c.slug = 'carsill'
on conflict (clinic_id, slug) do update set name = excluded.name, duration_min = excluded.duration_min,
  price_cents = excluded.price_cents, starting_at = excluded.starting_at, bookable = excluded.bookable, position = excluded.position,
  return_after_days = excluded.return_after_days;
