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
-- by it. No request through the API sets it (no function the API may call sets it but the engine's six: the five
-- below and pf_fill_book), but a session that runs its own SQL on the database can, as the server's role on a direct
-- connection: then every function of the store that runs as the policies' role reads every account's rows through
-- the engine's policy; pf_selftest counts them and says not ok, and the account's functions, which name the account in
-- every statement, still hand back only that account's rows (sim/sql/pf-engine.test.cjs measures it). The engine
-- writes no fill and no event through it: booking (pf_fill_book, the fills' file) and holding (pf_order_hold below)
-- find the book's account and then name it, as every account's function does.
--
-- A RUN OF THE ENGINE IS ONE THE DATABASE WOKE (PM A's ruling A12, (a2), 30 Nov 2026). The server's key is held by
-- GitHub runners too, so the server's role alone is not enough to reach the engine. monitor_pf_wake(), which no API
-- role may call (pg_cron calls it from W2's schedule), makes a run's token (gen_random_uuid()), keeps only its
-- sha256 in pf_engine_beat, and posts to the `daily` function with the cron secret, as monitor_call does, and the
-- token in a header of its own (`x-pf-run`). pf_engine_claim takes the job only with a token whose hash is the last
-- wake's, under four minutes old and not yet spent; it spends it, and its hash becomes the claim. pf_fill_work,
-- pf_order_hold, pf_engine_mark and pf_fill_book each take the run and answer only while it holds a fresh claim (taken
-- or marked less than four minutes ago); otherwise each refuses in the same words ("not a run of the engine"), writes
-- no row and hands back no book. pf_engine_last takes no run and hands back only when the job last ended and whether
-- ok. The work names a book by its id, never by its account: pf_order_hold and pf_fill_book find the account inside.
-- The wake posts only to the address its owner set by hand with monitor_pf_wake_to(url) (an https://<host>/functions/v1
-- address, kept in monitor_pf_wake_address), never to the schedules' functions_url in Vault: the server's role may call
-- monitor_install_cron, which rewrites functions_url, so a runner's key could otherwise point the wake, and its token,
-- at a host of its own (epsilon's check, round 2). No API role may call monitor_pf_wake_to or holds anything on that
-- table (row level security on, no policy); it is run from the SQL editor, before W2's schedule calls the wake. Without
-- an address the wake fails and posts nothing, and makes no token.
-- pg_net keeps a request's headers in net.http_request_queue until it is sent: so that the token cannot be read
-- there, this file first asserts that anon, authenticated and the server's role hold no SELECT on that table (nor on
-- any of its columns), and stops whole if one does, or if pg_net's schema is there without that table. Where pg_net is
-- not installed (no schema `net`) there is nothing to read and nothing to assert.
--
-- THE TABLE. pf_engine_beat holds one row per job ("pf_fills"): when its last run ended and whether it ended ok; the
-- hash of the last wake's token and when it was made, until a claim spends it; the hash of the claim of the run that
-- holds the job now, and when it was taken or last marked; and per name the mark of the bars worked (a minute, in
-- seconds since 1970). It has no account, no portfolio and no order in it, and no token, only hashes; its names are the
-- ones the engine works, so no function hands its marks to anything but the run that takes the claim, and
-- pf_engine_last hands back only when the job last ran and whether it ended ok (the work order's §1: "The live check may
-- read only that it ran"). Row level security on, no privilege for any role of the API, the server's own included.
--
-- THE FIVE FUNCTIONS, the server's role alone may call them, and the wake, which no API role may call:
--   pf_fill_work(run, since): every open book's working orders, and its cancelled ones with shares unfilled until 8
--     days after the cancel (PM A's A13: the window read's reach of 7 days and one more; a bar from before the cancel
--     may still fill: the plan's l.1593–1594), each with the order as accepted, its shares filled and its held reason
--     if it has one; each book by its id, with its capital (the starting NAV: A5, "Capital is the starting NAV until
--     the ladder can move it") and its rows of the settings A5's two blocks read (one_long, one_short, exit_long,
--     exit_short, exit_one: supabase/functions/_shared/pf/presets.ts), every row, so that the run takes the one in
--     force by the store's own rule; and the book's fills since `since` in the names it works, the state the engine
--     works from (supabase/functions/_shared/pf/fills.ts, FillRun.fills). A closed or stopped book hands back nothing.
--   pf_order_hold(run, portfolio, order, words, session): one "held" event an order, by the engine, with its reason's
--     words and the session it holds from where it names one (A8, gaps 3 and 5; fills.ts: one reason an order). An
--     order held already gets no second event, whatever its reason; a cancelled order, or one filled whole, is not
--     held. It finds the book's account, then names it in every statement.
--   pf_engine_claim(job, run): takes the job for the run the last wake made, and hands back the marks; a claim another
--     run took or marked less than four minutes ago refuses it (the work order's S2; §1: "Two runs at once: the second
--     finds the first's claim in the beat row and ends"), and the token stays unspent.
--   pf_engine_mark(job, run, marks, ok): for the run that holds a fresh claim only, moves each name's mark forward
--     (never back) and keeps the claim fresh; with `ok` given, the run ends: when and whether ok are written and the
--     claim is let go.
--   pf_engine_last(job): when the job last ended and whether it ended ok; nothing else.
--   monitor_pf_wake(): the wake above. It stays with its maker, as monitor_call does, and pf_selftest does not count
--     it (it counts the functions named pf_…).
--   monitor_pf_wake_to(url): sets the wake's address, by hand; stays with its maker; no API role may call it. Neither it
--     nor its table (monitor_pf_wake_address, one row) is named pf_…, so pf_selftest counts neither.
--
-- THE WALLS. The second wall follows the store as it stands in the database this file is applied to: where the role
-- the policies bind (monitor_account) owns the store's functions, it is given these five, the engine's read policy on
-- pf_portfolios, pf_settings, pf_order_log, pf_order_events and pf_fill_log, and a policy on the new table, each
-- reading `monitor.engine`; a refusal of any part stops this file whole (it is one statement). Where the store's
-- functions stayed with their maker, so do these, with no policy. pf_selftest() counts every table named pf_… and
-- every function named pf_… that runs as its owner: after this file it counts one table and five functions more than
-- before it, whatever files came before it, and a policy on each table where the second wall is in force: six policies
-- more, one on the new table and the engine's on five of the books' tables, which already had one each.
--
-- WHAT IS NOT TOUCHED. No function, no column and no row of an earlier file is replaced, altered or removed; the one
-- addition to earlier tables is the engine's read policy, which lets nothing through outside the engine's functions.
-- The server of before this file answers on this database as it did.
do $pf_engine$
declare f regprocedure; t text;
begin

-- ---------- first: no API role may read the requests pg_net holds, or this file stops whole ----------
if to_regnamespace('net') is not null then
  if to_regclass('net.http_request_queue') is null then
    raise exception 'pf_engine: pg_net''s schema is here without net.http_request_queue; where a request''s headers wait is not known, so the run''s token is not posted';
  end if;
  if exists (select 1 from unnest(array['anon', 'authenticated', 'service_role']) r
             where exists (select 1 from pg_roles where rolname = r) and has_any_column_privilege(r, 'net.http_request_queue'::regclass, 'select')) then
    raise exception 'pf_engine: an API role may read net.http_request_queue, where the run''s token would wait; nothing of this file is applied';
  end if;
end if;

create table if not exists pf_engine_beat (
  job         text primary key check (job ~ '^[a-z][a-z0-9_]{0,39}$'),
  at          timestamptz,                                      -- when its last run ended
  ok          boolean,                                          -- and whether it ended ok
  claim       bytea,                                            -- the sha256 of the token of the run that holds the job now, if any,
  claimed_at  timestamptz,                                      -- and when it took the claim or last marked
  marks       jsonb not null default '{}'::jsonb check (jsonb_typeof(marks) = 'object'),   -- per name, the last bar worked (seconds since 1970)
  woken       bytea,                                            -- the sha256 of the last wake's token, until a claim spends it,
  woken_at    timestamptz,                                      -- and when the wake made it
  check ((claim is null) = (claimed_at is null)),
  check ((woken is null) = (woken_at is null))
);
alter table pf_engine_beat enable row level security;

-- ---------- nothing granted to the API's roles ----------
revoke all on pf_engine_beat from public, anon, authenticated, service_role;

-- ---------- the wake's address: its owner's, by hand; no API role's ----------
create table if not exists monitor_pf_wake_address (
  one  boolean primary key default true check (one),
  url  text not null check (url ~ '^https://[a-z0-9.-]+(:[0-9]{1,5})?/functions/v1$'),
  at   timestamptz not null default clock_timestamp()
);
alter table monitor_pf_wake_address enable row level security;
revoke all on monitor_pf_wake_address from public, anon, authenticated, service_role;

create or replace function monitor_pf_wake_to(p_url text) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_url is null or p_url !~ '^https://[a-z0-9.-]+(:[0-9]{1,5})?/functions/v1$' then
    raise exception 'the engine''s wake posts to https://<host>/functions/v1 only';
  end if;
  insert into monitor_pf_wake_address (one, url, at) values (true, p_url, clock_timestamp())
    on conflict (one) do update set url = excluded.url, at = excluded.at;
  return 'the engine''s wake posts to ' || p_url;
end $$;
revoke all on function monitor_pf_wake_to(text) from public, anon, authenticated, service_role;

-- ---------- the wake: pg_cron's, no API role's ----------
create or replace function monitor_pf_wake() returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_run uuid := gen_random_uuid(); base text; secret text; rid bigint;
begin
  -- the address its owner set, never Vault's functions_url, which the server's role may rewrite through monitor_install_cron
  select url into base from monitor_pf_wake_address where one;
  if base is null then raise exception 'the engine''s wake has no address: its owner sets it with monitor_pf_wake_to(url)'; end if;
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'cron_secret';
  if secret is null then raise exception 'the schedules are not installed'; end if;
  insert into pf_engine_beat (job) values ('pf_fills') on conflict (job) do nothing;
  update pf_engine_beat set woken = sha256(convert_to(v_run::text, 'UTF8')), woken_at = clock_timestamp() where job = 'pf_fills';
  select net.http_post(
    url     := base || '/daily?job=pf_fills',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', secret, 'x-pf-run', v_run::text),
    body    := '{}'::jsonb,
    timeout_milliseconds := 120000
  ) into rid;
  return rid;
end $$;
revoke all on function monitor_pf_wake() from public, anon, authenticated, service_role;

-- ---------- the engine's door ----------
create or replace function pf_fill_work(p_run uuid, p_since timestamptz) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_e text := current_setting('monitor.engine', true); r jsonb;
begin
  perform set_config('monitor.engine', 'on', true);
  if p_run is null or not exists (select 1 from pf_engine_beat b where b.claim = sha256(convert_to(p_run::text, 'UTF8')) and b.claimed_at > clock_timestamp() - interval '4 minutes') then
    raise exception 'not a run of the engine';
  end if;
  if p_since is null then raise exception 'the work is read from a moment on'; end if;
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
      and (o.cancelled is null or o.cancelled > clock_timestamp() - interval '8 days'))   -- A13: until 8 days after the cancel
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'base', b.base, 'start', b.start, 'capital', b.starting_nav,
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
  return r;
end $$;

create or replace function pf_order_hold(p_run uuid, p_id uuid, p_n int, p_words text, p_session date) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare o pf_order_log%rowtype; h record; v_n int; v_at timestamptz; v_account text; v_e text := current_setting('monitor.engine', true);
begin
  perform set_config('monitor.engine', 'on', true);   -- to read the claim, and whose book it is
  if p_run is null or not exists (select 1 from pf_engine_beat b where b.claim = sha256(convert_to(p_run::text, 'UTF8')) and b.claimed_at > clock_timestamp() - interval '4 minutes') then
    raise exception 'not a run of the engine';
  end if;
  select account into v_account from pf_portfolios where id = p_id;
  perform set_config('monitor.engine', coalesce(v_e, ''), true);
  if v_account is null then raise exception 'No such paper portfolio.'; end if;
  perform set_config('monitor.account', v_account, true);
  perform 1 from pf_portfolios where id = p_id and account = v_account for update;   -- one write to a portfolio at a time
  if not found then raise exception 'No such paper portfolio.'; end if;
  select * into o from pf_order_log where portfolio_id = p_id and n = p_n and account = v_account;
  if not found then raise exception 'No such order in this portfolio.'; end if;
  if p_words is null or char_length(btrim(p_words)) not between 1 and 500 then raise exception 'a hold names its reason'; end if;
  select e.detail, e.at into h from pf_order_events e where e.portfolio_id = p_id and e.order_n = p_n and e.account = v_account and e.kind = 'held' order by e.n limit 1;
  if found then return jsonb_build_object('added', false, 'words', h.detail->>'words', 'session', h.detail->>'session', 'at', h.at); end if;
  if exists (select 1 from pf_order_events e where e.portfolio_id = p_id and e.order_n = p_n and e.account = v_account and e.kind = 'cancelled')
     or (select coalesce(sum(f.qty), 0) from pf_fill_log f where f.portfolio_id = p_id and f.order_n = p_n and f.account = v_account) >= o.qty then
    return null;   -- not open: nothing to hold
  end if;
  select coalesce(max(e.n), 0) + 1 into v_n from pf_order_events e where e.portfolio_id = p_id and e.order_n = p_n and e.account = v_account;
  v_at := clock_timestamp();
  insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, detail, at)
  values (p_id, p_n, v_n, v_account, 'held', 'engine', jsonb_strip_nulls(jsonb_build_object('words', p_words, 'session', p_session)), v_at);
  return jsonb_build_object('added', true, 'words', p_words, 'session', p_session, 'at', v_at);
end $$;

create or replace function pf_engine_claim(p_job text, p_run uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare b pf_engine_beat%rowtype; v_e text := current_setting('monitor.engine', true);
begin
  perform set_config('monitor.engine', 'on', true);
  select * into b from pf_engine_beat where job = p_job for update;
  if not found or p_run is null or b.woken is distinct from sha256(convert_to(p_run::text, 'UTF8')) or b.woken_at <= clock_timestamp() - interval '4 minutes' then
    raise exception 'not a run of the engine';   -- no token, another wake's, a spent one or one over four minutes old
  end if;
  if b.claim is not null and b.claimed_at > clock_timestamp() - interval '4 minutes' then
    perform set_config('monitor.engine', coalesce(v_e, ''), true);
    return null;   -- another run holds the job; the token stays unspent
  end if;
  update pf_engine_beat set claim = b.woken, claimed_at = clock_timestamp(), woken = null, woken_at = null where job = p_job;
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
  if not found or p_run is null or b.claim is distinct from sha256(convert_to(p_run::text, 'UTF8')) or b.claimed_at <= clock_timestamp() - interval '4 minutes' then
    raise exception 'not a run of the engine';   -- the claim is another run's, none, or over four minutes old: nothing is written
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
