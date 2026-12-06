-- A Carsill marca por WhatsApp: a marcação automática pelo site está desligada,
-- por isso ninguém de fora deve conseguir gravar marcações diretamente.
-- Para voltar a ligar (NEXT_PUBLIC_MARCACAO=agenda), executar:
--   grant execute on function book_appointment(text,uuid,uuid,timestamptz,text,text,text,boolean) to anon, authenticated;
revoke execute on function book_appointment(text,uuid,uuid,timestamptz,text,text,text,boolean) from anon, authenticated, public;
