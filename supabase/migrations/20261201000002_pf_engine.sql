-- The paper portfolio's fill engine, its own door (P-2.5, slice S2; written 30 Nov 2026). Nothing calls it yet and
-- nothing fills: the fills job (the work order's W1) will, from the server's `daily` function only (C/p25-workorder.md
-- §1, the plan's C-1), and it is not woken before the costs step is live (the orchestrator's decision 1 of 30 Nov
-- 2026). Until the paper book's switches are on, only the accounts of the server's preview list reach any of the
-- paper book (supabase/functions/_shared/pf/switch.ts).
--
-- WHAT THE ENGINE MAY DO (the plan's l.1371–1372: "The fill, strike and risk jobs run as the service role across all
-- portfolios, as a broker's books do"). Every other function of the store answers for the one account it is handed.
-- The engine must read every open book's working orders at once, and it does so through a policy of its own, as the
-- bars' tables do (20261130000001_pf_bars.sql, `monitor.bars`): on the store's tables a read is let through to the role
-- the policies bind only where the engine's setting (`monitor.engine`) is on. The engine's functions set it and put
-- back what they found before they return, so nothing after one in the transaction, pf_selftest among them, sees a row
-- by it. No request through the API sets it (no function the API may call sets it but the engine's five), but a
-- session that runs its own SQL on the database can, as the server's role on a direct connection: then every function
-- of the store that runs as the policies' role reads every account's rows through the engine's policy; pf_selftest
-- counts them and says not ok, and the account's functions, which name the account in every statement, still hand
-- back only that account's rows (sim/sql/pf-engine.test.cjs measures it). The engine writes no fill and no event through it: booking (pf_fill_book, the fills'
-- file) and holding (pf_order_hold below) name the account, as every account's function does.
--
-- THE TABLE. pf_engine_beat holds one row per job ("pf_fills"): when its last run ended and whether it ended ok; the
-- claim of the run that holds the job now, and when it was taken; and per name the mark of the bars worked (a minute,
-- in seconds since 1970). It has no account, no portfolio and no order in it; its names are the ones the engine works,
-- so no function hands its marks to anything but the run that holds the claim, and pf_engine_last hands back only when
-- the job last ran and whether it ended ok (the work order's §1: "The live check may read only that it ran"). Row level
-- security on, no privilege for any role of the API, the server's own included.
--
-- THE FIVE FUNCTIONS, the server's role alone may call them:
--   pf_fill_work(since): every open book's working orders, and its cancelled ones whose cancel minute the stored
--     one-minute bars of the name have not passed (a bar from before the cancel may still fill: the plan's
--     l.1593–1594), each with the order as accepted, its shares filled and its held reason if it has one; each book
--     with its account, its capital (the starting NAV: A5, "Capital is the starting NAV until the ladder can move
--     it") and its rows of the settings A5's two blocks read (one_long, one_short, exit_long, exit_short, exit_one:
--     supabase/functions/_shared/pf/presets.ts), every row, so that the run takes the one in force by the store's own
--     rule; and the book's fills since `since` in the names it works, the state the engine works from
--     (supabase/functions/_shared/pf/fills.ts, FillRun.fills). A closed or stopped book hands back nothing.
--   pf_order_hold(account, portfolio, order, words, session): one "held" event an order, by the engine, with its
--     reason's words and the session it holds from where it names one (A8, gaps 3 and 5; fills.ts: one reason an
--     order). An order held already gets no second event, whatever its reason; a cancelled order, or one filled
--     whole, is not held. Names the account in every statement.
--   pf_engine_claim(job, run): takes the job for a run, and hands back the marks; a claim another run took less than
--     four minutes ago refuses it (the work order's S2; §1: "Two runs at once: the second finds the first's claim in
--     the beat row and ends").
--   pf_engine_mark(job, run, marks, ok): for the run that holds the claim only, moves each name's mark forward (never
--     back) and keeps the claim fresh; with `ok` given, the run ends: when and whether ok are written and the claim
--     is let go. A run whose claim another took writes nothing.
--   pf_engine_last(job): when the job last ended and whether it ended ok; nothing else.
--
-- THE WALLS. The second wall follows the store as it stands in the database this file is applied to: where the role
-- the policies bind (monitor_account) owns the store's functions, it is given these five, the engine's read policy on
-- pf_portfolios, pf_settings, pf_order_log, pf_order_events and pf_fill_log, and a policy on the new table, each
-- reading `monitor.engine`; a refusal of any part stops this file whole (it is one statement). Where the store's
-- functions stayed with their maker, so do these, with no policy. pf_selftest() counts every table named pf_… and
-- every function that runs as its owner: after this file it counts one table and five functions more than before it,
-- whatever files came before it, and a policy on each table where the second wall is in force: six policies more,
-- one on the new table and the engine's on five of the books' tables, which already had one each.
--
-- WHAT IS NOT TOUCHED. No function, no column and no row of an earlier file is replaced, altered or removed; the one
-- addition to earlier tables is the engine's read policy, which lets nothing through outside the engine's functions.
-- The server of before this file answers on this database as it did.
do $pf_engine$
declare f regprocedure; t text;
begin

create table if not exists pf_engine_beat (
  job         text primary key check (job ~ '^[a-z][a-z0-9_]{0,39}$'),
  at          timestamptz,                                      -- when its last run ended
  ok          boolean,                                          -- and whether it ended ok
  claim       uuid,                                             -- the run that holds the job now, if any,
  claimed_at  timestamptz,                                      -- and when it took the claim or last marked
  marks       jsonb not null default '{}'::jsonb check (jsonb_typeof(marks) = 'object'),   -- per name, the last bar worked (seconds since 1970)
  check ((claim is null) = (claimed_at is null))
);
alter table pf_engine_beat enable row level security;

-- ---------- nothing granted to the API's roles ----------
revoke all on pf_engine_beat from public, anon, authenticated, service_role;

-- ---------- the engine's door ----------
create or replace function pf_fill_work(p_since timestamptz) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_e text := current_setting('monitor.engine', true); v_m text := current_setting('monitor.minbars', true); r jsonb;
begin
  if p_since is null then raise exception 'the work is read from a moment on'; end if;
  perform set_config('monitor.engine', 'on', true);
  perform set_config('monitor.minbars', 'on', true);   -- the one-minute bars' own door: where the stored bars stand
  with o as (
    select o.portfolio_id, o.account, o.n, o.at, o.symbol, o.name, o.venue, o.ccy, o.lot, o.side, o.size_by, o.size_value, o.qty, o.p_size, o.p_size_at, o.p_size_source, o.p_size_stale, o.fx, o.sized,
      (select min(e.at) from pf_order_events e where e.portfolio_id = o.portfolio_id and e.order_n = o.n and e.account = o.account and e.kind = 'cancelled') as cancelled,
      (select jsonb_build_object('words', e.detail->>'words', 'session', e.detail->>'session', 'at', e.at) from pf_order_events e
        where e.portfolio_id = o.portfolio_id and e.order_n = o.n and e.account = o.account and e.kind = 'held' order by e.n limit 1) as held,
      (select coalesce(sum(f.qty), 0) from pf_fill_log f where f.portfolio_id = o.portfolio_id and f.order_n = o.n and f.account = o.account) as filled
    from pf_order_log o join pf_portfolios b on b.id = o.portfolio_id and b.account = o.account
    where b.status = 'open'),
  w as (
    select * from o where o.filled < o.qty
      and (o.cancelled is null or not exists (select 1 from pf_bars_1m m where m.symbol = o.symbol and m.t > date_trunc('minute', o.cancelled))))
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'account', b.account, 'base', b.base, 'start', b.start, 'capital', b.starting_nav,
      'settings', coalesce((select jsonb_agg(jsonb_build_object('n', s.n, 'key', s.key, 'value', s.value, 'origin', s.origin, 'effectiveFrom', s.effective_from, 'at', s.at) order by s.n)
        from pf_settings s where s.portfolio_id = b.id and s.account = b.account and s.key in ('one_long', 'one_short', 'exit_long', 'exit_short', 'exit_one')), '[]'::jsonb),
      'orders', (select jsonb_agg(jsonb_build_object('id', w.n, 'at', w.at, 'symbol', w.symbol, 'name', w.name, 'venue', w.venue, 'ccy', w.ccy, 'lot', w.lot, 'side', w.side, 'by', w.size_by, 'value', w.size_value, 'qty', w.qty,
          'price', jsonb_build_object('price', w.p_size, 'at', w.p_size_at, 'source', w.p_size_source, 'tooOld', w.p_size_stale), 'fx', w.fx, 'sized', w.sized,
          'cancelled', w.cancelled, 'held', w.held, 'filled', w.filled) order by w.at, w.n) from w where w.portfolio_id = b.id),
      'fills', coalesce((select jsonb_agg(jsonb_build_object('order', f.order_n, 't', extract(epoch from f.t)::bigint, 'seq', f.seq, 'qty', f.qty, 'session', f.session) order by f.t, f.order_n, f.seq)
        from pf_fill_log f join pf_order_log x on x.portfolio_id = f.portfolio_id and x.n = f.order_n and x.account = f.account
        where f.portfolio_id = b.id and f.account = b.account and f.t >= p_since and x.symbol in (select w.symbol from w where w.portfolio_id = b.id)), '[]'::jsonb))
    order by b.created_at, b.id), '[]'::jsonb) into r
  from pf_portfolios b where b.status = 'open' and exists (select 1 from w where w.portfolio_id = b.id);
  perform set_config('monitor.engine', coalesce(v_e, ''), true);
  perform set_config('monitor.minbars', coalesce(v_m, ''), true);
  return r;
end $$;

create or replace function pf_order_hold(p_account text, p_id uuid, p_n int, p_words text, p_session date) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare o pf_order_log%rowtype; h record; v_n int; v_at timestamptz;
begin
  perform set_config('monitor.account', p_account, true);
  perform 1 from pf_portfolios where id = p_id and account = p_account for update;   -- one write to a portfolio at a time
  if not found then raise exception 'No such paper portfolio in your account.'; end if;
  select * into o from pf_order_log where portfolio_id = p_id and n = p_n and account = p_account;
  if not found then raise exception 'No such order in this portfolio.'; end if;
  if p_words is null or char_length(btrim(p_words)) not between 1 and 500 then raise exception 'a hold names its reason'; end if;
  select e.detail, e.at into h from pf_order_events e where e.portfolio_id = p_id and e.order_n = p_n and e.account = p_account and e.kind = 'held' order by e.n limit 1;
  if found then return jsonb_build_object('added', false, 'words', h.detail->>'words', 'session', h.detail->>'session', 'at', h.at); end if;
  if exists (select 1 from pf_order_events e where e.portfolio_id = p_id and e.order_n = p_n and e.account = p_account and e.kind = 'cancelled')
     or (select coalesce(sum(f.qty), 0) from pf_fill_log f where f.portfolio_id = p_id and f.order_n = p_n and f.account = p_account) >= o.qty then
    return null;   -- not open: nothing to hold
  end if;
  select coalesce(max(e.n), 0) + 1 into v_n from pf_order_events e where e.portfolio_id = p_id and e.order_n = p_n and e.account = p_account;
  v_at := clock_timestamp();
  insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, detail, at)
  values (p_id, p_n, v_n, p_account, 'held', 'engine', jsonb_strip_nulls(jsonb_build_object('words', p_words, 'session', p_session)), v_at);
  return jsonb_build_object('added', true, 'words', p_words, 'session', p_session, 'at', v_at);
end $$;

create or replace function pf_engine_claim(p_job text, p_run uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare b pf_engine_beat%rowtype; v_e text := current_setting('monitor.engine', true);
begin
  if p_run is null then raise exception 'a run names itself'; end if;
  perform set_config('monitor.engine', 'on', true);
  insert into pf_engine_beat (job) values (p_job) on conflict (job) do nothing;
  select * into b from pf_engine_beat where job = p_job for update;
  if b.claim is not null and b.claim <> p_run and b.claimed_at > clock_timestamp() - interval '4 minutes' then
    perform set_config('monitor.engine', coalesce(v_e, ''), true);
    return null;   -- another run holds the job
  end if;
  update pf_engine_beat set claim = p_run, claimed_at = clock_timestamp() where job = p_job;
  perform set_config('monitor.engine', coalesce(v_e, ''), true);
  return jsonb_build_object('marks', b.marks);
end $$;

create or replace function pf_engine_mark(p_job text, p_run uuid, p_marks jsonb, p_ok boolean) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare b pf_engine_beat%rowtype; v_e text := current_setting('monitor.engine', true); v_marks jsonb := coalesce(p_marks, '{}'::jsonb);
begin
  if jsonb_typeof(v_marks) <> 'object' or exists (select 1 from jsonb_each(v_marks) m where m.key !~ '^[A-Z0-9^][A-Z0-9.=^-]{0,19}$' or jsonb_typeof(m.value) <> 'number') then
    raise exception 'a mark is a name and a minute';
  end if;
  perform set_config('monitor.engine', 'on', true);
  select * into b from pf_engine_beat where job = p_job for update;
  if not found or p_run is null or b.claim is distinct from p_run then
    perform set_config('monitor.engine', coalesce(v_e, ''), true);
    return false;   -- the claim is another run's, or none: nothing is written
  end if;
  update pf_engine_beat set
    marks = (select coalesce(jsonb_object_agg(z.k, to_jsonb(z.v)), '{}'::jsonb) from (select m.key as k, max((m.value #>> '{}')::numeric) as v
      from (select * from jsonb_each(b.marks) union all select * from jsonb_each(v_marks)) m group by m.key) z),
    at = case when p_ok is null then at else clock_timestamp() end,
    ok = case when p_ok is null then ok else p_ok end,
    claim = case when p_ok is null then claim end,
    claimed_at = case when p_ok is null then clock_timestamp() end
  where job = p_job;
  perform set_config('monitor.engine', coalesce(v_e, ''), true);
  return true;
end $$;

create or replace function pf_engine_last(p_job text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r jsonb; v_e text := current_setting('monitor.engine', true);
begin
  perform set_config('monitor.engine', 'on', true);
  select jsonb_build_object('at', b.at, 'ok', b.ok) into r from pf_engine_beat b where b.job = p_job;
  perform set_config('monitor.engine', coalesce(v_e, ''), true);
  return coalesce(r, jsonb_build_object('at', null, 'ok', null));
end $$;

-- ---------- who may call them: the server, and nobody else ----------
for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
    and p.proname in ('pf_fill_work', 'pf_order_hold', 'pf_engine_claim', 'pf_engine_mark', 'pf_engine_last') loop
  execute format('revoke all on function %s from public, anon, authenticated', f);
  execute format('grant execute on function %s to service_role', f);
end loop;

-- ---------- the second wall, as the store has it in this database ----------
if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'pf_get' and pg_get_userbyid(p.proowner) = 'monitor_account') then
  grant create on schema public to monitor_account;   -- held only while the functions are handed over (taken back below)
  grant select, insert, update on pf_engine_beat to monitor_account;
  drop policy if exists pf_engine on pf_engine_beat;
  create policy pf_engine on pf_engine_beat for all to monitor_account using (current_setting('monitor.engine', true) = 'on') with check (current_setting('monitor.engine', true) = 'on');
  foreach t in array array['pf_portfolios', 'pf_settings', 'pf_order_log', 'pf_order_events', 'pf_fill_log'] loop
    execute format('drop policy if exists pf_engine on %I', t);
    execute format('create policy pf_engine on %I for select to monitor_account using (current_setting(''monitor.engine'', true) = ''on'')', t);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
      and p.proname in ('pf_fill_work', 'pf_order_hold', 'pf_engine_claim', 'pf_engine_mark', 'pf_engine_last') and p.prosecdef loop
    execute format('alter function %s owner to monitor_account', f);
  end loop;
  revoke create on schema public from monitor_account;
end if;

end $pf_engine$;
