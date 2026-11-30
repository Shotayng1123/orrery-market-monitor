-- The paper portfolio's orders (P-2.2, 24 Nov 2026): an order placed from the ticket, and what happened to it since.
-- Nothing fills yet: fills, positions, the ledger and the bars come with the steps that follow, each in a file of its
-- own. Until the paper book's switches are on, only the accounts of the server's preview list reach any of this
-- (supabase/functions/_shared/pf/switch.ts).
--
-- THE TABLES. pf_order_log holds one row per order accepted: what was asked (the name, the side, the size as entered),
-- what it came to (whole lots, always down), and the sizing price, the latest print the server read at the moment of
-- acceptance, with its time and its source. pf_order_events holds what happened to an order: "accepted" with it, then
-- "cancelled"; later steps add theirs. Both are append-only, by the store's own guard (pf_guard_append): a row is never
-- changed, and goes only with its portfolio. An order's state is read from its events. (The table of orders is not
-- named after the API's route that lists them: the logic checks hold that no function of the server, the routes' file
-- among them, names a private table, and that route is named by the page.)
--
-- WHO MAY SEE WHAT, by the store's rule (20261121000001_pf_store.sql, its head): row level security on both tables
-- and no privilege on them for any role of the API, the server's own included; the only door is the functions
-- pf_order_*(p_account, …) below, which the server's role may call and nobody else, and each of which names the account
-- in every statement; every row carries (portfolio_id, account) with a foreign key to pf_portfolios (id, account), so
-- no row can name another account's portfolio; an order is numbered inside its own portfolio and an event inside its
-- own order, from 1, so no number counts another account's rows and there is no sequence. The second wall follows the
-- store as it stands in the database this file is applied to: where the role the policies bind (monitor_account) owns
-- the store's functions, it is given these too and a policy on each new table, and a refusal of any part of that stops
-- this file whole (it is one statement), so the walls are never left half in force; where the store's functions stayed
-- with their maker (the fallback of the store's file), so do these, with no policy. pf_selftest() counts every table
-- named pf_… and every function, so it looks at these without a change, and deploy-server runs it after a deploy.
--
-- ONE REQUEST ID PER TICKET. pf_order_place writes an order once: a request id that has placed an order in the account
-- hands that order back and writes nothing, so a second press, or a retry whose first answer was lost, never places
-- two. One placing at a time per account, so two requests with one id cannot both find none.
--
-- WHAT IS NOT TOUCHED. No function and no table of an earlier file is replaced or altered. pf_delete (the store's)
-- removes a portfolio's row, and its orders and their events go with it by their foreign keys, inside its transaction.
--
-- HOW MUCH A PORTFOLIO HOLDS. Every order is kept, and pf_order_list returns a book's orders whole, so a portfolio
-- holds at most 500 orders until the log is read in pages; the next one is refused in words and nothing is dropped
-- (supabase/functions/_shared/pf/words.ts holds the number and the sentence; sim/sql/pf-orders.test.cjs compares).
do $pf_orders$
declare f regprocedure; t text;
begin

create table if not exists pf_order_log (
  portfolio_id   uuid not null,
  n              int  not null check (n >= 1),      -- the order's number in its own portfolio, from 1: the number the page is given
  account        text not null,
  request_id     text not null check (request_id ~ '^[A-Za-z0-9_-]{8,64}$'),   -- one per ticket: a second press places nothing twice
  symbol         text not null check (symbol ~ '^[A-Z0-9^][A-Z0-9.=^-]{0,19}$'),
  name           text check (name is null or char_length(name) between 1 and 200),   -- the instrument's name as its quote gave it at acceptance
  venue          text not null check (venue in ('TSE','NYSE')),
  ccy            text not null check (ccy in ('USD','JPY')),
  lot            int  not null check (lot >= 1),
  side           text not null check (side in ('buy','sell','short','cover')),
  size_by        text not null check (size_by in ('base','local','pct','bps','weight','active','shares','close','reduce')),   -- the size as entered: the way,
  size_value     numeric,                                                                                               -- and the figure (none for Close)
  qty            numeric not null check (qty > 0 and qty = trunc(qty) and mod(qty, lot) = 0),   -- as rounded: whole lots, always down
  p_size         numeric not null check (p_size > 0),      -- the sizing price: the latest print at acceptance, in the name's currency,
  p_size_at      timestamptz not null,                     -- the print's own time,
  p_size_source  text not null check (char_length(p_size_source) between 1 and 200),   -- its source,
  p_size_stale   boolean not null default false,           -- and whether it was too old to size an amount on (an order by shares)
  fx             jsonb,                                    -- USD/JPY where the size went through it: the rate, its time, its source
  sized          jsonb not null,                           -- the sizer's own figures at acceptance: asked, placed, not placed, the capital
  at             timestamptz not null default now(),       -- the acceptance stamp
  primary key (portfolio_id, n),
  unique (account, request_id),
  foreign key (portfolio_id, account) references pf_portfolios (id, account) on delete cascade
);
alter table pf_order_log enable row level security;

create table if not exists pf_order_events (
  portfolio_id  uuid not null,
  order_n       int  not null,
  n             int  not null check (n >= 1),       -- the event's number in its own order, from 1
  account       text not null,
  kind          text not null check (kind in ('accepted','refused','working','held','re-checked','amended','cancelled','expired','partly filled','filled')),
  by_whom       text not null check (char_length(by_whom) between 1 and 40),   -- 'account': the account itself; later steps add the engine's own
  detail        jsonb,
  at            timestamptz not null default now(),
  primary key (portfolio_id, order_n, n),
  foreign key (portfolio_id, order_n) references pf_order_log (portfolio_id, n) on delete cascade,
  foreign key (portfolio_id, account) references pf_portfolios (id, account) on delete cascade
);
alter table pf_order_events enable row level security;

-- ---------- nothing granted to the API's roles ----------
revoke all on pf_order_log, pf_order_events from public, anon, authenticated, service_role;

-- ---------- what is never changed: the store's own guard ----------
drop trigger if exists pf_order_log_guard on pf_order_log;
create trigger pf_order_log_guard before update or delete on pf_order_log for each row execute function pf_guard_append();
drop trigger if exists pf_order_events_guard on pf_order_events;
create trigger pf_order_events_guard before update or delete on pf_order_events for each row execute function pf_guard_append();

-- ---------- the only door: pf_order_*(p_account, …) ----------
-- An order as the page reads it (no account, no request id), its state read from its events.
create or replace function pf_order_json(o pf_order_log) returns jsonb language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object('id', o.n, 'at', o.at, 'symbol', o.symbol, 'name', o.name, 'venue', o.venue, 'ccy', o.ccy, 'lot', o.lot, 'side', o.side, 'by', o.size_by, 'value', o.size_value, 'qty', o.qty,
    'price', jsonb_build_object('price', o.p_size, 'at', o.p_size_at, 'source', o.p_size_source, 'tooOld', o.p_size_stale), 'fx', o.fx, 'sized', o.sized,
    'state', case when c.at is null then 'working' else 'cancelled' end, 'cancelledAt', c.at)
  from (select min(e.at) as at from pf_order_events e where e.portfolio_id = o.portfolio_id and e.order_n = o.n and e.account = o.account and e.kind = 'cancelled') c;
$$;

-- The order a ticket's request id has placed in this account, with its portfolio; null when none.
create or replace function pf_order_request(p_account text, p_request text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.account', p_account, true);
  return (select jsonb_build_object('bookId', o.portfolio_id, 'order', pf_order_json(o)) from pf_order_log o where o.account = p_account and o.request_id = p_request);
end $$;

create or replace function pf_order_place(p_account text, p_id uuid, p_order jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare o pf_order_log%rowtype; v_status text; v_n int; v_had int;
begin
  perform set_config('monitor.account', p_account, true);
  perform pg_advisory_xact_lock(7461003, hashtext(p_account));   -- one placing at a time per account: a request id is looked for and taken by one of them
  select status into v_status from pf_portfolios where id = p_id and account = p_account for update;   -- and one write to a portfolio at a time: its rows are numbered one after the other
  if not found then raise exception 'No such paper portfolio in your account.'; end if;
  select * into o from pf_order_log where account = p_account and request_id = p_order->>'requestId';
  if found then return pf_order_json(o); end if;   -- a second press, or a retry: the order it placed, never a second
  if v_status <> 'open' then raise exception 'this portfolio is not open: it takes no orders'; end if;
  select coalesce(max(n), 0) + 1, count(*) into v_n, v_had from pf_order_log where portfolio_id = p_id and account = p_account;
  if v_had >= 500 then raise exception 'this portfolio holds 500 orders, the most one may hold until its log is read in pages: every order is kept, so no further order can be placed'; end if;
  insert into pf_order_log (portfolio_id, n, account, request_id, symbol, name, venue, ccy, lot, side, size_by, size_value, qty, p_size, p_size_at, p_size_source, p_size_stale, fx, sized)
  values (p_id, v_n, p_account, p_order->>'requestId', p_order->>'symbol', p_order->>'name', p_order->>'venue', p_order->>'ccy', (p_order->>'lot')::int, p_order->>'side', p_order->>'by', (p_order->>'value')::numeric, (p_order->>'qty')::numeric,
    (p_order#>>'{price,price}')::numeric, (p_order#>>'{price,at}')::timestamptz, p_order#>>'{price,source}', coalesce((p_order#>>'{price,tooOld}')::boolean, false), nullif(p_order->'fx', 'null'::jsonb), coalesce(nullif(p_order->'sized', 'null'::jsonb), '{}'::jsonb))
  returning * into o;
  insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, at) values (p_id, v_n, 1, p_account, 'accepted', 'account', o.at);
  return pf_order_json(o);
end $$;

-- The portfolio's orders, newest first.
create or replace function pf_order_list(p_account text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.account', p_account, true);
  if not exists (select 1 from pf_portfolios where id = p_id and account = p_account) then raise exception 'No such paper portfolio in your account.'; end if;
  return coalesce((select jsonb_agg(pf_order_json(o) order by o.n desc) from pf_order_log o where o.portfolio_id = p_id and o.account = p_account), '[]'::jsonb);
end $$;

-- One order with what happened to it; null when the portfolio has no order of that number.
create or replace function pf_order_get(p_account text, p_id uuid, p_n int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform set_config('monitor.account', p_account, true);
  if not exists (select 1 from pf_portfolios where id = p_id and account = p_account) then raise exception 'No such paper portfolio in your account.'; end if;
  return (select jsonb_build_object('order', pf_order_json(o), 'events', coalesce((select jsonb_agg(jsonb_build_object('kind', e.kind, 'by', e.by_whom, 'at', e.at) order by e.n)
      from pf_order_events e where e.portfolio_id = p_id and e.order_n = p_n and e.account = p_account), '[]'::jsonb))
    from pf_order_log o where o.portfolio_id = p_id and o.n = p_n and o.account = p_account);
end $$;

-- Cancel: a new event, by the account. An order that is cancelled already is handed back as it is.
create or replace function pf_order_cancel(p_account text, p_id uuid, p_n int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare o pf_order_log%rowtype; v_n int;
begin
  perform set_config('monitor.account', p_account, true);
  perform 1 from pf_portfolios where id = p_id and account = p_account for update;   -- one write to a portfolio at a time
  if not found then raise exception 'No such paper portfolio in your account.'; end if;
  select * into o from pf_order_log where portfolio_id = p_id and n = p_n and account = p_account;
  if not found then raise exception 'No such order in this portfolio.'; end if;
  if not exists (select 1 from pf_order_events where portfolio_id = p_id and order_n = p_n and account = p_account and kind = 'cancelled') then
    select coalesce(max(n), 0) + 1 into v_n from pf_order_events where portfolio_id = p_id and order_n = p_n and account = p_account;
    insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, at) values (p_id, p_n, v_n, p_account, 'cancelled', 'account', clock_timestamp());
  end if;
  return pf_order_json(o);
end $$;

-- ---------- who may call them: the server, and nobody else ----------
for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_order\_%' loop
  execute format('revoke all on function %s from public, anon, authenticated', f);
  execute format('grant execute on function %s to service_role', f);
end loop;

-- ---------- the second wall, as the store has it in this database ----------
if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'pf_get' and pg_get_userbyid(p.proowner) = 'monitor_account') then
  grant create on schema public to monitor_account;   -- held only while the functions are handed over (taken back below)
  foreach t in array array['pf_order_log','pf_order_events'] loop
    execute format('grant select, insert on %I to monitor_account', t);
    execute format('drop policy if exists pf_own on %I', t);
    execute format('create policy pf_own on %I for all to monitor_account using (account = current_setting(''monitor.account'', true)) with check (account = current_setting(''monitor.account'', true))', t);
  end loop;
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_order\_%' and p.prosecdef loop
    execute format('alter function %s owner to monitor_account', f);
  end loop;
  -- the helper the functions above call (it runs as its caller, the role above)
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\_order\_%' and not p.prosecdef loop
    execute format('grant execute on function %s to monitor_account', f);
  end loop;
  revoke create on schema public from monitor_account;
end if;

end $pf_orders$;
