-- Remove the AI pilot, the personal certificate writer and the unused operator issuance ledger.
-- Applying this deletes their quota counters and any recorded operator issuance rows.
begin;
drop function if exists public.ibang_reserve_ai(uuid);
drop function if exists public.ibang_reserve_private_ai();
drop function if exists public.ibang_reserve_budget_ai(uuid);
drop function if exists public.ibang_record_budget_ai_usage(uuid,integer,integer,integer);
drop function if exists public.ibang_reserve_scene_recap(uuid,integer,integer);
drop function if exists public.ibang_record_issuance(jsonb);
drop function if exists public.ibang_record_test_issuance(jsonb);
drop function if exists public.ibang_issuance_rarity();
drop table if exists public.ibang_ai_daily;
drop table if exists public.ibang_ai_user_daily;
drop table if exists public.ibang_private_ai_daily;
drop table if exists public.ibang_budget_ai_runs;
drop table if exists public.ibang_scene_recap_runs;
drop table if exists public.ibang_issuance;
drop table if exists public.ibang_test_issuance;
commit;
