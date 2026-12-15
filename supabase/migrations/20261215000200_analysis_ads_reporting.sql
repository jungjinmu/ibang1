-- AdSense finalized earnings use Pacific Time. Older receipts do not have that date.
begin;
alter table public.ibang_analysis_starts add column if not exists ads_day date;
alter table public.ibang_analysis_starts alter column ads_day
  set default (statement_timestamp() at time zone 'America/Los_Angeles')::date;
create index if not exists ibang_analysis_starts_ads_day on public.ibang_analysis_starts(ads_day);

create or replace view public.ibang_ad_uploads_daily
  with (security_invoker=true) as
  select ads_day as date, count(*) as uploads
  from public.ibang_analysis_starts
  where ads_day is not null
  group by ads_day;
revoke all on public.ibang_ad_uploads_daily from public,anon,authenticated;
grant select on public.ibang_ad_uploads_daily to service_role;
commit;
