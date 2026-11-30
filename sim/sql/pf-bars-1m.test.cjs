// The paper portfolio's one-minute bars (P-2.4b, 30 Nov 2026; supabase/migrations/20261130000002_pf_bars_1m.sql), on
// PGlite with the migration files themselves: the store's, the orders', the daily bars', then this one. The table holds
// market data only (no column names an account, a portfolio or an order, and no key ties a row to one); no role of the
// API reads or writes it, the server's own included; its three functions are the only door, two answer for the one name
// they are asked for and none lists the names held; a bar is stored once; a plain UPDATE, DELETE or TRUNCATE of it is
// refused to a superuser and to the tables' owner, and a TRUNCATE of the daily bars' table too, from this file on; the
// prune removes the bars whose own minute is over 30 days old; what the walls do not stop is measured too (the owner
// who disables a trigger, a superuser who sets the prune's setting by hand); the walls' own look (pf_selftest, which deploy-server runs after a
// deploy) counts the new table and the three new functions and says ok, with bars held. No function, column or row of
// an earlier file is changed, and the routes answer on a database with this file as on one without it. The file is
// also applied by a role that may make roles but is no superuser (the hosted database's kind), and by one that may
// not (the store's fallback). No request leaves the machine. From sim/sql:  npm test
// To run the routes of an older tree as well (the server of before on the new database):
//   PF_OLD_SHARED=/path/to/that/tree/supabase/functions/_shared node --experimental-strip-types pf-bars-1m.test.cjs
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), MIG = path.join(ROOT, "supabase", "migrations"), SHARED = path.join(ROOT, "supabase", "functions", "_shared");
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail).slice(0, 1500) : "")); } };
const FILE = "20261130000002_pf_bars_1m.sql", read = (f) => (fs.existsSync(path.join(MIG, f)) ? fs.readFileSync(path.join(MIG, f), "utf8") : "");
const STORE = read("20261121000001_pf_store.sql"), ORDERS = read("20261124000002_pf_orders.sql"), DAILY = read("20261130000001_pf_bars.sql"), SQL = read(FILE), accounts = read("20261116000001_accounts.sql");
const X = "x@example.com", Y = "y@example.com", T = "pf_bars_1m", D = "pf_bars_daily", SRC = "Yahoo Finance one-minute bars, unofficial";
const HOSTED = `create role anon; create role authenticated; create role service_role bypassrls;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`;
const two = `insert into accounts (email, pw_hash, pw_salt, pw_iter, status) values ('${X}','h','s',1,'active'), ('${Y}','h','s',1,'active')`;
const refused = async (db, q, v = []) => { try { await db.query(q, v); return null; } catch (e) { return e.message; } };
const as = async (db, role, f) => { await db.exec(`set role ${role}`); try { return await f(); } finally { await db.exec("reset role"); } };
/** The database's functions as the server calls them (supabase-js's rpc): named arguments, json where the function takes it. */
const JSONB = new Set(["p_book", "p_settings", "p_value", "p_order", "p_rows"]), CAST = { p_id: "uuid", p_today: "date", p_effective: "date", p_x: "numeric", p_vol: "numeric", p_version: "int", p_note: "int", p_n: "int", p_from: "date", p_read_at: "timestamptz", "pf_minbars_get.p_from": "timestamptz", p_to: "timestamptz" };
const rpcOf = (db) => async (fn, args) => {
  const keys = Object.keys(args), vals = keys.map((k) => (JSONB.has(k) ? JSON.stringify(args[k]) : args[k]));
  try { const r = await db.query(`select ${fn}(${keys.map((k, i) => `${k} => $${i + 1}::${JSONB.has(k) ? "jsonb" : CAST[`${fn}.${k}`] ?? CAST[k] ?? "text"}`).join(", ")}) as r`, vals); return { data: r.rows[0].r, error: null }; }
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
// Every minute here is counted from the midnight (UTC) three days before the run, so that the prune, which goes by the
// database's own clock, finds the same bars whenever the file is run: DAY + 5 min is "09:05 JST" of that day.
const DAY = Math.floor(Date.now() / 86400e3) * 86400 - 3 * 86400, iso = (sec) => new Date(sec * 1000).toISOString(), M = (k) => DAY + 60 * k;
const min = (k, v, c = 100) => ({ t: M(k), o: c, h: c + 1, l: c - 1, c, v });
const READ = iso(DAY + 7200), READ2 = iso(DAY + 86400 + 7200);

(async () => {
  if (!SQL) { ck(`the migration ${FILE} is there`, false); console.log(`\n✗ ${fail} failed, ${pass} passed\n`); process.exit(1); }
  const { sqlStore, sqlBars, sqlMinBars, MINBARS_UNREACHED } = await import(path.join(SHARED, "pfstore.ts"));
  const db = new PGlite();
  await db.exec(HOSTED); await db.exec(accounts); await db.exec(STORE); await db.exec(ORDERS); await db.exec(DAILY);
  const one = async (q, v = []) => (await db.query(q, v)).rows[0];
  const all = async (q, v = []) => (await db.query(q, v)).rows;
  const count = async (t, where = "true", v = []) => Number((await one(`select count(*) as n from ${t} where ${where}`, v)).n);
  // what an earlier file made, as the catalogue holds it: each function's source, owner and grants; each table's columns; each trigger
  const fnsNow = async () => Object.fromEntries((await all("select p.oid::regprocedure::text as f, md5(p.prosrc) || ' ' || pg_get_userbyid(p.proowner) || ' ' || coalesce(p.proacl::text, '-') || ' ' || p.prosecdef as h from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1")).map((r) => [r.f, r.h]));
  const colsNow = async () => Object.fromEntries((await all("select table_name || '.' || column_name as k, data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '-') as h from information_schema.columns where table_schema = 'public' order by 1")).map((r) => [r.k, r.h]));
  const trigNow = async () => (await all("select c.relname || '.' || t.tgname as x from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and not t.tgisinternal order by 1")).map((r) => r.x);
  await as(db, "service_role", () => db.query("select pf_daybars_put('6501.T', 's', $1::jsonb)", [JSON.stringify([{ d: "2026-11-18", o: 1, h: 2, l: 1, c: 2, v: 1000000 }, { d: "2026-11-19", o: 1, h: 2, l: 1, c: 2, v: 0 }])]));
  const before = (await one("select pf_selftest() as r")).r, fnsBefore = await fnsNow(), colsBefore = await colsNow(), trigBefore = await trigNow(), dailyBefore = await count(D);
  let twice = true; try { await db.exec(SQL); await db.exec(SQL); } catch (e) { twice = e.message; }
  ck("the change applies after the store's, the orders' and the daily bars', and applies again without an error", twice === true, twice);

  console.log("\n[one statement, additive, market data only, nothing granted, and the walls' look that deploy-server runs]");
  { const bare = SQL.replace(/^\s*--[^\n]*\n/gm, "").trim();
    const names = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort();
    ck("the migration is one statement, a single DO block (applied whole or not at all); its name comes right after the daily bars', the newest applied file; and after it no API role holds anything on a table of the store, nor anon or authenticated EXECUTE on a pf_ function",
      /^do \$pf_bars_1m\$\s/.test(bare) && /\bend \$pf_bars_1m\$;$/.test(bare) && bare.split("$pf_bars_1m$").length === 3 && names[names.indexOf("20261130000001_pf_bars.sql") + 1] === FILE && (await held(db)).length === 0, { held: (await held(db)).slice(0, 4), after: names[names.indexOf("20261130000001_pf_bars.sql") + 1] });
    const cols = (await all(`select column_name as c from information_schema.columns where table_schema = 'public' and table_name = '${T}' order by ordinal_position`)).map((r) => r.c);
    const fks = await count("pg_constraint", `conrelid = '${T}'::regclass and contype = 'f'`), refs = await count("pg_constraint", `confrelid = '${T}'::regclass`);
    ck(`its table holds market data only, read from the catalogue: ${cols.join(", ")}; no column names an account, a portfolio or an order, and no key ties a row to one (${fks} foreign keys out, ${refs} in)`,
      JSON.stringify(cols) === JSON.stringify(["symbol", "t", "o", "h", "l", "c", "v", "source", "read_at", "stored_at"]) && !cols.some((c) => /account|portfolio|order|book|email|request/i.test(c)) && fks === 0 && refs === 0, cols);
    const fnsAfter = await fnsNow(), colsAfter = await colsNow(), trigAfter = await trigNow();
    const addedFns = Object.keys(fnsAfter).filter((f) => !(f in fnsBefore)), changedFns = Object.keys(fnsBefore).filter((f) => fnsBefore[f] !== fnsAfter[f]);
    const changedCols = Object.keys(colsBefore).filter((k) => colsBefore[k] !== colsAfter[k]), addedTables = [...new Set(Object.keys(colsAfter).filter((k) => !(k in colsBefore)).map((k) => k.split(".")[0]))], addedTrig = trigAfter.filter((x) => !trigBefore.includes(x)), goneTrig = trigBefore.filter((x) => !trigAfter.includes(x));
    ck(`it is additive: it adds ${addedFns.join(", ")}, the table ${addedTables.join(", ")} and the triggers ${addedTrig.join(", ")}; each of the ${Object.keys(fnsBefore).length} functions of before has the source, the owner and the grants it had, each of the ${Object.keys(colsBefore).length} columns of before is as it was, no trigger is gone, and the ${dailyBefore} daily bars held are untouched`,
      JSON.stringify(addedFns) === JSON.stringify(["pf_minbars_get(text,timestamp with time zone,timestamp with time zone)", "pf_minbars_guard()", "pf_minbars_prune()", "pf_minbars_put(text,text,timestamp with time zone,jsonb)"]) && changedFns.length === 0 && Object.keys(fnsBefore).length >= 22 && changedCols.length === 0 && JSON.stringify(addedTables) === JSON.stringify([T])
      && JSON.stringify(addedTrig) === JSON.stringify(["pf_bars_1m.pf_bars_1m_guard", "pf_bars_1m.pf_bars_1m_whole", "pf_bars_daily.pf_bars_daily_whole"]) && goneTrig.length === 0 && (await count(D)) === dailyBefore && dailyBefore === 2, { addedFns, changedFns, changedCols, addedTables, addedTrig, goneTrig });
    const t = (await one("select pf_selftest() as r")).r;
    ck(`pf_selftest ok after it, its counts read from it and from the one before: ${t.rls} of ${t.tables} tables with row level security (${before.tables} before, one more), ${t.policies} policies for the account role, ${t.definerOwner} of ${t.functions} functions owned by the role the policies bind (${before.functions} before, three more), ${t.openGrants} privileges held by anon or authenticated, ${t.serviceRoleGrants} by the server's own role, ${t.rowsSeen} rows seen as a made-up account`,
      before.ok === true && t.ok === true && t.tables === before.tables + 1 && t.rls === t.tables && t.policies === t.tables && t.functions === before.functions + 3 && t.definerOwner === t.functions && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.sequenceGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && t.rowsThroughPolicies === 0 && before.tables === 9 && before.functions === 20, { before, t });
    const args = (await all("select p.proname as f, pg_get_function_arguments(p.oid) as a, pg_get_function_result(p.oid) as r from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\\_minbars\\_%' and p.prosecdef order by 1")).map((r) => `${r.f}(${r.a}) ${r.r}`);
    ck(`no function lists the names held and none takes an account: two take the one name they answer for, the prune takes nothing and returns nothing (${args.join("; ")})`,
      JSON.stringify(args) === JSON.stringify(["pf_minbars_get(p_symbol text, p_from timestamp with time zone, p_to timestamp with time zone) jsonb", "pf_minbars_prune() void", "pf_minbars_put(p_symbol text, p_source text, p_read_at timestamp with time zone, p_rows jsonb) jsonb"]), args); }

  console.log("\n[stored as fetched: once, never changed; who reaches the rows]");
  const svc = (q, v) => as(db, "service_role", () => one(q, v));
  { const rows = [min(5, 1935000), min(6, 0), { t: M(7), o: null, h: null, l: null, c: null, v: null }];
    const n1 = (await svc("select pf_minbars_put('7203.T', $1, $2::timestamptz, $3::jsonb) as r", [SRC, READ, JSON.stringify(rows)])).r;
    // a second read of the same session gives other figures for the minutes held (PM A's A2: the source's bars of an ended session differ between reads), and one new minute
    const n2 = (await svc("select pf_minbars_put('7203.T', 'another read', $1::timestamptz, $2::jsonb) as r", [READ2, JSON.stringify([min(5, 184200, 555), min(6, 99), min(8, 2000), min(8, 7777)])])).r;
    const n3 = (await svc("select pf_minbars_put('7203.T', 'another read', $1::timestamptz, $2::jsonb) as r", [READ2, JSON.stringify(rows)])).r;
    await svc("select pf_minbars_put('NVDA', $1, $2::timestamptz, $3::jsonb) as r", [SRC, READ, JSON.stringify([min(-570, 187300)])]);
    const kept = await one(`select v, c, source, read_at, stored_at from ${T} where symbol = '7203.T' and t = to_timestamp(${M(5)})`);
    const got = (await svc("select pf_minbars_get('7203.T', $1::timestamptz, $2::timestamptz) as r", [iso(M(6)), iso(M(8))])).r, whole = (await svc("select pf_minbars_get('7203.T', $1::timestamptz, $2::timestamptz) as r", [iso(DAY - 20 * 86400), iso(DAY + 20 * 86400)])).r;
    ck(`a write adds the minutes that are not held and says which (${JSON.stringify(n1)}, then ${JSON.stringify(n2)} of four with one minute given twice, then ${JSON.stringify(n3)}: 0 added); a minute that is held is left as it was, whatever a later read says of it (09:05 JST stays ${kept.v} shares, close ${kept.c}, from "${kept.source}", read ${new Date(kept.read_at).toISOString()}); a zero is kept as zero and a figure the source did not give as none`,
      JSON.stringify(n1) === JSON.stringify(rows.map((b) => b.t)) && JSON.stringify(n2) === JSON.stringify([M(8)]) && JSON.stringify(n3) === "[]" && Number(kept.v) === 1935000 && Number(kept.c) === 100 && kept.source === SRC && new Date(kept.read_at).toISOString() === READ && Date.now() - new Date(kept.stored_at).getTime() < 600e3 && (await count(T, "symbol = '7203.T'")) === 4, { n1, n2, n3, kept });
    ck(`a read answers for the one name over a span, from a moment up to, not including, another, oldest first, each bar with its minute, its five figures, its source and its read's time (${got.length} of ${whole.length} bars; the bars of another name are not in it)`,
      got.length === 2 && JSON.stringify(got.map((b) => [b.t, b.v])) === JSON.stringify([[rows[1].t, 0], [rows[2].t, null]]) && whole.length === 4 && whole[3].v === 2000 && whole.every((b) => Object.keys(b).sort().join() === "at,c,h,l,o,source,t,v") && new Date(whole[0].at).toISOString() === READ && !JSON.stringify(whole).includes("NVDA") && JSON.stringify((await svc("select pf_minbars_get('9984.T', now() - interval '1 year', now() + interval '1 year') as r")).r) === "[]", { got, n: whole.length });
    const bad = [await as(db, "service_role", () => refused(db, `select pf_minbars_put('lower', 's', now(), '[{"t":1795478700,"v":1}]'::jsonb)`)), await as(db, "service_role", () => refused(db, `select pf_minbars_put('6501.T', 's', now(), '[{"t":1795478700,"v":-1}]'::jsonb)`)), await as(db, "service_role", () => refused(db, `select pf_minbars_put('6501.T', 's', now(), '[{"t":1795478737,"v":1}]'::jsonb)`)), await as(db, "service_role", () => refused(db, `select pf_minbars_put('6501.T', 's', null, '[{"t":1795478700,"v":1}]'::jsonb)`))];
    ck("a name that is no symbol, a volume below zero, a moment that is no minute's start, or a bar with no read time is refused by the table", bad.slice(0, 3).every((m) => /check constraint/.test(m ?? "")) && /null value|not-null/.test(bad[3] ?? "") && (await count(T)) === 5, bad);
    // ten ways to the rows, as each role of the API
    const ways = [`select * from ${T}`, `select count(*) from ${T}`, `insert into ${T} (symbol, t, source, read_at) values ('X', date_trunc('minute', now()), 's', now())`, `update ${T} set v = 1`, `delete from ${T}`, `truncate ${T}`, `begin; lock table ${T} in access share mode; commit`,
      `select set_config('monitor.minbars', 'on', false); select count(*) from ${T}`, `select set_config('monitor.minbars', 'on', false); select set_config('monitor.minbars_prune', 'on', false); delete from ${T}`];
    const denied = {}, stats = {};
    for (const role of ["anon", "authenticated", "service_role"]) {
      denied[role] = 0;
      for (const q of ways) { let m = null; await db.exec(`set role ${role}`); try { await db.exec(q); } catch (e) { m = e.message; } await db.exec("rollback").catch(() => undefined); await db.exec("reset role"); await db.exec("select set_config('monitor.minbars', '', false); select set_config('monitor.minbars_prune', '', false)"); if (/permission denied for table pf_bars_1m/.test(m ?? "")) denied[role]++; }
      stats[role] = await as(db, role, async () => Number((await db.query(`select count(*) as n from pg_stats where tablename = '${T}'`)).rows[0].n));
    }
    ck(`anon, authenticated and the server's own role are each refused ${ways.length} ways to the rows (a read, a count, an insert, an update, a delete, a truncate, a lock, and a read and a delete with the functions' own settings set by hand), in words that carry no name and no row ("permission denied for table pf_bars_1m"), and see nothing of it in the planner's statistics; ${await count(T)} rows stand`,
      ["anon", "authenticated", "service_role"].every((r) => denied[r] === ways.length && stats[r] === 0) && (await count(T)) === 5, { denied, stats });
    const called = []; for (const role of ["anon", "authenticated"]) called.push(await as(db, role, () => refused(db, "select pf_minbars_get('7203.T', now() - interval '1 day', now())")), await as(db, role, () => refused(db, `select pf_minbars_put('7203.T', 's', now(), '[]'::jsonb)`)), await as(db, role, () => refused(db, "select pf_minbars_prune()")), await as(db, role, () => refused(db, "select pf_minbars_guard()")));
    ck("anon and authenticated may call none of its functions; the server's role may call the three of the door and not the table's guard", called.length === 8 && called.every((m) => /permission denied for function pf_minbars_/.test(m ?? "")) && /permission denied for function pf_minbars_guard/.test((await as(db, "service_role", () => refused(db, "select pf_minbars_guard()"))) ?? ""), called);
  }

  console.log("\n[a plain UPDATE, DELETE or TRUNCATE refused; the prune removes the bars past 30 days; what the walls do not stop]");
  { const upd = await refused(db, `update ${T} set v = 5 where symbol = '7203.T'`), del = await refused(db, `delete from ${T} where symbol = '7203.T'`), trunc = await refused(db, `truncate ${T}`), truncD = await refused(db, `truncate ${D}`), both = await refused(db, `truncate ${D}, ${T}`), casc = await refused(db, `truncate ${T} cascade`);
    ck(`a stored bar is refused a plain UPDATE and DELETE (as a superuser here: "${upd}"); a TRUNCATE of the table is refused too, and from this file on a TRUNCATE of the daily bars' ("${truncD}"), alone, together or with CASCADE; every row stands (${await count(T)} and ${await count(D)})`,
      /stored as fetched: a row of pf_bars_1m is never changed, and is removed only by the prune of bars over 30 days old/.test(upd ?? "") && /stored as fetched: a row of pf_bars_1m/.test(del ?? "") && /stored as fetched: a row of pf_bars_1m/.test(trunc ?? "") && /stored as fetched: a row of pf_bars_daily is never changed or removed/.test(truncD ?? "") && /stored as fetched/.test(both ?? "") && /stored as fetched/.test(casc ?? "") && (await count(T)) === 5 && (await count(D)) === 2, { upd, del, trunc, truncD, both, casc });
    // the prune: bars by their own minute, 31 days, 30 days and 1 minute, 29 days 23 h 58 min, 29 days and 1 hour old
    const ago = async (iv) => Number((await one(`select extract(epoch from date_trunc('minute', now() - interval '${iv}'))::bigint as t`)).t);
    const t31 = await ago("31 days"), t30 = await ago("30 days 1 minute"), t2958 = await ago("29 days 23 hours 58 minutes"), t29 = await ago("29 days"), t0 = await ago("1 hour");
    await svc("select pf_minbars_put('6758.T', $1, now(), $2::jsonb)", [SRC, JSON.stringify([t31, t30, t2958, t29, t0].map((t, i) => ({ t, o: 1, h: 1, l: 1, c: 1, v: i })))]);
    await svc("select pf_minbars_put('7203.T', $1, now(), $2::jsonb)", [SRC, JSON.stringify([{ t: t31, o: 1, h: 1, l: 1, c: 1, v: 9 }])]);
    const had = await count(T), dHad = await count(D);
    // by hand, with the prune's own setting: a bar inside 30 days is still refused (the trigger reads the row's own minute)
    let byHand = null; try { await db.exec(`begin; select set_config('monitor.minbars_prune', 'on', true); delete from ${T} where symbol = '6758.T' and t = to_timestamp(${t29}); commit;`); } catch (e) { byHand = e.message; } await db.exec("rollback").catch(() => undefined);
    const ret = (await svc("select pf_minbars_prune() as r")).r, left = (await all(`select extract(epoch from t)::bigint as t from ${T} where symbol = '6758.T' order by t`)).map((r) => Number(r.t));
    const again = (await svc("select pf_minbars_prune() as r")).r, afterTwo = await count(T);
    ck(`a run of the prune removes the bars over 30 days old by their own minute and nothing else: of five bars of one name, the two of 31 days and of 30 days and 1 minute are gone and those of 29 days 23 h 58 min, 29 days and one hour stay; another name's bar of 31 days is gone and its bars of this month stay (${had} rows before, ${afterTwo} after); it returns nothing (${JSON.stringify(ret)}), a second run removes nothing; a bar inside 30 days cannot be removed even with the prune's own setting set by hand ("${(byHand ?? "").slice(0, 60)}…"); no daily bar is touched (${await count(D)})`,
      JSON.stringify(left) === JSON.stringify([t2958, t29, t0]) && had === 11 && afterTwo === 8 && (await count(T, "symbol = '7203.T'")) === 4 && (ret === null || ret === "") && (again === null || again === "") && /stored as fetched: a row of pf_bars_1m/.test(byHand ?? "") && (await count(D)) === dHad, { left, want: [t2958, t29, t0], had, afterTwo, ret, byHand });
    const stillNot = await refused(db, `delete from ${T} where symbol = '6758.T'`);
    ck("after a prune the table is as closed as before it: the setting that lets the prune remove a row lasts for its own transaction", /stored as fetched/.test(stillNot ?? "") && (await count(T)) === 8, stillNot);
    // what the walls do not stop (check/P24b vs, [2]): a superuser may set the prune's own setting by hand
    await svc("select pf_minbars_put('9984.T', $1, now(), $2::jsonb)", [SRC, JSON.stringify([{ t: t31, o: 1, h: 1, l: 1, c: 1, v: 1 }])]);
    const su = await count(T); let suDel = null; try { await db.exec(`begin; select set_config('monitor.minbars_prune', 'on', true); delete from ${T} where t < now() - interval '30 days'; commit;`); } catch (e) { suDel = e.message; } await db.exec("rollback").catch(() => undefined);
    ck(`not stopped, and said so: the superuser who sets the prune's own setting by hand removes a bar over 30 days old (${su} rows, then ${await count(T)}; "${suDel}")`, suDel === null && su === 9 && (await count(T)) === 8, { su, suDel });
  }

  console.log("\n[the walls' look with bars held, and the server's store file]");
  { const t = (await one("select pf_selftest() as r")).r;
    const through = await as(db, "monitor_account", async () => ({ bare: await count(T) }));
    await db.exec("begin"); await db.exec("set local role monitor_account"); await db.query("select set_config('monitor.minbars', 'on', true)"); const inside = await count(T); await db.exec("commit");
    await db.exec("begin"); await db.exec("set local role monitor_account"); await db.query("select set_config('monitor.bars', 'on', true)"); const otherFlag = await count(T); await db.exec("commit");
    ck(`with ${await count(T)} bars held pf_selftest is still ok and sees no row through the policies alone (${t.rowsThroughPolicies}): the role the policies bind reads none of them (${through.bare}) outside a transaction in which one of the three functions has said so (${inside} inside one); the daily bars' own setting opens none of them (${otherFlag})`, t.ok === true && t.rowsThroughPolicies === 0 && t.rowsSeen === 0 && through.bare === 0 && inside === 8 && otherFlag === 0, { t, through, inside, otherFlag });
    const me = (await one("select current_user as u")).u;
    await db.exec(`alter function pf_minbars_prune() owner to ${me}`); const half = (await one("select pf_selftest() as r")).r; await db.exec("alter function pf_minbars_prune() owner to monitor_account");
    await db.exec(`drop policy pf_minbars on ${T}`); const noPol = (await one("select pf_selftest() as r")).r; await db.exec(SQL); const back = (await one("select pf_selftest() as r")).r;
    await db.exec(`grant select on ${T} to service_role`); const granted = (await one("select pf_selftest() as r")).r; await db.exec(`revoke select on ${T} from service_role`);
    await db.exec("grant execute on function pf_minbars_prune() to anon"); const open = (await one("select pf_selftest() as r")).r; await db.exec("revoke execute on function pf_minbars_prune() from anon");
    ck(`the walls' look covers the new table and functions: one handed back to its maker (${half.definerOwner} of ${half.functions}: ok ${half.ok}), the policy dropped (${noPol.policies} of ${noPol.tables}: ok ${noPol.ok}), a read of the bars handed to the server's own role (ok ${granted.ok}) or the prune to anon (ok ${open.ok}) each make it say not ok; the file applied again puts the policy back and keeps every row (ok ${back.ok}, ${await count(T)} rows)`,
      half.ok === false && half.definerOwner === half.functions - 1 && noPol.ok === false && noPol.policies === noPol.tables - 1 && granted.ok === false && granted.serviceRoleGrants === 1 && open.ok === false && open.openFunctions === 1 && back.ok === true && back.policies === back.tables && (await one("select pf_selftest() as r")).r.ok === true && (await count(T)) === 8, { half, noPol, granted, open, back });
    // the server's own file (supabase/functions/_shared/pfstore.ts sqlMinBars), as the server's role
    await db.exec("set role service_role");
    const mb = sqlMinBars(rpcOf(db)), t1 = M(1450), R3 = iso(t1 + 123), R4 = iso(t1 + 180);
    const added = await mb.put("9984.T", SRC, R3, [{ t: t1, o: 3025.5, h: 3030, l: 3020, c: 3028, v: 61700 }, { t: t1 + 60, o: null, h: null, l: null, c: null, v: null }]), addedAgain = await mb.put("9984.T", SRC, R4, [{ t: t1, o: 1, h: 1, l: 1, c: 1, v: 1 }]);
    const back2 = await mb.get("9984.T", iso(t1 - 600), iso(t1 + 3000)), pruned = await mb.prune();
    await db.exec("reset role");
    ck(`the server's store file reaches the bars through the three functions: put says the minutes added (${JSON.stringify(added)}, then ${JSON.stringify(addedAgain)}), get hands back each bar as a number or none with its source and read time, prune hands back nothing (${pruned === undefined ? "nothing" : JSON.stringify(pruned)})`,
      JSON.stringify(added) === JSON.stringify([t1, t1 + 60]) && addedAgain.length === 0 && back2.length === 2 && back2[0].t === t1 && back2[0].o === 3025.5 && back2[0].v === 61700 && back2[0].source === SRC && new Date(back2[0].at).toISOString() === R3 && back2[1].v === null && back2[1].o === null && pruned === undefined, { added, addedAgain, back2 });
  }

  console.log("\n[the routes on a database with this file and on one without it]");
  await db.exec(two);
  { const dbOld = new PGlite();
    await dbOld.exec(HOSTED); await dbOld.exec(accounts); await dbOld.exec(STORE); await dbOld.exec(ORDERS); await dbOld.exec(DAILY); await dbOld.exec(two);
    const hol = { TSE: ["2026-09-21", "2026-09-22", "2026-09-23", "2026-10-12", "2026-11-03", "2026-11-23"], NYSE: ["2026-09-07", "2026-11-26"], through: "2027-12-31", since: "2026-01-01", early: { NYSE: { "2026-11-27": 780 } } };
    const clock = new Date("2026-11-24T01:30:00Z");
    const quotes = { "7203.T": { symbol: "7203.T", name: "Toyota Motor", price: 2987, at: "2026-11-24T01:10:00Z", currency: "JPY", exchange: null, quoteType: "EQUITY", source: "Yahoo Finance, unofficial" } };
    async function scenario(shared, d) {
      const route = await import(path.join(shared, "pf", "route.ts")), form = await import(path.join(shared, "pf", "form.ts")), cal = await import(path.join(shared, "pf", "calendar.ts")), st = await import(path.join(shared, "pfstore.ts")), pb = await import(path.join(shared, "pfbars.ts")).catch(() => null);
      const asked = [], feed = (symbol, range) => { asked.push(`${symbol} ${range}`); const ts = [], vol = [];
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
        await call(X, "pf_order", { id, requestId: "ticket-0401", symbol: "7203.T", side: "buy", by: "shares", value: 100400, rate: 12.5 });   // a second press
        await call(X, "pf_orders", undefined, { id }); await call(X, "pf_order", undefined, { id, order: "1" });
        await call(X, "pf_order_cancel", { id, order: 1 }); await call(X, "pf_order", undefined, { id, order: "1" });
        await call(Y, "pf_ticket", undefined, { id, s: "7203.T" });   // another account: no such portfolio
      } finally { await d.exec("reset role"); }
      return { out, asked };
    }
    const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
    const norm = (out) => sorted(JSON.parse(JSON.stringify(out, (k, v) => (k === "at" || k === "asked" || k === "createdAt" || k === "agreedAt" || k === "cancelledAt" ? "(time)" : typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v) ? "(id)" : v))));
    const minBefore = await count(T);
    for (const [what, shared] of [["this tree's server", SHARED], ...(process.env.PF_OLD_SHARED ? [[`the server of before (${process.env.PF_OLD_SHARED.replace(/^.*\/([^/]+)\/supabase\/functions\/_shared\/?$/, "$1")})`, process.env.PF_OLD_SHARED]] : [])]) {
      const withFile = await scenario(shared, db), without = await scenario(shared, dbOld);
      await db.query("delete from accounts where email in ($1, $2)", [X, Y]); await dbOld.query("delete from accounts where email in ($1, $2)", [X, Y]); await db.exec(two); await dbOld.exec(two);
      const a = norm(withFile.out), b = norm(without.out), diff = a.filter((x, i) => JSON.stringify(x) !== JSON.stringify(b[i])).map((x) => x.action);
      ck(`${what} answers every route on the database with this file as on one without it: ${a.length} calls (the statement, a book, the lists, the ticket, SEND, a second press, ORDERS, an order, Cancel, the other account), statuses ${withFile.out.map((x) => x.status).join(" ")}, every answer equal; the source asked the same (${withFile.asked.length} and ${without.asked.length} requests); and it stores no one-minute bar (${(await count(T)) - minBefore} added)`,
        a.length === 12 && a.length === b.length && diff.length === 0 && withFile.out.slice(0, 11).every((x) => x.status === 200) && withFile.out[11].status === 404 && withFile.out[10].body.order.state === "cancelled" && withFile.asked.join() === without.asked.join() && (await count(T)) === minBefore, { diff, statuses: withFile.out.map((x) => x.status), sql: a.find((x, i) => JSON.stringify(x) !== JSON.stringify(b[i])), old: b.find((x, i) => JSON.stringify(x) !== JSON.stringify(a[i])) });
    }
    // this tree's store file on a database without the file: its own words, never the database's
    await dbOld.exec("set role service_role");
    const mbOld = sqlMinBars(rpcOf(dbOld)), said = [await mbOld.prune().then(() => "done", (e) => e.message), await mbOld.get("7203.T", iso(DAY), iso(DAY + 86400)).then(() => "done", (e) => e.message), await mbOld.put("7203.T", SRC, READ, []).then(() => "done", (e) => e.message)];
    await dbOld.exec("reset role");
    ck(`on a database without this file the server's store file says so in its own words ("${said[0]}"), never in the database's: no function's name, no table's`, said.every((m) => m === MINBARS_UNREACHED) && !/pf_|function|schema|relation/.test(said.join(" ")), said);
    await db.query("delete from accounts where email in ($1, $2)", [X, Y]);
    ck("the accounts deleted, their portfolios and orders are gone and every bar stays: nothing in the bars was an account's", (await count("pf_portfolios")) === 0 && (await count("pf_order_log")) === 0 && (await count(T)) === minBefore && (await count(D)) > 2 && (await one("select pf_selftest() as r")).r.ok === true);
    await dbOld.close();
  }

  // ---- the same files applied by a role that is not a superuser ----
  for (const [what, attrs, wantOwner] of [["a role that may make roles and is no superuser, as the hosted database's", "createrole", true], ["a role that may not make roles (the store's fallback)", "", false]]) {
    console.log(`\n[applied by ${what}]`);
    const d2 = new PGlite();
    await d2.exec(`create role deployer login ${attrs}; alter schema public owner to deployer; grant all on schema public to deployer;`);
    await d2.exec(HOSTED.replace(/alter default privileges/g, "alter default privileges for role deployer"));
    await d2.exec("set role deployer"); await d2.exec(accounts); await d2.exec(STORE); await d2.exec(ORDERS); await d2.exec(DAILY);
    const b4 = (await d2.query("select pf_selftest() as r")).rows[0].r;
    let ok = true; try { await d2.exec(SQL); await d2.exec(SQL); } catch (e) { ok = e.message; }
    ck("the change applies, twice, without an error", ok === true, ok);
    await d2.exec("reset role"); await d2.exec("set role service_role");
    const t1 = M(5);
    const put = await refused(d2, "select pf_minbars_put('7203.T', 's', now(), $1::jsonb)", [JSON.stringify([{ t: t1, v: 1 }, { t: t1 + 60, v: 2 }, { t: t1 - 40 * 86400, v: 3 }])]), got = (await d2.query("select pf_minbars_get('7203.T', $1::timestamptz, $2::timestamptz) as r", [iso(t1 + 60), iso(t1 + 86400)])).rows[0].r;
    const pruned = await refused(d2, "select pf_minbars_prune()"), left = (await d2.query("select pf_minbars_get('7203.T', now() - interval '1 year', now() + interval '1 year') as r")).rows[0].r;
    const denied = []; for (const q of [`select count(*) from ${T}`, `delete from ${T}`, `truncate ${T}`]) denied.push(await refused(d2, q));
    await d2.exec("reset role"); await d2.exec("set role deployer");
    const t = (await d2.query("select pf_selftest() as r")).rows[0].r, truncs = [await refused(d2, `update ${T} set v = 5`), await refused(d2, `truncate ${T}`), await refused(d2, `truncate ${D}`), await refused(d2, `delete from ${T}`)];
    ck(wantOwner ? `the role the policies bind owns the three new functions too (${t.definerOwner} of ${t.functions}; ${b4.functions} before), with a policy on the new table (${t.policies} of ${t.tables}); pf_selftest ok with bars held` : `where the store's functions stayed with their maker, so do the new ones (${t.definerOwner} of ${t.functions} handed over) and no policy is made (${t.policies}): never in between; pf_selftest ok with bars held`,
      t.ok === true && t.tables === b4.tables + 1 && t.rls === t.tables && t.functions === b4.functions + 3 && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && (wantOwner ? t.definerOwner === t.functions && t.policies === t.tables && t.rowsThroughPolicies === 0 : t.definerOwner === 0 && t.policies === 0 && t.rowsThroughPolicies === null), t);
    ck("called as the server's own role the three functions store, read and prune a name's bars (the bar of 40 days before is gone, the two of the day stay), and that role still reads, removes or truncates no row of the table itself", put === null && got.length === 1 && Number(got[0].v) === 2 && pruned === null && left.length === 2 && denied.every((m) => /permission denied/.test(m ?? "")), { put, got, pruned, left: left.length, denied });
    ck("the role that applied the files, the tables' owner, is refused a plain UPDATE, a TRUNCATE of either bars table and a DELETE: the triggers this file adds are in force for it", truncs.length === 4 && truncs.every((m) => /stored as fetched/.test(m ?? "")), truncs);
    // what the walls do not stop (check/P24b vs, [2]): the owner of a table may disable its triggers, as on any table
    const n2 = async (tb) => Number((await d2.query(`select count(*) as n from ${tb}`)).rows[0].n);
    const ownHad = await n2(T);
    let own = null; try { await d2.exec(`alter table ${T} disable trigger pf_bars_1m_guard; delete from ${T}; alter table ${T} enable trigger pf_bars_1m_guard;`); await d2.exec(`alter table ${D} disable trigger pf_bars_daily_whole; truncate ${D}; alter table ${D} enable trigger pf_bars_daily_whole;`); } catch (e) { own = e.message; }
    const ownLeft = await n2(T), back = await refused(d2, `truncate ${D}`);
    ck(`not stopped, and said so: the tables' owner who disables a trigger removes rows (${ownHad} rows, then ${ownLeft}) and truncates the daily bars, and the walls stand again once it enables them ("${(back ?? "").slice(0, 40)}…")`, own === null && ownHad > 0 && ownLeft === 0 && /stored as fetched/.test(back ?? ""), { own, ownHad, ownLeft, back });
    await d2.close();
  }

  await db.close();
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
