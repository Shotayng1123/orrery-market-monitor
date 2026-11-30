-- The paper portfolio's session figures (P-2.5 F1, 30 Nov 2026): one figure a name and a session, fixed once and kept.
-- Nothing fills yet. Until the paper book's switches are on, only the accounts of the server's preview list reach any
-- of the paper book (supabase/functions/_shared/pf/switch.ts).
--
-- THE TABLE (PM A's rulings A1, A2 and A6 of 30 Nov 2026). pf_session_facts holds one row a name, a session (its day in
-- the exchange's own calendar) and a kind: "adtv", the session's one average daily volume (60d) with its counts, its
-- window and the five sessions before it as the read gave them (A1, point 2: worked once, at the first read of the name
-- made in the session that holds the session's own daily bar, and never worked again); "k", the per-bar factor of the
-- fills (A2), which a later step writes. Each row keeps its figures as JSON, the source, when the server made the read
-- (read_at, the server's clock) and when the row was stored (stored_at, the database's). MARKET DATA ONLY, for every name
-- alike, held or not (A6): it has no account, no portfolio and no order in it, no key ties a row to one, and nothing in
-- it says who looked at a name or ordered one. A row is written once: a second write of a name, session and kind leaves
-- the first figures and hands them back. It is never pruned (A6: it is an order's audit trail).
-- The daily bars' own guard (pf_bars_guard, 20261130000001_pf_bars.sql), used here and not replaced, refuses a plain
-- UPDATE, DELETE or TRUNCATE of it, to every role, the table's owner's included. The owner can still disable the
-- trigger, as on any table, and then remove rows (sim/sql/pf-session-facts.test.cjs).
--
-- WHO MAY SEE WHAT, by the store's rule (20261121000001_pf_store.sql, its head). Row level security is on and no role
-- of the API holds a privilege on the table, the server's own included. The only door is the two functions below, which
-- the server's role may call and nobody else: one stores a name's figure for a session and hands back the row that
-- stands, one reads the rows of ONE name and ONE session. None takes an account and none lists the names held. The
-- second wall follows the store as it stands in the database this file is applied to: where the role the policies bind
-- (monitor_account) owns the store's functions, it is given these two and a policy on the table, which lets a row
-- through only inside a transaction in which one of the two has said so (monitor.sessfacts); so any other function of
-- the store, and pf_selftest's look through the policies alone, see no row of it. Where the store's functions stayed
-- with their maker, so do these, with no policy. A refusal of any part stops this file whole (it is one statement).
-- pf_selftest() counts every table named pf_… and every function that runs as its owner, so it looks at these without
-- a change: after this file it counts 11 tables and 25 functions (10 and 23 before), and 11 policies where the second
-- wall is in force.
--
-- No function, no column and no row of an earlier file is replaced, altered or removed, so the server of before this
-- file answers on this database as it did.
do $pf_session_facts$
declare f regprocedure;
begin

create table if not exists pf_session_facts (
  symbol      text not null check (symbol ~ '^[A-Z0-9^][A-Z0-9.=^-]{0,19}$'),
  session     date not null,                              -- the session's day, in its exchange's own calendar
  kind        text not null check (kind in ('adtv', 'k')),
  figures     jsonb not null check (jsonb_typeof(figures) = 'object'),
  source      text not null check (char_length(source) between 1 and 200),
  read_at     timestamptz not null,                       -- when the server made the read the figures were worked from
  stored_at   timestamptz not null default now(),         -- when this row was stored
  primary key (symbol, session, kind)
);
alter table pf_session_facts enable row level security;

-- ---------- nothing granted to the API's roles ----------
revoke all on pf_session_facts from public, anon, authenticated, service_role;

-- ---------- written once: never changed, never removed (the daily bars' own guard) ----------
drop trigger if exists pf_session_facts_guard on pf_session_facts;
create trigger pf_session_facts_guard before update or delete on pf_session_facts for each row execute function pf_bars_guard();
drop trigger if exists pf_session_facts_whole on pf_session_facts;
create trigger pf_session_facts_whole before truncate on pf_session_facts for each statement execute function pf_bars_guard();

-- ---------- the only door ----------
-- Stores a name's figures of one kind for one session; where a row is held for them it is left as it is. Returns the
-- row that stands: its kind, its figures, the read's time and the source.
create or replace function pf_sessfact_put(p_symbol text, p_session date, p_kind text, p_figures jsonb, p_read_at timestamptz, p_source text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.sessfacts', 'on', true);
  insert into pf_session_facts (symbol, session, kind, figures, source, read_at) values (p_symbol, p_session, p_kind, p_figures, p_source, p_read_at)
  on conflict (symbol, session, kind) do nothing;
  return (select jsonb_build_object('kind', f.kind, 'figures', f.figures, 'at', f.read_at, 'source', f.source)
    from pf_session_facts f where f.symbol = p_symbol and f.session = p_session and f.kind = p_kind);
end $$;

-- One name's rows for one session, every kind, by kind: each with its figures, the read's time and the source. It
-- answers for the one name and session it is asked for and lists no other.
create or replace function pf_sessfact_get(p_symbol text, p_session date) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.sessfacts', 'on', true);
  return coalesce((select jsonb_agg(jsonb_build_object('kind', f.kind, 'figures', f.figures, 'at', f.read_at, 'source', f.source) order by f.kind)
    from pf_session_facts f where f.symbol = p_symbol and f.session = p_session), '[]'::jsonb);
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
  drop policy if exists pf_sessfacts on pf_session_facts;
  create policy pf_sessfacts on pf_session_facts for all to monitor_account using (current_setting('monitor.sessfacts', true) = 'on') with check (current_setting('monitor.sessfacts', true) = 'on');
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_sessfact\_%' and p.prosecdef loop
    execute format('alter function %s owner to monitor_account', f);
  end loop;
  revoke create on schema public from monitor_account;
end if;

end $pf_session_facts$;
