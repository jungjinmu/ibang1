begin;
create table if not exists public.ibang_scene_recap_runs (
  run_id uuid primary key,
  day date not null,
  calls integer not null check(calls between 2 and 6)
);
alter table public.ibang_scene_recap_runs enable row level security;
create index if not exists ibang_scene_recap_runs_day on public.ibang_scene_recap_runs(day);
revoke all on public.ibang_scene_recap_runs from public, anon, authenticated;
grant select, insert on public.ibang_scene_recap_runs to service_role;

create or replace function public.ibang_reserve_scene_recap(p_run uuid,p_calls integer,p_limit integer)
returns text language plpgsql security invoker set search_path='' as $$
declare d date := (pg_catalog.now() at time zone 'utc')::date;
begin
  if p_run is null or p_calls is null or p_limit is null or p_calls not between 2 and 6 or p_limit not between 2 and 120
    then return 'limited'; end if;
  perform pg_catalog.pg_advisory_xact_lock(32851073, d-date '2000-01-01');
  if exists (select 1 from public.ibang_scene_recap_runs where run_id=p_run) then return 'duplicate'; end if;
  if (select coalesce(sum(calls),0) from public.ibang_scene_recap_runs where day=d)+p_calls>p_limit
    then return 'limited'; end if;
  insert into public.ibang_scene_recap_runs(run_id,day,calls) values(p_run,d,p_calls);
  return 'reserved';
end;
$$;
revoke all on function public.ibang_reserve_scene_recap(uuid,integer,integer) from public, anon, authenticated;
grant execute on function public.ibang_reserve_scene_recap(uuid,integer,integer) to service_role;
commit;
