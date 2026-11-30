// The paper portfolio's orders (P-2.2, 24 Nov 2026; supabase/migrations/20261124000002_pf_orders.sql), on PGlite with
// the migration files themselves: the store's (20261121000001_pf_store.sql), then this one. An order and what happened
// to it are append-only; an order belongs to one account, and another account can neither read it, nor cancel it, nor
// see that it exists; a second request with a ticket's request id places nothing; the walls' own look (pf_selftest,
// which deploy-server runs after a deploy) counts the two new tables and the five new functions and says ok. One
// scenario is run through the API's own routes (supabase/functions/_shared/pf/route.ts) against the database and against
// the stand-in store the local copy uses (pf/memstore.ts), and the two sets of answers are compared. The file is also
// applied as a role that may make roles but is no superuser (the hosted database's kind), and as one that may not (the
// store's fallback). No row of any account is printed. From sim/sql:  npm test
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), MIG = path.join(ROOT, "supabase", "migrations"), SHARED = path.join(ROOT, "supabase", "functions", "_shared");
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail).slice(0, 1500) : "")); } };
const FILE = "20261124000002_pf_orders.sql";
const STORE = fs.readFileSync(path.join(MIG, "20261121000001_pf_store.sql"), "utf8"), SQL = fs.readFileSync(path.join(MIG, FILE), "utf8"), accounts = fs.readFileSync(path.join(MIG, "20261116000001_accounts.sql"), "utf8");
const NEW_TABLES = ["pf_order_log", "pf_order_events"], NEW_FNS = ["pf_order_request", "pf_order_place", "pf_order_list", "pf_order_get", "pf_order_cancel"];
const X = "x@example.com", Y = "y@example.com";
// Supabase's three API roles and its default grants on everything made in `public`, as the hosted database has them
const HOSTED = `create role anon; create role authenticated; create role service_role bypassrls;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`;
const two = `insert into accounts (email, pw_hash, pw_salt, pw_iter, status) values ('${X}','h','s',1,'active'), ('${Y}','h','s',1,'active')`;
const refused = async (db, q, v = []) => { try { await db.query(q, v); return null; } catch (e) { return e.message; } };
const as = async (db, role, f) => { await db.exec(`set role ${role}`); try { return await f(); } finally { await db.exec("reset role"); } };
/** The database's functions as the server calls them (supabase-js's rpc): named arguments, json where the function takes it. */
const JSONB = new Set(["p_book", "p_settings", "p_value", "p_order"]), CAST = { p_id: "uuid", p_today: "date", p_effective: "date", p_x: "numeric", p_vol: "numeric", p_version: "int", p_note: "int", p_n: "int" };
const rpcOf = (db) => async (fn, args) => {
  const keys = Object.keys(args), vals = keys.map((k) => (JSONB.has(k) ? JSON.stringify(args[k]) : args[k]));
  try { const r = await db.query(`select ${fn}(${keys.map((k, i) => `${k} => $${i + 1}::${JSONB.has(k) ? "jsonb" : CAST[k] ?? "text"}`).join(", ")}) as r`, vals); return { data: r.rows[0].r, error: null }; }
  catch (e) { return { data: null, error: { message: e.message, code: e.code } }; }
};
/** What the API's roles hold on the store at this moment (a list of "role privilege object"; empty when nothing). */
const held = async (d) => {
  const q = async (sql) => (await d.query(sql)).rows.map((r) => r.x);
  return [
    ...(await q(`select r || ' execute ' || p.oid::regprocedure::text as x from pg_proc p join pg_namespace n on n.oid = p.pronamespace, unnest(array['public','anon','authenticated']) r
      where n.nspname = 'public' and p.proname like 'pf\\_%' and has_function_privilege(r, p.oid, 'execute')`)),
    ...(await q(`select r || ' ' || pv || ' ' || c.relname as x from pg_class c join pg_namespace n on n.oid = c.relnamespace, unnest(array['public','anon','authenticated','service_role']) r, unnest(array['select','insert','update','delete','truncate','references','trigger']) pv
      where n.nspname = 'public' and c.relkind in ('r','p') and (c.relname like 'pf\\_%' or c.relname in ('consent_statements','account_consents')) and has_table_privilege(r, c.oid, pv)`)),
  ]; };
/** An order as the API hands it to the store (the route builds it at acceptance; here by hand, for the functions' own rules). */
const order = (requestId, more = {}) => ({ requestId, symbol: "7203.T", name: "Toyota Motor", venue: "TSE", ccy: "JPY", lot: 100, side: "buy", by: "shares", value: 1050, qty: 1000,
  price: { price: 2987, at: "2026-11-24T01:09:00.000Z", source: "Yahoo Finance, unofficial", tooOld: false }, fx: null, sized: { askedBase: null, askedLocal: null, placedLocal: 2987000, leftLocal: null, leftShares: 50, capital: 100000000 }, ...more });
const BOOK = (requestId, name) => ({ requestId, name, kind: "AR", start: "ar-ls-jp", base: "USD", startingNav: 10000000000, fx: null, targetX: 5, targetVol: 5, reference: "MSCI Japan, hedged", blend: null, ladderBase: "guarded", ladder: { cut1: 4, cap1: 50, cut2: 2, cap2: 30, out: 2, cooling: 20, deadline: 1 }, houseMultiple: 1, valuation: "17:00 New York", startedOn: "2026-11-21" });

(async () => {
  const route = await import(path.join(SHARED, "pf", "route.ts")), mem = await import(path.join(SHARED, "pf", "memstore.ts")), { sqlStore } = await import(path.join(SHARED, "pfstore.ts"));
  const form = await import(path.join(SHARED, "pf", "form.ts")), words = await import(path.join(SHARED, "pf", "words.ts"));
  const db = new PGlite();
  await db.exec(HOSTED); await db.exec(accounts); await db.exec(STORE);
  const before = (await db.query("select pf_selftest() as r")).rows[0].r;
  let twice = true; try { await db.exec(SQL); await db.exec(SQL); } catch (e) { twice = e.message; }
  ck("the change applies after the store's, and applies again without an error", twice === true, twice);
  const one = async (q, v = []) => (await db.query(q, v)).rows[0];
  const all = async (q, v = []) => (await db.query(q, v)).rows;
  const count = async (t, where = "true", v = []) => Number((await one(`select count(*) as n from ${t} where ${where}`, v)).n);

  console.log("\n[one statement, nothing granted, and the walls' look that deploy-server runs]");
  { const bare = SQL.replace(/^\s*--[^\n]*\n/gm, "").trim();
    ck("the migration is one statement, a single DO block (applied whole or not at all), and after it no API role holds anything on a table of the store, nor anon or authenticated EXECUTE on a pf_ function", /^do \$pf_orders\$\s/.test(bare) && /\bend \$pf_orders\$;$/.test(bare) && bare.split("$pf_orders$").length === 3 && (await held(db)).length === 0, { held: (await held(db)).slice(0, 4), head: bare.slice(0, 40), tail: bare.slice(-30) });
    const t = (await one("select pf_selftest() as r")).r;
    ck(`pf_selftest ok after it: ${t.rls} of ${t.tables} tables with row level security (${before.tables} before), ${t.policies} policies for the account role, ${t.definerOwner} of ${t.functions} functions owned by the role the policies bind (${before.functions} before), ${t.openGrants} privileges held by anon or authenticated, ${t.serviceRoleGrants} by the server's own role, ${t.sequenceGrants} on a sequence, ${t.rowsSeen} rows seen as a made-up account`,
      before.ok === true && before.tables === 6 && before.functions === 13 && t.ok === true && t.tables === 8 && t.rls === 8 && t.policies === 8 && t.functions === 18 && t.definerOwner === 18 && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.sequenceGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && t.rowsThroughPolicies === 0, { before, t });
    const made = (await all("select c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'pf\\_order%' order by 1")).map((r) => r.t);
    const fns = (await all("select p.proname as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\\_order%' and p.prosecdef order by 1")).map((r) => r.f);
    ck(`its tables are ${made.join(" and ")}, its functions ${fns.join(", ")}; none of the store's own 13 functions is replaced (their source is as the store's file left it)`, JSON.stringify(made) === JSON.stringify([...NEW_TABLES].sort()) && JSON.stringify(fns) === JSON.stringify([...NEW_FNS].sort())
      && !new RegExp(`create\\s+(or\\s+replace\\s+)?function\\s+(${[...STORE.matchAll(/create\s+or\s+replace\s+function\s+(pf_[a-z0-9_]+)\s*\(/g)].map((m) => m[1]).join("|")})\\s*\\(`, "i").test(SQL), { made, fns });
    const denied = {};
    for (const role of ["anon", "authenticated", "service_role"]) { denied[role] = 0; for (const tb of NEW_TABLES) { if (/permission denied/.test((await as(db, role, () => refused(db, `select count(*) from ${tb}`))) ?? "")) denied[role]++; if (/permission denied/.test((await as(db, role, () => refused(db, `delete from ${tb}`))) ?? "")) denied[role]++; } }
    ck("anon, authenticated and the server's own role are each refused a read and a write of both tables", denied.anon === 4 && denied.authenticated === 4 && denied.service_role === 4, denied);
    const called = []; for (const role of ["anon", "authenticated"]) called.push(await as(db, role, () => refused(db, `select pf_order_list('${X}', gen_random_uuid())`)), await as(db, role, () => refused(db, `select pf_order_request('${X}', 'ticket-0001')`)));
    ck("anon and authenticated may call none of its functions; the server's role may (an order nobody placed is not found)", called.every((m) => /permission denied/.test(m ?? "")) && (await as(db, "service_role", () => one(`select pf_order_request('${X}', 'ticket-0001') as r`))).r === null, called); }

  // ---- one scenario through the API's routes, against the database and against the stand-in store ----
  await db.exec(two);
  const Q = (symbol, name, price, at, currency, quoteType) => ({ symbol, name, price, at, currency, exchange: null, quoteType, source: "Yahoo Finance, unofficial" });
  const QUOTES = { "7203.T": Q("7203.T", "Toyota Motor", 2987, "2026-11-24T01:09:00.000Z", "JPY", "EQUITY"), NVDA: Q("NVDA", "NVIDIA", 187.3, "2026-11-23T21:00:00.000Z", "USD", "EQUITY"), "USDJPY=X": Q("USDJPY=X", "USD/JPY", 158.4, "2026-11-24T01:29:00.000Z", "JPY", "CURRENCY"),
    "9984.T": Q("9984.T", "SoftBank Group", 18000, "2026-11-17T01:12:00.000Z", "JPY", "EQUITY"), "ESZ26.CME": Q("ESZ26.CME", "E-Mini S&P 500 Dec 26", 6712.25, "2026-11-24T01:20:00.000Z", "USD", "FUTURE") };
  const FACTS = { rates: { USD: null, JPY: null }, usdjpy: { rate: 158.4, d: "2026-11-20", source: "Yahoo Finance, unofficial" }, holidays: { TSE: ["2026-11-23"], NYSE: ["2026-11-26", "2026-12-25"], through: "2027-12-31", early: { NYSE: { "2026-11-27": 780 } } } };
  async function scenario(store) {
    // Tue 24 Nov 2026, 10:30 JST: Tokyo is open (its feed 20 minutes late), New York shut since Monday's close
    const deps = { on: true, store, now: () => new Date("2026-11-24T01:30:00Z"), facts: async () => FACTS, quotes: async (syms) => Object.fromEntries(syms.map((s) => [s, QUOTES[s] ?? null])) }, out = [];
    const call = async (who, action, body, query = {}) => { const r = await route.pfRoute(deps, action, who, body ? "POST" : "GET", (k) => query[k] ?? null, body ?? {}); out.push({ action, who, method: body ? "POST" : "GET", status: r.status, body: r.body }); return r; };
    for (const a of [X, Y]) await call(a, "consent_agree", { version: 1 });
    const id = (await call(X, "pf_create", { requestId: "request-0001", start: "ar-ls-jp", name: "Tokyo L/S", values: form.defaultRaw("ar-ls-jp", "USD") })).body.id;
    const yid = (await call(Y, "pf_create", { requestId: "request-0001", start: "ar-ls-jp", name: "Y's book", values: form.defaultRaw("ar-ls-jp", "USD") })).body.id;
    await call(X, "pf_orders", null, { id });                                                                                        // no order yet
    const t1 = { id, requestId: "ticket-0001", symbol: "7203.T", side: "buy", by: "shares", value: 1050 };
    await call(X, "pf_order", t1); await call(X, "pf_order", t1);                                                                    // placed; the same ticket pressed again
    await call(X, "pf_order", { ...t1, value: 2000 });                                                                               // the ticket changed, its request id kept
    await call(X, "pf_order", { id, requestId: "ticket-0002", symbol: "nvda", side: "short", by: "base", value: 1000000 });         // a short, by an amount, no rate needed
    await call(X, "pf_order", { id, requestId: "ticket-0003", symbol: "7203.T", side: "buy", by: "pct", value: 2 });                // % of capital, through USD/JPY
    await call(X, "pf_order", { id, requestId: "ticket-0004", symbol: "9984.T", side: "buy", by: "shares", value: 100 });           // a print too old to size an amount on: shares still
    // what is refused, in words, with nothing placed
    for (const [k, t] of [{ symbol: "ESZ26.CME" }, { symbol: "NOPE" }, { value: 10.5 }, { by: "base", value: 100 }, { side: "sell" }, { symbol: "9984.T", by: "pct", value: 1 }, { by: "everything" }, { side: "hold" }, { requestId: "x" }, { id: "not-an-id" }, { value: 0 }].entries())
      await call(X, "pf_order", { id, requestId: `ticket-01${String(k).padStart(2, "0")}`, symbol: "7203.T", side: "buy", by: "shares", value: 100, ...t });
    await call(X, "pf_orders", null, { id });
    // the other account: it cannot place into this book, read its orders or one of them, or cancel one
    await call(Y, "pf_order", { id, requestId: "ticket-0900", symbol: "7203.T", side: "buy", by: "shares", value: 100 });
    await call(Y, "pf_orders", null, { id }); await call(Y, "pf_order", null, { id, order: "1" }); await call(Y, "pf_order_cancel", { id, order: 1 });
    await call(Y, "pf_orders", null, { id: yid });
    await call(Y, "pf_order", { id: yid, requestId: "ticket-0001", symbol: "7203.T", side: "buy", by: "shares", value: 300 });      // its own ticket, with the request id the first account used
    await call(X, "pf_order", null, { id, order: "1" });
    await call(X, "pf_order_cancel", { id, order: 1 }); await call(X, "pf_order_cancel", { id, order: 1 });                          // cancelled; a second press changes nothing
    await call(X, "pf_order_cancel", { id, order: 99 }); await call(X, "pf_order_cancel", { id, order: "x" }); await call(X, "pf_order", null, { id, order: "99" });
    await call(X, "pf_order", null, { id, order: "1" }); await call(X, "pf_orders", null, { id }); await call(Y, "pf_orders", null, { id: yid });
    await call(X, "pf_order_cancel", null, { id, order: "2" });                                                                      // a cancel is a POST
    return { out, id, yid };
  }
  // ids and moments differ between the two stores; everything else must not
  const norm = (out) => { const ids = new Map(); const walk = (v, k) => (typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-/.test(v) ? (ids.has(v) ? ids.get(v) : (ids.set(v, `book${ids.size + 1}`), ids.get(v))) : typeof v === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v) ? (k === "at" || k === "cancelledAt" || k === "createdAt" || k === "agreedAt" || k === "asked" ? "(a moment)" : new Date(v).toISOString()) : Array.isArray(v) ? v.map((x, i) => (k === "settings" || k === "notes" ? { ...walk(x), id: i } : walk(x))) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((kk) => [kk, walk(v[kk], kk)])) : v); return out.map((o) => walk(o)); };
  console.log("\n[one scenario through the API's routes: the database and the stand-in store answer alike]");
  const sqlRun = await scenario(sqlStore(rpcOf(db)));
  let state = mem.emptyState(), n = 0;
  const memRun = await scenario(mem.memStore({ load: () => state, save: (s) => { state = s; }, now: () => new Date(Date.UTC(2026, 10, 24, 1, 30, n++)), newId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}` }));
  { const a = norm(sqlRun.out), b = norm(memRun.out), diff = a.map((x, i) => (JSON.stringify(x) === JSON.stringify(b[i]) ? null : { step: i, action: x.action, sql: JSON.stringify(x).slice(0, 500), mem: JSON.stringify(b[i]).slice(0, 500) })).filter(Boolean);
    ck(`${a.length} calls, each answered alike by the database and by the stand-in store (status and body, ids and the stores' own moments apart)`, a.length === b.length && a.length > 30 && diff.length === 0, diff.slice(0, 3));
    const by = (action, who, k = 0, method) => sqlRun.out.filter((o) => o.action === action && o.who === who && (!method || o.method === method))[k];
    const s = (o) => `${o.status} ${JSON.stringify(o.body).slice(0, 200)}`, P = (k) => by("pf_order", X, k, "POST");
    const o1 = P(0).body.order;
    ck(`a book with no order lists none; SEND places one: 1,050 shares of 7203.T is order ${o1?.id}, ${o1?.qty} shares (the 100-share lot, 50 not placed), ${o1?.state}, sized by the server on the print it read at acceptance (${o1?.price?.price} at ${o1?.price?.at}, ${o1?.price?.source}) and kept with its time and source`,
      by("pf_orders", X, 0).status === 200 && by("pf_orders", X, 0).body.orders.length === 0 && P(0).status === 200 && o1.id === 1 && o1.qty === 1000 && o1.sized.leftShares === 50 && o1.state === "working" && o1.cancelledAt === null && o1.side === "buy" && o1.by === "shares" && o1.value === 1050 && o1.symbol === "7203.T" && o1.name === "Toyota Motor" && o1.venue === "TSE" && o1.ccy === "JPY" && o1.lot === 100
      && o1.price.price === 2987 && new Date(o1.price.at).getTime() === Date.parse("2026-11-24T01:09:00Z") && o1.price.source === "Yahoo Finance, unofficial" && o1.price.tooOld === false && o1.fx === null && !("requestId" in o1) && !("account" in o1), s(P(0)));
    ck(`the same ticket pressed again (its request id) is the first order's answer, never a second order; the ticket changed with its request id kept places nothing and says what that id placed: "${P(2).body.error}"`, P(1).status === 200 && P(1).body.order.id === 1 && JSON.stringify(P(1).body.order) === JSON.stringify(o1) && P(2).status === 400 && P(2).body.error === words.placedBefore("Buy 1,000 7203.T") && P(2).body.placed?.order?.id === 1 && P(2).body.placed?.id === sqlRun.id, [s(P(1)), s(P(2))]);
    const o2 = P(3).body.order, o3 = P(4).body.order, o4 = P(5).body.order;
    ck(`a short by an amount (USD 1,000,000 of NVDA at 187.30: ${o2?.qty} shares, USD ${o2?.sized?.leftLocal} not placed, no rate); 2% of capital in 7203.T through USD/JPY ${o3?.fx?.rate} of ${o3?.fx?.at} (${o3?.qty} shares, JPY ${o3?.sized?.leftLocal} not placed); a print too old to size an amount on still takes an order by shares, kept with its time and marked (${o4?.price?.at}, too old: ${o4?.price?.tooOld})`,
      o2.id === 2 && o2.side === "short" && o2.symbol === "NVDA" && o2.qty === 5339 && o2.sized.leftLocal === 5.3 && o2.fx === null && o2.venue === "NYSE" && o2.lot === 1
      && o3.id === 3 && o3.qty === 106000 && o3.sized.leftLocal === 178000 && o3.sized.askedBase === 2000000 && o3.fx.rate === 158.4 && o3.fx.source === "Yahoo Finance, unofficial" && o3.by === "pct" && o3.value === 2
      && o4.id === 4 && o4.qty === 100 && o4.price.tooOld === true && o4.price.price === 18000, [s(P(3)), s(P(4)), s(P(5))]);
    const no = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((k) => P(k));
    ck(`refused in words, with nothing placed: a future ("${no[0].body.error?.slice(0, 40)}…"), a symbol with no quote, 10.5 shares ("${no[2].body.error}"), less than one lot ("${no[3].body.error}"), a sale of nothing held ("${no[4].body.error}"), an amount on a print too old ("${no[5].body.error}"), a way to size or a side the engine does not know, no request id ("${no[8].body.error}"), a book's id that is not one (${no[9].status}), a size of zero`,
      no.every((o) => o.status === 400 || o.status === 404) && /is a future/.test(no[0].body.error) && /no quote for NOPE/.test(no[1].body.error) && no[2].body.error === "Shares are whole numbers: 10.5 is not one." && no[3].body.error === words.LESS_THAN_A_LOT && /^No position to sell/.test(no[4].body.error) && /^No price to size an amount on/.test(no[5].body.error)
      && no[8].body.error === words.NO_REQUEST && no[9].status === 404 && no[9].body.error === words.NO_SUCH && no[10].body.error === "Enter a figure above zero." && by("pf_orders", X, 1).body.orders.length === 4, no.map(s));
    ck(`the list is the book's orders, newest first (${by("pf_orders", X, 1).body.orders.map((o) => o.id).join(", ")}), with the most a book may hold (${by("pf_orders", X, 1).body.max})`, by("pf_orders", X, 1).body.orders.map((o) => o.id).join() === "4,3,2,1" && by("pf_orders", X, 1).body.max === words.ORDERS_MAX && words.ORDERS_MAX === 500);
    const yNo = [by("pf_order", Y, 0, "POST"), by("pf_orders", Y, 0), by("pf_order", Y, 0, "GET"), by("pf_order_cancel", Y, 0)];
    ck(`the other account can neither place into this book, nor read its orders, nor read one, nor cancel one: each is "${yNo[0].body.error}" (${yNo.map((o) => o.status).join(", ")}), and its own book lists none`, yNo.every((o) => o.status === 404 && o.body.error === words.NO_SUCH) && by("pf_orders", Y, 1).body.orders.length === 0, yNo.map(s));
    const yo = by("pf_order", Y, 1, "POST");
    ck("a request id is one account's: the other account's own ticket with the same id is its own first order, not the first account's", yo.status === 200 && yo.body.order.id === 1 && yo.body.order.qty === 300 && by("pf_orders", Y, 2).body.orders.length === 1, s(yo));
    const g1 = by("pf_order", X, 0, "GET"), c1 = by("pf_order_cancel", X, 0), c2 = by("pf_order_cancel", X, 1), g2 = by("pf_order", X, 2, "GET");
    ck(`one order with what happened to it: accepted, by its account (${g1.body.events?.map((e) => `${e.kind} by ${e.by}`).join("; ")}); Cancel makes it ${c1.body.order?.state}, a second press changes nothing, and its events are then ${g2.body.events?.map((e) => e.kind).join(", ")}`,
      g1.status === 200 && g1.body.order.id === 1 && g1.body.events.length === 1 && g1.body.events[0].kind === "accepted" && g1.body.events[0].by === "account" && c1.status === 200 && c1.body.order.state === "cancelled" && c1.body.order.cancelledAt != null && c2.status === 200 && JSON.stringify(c2.body.order) === JSON.stringify(c1.body.order)
      && g2.body.events.map((e) => e.kind).join() === "accepted,cancelled" && g2.body.order.state === "cancelled", [s(g1), s(c1), s(g2)]);
    ck(`an order that is not this book's is "${by("pf_order_cancel", X, 2).body.error}" (${by("pf_order_cancel", X, 2).status}), by its number or by none, to cancel and to read; a cancel is a POST (${by("pf_order_cancel", X, 4).status}); the log keeps the cancelled order (${by("pf_orders", X, 2).body.orders.map((o) => `${o.id} ${o.state}`).join(", ")}), and the other account's order is untouched`,
      [by("pf_order_cancel", X, 2), by("pf_order_cancel", X, 3), by("pf_order", X, 1, "GET")].every((o) => o.status === 404 && o.body.error === words.NO_ORDER) && by("pf_order_cancel", X, 4).status === 405
      && by("pf_orders", X, 2).body.orders.map((o) => `${o.id} ${o.state}`).join() === "4 working,3 working,2 working,1 cancelled" && by("pf_orders", Y, 2).body.orders[0].state === "working"); }

  console.log("\n[in the database after that scenario]");
  const xid = sqlRun.id, yid = sqlRun.yid;
  ck("four orders and five events in the first account's book, one and one in the other's: a refused order and a second press left no row", (await count("pf_order_log", "portfolio_id = $1", [xid])) === 4 && (await count("pf_order_events", "portfolio_id = $1", [xid])) === 5 && (await count("pf_order_log", "portfolio_id = $1", [yid])) === 1 && (await count("pf_order_events", "portfolio_id = $1", [yid])) === 1
    && (await count("pf_order_log o", "not exists (select 1 from pf_portfolios b where b.id = o.portfolio_id and b.account = o.account)")) === 0 && (await count("pf_order_events e", "not exists (select 1 from pf_order_log o where o.portfolio_id = e.portfolio_id and o.n = e.order_n and o.account = e.account)")) === 0);
  { const m = [await refused(db, "update pf_order_log set qty = 5000 where portfolio_id = $1", [xid]), await refused(db, "delete from pf_order_log where portfolio_id = $1", [xid]), await refused(db, "update pf_order_events set kind = 'accepted' where portfolio_id = $1", [xid]), await refused(db, "delete from pf_order_events where portfolio_id = $1 and kind = 'cancelled'", [xid])];
    ck(`an order and what happened to it are append-only, for whoever asks (the tables' own owner here): "${m[0]}"; "${m[1]}"; the event that cancelled an order can be neither changed nor taken away`, /never changed/.test(m[0] ?? "") && /goes only with its portfolio/.test(m[1] ?? "") && /never changed/.test(m[2] ?? "") && /goes only with its portfolio/.test(m[3] ?? "") && (await count("pf_order_events", "portfolio_id = $1", [xid])) === 5, m);
    const seqs = Number((await one("select count(*) as n from pg_class c join pg_namespace n on n.oid = c.relnamespace left join pg_depend dp on dp.objid = c.oid and dp.deptype in ('a','i') left join pg_class o on o.oid = dp.refobjid where n.nspname = 'public' and c.relkind = 'S' and (c.relname like 'pf\\_%' or o.relname like 'pf\\_%')")).n);
    ck(`no counter: an order is numbered inside its own portfolio, an event inside its own order (${seqs} sequences)`, seqs === 0 && (await all("select n from pf_order_log where portfolio_id = $1 order by n", [yid])).map((r) => r.n).join() === "1" && (await all("select n from pf_order_events where portfolio_id = $1 and order_n = 1 order by n", [xid])).map((r) => r.n).join() === "1,2"); }

  console.log("\n[per account, by the functions themselves: whatever the API sends]");
  { const f = async (q, v) => refused(db, q, v);
    const yTry = [await f("select pf_order_list($1, $2)", [Y, xid]), await f("select pf_order_get($1, $2, 1)", [Y, xid]), await f("select pf_order_cancel($1, $2, 2)", [Y, xid]), await f("select pf_order_place($1, $2, $3::jsonb)", [Y, xid, JSON.stringify(order("ticket-0950"))])];
    ck(`the other account, calling each function with this book's id: "${yTry[0]}", four times; nothing was cancelled or placed`, yTry.every((m) => m === words.NO_SUCH) && (await count("pf_order_log", "portfolio_id = $1", [xid])) === 4 && (await count("pf_order_events", "portfolio_id = $1 and kind = 'cancelled'", [xid])) === 1, yTry);
    ck("and a ticket's request id is looked up in its own account only: the other account finds nothing under the first account's id but its own order", (await one("select pf_order_request($1, 'ticket-0002') as r", [Y])).r === null && (await one("select pf_order_request($1, 'ticket-0001') as r", [Y])).r.bookId === yid && (await one("select pf_order_request($1, 'ticket-0001') as r", [X])).r.bookId === xid);
    // a second request id places nothing: through the function itself, in the same book and in another book of the account
    const again = (await one("select pf_order_place($1, $2, $3::jsonb) as r", [X, xid, JSON.stringify(order("ticket-0003", { qty: 700, value: 700 }))])).r;
    const other = (await one("select pf_create($1, $2::jsonb, '[]'::jsonb) as r", [X, JSON.stringify(BOOK("request-0002", "Second"))])).r.id;
    const elsewhere = (await one("select pf_order_place($1, $2, $3::jsonb) as r", [X, other, JSON.stringify(order("ticket-0003"))])).r;
    ck(`a second request with a request id places nothing: asked of the function itself it hands back the order that id placed (order ${again.id}, ${again.qty} shares), in the same book and in another book of the account, and no row is added`, again.id === 3 && again.qty === 106000 && elsewhere.id === 3 && elsewhere.qty === 106000 && (await count("pf_order_log", "account = $1", [X])) === 4 && (await count("pf_order_log", "portfolio_id = $1", [other])) === 0, { again, elsewhere });
    const bad = [await f("select pf_order_place($1, $2, $3::jsonb)", [X, xid, JSON.stringify(order("ticket-0960", { qty: 0 }))]), await f("select pf_order_place($1, $2, $3::jsonb)", [X, xid, JSON.stringify(order("ticket-0961", { qty: 150 }))]), await f("select pf_order_place($1, $2, $3::jsonb)", [X, xid, JSON.stringify(order("ticket-0962", { side: "hold" }))]),
      await f("select pf_order_place($1, $2, $3::jsonb)", [X, xid, JSON.stringify(order("ticket-0963", { price: { price: 0, at: "2026-11-24T01:09:00Z", source: "x", tooOld: false } }))]), await f("select pf_order_place($1, $2, $3::jsonb)", [X, xid, JSON.stringify(order("x"))]), await f("select pf_order_place($1, $2, $3::jsonb)", [X, xid, JSON.stringify(order("ticket-0964", { price: { price: 2987, at: null, source: null, tooOld: false } }))])];
    ck("the table keeps its own bounds whatever the API sends: no shares, a count that is not whole lots, a side that is none, a price of zero, no request id, a price with no time or source are each refused, and no row is written", bad.every((m) => m !== null) && (await count("pf_order_log", "account = $1", [X])) === 4, bad.map((m) => (m ?? "accepted").slice(0, 60)));
    await db.query("update pf_portfolios set status = 'stopped' where id = $1", [other]);
    const shut = await f("select pf_order_place($1, $2, $3::jsonb)", [X, other, JSON.stringify(order("ticket-0970"))]);
    ck(`a portfolio that is not open takes no order: "${shut}"`, shut === words.BOOK_NOT_OPEN && (await count("pf_order_log", "portfolio_id = $1", [other])) === 0, shut); }

  console.log("\n[the second wall: the policies alone]");
  { const seen = await as(db, "monitor_account", async () => {
      const none = (await count("pf_order_log")) + (await count("pf_order_events"));
      await db.query("select set_config('monitor.account', $1, false)", [X]); const x = (await all("select distinct account from pf_order_log union select distinct account from pf_order_events")).map((r) => r.account);
      const into = await refused(db, `insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom) values ($1, 1, 9, $2, 'cancelled', 'account')`, [yid, Y]);
      const forged = await refused(db, `insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom) values ($1, 1, 9, $2, 'cancelled', 'account')`, [yid, X]);
      await db.query("select set_config('monitor.account', $1, false)", [Y]); const y = (await all("select distinct account from pf_order_log")).map((r) => r.account);
      await db.query("select set_config('monitor.account', '', false)");
      return { none, x, into, forged, y };
    });
    ck("as the role the functions run as: with no account set, no order and no event; set to one account, that account's rows and no other's", seen.none === 0 && seen.x.join() === X && seen.y.join() === Y, seen);
    ck(`and an event cannot be written onto the other account's order, under either name: "${seen.into}"; "${seen.forged}"`, /row-level security/.test(seen.into ?? "") && /foreign key|row-level security/.test(seen.forged ?? ""), seen); }

  console.log("\n[what a book may hold, and what goes with it]");
  { const cap = (await one("select pf_create($1, $2::jsonb, '[]'::jsonb) as r", [Y, JSON.stringify(BOOK("request-0003", "Full"))])).r.id;
    await db.exec("begin");
    for (let k = 0; k < 500; k++) await db.query("select pf_order_place($1, $2, $3::jsonb)", [Y, cap, JSON.stringify(order(`ticket-full-${k}`))]);
    await db.exec("commit");
    const full = await refused(db, "select pf_order_place($1, $2, $3::jsonb)", [Y, cap, JSON.stringify(order("ticket-full-500"))]);
    ck(`500 orders, then: "${full}"; all 500 kept, and the account's other book still takes one`, full === words.ORDERS_FULL && (await count("pf_order_log", "portfolio_id = $1", [cap])) === 500 && (await refused(db, "select pf_order_place($1, $2, $3::jsonb)", [Y, yid, JSON.stringify(order("ticket-0980"))])) === null, full);
    const size = JSON.stringify((await one("select pf_order_list($1, $2) as r", [Y, cap])).r).length;
    ck(`the list of a book at its most orders is ${(size / 1e3).toFixed(0)} thousand characters`, size > 0 && size < 400e3, size);
    const before = { log: await count("pf_order_log", "account = $1", [X]), ev: await count("pf_order_events", "account = $1", [X]) };
    await db.query("select pf_delete($1, $2, 'Full')", [Y, cap]); await db.query("select pf_delete($1, $2, 'Y''s book')", [Y, yid]);
    ck("pf_delete (the store's own, not replaced) takes a portfolio's orders and their events with it, and no other portfolio's", (await count("pf_order_log", "account = $1", [Y])) === 0 && (await count("pf_order_events", "account = $1", [Y])) === 0 && (await count("pf_order_log", "account = $1", [X])) === before.log && (await count("pf_order_events", "account = $1", [X])) === before.ev && before.log === 4);
    await db.query("delete from accounts where email = $1", [X]);
    const t2 = (await one("select pf_selftest() as r")).r;
    ck("an account that is deleted takes its orders and their events with it; pf_selftest is still ok", (await count("pf_order_log")) === 0 && (await count("pf_order_events")) === 0 && t2.ok === true && t2.tables === 8 && t2.rowsSeen === 0, t2);
    // the second wall half in force is not ok: one of the new functions handed back to its maker, or a policy dropped
    const me = (await one("select current_user as u")).u;
    await db.exec(`alter function pf_order_cancel(text, uuid, int) owner to ${me}`); const half = (await one("select pf_selftest() as r")).r; await db.exec("alter function pf_order_cancel(text, uuid, int) owner to monitor_account");
    await db.exec("drop policy pf_own on pf_order_events"); const noPol = (await one("select pf_selftest() as r")).r; await db.exec(SQL); const back = (await one("select pf_selftest() as r")).r;
    await db.exec("grant select on pf_order_log to service_role"); const granted = (await one("select pf_selftest() as r")).r; await db.exec("revoke select on pf_order_log from service_role");
    ck(`the walls' look covers the new tables and functions: one of them handed back to its maker (${half.definerOwner} of ${half.functions}: ok ${half.ok}), a policy dropped (${noPol.policies} of ${noPol.tables}: ok ${noPol.ok}), a read handed to the server's own role (ok ${granted.ok}) each make it say not ok; the file applied again puts the policy back (ok ${back.ok})`, half.ok === false && half.definerOwner === 17 && noPol.ok === false && noPol.policies === 7 && granted.ok === false && granted.serviceRoleGrants === 1 && back.ok === true && back.policies === 8, { half, noPol, granted, back }); }

  // ---- the same two files applied by a role that is not a superuser ----
  for (const [what, attrs, wantOwner] of [["a role that may make roles and is no superuser, as the hosted database's", "createrole", true], ["a role that may not make roles (the store's fallback)", "", false]]) {
    console.log(`\n[applied by ${what}]`);
    const d2 = new PGlite();
    await d2.exec(`create role deployer login ${attrs}; alter schema public owner to deployer; grant all on schema public to deployer;`);
    await d2.exec(HOSTED.replace(/alter default privileges/g, "alter default privileges for role deployer"));
    await d2.exec("set role deployer"); await d2.exec(accounts); await d2.exec(STORE);
    let ok = true; try { await d2.exec(SQL); await d2.exec(SQL); } catch (e) { ok = e.message; }
    ck("the change applies, twice, without an error", ok === true, ok);
    await d2.exec(two);
    const t = (await d2.query("select pf_selftest() as r")).rows[0].r;
    ck(wantOwner ? `the role the policies bind owns the new functions too (${t.definerOwner} of ${t.functions}), with a policy on each new table (${t.policies} of ${t.tables}); pf_selftest ok` : `where the store's functions stayed with their maker, so do the new ones (${t.definerOwner} of ${t.functions} handed over) and no policy is made (${t.policies}): never in between; pf_selftest ok`,
      t.ok === true && t.tables === 8 && t.rls === 8 && t.functions === 18 && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && (wantOwner ? t.definerOwner === 18 && t.policies === 8 && t.rowsThroughPolicies === 0 : t.definerOwner === 0 && t.policies === 0 && t.rowsThroughPolicies === null), t);
    await d2.exec("reset role"); await d2.exec("set role service_role");
    const r2 = await scenario(sqlStore(rpcOf(d2)));
    await d2.exec("reset role");
    const a = norm(r2.out), b = norm(memRun.out), diff = a.filter((x, i) => JSON.stringify(x) !== JSON.stringify(b[i])).map((x) => x.action);
    ck(`called as the server's own role, the scenario's ${a.length} answers are the stand-in store's again`, a.length === b.length && diff.length === 0, diff.slice(0, 5));
    const denied = []; for (const role of ["anon", "authenticated", "service_role"]) { await d2.exec(`set role ${role}`); denied.push(await refused(d2, "select count(*) from pf_order_log")); await d2.exec("reset role"); }
    ck("and no API role reads an order", denied.every((m) => /permission denied/.test(m ?? "")), denied);
    await d2.close();
  }

  await db.close();
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
