// The paper portfolio's fill engine, its own door (P-2.5, slice S2; supabase/migrations/20261201000002_pf_engine.sql),
// on PGlite with the migration files themselves: the store's, the orders', the two bars', the fills', then this one.
// The engine's read policy lets a row through where the engine's setting is on; its functions set it and put back what
// they found: the policies' role alone sees no row of any account, and pf_selftest as a made-up account still sees
// none; the setting set by hand (a session that runs its own SQL) opens every account's rows, which pf_selftest counts
// and calls not ok, while the account's functions still hand back only their own; pf_fill_work hands back two accounts' working orders and no closed book's; a second hold of
// an order adds nothing; a claim held by one run refuses a second inside four minutes; pf_engine_last hands back when
// and whether ok, nothing else; anon and authenticated get nothing from any of it, and the server's own role reaches
// no row but through the functions. The routes answer on a database with this file as on one without it; the file is
// also applied by a role that may make roles but is no superuser, and by one that may not. No request leaves the
// machine. From sim/sql:  npm test
// To run the routes of an older tree as well (the server of before on the new database):
//   PF_OLD_SHARED=/path/to/that/tree/supabase/functions/_shared node --experimental-strip-types pf-engine.test.cjs
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), MIG = path.join(ROOT, "supabase", "migrations"), SHARED = path.join(ROOT, "supabase", "functions", "_shared");
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail).slice(0, 1500) : "")); } };
const FILE = "20261201000002_pf_engine.sql", FILLS = "20261201000001_pf_fill_log.sql", read = (f) => (fs.existsSync(path.join(MIG, f)) ? fs.readFileSync(path.join(MIG, f), "utf8") : "");
const STORE = read("20261121000001_pf_store.sql"), ORDERS = read("20261124000002_pf_orders.sql"), DAILY = read("20261130000001_pf_bars.sql"), MIN = read("20261130000002_pf_bars_1m.sql"), FILL = read(FILLS), SQL = read(FILE), accounts = read("20261116000001_accounts.sql");
const X = "x@example.com", Y = "y@example.com", BEAT = "pf_engine_beat", SRC = "Yahoo Finance one-minute bars, unofficial", JOB = "pf_fills";
const ENGINE_FNS = ["pf_engine_claim", "pf_engine_last", "pf_engine_mark", "pf_fill_work", "pf_order_hold"], READ_BY_ENGINE = ["pf_fill_log", "pf_order_events", "pf_order_log", "pf_portfolios", "pf_settings"];
const HOSTED = `create role anon; create role authenticated; create role service_role bypassrls;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`;
const two = `insert into accounts (email, pw_hash, pw_salt, pw_iter, status) values ('${X}','h','s',1,'active'), ('${Y}','h','s',1,'active')`;
const refused = async (db, q, v = []) => { try { await db.query(q, v); return null; } catch (e) { return e.message; } };
const as = async (db, role, f) => { await db.exec(`set role ${role}`); try { return await f(); } finally { await db.exec("reset role"); } };
const JSONB = new Set(["p_book", "p_settings", "p_value", "p_order", "p_rows", "p_fills", "p_marks"]), CAST = { p_id: "uuid", p_today: "date", p_effective: "date", p_x: "numeric", p_vol: "numeric", p_version: "int", p_note: "int", p_n: "int", p_from: "date", p_since: "timestamptz", p_run: "uuid", p_session: "date", p_ok: "boolean" };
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
const BOOK = (requestId, name) => ({ requestId, name, kind: "AR", start: "ar-ls-jp", base: "USD", startingNav: 10000000000, fx: null, targetX: 5, targetVol: 5, reference: "MSCI Japan, hedged", blend: null, ladderBase: "guarded", ladder: { cut1: 4, cap1: 50, cut2: 2, cap2: 30, out: 2, cooling: 20, deadline: 1 }, houseMultiple: 1, valuation: "17:00 New York", startedOn: "2026-11-21" });
const SETTINGS = [{ key: "one_long", value: 10, cls: "limit", basis: "default (PM advice: A)" }, { key: "one_short", value: 5, cls: "limit", basis: "default (PM advice: A)" }, { key: "gross", value: 200, cls: "limit", basis: "default (PM advice: A)" }, { key: "exit_long", value: 5, cls: "limit", basis: "default (PM advice: A)" }, { key: "exit_short", value: 3, cls: "limit", basis: "default (PM advice: A)" }];
const BASE = Math.floor(Date.now() / 60e3) * 60 - 7200, M = (k) => BASE + 60 * k, iso = (sec) => new Date(sec * 1000).toISOString();
const DAYS = ["2026-11-19", "2026-11-20", "2026-11-24", "2026-11-25", "2026-11-26"];
const fill = (order, k, qty, more = {}) => ({ order, t: M(k), qty, bar: { o: 2980, h: 2990, l: 2975, c: 2985, v: 50000, at: iso(M(k) + 1260), source: SRC }, rate: 20, kept: true, k: 0.8, days: DAYS, counted: 40000, adtv: 1000000, session: "2026-11-27", ...more });
async function putOrder(db, book, account, n, symbol, side, qty, lot, at, cancelAt) {
  await db.query(`insert into pf_order_log (portfolio_id, n, account, request_id, symbol, venue, ccy, lot, side, size_by, size_value, qty, p_size, p_size_at, p_size_source, sized, at)
    values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'shares', $10, $10, 100, $11, 'Yahoo Finance, unofficial', '{"capital": 100000000, "rate": 12.5}'::jsonb, $11)`, [book, n, account, `ticket-${book.slice(0, 8)}-${n}`, symbol, symbol.endsWith(".T") ? "TSE" : "NYSE", symbol.endsWith(".T") ? "JPY" : "USD", lot, side, qty, at]);
  await db.query("insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, at) values ($1, $2, 1, $3, 'accepted', 'account', $4)", [book, n, account, at]);
  if (cancelAt) await db.query("insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, at) values ($1, $2, 2, $3, 'cancelled', 'account', $4)", [book, n, account, cancelAt]);
}
const RUN_A = "00000000-0000-4000-8000-00000000000a", RUN_B = "00000000-0000-4000-8000-00000000000b";

(async () => {
  if (!SQL || !FILL) { ck(`the migration ${FILE} is there, after ${FILLS}`, false); console.log(`\n✗ ${fail} failed, ${pass} passed\n`); process.exit(1); }
  const { sqlStore, sqlEngine, sqlEngineLast, ENGINE_UNREACHED } = await import(path.join(SHARED, "pfstore.ts"));
  const db = new PGlite();
  await db.exec(HOSTED); await db.exec(accounts); await db.exec(STORE); await db.exec(ORDERS); await db.exec(DAILY); await db.exec(MIN); await db.exec(FILL);
  const one = async (q, v = []) => (await db.query(q, v)).rows[0];
  const all = async (q, v = []) => (await db.query(q, v)).rows;
  const count = async (t, where = "true", v = []) => Number((await one(`select count(*) as n from ${t} where ${where}`, v)).n);
  const fnsNow = async () => Object.fromEntries((await all("select p.oid::regprocedure::text as f, md5(p.prosrc) || ' ' || pg_get_userbyid(p.proowner) || ' ' || coalesce(p.proacl::text, '-') || ' ' || p.prosecdef as h from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1")).map((r) => [r.f, r.h]));
  const colsNow = async () => Object.fromEntries((await all("select table_name || '.' || column_name as k, data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '-') as h from information_schema.columns where table_schema = 'public' order by 1")).map((r) => [r.k, r.h]));
  const trigNow = async () => (await all("select c.relname || '.' || t.tgname as x from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and not t.tgisinternal order by 1")).map((r) => r.x);
  const polNow = async () => Object.fromEntries((await all("select tablename || '.' || policyname as x, cmd || ' ' || array_to_string(roles, ',') || ' ' || coalesce(qual, '-') || ' ' || coalesce(with_check, '-') as h from pg_policies where schemaname = 'public' order by 1")).map((r) => [r.x, r.h]));
  const before = (await one("select pf_selftest() as r")).r, fnsBefore = await fnsNow(), colsBefore = await colsNow(), trigBefore = await trigNow(), polBefore = await polNow();
  let twice = true; try { await db.exec(SQL); await db.exec(SQL); } catch (e) { twice = e.message; }
  ck("the change applies after the store's, the orders', the two bars' and the fills' files, and applies again without an error", twice === true, twice);

  console.log("\n[one statement, additive, the engine's own read policy, and the walls' look that deploy-server runs]");
  { const bare = SQL.replace(/^\s*--[^\n]*\n/gm, "").trim(), names = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort();
    ck(`the migration is one statement, a single DO block; its name sorts last, after the fills' file (${names.length} files); and after it no API role holds anything on a table of the store, nor anon or authenticated EXECUTE on a pf_ function`,
      /^do \$pf_engine\$\s/.test(bare) && /\bend \$pf_engine\$;$/.test(bare) && bare.split("$pf_engine$").length === 3 && names[names.length - 1] === FILE && names[names.length - 2] === FILLS && (await held(db)).length === 0, { held: (await held(db)).slice(0, 4), last: names.slice(-3) });
    const cols = (await all(`select column_name as c from information_schema.columns where table_schema = 'public' and table_name = '${BEAT}' order by ordinal_position`)).map((r) => r.c), fks = await count("pg_constraint", `conrelid = '${BEAT}'::regclass and contype = 'f'`);
    ck(`its table holds no account, no portfolio and no order: ${cols.join(", ")} (${fks} foreign keys)`, JSON.stringify(cols) === JSON.stringify(["job", "at", "ok", "claim", "claimed_at", "marks"]) && fks === 0, cols);
    const fnsAfter = await fnsNow(), colsAfter = await colsNow(), trigAfter = await trigNow(), polAfter = await polNow();
    const addedFns = Object.keys(fnsAfter).filter((f) => !(f in fnsBefore)), changedFns = Object.keys(fnsBefore).filter((f) => fnsBefore[f] !== fnsAfter[f]);
    const changedCols = Object.keys(colsBefore).filter((k) => colsBefore[k] !== colsAfter[k]), addedTables = [...new Set(Object.keys(colsAfter).filter((k) => !(k in colsBefore)).map((k) => k.split(".")[0]))];
    const addedPol = Object.keys(polAfter).filter((x) => !(x in polBefore)), changedPol = Object.keys(polBefore).filter((x) => polBefore[x] !== polAfter[x]);
    ck(`it is additive: it adds ${addedFns.join(", ")} and the table ${addedTables.join(", ")}, no trigger, and the policies ${addedPol.join(", ")}; each of the ${Object.keys(fnsBefore).length} functions of before, each of the ${Object.keys(colsBefore).length} columns and each of the ${Object.keys(polBefore).length} policies of before is as it was`,
      JSON.stringify(addedFns) === JSON.stringify(["pf_engine_claim(text,uuid)", "pf_engine_last(text)", "pf_engine_mark(text,uuid,jsonb,boolean)", "pf_fill_work(timestamp with time zone)", "pf_order_hold(text,uuid,integer,text,date)"]) && changedFns.length === 0 && changedCols.length === 0 && JSON.stringify(addedTables) === JSON.stringify([BEAT])
      && JSON.stringify(trigAfter) === JSON.stringify(trigBefore) && JSON.stringify(addedPol) === JSON.stringify([`${BEAT}.pf_engine`, ...READ_BY_ENGINE.map((t) => `${t}.pf_engine`)].sort()) && changedPol.length === 0, { addedFns, changedFns, changedCols, addedTables, addedPol, changedPol });
    const pols = await all("select tablename as t, cmd, array_to_string(roles, ',') as r, qual, with_check as w from pg_policies where schemaname = 'public' and policyname = 'pf_engine' order by 1");
    ck(`each of the engine's policies binds the role the policies bind alone and reads the engine's own setting; on the five tables of the books it lets a read through and nothing else, on its own table it lets a row through both ways (${pols.map((p) => `${p.t} ${p.cmd}`).join(", ")})`,
      pols.length === 6 && pols.every((p) => p.r === "monitor_account" && /current_setting\('monitor\.engine'::text, true\) = 'on'::text/.test(p.qual ?? "")) && pols.filter((p) => p.t !== BEAT).every((p) => p.cmd === "SELECT" && p.w === null) && pols.find((p) => p.t === BEAT)?.cmd === "ALL" && /monitor\.engine/.test(pols.find((p) => p.t === BEAT)?.w ?? ""), pols);
    const t = (await one("select pf_selftest() as r")).r, polCount = await count("pg_policies", "schemaname = 'public'");
    ck(`pf_selftest ok after it, its counts read from it and from the one before: ${t.rls} of ${t.tables} tables with row level security (${before.tables} before, one more), a policy for the role on ${t.policies} of them (${polCount} policies in all), ${t.definerOwner} of ${t.functions} functions owned by the role the policies bind (${before.functions} before, five more), ${t.openGrants} privileges held by anon or authenticated, ${t.serviceRoleGrants} by the server's own role, ${t.openFunctions} functions open, ${t.rowsSeen} rows seen as a made-up account`,
      before.ok === true && t.ok === true && t.tables === before.tables + 1 && t.rls === t.tables && t.policies === t.tables && t.functions === before.functions + 5 && t.definerOwner === t.functions && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.sequenceGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && t.rowsThroughPolicies === 0 && before.tables === 11 && before.functions === 26 && polCount === t.tables + 5, { before, t, polCount }); }

  // ---- two accounts' books, as the engine finds them ----
  await db.exec(two);
  const store = sqlStore(rpcOf(db)), engine = sqlEngine(rpcOf(db)), last = sqlEngineLast(rpcOf(db));
  await db.exec("set role service_role");
  for (const a of [X, Y]) await store.consentAgree(a, 1);
  const bx = (await store.create(X, BOOK("request-0101", "Tokyo L/S"), SETTINGS)).id, bxc = (await store.create(X, BOOK("request-0102", "Closed one"), SETTINGS)).id, by = (await store.create(Y, BOOK("request-0101", "Y's book"), SETTINGS)).id;
  await db.exec("reset role");
  const ACC = iso(M(0) + 10);
  await putOrder(db, bx, X, 1, "7203.T", "buy", 1000, 100, ACC);                    // working, part filled below
  await putOrder(db, bx, X, 2, "7203.T", "buy", 200, 100, ACC);                     // filled whole below
  await putOrder(db, bx, X, 3, "6758.T", "buy", 500, 100, ACC, iso(M(4) + 30));    // cancelled, a stored bar after its cancel minute
  await putOrder(db, bx, X, 4, "9984.T", "buy", 500, 100, ACC, iso(M(4) + 30));    // cancelled, no stored bar after it yet
  await putOrder(db, bx, X, 5, "NVDA", "short", 100, 1, ACC);                       // a short, held below
  await putOrder(db, bxc, X, 1, "7203.T", "buy", 300, 100, ACC);                    // in a book that is closed
  await putOrder(db, by, Y, 1, "7203.T", "buy", 300, 100, ACC);                     // the other account's
  await db.query("update pf_portfolios set status = 'closed' where id = $1", [bxc]);
  await db.exec("set role service_role");
  await engine.book(X, bx, [fill(1, 1, 300), fill(2, 1, 200), fill(3, 2, 100)]);
  await db.query("select pf_minbars_put('6758.T', $1, now(), $2::jsonb)", [SRC, JSON.stringify([{ t: M(5), o: 1, h: 1, l: 1, c: 1, v: 1 }])]);
  await db.query("select pf_minbars_put('9984.T', $1, now(), $2::jsonb)", [SRC, JSON.stringify([{ t: M(4), o: 1, h: 1, l: 1, c: 1, v: 1 }])]);
  await db.exec("reset role");

  console.log("\n[the engine's work: every open book's working orders, two accounts, no closed book's]");
  { await db.exec("set role service_role");
    const holdA = await engine.hold(X, bx, 5, "Held: a short fills once its locate and price tests are built.", null), holdB = await engine.hold(X, bx, 5, "Held: a short fills once its locate and price tests are built.", null), holdC = await engine.hold(X, bx, 5, "held: another reason", "2026-11-27");
    const work = await engine.work(iso(M(0))), late = await engine.work(iso(M(2)));
    await db.exec("reset role");
    const books = Object.fromEntries(work.map((b) => [b.id, b])), wx = books[bx], wy = books[by];
    ck(`pf_fill_work hands back the open books with working orders of both accounts (${work.length}: ${work.map((b) => (b.account === X ? "x" : "y")).join(", ")}), and nothing of the closed book (${books[bxc] ? "there" : "not there"})`, work.length === 2 && !!wx && !!wy && wx.account === X && wy.account === Y && !books[bxc] && !JSON.stringify(work).includes("Closed one"), work.map((b) => [b.account, b.id === bxc]));
    const ids = wx.orders.map((o) => o.id), o1 = wx.orders.find((o) => o.id === 1), o4 = wx.orders.find((o) => o.id === 4), o5 = wx.orders.find((o) => o.id === 5);
    ck(`each book's orders still to work (x: ${ids.join(", ")}): the part filled with its shares filled (${o1?.filled}), the cancelled one whose cancel minute no stored bar has passed (4: cancelled ${o4?.cancelled ? "at its time" : "-"}), the held one with its reason (${JSON.stringify(o5?.held?.words)}); not the one filled whole (2), nor the cancelled one a stored bar has passed (3); each as accepted (the rate kept ${o1?.sized?.rate}, the sizing price ${o1?.price?.price}, the lot ${o1?.lot})`,
      JSON.stringify(ids) === "[1,4,5]" && o1.filled === 300 && o1.qty === 1000 && o1.cancelled === null && o1.held === null && o4.filled === 0 && !!o4.cancelled && o5.held.words === "Held: a short fills once its locate and price tests are built." && o5.held.session === null && o1.sized.rate === 12.5 && o1.price.price === 100 && o1.lot === 100 && o1.side === "buy" && o1.symbol === "7203.T" && JSON.stringify(wy.orders.map((o) => o.id)) === "[1]", wx.orders);
    ck(`with its capital (${wx.capital}, the starting NAV) and the rows of the settings A5's blocks read, each with its origin and the day it is in force from (${wx.settings.map((s) => `${s.key} ${s.value}`).join(", ")}; the book's other settings not handed back)`,
      wx.capital === 10000000000 && wx.base === "USD" && JSON.stringify(wx.settings.map((s) => s.key)) === JSON.stringify(["one_long", "one_short", "exit_long", "exit_short"]) && wx.settings.every((s) => s.origin === "creation" && s.effectiveFrom === "2026-11-21") && !JSON.stringify(wx.settings).includes("gross"), wx.settings);
    ck(`and the book's fills from the moment asked in the names it works, the state the engine works from (${wx.fills.map((f) => `order ${f.order} at ${f.t - BASE} s: ${f.qty}`).join("; ")}); from a later moment, the later ones only (${late.find((b) => b.id === bx)?.fills.length})`,
      JSON.stringify(wx.fills.map((f) => [f.order, f.t, f.qty, f.session])) === JSON.stringify([[1, M(1), 300, "2026-11-27"], [2, M(1), 200, "2026-11-27"]]) && late.find((b) => b.id === bx).fills.length === 0 && wy.fills.length === 0, wx.fills);
    const ev = (await all("select kind, by_whom, detail from pf_order_events where portfolio_id = $1 and order_n = 5 order by n", [bx]));
    ck(`one "held" event an order, by the engine, with its words: the first hold adds it (${holdA?.added}), a second of the same reason adds nothing (${holdB?.added}), nor one of another reason (${holdC?.added}, "${holdC?.words}" stands); ${ev.length} events`,
      holdA.added === true && holdB.added === false && holdC.added === false && holdC.words === holdA.words && ev.length === 2 && ev[1].kind === "held" && ev[1].by_whom === "engine" && ev[1].detail.words === holdA.words && !("session" in ev[1].detail), { holdA, holdB, holdC, ev });
    await db.exec("set role service_role");
    const notOpen = [await engine.hold(X, bx, 2, "held: a reason", null), await engine.hold(X, bx, 3, "held: a reason", null)];
    const other = [await engine.hold(Y, bx, 1, "held: a reason", null).then(() => "held", (e) => e.message), await engine.hold(X, bx, 99, "held: a reason", null).then(() => "held", (e) => e.message)];
    const withSession = await engine.hold(Y, by, 1, "held: avg daily volume (60d) not yet known (19 of 20 sessions)", "2026-11-27");
    await db.exec("reset role");
    const said = [await refused(db, "select pf_order_hold($1, $2::uuid, 1, 'held: a reason', null)", [Y, bx]), await refused(db, "select pf_order_hold($1, $2::uuid, 1, '', null)", [X, bx])];
    ck(`an order filled whole or cancelled is not held (${JSON.stringify(notOpen)}); another account's book is refused ("${said[0]}"; the store file in its own words: "${other[0]}"), so is a hold with no reason ("${said[1]}"); a hold may name the session it holds from (${withSession?.session})`,
      notOpen.every((x) => x === null) && /No such paper portfolio in your account/.test(said[0] ?? "") && /a hold names its reason/.test(said[1] ?? "") && other.every((m) => m === ENGINE_UNREACHED) && withSession.added === true && withSession.session === "2026-11-27"
      && (await count("pf_order_events", "kind = 'held'")) === 2, { notOpen, said, other, withSession }); }

  console.log("\n[the claim, the marks, the beat; pf_engine_last hands back when and whether ok]");
  { await db.exec("set role service_role");
    const never = await last(JOB), a1 = await engine.claim(JOB, RUN_A), b1 = await engine.claim(JOB, RUN_B), aMark = await engine.mark(JOB, RUN_A, { "7203.T": M(3), "9984.T": M(2) }, null), bMark = await engine.mark(JOB, RUN_B, { "7203.T": M(9) }, true);
    const back = await engine.mark(JOB, RUN_A, { "7203.T": M(1), NVDA: M(2) }, null), mid = await last(JOB), aEnd = await engine.mark(JOB, RUN_A, {}, true), done = await last(JOB), b2 = await engine.claim(JOB, RUN_B);
    await db.exec("reset role");
    const row = await one(`select marks, claim, ok from ${BEAT} where job = $1`, [JOB]);
    ck(`a run claims the job and gets the marks (${JSON.stringify(a1)}); a second run inside four minutes is refused (${b1}) and writes nothing (${bMark}); the run that holds the claim moves each name's mark forward and never back (7203.T stays ${row.marks["7203.T"] - BASE} s, NVDA added); it ends with ok, and the claim is let go: the next run gets the marks (${JSON.stringify(b2?.marks ? Object.keys(b2.marks) : null)})`,
      JSON.stringify(a1) === JSON.stringify({ marks: {} }) && b1 === null && bMark === false && aMark === true && back === true && aEnd === true && JSON.stringify(b2.marks) === JSON.stringify({ NVDA: M(2), "7203.T": M(3), "9984.T": M(2) }) && row.claim === RUN_B && row.ok === true, { a1, b1, bMark, b2, row });
    ck(`pf_engine_last hands back when the job last ended and whether ok, and nothing else (never ran: ${JSON.stringify(never)}; while a run works: ${JSON.stringify(mid)}; after it: ok ${done.ok}, ${Object.keys(done).join(" and ")})`,
      JSON.stringify(never) === JSON.stringify({ at: null, ok: null }) && JSON.stringify(mid) === JSON.stringify({ at: null, ok: null }) && done.ok === true && Date.now() - Date.parse(done.at) < 600e3 && JSON.stringify(Object.keys(done).sort()) === '["at","ok"]'
      && JSON.stringify(Object.keys((await one("select pf_engine_last($1) as r", [JOB])).r).sort()) === '["at","ok"]', { never, mid, done });
    // a run that dies holds its claim four minutes; one that marks keeps it fresh
    await db.query(`update ${BEAT} set claimed_at = clock_timestamp() - interval '3 minutes 50 seconds' where job = $1`, [JOB]);
    const stillB = await as(db, "service_role", () => engine.claim(JOB, RUN_A));
    await db.query(`update ${BEAT} set claimed_at = clock_timestamp() - interval '4 minutes 10 seconds' where job = $1`, [JOB]);
    const fresh = await as(db, "service_role", () => engine.mark(JOB, RUN_B, {}, null)), afterMark = await as(db, "service_role", () => engine.claim(JOB, RUN_A));
    await db.query(`update ${BEAT} set claimed_at = clock_timestamp() - interval '4 minutes 10 seconds' where job = $1`, [JOB]);
    const taken = await as(db, "service_role", () => engine.claim(JOB, RUN_A)), lateMark = await as(db, "service_role", () => engine.mark(JOB, RUN_B, { "7203.T": M(50) }, false));
    const row2 = await one(`select marks, claim, ok from ${BEAT} where job = $1`, [JOB]);
    ck(`a claim of 3 min 50 s refuses another run (${stillB}); a run that marks keeps its claim fresh (${fresh}, then refused: ${afterMark}); a claim not marked for over four minutes is taken by the next run (${taken ? "taken" : "refused"}), and the run that lost it writes nothing more (${lateMark}; 7203.T's mark stays ${row2.marks["7203.T"] - BASE} s)`,
      stillB === null && fresh === true && afterMark === null && JSON.stringify(taken?.marks) === JSON.stringify(b2.marks) && lateMark === false && row2.claim === RUN_A && row2.marks["7203.T"] === M(3) && row2.ok === true, { stillB, fresh, afterMark, taken, lateMark, row2 });
    const bad = [await as(db, "service_role", () => refused(db, `select pf_engine_mark($1, $2::uuid, '{"lower case": 1}'::jsonb, null)`, [JOB, RUN_A])), await as(db, "service_role", () => refused(db, `select pf_engine_mark($1, $2::uuid, '{"7203.T": "x"}'::jsonb, null)`, [JOB, RUN_A])), await as(db, "service_role", () => refused(db, "select pf_engine_claim('Not A Job', $1::uuid)", [RUN_A])), await as(db, "service_role", () => refused(db, "select pf_engine_claim('pf_fills', null)"))];
    ck("a mark that is not a name and a minute, a job that is no job's name, a run with no id: refused", /a mark is a name and a minute/.test(bad[0] ?? "") && /a mark is a name and a minute/.test(bad[1] ?? "") && /check constraint/.test(bad[2] ?? "") && /a run names itself/.test(bad[3] ?? ""), bad); }

  console.log("\n[who reaches what: the policies' role alone sees no row; anon and authenticated get nothing; the walls' look]");
  { const tables = [...READ_BY_ENGINE, BEAT, "pf_bars_1m"], bare = {}, asProbe = {}, byHand = {};
    for (const tb of tables) {
      await db.exec("begin"); await db.exec("set local role monitor_account"); bare[tb] = await count(tb); await db.query("select set_config('monitor.account', 'selftest.probe@invalid.example', true)"); asProbe[tb] = await count(tb); await db.exec("commit");
      await db.exec("begin"); await db.exec("set local role monitor_account"); await db.query("select set_config('monitor.engine', 'on', true)"); byHand[tb] = await count(tb); await db.exec("commit");
    }
    ck(`the role the policies bind sees no row of any of ${tables.length} tables with no setting (${Object.values(bare).join(" ")}) and as a made-up account (${Object.values(asProbe).join(" ")}); the engine's setting set by hand opens the books' tables and its own to it (${Object.values(byHand).join(" ")}): that role has no login, and of the files' functions only the engine's five set it (the setting set by hand as the server's role is measured below)`,
      Object.values(bare).every((n) => n === 0) && Object.values(asProbe).every((n) => n === 0) && READ_BY_ENGINE.every((tb) => byHand[tb] > 0) && byHand[BEAT] === 1 && byHand.pf_bars_1m === 0, { bare, asProbe, byHand });
    await db.exec("begin"); await db.exec("set local role service_role"); const inTx = (await db.query("select pf_fill_work(now() - interval '1 day') as w, pf_engine_last('pf_fills') as l, pf_selftest() as s, current_setting('monitor.engine', true) as e, current_setting('monitor.minbars', true) as m")).rows[0]; await db.exec("commit");
    const t = (await one("select pf_selftest() as r")).r;
    ck(`each engine function takes its setting back: in one transaction after pf_fill_work and pf_engine_last (${inTx.w.length} books handed back) pf_selftest is ok and sees ${inTx.s.rowsThroughPolicies} rows through the policies alone ("${inTx.e}", "${inTx.m}" left set); as a made-up account it still sees ${t.rowsSeen} rows with orders, fills, a hold and the beat held`,
      inTx.w.length === 2 && inTx.s.ok === true && inTx.s.rowsThroughPolicies === 0 && inTx.s.rowsSeen === 0 && inTx.e === "" && inTx.m === "" && t.ok === true && t.rowsSeen === 0 && t.rowsThroughPolicies === 0, { inTx, t });
    // What the wall does not stop (the second check of P-2.5 epsilon): a session that runs its own SQL, as the server's
    // role on a direct connection, may set the engine's setting by hand with no engine function called. Then every
    // function of the store that runs as the policies' role reads every account's rows through the engine's policy:
    // pf_selftest counts them and says not ok; the account's functions, which name the account in every statement,
    // hand back what they hand back without it; and the engine's functions put back what they found ("on").
    const handSet = async (q, v = []) => { await db.exec("begin"); await db.exec("set local role service_role"); await db.query("select set_config('monitor.engine', 'on', true)"); let r = null, m = null; try { r = (await db.query(q, v)).rows[0]; } catch (e) { m = e.message; } await db.exec("rollback"); return r ?? { refused: m }; };
    const plainAs = async (q, v = []) => { await db.exec("begin"); await db.exec("set local role service_role"); let r = null, m = null; try { r = (await db.query(q, v)).rows[0]; } catch (e) { m = e.message; } await db.exec("rollback"); return r ?? { refused: m }; };
    const hs = (await handSet("select pf_selftest() as s")).s, allRows = (await Promise.all(READ_BY_ENGINE.map((tb) => count(tb)))).reduce((a, b) => a + b, 0) + (await count(BEAT));
    const sumsOn = await handSet("select pf_fill_sums($1, $2::uuid) as r", [X, bx]), sumsOff = await plainAs("select pf_fill_sums($1, $2::uuid) as r", [X, bx]);
    const otherOn = await handSet("select pf_fill_sums($1, $2::uuid) as r", [Y, bx]), otherOff = await plainAs("select pf_fill_sums($1, $2::uuid) as r", [Y, bx]);
    const listOn = await handSet("select pf_fill_list($1, $2::uuid, 1) as r", [Y, bx]);
    const kept = (await handSet("select pf_engine_last('pf_fills') as l, current_setting('monitor.engine', true) as e")).e;
    ck(`what the wall does not stop, measured: the engine's setting set by hand as the server's role, with no engine function called, lets pf_selftest see every account's rows through the policies (${hs.rowsThroughPolicies} of ${allRows}) and say not ok (ok ${hs.ok}); the account's functions hand back the same as without it (one account's sums equal: ${JSON.stringify(sumsOn) === JSON.stringify(sumsOff)}; another account naming that book refused both ways: "${otherOn.refused}"; its fills' list too: "${listOn.refused}"); an engine function puts back the "${kept}" it found`,
      hs.ok === false && hs.rowsThroughPolicies === allRows && allRows > 0 && sumsOn.r != null && JSON.stringify(sumsOn) === JSON.stringify(sumsOff) && /No such paper portfolio in your account/.test(otherOn.refused ?? "") && otherOn.refused === otherOff.refused && /No such paper portfolio in your account/.test(listOn.refused ?? "") && kept === "on", { hs, allRows, sumsOn, sumsOff, otherOn, otherOff, listOn, kept });
    const calls = ["select pf_fill_work(now())", "select pf_order_hold('x@example.com', gen_random_uuid(), 1, 'w', null)", "select pf_engine_claim('pf_fills', gen_random_uuid())", "select pf_engine_mark('pf_fills', gen_random_uuid(), '{}'::jsonb, true)", "select pf_engine_last('pf_fills')"];
    const ways = [`select * from ${BEAT}`, `insert into ${BEAT} (job) values ('x')`, `update ${BEAT} set ok = false`, `delete from ${BEAT}`, `select set_config('monitor.engine', 'on', false); select count(*) from pf_order_log`];
    const got = {};
    for (const role of ["anon", "authenticated", "service_role"]) { got[role] = { fns: 0, rows: 0 }; for (const q of calls) if (/permission denied for function/.test((await as(db, role, () => refused(db, q))) ?? "")) got[role].fns++; for (const q of ways) { let m = null; await db.exec(`set role ${role}`); try { await db.exec(q); } catch (e) { m = e.message; } await db.exec("reset role"); await db.exec("select set_config('monitor.engine', '', false)"); if (/permission denied for table/.test(m ?? "")) got[role].rows++; } }
    ck(`anon and authenticated may call none of the five (${got.anon.fns} and ${got.authenticated.fns} refused) and reach no row of the beat or, with the engine's setting set by hand, of the orders (${got.anon.rows} and ${got.authenticated.rows} of ${ways.length} ways refused); the server's own role may call them (${got.service_role.fns} refused) and reaches no row but through them (${got.service_role.rows} of ${ways.length} refused)`,
      got.anon.fns === 5 && got.authenticated.fns === 5 && got.service_role.fns === 0 && got.anon.rows === ways.length && got.authenticated.rows === ways.length && got.service_role.rows === ways.length, got);
    const me = (await one("select current_user as u")).u;
    await db.exec(`alter function pf_engine_last(text) owner to ${me}`); const half = (await one("select pf_selftest() as r")).r; await db.exec("alter function pf_engine_last(text) owner to monitor_account");
    await db.exec(`drop policy pf_engine on ${BEAT}`); const noPol = (await one("select pf_selftest() as r")).r; await db.exec(SQL); const backOk = (await one("select pf_selftest() as r")).r;
    await db.exec("grant execute on function pf_fill_work(timestamptz) to authenticated"); const open = (await one("select pf_selftest() as r")).r; await db.exec("revoke execute on function pf_fill_work(timestamptz) from authenticated");
    ck(`the walls' look covers the new table and functions: one handed back to its maker (${half.definerOwner} of ${half.functions}: ok ${half.ok}), the beat's policy dropped (on ${noPol.policies} of ${noPol.tables}: ok ${noPol.ok}), the work handed to authenticated (ok ${open.ok}) each make it say not ok; the file applied again puts the policy back (ok ${backOk.ok})`,
      half.ok === false && half.definerOwner === half.functions - 1 && noPol.ok === false && noPol.policies === noPol.tables - 1 && open.ok === false && open.openFunctions === 1 && backOk.ok === true && (await one("select pf_selftest() as r")).r.ok === true, { half, noPol, open, backOk });
    const dbOld = new PGlite(); await dbOld.exec(HOSTED); await dbOld.exec(accounts); await dbOld.exec(STORE); await dbOld.exec(ORDERS); await dbOld.exec(DAILY); await dbOld.exec(MIN); await dbOld.exec(FILL); await dbOld.exec("set role service_role");
    const eo = sqlEngine(rpcOf(dbOld)), saidOld = [await eo.work(iso(M(0))).then(() => "worked", (e) => e.message), await eo.claim(JOB, RUN_A).then(() => "claimed", (e) => e.message), await eo.hold(X, bx, 1, "w", null).then(() => "held", (e) => e.message), await sqlEngineLast(rpcOf(dbOld))(JOB).then(() => "read", (e) => e.message)];
    await dbOld.close();
    ck(`on a database without this file the server's store file says so in its own words ("${saidOld[0]}"), never in the database's`, saidOld.every((m) => m === ENGINE_UNREACHED) && !/pf_|function|schema|relation/.test(saidOld.join(" ")), saidOld);
    await db.query("select pf_delete($1, $2, 'Tokyo L/S')", [X, bx]); await db.query("delete from accounts where email in ($1, $2)", [X, Y]);
    ck(`the books deleted, the beat stays and holds no account (${await count(BEAT)} row); pf_selftest is still ok`, (await count(BEAT)) === 1 && (await count("pf_order_events")) === 0 && (await one("select pf_selftest() as r")).r.ok === true && !JSON.stringify((await one(`select marks from ${BEAT}`)).marks).includes("@"));
  }

  console.log("\n[the routes on a database with this file and on one without it]");
  await db.exec(two);
  { const dbOld = new PGlite();
    await dbOld.exec(HOSTED); await dbOld.exec(accounts); await dbOld.exec(STORE); await dbOld.exec(ORDERS); await dbOld.exec(DAILY); await dbOld.exec(MIN); await dbOld.exec(FILL); await dbOld.exec(two);
    const hol = { TSE: ["2026-09-21", "2026-09-22", "2026-09-23", "2026-10-12", "2026-11-03", "2026-11-23"], NYSE: ["2026-09-07", "2026-11-26"], through: "2027-12-31", since: "2026-01-01", early: { NYSE: { "2026-11-27": 780 } } };
    const clock = new Date("2026-11-24T01:30:00Z");
    const quotes = { "7203.T": { symbol: "7203.T", name: "Toyota Motor", price: 2987, at: "2026-11-24T01:10:00Z", currency: "JPY", exchange: null, quoteType: "EQUITY", source: "Yahoo Finance, unofficial" } };
    async function scenario(shared, d) {
      const route = await import(path.join(shared, "pf", "route.ts")), form = await import(path.join(shared, "pf", "form.ts")), cal = await import(path.join(shared, "pf", "calendar.ts")), st = await import(path.join(shared, "pfstore.ts")), pb = await import(path.join(shared, "pfbars.ts")).catch(() => null);
      const feed = (symbol) => { const ts = [], vol = [];
        for (let t = Date.parse("2016-11-24T00:00:00Z"); t <= Date.parse("2026-11-24T00:00:00Z"); t += 86400e3) { const day = new Date(t).toISOString().slice(0, 10); if (cal.sessionOpens("TSE", day, hol) == null) continue; ts.push(t / 1000); vol.push(day === "2026-11-24" ? 4000000 : 25000000); }
        return Promise.resolve({ symbol, tz: "Asia/Tokyo", timestamp: ts, open: ts.map(() => 2980), high: ts.map(() => 2999), low: ts.map(() => 2970), close: ts.map(() => 2987), volume: vol, prevClose: null, regularMarketPrice: 2987, regularMarketTime: clock.getTime() / 1000 }); };
      const bars = pb && st.sqlBars ? pb.barsReader(st.sqlBars(rpcOf(d)), { read: feed, now: () => clock }) : undefined;
      const deps = { on: true, store: st.sqlStore(rpcOf(d)), now: () => clock, facts: () => Promise.resolve({ rates: { USD: null, JPY: null }, usdjpy: { rate: 158.4, d: "2026-11-20", source: "Yahoo Finance, unofficial" }, holidays: hol }), quotes: (syms) => Promise.resolve(Object.fromEntries(syms.map((s) => [s, quotes[s] ?? null]))), ...(bars ? { bars } : {}) };
      const out = [], call = async (who, action, body, q = {}) => { const r = await route.pfRoute(deps, action, who, body ? "POST" : "GET", (k) => q[k] ?? null, body ?? {}); out.push({ action, status: r.status, body: r.body }); return r; };
      await d.exec("set role service_role");
      try {
        await call(X, "consent_agree", { version: 1 });
        const id = (await call(X, "pf_create", { requestId: "request-0401", start: "ar-ls-jp", name: "Tokyo L/S", values: form.defaultRaw("ar-ls-jp", "USD") })).body.id;
        await call(X, "pf_list"); await call(X, "pf_get", undefined, { id });
        await call(X, "pf_ticket", undefined, { id, s: "7203.T", side: "buy", by: "shares", v: "100400" });
        await call(X, "pf_order", { id, requestId: "ticket-0401", symbol: "7203.T", side: "buy", by: "shares", value: 100400, rate: 12.5 });
        await call(X, "pf_order", { id, requestId: "ticket-0401", symbol: "7203.T", side: "buy", by: "shares", value: 100400, rate: 12.5 });
        await call(X, "pf_orders", undefined, { id }); await call(X, "pf_order", undefined, { id, order: "1" });
        await call(X, "pf_order_cancel", { id, order: 1 }); await call(X, "pf_order", undefined, { id, order: "1" });
        await call(Y, "pf_ticket", undefined, { id, s: "7203.T" });
      } finally { await d.exec("reset role"); }
      return out;
    }
    const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
    const norm = (out) => sorted(JSON.parse(JSON.stringify(out, (k, v) => (k === "at" || k === "asked" || k === "createdAt" || k === "agreedAt" || k === "cancelledAt" ? "(time)" : typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v) ? "(id)" : v))));
    for (const [what, shared] of [["this tree's server", SHARED], ...(process.env.PF_OLD_SHARED ? [[`the server of before (${process.env.PF_OLD_SHARED.replace(/^.*\/([^/]+)\/supabase\/functions\/_shared\/?$/, "$1")})`, process.env.PF_OLD_SHARED]] : [])]) {
      const withFile = await scenario(shared, db), without = await scenario(shared, dbOld);
      await db.query("delete from accounts where email in ($1, $2)", [X, Y]); await dbOld.query("delete from accounts where email in ($1, $2)", [X, Y]); await db.exec(two); await dbOld.exec(two);
      const a = norm(withFile), b = norm(without), diff = a.filter((x, i) => JSON.stringify(x) !== JSON.stringify(b[i])).map((x) => x.action);
      ck(`${what} answers every route on the database with this file as on one without it: ${a.length} calls (the statement, a book, the lists, the ticket, SEND, a second press, ORDERS, an order, Cancel, the other account), statuses ${withFile.map((x) => x.status).join(" ")}, every answer equal`,
        a.length === 12 && a.length === b.length && diff.length === 0 && withFile.slice(0, 11).every((x) => x.status === 200) && withFile[11].status === 404 && withFile[10].body.order.state === "cancelled", { diff, statuses: withFile.map((x) => x.status) });
    }
    await dbOld.close();
  }

  // ---- the same files applied by a role that is not a superuser ----
  for (const [what, attrs, wantOwner] of [["a role that may make roles and is no superuser, as the hosted database's", "createrole", true], ["a role that may not make roles (the store's fallback)", "", false]]) {
    console.log(`\n[applied by ${what}]`);
    const d2 = new PGlite();
    await d2.exec(`create role deployer login ${attrs}; alter schema public owner to deployer; grant all on schema public to deployer;`);
    await d2.exec(HOSTED.replace(/alter default privileges/g, "alter default privileges for role deployer"));
    await d2.exec("set role deployer"); await d2.exec(accounts); await d2.exec(STORE); await d2.exec(ORDERS); await d2.exec(DAILY); await d2.exec(MIN); await d2.exec(FILL);
    const b4 = (await d2.query("select pf_selftest() as r")).rows[0].r;
    let ok = true; try { await d2.exec(SQL); await d2.exec(SQL); } catch (e) { ok = e.message; }
    ck("the change applies, twice, without an error", ok === true, ok);
    await d2.exec(two); await d2.exec("reset role"); await d2.exec("set role service_role");
    const st2 = sqlStore(rpcOf(d2)); for (const a of [X, Y]) await st2.consentAgree(a, 1); const b2x = (await st2.create(X, BOOK("request-0201", "Hosted"), SETTINGS)).id, b2y = (await st2.create(Y, BOOK("request-0201", "Hosted Y"), SETTINGS)).id;
    await d2.exec("reset role"); await d2.exec("set role deployer"); await putOrder(d2, b2x, X, 1, "7203.T", "buy", 1000, 100, ACC); await putOrder(d2, b2y, Y, 1, "NVDA", "buy", 10, 1, ACC); await d2.exec("reset role"); await d2.exec("set role service_role");
    const e2 = sqlEngine(rpcOf(d2)), work = await e2.work(iso(M(0))), c1 = await e2.claim(JOB, RUN_A), c2 = await e2.claim(JOB, RUN_B), m1 = await e2.mark(JOB, RUN_A, { NVDA: M(3) }, true), l2 = await sqlEngineLast(rpcOf(d2))(JOB), h1 = await e2.hold(X, b2x, 1, "held: a reason", null);
    const denied = []; for (const q of [`select count(*) from ${BEAT}`, "select count(*) from pf_order_log"]) denied.push(await refused(d2, q));
    await d2.exec("reset role"); await d2.exec("set role deployer");
    const t = (await d2.query("select pf_selftest() as r")).rows[0].r;
    ck(wantOwner ? `the role the policies bind owns the five new functions too (${t.definerOwner} of ${t.functions}; ${b4.functions} before), with a policy on the new table (on ${t.policies} of ${t.tables}); pf_selftest ok with work held` : `where the store's functions stayed with their maker, so do the new ones (${t.definerOwner} of ${t.functions} handed over) and no policy is made (${t.policies}): never in between; pf_selftest ok`,
      t.ok === true && t.tables === b4.tables + 1 && t.rls === t.tables && t.functions === b4.functions + 5 && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && (wantOwner ? t.definerOwner === t.functions && t.policies === t.tables && t.rowsThroughPolicies === 0 : t.definerOwner === 0 && t.policies === 0 && t.rowsThroughPolicies === null), t);
    ck(`called as the server's own role the five work: two accounts' books (${work.length}), a claim and a second refused (${!!c1}, ${c2}), an end with ok (${m1}, ${l2.ok}), a hold (${h1?.added}); that role still reads no row of the beat or of the orders itself`,
      work.length === 2 && new Set(work.map((b) => b.account)).size === 2 && !!c1 && c2 === null && m1 === true && l2.ok === true && h1.added === true && denied.every((m) => /permission denied/.test(m ?? "")), { work: work.length, c1, c2, m1, l2, h1, denied });
    await d2.close();
  }

  await db.close();
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
