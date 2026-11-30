-- The paper portfolio's one-minute bars (P-2.4b, 30 Nov 2026): the table the fills of a later step read, its door and
-- its pruning. Nothing writes it yet and nothing fills: the reader that stores into it (supabase/functions/_shared/
-- pfbars.ts) is called by no route and no job until the fills' own step. Until the paper book's switches are on, only
-- the accounts of the server's preview list reach any of the paper book (supabase/functions/_shared/pf/switch.ts).
--
-- THE TABLE (the plan's l.1431: "one-minute OHLCV for names with working orders, as fetched, kept 30 days; a bar is
-- used only once complete"; PM A's ruling A2 of 30 Nov 2026). pf_bars_1m holds one row per name and minute: open,
-- high, low, close and volume as fetched, the source, when the server made the read that brought it (read_at, the
-- server's clock) and when the row was stored (stored_at, the database's). MARKET DATA ONLY: it has no account, no
-- portfolio and no order in it, no key ties a row to one, and nothing in it says who ordered a name or when. A row is
-- written once: a second write of a minute that is held writes nothing, so the stored bar is the record of what the
-- source said at that read (the source's one-minute bars of an ended session differ between reads: A2). The table's own
-- trigger refuses a plain UPDATE, DELETE or TRUNCATE, the database's owner's included; the prune below removes a row
-- once its own minute is more than 30 days old. The owner can still disable the trigger, as on any table, and a
-- superuser who sets the prune's setting by hand can remove the rows past 30 days (sim/sql/pf-bars-1m.test.cjs).
--
-- pf_bars_daily (20261130000001_pf_bars.sql) gets the one thing its file left open (the check of 30 Nov 2026, V-7): a
-- TRUNCATE of it is refused too, by its own guard function, used here and not replaced.
--
-- WHO MAY SEE WHAT, by the store's rule (20261121000001_pf_store.sql, its head). Row level security is on and no role
-- of the API holds a privilege on the table, the server's own included. The only door is the three functions below,
-- which the server's role may call and nobody else: one adds a name's bars and says which minutes it added, one reads
-- the bars of ONE name over a span, one removes the bars over 30 days old and returns nothing. None takes an account
-- and none lists the names held, so which names are stored cannot be read through the API by any account. The second
-- wall follows the store as it stands in the database this file is applied to: where the role the policies bind
-- (monitor_account) owns the store's functions, it is given these three and a policy on the table, which lets a row
-- through only inside a transaction in which one of the three has said so (monitor.minbars); so any other function
-- of the store, and pf_selftest's look through the policies alone, see no row of it. Where the store's functions
-- stayed with their maker, so do these, with no policy. A refusal of any part stops this file whole (it is one
-- statement). pf_selftest() counts every table named pf_… and every function that runs as its owner, so it looks at
-- these without a change: after this file it counts 10 tables and 23 functions (9 and 20 before), and 10 policies
-- where the second wall is in force.
--
-- No function, no column and no row of an earlier file is replaced, altered or removed (the one addition to an
-- earlier table is pf_bars_daily's TRUNCATE trigger), so the server of before this file answers on this database as
-- it did.
do $pf_bars_1m$
declare f regprocedure;
begin

create table if not exists pf_bars_1m (
  symbol      text not null check (symbol ~ '^[A-Z0-9^][A-Z0-9.=^-]{0,19}$'),
  t           timestamptz not null check (mod(extract(epoch from t)::numeric, 60) = 0),   -- the minute's start
  o           numeric,                                    -- open, high, low, close and volume: as fetched, a figure the
  h           numeric,                                    -- source did not give kept as none
  l           numeric,
  c           numeric,
  v           numeric check (v is null or v >= 0),        -- shares
  source      text not null check (char_length(source) between 1 and 200),
  read_at     timestamptz not null,                       -- when the server made the read that brought it
  stored_at   timestamptz not null default now(),         -- when this row was stored
  primary key (symbol, t)
);
create index if not exists pf_bars_1m_t on pf_bars_1m (t);
alter table pf_bars_1m enable row level security;

-- ---------- nothing granted to the API's roles ----------
revoke all on pf_bars_1m from public, anon, authenticated, service_role;

-- ---------- stored as fetched: never changed; removed only by the prune, and only past 30 days ----------
create or replace function pf_minbars_guard() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_op = 'DELETE' then
    if current_setting('monitor.minbars_prune', true) = 'on' and old.t < now() - interval '30 days' then return old; end if;
  end if;
  raise exception 'stored as fetched: a row of % is never changed, and is removed only by the prune of bars over 30 days old', tg_table_name;
end $$;
drop trigger if exists pf_bars_1m_guard on pf_bars_1m;
create trigger pf_bars_1m_guard before update or delete on pf_bars_1m for each row execute function pf_minbars_guard();
drop trigger if exists pf_bars_1m_whole on pf_bars_1m;
create trigger pf_bars_1m_whole before truncate on pf_bars_1m for each statement execute function pf_minbars_guard();
-- the daily bars: a TRUNCATE is refused as a change or a removal of a row is, by the guard their own file made
drop trigger if exists pf_bars_daily_whole on pf_bars_daily;
create trigger pf_bars_daily_whole before truncate on pf_bars_daily for each statement execute function pf_bars_guard();

-- ---------- the only door ----------
-- Adds a name's one-minute bars as fetched, each minute by its start in seconds since 1970; a minute that is held is
-- left as it is. Returns the minutes it added, oldest first.
create or replace function pf_minbars_put(p_symbol text, p_source text, p_read_at timestamptz, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare added jsonb;
begin
  perform set_config('monitor.minbars', 'on', true);
  with ins as (
    insert into pf_bars_1m (symbol, t, o, h, l, c, v, source, read_at)
    select p_symbol, to_timestamp((r->>'t')::bigint), (r->>'o')::numeric, (r->>'h')::numeric, (r->>'l')::numeric, (r->>'c')::numeric, (r->>'v')::numeric, p_source, p_read_at
    from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r
    on conflict (symbol, t) do nothing
    returning t)
  select coalesce(jsonb_agg(extract(epoch from i.t)::bigint order by i.t), '[]'::jsonb) into added from ins i;
  return added;
end $$;

-- One name's bars from a moment up to, not including, another, oldest first: each with its minute, its five figures,
-- its source and when it was read. It answers for the one name it is asked for and lists no other.
create or replace function pf_minbars_get(p_symbol text, p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.minbars', 'on', true);
  return coalesce((select jsonb_agg(jsonb_build_object('t', extract(epoch from b.t)::bigint, 'o', b.o, 'h', b.h, 'l', b.l, 'c', b.c, 'v', b.v, 'source', b.source, 'at', b.read_at) order by b.t)
    from pf_bars_1m b where b.symbol = p_symbol and b.t >= p_from and b.t < p_to), '[]'::jsonb);
end $$;

-- Removes every bar whose own minute is more than 30 days old, and nothing else (the plan's l.1431: "kept 30 days").
-- It returns nothing: not even a count leaves the database.
create or replace function pf_minbars_prune() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.minbars', 'on', true);
  perform set_config('monitor.minbars_prune', 'on', true);
  delete from pf_bars_1m where t < now() - interval '30 days';
  perform set_config('monitor.minbars_prune', '', true);
end $$;

-- ---------- who may call them: the server, and nobody else ----------
for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_minbars\_%' loop
  execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
end loop;
-- (the three of the door; the table's guard is no role's to call)
for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_minbars\_%' and p.prosecdef loop
  execute format('grant execute on function %s to service_role', f);
end loop;

-- ---------- the second wall, as the store has it in this database ----------
if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'pf_get' and pg_get_userbyid(p.proowner) = 'monitor_account') then
  grant create on schema public to monitor_account;   -- held only while the functions are handed over (taken back below)
  grant select, insert, delete on pf_bars_1m to monitor_account;
  drop policy if exists pf_minbars on pf_bars_1m;
  create policy pf_minbars on pf_bars_1m for all to monitor_account using (current_setting('monitor.minbars', true) = 'on') with check (current_setting('monitor.minbars', true) = 'on');
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_minbars\_%' and p.prosecdef loop
    execute format('alter function %s owner to monitor_account', f);
  end loop;
  revoke create on schema public from monitor_account;
end if;

end $pf_bars_1m$;
