-- Carsill · Painel da clínica: registar marcações confirmadas por WhatsApp.
-- Corre com as permissões de quem tem sessão iniciada (security invoker),
-- por isso as regras RLS garantem que só membros da clínica conseguem gravar.
create or replace function painel_marcar(
  p_service_id uuid,
  p_start      timestamptz,
  p_name       text,
  p_phone      text,
  p_notes      text default null
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_svc    services;
  v_staff  uuid;
  v_client uuid;
  v_id     uuid;
begin
  select * into v_svc from services where id = p_service_id;
  if v_svc.id is null or not is_member(v_svc.clinic_id) then
    raise exception 'not_allowed';
  end if;

  select id into v_staff from staff
   where clinic_id = v_svc.clinic_id and active order by name limit 1;

  insert into clients (clinic_id, name, phone)
  values (v_svc.clinic_id, p_name, p_phone)
  on conflict (clinic_id, phone) do update set name = excluded.name
  returning id into v_client;

  begin
    insert into appointments (clinic_id, staff_id, service_id, client_id, period, status, source, notes)
    values (v_svc.clinic_id, v_staff, p_service_id, v_client,
            tstzrange(p_start, p_start + make_interval(mins => v_svc.duration_min + v_svc.buffer_min)),
            'confirmed', 'whatsapp', nullif(p_notes, ''))
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'slot_unavailable';
  end;

  return v_id;
end $$;

revoke all on function painel_marcar(uuid, timestamptz, text, text, text) from public, anon;
grant execute on function painel_marcar(uuid, timestamptz, text, text, text) to authenticated;
