-- The paper portfolio's daily bars (P-2.4a, 30 Nov 2026): the daily bars of the names an order has been placed in,
-- stored as the source gave them, for the average daily volume an order is paced on; and the bounds of an order's own
-- participation rate. Nothing fills yet. Until the paper book's switches are on, only the accounts of the server's
-- preview list reach any of this (supabase/functions/_shared/pf/switch.ts).
--
-- THE TABLE. pf_bars_daily holds one row per name and day: open, high, low, close and volume as fetched, the source,
-- and when the row was stored. MARKET DATA ONLY: it has no account and no portfolio in it, and nothing in it says who
-- ordered a name or when. A row is never changed and never removed (a trigger of its own refuses both), so a bar is
-- the record of what the source said then: a later restatement by the source, a split among them, does not touch it
-- (the plan's X-6: a statistic reads the stored bars through the recorded splits; none is recorded before P-3).
-- A row is written once: a second write of a day that is held writes nothing.
--
-- WHO MAY SEE WHAT, by the store's rule (20261121000001_pf_store.sql, its head). Row level security is on and no role
-- of the API holds a privilege on the table, the server's own included. The only door is the two functions below,
-- which the server's role may call and nobody else: one adds a name's bars, one reads the bars of ONE name the caller
-- names. No function lists the names held, so which names are stored cannot be read through the API by any account;
-- and the server asks only for the name of the ticket in front of it, and answers the same for a name that is held as
-- for one that is not (supabase/functions/_shared/pfbars.ts). The second wall follows the store as it stands in the
-- database this file is applied to. Where the role the policies bind (monitor_account) owns the store's functions, it
-- is given these two and a policy on the table. That policy does not read the account: the rows are no account's. It
-- lets a row through only inside a transaction in which one of the two functions has said so (monitor.bars), so any
-- other function of the store, and pf_selftest's look through the policies alone, see no row of it. A refusal of any
-- part stops this file whole (it is one statement). Where the store's functions stayed with their maker, so do these,
-- with no policy. pf_selftest() counts every table named pf_… and every function, so it looks at these without a
-- change: after this file it counts 9 tables and 20 functions.
--
-- AN ORDER'S RATE. An order's own participation rate (5 to 20% of the name's average daily volume a session; the
-- plan's X-4) is kept with the order's other figures of acceptance, in pf_order_log.sized, which the store's functions
-- write and hand back whole. This file adds only a bound on it: an order that carries a rate outside 5–20 is refused
-- by the table. No function and no column of an earlier file is replaced or altered, so the server of before this
-- file places and lists orders on this database as it did; its orders carry no rate and are read at the default, 20%.
do $pf_bars$
declare f regprocedure;
begin

create table if not exists pf_bars_daily (
  symbol      text not null check (symbol ~ '^[A-Z0-9^][A-Z0-9.=^-]{0,19}$'),
  d           date not null,                              -- the bar's day, in its exchange's own calendar
  o           numeric,                                    -- open, high, low, close and volume: as fetched, a figure the
  h           numeric,                                    -- source did not give kept as none
  l           numeric,
  c           numeric,
  v           numeric check (v is null or v >= 0),        -- shares
  source      text not null check (char_length(source) between 1 and 200),
  fetched_at  timestamptz not null default now(),         -- when this row was stored
  primary key (symbol, d)
);
alter table pf_bars_daily enable row level security;

-- ---------- nothing granted to the API's roles ----------
revoke all on pf_bars_daily from public, anon, authenticated, service_role;

-- ---------- stored as fetched: never changed, never removed ----------
create or replace function pf_bars_guard() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  raise exception 'stored as fetched: a row of % is never changed or removed', tg_table_name;
end $$;
drop trigger if exists pf_bars_daily_guard on pf_bars_daily;
create trigger pf_bars_daily_guard before update or delete on pf_bars_daily for each row execute function pf_bars_guard();

-- ---------- the only door ----------
-- Adds a name's daily bars as fetched; a day that is held is left as it is. Returns how many rows were added.
create or replace function pf_daybars_put(p_symbol text, p_source text, p_rows jsonb) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare k int;
begin
  perform set_config('monitor.bars', 'on', true);
  insert into pf_bars_daily (symbol, d, o, h, l, c, v, source)
  select p_symbol, (r->>'d')::date, (r->>'o')::numeric, (r->>'h')::numeric, (r->>'l')::numeric, (r->>'c')::numeric, (r->>'v')::numeric, p_source
  from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r
  on conflict (symbol, d) do nothing;
  get diagnostics k = row_count;
  return k;
end $$;

-- One name's bars from a day on, oldest first (the day, the volume, when the row was stored), and the last day held
-- for the name (null: none). It answers for the one name it is asked for and lists no other.
create or replace function pf_daybars_get(p_symbol text, p_from date) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.bars', 'on', true);
  return jsonb_build_object('last', (select max(b.d) from pf_bars_daily b where b.symbol = p_symbol),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('d', b.d, 'v', b.v, 'at', b.fetched_at) order by b.d) from pf_bars_daily b where b.symbol = p_symbol and b.d >= p_from), '[]'::jsonb));
end $$;

-- ---------- who may call them: the server, and nobody else ----------
for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname like 'pf\_daybars\_%' or p.proname = 'pf_bars_guard') loop
  execute format('revoke all on function %s from public, anon, authenticated', f);
end loop;
for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_daybars\_%' loop
  execute format('grant execute on function %s to service_role', f);
end loop;

-- ---------- an order's own rate: 5 to 20, where an order carries one ----------
if not exists (select 1 from pg_constraint where conname = 'pf_order_log_rate' and conrelid = 'pf_order_log'::regclass) then
  alter table pf_order_log add constraint pf_order_log_rate
    check (case when not (sized ? 'rate') then true when jsonb_typeof(sized->'rate') = 'number' then (sized->>'rate')::numeric between 5 and 20 else false end);
end if;

-- ---------- the second wall, as the store has it in this database ----------
if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'pf_get' and pg_get_userbyid(p.proowner) = 'monitor_account') then
  grant create on schema public to monitor_account;   -- held only while the functions are handed over (taken back below)
  grant select, insert on pf_bars_daily to monitor_account;
  drop policy if exists pf_bars on pf_bars_daily;
  create policy pf_bars on pf_bars_daily for all to monitor_account using (current_setting('monitor.bars', true) = 'on') with check (current_setting('monitor.bars', true) = 'on');
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_daybars\_%' and p.prosecdef loop
    execute format('alter function %s owner to monitor_account', f);
  end loop;
  revoke create on schema public from monitor_account;
end if;

end $pf_bars$;
