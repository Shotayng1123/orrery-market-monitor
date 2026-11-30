// The paper portfolio's session figures (P-2.5 F1, 30 Nov 2026; supabase/migrations/20261130000003_pf_session_facts.sql,
// rewritten in place by PM A's ruling A9), on PGlite with the migration files themselves: the accounts', the store's,
// the orders', the daily bars', the one-minute bars', then this one. The table holds one row an account, a name, a
// session and a kind ("adtv": the account's one average daily volume for the session, PM A's A1 per account by A9; "k":
// the per-bar factor, A2): each account's rows are its own private data, behind the store's walls like every pf_ row.
// Every row carries its account, with a key to accounts, and goes with its account. No role of the API reads or writes
// it, the server's own included; its two functions are the only door, each names the account in every statement and
// answers for the one account, name and session it is asked for; none lists the names held, and none hands back another
// account's row (E-vp's attempts, extended to this table: as anon, authenticated, the server's role and a made-up
// account). A row is written once (a second put of an account's name, session and kind leaves the first figures and hands
// them back) and never changed: the table's own guard refuses a plain UPDATE or DELETE to every role, the tables' owner's
// included, but for the rows of an account that has been deleted; the daily bars' guard refuses a TRUNCATE. What the
// walls do not stop is measured too (the tables' owner who disables a trigger). The walls' own look (pf_selftest, which
// deploy-server runs after a deploy) counts the new table and the two new functions and says ok, with figures held.
// A9's COUNTERFACTUAL, on the database: two runs of one made-up world, the server's own files on a database with this
// file, a source that restates every past daily volume to a tenth in session; in one run X looks at 7203.T and orders
// it, in the other X does neither; Y looks within the reader's ten minutes of X's look (the designer's D11 flag) and
// orders. Y's answers are equal field by field. No function, column or row of an earlier file is changed, and the
// routes answer on a database with this file as on one without it. The file is also applied by a role that may make
// roles but is no superuser (the hosted database's kind), and by one that may not (the store's fallback). No request
// leaves the machine. From sim/sql:  npm test
// To run the routes of an older tree as well (the server of before on the new database):
//   PF_OLD_SHARED=/path/to/that/tree/supabase/functions/_shared node --experimental-strip-types pf-session-facts.test.cjs
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), MIG = path.join(ROOT, "supabase", "migrations"), SHARED = path.join(ROOT, "supabase", "functions", "_shared");
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail).slice(0, 1500) : "")); } };
const FILE = "20261130000003_pf_session_facts.sql", read = (f) => (fs.existsSync(path.join(MIG, f)) ? fs.readFileSync(path.join(MIG, f), "utf8") : "");
const STORE = read("20261121000001_pf_store.sql"), ORDERS = read("20261124000002_pf_orders.sql"), DAILY = read("20261130000001_pf_bars.sql"), MIN = read("20261130000002_pf_bars_1m.sql"), SQL = read(FILE), accounts = read("20261116000001_accounts.sql");
const X = "x@example.com", Y = "y@example.com", NOBODY = "made.up.account@invalid.example", T = "pf_session_facts", D = "pf_bars_daily", SRC = "Yahoo Finance daily bars, unofficial";
const HOSTED = `create role anon; create role authenticated; create role service_role bypassrls;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;`;
const two = `insert into accounts (email, pw_hash, pw_salt, pw_iter, status) values ('${X}','h','s',1,'active'), ('${Y}','h','s',1,'active')`;
const refused = async (db, q, v = []) => { try { await db.query(q, v); return null; } catch (e) { return e.message; } };
const as = async (db, role, f) => { await db.exec(`set role ${role}`); try { return await f(); } finally { await db.exec("reset role"); } };
/** The database's functions as the server calls them (supabase-js's rpc): named arguments, json where the function takes it. */
const JSONB = new Set(["p_book", "p_settings", "p_value", "p_order", "p_rows", "p_figures"]), CAST = { p_id: "uuid", p_today: "date", p_effective: "date", p_x: "numeric", p_vol: "numeric", p_version: "int", p_note: "int", p_n: "int", p_from: "date", p_session: "date", p_read_at: "timestamptz", p_working: "numeric" };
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
// a session's figure as the server's route keeps it (supabase/functions/_shared/pf/adtv.ts FixedFigure): made-up figures
const FIG = { shares: 25000000, sessions: 60, window: 60, zero: 0, gaps: 0, session: "2026-11-25", from: "2026-08-25", to: "2026-11-24", splits: 0, five: [{ d: "2026-11-17", v: 25000000 }, { d: "2026-11-18", v: 25000000 }, { d: "2026-11-19", v: 25000000 }, { d: "2026-11-20", v: 25000000 }, { d: "2026-11-24", v: 25000000 }] };
const READ = "2026-11-25T00:40:12.000Z", READ2 = "2026-11-25T05:00:00.000Z";
const HOL = { TSE: ["2026-09-21", "2026-09-22", "2026-09-23", "2026-10-12", "2026-11-03", "2026-11-23"], NYSE: ["2026-09-07", "2026-11-26"], through: "2027-12-31", since: "2026-01-01", early: { NYSE: { "2026-11-27": 780 } } };

(async () => {
  if (!SQL) { ck(`the migration ${FILE} is there`, false); console.log(`\n✗ ${fail} failed, ${pass} passed\n`); process.exit(1); }
  const { sqlFacts, FACTS_UNREACHED } = await import(path.join(SHARED, "pfstore.ts"));
  const db = new PGlite();
  await db.exec(HOSTED); await db.exec(accounts); await db.exec(STORE); await db.exec(ORDERS); await db.exec(DAILY); await db.exec(MIN);
  const one = async (q, v = []) => (await db.query(q, v)).rows[0];
  const all = async (q, v = []) => (await db.query(q, v)).rows;
  const count = async (t, where = "true", v = []) => Number((await one(`select count(*) as n from ${t} where ${where}`, v)).n);
  const fnsNow = async () => Object.fromEntries((await all("select p.oid::regprocedure::text as f, md5(p.prosrc) || ' ' || pg_get_userbyid(p.proowner) || ' ' || coalesce(p.proacl::text, '-') || ' ' || p.prosecdef as h from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' order by 1")).map((r) => [r.f, r.h]));
  const colsNow = async () => Object.fromEntries((await all("select table_name || '.' || column_name as k, data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '-') as h from information_schema.columns where table_schema = 'public' order by 1")).map((r) => [r.k, r.h]));
  const trigNow = async () => (await all("select c.relname || '.' || t.tgname || ' ' || t.tgfoid::regproc::text as x from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and not t.tgisinternal order by 1")).map((r) => r.x);
  await as(db, "service_role", () => db.query("select pf_daybars_put('6501.T', 's', $1::jsonb)", [JSON.stringify([{ d: "2026-11-18", o: 1, h: 2, l: 1, c: 2, v: 1000000 }])]));
  await as(db, "service_role", () => db.query("select pf_minbars_put('6501.T', 's', now(), $1::jsonb)", [JSON.stringify([{ t: Math.floor(Date.now() / 86400e3) * 86400 - 86400, o: 1, h: 1, l: 1, c: 1, v: 5 }])]));
  const before = (await one("select pf_selftest() as r")).r, fnsBefore = await fnsNow(), colsBefore = await colsNow(), trigBefore = await trigNow(), dailyBefore = await count(D), minBefore = await count("pf_bars_1m");
  let twice = true; try { await db.exec(SQL); await db.exec(SQL); } catch (e) { twice = e.message; }
  ck("the change applies after the accounts', the store's, the orders', the daily bars' and the one-minute bars', and applies again without an error", twice === true, twice);

  console.log("\n[one statement, additive, each row an account's own, nothing granted, and the walls' look that deploy-server runs]");
  { const bare = SQL.replace(/^\s*--[^\n]*\n/gm, "").trim();
    const names = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort();
    ck("the migration is one statement, a single DO block (applied whole or not at all); its name comes right after the one-minute bars', the newest applied file; and after it no API role holds anything on a table of the store, nor anon or authenticated EXECUTE on a pf_ function",
      /^do \$pf_session_facts\$\s/.test(bare) && /\bend \$pf_session_facts\$;$/.test(bare) && bare.split("$pf_session_facts$").length === 3 && names[names.indexOf("20261130000002_pf_bars_1m.sql") + 1] === FILE && (await held(db)).length === 0, { held: (await held(db)).slice(0, 4), after: names[names.indexOf("20261130000002_pf_bars_1m.sql") + 1] });
    const cols = (await all(`select column_name as c from information_schema.columns where table_schema = 'public' and table_name = '${T}' order by ordinal_position`)).map((r) => r.c);
    const fks = (await all(`select pg_get_constraintdef(oid) as d from pg_constraint where conrelid = '${T}'::regclass and contype = 'f'`)).map((r) => r.d), refs = await count("pg_constraint", `confrelid = '${T}'::regclass`);
    const pk = (await one(`select pg_get_constraintdef(oid) as d from pg_constraint where conrelid = '${T}'::regclass and contype = 'p'`)).d;
    ck(`each row carries its account, read from the catalogue: ${cols.join(", ")}; its key is ${pk}; one key out, to the account (${fks.join("; ")}), so a row goes with its account; none in (${refs}); no portfolio and no order in it`,
      JSON.stringify(cols) === JSON.stringify(["account", "symbol", "session", "kind", "figures", "source", "read_at", "stored_at"]) && pk === "PRIMARY KEY (account, symbol, session, kind)" && JSON.stringify(fks) === JSON.stringify(["FOREIGN KEY (account) REFERENCES accounts(email) ON DELETE CASCADE"]) && refs === 0 && !cols.some((c) => /portfolio|order|book|request/i.test(c)), { cols, fks, pk });
    const fnsAfter = await fnsNow(), colsAfter = await colsNow(), trigAfter = await trigNow();
    const addedFns = Object.keys(fnsAfter).filter((f) => !(f in fnsBefore)), changedFns = Object.keys(fnsBefore).filter((f) => fnsBefore[f] !== fnsAfter[f]);
    const changedCols = Object.keys(colsBefore).filter((k) => colsBefore[k] !== colsAfter[k]), addedTables = [...new Set(Object.keys(colsAfter).filter((k) => !(k in colsBefore)).map((k) => k.split(".")[0]))], addedTrig = trigAfter.filter((x) => !trigBefore.includes(x)), goneTrig = trigBefore.filter((x) => !trigAfter.includes(x));
    ck(`it is additive: it adds ${addedFns.join(", ")}, the table ${addedTables.join(", ")} and the triggers ${addedTrig.join(", ")} (the TRUNCATE one the daily bars' own guard, used and not replaced); each of the ${Object.keys(fnsBefore).length} functions of before has the source, the owner and the grants it had, each of the ${Object.keys(colsBefore).length} columns of before is as it was, no trigger is gone, and the ${dailyBefore} daily and ${minBefore} one-minute bars held are untouched`,
      JSON.stringify(addedFns) === JSON.stringify(["pf_facts_guard()", "pf_sessfact_get(text,text,date)", "pf_sessfact_put(text,text,date,text,jsonb,timestamp with time zone,text)"]) && changedFns.length === 0 && Object.keys(fnsBefore).length >= 26 && changedCols.length === 0 && JSON.stringify(addedTables) === JSON.stringify([T])
      && JSON.stringify(addedTrig) === JSON.stringify([`${T}.pf_session_facts_guard pf_facts_guard`, `${T}.pf_session_facts_whole pf_bars_guard`]) && goneTrig.length === 0 && (await count(D)) === dailyBefore && (await count("pf_bars_1m")) === minBefore && dailyBefore === 1 && minBefore === 1, { addedFns, changedFns, changedCols, addedTables, addedTrig, goneTrig });
    const t = (await one("select pf_selftest() as r")).r;
    ck(`pf_selftest ok after it, its counts read from it and from the one before: ${t.rls} of ${t.tables} tables with row level security (${before.tables} before, one more), ${t.policies} policies for the account role, ${t.definerOwner} of ${t.functions} functions owned by the role the policies bind (${before.functions} before, two more: the guard runs as its caller and is not one of them), ${t.openGrants} privileges held by anon or authenticated, ${t.serviceRoleGrants} by the server's own role, ${t.rowsSeen} rows seen as a made-up account`,
      before.ok === true && t.ok === true && t.tables === before.tables + 1 && t.rls === t.tables && t.policies === t.tables && t.functions === before.functions + 2 && t.definerOwner === t.functions && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.sequenceGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && t.rowsThroughPolicies === 0 && before.tables === 10 && before.functions === 23 && t.tables === 11 && t.functions === 25, { before, t });
    const args = (await all("select p.proname as f, pg_get_function_arguments(p.oid) as a, pg_get_function_result(p.oid) as r from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'pf\\_sessfact\\_%' order by 1")).map((r) => `${r.f}(${r.a}) ${r.r}`);
    ck(`no function lists the names held: each takes the account, then the one name and session it answers for (${args.join("; ")})`,
      JSON.stringify(args) === JSON.stringify(["pf_sessfact_get(p_account text, p_symbol text, p_session date) jsonb", "pf_sessfact_put(p_account text, p_symbol text, p_session date, p_kind text, p_figures jsonb, p_read_at timestamp with time zone, p_source text) jsonb"]), args);
    const guardX = await all("select r from unnest(array['public','anon','authenticated','service_role']) r where case when r = 'public' or exists (select 1 from pg_roles where rolname = r) then has_function_privilege(r, 'pf_facts_guard()', 'execute') else false end").catch(() => [{ r: "(no guard pf_facts_guard)" }]);
    ck(`the guard is executable by no role of the API (${guardX.map((r) => r.r).join(", ") || "none"})`, guardX.length === 0, guardX);
    const pruners = (await all(`select p.proname as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.prosrc ~* 'delete\\s+from\\s+(public\\.)?${T}|truncate[^;]*${T}'`)).map((r) => r.f);
    ck(`nothing prunes it (an order's audit trail): no function of the database removes a row of it (${pruners.length}), and the one-minute bars' prune leaves every figure`, pruners.length === 0, pruners); }

  console.log("\n[written once, never changed; each account's rows its own; who reaches them]");
  await db.exec(two);
  const svc = (q, v) => as(db, "service_role", () => one(q, v));
  const put = (who, sym, session, kind, fig, at, src = SRC) => svc("select pf_sessfact_put($1, $2, $3::date, $4, $5::jsonb, $6::timestamptz, $7) as r", [who, sym, session, kind, JSON.stringify(fig), at, src]).then((x) => x.r);
  const get = (who, sym, session) => svc("select pf_sessfact_get($1, $2, $3::date) as r", [who, sym, session]).then((x) => x.r);
  try { const first = await put(X, "7203.T", "2026-11-25", "adtv", FIG, READ);
    // a later read in the session, its source having restated the past volumes: the figure that stands is handed back
    const second = await put(X, "7203.T", "2026-11-25", "adtv", { ...FIG, shares: 2500000 }, READ2, "another read");
    // another account's first read in the session, after the source restated: a figure of its own (A9)
    const yFirst = await put(Y, "7203.T", "2026-11-25", "adtv", { ...FIG, shares: 2500000 }, READ2);
    const k = await put(X, "7203.T", "2026-11-25", "k", { k: 1.333, days: FIG.five.map((b) => b.d) }, READ2);
    await put(X, "7203.T", "2026-11-26", "adtv", { ...FIG, session: "2026-11-26", shares: 24000000 }, "2026-11-26T00:40:00Z");
    await put(X, "NVDA", "2026-11-25", "adtv", { ...FIG, shares: 187300000 }, "2026-11-25T14:40:00Z");
    const got = await get(X, "7203.T", "2026-11-25"), gotY = await get(Y, "7203.T", "2026-11-25"), none = await get(X, "9984.T", "2026-11-25"), nobody = await get(NOBODY, "7203.T", "2026-11-25"), kept = await one(`select figures, read_at, source, stored_at from ${T} where account = $1 and symbol = '7203.T' and session = '2026-11-25' and kind = 'adtv'`, [X]);
    ck(`a put stores the account's figure for the session once and hands back the row that stands: X's first (${first?.figures?.shares} sh, read ${first?.at}), then a second put of X's session with other figures leaves the first and hands it back (${second?.figures?.shares} sh, "${second?.source}"); Y's first put of the same name and session stores Y's own figure (${yFirst?.figures?.shares} sh, read ${yFirst?.at}): two accounts, two figures, each of the read it came from; X's row is as first written (${kept.figures.shares}, ${new Date(kept.read_at).toISOString()}, "${kept.source}")`,
      first?.kind === "adtv" && first.figures.shares === 25000000 && new Date(first.at).toISOString() === READ && first.source === SRC && JSON.stringify(second) === JSON.stringify(first) && yFirst?.figures?.shares === 2500000 && new Date(yFirst.at).toISOString() === READ2 && kept.figures.shares === 25000000 && new Date(kept.read_at).toISOString() === READ && kept.source === SRC && Date.now() - new Date(kept.stored_at).getTime() < 600e3 && k?.kind === "k" && (await count(T)) === 5, { first, second, yFirst, kept });
    ck(`a get answers for the one account, name and session it is asked for, every kind, by kind, each with its figures, read time and source (X: ${got.length} rows, ${got.map((r) => `${r.kind} ${r.figures.shares ?? r.figures.k}`).join(", ")}; Y: ${gotY.length}, ${gotY[0]?.figures?.shares}); the next session's figure and another name's are not in it; a name with none and an account with none hand back an empty list (${JSON.stringify(none)}, ${JSON.stringify(nobody)}); no answer carries an account`,
      got.length === 2 && got[0].kind === "adtv" && got[1].kind === "k" && got[0].figures.shares === 25000000 && gotY.length === 1 && gotY[0].figures.shares === 2500000 && got.every((r) => Object.keys(r).sort().join() === "at,figures,kind,source") && !JSON.stringify([got, gotY]).includes("NVDA") && !JSON.stringify([got, gotY]).includes("24000000") && !JSON.stringify([got, gotY, first, yFirst]).includes("@") && JSON.stringify(none) === "[]" && JSON.stringify(nobody) === "[]", { got, gotY });
    const bad = [await refused(db, "set role service_role; select pf_sessfact_put($1, 'lower', '2026-11-25', 'adtv', '{}'::jsonb, now(), 's')".split("; ")[1], [X]).catch(() => null)];
    const tries = [[X, "lower", "adtv", "{}", "s", "now()"], [X, "6501.T", "mark", "{}", "s", "now()"], [X, "6501.T", "adtv", "[1]", "s", "now()"], [X, "6501.T", "adtv", "{}", "", "now()"], [X, "6501.T", "adtv", "{}", "s", "null"], [NOBODY, "6501.T", "adtv", "{}", "s", "now()"]];
    bad.length = 0; for (const [who, sym, kind, fig, src, at] of tries) bad.push(await as(db, "service_role", () => refused(db, `select pf_sessfact_put($1, $2, '2026-11-25', $3, $4::jsonb, ${at}, $5)`, [who, sym, kind, fig, src])));
    ck("a name that is no symbol, a kind other than adtv and k, figures that are not an object, an empty source, a row with no read time, or an account that does not exist is refused by the table", bad.slice(0, 4).every((m) => /check constraint/.test(m ?? "")) && /null value|not-null/.test(bad[4] ?? "") && /foreign key/.test(bad[5] ?? "") && (await count(T)) === 5, bad);
    // ten ways to the rows, as each role of the API
    const ways = [`select * from ${T}`, `select count(*) from ${T}`, `insert into ${T} (account, symbol, session, kind, figures, source, read_at) values ('${X}', 'X', current_date, 'adtv', '{}', 's', now())`, `update ${T} set source = 'x'`, `delete from ${T}`, `truncate ${T}`, `begin; lock table ${T} in access share mode; commit`,
      `select set_config('monitor.account', '${X}', false); select count(*) from ${T}`, `select set_config('monitor.account', '${X}', false); delete from ${T}`, `select * from ${T} where account = '${X}'`];
    const denied = {}, stats = {};
    for (const role of ["anon", "authenticated", "service_role"]) {
      denied[role] = 0;
      for (const q of ways) { let m = null; await db.exec(`set role ${role}`); try { await db.exec(q); } catch (e) { m = e.message; } await db.exec("rollback").catch(() => undefined); await db.exec("reset role"); await db.exec("select set_config('monitor.account', '', false)"); if (/permission denied for table pf_session_facts/.test(m ?? "")) denied[role]++; }
      stats[role] = await as(db, role, async () => Number((await db.query(`select count(*) as n from pg_stats where tablename = '${T}'`)).rows[0].n));
    }
    ck(`anon, authenticated and the server's own role are each refused ${ways.length} ways to the rows (a read, a count, an insert, an update, a delete, a truncate, a lock, a read and a delete with an account set by hand, one account's rows), in words that carry no name and no row ("permission denied for table pf_session_facts"), and see nothing of it in the planner's statistics; ${await count(T)} rows stand`,
      ["anon", "authenticated", "service_role"].every((r) => denied[r] === ways.length && stats[r] === 0) && (await count(T)) === 5, { denied, stats });
    const called = []; for (const role of ["anon", "authenticated"]) called.push(await as(db, role, () => refused(db, "select pf_sessfact_get($1, '7203.T', '2026-11-25')", [X])), await as(db, role, () => refused(db, `select pf_sessfact_put($1, '7203.T', '2026-11-27', 'adtv', '{}'::jsonb, now(), 's')`, [X])));
    ck("anon and authenticated may call neither of its functions; the server's role calls the two of the door (above)", called.length === 4 && called.every((m) => /permission denied for function pf_sessfact_/.test(m ?? "")) && (await count(T)) === 5, called);  } catch (e) { ck("the section ran to its end (on a tree whose functions are of another form it stops here)", false, e.message); }


  console.log("\n[E-vp's attempts, extended to the figures: no function hands back another account's row]");
  try { // as the account role the policies bind, for a made-up account and for Y: X's rows through every door
    const asAccount = async (who, f) => { await db.exec("begin"); await db.exec("set local role monitor_account"); await db.query("select set_config('monitor.account', $1, true)", [who]); try { return await f(); } finally { await db.exec("commit"); } };
    const seen = [];
    for (const who of [NOBODY, Y]) {
      seen.push([`${who === Y ? "Y" : "a made-up account"}: the table through its policy, any account but its own`, await asAccount(who, () => count(T, "account <> $1", [who]))]);
      seen.push([`${who === Y ? "Y" : "a made-up account"}: the table, X's rows by name`, await asAccount(who, () => count(T, "account = $1", [X]))]);
      seen.push([`${who === Y ? "Y" : "a made-up account"}: its own get`, await asAccount(who, async () => (await one("select pf_sessfact_get($1, '7203.T', '2026-11-25') as r", [who])).r.filter((r) => r.figures.shares === 25000000).length)]);
      seen.push([`${who === Y ? "Y" : "a made-up account"}: a put of X's name and session hands back its own row, never X's`, await asAccount(who, async () => { const r = (await one("select pf_sessfact_put($1, '7203.T', '2026-11-25', 'adtv', '{\"shares\": 7}'::jsonb, now(), 's') as r", [who]).catch(() => ({ r: null }))).r; return r && r.figures.shares === 25000000 ? 1 : 0; })]);
    }
    // the server's role: the door answers for the account it names, and no other; with an account whose rows are none
    const svcNobody = await get(NOBODY, "7203.T", "2026-11-25"), svcYOnly = await get(Y, "7203.T", "2026-11-25");
    const yRows = await count(T, "account = $1", [Y]), all5 = await count(T);
    ck(`as anon and authenticated: refused (above); as a made-up account and as Y, through the policy and through both functions: ${seen.map(([w, n]) => `${w} ${n}`).join("; ")}; as the server's role, the get of an account with none ${JSON.stringify(svcNobody)} and Y's own (${svcYOnly.length} row, ${svcYOnly[0]?.figures?.shares}); X's 4 rows stand (${all5} in all, ${yRows} of Y's)`,
      seen.every(([, n]) => n === 0) && JSON.stringify(svcNobody) === "[]" && svcYOnly.length === 1 && svcYOnly[0].figures.shares === 2500000 && yRows === 1, seen);  } catch (e) { ck("the section ran to its end (on a tree whose functions are of another form it stops here)", false, e.message); }


  console.log("\n[a plain UPDATE, DELETE or TRUNCATE refused to every role; nothing prunes it; a row goes with its account]");
  try { const upd = await refused(db, `update ${T} set figures = '{}' where symbol = '7203.T'`), del = await refused(db, `delete from ${T} where symbol = '7203.T'`), trunc = await refused(db, `truncate ${T}`), casc = await refused(db, `truncate ${T} cascade`), withDaily = await refused(db, `truncate ${T}, ${D}`);
    ck(`a stored figure is refused a plain UPDATE and DELETE (as a superuser here: "${upd}"); a TRUNCATE of the table is refused too, alone, with CASCADE or with the daily bars'; every row stands (${await count(T)})`,
      /kept for its account: a row of pf_session_facts is never changed, and goes only with its account/.test(upd ?? "") && /kept for its account: a row of pf_session_facts/.test(del ?? "") && /stored as fetched: a row of pf_session_facts/.test(trunc ?? "") && /stored as fetched/.test(casc ?? "") && /stored as fetched/.test(withDaily ?? "") && (await count(T)) === 5, { upd, del, trunc, casc, withDaily });
    await svc("select pf_minbars_prune() as r");
    ck(`the one-minute bars' prune, run, leaves every figure (${await count(T)}), whatever their session's age`, (await count(T)) === 5);  } catch (e) { ck("the section ran to its end (on a tree whose functions are of another form it stops here)", false, e.message); }


  console.log("\n[the walls' look with figures held, and the server's store file]");
  try { const t = (await one("select pf_selftest() as r")).r;
    const through = await as(db, "monitor_account", async () => ({ bare: await count(T) }));
    await db.exec("begin"); await db.exec("set local role monitor_account"); await db.query("select set_config('monitor.account', $1, true)", [X]); const inside = await count(T); await db.exec("commit");
    await db.exec("begin"); await db.exec("set local role monitor_account"); await db.query("select set_config('monitor.bars', 'on', true)"); await db.query("select set_config('monitor.minbars', 'on', true)"); const otherFlags = await count(T); await db.exec("commit");
    ck(`with ${await count(T)} figures held pf_selftest is still ok and sees no row through the policies alone (${t.rowsThroughPolicies}) nor as a made-up account (${t.rowsSeen}): the role the policies bind reads none of them (${through.bare}) but X's own where X is the account its transaction set (${inside} of X's 4); the bars' own settings open none of them (${otherFlags})`, t.ok === true && t.rowsThroughPolicies === 0 && t.rowsSeen === 0 && through.bare === 0 && inside === 4 && otherFlags === 0, { t, through, inside, otherFlags });
    const me = (await one("select current_user as u")).u;
    await db.exec(`alter function pf_sessfact_get(text, text, date) owner to ${me}`); const half = (await one("select pf_selftest() as r")).r; await db.exec("alter function pf_sessfact_get(text, text, date) owner to monitor_account");
    await db.exec(`drop policy pf_own on ${T}`); const noPol = (await one("select pf_selftest() as r")).r; await db.exec(SQL); const back = (await one("select pf_selftest() as r")).r;
    await db.exec(`grant select on ${T} to service_role`); const granted = (await one("select pf_selftest() as r")).r; await db.exec(`revoke select on ${T} from service_role`);
    await db.exec("grant execute on function pf_sessfact_get(text, text, date) to anon"); const open = (await one("select pf_selftest() as r")).r; await db.exec("revoke execute on function pf_sessfact_get(text, text, date) from anon");
    ck(`the walls' look covers the new table and functions: one handed back to its maker (${half.definerOwner} of ${half.functions}: ok ${half.ok}), the policy dropped (${noPol.policies} of ${noPol.tables}: ok ${noPol.ok}), a read of the figures handed to the server's own role (ok ${granted.ok}) or the get to anon (ok ${open.ok}) each make it say not ok; the file applied again puts the policy back and keeps every row (ok ${back.ok}, ${await count(T)} rows)`,
      half.ok === false && half.definerOwner === half.functions - 1 && noPol.ok === false && noPol.policies === noPol.tables - 1 && granted.ok === false && granted.serviceRoleGrants === 1 && open.ok === false && open.openFunctions === 1 && back.ok === true && back.policies === back.tables && (await one("select pf_selftest() as r")).r.ok === true && (await count(T)) === 5, { half, noPol, granted, open, back });
    // the server's own file (supabase/functions/_shared/pfstore.ts sqlFacts), as the server's role
    await db.exec("set role service_role");
    const sf = typeof sqlFacts === "function" ? sqlFacts(rpcOf(db)) : null;
    const p1 = await sf?.put(X, "6758.T", "2026-11-25", "adtv", { ...FIG, shares: 12400000 }, READ, SRC).catch((e) => e.message), p2 = await sf?.put(X, "6758.T", "2026-11-25", "adtv", { ...FIG, shares: 1 }, READ2, "x").catch((e) => e.message), g1 = await sf?.get(X, "6758.T", "2026-11-25").catch((e) => e.message), g0 = await sf?.get(X, "6758.T", "2026-11-26").catch((e) => e.message), gy = await sf?.get(Y, "6758.T", "2026-11-25").catch((e) => e.message);
    await db.exec("reset role");
    ck(`the server's store file reaches the figures through the two functions, with the account: put hands back the account's row that stands (${p1?.figures?.shares}, then ${p2?.figures?.shares}), get the account's rows of the one name and session (${g1?.length}; ${g0?.length} for a session with none; ${gy?.length} for another account)`,
      !!sf && p1?.kind === "adtv" && p1.figures.shares === 12400000 && p1.at === READ && p1.source === SRC && JSON.stringify(p2) === JSON.stringify(p1) && g1?.length === 1 && JSON.stringify(g1[0]) === JSON.stringify(p1) && Array.isArray(g0) && g0.length === 0 && Array.isArray(gy) && gy.length === 0, { p1, p2, g1, g0, gy });  } catch (e) { ck("the section ran to its end (on a tree whose functions are of another form it stops here)", false, e.message); }


  // ---- A9's counterfactual, on the database: the server's own files, two runs of one made-up world ----
  console.log("\n[A9's counterfactual on the database: Y's answers with and without X's look and order, Y looking within ten minutes of X]");
  const scenarioXY = async (withX) => {
    const d = new PGlite();
    await d.exec(HOSTED); await d.exec(accounts); await d.exec(STORE); await d.exec(ORDERS); await d.exec(DAILY); await d.exec(MIN); await d.exec(SQL); await d.exec(two);
    const within = read("20261130000004_pf_order_within.sql"); if (within) await d.exec(within);
    const route = await import(path.join(SHARED, "pf", "route.ts")), form = await import(path.join(SHARED, "pf", "form.ts")), cal = await import(path.join(SHARED, "pf", "calendar.ts")), st = await import(path.join(SHARED, "pfstore.ts")), pb = await import(path.join(SHARED, "pfbars.ts"));
    let clock = new Date("2026-11-25T00:00:00Z"), scale = 1;
    const asked = [], feed = (symbol, range) => { asked.push(`${clock.toISOString().slice(11, 16)} ${symbol} ${range}`); const ts = [], vol = [];
      const today = "2026-11-25";
      for (let t = Date.parse("2016-11-24T00:00:00Z"); t <= Date.parse(`${today}T00:00:00Z`); t += 86400e3) { const day = new Date(t).toISOString().slice(0, 10); if (cal.sessionOpens("TSE", day, HOL) == null) continue; ts.push(t / 1000); vol.push(day === today ? 4000000 : 1002900 * scale); }
      return Promise.resolve({ symbol, tz: "Asia/Tokyo", timestamp: ts, open: ts.map(() => 2980), high: ts.map(() => 2999), low: ts.map(() => 2970), close: ts.map(() => 2987), volume: vol, prevClose: null, regularMarketPrice: 2987, regularMarketTime: clock.getTime() / 1000 }); };
    // one server instance: one reader, as the API holds one (supabase/functions/api/index.ts paperBars)
    const bars = pb.barsReader(st.sqlBars(rpcOf(d)), { read: feed, now: () => clock });
    const deps = { on: true, store: st.sqlStore(rpcOf(d)), now: () => clock, facts: () => Promise.resolve({ rates: { USD: null, JPY: null }, usdjpy: { rate: 158.4, d: "2026-11-20", source: "Yahoo Finance, unofficial" }, holidays: HOL }), quotes: (syms) => Promise.resolve(Object.fromEntries(syms.map((s) => [s, { symbol: s, name: "Toyota Motor", price: 2987, at: new Date(clock.getTime() - 21 * 60e3).toISOString(), currency: "JPY", exchange: null, quoteType: "EQUITY", source: "Yahoo Finance, unofficial" }]))), bars, sessions: st.sqlFacts(rpcOf(d)), barsWaitMs: 2000 };
    const call = async (who, action, body, q = {}) => (await route.pfRoute(deps, action, who, body ? "POST" : "GET", (k) => q[k] ?? null, body ?? {})).body;
    await d.exec("set role service_role");
    const y = {}, x = {}, yAsked = [];
    try {
      const ids = {};
      for (const who of [X, Y]) { await call(who, "consent_agree", { version: 1 }); ids[who] = (await call(who, "pf_create", { requestId: `request-${who[0]}-0601`, start: "ar-ls-jp", name: "Tokyo L/S", values: form.defaultRaw("ar-ls-jp", "USD") })).id; }
      const asY = async (f) => { const a0 = asked.length, r = await f(); yAsked.push(...asked.slice(a0)); return r; };
      if (withX) { clock = new Date("2026-11-25T00:30:00Z"); x.look = await call(X, "pf_ticket", undefined, { id: ids[X], s: "7203.T", side: "buy", by: "shares", v: "1000" }); clock = new Date("2026-11-25T00:31:00Z"); x.order = await call(X, "pf_order", { id: ids[X], requestId: "ticket-x-0601", symbol: "7203.T", side: "buy", by: "shares", value: 1000, rate: 20 }); }
      clock = new Date("2026-11-25T00:35:00Z"); scale = 0.1;
      clock = new Date("2026-11-25T00:38:00Z"); y.look = await asY(() => call(Y, "pf_ticket", undefined, { id: ids[Y], s: "7203.T", side: "buy", by: "shares", v: "1000" }));
      clock = new Date("2026-11-25T00:39:00Z"); y.order = await asY(() => call(Y, "pf_order", { id: ids[Y], requestId: "ticket-y-0601", symbol: "7203.T", side: "buy", by: "shares", value: 1000, rate: 20 }));
      clock = new Date("2026-11-25T00:45:00Z"); scale = 1;
      clock = new Date("2026-11-25T00:46:00Z"); y.look2 = await asY(() => call(Y, "pf_ticket", undefined, { id: ids[Y], s: "7203.T", side: "buy", by: "shares", v: "1000" }));
      y.order2 = await asY(() => call(Y, "pf_order", { id: ids[Y], requestId: "ticket-y-0602", symbol: "7203.T", side: "buy", by: "shares", value: 1000, rate: 20 }));
      y.orders = await asY(() => call(Y, "pf_orders", undefined, { id: ids[Y] }));
      y.rows = await asY(() => deps.sessions.get(Y, "7203.T", "2026-11-25").catch((e) => e.message));
    } finally { await d.exec("reset role"); }
    await d.close();
    // the book's own id and the moments the database stamps are the run's, not the world's: told apart, never compared
    const norm = (v) => JSON.parse(JSON.stringify(v, (k, w) => (k === "bookId" || k === "id" && typeof w === "string" && /^[0-9a-f-]{36}$/.test(w) ? "(id)" : w)));
    return { y: norm(y), x, yAsked };
  };
  try { const a = await scenarioXY(true), b = await scenarioXY(false);
    const flat = (v, p = "") => (v && typeof v === "object" ? Object.assign({}, ...Object.entries(v).map(([k, w]) => flat(w, p ? `${p}.${k}` : k))) : { [p]: JSON.stringify(v) });
    const fa = flat({ y: a.y, asked: a.yAsked }), fb = flat({ y: b.y, asked: b.yAsked }), keys = [...new Set([...Object.keys(fa), ...Object.keys(fb)])], differ = keys.filter((k) => fa[k] !== fb[k]);
    // the order's acceptance stamp (`at`) is the database's clock, not the world's: the one field not compared, and said so
    const stamped = differ.filter((k) => /(^|\.)at$/.test(k) && /\.order\.|orders\./.test(k)), real = differ.filter((k) => !stamped.includes(k));
    const ya = a.y.look?.adtv ?? {};
    ck(`Y's answers on the database are equal field by field with and without X's look at 09:30 JST and order at 09:31 (${keys.length} fields: the ticket's figure and its read time, the kept figure of Y's two orders, Y's orders, Y's stored row, and the source asked for Y, ${JSON.stringify(a.yAsked)}); ${real.length} differ${real.length ? `: ${real.slice(0, 4).map((k) => `${k} ${fa[k]} | ${fb[k]}`).join("; ")}` : ""} (the database's acceptance stamps aside: ${stamped.length})`,
      keys.length > 60 && real.length === 0 && ya.state === "ok", real.slice(0, 12).map((k) => [k, fa[k], fb[k]]));
    ck(`and Y's figure is the source's own after it restated (${ya.shares} sh), fixed for Y (provisional ${ya.provisional}) at Y's own read (${ya.readAt}), kept with both of Y's orders (${a.y.order?.order?.sized?.adtv?.shares}, ${a.y.order2?.order?.sized?.adtv?.shares}; ${a.y.order?.order?.sized?.adtv?.readAt}); X's is X's own (${a.x.look?.adtv?.shares}, ${a.x.look?.adtv?.readAt})`,
      ya.shares === 100290 && ya.provisional === false && ya.readAt === "2026-11-25T00:38:00.000Z" && a.y.order?.order?.sized?.adtv?.shares === 100290 && a.y.order2?.order?.sized?.adtv?.shares === 100290 && a.y.order?.order?.sized?.adtv?.readAt === ya.readAt && a.x.look?.adtv?.shares === 1002900 && a.x.look?.adtv?.readAt === "2026-11-25T00:30:00.000Z", { ya, x: a.x.look?.adtv });
  } catch (e) { ck("the counterfactual ran to its end", false, e.message); }


  console.log("\n[the routes on a database with this file and on one without it]");
  { const dbOld = new PGlite();
    await dbOld.exec(HOSTED); await dbOld.exec(accounts); await dbOld.exec(STORE); await dbOld.exec(ORDERS); await dbOld.exec(DAILY); await dbOld.exec(MIN); await dbOld.exec(two);
    const clock = new Date("2026-11-24T01:30:00Z");
    const quotes = { "7203.T": { symbol: "7203.T", name: "Toyota Motor", price: 2987, at: "2026-11-24T01:10:00Z", currency: "JPY", exchange: null, quoteType: "EQUITY", source: "Yahoo Finance, unofficial" } };
    async function scenario(shared, d) {
      const route = await import(path.join(shared, "pf", "route.ts")), form = await import(path.join(shared, "pf", "form.ts")), cal = await import(path.join(shared, "pf", "calendar.ts")), st = await import(path.join(shared, "pfstore.ts")), pb = await import(path.join(shared, "pfbars.ts")).catch(() => null);
      const asked = [], feed = (symbol, range) => { asked.push(`${symbol} ${range}`); const ts = [], vol = [];
        for (let t = Date.parse("2016-11-24T00:00:00Z"); t <= Date.parse("2026-11-24T00:00:00Z"); t += 86400e3) { const day = new Date(t).toISOString().slice(0, 10); if (cal.sessionOpens("TSE", day, HOL) == null) continue; ts.push(t / 1000); vol.push(day === "2026-11-24" ? 4000000 : 25000000); }
        return Promise.resolve({ symbol, tz: "Asia/Tokyo", timestamp: ts, open: ts.map(() => 2980), high: ts.map(() => 2999), low: ts.map(() => 2970), close: ts.map(() => 2987), volume: vol, prevClose: null, regularMarketPrice: 2987, regularMarketTime: clock.getTime() / 1000 }); };
      const bars = pb && st.sqlBars ? pb.barsReader(st.sqlBars(rpcOf(d)), { read: feed, now: () => clock }) : undefined;
      // the session figures' store, where the tree has one: on a database without this file its calls fail, in its own words
      const sessions = st.sqlFacts ? st.sqlFacts(rpcOf(d)) : undefined;
      const deps = { on: true, store: st.sqlStore(rpcOf(d)), now: () => clock, facts: () => Promise.resolve({ rates: { USD: null, JPY: null }, usdjpy: { rate: 158.4, d: "2026-11-20", source: "Yahoo Finance, unofficial" }, holidays: HOL }), quotes: (syms) => Promise.resolve(Object.fromEntries(syms.map((s) => [s, quotes[s] ?? null]))), ...(bars ? { bars } : {}), ...(sessions ? { sessions } : {}) };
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
    for (const [what, shared] of [["this tree's server", SHARED], ...(process.env.PF_OLD_SHARED ? [[`the server of before (${process.env.PF_OLD_SHARED.replace(/^.*\/([^/]+)\/supabase\/functions\/_shared\/?$/, "$1")})`, process.env.PF_OLD_SHARED]] : [])]) {
      const factsBefore = await count(T), withFile = await scenario(shared, db), without = await scenario(shared, dbOld), added = (await count(T)) - factsBefore;
      await db.query("delete from accounts where email in ($1, $2)", [X, Y]); await dbOld.query("delete from accounts where email in ($1, $2)", [X, Y]); await db.exec(two); await dbOld.exec(two);
      const a = norm(withFile.out), b = norm(without.out), diff = a.filter((x, i) => JSON.stringify(x) !== JSON.stringify(b[i])).map((x) => x.action);
      // the fields that may differ: an order accepted where the account's figure is stored says it is not provisional, and when it was fixed
      const aside = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === "provisional" || k === "readAt" ? undefined : v)));
      const diffAside = norm(aside(withFile.out)).filter((x, i) => JSON.stringify(x) !== JSON.stringify(norm(aside(without.out))[i])).map((x) => x.action);
      ck(`${what} answers every route on the database with this file as on one without it: ${a.length} calls (the statement, a book, the lists, the ticket, SEND, a second press, ORDERS, an order, Cancel, the other account), statuses ${withFile.out.map((x) => x.status).join(" ")}, every answer equal${diff.length ? ` but for the "provisional" mark and the fixed figure's time (${diff.join(", ")})` : ""}; the source asked the same (${withFile.asked.length} and ${without.asked.length} requests); ${added} session figure${added === 1 ? "" : "s"} stored on the database with the file, and none fails on the one without it`,
        a.length === 12 && a.length === b.length && diffAside.length === 0 && withFile.out.slice(0, 11).every((x) => x.status === 200) && without.out.slice(0, 11).every((x) => x.status === 200) && withFile.out[11].status === 404 && withFile.out[10].body.order.state === "cancelled" && withFile.asked.join() === without.asked.join(), { diff, diffAside, statuses: withFile.out.map((x) => x.status), old: without.out.map((x) => x.status), sql: a.find((x, i) => JSON.stringify(x) !== JSON.stringify(b[i])) });
    }
    // this tree's store file on a database without the file: its own words, never the database's
    await dbOld.exec("set role service_role");
    const sfOld = typeof sqlFacts === "function" ? sqlFacts(rpcOf(dbOld)) : null, said = sfOld ? [await sfOld.get(X, "7203.T", "2026-11-25").then(() => "done", (e) => e.message), await sfOld.put(X, "7203.T", "2026-11-25", "adtv", FIG, READ, SRC).then(() => "done", (e) => e.message)] : [];
    await dbOld.exec("reset role");
    ck(`on a database without this file the server's store file says so in its own words ("${said[0]}"), never in the database's: no function's name, no table's`, said.length === 2 && said.every((m) => m === FACTS_UNREACHED) && !/pf_|function|schema|relation/.test(said.join(" ")), said);
    // a row goes with its account (as every row of the store): X deleted, X's figures go and Y's stay
    const xBefore = await count(T, "account = $1", [X]), yBefore = await count(T, "account = $1", [Y]);
    await put(X, "7203.T", "2026-11-25", "adtv", FIG, READ); await put(Y, "7203.T", "2026-11-25", "adtv", { ...FIG, shares: 2500000 }, READ2);
    const xHeld = await count(T, "account = $1", [X]), yHeld = await count(T, "account = $1", [Y]), plain = await refused(db, `delete from ${T} where account = $1`, [X]);
    await db.query("delete from accounts where email = $1", [X]);
    const xLeft = await count(T, "account = $1", [X]), yLeft = await count(T, "account = $1", [Y]);
    ck(`a row goes only with its account: a plain DELETE of a living account's rows is refused ("${(plain ?? "").slice(0, 50)}…"); X's account deleted, its portfolios and orders are gone and so are its ${xHeld} figures (${xLeft} left), while Y's ${yHeld} stay (${yLeft}); pf_selftest ok`,
      xBefore >= 0 && yBefore >= 0 && xHeld >= 1 && yHeld >= 1 && /kept for its account/.test(plain ?? "") && xLeft === 0 && yLeft === yHeld && (await count("pf_portfolios", "account = $1", [X])) === 0 && (await count("pf_order_log", "account = $1", [X])) === 0 && (await one("select pf_selftest() as r")).r.ok === true, { xHeld, yHeld, xLeft, yLeft, plain });
    await db.exec(`insert into accounts (email, pw_hash, pw_salt, pw_iter, status) values ('${X}','h','s',1,'active')`);
    await dbOld.close();
  }

  // ---- the same files applied by a role that is not a superuser ----
  for (const [what, attrs, wantOwner] of [["a role that may make roles and is no superuser, as the hosted database's", "createrole", true], ["a role that may not make roles (the store's fallback)", "", false]]) {
    console.log(`\n[applied by ${what}]`);
    const d2 = new PGlite();
    await d2.exec(`create role deployer login ${attrs}; alter schema public owner to deployer; grant all on schema public to deployer;`);
    await d2.exec(HOSTED.replace(/alter default privileges/g, "alter default privileges for role deployer"));
    await d2.exec("set role deployer"); await d2.exec(accounts); await d2.exec(STORE); await d2.exec(ORDERS); await d2.exec(DAILY); await d2.exec(MIN); await d2.exec(two);
    const b4 = (await d2.query("select pf_selftest() as r")).rows[0].r;
    let ok = true; try { await d2.exec(SQL); await d2.exec(SQL); } catch (e) { ok = e.message; }
    ck("the change applies, twice, without an error", ok === true, ok);
    await d2.exec("reset role"); await d2.exec("set role service_role");
    const p = await refused(d2, "select pf_sessfact_put($1, '7203.T', '2026-11-25', 'adtv', $2::jsonb, now(), 's')", [X, JSON.stringify(FIG)]), got = (await d2.query("select pf_sessfact_get($1, '7203.T', '2026-11-25') as r", [X])).rows[0].r, gotY = (await d2.query("select pf_sessfact_get($1, '7203.T', '2026-11-25') as r", [Y])).rows[0].r;
    const denied = []; for (const q of [`select count(*) from ${T}`, `delete from ${T}`, `truncate ${T}`]) denied.push(await refused(d2, q));
    await d2.exec("reset role"); await d2.exec("set role deployer");
    const t = (await d2.query("select pf_selftest() as r")).rows[0].r, own = [await refused(d2, `update ${T} set source = 'x'`), await refused(d2, `delete from ${T}`), await refused(d2, `truncate ${T}`)];
    ck(wantOwner ? `the role the policies bind owns the two new functions too (${t.definerOwner} of ${t.functions}; ${b4.functions} before), with the store's own policy on the new table (${t.policies} of ${t.tables}); pf_selftest ok with a figure held` : `where the store's functions stayed with their maker, so do the new ones (${t.definerOwner} of ${t.functions} handed over) and no policy is made (${t.policies}): never in between; pf_selftest ok with a figure held`,
      t.ok === true && t.tables === b4.tables + 1 && t.rls === t.tables && t.functions === b4.functions + 2 && t.openGrants === 0 && t.serviceRoleGrants === 0 && t.openFunctions === 0 && t.rowsSeen === 0 && (wantOwner ? t.definerOwner === t.functions && t.policies === t.tables && t.rowsThroughPolicies === 0 : t.definerOwner === 0 && t.policies === 0 && t.rowsThroughPolicies === null), t);
    ck("called as the server's own role the two functions store and read an account's figure, another account reads none of it, and that role still reads, removes or truncates no row of the table itself", p === null && got.length === 1 && got[0].figures.shares === 25000000 && gotY.length === 0 && denied.every((m) => /permission denied/.test(m ?? "")), { p, got, gotY, denied });
    ck("the role that applied the files, the table's owner, is refused a plain UPDATE, DELETE and TRUNCATE: the guards are in force for it", /kept for its account/.test(own[0] ?? "") && /kept for its account/.test(own[1] ?? "") && /stored as fetched/.test(own[2] ?? ""), own);
    // a row goes with its account, whoever applied the files
    await d2.query("delete from accounts where email = $1", [X]); const gone = Number((await d2.query(`select count(*) as n from ${T}`)).rows[0].n);
    ck(`X's account deleted, its figure goes with it (${gone} left)`, gone === 0, gone);
    await d2.exec(`insert into accounts (email, pw_hash, pw_salt, pw_iter, status) values ('${X}','h','s',1,'active')`);
    await d2.exec("reset role"); await d2.exec("set role service_role"); await d2.query("select pf_sessfact_put($1, '7203.T', '2026-11-25', 'adtv', $2::jsonb, now(), 's')", [X, JSON.stringify(FIG)]); await d2.exec("reset role"); await d2.exec("set role deployer");
    // what the walls do not stop: the owner of a table may disable its triggers, as on any table
    let left0 = null; try { await d2.exec(`alter table ${T} disable trigger pf_session_facts_guard; delete from ${T}; alter table ${T} enable trigger pf_session_facts_guard;`); } catch (e) { left0 = e.message; }
    const left = Number((await d2.query(`select count(*) as n from ${T}`)).rows[0].n), back = await refused(d2, `truncate ${T}`);
    ck(`not stopped, and said so: the table's owner who disables the trigger removes rows (${left} left), and the wall stands again once it enables it ("${(back ?? "").slice(0, 40)}…")`, left0 === null && left === 0 && /stored as fetched/.test(back ?? ""), { left0, left, back });
    await d2.close();
  }

  await db.close();
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
