-- Testes das regras do cartão de cliente. Correm numa transação que é desfeita no fim:
-- não deixam dados na base. Uso: npm run test:regras  (base local do Supabase a correr)
\set ON_ERROR_STOP 1
\set QUIET 1
begin;

-- Utilizadores de teste: uma da equipa da Carsill e uma pessoa de fora
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-0000000000a1', 'equipa@teste.pt', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000b2', 'estranha@teste.pt', 'authenticated', 'authenticated');
insert into clinic_members (clinic_id, user_id, role)
select id, '00000000-0000-0000-0000-0000000000a1', 'owner' from clinics where slug = 'carsill';

create function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FALHOU: %', msg; end if;
  raise notice 'ok  %', msg;
end $$;
create function pg_temp.erro(sql text, esperado text, msg text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'FALHOU: % (devia dar erro %)', msg, esperado;
exception when others then
  if sqlerrm not like '%' || esperado || '%' then raise exception 'FALHOU: % (erro "%" em vez de %)', msg, sqlerrm, esperado; end if;
  raise notice 'ok  %', msg;
end $$;
create function pg_temp.saldo(c uuid) returns int language plpgsql as $$
begin
  if current_user = 'postgres' then return _cartao_saldo(c); end if;
  return (equipa_cartao(c)->>'saldo')::int;
end $$;
create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', uid, 'email', 'equipa@teste.pt', 'role', 'authenticated')::text, true);
$$;

\echo '--- Cálculo de selos (1 selo por cada 10 €, mínimo 1, aniversário a dobrar)'
select pg_temp.ok(cartao_selos_visita(3500, 1000, 1, 2, false) = 3, 'manutenção em gel de 35 € dá 3 selos');
select pg_temp.ok(cartao_selos_visita(600, 1000, 1, 2, false) = 1, 'buço de 6 € dá o mínimo de 1 selo');
select pg_temp.ok(cartao_selos_visita(9999, 1000, 1, 2, false) = 9, '99,99 € arredonda para baixo: 9 selos');
select pg_temp.ok(cartao_selos_visita(5000, 1000, 1, 2, false) = 5, '35 € + 15 € na mesma visita somam: 5 selos');
select pg_temp.ok(cartao_selos_visita(0, 1000, 1, 2, false) = 0, 'visita sem pagamento não dá selos');
select pg_temp.ok(cartao_selos_visita(3500, 1000, 1, 2, true) = 6, 'no mês de aniversário, 35 € dá 6 selos');
select pg_temp.ok(cartao_selos_visita(600, 1000, 1, 2, true) = 2, 'no mês de aniversário, o mínimo também dobra');
select pg_temp.ok(_cartao_mes_aniversario('1990-12-05', '2026-12-31 23:30+00', 'Europe/Lisbon'), 'aniversário conta pelo mês em Lisboa');
select pg_temp.ok(not _cartao_mes_aniversario('1990-12-05', '2026-11-30 23:30+00', 'Europe/Lisbon'), 'noutro mês não conta');

\echo '--- Adesão'
select (cartao_aderir('carsill', 'Ana Teste', '+351910000001', 'ana@teste.pt', '1990-03-10', true)->>'token') as tana \gset
select cartao_id(:'tana') as ana \gset
select pg_temp.ok(pg_temp.saldo(:'ana') = 1, 'ao aderir ganha 1 selo de boas-vindas');
select pg_temp.ok(cartao_aderir('carsill', 'Outra', '+351910000001', null, '1990-03-10', false)->>'estado' = 'ja_tem', 'mesmo telemóvel não devolve o cartão existente');
select pg_temp.ok(cartao_ver(:'tana')::text not like '%910000001%' and cartao_ver(:'tana')::text not like '%ana@teste%', 'o cartão não mostra telemóvel nem email');
select pg_temp.ok(cartao_ver('link-inventado-que-nao-existe-123') is null, 'link inventado não abre nenhum cartão');
insert into clients (clinic_id, name, phone) select id, 'Cliente Antiga', '+351910000009' from clinics where slug = 'carsill';
select pg_temp.ok(cartao_aderir('carsill', 'Alguém', '+351910000009', null, '1990-03-10', false)->>'estado' = 'ja_cliente', 'ficha antiga sem cartão: pede para ativar no balcão');
select pg_temp.erro($$select cartao_aderir('carsill', 'X', '+351910000002', null, '1990-01-01', false)$$, 'nome_invalido', 'nome curto é recusado');
select pg_temp.erro($$select cartao_aderir('carsill', 'Bea', '912', null, '1990-01-01', false)$$, 'telefone_invalido', 'telemóvel inválido é recusado');

\echo '--- Só a equipa da clínica dá selos'
set local role authenticated;
select pg_temp.como('00000000-0000-0000-0000-0000000000b2');
select pg_temp.erro(format('select equipa_registar_visita(%L, null, 3500)', :'ana'), 'not_allowed', 'pessoa de fora não consegue dar selos');
select pg_temp.ok((select count(*) from stamp_movements) = 0, 'pessoa de fora não vê movimentos');
select pg_temp.como('00000000-0000-0000-0000-0000000000a1');

\echo '--- Visitas'
select pg_temp.ok((equipa_registar_visita(:'ana', null, 3500, false, true)->>'selos')::int = 3, 'simular não grava');
select pg_temp.ok(pg_temp.saldo(:'ana') = 1, 'depois de simular o saldo não mudou');
select (equipa_registar_visita(:'ana', '[{"name":"Manutenção em gel","price_cents":3500}]', 3500)->>'id') as v1 \gset
select pg_temp.ok(pg_temp.saldo(:'ana') = 4, 'visita de 35 € soma 3 selos (1 + 3 = 4)');
select pg_temp.erro(format('select equipa_registar_visita(%L, null, 12000)', :'ana'), 'precisa_confirmacao', 'mais de 10 selos pede confirmação extra');
select pg_temp.ok((equipa_registar_visita(:'ana', null, 12000, true)->>'selos')::int = 12, 'com confirmação extra dá 12 selos');
select pg_temp.ok((select created_by_email from stamp_movements where kind = 'visita' order by created_at desc limit 1) = 'equipa@teste.pt', 'cada movimento guarda quem o fez');

\echo '--- Anulação até 10 minutos'
select (equipa_cartao(:'ana')->'ultimo'->>'id') as ult \gset
select pg_temp.erro(format('select equipa_anular(%L)', :'v1'), 'nao_e_o_ultimo', 'só se anula o último movimento');
select pg_temp.ok((equipa_anular(:'ult')->>'saldo')::int = 4, 'anular o último devolve o saldo anterior');
reset role;
update stamp_movements set created_at = now() - interval '20 minutes' where kind = 'boas_vindas';
update stamp_movements set created_at = now() - interval '11 minutes' where id = :'v1';
set local role authenticated;
select pg_temp.erro(format('select equipa_anular(%L)', :'v1'), 'fora_do_prazo', 'passados 10 minutos já não se anula');

\echo '--- Prémio aos 15 selos (gasta os selos mais antigos primeiro)'
select equipa_registar_visita(:'ana', null, 6000) \gset
select equipa_registar_visita(:'ana', null, 5000) \gset
select pg_temp.ok(pg_temp.saldo(:'ana') = 15, 'saldo chega a 15');
select id as premio_id from loyalty_rewards where name = 'Sobrancelhas' and clinic_id = (select id from clinics where slug = 'carsill') \gset
select (equipa_entregar_premio(:'ana', :'premio_id')->>'id') as p1 \gset
select pg_temp.ok(pg_temp.saldo(:'ana') = 0, 'entregar o prémio gasta 15 selos');
select pg_temp.ok((select remaining from stamp_movements where kind = 'boas_vindas' and client_id = :'ana') = 0, 'o selo mais antigo foi o primeiro a ser gasto');
select pg_temp.erro(format('select equipa_entregar_premio(%L, %L)', :'ana', :'premio_id'), 'saldo_insuficiente', 'sem 15 selos não há prémio');
select pg_temp.ok((equipa_anular(:'p1')->>'saldo')::int = 15, 'anular a entrega do prémio devolve os 15 selos');

\echo '--- Validade de 12 meses'
reset role;
select pg_temp.ok((select bool_and(expires_at::date = (created_at + interval '12 months')::date) from stamp_movements where stamps > 0), 'cada selo expira 12 meses depois de ganho');
update stamp_movements set expires_at = now() - interval '1 day' where kind = 'boas_vindas' and client_id = :'ana';
select pg_temp.ok(pg_temp.saldo(:'ana') = 14, 'selo expirado deixa de contar');
set local role authenticated;

\echo '--- Traga uma amiga'
select cartao_ver(:'tana')->>'codigo' as codigo \gset
select (cartao_aderir('carsill', 'Bia Amiga', '+351910000003', null, '1995-06-01', false, :'codigo')->>'token') as tbia \gset
select cartao_id(:'tbia') as bia \gset
select pg_temp.ok(pg_temp.saldo(:'bia') = 1, 'a amiga começa com 1 selo');
select (equipa_cartao(:'ana')->'indicacoes'->0->>'id') as ind \gset
select pg_temp.erro(format('select equipa_confirmar_indicacao(%L)', :'ind'), 'amiga_sem_visita', 'indicação só conta depois da 1.ª visita paga da amiga');
select equipa_registar_visita(:'bia', null, 1500) \gset
select equipa_confirmar_indicacao(:'ind') \gset
select pg_temp.ok(pg_temp.saldo(:'ana') = 16, 'quem indicou ganha 2 selos');

\echo '--- RGPD'
select painel_apagar_cliente(:'bia') \gset
select pg_temp.ok(not exists (select 1 from clients where id = :'bia') and not exists (select 1 from stamp_movements where client_id = :'bia'), 'apagar cliente remove ficha e selos');

rollback;
\echo 'Todos os testes passaram.'
