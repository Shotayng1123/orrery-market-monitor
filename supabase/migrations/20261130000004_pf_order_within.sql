-- The ceiling on an order's size, held at the moment an order is placed (P-2.5 F3, PM A's A5; 30 Nov 2026). Nothing
-- fills yet. Until the paper book's switches are on, only the accounts of the server's preview list reach any of the
-- paper book (supabase/functions/_shared/pf/switch.ts).
--
-- WHY. The server checks an order against the book's other working orders in the name (supabase/functions/_shared/
-- pf/checks.ts) and then places it. Two SENDs at the same moment (two tickets, two request ids) were each checked
-- before the other was placed, so both passed: two buys of 6% of capital each left 12% working against a limit of 10%
-- (check/P25gamma/verify-server.md, G3). pf_order_place_within places an order only while the book's working orders
-- in the name come to the figure the server checked it against: under the same two locks as pf_order_place (one
-- placing at a time per account, one write to a portfolio at a time) it sums them, signed (a buy or a cover adds
-- shares, a sale or a short takes them away; an order is working while pf_order_json says so), and where the sum is
-- not that figure it places nothing and hands back {"changed": true}; the server then reads the orders and checks the
-- order again. Where it is, or where the ticket's request id has placed an order already, it hands the call to
-- pf_order_place, unchanged, which writes the order once.
--
-- WHO MAY CALL IT: the server, and nobody else, as every pf_order_* function (20261124000002_pf_orders.sql): EXECUTE
-- for the server's role alone; it names the account in every statement. The second wall follows the store as it stands
-- in the database this file is applied to: where the role the policies bind (monitor_account) owns the store's
-- functions, it is given this one too (it reads the orders through their policies, monitor.account set); where they
-- stayed with their maker, so does this. A refusal of any part stops this file whole (it is one statement).
-- pf_selftest() counts every function that runs as its owner: after this file 26 functions (25 before), the tables and
-- the policies as they were.
--
-- No function, no column and no row of an earlier file is replaced, altered or removed, so the server of before this
-- file answers on this database as it did.
do $pf_order_within$
declare f regprocedure;
begin

create or replace function pf_order_place_within(p_account text, p_id uuid, p_order jsonb, p_working numeric) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_now numeric;
begin
  perform set_config('monitor.account', p_account, true);
  perform pg_advisory_xact_lock(7461003, hashtext(p_account));   -- the lock pf_order_place takes: one placing at a time per account
  perform 1 from pf_portfolios where id = p_id and account = p_account for update;   -- and one write to a portfolio at a time
  if not found then raise exception 'No such paper portfolio in your account.'; end if;
  if not exists (select 1 from pf_order_log where account = p_account and request_id = p_order->>'requestId') then
    select coalesce(sum(case when o.side in ('buy', 'cover') then o.qty else -o.qty end), 0) into v_now
      from pf_order_log o where o.portfolio_id = p_id and o.account = p_account and o.symbol = p_order->>'symbol' and pf_order_json(o)->>'state' = 'working';
    if p_working is null or v_now <> p_working then return jsonb_build_object('changed', true); end if;
  end if;
  return pf_order_place(p_account, p_id, p_order);
end $$;

-- ---------- who may call it: the server, and nobody else ----------
for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'pf_order_place_within' loop
  execute format('revoke all on function %s from public, anon, authenticated', f);
  execute format('grant execute on function %s to service_role', f);
end loop;

-- ---------- the second wall, as the store has it in this database ----------
if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'pf_get' and pg_get_userbyid(p.proowner) = 'monitor_account') then
  grant create on schema public to monitor_account;   -- held only while the function is handed over (taken back below)
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'pf_order_place_within' and p.prosecdef loop
    execute format('alter function %s owner to monitor_account', f);
  end loop;
  revoke create on schema public from monitor_account;
end if;

end $pf_order_within$;
