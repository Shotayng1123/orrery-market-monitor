// The paper portfolio's fills (P-2.5, slice S1; supabase/migrations/20261201000001_pf_fill_log.sql), on PGlite with the
// migration files themselves: the store's, the orders', the daily bars', the one-minute bars', then this one. A fill is
// booked once (the plan's key: portfolio, order, bar time, sequence) and never changed or removed but with its
// portfolio; a fill is whole lots of its order, on a bar after its acceptance minute and not after its cancel, and an
// order's fills never add up to more than its size; booking adds the events "partly filled" and "filled"; another
// account reads none and books none, and the keys refuse a fill for another account's portfolio; the sum by name is the
// sum of the fills (PM A's A8, gap 1); pf_delete and an account's deletion take the fills; the prune of the one-minute
// bars removes no fill and loses nothing a fill used (A2); the walls as the orders' (pf_selftest ok with fills held);
// the server's store file reads them in its own words; the routes answer on a database with this file as on one
// without it. The file is also applied by a role that may make roles but is no superuser (the hosted database's kind),
// and by one that may not (the store's fallback). pf_fill_book is the engine's (PM A's A12): it books only where the
// table pf_engine_beat holds a fresh claim of the run it is handed, names the book by its id and finds the account
// inside (A12, (e)). The engine's own file (20261201000002_pf_engine.sql, which was to make that table) stopped at the deploy
// of 1 Dec 2026 on its own guard, was never applied and is held out of the repository (the engine-hold slice), so on this
// file alone the name pf_engine_beat finds no table of public: a session that makes a temporary one holding the run's
// hash (pf_fill_book's search_path is "public, pg_temp") passed its test, and a service-role session booked a fill and
// its event so. The next file, 20261201000002_pf_fill_book_held.sql, takes the server's role's EXECUTE on pf_fill_book
// as the function's owner, so no role of the API may call it: that session is refused and nothing is written; it changes
// none of pf_selftest's counts, and applies too for a role that may act as the owner without holding its rights (where a
// bare revoke is refused). The booking rules are checked here
// as the database's owner, who is no role of the API, with the claim stood in the same way. No request leaves the
// machine. From sim/sql:  npm test
// To run the routes of an older tree as well (the server of before on the new database):
//   PF_OLD_SHARED=/path/to/that/tree/supabase/functions/_shared node --experimental-strip-types pf-fills.test.cjs
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), MIG = path.join(ROOT, "supabase", "migrations"), SHARED = path.join(ROOT, "supabase", "functions", "_shared");
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail).slice(0, 1500) : "")); } };
const FILE = "20261201000001_pf_fill_log.sql", HELD_FILE = "20261201000002_pf_fill_book_held.sql", read = (f) => (fs.existsSync(path.join(MIG, f)) ? fs.readFileSync(path.join(MIG, f), "utf8") : "");
const STORE = read("20261121000001_pf_store.sql"), ORDERS = read("20261124000002_pf_orders.sql"), DAILY = read("20261130000001_pf_bars.sql"), MIN = read("20261130000002_pf_bars_1m.sql"), SQL = read(FILE), HELD = read(HELD_FILE), accounts = read("20261116000001_accounts.sql");
const X = "x@example.com", Y = "y@example.com", T = "pf_fill_log", SRC = "Yahoo Finance one-minute bars, unofficial";
const HOSTED = `create role anon; create role authenticated; create role service_role bypassrls;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`;
/** A run's token, and its claim stood in: a temporary pf_engine_beat in this session holding the token's hash, fresh for an
 *  hour, readable by whatever role the functions run as. On a database without the engine's file pf_fill_book finds it
 *  through pg_temp (its search_path is "public, pg_temp"); and, with no engine's read policy, it finds the book only
 *  where the session has set the book's account (monitor.account) itself, as the role the policies bind reads it. */
const RUN = "3f2b8c1e-5d4a-4e6f-9a7b-0c1d2e3f4a5b";
const STAND_IN = `create temp table if not exists pf_engine_beat (claim bytea, claimed_at timestamptz); delete from pf_engine_beat;
  insert into pf_engine_beat values (sha256(convert_to('${RUN}', 'UTF8')), clock_timestamp() + interval '1 hour'); grant select on pf_engine_beat to public;`;
const unStand = async (d) => { await d.exec("drop table if exists pg_temp.pf_engine_beat"); await d.exec("select set_config('monitor.account', '', false)"); };
/** pf_fill_book called as the database's owner (no role of the API may call it once the next file is applied), with the
 *  claim and the book's account stood in; hands back the fills added, or throws the database's words */
const bookAs = async (d, id, fills) => { const acc = (await d.query("select account from pf_portfolios where id = $1::uuid", [id])).rows[0]?.account ?? "";
  await d.exec(STAND_IN); await d.query("select set_config('monitor.account', $1, false)", [acc]);
  try { return (await d.query("select pf_fill_book($1::uuid, $2::uuid, $3::jsonb) as r", [RUN, id, JSON.stringify(fills)])).rows[0].r; } finally { await unStand(d); } };
/** the hole the next file holds shut: a session of the server's role makes the stand-in itself, sets the book's account it
 *  names (an e-mail address), and calls pf_fill_book */
const hijack = async (d, id, account, fills) => { await d.exec("set role service_role");
  try { await d.exec(STAND_IN); await d.query("select set_config('monitor.account', $1, false)", [account]); return await d.query("select pf_fill_book($1::uuid, $2::uuid, $3::jsonb) as r", [RUN, id, JSON.stringify(fills)]).then((r) => `booked ${r.rows[0].r.length}`, (e) => e.message); }
  finally { await unStand(d); await d.exec("reset role"); } };
const two = `insert into accounts (email, pw_hash, pw_salt, pw_iter, status) values ('${X}','h','s',1,'active'), ('${Y}','h','s',1,'active')`;
const refused = async (db, q, v = []) => { try { await db.query(q, v); return null; } catch (e) { return e.message; } };
const as = async (db, role, f) => { await db.exec(`set role ${role}`); try { return await f(); } finally { await db.exec("reset role"); } };
const JSONB = new Set(["p_book", "p_settings", "p_value", "p_order", "p_rows", "p_fills"]), CAST = { p_id: "uuid", p_today: "date", p_effective: "date", p_x: "numeric", p_vol: "numeric", p_version: "int", p_note: "int", p_n: "int", p_from: "date", p_run: "uuid" };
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
const NOBOOK = "00000000-0000-4000-8000-0000000000b0";   // a book id no book has
const BOOK = (requestId, name) => ({ requestId, name, kind: "AR", start: "ar-ls-jp", base: "USD", startingNav: 10000000000, fx: null, targetX: 5, targetVol: 5, reference: "MSCI Japan, hedged", blend: null, ladderBase: "guarded", ladder: { cut1: 4, cap1: 50, cut2: 2, cap2: 30, out: 2, cooling: 20, deadline: 1 }, houseMultiple: 1, valuation: "17:00 New York", startedOn: "2026-11-21" });
const SETTINGS = [{ key: "one_long", value: 10, cls: "limit", basis: "default (PM advice: A)" }, { key: "exit_long", value: 5, cls: "limit", basis: "default (PM advice: A)" }];
// Every minute is counted from a minute two hours before the run (BASE), so that the orders, accepted at BASE + 10 s,
// stand before every bar, and the prune, which goes by the database's own clock, finds the same bars whenever it runs
const BASE = Math.floor(Date.now() / 60e3) * 60 - 7200, M = (k) => BASE + 60 * k, iso = (sec) => new Date(sec * 1000).toISOString();
const DAYS = ["2026-11-19", "2026-11-20", "2026-11-24", "2026-11-25", "2026-11-26"];
const fill = (order, k, qty, more = {}) => ({ order, t: M(k), qty, bar: { o: 2980, h: 2990, l: 2975, c: 2985, v: 50000, at: iso(M(k) + 1260), source: SRC }, rate: 20, kept: true, k: 0.8, days: DAYS, counted: 40000, adtv: 1000000, session: "2026-11-27", ...more });
/** An order put in by hand (as the database's owner), so that its acceptance and its cancel stand where the check needs
 *  them; pf_order_place stamps the database's own clock. */
async function putOrder(db, book, account, n, symbol, side, qty, lot, at, cancelAt) {
  await db.query(`insert into pf_order_log (portfolio_id, n, account, request_id, symbol, venue, ccy, lot, side, size_by, size_value, qty, p_size, p_size_at, p_size_source, sized, at)
    values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'shares', $10, $10, 100, $11, 'Yahoo Finance, unofficial', '{"capital": 100000000}'::jsonb, $11)`, [book, n, account, `ticket-${book.slice(0, 8)}-${n}`, symbol, symbol.endsWith(".T") ? "TSE" : "NYSE", symbol.endsWith(".T") ? "JPY" : "USD", lot, side, qty, at]);
  await db.query("insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, at) values ($1, $2, 1, $3, 'accepted', 'account', $4)", [book, n, account, at]);
  if (cancelAt) await db.query("insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, at) values ($1, $2, 2, $3, 'cancelled', 'account', $4)", [book, n, account, cancelAt]);
}

(async () => {
  if (!SQL) { ck(`the migration ${FILE} is there`, false); console.log(`\n✗ ${fail} failed, ${pass} passed\n`); process.exit(1); }
  const { sqlStore, sqlFills, FILLS_UNREACHED } = await import(path.join(SHARED, "pfstore.ts"));
  const { StoreRefusal } = await import(path.join(SHARED, "pf", "types.ts"));
  const db = new PGlite();
  await db.exec(HOSTED); await db.exec(accounts); await db.exec(STORE); await db.exec(ORDERS); await db.exec(DAILY); await db.exec(MIN);
  const one = async (q, v = []) => (await db.query(q, v)).rows[0];
  const all = async (q, v = []) => (await db.query(q, v)).rows;
  const count = async (t, where = "true", v = []) => Number((await one(`select count(*) as n from ${t} where ${where}`, v)).n);
  const fnsNow = async () => Object.fromEntries((await all("select p.oid::regprocedure::text as f, md5(p.prosrc) || ' ' || pg_get_userbyid(p.proowner) || ' ' || coalesce(p.proacl::text, '-') || ' ' || p.prosecdef as h from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1")).map((r) => [r.f, r.h]));
  const colsNow = async () => Object.fromEntries((await all("select table_name || '.' || column_name as k, data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '-') as h from information_schema.columns where table_schema = 'public' order by 1")).map((r) => [r.k, r.h]));
  const trigNow = async () => (await all("select c.relname || '.' || t.tgname as x from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and not t.tgisinternal order by 1")).map((r) => r.x);
  const polNow = async () => (await all("select tablename || '.' || policyname as x from pg_policies where schemaname = 'public' order by 1")).map((r) => r.x);
  const before = (await one("select pf_selftest() as r")).r, fnsBefore = await fnsNow(), colsBefore = await colsNow(), trigBefore = await trigNow(), polBefore = await polNow();
  let twice = true; try { await db.exec(SQL); await db.exec(SQL); } catch (e) { twice = e.message; }
  ck("the change applies after the store's, the orders' and the two bars' files, and applies again without an error", twice === true, twice);
  // the hole on this file alone (the deploy of 1 Dec 2026 applied it and stopped at the engine's file): measured here
  // before the next file, on a book and an order of its own that the check then removes
  await db.exec(two);
  const hb = await as(db, "service_role", async () => { const st = sqlStore(rpcOf(db)); await st.consentAgree(X, 1); return (await st.create(X, BOOK("request-0001", "Hole"), SETTINGS)).id; }).catch(() => null);
  let hole = "no book"; if (hb) { await putOrder(db, hb, X, 1, "7203.T", "buy", 1000, 100, iso(M(0) + 10)); hole = await hijack(db, hb, X, [fill(1, 1, 200)]); }
  const holeFills = await count("pf_fill_log"), holeEvents = hb ? await count("pf_order_events", "portfolio_id = $1 and kind <> 'accepted'", [hb]) : -1;
  await db.query("delete from accounts where email in ($1, $2)", [X, Y]);
  const COUNTS = ["ok", "tables", "rls", "policies", "functions", "definerOwner", "openGrants", "openFunctions", "serviceRoleGrants", "sequenceGrants"], counts = (r) => COUNTS.map((k) => `${k} ${r[k]}`).join(", ");
  const preHeld = (await one("select pf_selftest() as r")).r, fnsPreHeld = await fnsNow(), colsPreHeld = await colsNow(), polPreHeld = await polNow(), trigPreHeld = await trigNow();
  let shut = true; try { await db.exec(HELD); await db.exec(HELD); } catch (e) { shut = e.message; }
  const postHeld = (await one("select pf_selftest() as r")).r, fnsPostHeld = await fnsNow(), heldChanged = Object.keys(fnsPreHeld).filter((f) => fnsPreHeld[f] !== fnsPostHeld[f]);
  const sameShape = JSON.stringify(Object.keys(fnsPreHeld)) === JSON.stringify(Object.keys(fnsPostHeld)) && JSON.stringify(colsPreHeld) === JSON.stringify(await colsNow()) && JSON.stringify(polPreHeld) === JSON.stringify(await polNow()) && JSON.stringify(trigPreHeld) === JSON.stringify(await trigNow());
  ck(`on the fills' file alone a session of the server's role that makes a temporary pf_engine_beat holding its run's hash and sets the book's account books through pf_fill_book (${hole}: ${holeFills} fill, ${holeEvents} event); the next file (${HELD_FILE}) is there and applies after it, twice, without an error`, !!HELD && shut === true && hole === "booked 1" && holeFills === 1 && holeEvents === 1, { shut, hole, holeFills, holeEvents });
  ck(`${HELD_FILE} makes, replaces and removes nothing: the same functions, columns, policies and triggers, and only pf_fill_book's grants change (${heldChanged.join(", ")}); pf_selftest's counts are what they were (${counts(postHeld)})`,
    sameShape && JSON.stringify(heldChanged) === JSON.stringify(["pf_fill_book(uuid,uuid,jsonb)"]) && counts(preHeld) === counts(postHeld) && postHeld.ok === true, { heldChanged, pre: counts(preHeld), post: counts(postHeld) });

  console.log("\n[one statement, additive, the walls as the orders', and the walls' look that deploy-server runs]");
  { const bare = SQL.replace(/^\s*--[^\n]*\n/gm, "").trim(), names = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort(), later = names.filter((f) => f > FILE);
    ck(`the migration is one statement, a single DO block (applied whole or not at all); its name sorts after every migration of before (${names.filter((f) => f < FILE).length} files; after it only this batch's own and files that touch nothing of the store (since L-5, 1 Dec 2026): ${later.join(", ") || "none yet"}); and after it no API role holds anything on a table of the store, nor anon or authenticated EXECUTE on a pf_ function`,
      /^do \$pf_fill_log\$\s/.test(bare) && /\bend \$pf_fill_log\$;$/.test(bare) && bare.split("$pf_fill_log$").length === 3 && later.every((f) => f === HELD_FILE || !/\bpf_/.test(fs.readFileSync(path.join(MIG, f), "utf8"))) && names.includes("20261130000002_pf_bars_1m.sql") && (await held(db)).length === 0, { held: (await held(db)).slice(0, 4), later });
    const cols = (await all(`select column_name as c from information_schema.columns where table_schema = 'public' and table_name = '${T}' order by ordinal_position`)).map((r) => r.c);
    const fks = (await all(`select confrelid::regclass::text as t from pg_constraint where conrelid = '${T}'::regclass and contype = 'f' order by 1`)).map((r) => r.t), refs = await count("pg_constraint", `confrelid = '${T}'::regclass`);
    const costs = ["price", "price_kind", "price_source", "half_spread", "half_spread_basis", "impact", "impact_inputs", "commission", "fees", "fx", "settle_on", "marks"];
    const nullable = (await all(`select column_name as c from information_schema.columns where table_schema = 'public' and table_name = '${T}' and is_nullable = 'YES' order by ordinal_position`)).map((r) => r.c);
    ck(`its table, read from the catalogue: ${cols.join(", ")}; keys to its order and its portfolio only (${fks.join(", ")}), none to a bar; the cost fields empty until the costs step (${costs.length} columns that may be none) and no column holds a mark "costs were not built" (the orchestrator's decision 1)`,
      JSON.stringify(cols) === JSON.stringify(["portfolio_id", "order_n", "t", "seq", "account", "qty", "bar_o", "bar_h", "bar_l", "bar_c", "bar_v", "bar_read_at", "bar_source", "rate", "rate_kept", "k", "k_days", "counted", "adtv", "session", "booked_at", ...costs])
      && JSON.stringify(fks) === JSON.stringify(["pf_order_log", "pf_portfolios"]) && refs === 0 && JSON.stringify(nullable) === JSON.stringify(["bar_o", "bar_h", "bar_l", "bar_c", ...costs]) && !/costs were not built/.test(SQL.replace(/^\s*--.*$/gm, "")), { cols, fks, nullable });
    const pk = (await one(`select pg_get_constraintdef(oid) as d from pg_constraint where conrelid = '${T}'::regclass and contype = 'p'`)).d;
    ck(`unique by the plan's key, the portfolio, the order, the bar's time and a sequence (${pk})`, pk === "PRIMARY KEY (portfolio_id, order_n, t, seq)", pk);
    const fnsAfter = await fnsNow(), colsAfter = await colsNow(), trigAfter = await trigNow(), polAfter = await polNow();
    const addedFns = Object.keys(fnsAfter).filter((f) => !(f in fnsBefore)), changedFns = Object.keys(fnsBefore).filter((f) => fnsBefore[f] !== fnsAfter[f]);
    const changedCols = Object.keys(colsBefore).filter((k) => colsBefore[k] !== colsAfter[k]), addedTables = [...new Set(Object.keys(colsAfter).filter((k) => !(k in colsBefore)).map((k) => k.split(".")[0]))];
    const addedTrig = trigAfter.filter((x) => !trigBefore.includes(x)), goneTrig = trigBefore.filter((x) => !trigAfter.includes(x)), addedPol = polAfter.filter((x) => !polBefore.includes(x)), gonePol = polBefore.filter((x) => !polAfter.includes(x));
    ck(`it is additive: it adds ${addedFns.join(", ")}, the table ${addedTables.join(", ")}, the triggers ${addedTrig.join(", ")} and the policy ${addedPol.join(", ")}; each of the ${Object.keys(fnsBefore).length} functions of before has the source, the owner and the grants it had, each of the ${Object.keys(colsBefore).length} columns of before is as it was, no trigger and no policy is gone`,
      JSON.stringify(addedFns) === JSON.stringify(["pf_fill_book(uuid,uuid,jsonb)", "pf_fill_list(text,uuid,integer)", "pf_fill_sums(text,uuid)"]) && changedFns.length === 0 && Object.keys(fnsBefore).length >= 26 && changedCols.length === 0 && JSON.stringify(addedTables) === JSON.stringify([T])
      && JSON.stringify(addedTrig) === JSON.stringify(["pf_fill_log.pf_fill_log_guard", "pf_fill_log.pf_fill_log_whole"]) && goneTrig.length === 0 && JSON.stringify(addedPol) === JSON.stringify(["pf_fill_log.pf_own"]) && gonePol.length === 0, { addedFns, changedFns, changedCols, addedTables, addedTrig, addedPol });
    const t = (await one("select pf_selftest() as r")).r;
    ck(`pf_selftest ok after it, its counts read from it and from the one before: ${t.rls} of ${t.tables} tables with row level security (${before.tables} before, one more), a policy for the account role on ${t.policies} of them, ${t.definerOwner} of ${t.functions} functions owned by the role the policies bind (${before.functions} before, three more), ${t.openGrants} privileges held by anon or authenticated, ${t.serviceRoleGrants} by the server's own role, ${t.sequenceGrants} on a sequence, ${t.openFunctions} functions open, ${t.rowsSeen} rows seen as a made-up account`,
      before.ok === true && t.ok === true && t.tables === before.tables + 1 && t.rls === t.tables && t.policies === t.tables && t.functions === before.functions + 3 && t.definerOwner === t.functions && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.sequenceGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && t.rowsThroughPolicies === 0 && before.tables === 10 && before.functions === 23, { before, t });
    const args = (await all("select p.proname as f, pg_get_function_arguments(p.oid) as a from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\\_fill\\_%' and p.prosecdef order by 1")).map((r) => `${r.f}(${r.a})`);
    const stmts = SQL.split(/create or replace function /).slice(1).map((b) => b.split(/\nend \$\$;/)[0]);
    const unnamed = stmts.flatMap((b) => b.replace(/^\s*--.*$/gm, "").split(";").filter((s) => /\b(from|into|update)\s+pf_(fill_log|order_log|order_events|portfolios)\b/.test(s) && !/p_account/.test(s)).map((s) => s.trim().slice(0, 80)));
    const finds = /select account into p_account from pf_portfolios where id = p_id;/.test(stmts[0] ?? "") && /b\.claim = sha256\(convert_to\(p_run::text, 'UTF8'\)\) and b\.claimed_at > clock_timestamp\(\) - interval '4 minutes'/.test(stmts[0] ?? "");
    ck(`the two that read take the account first; the one that books takes the engine's run first and finds the account from the book (A12, (a2) and (e): ${finds}); each names the account in every statement that reaches a table (${args.join("; ")}; ${unnamed.length} statements without it)`,
      finds && JSON.stringify(args) === JSON.stringify(["pf_fill_book(p_run uuid, p_id uuid, p_fills jsonb)", "pf_fill_list(p_account text, p_id uuid, p_n integer)", "pf_fill_sums(p_account text, p_id uuid)"]) && stmts.length === 3 && unnamed.length === 0, { args, unnamed }); }

  console.log("\n[booked once, append-only, whole lots, after the acceptance minute and not after the cancel, never over the order's size]");
  await db.exec(two);
  const svc = (q, v) => as(db, "service_role", () => one(q, v));
  const store = sqlStore(rpcOf(db)), fills = sqlFills(rpcOf(db)), engine = { book: (id, f) => bookAs(db, id, f) };   // the booking as the database's owner, the claim stood in
  await db.exec("set role service_role");
  for (const a of [X, Y]) await store.consentAgree(a, 1);
  const bx = (await store.create(X, BOOK("request-0101", "Tokyo L/S"), SETTINGS)).id, bx2 = (await store.create(X, BOOK("request-0102", "Second"), SETTINGS)).id, by = (await store.create(Y, BOOK("request-0101", "Y's book"), SETTINGS)).id;
  await db.exec("reset role");
  const ACC = iso(M(0) + 10);
  await putOrder(db, bx, X, 1, "7203.T", "buy", 1000, 100, ACC);
  await putOrder(db, bx, X, 2, "7203.T", "sell", 500, 100, ACC);
  await putOrder(db, bx, X, 3, "NVDA", "short", 100, 1, ACC);
  await putOrder(db, bx, X, 4, "7203.T", "buy", 1000, 100, ACC, iso(M(5) + 30));   // cancelled at 5 min 30 s
  await putOrder(db, bx, X, 5, "NVDA", "buy", 300, 1, ACC);
  await putOrder(db, bx2, X, 1, "7203.T", "buy", 200, 100, ACC);
  await putOrder(db, by, Y, 1, "7203.T", "buy", 300, 100, ACC);
  { const rd = (f) => as(db, "service_role", f);   // the reads as the server's role, which may still call them
    const a1 = await engine.book(bx, [fill(1, 1, 300), fill(1, 2, 300)]), ev1 = (await rd(() => fills.fills(X, bx, 1))).events;
    const a2 = await engine.book(bx, [fill(1, 1, 300), fill(1, 2, 300)]), ev2 = (await rd(() => fills.fills(X, bx, 1))).events;
    const a3 = await engine.book(bx, [fill(1, 2, 300), fill(1, 3, 400, { k: 1.333, counted: 50000 })]), got = await rd(() => fills.fills(X, bx, 1));
    ck(`a booking adds the fills not held and says which (${JSON.stringify(a1.map((x) => x.t - BASE))}), with one "partly filled" event, by the engine, detail ${JSON.stringify(ev1[1]?.detail)}; the same rows booked twice add nothing (${JSON.stringify(a2)}, ${ev2.length} events as before); one more fill and one held: ${a3.length} added, and the order's fills reach its size: "filled" (${got.events.map((e) => e.kind).join(", ")})`,
      JSON.stringify(a1.map((x) => [x.order, x.t, x.seq])) === JSON.stringify([[1, M(1), 1], [1, M(2), 1]]) && ev1.length === 2 && ev1[1].kind === "partly filled" && ev1[1].by === "engine" && ev1[1].detail.filled === 600 && ev1[1].detail.qty === 1000 && ev1[1].detail.fills === 2
      && a2.length === 0 && ev2.length === 2 && a3.length === 1 && a3[0].t === M(3) && JSON.stringify(got.events.map((e) => e.kind)) === JSON.stringify(["accepted", "partly filled", "filled"]) && got.events[2].detail.filled === 1000 && got.fills.length === 3, { a1, a2, a3, ev: got.events });
    const f0 = got.fills[0], f2 = got.fills[2];
    ck(`a fill hands back what it used of its bar (${JSON.stringify(f0.bar)}), the rate it worked at and whether the order kept one, k with its five dates (${f2.k}, ${f2.days.join(" ")}), the volume counted (${f0.counted}, ${f2.counted}), the session's average and its session (${f0.adtv}, ${f0.session}), when booked; every cost none (${Object.values(f0.costs).filter((v) => v !== null).length} given)`,
      f0.t === M(1) && f0.seq === 1 && f0.qty === 300 && f0.bar.o === 2980 && f0.bar.v === 50000 && f0.bar.source === SRC && new Date(f0.bar.at).toISOString() === iso(M(1) + 1260) && f0.rate === 20 && f0.kept === true && f0.k === 0.8 && f2.k === 1.333 && JSON.stringify(f2.days) === JSON.stringify(DAYS)
      && f0.counted === 40000 && f0.adtv === 1000000 && f0.session === "2026-11-27" && Date.now() - Date.parse(f0.booked) < 600e3 && Object.values(f0.costs).every((v) => v === null) && Object.keys(f0.costs).length === 12, { f0, f2 });
    const n0 = await count(T), e0 = await count("pf_order_events");
    const said = []; for (const f of [[fill(2, 1, 150)], [fill(2, 0, 100)], [fill(4, 6, 100)], [fill(2, 4, 300), fill(2, 5, 300)], [fill(9, 1, 100)], [fill(2, 6, 100), fill(2, 7, 150)]]) said.push(await engine.book(bx, f).then(() => null, (e) => e.message));
    const late = await engine.book(bx, [fill(4, 5, 100)]);
    ck(`refused, and nothing of the call booked: a fill not whole lots of its order ("${said[0]}"), on the acceptance minute ("${said[1]}"), on a bar that starts after the cancel ("${said[2]}"), fills over the order's size ("${said[3]}"), an order the book does not have ("${said[4]}"), a call of a good fill and a bad one ("${said[5]}"); a bar that starts before the cancel, stored later, still fills (${late.length})`,
      /not whole lots/.test(said[0] ?? "") && /does not start after its order's acceptance minute/.test(said[1] ?? "") && /starts after its order's cancel/.test(said[2] ?? "") && /may not add up to more than its size/.test(said[3] ?? "") && /names no order/.test(said[4] ?? "") && /not whole lots/.test(said[5] ?? "")
      && late.length === 1 && (await count(T)) === n0 + 1 && (await count("pf_order_events")) === e0 + 1, { said, late, n: await count(T) });
    const upd = await refused(db, `update ${T} set qty = 1`), del = await refused(db, `delete from ${T} where portfolio_id = $1`, [bx]), trunc = await refused(db, `truncate ${T}`), cascade = await refused(db, "truncate pf_order_log cascade");
    ck(`append-only by the store's own guard, as a superuser here: an update ("${upd}"), a delete ("${del}"), a TRUNCATE of the table or of the orders with CASCADE are refused; every fill stands (${await count(T)})`,
      /append-only: a row of pf_fill_log is never changed/.test(upd ?? "") && /append-only: a row of pf_fill_log goes only with its portfolio/.test(del ?? "") && /append-only/.test(trunc ?? "") && /append-only/.test(cascade ?? "") && (await count(T)) === n0 + 1);
  }

  console.log("\n[another account, the keys, the sums]");
  { await db.exec("set role service_role");
    const other = [null, await fills.fills(Y, bx, 1).then(() => "read", (e) => e), await fills.fillSums(Y, bx).then(() => "read", (e) => e)];
    const ys = await fills.fillSums(Y, by), yl = await fills.fills(Y, by, 1), none = await fills.fills(X, bx, 99);
    await db.exec("reset role");
    const direct = [await engine.book(NOBOOK, [fill(1, 1, 100)]).then(() => null, (e) => e.message), await refused(db, "select pf_fill_list($1, $2::uuid, 1)", [Y, bx]), await refused(db, "select pf_fill_sums($1, $2::uuid)", [Y, bx])];
    const keys = [await refused(db, `insert into ${T} (portfolio_id, order_n, t, account, qty, bar_v, bar_read_at, bar_source, rate, rate_kept, k, k_days, counted, adtv, session) values ($1, 1, to_timestamp($2), $3, 100, 1, now(), 's', 20, true, 1, $4::date[], 1, 1, '2026-11-27')`, [bx, M(9), Y, DAYS]),
      await refused(db, `insert into ${T} (portfolio_id, order_n, t, account, qty, bar_v, bar_read_at, bar_source, rate, rate_kept, k, k_days, counted, adtv, session) values ($1, 2, to_timestamp($2), $3, 100, 1, now(), 's', 20, true, 1, $4::date[], 1, 1, '2026-11-27')`, [by, M(9), Y, DAYS])];
    ck(`a booking names a book that is there or is refused, and another account reads none of a book's fills or sums (${direct.map((m) => `"${m}"`).join(", ")}; the store file: a refusal of ${other[1]?.status} and ${other[2]?.status} in the store's own words), and sees nothing of the first account in its own (${ys.names.length} name, ${yl.fills.length} fills); an order the book does not have reads as none (${none})`,
      /^No such paper portfolio\.$/.test(direct[0] ?? "") && direct.slice(1).every((m) => /No such paper portfolio in your account/.test(m ?? "")) && other[1] instanceof StoreRefusal && other[1].status === 404 && other[2] instanceof StoreRefusal && other[2].status === 404 && /No such paper portfolio/.test(other[1].message)
      && ys.names.length === 1 && ys.names[0].net === 0 && ys.names[0].working.buy === 300 && yl.fills.length === 0 && none === null && !JSON.stringify(ys).includes("NVDA"), { direct, other: other.map(String), ys, yl, none });
    ck(`a fill for another account's portfolio, or naming an order its portfolio does not have, is refused by the keys whoever writes it, a superuser included (${keys.map((m) => `"${(m ?? "").slice(0, 70)}"`).join(", ")})`, keys.every((m) => /foreign key/.test(m ?? "")), keys);
    await engine.book(bx, [fill(2, 4, 200), fill(5, 1, 120, { order: 5 }), fill(5, 2, 30)]);
    await db.query("insert into pf_order_events (portfolio_id, order_n, n, account, kind, by_whom, detail) values ($1, 3, 2, $2, 'held', 'engine', '{\"words\": \"Held: a short fills once its locate and price tests are built.\"}'::jsonb)", [bx, X]);
    await db.exec("set role service_role"); const s = await fills.fillSums(X, bx); await db.exec("reset role");
    const sums = await all(`select o.symbol, o.side, sum(f.qty)::numeric as q from ${T} f join pf_order_log o on o.portfolio_id = f.portfolio_id and o.n = f.order_n where f.portfolio_id = $1 group by 1, 2 order by 1, 2`, [bx]);
    const byName = Object.fromEntries(s.names.map((x) => [x.symbol, x])), sig = (sym) => sums.filter((r) => r.symbol === sym).reduce((a, r) => a + (r.side === "buy" || r.side === "cover" ? 1 : -1) * Number(r.q), 0);
    const toyota = byName["7203.T"], nvda = byName.NVDA, o1 = s.orders.find((o) => o.id === 1), o3 = s.orders.find((o) => o.id === 3);
    ck(`the sums: by name the shares filled by side and their signed sum equal the table's own sum of the fills (7203.T: buy ${toyota.filled.buy}, sell ${toyota.filled.sell}, net ${toyota.net} against ${sig("7203.T")}; NVDA: net ${nvda.net} against ${sig("NVDA")}: A8, gap 1); the open orders' unfilled shares, the working (sell ${toyota.working.sell}, buy ${toyota.working.buy}: the cancelled order not among them) apart from the held (short ${nvda.held.short}); each order's shares filled with its first and last bar (order 1: ${o1.filled}, ${o1.first - BASE} to ${o1.last - BASE} s; order 3: ${o3.filled}, ${o3.first})`,
      toyota.filled.buy === 1100 && toyota.filled.sell === 200 && toyota.net === 900 && toyota.net === sig("7203.T") && nvda.net === 150 && nvda.net === sig("NVDA") && toyota.working.sell === 300 && toyota.working.buy === 0 && nvda.working.buy === 150 && nvda.held.short === 100 && nvda.working.short === 0
      && o1.filled === 1000 && o1.first === M(1) && o1.last === M(3) && o3.filled === 0 && o3.first === null && s.orders.map((o) => o.id).join() === "5,4,3,2,1", { s, sums }); }

  console.log("\n[who reaches the rows; the walls' look with fills held; the prune of the one-minute bars]");
  { const ways = [`select * from ${T}`, `insert into ${T} (portfolio_id, order_n, t, account, qty, bar_v, bar_read_at, bar_source, rate, rate_kept, k, k_days, counted, adtv, session) values (gen_random_uuid(), 1, date_trunc('minute', now()), 'a', 1, 1, now(), 's', 20, true, 1, '{2026-11-19,2026-11-20,2026-11-24,2026-11-25,2026-11-26}', 1, 1, '2026-11-27')`, `update ${T} set qty = 1`, `delete from ${T}`, `truncate ${T}`, `select set_config('monitor.account', '${X}', false); select count(*) from ${T}`];
    const denied = {};
    for (const role of ["anon", "authenticated", "service_role"]) { denied[role] = 0; for (const q of ways) { let m = null; await db.exec(`set role ${role}`); try { await db.exec(q); } catch (e) { m = e.message; } await db.exec("reset role"); await db.exec("select set_config('monitor.account', '', false)"); if (/permission denied for table pf_fill_log/.test(m ?? "")) denied[role]++; } }
    const called = []; for (const role of ["anon", "authenticated"]) called.push(await as(db, role, () => refused(db, `select pf_fill_list('${X}', '${bx}'::uuid, 1)`)), await as(db, role, () => refused(db, `select pf_fill_sums('${X}', '${bx}'::uuid)`)), await as(db, role, () => refused(db, `select pf_fill_book(gen_random_uuid(), '${bx}'::uuid, '[]'::jsonb)`)));
    ck(`anon, authenticated and the server's own role are each refused ${ways.length} ways to the rows ("permission denied for table pf_fill_log"), and anon and authenticated may call none of the three functions`, ["anon", "authenticated", "service_role"].every((r) => denied[r] === ways.length) && called.length === 6 && called.every((m) => /permission denied for function pf_fill_/.test(m ?? "")), { denied, called });
    // the next file: the server's role may no longer call pf_fill_book, and the session that stood in the claim itself books nothing
    const priv = await all("select p.proname as f, has_function_privilege('service_role', p.oid, 'execute') as x from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\\_fill\\_%' order by 1");
    const f0 = await count(T), e0 = await count("pf_order_events"), plain = await as(db, "service_role", () => refused(db, `select pf_fill_book('${RUN}'::uuid, '${bx}'::uuid, '[]'::jsonb)`)), hj = await hijack(db, bx, X, [fill(5, 3, 10)]);
    ck(`after ${HELD_FILE} the server's role may call pf_fill_list and pf_fill_sums and not pf_fill_book (${priv.map((r) => `${r.f} ${r.x}`).join(", ")}): a call is refused ("${plain}"), and so is the session that makes a temporary pf_engine_beat holding its run's hash ("${hj}"); no fill and no event written (${await count(T) - f0}, ${await count("pf_order_events") - e0})`,
      JSON.stringify(priv.map((r) => [r.f, r.x])) === JSON.stringify([["pf_fill_book", false], ["pf_fill_list", true], ["pf_fill_sums", true]]) && /permission denied for function pf_fill_book/.test(plain ?? "") && /permission denied for function pf_fill_book/.test(hj) && (await count(T)) === f0 && (await count("pf_order_events")) === e0, { priv, plain, hj });
    const t = (await one("select pf_selftest() as r")).r;
    await db.exec("begin"); await db.exec("set local role monitor_account"); const bare = await count(T); await db.query("select set_config('monitor.account', $1, true)", [Y]); const asY = await count(T); await db.query("select set_config('monitor.account', $1, true)", [X]); const asX = await count(T); await db.exec("commit");
    ck(`with ${await count(T)} fills held pf_selftest is still ok and sees none of them as a made-up account (${t.rowsSeen}) or through the policies alone (${t.rowsThroughPolicies}); the role the policies bind reads none bare (${bare}), none of the first account's as the second (${asY}), and the first account's own as it (${asX})`,
      t.ok === true && t.rowsSeen === 0 && t.rowsThroughPolicies === 0 && bare === 0 && asY === 0 && asX === (await count(T, "account = $1", [X])) && asX > 0, { t, bare, asY, asX });
    // A2: the prune of the one-minute bars removes no fill and loses nothing a fill used
    const OLD = Math.floor(Date.now() / 60e3) * 60 - 31 * 86400;
    await putOrder(db, bx2, X, 2, "6758.T", "buy", 500, 100, iso(OLD - 600));
    await svc("select pf_minbars_put('6758.T', $1, $2::timestamptz, $3::jsonb) as r", [SRC, iso(OLD + 1260), JSON.stringify([{ t: OLD, o: 3000, h: 3010, l: 2990, c: 3005, v: 70000 }])]);
    await engine.book(bx2, [{ ...fill(2, 0, 200), t: OLD, bar: { o: 3000, h: 3010, l: 2990, c: 3005, v: 70000, at: iso(OLD + 1260), source: SRC } }]); await db.exec("set role service_role"); const beforePrune = (await fills.fills(X, bx2, 2)).fills; await db.exec("reset role");
    const barHad = await count("pf_bars_1m", "symbol = '6758.T'"); await svc("select pf_minbars_prune() as r"); const barLeft = await count("pf_bars_1m", "symbol = '6758.T'");
    await db.exec("set role service_role"); const afterPrune = (await fills.fills(X, bx2, 2)).fills; await db.exec("reset role");
    ck(`the prune of the one-minute bars removes the bar of 31 days (${barHad}, then ${barLeft}) and no fill; the fill keeps all it used of the bar, its minute, five figures, read time and source (${JSON.stringify(afterPrune[0]?.bar)})`,
      barHad === 1 && barLeft === 0 && afterPrune.length === 1 && JSON.stringify(afterPrune) === JSON.stringify(beforePrune) && afterPrune[0].t === OLD && afterPrune[0].bar.c === 3005 && afterPrune[0].bar.v === 70000, { beforePrune, afterPrune });
    // the server's own file on a database without this file: its own words, never the database's
    const dbOld = new PGlite(); await dbOld.exec(HOSTED); await dbOld.exec(accounts); await dbOld.exec(STORE); await dbOld.exec(ORDERS); await dbOld.exec(DAILY); await dbOld.exec(MIN); await dbOld.exec("set role service_role");
    const fo = sqlFills(rpcOf(dbOld)), saidOld = [await fo.fills(X, bx, 1).then(() => "read", (e) => e.message), await fo.fillSums(X, bx).then(() => "read", (e) => e.message)];
    await dbOld.close();
    ck(`on a database without this file the server's store file says so in its own words ("${saidOld[0]}"), never in the database's: no function's name, no table's`, saidOld[0] === FILLS_UNREACHED && saidOld[1] === FILLS_UNREACHED && !/pf_|function|schema|relation/.test(saidOld.join(" ")), saidOld);
    // pf_delete and an account's deletion
    const xHad = await count(T, "portfolio_id = $1", [bx]), x2Had = await count(T, "portfolio_id = $1", [bx2]);
    await db.query("select pf_delete($1, $2, 'Second')", [X, bx2]);
    ck(`pf_delete (the store's own, not replaced) takes a portfolio's fills with it (${x2Had}, then ${await count(T, "portfolio_id = $1", [bx2])}) and no other portfolio's (${xHad} stand)`, x2Had === 1 && (await count(T, "portfolio_id = $1", [bx2])) === 0 && (await count(T, "portfolio_id = $1", [bx])) === xHad);
    await db.query("delete from accounts where email = $1", [X]);
    ck("an account that is deleted takes its fills with it; pf_selftest is still ok", (await count(T)) === 0 && (await count("pf_order_log", "account = $1", [X])) === 0 && (await one("select pf_selftest() as r")).r.ok === true);
    await db.query("delete from accounts where email = $1", [Y]);
  }

  console.log("\n[the routes on a database with this file and on one without it]");
  await db.exec(two);
  { const dbOld = new PGlite();
    await dbOld.exec(HOSTED); await dbOld.exec(accounts); await dbOld.exec(STORE); await dbOld.exec(ORDERS); await dbOld.exec(DAILY); await dbOld.exec(MIN); await dbOld.exec(two);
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
      ck(`${what} answers every route on the database with this file as on one without it: ${a.length} calls (the statement, a book, the lists, the ticket, SEND, a second press, ORDERS, an order, Cancel, the other account), statuses ${withFile.map((x) => x.status).join(" ")}, every answer equal, and no fill written`,
        a.length === 12 && a.length === b.length && diff.length === 0 && withFile.slice(0, 11).every((x) => x.status === 200) && withFile[11].status === 404 && withFile[10].body.order.state === "cancelled" && (await count(T)) === 0, { diff, statuses: withFile.map((x) => x.status) });
    }
    await dbOld.close();
  }

  // ---- the same files applied by a role that is not a superuser ----
  for (const [what, attrs, wantOwner] of [["a role that may make roles and is no superuser, as the hosted database's", "createrole", true], ["a role that may not make roles (the store's fallback)", "", false]]) {
    console.log(`\n[applied by ${what}]`);
    const d2 = new PGlite();
    await d2.exec(`create role deployer login ${attrs}; alter schema public owner to deployer; grant all on schema public to deployer;`);
    await d2.exec(HOSTED.replace(/alter default privileges/g, "alter default privileges for role deployer"));
    await d2.exec("set role deployer"); await d2.exec(accounts); await d2.exec(STORE); await d2.exec(ORDERS); await d2.exec(DAILY); await d2.exec(MIN);
    const b4 = (await d2.query("select pf_selftest() as r")).rows[0].r;
    let ok = true; try { await d2.exec(SQL); await d2.exec(SQL); } catch (e) { ok = e.message; }
    ck("the change applies, twice, without an error", ok === true, ok);
    const t1 = (await d2.query("select pf_selftest() as r")).rows[0].r;
    await d2.exec(two);
    await d2.exec("reset role"); await d2.exec("set role service_role");
    const st2 = sqlStore(rpcOf(d2)); await st2.consentAgree(X, 1); const b2 = (await st2.create(X, BOOK("request-0201", "Hosted"), SETTINGS)).id;
    await d2.exec("reset role"); await d2.exec("set role deployer"); await putOrder(d2, b2, X, 1, "7203.T", "buy", 1000, 100, ACC); await d2.exec("reset role");
    // the hole on the fills' file alone, then the next file applied by the same role, twice
    const hole2 = await hijack(d2, b2, X, [fill(1, 1, 300)]), had = (await d2.query(`select count(*)::int as n from ${T}`)).rows[0].n;
    const preHeld2 = (await d2.query("select pf_selftest() as r")).rows[0].r;
    await d2.exec("set role deployer"); let shut2 = true; try { await d2.exec(HELD); await d2.exec(HELD); } catch (e) { shut2 = e.message; } await d2.exec("reset role");
    const postHeld2 = (await d2.query("select pf_selftest() as r")).rows[0].r;
    const hole2after = await hijack(d2, b2, X, [fill(1, 2, 300)]), svcExec = (await d2.query("select has_function_privilege('service_role', 'pf_fill_book(uuid,uuid,jsonb)', 'execute') as x")).rows[0].x;
    ck(`${HELD_FILE} applied by this role too, twice (${shut2 === true ? "no error" : shut2}): the session of the server's role that booked through a temporary pf_engine_beat before it (${hole2}, ${had} fill) is refused after it ("${hole2after}"); the server's role may not call pf_fill_book (${svcExec})`,
      shut2 === true && hole2 === "booked 1" && had === 1 && /permission denied for function pf_fill_book/.test(hole2after) && svcExec === false && (await d2.query(`select count(*)::int as n from ${T}`)).rows[0].n === 1, { shut2, hole2, had, hole2after, svcExec });
    ck(`and pf_selftest's counts are what they were before it (${counts(postHeld2)})`, counts(preHeld2) === counts(postHeld2) && postHeld2.ok === true, { pre: counts(preHeld2), post: counts(postHeld2) });
    if (wantOwner) {
      // where the role the policies bind owns pf_fill_book, an applier that may act as that role but does not hold its
      // rights is refused a bare revoke; the file takes the grant as the function's owner, so it applies for it too
      const svcMay = async () => (await d2.query("select has_function_privilege('service_role', 'pf_fill_book(uuid,uuid,jsonb)', 'execute') as x")).rows[0].x;
      await d2.exec("create role applier_ni login; grant monitor_account to applier_ni with inherit false, set true;");
      await d2.exec("set role monitor_account; grant execute on function pf_fill_book(uuid, uuid, jsonb) to service_role; reset role;");
      const given = await svcMay();
      await d2.exec("set role applier_ni");
      const bare = await refused(d2, "revoke execute on function pf_fill_book(uuid, uuid, jsonb) from service_role");
      let ni = true; try { await d2.exec(HELD); await d2.exec(HELD); } catch (e) { ni = e.message; }
      const who = (await d2.query("select current_user as u")).rows[0].u;
      await d2.exec("reset role");
      const taken = await svcMay();
      ck(`applied by a role that may act as the functions' owner (monitor_account) without holding its rights: a bare revoke is refused ("${bare}"); the file applies twice (${ni === true ? "no error" : ni}), takes the server's role's EXECUTE given back for this check (${given}, then ${taken}) and leaves the applier as it found it (${who})`,
        /permission denied for function pf_fill_book/.test(bare ?? "") && ni === true && given === true && taken === false && who === "applier_ni", { bare, ni, given, taken, who });
    }
    const added = await bookAs(d2, b2, [fill(1, 3, 300)]), again = await bookAs(d2, b2, [fill(1, 3, 300)]);
    await d2.exec("set role service_role"); const sums = await sqlFills(rpcOf(d2)).fillSums(X, b2);
    const denied = []; for (const q of [`select count(*) from ${T}`, `delete from ${T}`]) denied.push(await refused(d2, q));
    await d2.exec("reset role"); await d2.exec("set role deployer");
    const t = (await d2.query("select pf_selftest() as r")).rows[0].r, guard = [await refused(d2, `update ${T} set qty = 1`), await refused(d2, `delete from ${T}`), await refused(d2, `truncate ${T}`)];
    ck(wantOwner ? `the role the policies bind owns the three new functions too (${t1.definerOwner} of ${t1.functions}; ${b4.functions} before), with a policy on the new table (on ${t1.policies} of ${t1.tables}); pf_selftest ok after it, and with fills held after the next file (${t.definerOwner} of ${t.functions}, ${t.tables} tables, the same counts)` : `where the store's functions stayed with their maker, so do the new ones (${t1.definerOwner} of ${t1.functions} handed over) and no policy is made (${t1.policies}): never in between; pf_selftest ok after it, and with fills held after the next file`,
      t1.ok === true && t1.tables === b4.tables + 1 && t1.rls === t1.tables && t1.functions === b4.functions + 3 && t1.definerOwner === (wantOwner ? t1.functions : 0) && t1.policies === (wantOwner ? t1.tables : 0) && t.ok === true && t.tables === t1.tables && t.functions === t1.functions && t.policies === t1.policies && t.rls === t.tables && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && (wantOwner ? t.definerOwner === t.functions && t.policies === t.tables && t.rowsThroughPolicies === 0 : t.definerOwner === 0 && t.policies === 0 && t.rowsThroughPolicies === null), t);
    ck("booked as the database's owner with the claim stood in, a fill is added once, and the server's own role sums the two fills, and still reads or removes no row of the table itself; the tables' owner is refused an update, a delete and a TRUNCATE by the guard",
      added.length === 1 && again.length === 0 && sums.names[0].net === 600 && denied.every((m) => /permission denied/.test(m ?? "")) && guard.every((m) => /append-only/.test(m ?? "")), { added, again, sums, denied, guard });
    // what the walls do not stop (the check of P-2.4b, V-1): the owner of a table may disable its triggers, as on any table
    let own = null; try { await d2.exec(`alter table ${T} disable trigger pf_fill_log_guard; delete from ${T}; alter table ${T} enable trigger pf_fill_log_guard;`); } catch (e) { own = e.message; }
    ck(`not stopped, and said so: the table's owner who disables the guard removes a fill (${(await d2.query(`select count(*)::int as n from ${T}`)).rows[0].n} left), and the guard stands again once enabled`, own === null && (await d2.query(`select count(*)::int as n from ${T}`)).rows[0].n === 0 && /append-only/.test((await refused(d2, `truncate ${T}`)) ?? ""), own);
    await d2.close();
  }

  await db.close();
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
