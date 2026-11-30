// The paper portfolio's daily bars (P-2.4a, 30 Nov 2026; supabase/migrations/20261130000001_pf_bars.sql), on PGlite with
// the migration files themselves: the store's, the orders', then this one. The table holds market data only (no column
// names an account, a portfolio or an order); no role of the API reads or writes it, the server's own included; its two
// functions answer for the one name they are asked for and nothing lists the names held; a bar is stored once and is
// never changed or removed; the walls' own look (pf_selftest, which deploy-server runs after a deploy) counts the new
// table and the two new functions and says ok, with bars held; an order's rate is bounded by the table (5 to 20) and the
// orders' own functions are as their file left them, so the server of before this step places, lists and cancels on this
// database as it did. The server's reader (supabase/functions/_shared/pfbars.ts) is run against the database and against
// a list in memory with a made-up source (no request leaves the machine), and the routes' answers over both are
// compared. The file is also applied as a role that may make roles but is no superuser (the hosted database's kind),
// and as one that may not (the store's fallback). From sim/sql:  npm test
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), MIG = path.join(ROOT, "supabase", "migrations"), SHARED = path.join(ROOT, "supabase", "functions", "_shared");
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail).slice(0, 1500) : "")); } };
const FILE = "20261130000001_pf_bars.sql", read = (f) => (fs.existsSync(path.join(MIG, f)) ? fs.readFileSync(path.join(MIG, f), "utf8") : "");
const STORE = read("20261121000001_pf_store.sql"), ORDERS = read("20261124000002_pf_orders.sql"), SQL = read(FILE), accounts = read("20261116000001_accounts.sql");
const X = "x@example.com", Y = "y@example.com", T = "pf_bars_daily";
const HOSTED = `create role anon; create role authenticated; create role service_role bypassrls;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`;
const two = `insert into accounts (email, pw_hash, pw_salt, pw_iter, status) values ('${X}','h','s',1,'active'), ('${Y}','h','s',1,'active')`;
const refused = async (db, q, v = []) => { try { await db.query(q, v); return null; } catch (e) { return e.message; } };
const as = async (db, role, f) => { await db.exec(`set role ${role}`); try { return await f(); } finally { await db.exec("reset role"); } };
/** The database's functions as the server calls them (supabase-js's rpc): named arguments, json where the function takes it. */
const JSONB = new Set(["p_book", "p_settings", "p_value", "p_order", "p_rows"]), CAST = { p_id: "uuid", p_today: "date", p_effective: "date", p_x: "numeric", p_vol: "numeric", p_version: "int", p_note: "int", p_n: "int", p_from: "date" };
const rpcOf = (db) => async (fn, args) => {
  const keys = Object.keys(args), vals = keys.map((k) => (JSONB.has(k) ? JSON.stringify(args[k]) : args[k]));
  try { const r = await db.query(`select ${fn}(${keys.map((k, i) => `${k} => $${i + 1}::${JSONB.has(k) ? "jsonb" : CAST[k] ?? "text"}`).join(", ")}) as r`, vals); return { data: r.rows[0].r, error: null }; }
  catch (e) { return { data: null, error: { message: e.message, code: e.code } }; }
};
const held = async (d) => {
  const q = async (sql) => (await d.query(sql)).rows.map((r) => r.x);
  return [
    ...(await q(`select r || ' execute ' || p.oid::regprocedure::text as x from pg_proc p join pg_namespace n on n.oid = p.pronamespace, unnest(array['public','anon','authenticated']) r
      where n.nspname = 'public' and p.proname like 'pf\\_%' and has_function_privilege(r, p.oid, 'execute')`)),
    ...(await q(`select r || ' ' || pv || ' ' || c.relname as x from pg_class c join pg_namespace n on n.oid = c.relnamespace, unnest(array['public','anon','authenticated','service_role']) r, unnest(array['select','insert','update','delete','truncate','references','trigger']) pv
      where n.nspname = 'public' and c.relkind in ('r','p') and (c.relname like 'pf\\_%' or c.relname in ('consent_statements','account_consents')) and has_table_privilege(r, c.oid, pv)`)),
  ]; };
const order = (requestId, more = {}) => ({ requestId, symbol: "7203.T", name: "Toyota Motor", venue: "TSE", ccy: "JPY", lot: 100, side: "buy", by: "shares", value: 1050, qty: 1000,
  price: { price: 2987, at: "2026-11-24T01:09:00.000Z", source: "Yahoo Finance, unofficial", tooOld: false }, fx: null, sized: { askedBase: null, askedLocal: null, placedLocal: 2987000, leftLocal: null, leftShares: 50, capital: 100000000 }, ...more });
const BOOK = (requestId, name) => ({ requestId, name, kind: "AR", start: "ar-ls-jp", base: "USD", startingNav: 10000000000, fx: null, targetX: 5, targetVol: 5, reference: "MSCI Japan, hedged", blend: null, ladderBase: "guarded", ladder: { cut1: 4, cap1: 50, cut2: 2, cap2: 30, out: 2, cooling: 20, deadline: 1 }, houseMultiple: 1, valuation: "17:00 New York", startedOn: "2026-11-21" });
const bar = (d, v, c = 100) => ({ d, o: c, h: c + 1, l: c - 1, c, v });

(async () => {
  if (!SQL) { ck(`the migration ${FILE} is there`, false); console.log(`\n✗ ${fail} failed, ${pass} passed\n`); process.exit(1); }
  const route = await import(path.join(SHARED, "pf", "route.ts")), mem = await import(path.join(SHARED, "pf", "memstore.ts")), { sqlStore, sqlBars } = await import(path.join(SHARED, "pfstore.ts"));
  const form = await import(path.join(SHARED, "pf", "form.ts")), cal = await import(path.join(SHARED, "pf", "calendar.ts")), adtv = await import(path.join(SHARED, "pf", "adtv.ts")), { barsReader } = await import(path.join(SHARED, "pfbars.ts"));
  const db = new PGlite();
  await db.exec(HOSTED); await db.exec(accounts); await db.exec(STORE); await db.exec(ORDERS);
  const one = async (q, v = []) => (await db.query(q, v)).rows[0];
  const all = async (q, v = []) => (await db.query(q, v)).rows;
  const count = async (t, where = "true", v = []) => Number((await one(`select count(*) as n from ${t} where ${where}`, v)).n);
  const src = async () => Object.fromEntries((await all("select p.proname as f, md5(p.prosrc) as h from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\\_%' order by 1")).map((r) => [r.f, r.h]));
  const before = (await one("select pf_selftest() as r")).r, srcBefore = await src();
  let twice = true; try { await db.exec(SQL); await db.exec(SQL); } catch (e) { twice = e.message; }
  ck("the change applies after the store's and the orders', and applies again without an error", twice === true, twice);

  console.log("\n[one statement, market data only, nothing granted, and the walls' look that deploy-server runs]");
  { const bare = SQL.replace(/^\s*--[^\n]*\n/gm, "").trim();
    ck("the migration is one statement, a single DO block (applied whole or not at all), and after it no API role holds anything on a table of the store, nor anon or authenticated EXECUTE on a pf_ function", /^do \$pf_bars\$\s/.test(bare) && /\bend \$pf_bars\$;$/.test(bare) && bare.split("$pf_bars$").length === 3 && (await held(db)).length === 0, { held: (await held(db)).slice(0, 4) });
    const cols = (await all(`select column_name as c from information_schema.columns where table_schema = 'public' and table_name = '${T}' order by ordinal_position`)).map((r) => r.c);
    const fks = await count("pg_constraint", `conrelid = '${T}'::regclass and contype = 'f'`), refs = await count("pg_constraint", `confrelid = '${T}'::regclass`);
    ck(`its table holds market data only: ${cols.join(", ")}; no column names an account, a portfolio or an order, and no key ties a row to one (${fks} foreign keys out, ${refs} in)`, JSON.stringify(cols) === JSON.stringify(["symbol", "d", "o", "h", "l", "c", "v", "source", "fetched_at"]) && fks === 0 && refs === 0, cols);
    const t = (await one("select pf_selftest() as r")).r, srcAfter = await src();
    ck(`pf_selftest ok after it: ${t.rls} of ${t.tables} tables with row level security (${before.tables} before), ${t.policies} policies for the account role, ${t.definerOwner} of ${t.functions} functions owned by the role the policies bind (${before.functions} before), ${t.openGrants} privileges held by anon or authenticated, ${t.serviceRoleGrants} by the server's own role, ${t.rowsSeen} rows seen as a made-up account`,
      before.ok === true && before.tables === 8 && before.functions === 18 && t.ok === true && t.tables === 9 && t.rls === 9 && t.policies === 9 && t.functions === 20 && t.definerOwner === 20 && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.sequenceGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && t.rowsThroughPolicies === 0, { before, t });
    const added = Object.keys(srcAfter).filter((f) => !(f in srcBefore)), changed = Object.keys(srcBefore).filter((f) => srcBefore[f] !== srcAfter[f]);
    ck(`it adds ${added.join(", ")} and replaces no function of the store or of the orders (${Object.keys(srcBefore).length} functions, each with the source it had)`, JSON.stringify(added) === JSON.stringify(["pf_bars_guard", "pf_daybars_get", "pf_daybars_put"]) && changed.length === 0 && Object.keys(srcBefore).length >= 20, { added, changed });
    const denied = {};
    for (const role of ["anon", "authenticated", "service_role"]) { denied[role] = 0; for (const q of [`select count(*) from ${T}`, `insert into ${T} (symbol, d, source) values ('X', '2026-11-20', 's')`, `delete from ${T}`, `update ${T} set v = 1`]) if (/permission denied/.test((await as(db, role, () => refused(db, q))) ?? "")) denied[role]++; }
    ck("anon, authenticated and the server's own role are each refused a read, an insert, an update and a delete of the table", denied.anon === 4 && denied.authenticated === 4 && denied.service_role === 4, denied);
    const called = []; for (const role of ["anon", "authenticated"]) called.push(await as(db, role, () => refused(db, "select pf_daybars_get('7203.T', '2026-01-01')")), await as(db, role, () => refused(db, `select pf_daybars_put('7203.T', 's', '[]'::jsonb)`)));
    ck("anon and authenticated may call neither of its functions; the server's role may (a name nobody stored has no bars)", called.every((m) => /permission denied/.test(m ?? "")) && JSON.stringify((await as(db, "service_role", () => one("select pf_daybars_get('7203.T', '2026-01-01') as r"))).r) === JSON.stringify({ last: null, rows: [] }), called);
    const args = (await all("select p.proname as f, pg_get_function_arguments(p.oid) as a from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\\_daybars\\_%' order by 1")).map((r) => `${r.f}(${r.a})`);
    ck(`no function lists the names held: each of the two takes the one name it answers for, and no account (${args.join("; ")})`, JSON.stringify(args) === JSON.stringify(["pf_daybars_get(p_symbol text, p_from date)", "pf_daybars_put(p_symbol text, p_source text, p_rows jsonb)"]), args); }

  console.log("\n[stored as fetched: once, never changed, never removed]");
  { const svc = (q, v) => as(db, "service_role", () => one(q, v));
    const rows = [bar("2026-11-18", 1000000), bar("2026-11-19", 0), { d: "2026-11-20", o: null, h: null, l: null, c: null, v: null }];
    const n1 = (await svc("select pf_daybars_put('6501.T', 'Yahoo Finance daily bars, unofficial', $1::jsonb) as r", [JSON.stringify(rows)])).r;
    const n2 = (await svc("select pf_daybars_put('6501.T', 'another read', $1::jsonb) as r", [JSON.stringify([bar("2026-11-18", 9999999, 555), bar("2026-11-24", 2000000)])])).r;
    await svc("select pf_daybars_put('NVDA', 's', $1::jsonb) as r", [JSON.stringify([bar("2026-11-20", 187300000)])]);
    const got = (await svc("select pf_daybars_get('6501.T', '2026-11-19') as r")).r, kept = await one(`select v, c, source from ${T} where symbol = '6501.T' and d = '2026-11-18'`);
    ck(`a write adds the days that are not held and says how many (${n1}, then ${n2} of two: a day that is held is left as it was, ${kept.v} shares from "${kept.source}"); a zero is kept as zero and a figure the source did not give as none; a read answers for the one name from a day on, oldest first, with the last day held (${got.last})`,
      n1 === 3 && n2 === 1 && Number(kept.v) === 1000000 && Number(kept.c) === 100 && kept.source === "Yahoo Finance daily bars, unofficial" && got.last === "2026-11-24" && JSON.stringify(got.rows.map((b) => [b.d, b.v])) === JSON.stringify([["2026-11-19", 0], ["2026-11-20", null], ["2026-11-24", 2000000]]) && got.rows.every((b) => typeof b.at === "string" && Object.keys(b).sort().join() === "at,d,v"), { n1, n2, got });
    const upd = await refused(db, `update ${T} set v = 5 where symbol = '6501.T'`), del = await refused(db, `delete from ${T} where symbol = '6501.T'`);
    ck(`a stored bar is never changed and never removed, whoever asks (the database's owner here: "${upd}")`, /stored as fetched: a row of pf_bars_daily is never changed or removed/.test(upd ?? "") && /stored as fetched/.test(del ?? "") && (await count(T)) === 5, { upd, del });
    const bad = [await as(db, "service_role", () => refused(db, "select pf_daybars_put('lower', 's', '[{\"d\":\"2026-11-20\",\"v\":1}]'::jsonb)")), await as(db, "service_role", () => refused(db, "select pf_daybars_put('6501.T', 's', '[{\"d\":\"2026-11-25\",\"v\":-1}]'::jsonb)"))];
    ck("a name that is no symbol, or a volume below zero, is refused by the table", bad.every((m) => /check constraint/.test(m ?? "")), bad);
    // the walls' look with bars held: through the policies alone it sees none of them; inside its two functions the store's role sees them
    const t = (await one("select pf_selftest() as r")).r;
    const through = await as(db, "monitor_account", async () => ({ bare: await count(T), set: Number((await db.query(`begin; select set_config('monitor.bars', 'on', true); select count(*) as n from ${T}; commit;`).catch(() => null))?.rows?.[0]?.n ?? -1) }));
    await db.exec("begin"); await db.exec("set local role monitor_account"); await db.query("select set_config('monitor.bars', 'on', true)"); const inside = await count(T); await db.exec("commit");
    ck(`with ${await count(T)} bars held pf_selftest is still ok and sees no row through the policies alone (${t.rowsThroughPolicies}): the role the policies bind reads none of them (${through.bare}) outside a transaction in which one of the two functions has said so (${inside} inside one)`, t.ok === true && t.rowsThroughPolicies === 0 && t.rowsSeen === 0 && through.bare === 0 && inside === 5, { t, through, inside });
    const me = (await one("select current_user as u")).u;
    await db.exec(`alter function pf_daybars_get(text, date) owner to ${me}`); const half = (await one("select pf_selftest() as r")).r; await db.exec("alter function pf_daybars_get(text, date) owner to monitor_account");
    await db.exec(`drop policy pf_bars on ${T}`); const noPol = (await one("select pf_selftest() as r")).r; await db.exec(SQL); const back = (await one("select pf_selftest() as r")).r;
    await db.exec(`grant select on ${T} to service_role`); const granted = (await one("select pf_selftest() as r")).r; await db.exec(`revoke select on ${T} from service_role`);
    await db.exec("grant execute on function pf_daybars_get(text, date) to anon"); const open = (await one("select pf_selftest() as r")).r; await db.exec("revoke execute on function pf_daybars_get(text, date) from anon");
    ck(`the walls' look covers the new table and functions: one handed back to its maker (${half.definerOwner} of ${half.functions}: ok ${half.ok}), the policy dropped (${noPol.policies} of ${noPol.tables}: ok ${noPol.ok}), a read of the bars handed to the server's own role (ok ${granted.ok}) or the reading function to anon (ok ${open.ok}) each make it say not ok; the file applied again puts the policy back (ok ${back.ok})`,
      half.ok === false && half.definerOwner === 19 && noPol.ok === false && noPol.policies === 8 && granted.ok === false && granted.serviceRoleGrants === 1 && open.ok === false && open.openFunctions === 1 && back.ok === true && back.policies === 9 && (await one("select pf_selftest() as r")).r.ok === true, { half, noPol, granted, open, back }); }

  console.log("\n[an order's rate, and the server of before on this database]");
  await db.exec(two);
  { const svc = (q, v) => as(db, "service_role", () => one(q, v));
    for (const a of [X, Y]) await svc("select pf_consent_agree($1, 1)", [a]);
    const xid = (await svc("select pf_create($1, $2::jsonb, '[]'::jsonb) as r", [X, JSON.stringify(BOOK("request-0001", "X's book"))])).r.id;
    const place = (o) => as(db, "service_role", () => refused(db, "select pf_order_place($1, $2::uuid, $3::jsonb)", [X, xid, JSON.stringify(o)]));
    const withRate = (rid, rate) => order(rid, { sized: { ...order(rid).sized, rate } });
    // the server of before: an order as it builds one (no rate), through the orders' own functions, which this file leaves as they were
    const old = (await svc("select pf_order_place($1, $2::uuid, $3::jsonb) as r", [X, xid, JSON.stringify(order("ticket-0001"))])).r;
    const listed = (await svc("select pf_order_list($1, $2::uuid) as r", [X, xid])).r, got = (await svc("select pf_order_get($1, $2::uuid, 1) as r", [X, xid])).r, again = (await svc("select pf_order_place($1, $2::uuid, $3::jsonb) as r", [X, xid, JSON.stringify(order("ticket-0001"))])).r;
    const cancelled = (await svc("select pf_order_cancel($1, $2::uuid, 1) as r", [X, xid])).r;
    ck("the server of before this step still places, lists, reads and cancels on this database: an order as it builds one (no rate) is accepted, numbered 1, listed and read back with every field its page reads, a second press places none, and Cancel cancels",
      old.id === 1 && old.state === "working" && old.qty === 1000 && old.sized.leftShares === 50 && !("rate" in old.sized) && listed.length === 1 && JSON.stringify(Object.keys(listed[0]).sort()) === JSON.stringify(["at", "by", "cancelledAt", "ccy", "fx", "id", "lot", "name", "price", "qty", "side", "sized", "state", "symbol", "value", "venue"]) && got.order.id === 1 && got.events.length === 1 && again.id === 1 && (await count("pf_order_log")) === 1 && typeof cancelled.id === "number" && (await svc("select pf_order_get($1, $2::uuid, 1) as r", [X, xid])).r.order.state === "cancelled", { old, keys: Object.keys(listed[0] ?? {}) });
    const ok5 = await place(withRate("ticket-0002", 5)), ok125 = await place(withRate("ticket-0003", 12.5)), ok20 = await place(withRate("ticket-0004", 20));
    const no = [await place(withRate("ticket-0005", 4.99)), await place(withRate("ticket-0006", 20.01)), await place(withRate("ticket-0007", "20")), await place(withRate("ticket-0008", null)), await place(withRate("ticket-0009", -5))];
    const kept = (await svc("select pf_order_get($1, $2::uuid, 3) as r", [X, xid])).r.order;
    ck(`an order's own rate is kept with it (${kept.sized.rate}%) and bounded by the table: 5, 12.5 and 20 are stored; 4.99, 20.01, a rate that is no number and one below zero are refused, and nothing of them is placed (${await count("pf_order_log")} orders)`,
      ok5 === null && ok125 === null && ok20 === null && no.every((m) => /pf_order_log_rate/.test(m ?? "")) && kept.sized.rate === 12.5 && kept.sized.capital === 100000000 && (await count("pf_order_log")) === 4, { ok5, no });
    ck("the rate's bound is one constraint on the orders' table, made once however often the file is applied", (await count("pg_constraint", "conname = 'pf_order_log_rate'")) === 1);
    await svc("select pf_delete($1, $2::uuid, 'X''s book')", [X, xid]);
    ck("a portfolio that is deleted takes its orders with it and leaves every stored bar: the bars are no portfolio's", (await count("pf_order_log")) === 0 && (await count(T)) === 5); }

  console.log("\n[the server's reader and the routes, against the database and against a list in memory]");
  { // the holidays as the two calendar migrations hold them, for the 60 sessions before Tue 24 Nov 2026 (24 Aug to 20 Nov)
    const hol = { TSE: ["2026-09-21", "2026-09-22", "2026-09-23", "2026-10-12", "2026-11-03", "2026-11-23"], NYSE: ["2026-09-07", "2026-11-26"], through: "2027-12-31", since: "2026-01-01", early: { NYSE: { "2026-11-27": 780 } } };
    const clock = new Date("2026-11-24T01:30:00Z"), days = adtv.sessionsBefore("TSE", "2026-11-24", 60, hol);
    const quotes = { "7203.T": { symbol: "7203.T", name: "Toyota Motor", price: 2987, at: "2026-11-24T01:10:00Z", currency: "JPY", exchange: null, quoteType: "EQUITY", source: "Yahoo Finance, unofficial" }, "9999.T": { symbol: "9999.T", name: "New listing", price: 1520, at: "2026-11-24T01:10:00Z", currency: "JPY", exchange: null, quoteType: "EQUITY", source: "Yahoo Finance, unofficial" } };
    // a made-up source: 25.0m shares on every Tokyo session of ten years, the day of the read in progress; 9999.T listed 12 sessions ago
    const feed = (asked) => (symbol, range) => { asked.push(`${symbol} ${range}`); const ts = [], vol = [];
      for (let t = Date.parse(range === "10y" ? "2016-11-24T00:00:00Z" : "2026-05-24T00:00:00Z"); t <= Date.parse("2026-11-24T00:00:00Z"); t += 86400e3) { const d = new Date(t).toISOString().slice(0, 10); if (cal.sessionOpens("TSE", d, hol) == null || (symbol === "9999.T" && d < days[48])) continue; ts.push(t / 1000); vol.push(d === "2026-11-24" ? 4000000 : 25000000); }
      return Promise.resolve({ symbol, tz: "Asia/Tokyo", timestamp: ts, open: ts.map(() => 2980), high: ts.map(() => 2999), low: ts.map(() => 2970), close: ts.map(() => 2987), volume: vol, prevClose: null, regularMarketPrice: 2987, regularMarketTime: clock.getTime() / 1000 }); };
    const memBars = () => { const m = new Map(); return { rows: m, db: {
      get: (s, from) => { const mine = [...m.entries()].filter(([k]) => k.startsWith(`${s}|`)).map(([, b]) => b).sort((a, b) => (a.d < b.d ? -1 : 1)); return Promise.resolve({ last: mine.length ? mine[mine.length - 1].d : null, rows: mine.filter((b) => b.d >= from).map((b) => ({ d: b.d, v: b.v, at: b.at })) }); },
      put: (s, source, rs) => { let n = 0; for (const b of rs) if (!m.has(`${s}|${b.d}`)) { m.set(`${s}|${b.d}`, { ...b, source, at: clock.toISOString() }); n++; } return Promise.resolve(n); } } }; };
    async function scenario(store, barsDb) {
      const asked = [], bars = barsReader(barsDb, { read: feed(asked), now: () => clock });
      const deps = { on: true, store, now: () => clock, facts: () => Promise.resolve({ rates: { USD: null, JPY: null }, usdjpy: { rate: 158.4, d: "2026-11-20", source: "Yahoo Finance, unofficial" }, holidays: hol }), quotes: (syms) => Promise.resolve(Object.fromEntries(syms.map((s) => [s, quotes[s] ?? null]))), bars };
      const out = [], call = async (who, action, body, q = {}) => { const r = await route.pfRoute(deps, action, who, body ? "POST" : "GET", (k) => q[k] ?? null, body ?? {}); out.push({ action, status: r.status, body: r.body }); return r; };
      await call(X, "consent_agree", { version: 1 });
      const id = (await call(X, "pf_create", { requestId: "request-0301", start: "ar-ls-jp", name: "Tokyo L/S", values: form.defaultRaw("ar-ls-jp", "USD") })).body.id;
      await call(X, "pf_ticket", undefined, { id, s: "7203.T" });                                                    // a look: nothing stored
      const looked = asked.length;
      await call(X, "pf_order", { id, requestId: "ticket-0301", symbol: "7203.T", side: "buy", by: "shares", value: 100400, rate: 12.5 });
      await call(X, "pf_order", { id, requestId: "ticket-0302", symbol: "7203.T", side: "buy", by: "shares", value: 1000 });   // no rate: 20
      await call(X, "pf_order", { id, requestId: "ticket-0303", symbol: "7203.T", side: "buy", by: "shares", value: 1000, rate: 21 });
      await call(X, "pf_ticket", undefined, { id, s: "7203.T" });                                                    // from the store now
      await call(Y, "pf_ticket", undefined, { id, s: "7203.T" });                                                    // another account: no such portfolio
      await call(X, "pf_ticket", undefined, { id, s: "9999.T" });
      await call(X, "pf_order", { id, requestId: "ticket-0304", symbol: "9999.T", side: "buy", by: "shares", value: 100 });
      await call(X, "pf_orders", undefined, { id });
      return { out, asked, looked, id };
    }
    // ids, stamps and the moment a bar was stored differ between two stores; everything else must be equal
    const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);   // (the database hands a JSON object back with its keys in an order of its own)
    const norm = (out) => sorted(JSON.parse(JSON.stringify(out, (k, v) => (k === "at" || k === "asked" || k === "createdAt" || k === "agreedAt" ? "(time)" : typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v) ? "(id)" : v))));
    let state = mem.emptyState(), n = 0; const mb = memBars();
    const memRun = await scenario(mem.memStore({ load: () => state, save: (s) => { state = s; }, now: () => clock, newId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}` }), mb.db);
    const had = await count(T, "symbol = '7203.T'");
    await db.exec("set role service_role"); const sqlRun = await scenario(sqlStore(rpcOf(db)), sqlBars(rpcOf(db))); await db.exec("reset role");
    const a = norm(sqlRun.out), b = norm(memRun.out), diff = a.filter((x, i) => JSON.stringify(x) !== JSON.stringify(b[i])).map((x) => x.action);
    const tk = memRun.out[2].body.adtv, o1 = memRun.out[3].body.order, o2 = memRun.out[4].body.order;
    ck(`the scenario over the stand-in store: the ticket answers ${adtv.sharesShort(tk.shares)} over ${tk.sessions} sessions to ${tk.to}; an order is accepted at its own rate (${o1.sized.rate}%), one with none at ${o2.sized.rate}%, a rate of 21 is refused; a name listed 12 sessions ago has no average and takes no order ("${memRun.out[9].body.error}"); the other account is told there is no such portfolio`,
      memRun.out.length === 11 && tk.state === "ok" && tk.shares === 25000000 && tk.sessions === 60 && tk.to === "2026-11-20" && o1.sized.rate === 12.5 && o1.sized.adtv.shares === 25000000 && o2.sized.rate === 20 && memRun.out[5].status === 400 && memRun.out[7].status === 404 && memRun.out[8].body.adtv.state === "short" && memRun.out[8].body.adtv.sessions === 12 && memRun.out[9].status === 400 && /fewer than 20 sessions \(12 of 60 in the feed\)/.test(memRun.out[9].body.error) && memRun.out[10].body.orders.length === 2, memRun.out.map((x) => [x.action, x.status]));
    ck(`the same scenario through the database's functions, as the server's own role, gives the same ${a.length} answers as the stand-in store`, a.length === b.length && diff.length === 0, { diff, sql: a.find((x, i) => JSON.stringify(x) !== JSON.stringify(b[i])), mem: b.find((x, i) => JSON.stringify(x) !== JSON.stringify(a[i])) });
    const now = await count(T, "symbol = '7203.T'"), first = (await one(`select min(d)::text as d, max(d)::text as m from ${T} where symbol = '7203.T' and source = 'Yahoo Finance daily bars, unofficial' and fetched_at > now() - interval '1 hour'`));
    ck(`the source was asked once for the name's ten years, by the look ("${sqlRun.asked[0]}"); nothing was stored until the first order was accepted, then the whole history in one write, as fetched (${now - had} bars added to the ${had} held, the newest one of Fri 20 Nov: the day in progress is not stored); the second order and the look after it asked the source nothing (${sqlRun.asked.filter((x) => x.startsWith("7203.T")).length} request for the name in all); a name that took no order has no bar stored (${await count(T, "symbol = '9999.T'")})`,
      sqlRun.asked[0] === "7203.T 10y" && sqlRun.looked === 1 && sqlRun.asked.filter((x) => x.startsWith("7203.T")).length === 1 && memRun.asked.join() === sqlRun.asked.join() && now - had > 2300 && mb.rows.size === now - had && first.d === "2016-11-24" && first.m === "2026-11-20" && (await count(T, "symbol = '7203.T' and d = '2026-11-24' and v = 4000000")) === 0 && (await count(T, "symbol = '9999.T'")) === 0, { asked: sqlRun.asked, had, now, mem: mb.rows.size, first });
    const answers = JSON.stringify(sqlRun.out);
    ck("no answer of the routes says whether a name's bars are held, and none carries an account or a request id", !/"last"|fetched|stored|held/i.test(answers) && !answers.includes(X) && !answers.includes(Y) && !/ticket-030/.test(answers));
    const t = (await one("select pf_selftest() as r")).r;
    ck(`after it all pf_selftest is ok over ${t.tables} tables and ${t.functions} functions, with ${await count(T)} bars held and none seen as a made-up account or through the policies alone`, t.ok === true && t.tables === 9 && t.functions === 20 && t.definerOwner === 20 && t.policies === 9 && t.rowsSeen === 0 && t.rowsThroughPolicies === 0, t);
    await db.query("delete from accounts where email in ($1, $2)", [X, Y]);
    ck("the accounts deleted, their portfolios and orders are gone and the bars stay: nothing in them was an account's", (await count("pf_portfolios")) === 0 && (await count("pf_order_log")) === 0 && (await count(T)) > 2300 && (await one("select pf_selftest() as r")).r.ok === true); }

  // ---- the same files applied by a role that is not a superuser ----
  for (const [what, attrs, wantOwner] of [["a role that may make roles and is no superuser, as the hosted database's", "createrole", true], ["a role that may not make roles (the store's fallback)", "", false]]) {
    console.log(`\n[applied by ${what}]`);
    const d2 = new PGlite();
    await d2.exec(`create role deployer login ${attrs}; alter schema public owner to deployer; grant all on schema public to deployer;`);
    await d2.exec(HOSTED.replace(/alter default privileges/g, "alter default privileges for role deployer"));
    await d2.exec("set role deployer"); await d2.exec(accounts); await d2.exec(STORE); await d2.exec(ORDERS);
    let ok = true; try { await d2.exec(SQL); await d2.exec(SQL); } catch (e) { ok = e.message; }
    ck("the change applies, twice, without an error", ok === true, ok);
    await d2.exec("reset role"); await d2.exec("set role service_role");
    const put = await refused(d2, "select pf_daybars_put('7203.T', 's', $1::jsonb)", [JSON.stringify([bar("2026-11-19", 1), bar("2026-11-20", 2)])]), got = (await d2.query("select pf_daybars_get('7203.T', '2026-11-20') as r")).rows[0].r;
    const denied = []; for (const q of [`select count(*) from ${T}`, `delete from ${T}`]) denied.push(await refused(d2, q));
    await d2.exec("reset role"); await d2.exec("set role deployer");
    const t = (await d2.query("select pf_selftest() as r")).rows[0].r;
    ck(wantOwner ? `the role the policies bind owns the two new functions too (${t.definerOwner} of ${t.functions}), with a policy on the new table (${t.policies} of ${t.tables}); pf_selftest ok with a bar held` : `where the store's functions stayed with their maker, so do the new ones (${t.definerOwner} of ${t.functions} handed over) and no policy is made (${t.policies}): never in between; pf_selftest ok with a bar held`,
      t.ok === true && t.tables === 9 && t.rls === 9 && t.functions === 20 && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && (wantOwner ? t.definerOwner === 20 && t.policies === 9 && t.rowsThroughPolicies === 0 : t.definerOwner === 0 && t.policies === 0 && t.rowsThroughPolicies === null), t);
    ck("called as the server's own role the two functions store and read a name's bars, and that role still reads or removes no row of the table itself", put === null && got.last === "2026-11-20" && got.rows.length === 1 && Number(got.rows[0].v) === 2 && denied.every((m) => /permission denied/.test(m ?? "")), { put, got, denied });
    await d2.close();
  }

  await db.close();
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
