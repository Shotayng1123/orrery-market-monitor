// The ceiling on an order's size held at the moment an order is placed (P-2.5 F3, PM A's A5; 30 Nov 2026;
// supabase/migrations/20261130000004_pf_order_within.sql), on PGlite with the migration files themselves: the store's,
// the orders', the daily bars', the one-minute bars', the session figures', then this one. pf_order_place_within places
// an order only while the book's working orders in the name come to the figure the server checked it against, under
// pf_order_place's own two locks; else it places nothing and hands back {"changed": true}, and the server reads the
// orders and checks again. Measured here: the file is one statement, applies twice, adds one function and changes
// none; only the server's role may call it; a figure that is not the book's places nothing; a request id that has
// placed an order hands it back; two SENDs at the same moment through the server's own routes and store file give one
// order and one refusal in A5's sentence (before this file both were placed: check/P25gamma/verify-server.md, G3); the
// walls' look (pf_selftest) says ok; and the file applied by a role that is no superuser, both ways the store may stand.
// No request leaves the machine. From sim/sql:  npm test
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), MIG = path.join(ROOT, "supabase", "migrations"), SHARED = path.join(ROOT, "supabase", "functions", "_shared");
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail).slice(0, 1500) : "")); } };
const FILE = "20261130000004_pf_order_within.sql", read = (f) => (fs.existsSync(path.join(MIG, f)) ? fs.readFileSync(path.join(MIG, f), "utf8") : "");
const BEFORE = ["20261116000001_accounts.sql", "20261121000001_pf_store.sql", "20261124000002_pf_orders.sql", "20261130000001_pf_bars.sql", "20261130000002_pf_bars_1m.sql", "20261130000003_pf_session_facts.sql"].map(read), SQL = read(FILE);
const X = "x@example.com", Y = "y@example.com";
const HOSTED = `create role anon; create role authenticated; create role service_role bypassrls;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`;
const two = `insert into accounts (email, pw_hash, pw_salt, pw_iter, status) values ('${X}','h','s',1,'active'), ('${Y}','h','s',1,'active')`;
const refused = async (db, q, v = []) => { try { await db.query(q, v); return null; } catch (e) { return e.message; } };
/** The database's functions as the server calls them (supabase-js's rpc): named arguments, json where the function takes it. */
const JSONB = new Set(["p_book", "p_settings", "p_value", "p_order", "p_rows", "p_figures"]), CAST = { p_id: "uuid", p_today: "date", p_effective: "date", p_x: "numeric", p_vol: "numeric", p_version: "int", p_note: "int", p_n: "int", p_from: "date", p_session: "date", p_read_at: "timestamptz", p_working: "numeric" };
const rpcOf = (db) => async (fn, args) => {
  const keys = Object.keys(args), vals = keys.map((k) => (JSONB.has(k) ? JSON.stringify(args[k]) : args[k]));
  try { const r = await db.query(`select ${fn}(${keys.map((k, i) => `${k} => $${i + 1}::${JSONB.has(k) ? "jsonb" : CAST[k] ?? "text"}`).join(", ")}) as r`, vals); return { data: r.rows[0].r, error: null }; }
  catch (e) { return { data: null, error: { message: e.message, code: e.code } }; }
};
const order = (requestId, symbol, side, qty) => ({ requestId, symbol, name: symbol, venue: "NYSE", ccy: "USD", lot: 1, side, by: "shares", value: qty, qty, price: { price: 100, at: "2026-11-24T14:59:00Z", source: "made up", tooOld: false }, fx: null, sized: { capital: 100000000 } });

(async () => {
  if (!SQL) { ck(`the migration ${FILE} is there`, false); console.log(`\n✗ ${fail} failed, ${pass} passed\n`); process.exit(1); }
  const db = new PGlite();
  await db.exec(HOSTED); for (const q of BEFORE) await db.exec(q); await db.exec(two);
  const one = async (q, v = []) => (await db.query(q, v)).rows[0];
  const all = async (q, v = []) => (await db.query(q, v)).rows;
  const count = async (t, where = "true", v = []) => Number((await one(`select count(*) as n from ${t} where ${where}`, v)).n);
  const fnsNow = async () => Object.fromEntries((await all("select p.oid::regprocedure::text as f, md5(p.prosrc) || ' ' || pg_get_userbyid(p.proowner) || ' ' || coalesce(p.proacl::text, '-') || ' ' || p.prosecdef as h from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1")).map((r) => [r.f, r.h]));
  const colsNow = async () => (await all("select table_name || '.' || column_name || ' ' || data_type as k from information_schema.columns where table_schema = 'public' order by 1")).map((r) => r.k).join("\n");
  const before = (await one("select pf_selftest() as r")).r, fnsBefore = await fnsNow(), colsBefore = await colsNow();
  let twice = true; try { await db.exec(SQL); await db.exec(SQL); } catch (e) { twice = e.message; }
  ck("the change applies after the session figures' file, and applies again without an error", twice === true, twice);

  console.log("\n[one statement, additive, and only the server may call it]");
  { const bare = SQL.replace(/^\s*--[^\n]*\n/gm, "").trim(), names = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort();
    const fnsAfter = await fnsNow(), added = Object.keys(fnsAfter).filter((f) => !(f in fnsBefore)), changed = Object.keys(fnsBefore).filter((f) => fnsBefore[f] !== fnsAfter[f]);
    ck(`one DO block, named right after the session figures' (${names[names.indexOf("20261130000003_pf_session_facts.sql") + 1]}); it adds ${added.join(", ")} and nothing else: each of the ${Object.keys(fnsBefore).length} functions of before keeps its source, owner and grants (${changed.length} changed), and no column of before changed`,
      /^do \$pf_order_within\$\s/.test(bare) && /\bend \$pf_order_within\$;$/.test(bare) && names[names.indexOf("20261130000003_pf_session_facts.sql") + 1] === FILE && JSON.stringify(added) === JSON.stringify(["pf_order_place_within(text,uuid,jsonb,numeric)"]) && changed.length === 0 && (await colsNow()) === colsBefore, { added, changed });
    const t = (await one("select pf_selftest() as r")).r;
    ck(`pf_selftest ok after it: ${t.definerOwner} of ${t.functions} functions owned by the role the policies bind (${before.functions} before, one more), ${t.tables} tables and ${t.policies} policies as before, nothing open`,
      before.ok === true && t.ok === true && t.functions === before.functions + 1 && t.functions === 26 && t.definerOwner === t.functions && t.tables === before.tables && t.policies === before.policies && t.openGrants === 0 && t.openFunctions === 0 && t.serviceRoleGrants === 0, { before, t });
    const called = []; for (const role of ["anon", "authenticated"]) { await db.exec(`set role ${role}`); called.push(await refused(db, `select pf_order_place_within('${X}', gen_random_uuid(), '{}'::jsonb, 0)`)); await db.exec("reset role"); }
    ck(`anon and authenticated may not call it ("${called[0]}"); the server's role may (below)`, called.every((m) => /permission denied for function pf_order_place_within/.test(m ?? "")), called);
  }

  console.log("\n[it places only where the book's working orders in the name are the figure checked]");
  const route = await import(path.join(SHARED, "pf", "route.ts")), form = await import(path.join(SHARED, "pf", "form.ts")), cal = await import(path.join(SHARED, "pf", "calendar.ts")), { sqlStore } = await import(path.join(SHARED, "pfstore.ts"));
  await db.exec("set role service_role");
  const store = sqlStore(rpcOf(db));
  await store.consentAgree(X, 1);
  const c = form.checkForm("ar-ls-gl", "Global L/S", form.defaultRaw("ar-ls-gl", "USD"), []), b = form.buildCreate("ar-ls-gl", "Global L/S", c, { requestId: "request-w-0001", startedOn: "2026-11-24", usdjpy: { rate: 158.4, d: "2026-11-20", source: "x" } });
  const id = (await store.create(X, b.book, b.settings)).id;
  { const first = await store.orderPlaceWithin(X, id, order("ticket-w-0001", "NVDA", "buy", 60000), 0);
    const stale = await store.orderPlaceWithin(X, id, order("ticket-w-0002", "NVDA", "buy", 60000), 0);   // checked against none, while 60,000 work
    const again = await store.orderPlaceWithin(X, id, order("ticket-w-0001", "NVDA", "buy", 60000), 12345);   // the first ticket again
    const other = await store.orderPlaceWithin(X, id, order("ticket-w-0003", "AMD", "short", 500), 0);   // another name: its own figure
    const shortNow = await store.orderPlaceWithin(X, id, order("ticket-w-0004", "AMD", "buy", 100), -500);
    await store.orderCancel(X, id, 1); const afterCancel = await store.orderPlaceWithin(X, id, order("ticket-w-0005", "NVDA", "buy", 100), 60000), afterCancel2 = await store.orderPlaceWithin(X, id, order("ticket-w-0005", "NVDA", "buy", 100), 0);
    const yTry = await refused(db, "select pf_order_place_within($1, $2::uuid, $3::jsonb, 0)", [Y, id, JSON.stringify(order("ticket-w-0099", "NVDA", "buy", 1))]);
    await db.exec("reset role"); const rows = await count("pf_order_log", "portfolio_id = $1", [id]); await db.exec("set role service_role");
    ck(`checked against the book's figure it places (order ${first.id}); checked against 0 while 60,000 work it places nothing (${JSON.stringify(stale)}); the first ticket again hands back its order whatever the figure (${again.id}); each name has its own figure, signed (a short of 500 at 0: ${other.id}; a buy at -500: ${shortNow.id}); a cancelled order works no more (${JSON.stringify(afterCancel)}, then ${afterCancel2.id}); another account is told no such portfolio ("${yTry}"); ${rows} orders in all`,
      first.id === 1 && first.state === "working" && JSON.stringify(stale) === '{"changed":true}' && again.id === 1 && other.id === 2 && shortNow.id === 3 && JSON.stringify(afterCancel) === '{"changed":true}' && afterCancel2.id === 4 && /No such paper portfolio in your account/.test(yTry ?? "") && rows === 4, { first, stale, again, other, shortNow, afterCancel, afterCancel2, yTry, rows });
  }

  console.log("\n[two SENDs at the same moment, through the server's own routes and store file]");
  { const hol = { TSE: [], NYSE: ["2026-09-07", "2026-11-26"], through: "2027-12-31", since: "2026-01-01", early: { NYSE: { "2026-11-27": 780 } } }, clock = Date.parse("2026-11-24T15:00:00Z");
    const bars = (symbol, venue, want) => { const out = []; for (let t = Date.parse(`${want.from}T00:00:00Z`); t <= Date.parse(`${want.to}T00:00:00Z`); t += 86400e3) { const d = new Date(t).toISOString().slice(0, 10); if (cal.sessionOpens(venue, d, hol) != null) out.push({ d, v: 1000000 }); } return Promise.resolve({ bars: out, newest: "2026-11-24", at: new Date(clock).toISOString() }); };
    const quotes = (syms) => Promise.resolve(Object.fromEntries(syms.map((s) => [s, { symbol: s, name: s, price: 100, at: new Date(clock - 60e3).toISOString(), currency: "USD", exchange: "NasdaqGS", quoteType: "EQUITY", source: "made up" }])));
    const deps = { on: true, store, now: () => new Date(clock), facts: () => Promise.resolve({ rates: { USD: null, JPY: null }, usdjpy: { rate: 158.4, d: "2026-11-20", source: "x" }, holidays: hol }), quotes, bars };
    const send = (requestId, symbol = "MSFT", d = deps) => route.pfRoute(d, "pf_order", X, "POST", () => null, { id, requestId, symbol, side: "buy", by: "shares", value: 60000, rate: 20 });
    // the control: with the order placed by pf_order_place alone (the store of before this file), the same two SENDs both pass
    const blind = await Promise.all([send("ticket-w-0091", "INTC", { ...deps, store: { ...store, orderPlaceWithin: (a, i, o) => store.orderPlace(a, i, o) } }), send("ticket-w-0092", "INTC", { ...deps, store: { ...store, orderPlaceWithin: (a, i, o) => store.orderPlace(a, i, o) } })]);
    ck(`the control: placed by pf_order_place alone, two buys of 6% sent together both pass (${blind.map((r) => r.status).join(" and ")}): the server's own check reads the orders before either is placed`, JSON.stringify(blind.map((r) => r.status)) === "[200,200]", blind.map((r) => [r.status, r.body.error]));
    const race = await Promise.all([send("ticket-w-0101"), send("ticket-w-0102")]);
    await db.exec("reset role"); const msft = await count("pf_order_log", "portfolio_id = $1 and symbol = 'MSFT'", [id]); await db.exec("set role service_role");
    ck(`two buys of 6% of capital in one name sent together: answers ${race.map((r) => r.status).join(" and ")}, the refusal in A5's sentence ("${race.find((r) => r.status === 400)?.body.error}"); ${msft} order of MSFT placed`,
      JSON.stringify(race.map((r) => r.status).sort()) === "[200,400]" && race.find((r) => r.status === 400)?.body.error === "One name, long: limit 10.0% of capital (USD 10.0m); after this order 12.0% (USD 12.0m)." && msft === 1, race.map((r) => [r.status, r.body.error]));
  }
  await db.exec("reset role");
  await db.query("delete from accounts where email in ($1, $2)", [X, Y]);
  ck("the accounts deleted, their portfolios and orders are gone; pf_selftest still ok", (await count("pf_portfolios")) === 0 && (await count("pf_order_log")) === 0 && (await one("select pf_selftest() as r")).r.ok === true);

  // ---- the same files applied by a role that is not a superuser ----
  for (const [what, attrs, wantOwner] of [["a role that may make roles and is no superuser, as the hosted database's", "createrole", true], ["a role that may not make roles (the store's fallback)", "", false]]) {
    console.log(`\n[applied by ${what}]`);
    const d2 = new PGlite();
    await d2.exec(`create role deployer login ${attrs}; alter schema public owner to deployer; grant all on schema public to deployer;`);
    await d2.exec(HOSTED.replace(/alter default privileges/g, "alter default privileges for role deployer"));
    await d2.exec("set role deployer"); for (const q of BEFORE) await d2.exec(q);
    const b4 = (await d2.query("select pf_selftest() as r")).rows[0].r;
    let ok = true; try { await d2.exec(SQL); await d2.exec(SQL); } catch (e) { ok = e.message; }
    ck("the change applies, twice, without an error", ok === true, ok);
    const t = (await d2.query("select pf_selftest() as r")).rows[0].r;
    await d2.exec(two); await d2.exec("reset role"); await d2.exec("set role service_role");
    const st = sqlStore(rpcOf(d2)); await st.consentAgree(X, 1); const id2 = (await st.create(X, b.book, b.settings)).id;
    const p1 = await st.orderPlaceWithin(X, id2, order("ticket-w-0201", "NVDA", "buy", 60000), 0), p2 = await st.orderPlaceWithin(X, id2, order("ticket-w-0202", "NVDA", "buy", 60000), 0);
    await d2.exec("reset role");
    ck(wantOwner ? `the role the policies bind owns the new function too (${t.definerOwner} of ${t.functions}; ${b4.functions} before); pf_selftest ok; as the server's role it places at the book's figure (${p1.id}) and not at a stale one (${JSON.stringify(p2)})` : `where the store's functions stayed with their maker, so does the new one (${t.definerOwner} of ${t.functions} with the role the policies bind); pf_selftest ok; it places at the book's figure (${p1.id}) and not at a stale one (${JSON.stringify(p2)})`,
      t.ok === true && t.functions === b4.functions + 1 && t.openGrants === 0 && t.openFunctions === 0 && t.serviceRoleGrants === 0 && (wantOwner ? t.definerOwner === t.functions : t.definerOwner === b4.definerOwner) && p1.id === 1 && JSON.stringify(p2) === '{"changed":true}', { b4, t, p1, p2 });
    await d2.close();
  }

  await db.close();
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
