-- The paper portfolio's session figures (P-2.5 F1, 30 Nov 2026): one figure a session for each account, fixed once and
-- kept. Nothing fills yet. Until the paper book's switches are on, only the accounts of the server's preview list reach
-- any of the paper book (supabase/functions/_shared/pf/switch.ts).
-- (Rewritten in place on 30 Nov 2026, before it had been applied to any database, by PM A's ruling A9: the figure is
-- fixed once a session PER ACCOUNT, and its rows are the account's private data. The file of before held one shared row
-- a name and session, so another account's answer could tell that a name had been looked at earlier in the session.)
--
-- THE TABLE (PM A's rulings A1, A2, A6 and A9 of 30 Nov 2026). pf_session_facts holds one row an account, a name, a
-- session (its day in the exchange's own calendar) and a kind: "adtv", the session's average daily volume (60d) for that
-- account, with its counts, its window and the five sessions before it as the read gave them (A1, point 2, per account
-- by A9: worked once, at the account's first read of the name in the session that holds the session's own daily bar,
-- a read made for that account, and never worked again for it); "k", the per-bar factor of the fills (A2), which a
-- later step writes. Each row keeps its figures as JSON, the source, when the server made the read (read_at, the
-- server's clock: the account's own look, or later the run for its own order) and when the row was stored (stored_at,
-- the database's). Two accounts may hold two figures for one name and session: each is true of the read it came from.
-- A row is written once: a second write of an account's name, session and kind leaves the first figures and hands them
-- back. Nothing prunes it (an order's audit trail); a row goes only with its account, as every row of the store does.
--
-- WHO MAY SEE WHAT, by the store's rule (20261121000001_pf_store.sql, its head), as for every pf_ row of an account:
-- row level security is on and no role of the API holds a privilege on the table, the server's own included; the only
-- door is the two functions below, which the server's role may call and nobody else, and each names the account in
-- every statement: one stores the account's figure for a session and hands back the row that stands, one reads the
-- account's rows of ONE name and ONE session. Neither lists the names an account holds, and no function reads another
-- account's row. Every row carries its account, with a foreign key to accounts (email): it goes when its account goes.
-- The second wall follows the store as it stands in the database this file is applied to: where the role the policies
-- bind (monitor_account) owns the store's functions, it is given these two and the store's own policy on the table
-- (account = the account the function set for its transaction, monitor.account); where the store's functions stayed with
-- their maker, so do these, with no policy. A refusal of any part stops this file whole (it is one statement).
-- A row is never changed, and never removed but with its account: a trigger of the table's own (pf_facts_guard) refuses
-- a plain UPDATE or DELETE to every role, the table's owner's included, and lets a DELETE through only once the row's
-- account is gone; the daily bars' guard (pf_bars_guard, 20261130000001_pf_bars.sql), used and not replaced, refuses a
-- TRUNCATE. The owner can still disable a trigger, as on any table, and then remove rows (sim/sql/pf-session-facts.test.cjs).
-- pf_selftest() counts every table named pf_… and every function that runs as its owner, so it looks at these without
-- a change: after this file it counts 11 tables and 25 functions (10 and 23 before), and 11 policies where the second
-- wall is in force; its look as a made-up account reads this table too (it has an account column).
--
-- No function, no column and no row of an earlier file is replaced, altered or removed, so the server of before this
-- file answers on this database as it did.
do $pf_session_facts$
declare f regprocedure;
begin

create table if not exists pf_session_facts (
  account     text not null references accounts(email) on delete cascade,   -- whose figure it is: the account's own data
  symbol      text not null check (symbol ~ '^[A-Z0-9^][A-Z0-9.=^-]{0,19}$'),
  session     date not null,                              -- the session's day, in its exchange's own calendar
  kind        text not null check (kind in ('adtv', 'k')),
  figures     jsonb not null check (jsonb_typeof(figures) = 'object'),
  source      text not null check (char_length(source) between 1 and 200),
  read_at     timestamptz not null,                       -- when the server made the read the figures were worked from, for this account
  stored_at   timestamptz not null default now(),         -- when this row was stored
  primary key (account, symbol, session, kind)
);
alter table pf_session_facts enable row level security;

-- ---------- nothing granted to the API's roles ----------
revoke all on pf_session_facts from public, anon, authenticated, service_role;

-- ---------- written once: never changed, removed only with its account ----------
create or replace function pf_facts_guard() returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from accounts where email = old.account) then return old; end if;   -- its account has been deleted
  raise exception 'kept for its account: a row of % is never changed, and goes only with its account', tg_table_name;
end $$;
revoke all on function pf_facts_guard() from public, anon, authenticated, service_role;
drop trigger if exists pf_session_facts_guard on pf_session_facts;
create trigger pf_session_facts_guard before update or delete on pf_session_facts for each row execute function pf_facts_guard();
drop trigger if exists pf_session_facts_whole on pf_session_facts;
create trigger pf_session_facts_whole before truncate on pf_session_facts for each statement execute function pf_bars_guard();

-- ---------- the only door: pf_sessfact_*(p_account, …) ----------
-- Stores the account's figures of one kind for one name and session; where the account holds a row for them it is left
-- as it is. Returns the account's row that stands: its kind, its figures, the read's time and the source.
create or replace function pf_sessfact_put(p_account text, p_symbol text, p_session date, p_kind text, p_figures jsonb, p_read_at timestamptz, p_source text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.account', p_account, true);
  insert into pf_session_facts (account, symbol, session, kind, figures, source, read_at) values (p_account, p_symbol, p_session, p_kind, p_figures, p_source, p_read_at)
  on conflict (account, symbol, session, kind) do nothing;
  return (select jsonb_build_object('kind', f.kind, 'figures', f.figures, 'at', f.read_at, 'source', f.source)
    from pf_session_facts f where f.account = p_account and f.symbol = p_symbol and f.session = p_session and f.kind = p_kind);
end $$;

-- The account's rows of one name for one session, every kind, by kind: each with its figures, the read's time and the
-- source. It answers for the one account, name and session it is asked for and lists no other.
create or replace function pf_sessfact_get(p_account text, p_symbol text, p_session date) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.account', p_account, true);
  return coalesce((select jsonb_agg(jsonb_build_object('kind', f.kind, 'figures', f.figures, 'at', f.read_at, 'source', f.source) order by f.kind)
    from pf_session_facts f where f.account = p_account and f.symbol = p_symbol and f.session = p_session), '[]'::jsonb);
end $$;

-- ---------- who may call them: the server, and nobody else ----------
for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_sessfact\_%' loop
  execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
  execute format('grant execute on function %s to service_role', f);
end loop;

-- ---------- the second wall, as the store has it in this database ----------
if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'pf_get' and pg_get_userbyid(p.proowner) = 'monitor_account') then
  grant create on schema public to monitor_account;   -- held only while the functions are handed over (taken back below)
  grant select, insert on pf_session_facts to monitor_account;
  drop policy if exists pf_own on pf_session_facts;
  create policy pf_own on pf_session_facts for all to monitor_account using (account = current_setting('monitor.account', true)) with check (account = current_setting('monitor.account', true));
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_sessfact\_%' and p.prosecdef loop
    execute format('alter function %s owner to monitor_account', f);
  end loop;
  revoke create on schema public from monitor_account;
end if;

end $pf_session_facts$;
