-- Afinações de segurança do cartão apontadas pelo verificador do Supabase (aplicada em 21/12/2026).
-- A função do gatilho de clínica nova não deve ser chamada pela API.
revoke all on function _cartao_clinica_nova() from public, anon, authenticated;
-- Caminho de pesquisa fixo nas funções auxiliares.
alter function cartao_selos_visita(int, int, int, int, boolean) set search_path = public;
alter function _cartao_mes_aniversario(date, timestamptz, text) set search_path = public;
alter function _cartao_novo_token() set search_path = public;
alter function _cartao_novo_codigo() set search_path = public;
alter function _exigir_membro(uuid) set search_path = public;
