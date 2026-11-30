-- The paper portfolio's fills (P-2.5, slice S1; written 30 Nov 2026): where an order's fills are kept, and how an
-- account reads them. Nothing writes this table yet and nothing fills: the fills job (the work order's W1) books here
-- from the server's `daily` function only (C/p25-workorder.md §1, the plan's C-1), and it is not woken before the costs
-- step is live (the orchestrator's decision 1 of 30 Nov 2026). Until the paper book's switches are on, only the
-- accounts of the server's preview list reach any of the paper book (supabase/functions/_shared/pf/switch.ts).
--
-- THE TABLE (the plan's l.1404, as the work order's S1 cuts it). pf_fill_log holds one row per fill: its portfolio,
-- its order, the bar's time (the minute's start), a sequence and the account; the shares; what the fill used of its
-- bar (open, high, low, close and volume as stored, the time of the read that brought it and its source: PM A's A2,
-- "a fill row keeps what it used of its bar", so the prune of the one-minute bars after 30 days loses nothing a fill
-- used, and no key ties a fill to a bar); the rate it worked at and whether the order kept one (A8, gap 5: an order
-- with no rate kept works at 20% and its page says so; supabase/functions/_shared/pf/fills.ts); k with its five dates
-- and the volume counted, v × min(1, k) (A2, C-33, V-3); the session's average daily volume and its session (A1); and
-- when it was booked. Unique (portfolio, order, bar time, sequence), the plan's key: a job run twice books nothing
-- twice. Append-only by the store's own guard (pf_guard_append): a row is never changed, and goes only with its
-- portfolio, by pf_delete's cascade or its account's deletion; a TRUNCATE of it is refused by the same guard. The
-- table's owner can still disable the guard, as on any table (the check of P-2.4b, V-1).
--
-- THE COST FIELDS ARE EMPTY, AND NO MARK IS WRITTEN. The plan's fill row carries its reference price, half-spread,
-- impact, commission, fees, FX and settlement (l.1404). They are columns here, empty, for the costs step (P-2.6) to
-- fill when it books; pf_fill_book below writes them from what it is handed, so that step replaces no function.
-- PM A's A8, gap 2 asked a mark "costs were not built when this filled" on any fill booked before costs exist. The
-- orchestrator's decision 1 of 30 Nov 2026 ("Costs before the wake": no fill is ever booked without its costs; the
-- wake comes after P-2.6) makes that case impossible, so no such mark is written and no column holds one.
--
-- WHO MAY SEE WHAT: the walls of pf_order_log (20261124000002_pf_orders.sql, its head). Row level security on and no
-- privilege for any role of the API, the server's own included; the only door is the three functions below, which the
-- server's role may call and nobody else, and each of which names the account in every statement (pf_fill_book once it
-- has found it from the book); every row carries
-- (portfolio_id, account) with a foreign key to pf_portfolios (id, account), and (portfolio_id, order_n) with one to
-- pf_order_log, so no fill can name another account's portfolio or an order of another portfolio. The second wall
-- follows the store as it stands in the database this file is applied to: where the role the policies bind
-- (monitor_account) owns the store's functions, it is given these three and the account's policy on the new table; a
-- refusal of any part stops this file whole (it is one statement). Where the store's functions stayed with their
-- maker, so do these, with no policy. pf_selftest() counts every table named pf_… and every function that runs as its
-- owner, so it looks at these without a change: after this file it counts one table and three functions more than
-- before it, whatever files came before it, and a policy on each table where the second wall is in force.
--
-- THE THREE FUNCTIONS. pf_fill_book(run, portfolio, fills) books a portfolio's fills. It is the engine's: it answers
-- only for a run that holds a fresh claim of the engine (PM A's ruling A12, (a2): a token the database's wake makes,
-- whose hash pf_engine_beat keeps; the next file, 20261201000002_pf_engine.sql, makes that table and the wake, and
-- until it is applied pf_fill_book books nothing), and otherwise refuses in the engine's words ("not a run of the
-- engine") and writes no row. It names a book by its id and finds the account inside (A12, (e)). A fill whose key is
-- held is left as it stands; each fill must be whole lots of its order, on a bar after its order's acceptance minute and not
-- on one that starts after its cancel (the plan's l.1539–1541, l.1593–1594), and an order's fills may not add up to
-- more than its size (l.1547: q_b = min(left, …)); otherwise nothing of the call is booked. For each order a call adds
-- fills to, it adds one event, "filled" where the fills reach the order's size and "partly filled" otherwise, kinds
-- the events table already allows; a call that adds no fill adds no event. pf_fill_list(account, portfolio, order)
-- hands back one order's fills and its events with their detail. pf_fill_sums(account, portfolio) hands back each
-- order's shares filled with its first and last fill's bar, and by name the shares filled by side, their signed sum
-- (buy and cover up, sell and short down: PM A's W-f, point 1, F = Buy fills − Sell fills) and the open orders'
-- unfilled shares by side, the working apart from the held (A8, gap 1; W-f, point 3).
--
-- WHAT IS NOT TOUCHED. No function, no column and no row of an earlier file is replaced, altered or removed, so the
-- server of before this file answers on this database as it did. pf_delete (the store's) removes a portfolio's row;
-- its fills go with it by their foreign keys, inside its transaction.
do $pf_fill_log$
declare f regprocedure;
begin

create table if not exists pf_fill_log (
  portfolio_id   uuid not null,
  order_n        int  not null,
  t              timestamptz not null check (mod(extract(epoch from t)::numeric, 60) = 0),   -- the bar's time: the minute's start
  seq            int  not null default 1 check (seq >= 1),                                     -- a sequence, for more than one fill of an order on one bar
  account        text not null,
  qty            numeric not null check (qty > 0 and qty = trunc(qty)),                        -- the shares
  bar_o          numeric,                                                                      -- what the fill used of its bar, as stored: open, high, low,
  bar_h          numeric,                                                                      -- close (a figure the source did not give kept as none),
  bar_l          numeric,
  bar_c          numeric,
  bar_v          numeric not null check (bar_v > 0),                                           -- and volume as fetched (a fill is only on a bar with volume)
  bar_read_at    timestamptz not null,                                                         -- when the server made the read that brought the bar
  bar_source     text not null check (char_length(bar_source) between 1 and 200),
  rate           numeric not null check (rate between 5 and 20),                               -- the participation rate it worked at, in %
  rate_kept      boolean not null,                                                             -- false: the order kept none, and it worked at 20%
  k              numeric not null check (k > 0),                                               -- k (E), and its five sessions' dates
  k_days         date[] not null check (array_length(k_days, 1) = 5 and array_position(k_days, null) is null),
  counted        numeric not null check (counted > 0 and counted <= bar_v),                    -- the volume counted: v × min(1, k)
  adtv           numeric not null check (adtv > 0),                                            -- the session's avg daily volume (60d), fixed (A1)
  session        date not null,                                                                -- its session: the bar's day at its exchange
  booked_at      timestamptz not null default now(),
  -- the costs (the plan's l.1404): empty until the costs step books with them (see this file's head)
  price              numeric check (price is null or price > 0),
  price_kind         text check (price_kind is null or char_length(price_kind) between 1 and 40),
  price_source       text check (price_source is null or char_length(price_source) between 1 and 200),
  half_spread        numeric,
  half_spread_basis  text check (half_spread_basis is null or char_length(half_spread_basis) between 1 and 200),
  impact             numeric,
  impact_inputs      jsonb,
  commission         numeric,
  fees               jsonb,
  fx                 jsonb,
  settle_on          date,
  marks              text[],
  primary key (portfolio_id, order_n, t, seq),
  foreign key (portfolio_id, order_n) references pf_order_log (portfolio_id, n) on delete cascade,
  foreign key (portfolio_id, account) references pf_portfolios (id, account) on delete cascade
);
alter table pf_fill_log enable row level security;

-- ---------- nothing granted to the API's roles ----------
revoke all on pf_fill_log from public, anon, authenticated, service_role;

-- ---------- what is never changed: the store's own guard ----------
drop trigger if exists pf_fill_log_guard on pf_fill_log;
create trigger pf_fill_log_guard before update or delete on pf_fill_log for each row execute function pf_guard_append();
-- and a TRUNCATE, which no row trigger sees, by the same guard (it refuses any change that is not a portfolio's own removal)
drop trigger if exists pf_fill_log_whole on pf_fill_log;
create trigger pf_fill_log_whole before truncate on pf_fill_log for each statement execute function pf_guard_append();

-- ---------- the only door: pf_fill_*(p_account, …) ----------
-- Books a portfolio's fills, for the engine's run that holds a fresh claim. Each is {order, t (the bar's minute, seconds since 1970), seq (1 when left out), qty, bar:
-- {o, h, l, c, v, at, source}, rate, kept, k, days, counted, adtv, session} and, from the costs step, its costs. Hands
-- back the fills it added, {order, t, seq}, oldest first.
create or replace function pf_fill_book(p_run uuid, p_id uuid, p_fills jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare added jsonb; v_bad text; r record; v_n int; v_qty numeric; v_sum numeric; p_account text; v_e text := current_setting('monitor.engine', true);
begin
  perform set_config('monitor.engine', 'on', true);   -- to read the engine's claim, and whose book it is
  if p_run is null or not exists (select 1 from pf_engine_beat b where b.claim = sha256(convert_to(p_run::text, 'UTF8')) and b.claimed_at > clock_timestamp() - interval '4 minutes') then
    raise exception 'not a run of the engine';
  end if;
  select account into p_account from pf_portfolios where id = p_id;
  perform set_config('monitor.engine', coalesce(v_e, ''), true);
  if p_account is null then raise exception 'No such paper portfolio.'; end if;
  perform set_config('monitor.account', p_account, true);
  perform 1 from pf_portfolios where id = p_id and account = p_account for update;   -- one write to a portfolio at a time
  if not found then raise exception 'No such paper portfolio.'; end if;
  if jsonb_typeof(p_fills) is distinct from 'array' then raise exception 'fills are booked as a list'; end if;
  -- each fill against its order, before anything is written
  select case when o.n is null then 'a fill names no order of this portfolio'
              when mod((x->>'qty')::numeric, o.lot) <> 0 then 'a fill is not whole lots of its order'
              when to_timestamp((x->>'t')::bigint) < date_trunc('minute', o.at) + interval '1 minute' then 'a fill''s bar does not start after its order''s acceptance minute'
              when exists (select 1 from pf_order_events e where e.portfolio_id = p_id and e.order_n = o.n and e.account = p_account and e.kind = 'cancelled' and e.at < to_timestamp((x->>'t')::bigint)) then 'a fill''s bar starts after its order''s cancel'
         end into v_bad
  from jsonb_array_elements(p_fills) x
  left join pf_order_log o on o.portfolio_id = p_id and o.account = p_account and o.n = (x->>'order')::int
  where o.n is null or mod((x->>'qty')::numeric, o.lot) <> 0 or to_timestamp((x->>'t')::bigint) < date_trunc('minute', o.at) + interval '1 minute'
     or exists (select 1 from pf_order_events e where e.portfolio_id = p_id and e.order_n = o.n and e.account = p_account and e.kind = 'cancelled' and e.at < to_timestamp((x->>'t')::bigint))
  limit 1;
  if v_bad is not null then raise exception '%', v_bad; end if;
  with ins as (
    insert into pf_fill_log (portfolio_id, order_n, t, seq, account, qty, bar_o, bar_h, bar_l, bar_c, bar_v, bar_read_at, bar_source, rate, rate_kept, k, k_days, counted, adtv, session,
      price, price_kind, price_source, half_spread, half_spread_basis, impact, impact_inputs, commission, fees, fx, settle_on, marks)
    select p_id, (x->>'order')::int, to_timestamp((x->>'t')::bigint), coalesce((x->>'seq')::int, 1), p_account, (x->>'qty')::numeric,
      (x#>>'{bar,o}')::numeric, (x#>>'{bar,h}')::numeric, (x#>>'{bar,l}')::numeric, (x#>>'{bar,c}')::numeric, (x#>>'{bar,v}')::numeric, (x#>>'{bar,at}')::timestamptz, x#>>'{bar,source}',
      (x->>'rate')::numeric, (x->>'kept')::boolean, (x->>'k')::numeric, array(select jsonb_array_elements_text(x->'days'))::date[], (x->>'counted')::numeric, (x->>'adtv')::numeric, (x->>'session')::date,
      (x#>>'{costs,price}')::numeric, x#>>'{costs,priceKind}', x#>>'{costs,priceSource}', (x#>>'{costs,halfSpread}')::numeric, x#>>'{costs,halfSpreadBasis}', (x#>>'{costs,impact}')::numeric,
      nullif(x#>'{costs,impactInputs}', 'null'::jsonb), (x#>>'{costs,commission}')::numeric, nullif(x#>'{costs,fees}', 'null'::jsonb), nullif(x#>'{costs,fx}', 'null'::jsonb), (x#>>'{costs,settleOn}')::date,
      case when jsonb_typeof(x#>'{costs,marks}') = 'array' then array(select jsonb_array_elements_text(x#>'{costs,marks}')) end
    from jsonb_array_elements(p_fills) x
    on conflict (portfolio_id, order_n, t, seq) do nothing
    returning order_n, t, seq)
  select coalesce(jsonb_agg(jsonb_build_object('order', i.order_n, 't', extract(epoch from i.t)::bigint, 'seq', i.seq) order by i.t, i.order_n, i.seq), '[]'::jsonb) into added from ins i;
  -- an order's fills never add up to more than its size
  if exists (select 1 from pf_order_log o where o.portfolio_id = p_id and o.account = p_account
             and o.qty < (select coalesce(sum(f.qty), 0) from pf_fill_log f where f.portfolio_id = p_id and f.account = p_account and f.order_n = o.n)) then
    raise exception 'an order''s fills may not add up to more than its size';
  end if;
  -- one event for each order this call added fills to
  for r in select (a->>'order')::int as n, count(*) as k from jsonb_array_elements(added) a group by 1 order by 1 loop
    select o.qty, (select sum(f.qty) from pf_fill_log f where f.portfolio_id = p_id and f.account = p_account and f.order_n = o.n) into v_qty, v_sum
      from pf_order_log o where o.portfolio_id = p_id and o.account = p_account and o.n = r.n;
    select coalesce(max(e.n), 0) + 1 into v_n from pf_order_events e where e.portfolio_id = p_id and e.order_n = r.n and e.account = p_account;
    insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, detail, at)
    values (p_id, r.n, v_n, p_account, case when v_sum >= v_qty then 'filled' else 'partly filled' end, 'engine', jsonb_build_object('filled', v_sum, 'qty', v_qty, 'fills', r.k), clock_timestamp());
  end loop;
  return added;
end $$;

-- One order's fills, oldest bar first, and its events with their detail; null when the portfolio has no order of that
-- number.
create or replace function pf_fill_list(p_account text, p_id uuid, p_n int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.account', p_account, true);
  if not exists (select 1 from pf_portfolios where id = p_id and account = p_account) then raise exception 'No such paper portfolio in your account.'; end if;
  if not exists (select 1 from pf_order_log where portfolio_id = p_id and n = p_n and account = p_account) then return null; end if;
  return jsonb_build_object(
    'fills', coalesce((select jsonb_agg(jsonb_build_object('t', extract(epoch from f.t)::bigint, 'seq', f.seq, 'qty', f.qty,
        'bar', jsonb_build_object('o', f.bar_o, 'h', f.bar_h, 'l', f.bar_l, 'c', f.bar_c, 'v', f.bar_v, 'at', f.bar_read_at, 'source', f.bar_source),
        'rate', f.rate, 'kept', f.rate_kept, 'k', f.k, 'days', to_jsonb(f.k_days), 'counted', f.counted, 'adtv', f.adtv, 'session', f.session, 'booked', f.booked_at,
        'costs', jsonb_build_object('price', f.price, 'priceKind', f.price_kind, 'priceSource', f.price_source, 'halfSpread', f.half_spread, 'halfSpreadBasis', f.half_spread_basis,
          'impact', f.impact, 'impactInputs', f.impact_inputs, 'commission', f.commission, 'fees', f.fees, 'fx', f.fx, 'settleOn', f.settle_on, 'marks', to_jsonb(f.marks))) order by f.t, f.seq)
      from pf_fill_log f where f.portfolio_id = p_id and f.order_n = p_n and f.account = p_account), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(jsonb_build_object('kind', e.kind, 'by', e.by_whom, 'at', e.at, 'detail', e.detail) order by e.n)
      from pf_order_events e where e.portfolio_id = p_id and e.order_n = p_n and e.account = p_account), '[]'::jsonb));
end $$;

-- A portfolio's orders, newest first, each with its shares filled and its first and last fill's bar (seconds since
-- 1970; none before a fill); and by name, the shares filled by side, their signed sum, and the unfilled shares of
-- its open orders by side: the working ones, and apart from them the held ones.
create or replace function pf_fill_sums(p_account text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.account', p_account, true);
  if not exists (select 1 from pf_portfolios where id = p_id and account = p_account) then raise exception 'No such paper portfolio in your account.'; end if;
  return (with o as (
      select o.n, o.symbol, o.side, o.qty,
        (select coalesce(sum(f.qty), 0) from pf_fill_log f where f.portfolio_id = p_id and f.account = p_account and f.order_n = o.n) as filled,
        (select min(f.t) from pf_fill_log f where f.portfolio_id = p_id and f.account = p_account and f.order_n = o.n) as first,
        (select max(f.t) from pf_fill_log f where f.portfolio_id = p_id and f.account = p_account and f.order_n = o.n) as last,
        exists (select 1 from pf_order_events e where e.portfolio_id = p_id and e.order_n = o.n and e.account = p_account and e.kind = 'cancelled') as cancelled,
        exists (select 1 from pf_order_events e where e.portfolio_id = p_id and e.order_n = o.n and e.account = p_account and e.kind = 'held') as held
      from pf_order_log o where o.portfolio_id = p_id and o.account = p_account),
    sides as (select unnest(array['buy','sell','short','cover']) as side)
    select jsonb_build_object(
      'orders', coalesce((select jsonb_agg(jsonb_build_object('id', o.n, 'filled', o.filled, 'first', extract(epoch from o.first)::bigint, 'last', extract(epoch from o.last)::bigint) order by o.n desc) from o), '[]'::jsonb),
      'names', coalesce((select jsonb_agg(jsonb_build_object('symbol', s.symbol,
          'filled', (select jsonb_object_agg(d.side, coalesce((select sum(o.filled) from o where o.symbol = s.symbol and o.side = d.side), 0)) from sides d),
          'net', (select coalesce(sum(case when o.side in ('buy','cover') then o.filled else -o.filled end), 0) from o where o.symbol = s.symbol),
          'working', (select jsonb_object_agg(d.side, coalesce((select sum(o.qty - o.filled) from o where o.symbol = s.symbol and o.side = d.side and not o.cancelled and not o.held and o.filled < o.qty), 0)) from sides d),
          'held', (select jsonb_object_agg(d.side, coalesce((select sum(o.qty - o.filled) from o where o.symbol = s.symbol and o.side = d.side and not o.cancelled and o.held and o.filled < o.qty), 0)) from sides d))
        order by s.symbol) from (select distinct o.symbol from o) s), '[]'::jsonb)));
end $$;

-- ---------- who may call them: the server, and nobody else ----------
for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_fill\_%' loop
  execute format('revoke all on function %s from public, anon, authenticated', f);
  execute format('grant execute on function %s to service_role', f);
end loop;

-- ---------- the second wall, as the store has it in this database ----------
if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'pf_get' and pg_get_userbyid(p.proowner) = 'monitor_account') then
  grant create on schema public to monitor_account;   -- held only while the functions are handed over (taken back below)
  grant select, insert on pf_fill_log to monitor_account;
  drop policy if exists pf_own on pf_fill_log;
  create policy pf_own on pf_fill_log for all to monitor_account using (account = current_setting('monitor.account', true)) with check (account = current_setting('monitor.account', true));
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_fill\_%' and p.prosecdef loop
    execute format('alter function %s owner to monitor_account', f);
  end loop;
  revoke create on schema public from monitor_account;
end if;

end $pf_fill_log$;
