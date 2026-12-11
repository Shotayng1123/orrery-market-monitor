// Each index member's σ (IDX-2σa, slice 8 of the index pages' work order, 10 Dec 2026; supabase/migrations/
// 20261210000001_member_sigma.sql), on PGlite with every migration file applied in order (pg_cron, pg_net, Vault and
// auth stood in by name), and the server's own code run under Node against it: the statistics job
// (_shared/istats.ts computeIndexStats and refreshQuotes, the module itself) and EQUITIES' route (api/index.ts
// indexStats, the function as the file writes it, with the helpers its file imports). A stand-in supabase-js client
// turns each call into the SQL PostgREST runs (a write that names a column the table lacks is refused in PostgREST's
// words, PGRST204) and records it; a stand-in Yahoo answers spark and quote and records every address. No live database
// and no outside host is touched.
//   - the file: it sorts last, adds eight columns, nullable with no default, changes no row, and applies twice;
//   - a member's stored σ is sigma.ts sigmaStats(closes, "price") on the closes the job pulled, both windows (the 63
//     changes ending at the newest close; the 63 ending at the close before it), through a day: booked after the close
//     of 9 Dec, quoted during 10 Dec's session (the route's rows at their quotes), booked after the close of 10 Dec;
//     at the edge of SIGMA_MIN (59, 60 and 61 changes) and with too few closes; a Taipei member's windows dated by its
//     Taipei session (istats.ts closeDay); a list of 1,201 names, which the job writes in three parts of 500 rows, each
//     row with its σ; no request more to Yahoo or to the database than the job of before made; a write the new database
//     refuses for another reason than a missing column stops the job as before (istats.ts throws "constituent_stats: …",
//     which jobs/stats_deno.ts names in fixed words), with no write again without the σ and no word of σ columns;
//   - rule S (flow/flow.md §2.4): the server of before (main 244276c), statement by statement as its code asks, on the
//     new database; the new server on the new database; the new server on the database of before, which still writes
//     every other column, for one write more in all (not one more for each part of 500 rows), and answers in words,
//     never with the database's own message.
//   - since IDX-2σb (11 Dec 2026, slice 9): the route's day in σ on each member row (z1d, zN, zFrom, zTo; sigma.ts
//     memberDay), during the session against the window up to the booked close and after the close against the one
//     before it, a dash at the edge of SIGMA_MIN; on the database of before no such field (rule S).
// From sim/sql:  npm test
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path"), os = require("os"), url = require("url"), Module = require("node:module");
const ROOT = path.join(__dirname, "..", ".."), FN = path.join(ROOT, "supabase", "functions"), MIG = path.join(ROOT, "supabase", "migrations");
const FILE = "20261210000001_member_sigma.sql", PREV = "20261208000001_idx_twse.sql";
const SIG = ["sd63", "n63", "from63", "to63", "sd63x", "n63x", "from63x", "to63x"];
const DAY = ["z1d", "zN", "zFrom", "zTo"];   // the route's day in σ on a member row (IDX-2σb)
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail).slice(0, 900) : "")); } };
const near = (a, b) => (a == null && b == null) || (a != null && b != null && Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)));

// ---- the clock: the modules read Date.now() and new Date() ----
const RealDate = Date; let clock = RealDate.parse("2026-12-09T22:50:00Z");
class StandInDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(clock); } static now() { return clock; } }
globalThis.Date = StandInDate;
const at = (iso) => { clock = RealDate.parse(iso); };

// ---- the stand-in supabase-js client: the chain becomes PostgREST's SQL on the database in use ----
const W = { pg: null, sent: [], cols: new Map(), code: null };   // code: Postgres's code of the last statement refused
const ident = (c) => { const s = String(c).trim(); if (!/^[a-z_][a-z_0-9]*$/.test(s)) throw new Error("stand-in: not a column: " + s); return s; };
const lit = (v) => (v === null ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
function from(table) {
  const st = { table: ident(table), verb: "select", cols: "*", where: [], order: [], limit: null, offset: 0, one: false, head: false, rows: null, onConflict: null };
  const op = (sym) => (c, v) => { st.where.push(`${ident(c)} ${sym} ${lit(v)}`); return q; };
  const q = {
    select: (c = "*", o = {}) => { if (st.verb === "select") { st.cols = c; st.head = !!o.head; } return q; },
    upsert: (rows, o = {}) => { st.verb = "upsert"; st.rows = [].concat(rows); st.onConflict = o.onConflict; return q; },
    insert: (rows) => { st.verb = "insert"; st.rows = [].concat(rows); return q; },
    delete: () => { st.verb = "delete"; return q; },
    eq: op("="), neq: op("<>"), gt: op(">"), gte: op(">="), lt: op("<"), lte: op("<="),
    in: (c, vs) => { st.where.push(vs.length ? `${ident(c)} in (${vs.map(lit).join(", ")})` : "false"); return q; },
    not: (c, o, v) => { if (o !== "is" || v !== null) throw new Error("stand-in: not(" + o + ")"); st.where.push(`${ident(c)} is not null`); return q; },
    order: (c, o = {}) => { st.order.push(`${ident(c)} ${o.ascending === false ? "desc" : "asc"}`); return q; },
    range: (a, b) => { st.offset = a; st.limit = b - a + 1; return q; },
    limit: (n) => { st.limit = n; return q; },
    maybeSingle: () => { st.one = true; return q; }, single: () => { st.one = true; return q; },
    then: (res, rej) => run(st).then(res, rej),
  };
  return q;
}
const where = (st) => (st.where.length ? " where " + st.where.join(" and ") : "");
async function columns(table) {
  return (await W.pg.query("select column_name from information_schema.columns where table_schema = 'public' and table_name = $1", [table])).rows.map((r) => r.column_name);
}
async function run(st) {
  const keys = st.rows ? [...new Set(st.rows.flatMap((r) => Object.keys(r)))] : [];
  W.sent.push({ table: st.table, verb: st.verb, cols: st.verb === "select" ? st.cols : keys.join(",") });
  try {
    if (st.verb === "upsert" || st.verb === "insert") {
      const have = await columns(st.table), lack = keys.find((k) => !have.includes(k));
      if (lack) return { data: null, error: { code: "PGRST204", message: `Could not find the '${lack}' column of '${st.table}' in the schema cache` } };
      const cs = keys.map(ident), conflict = (st.onConflict ?? "").split(",").filter(Boolean).map(ident);
      const upd = cs.filter((c) => !conflict.includes(c));
      const tail = st.verb === "upsert" ? ` on conflict (${conflict.join(", ")}) do ${upd.length ? "update set " + upd.map((c) => `${c} = excluded.${c}`).join(", ") : "nothing"}` : "";
      await W.pg.query(`insert into ${st.table} (${cs.join(", ")}) select ${cs.join(", ")} from json_populate_recordset(null::${st.table}, $1::json)${tail}`, [JSON.stringify(st.rows)]);
      return { data: null, error: null };
    }
    if (st.verb === "delete") { await W.pg.query(`delete from ${st.table}${where(st)}`); return { data: null, error: null }; }
    if (st.head) { const n = (await W.pg.query(`select count(*)::int as n from ${st.table}${where(st)}`)).rows[0].n; return { data: null, count: n, error: null }; }
    const cols = st.cols === "*" ? "*" : st.cols.split(",").map(ident).join(", ");
    const inner = `select ${cols} from ${st.table}${where(st)}${st.order.length ? " order by " + st.order.join(", ") : ""}${st.limit != null ? " limit " + st.limit : ""}${st.offset ? " offset " + st.offset : ""}`;
    const rows = (await W.pg.query(`select coalesce(json_agg(t), '[]'::json) as rows from (${inner}) t`)).rows[0].rows;
    return { data: st.one ? rows[0] ?? null : rows, error: null };
  } catch (e) { W.code = e.code ?? null; return { data: null, error: { code: e.code, message: String(e.message) } }; }
}
const client = { from, rpc: (fn) => { W.sent.push({ table: "rpc:" + fn, verb: "rpc", cols: "" }); return Promise.resolve({ data: [], error: null }); } };

// ---- the stand-in Yahoo: a world of daily closes and quotes, every address recorded ----
const Y = { sent: [], series: {}, quote: {} };
globalThis.fetch = async (input) => {
  const u = String(input); Y.sent.push(u);
  if (u === "https://fc.yahoo.com") return new Response("", { status: 404, headers: { "set-cookie": "A3=standin; Path=/" } });
  if (u.includes("/v1/test/getcrumb")) return new Response("standincrumb", { status: 200 });
  const syms = decodeURIComponent(new URL(u).searchParams.get("symbols") || "").split(",");
  if (u.includes("/v8/finance/spark")) { const out = {}; for (const s of syms) { const x = Y.series[s]; if (x) out[s] = { timestamp: x.map((b) => b.t), close: x.map((b) => b.c), previousClose: null, chartPreviousClose: null, dataGranularity: 86400 }; } return new Response(JSON.stringify(out), { status: 200 }); }
  if (u.includes("/v7/finance/quote")) return new Response(JSON.stringify({ quoteResponse: { result: syms.filter((s) => Y.quote[s]).map((s) => ({ symbol: s, ...Y.quote[s] })) } }), { status: 200 });
  return new Response("{}", { status: 404 });
};
const yahooData = (from) => Y.sent.slice(from).filter((u) => /\/v8\/finance\/spark|\/v7\/finance\/quote/.test(u));

// ---- the world: a calendar of weekdays to 10 Dec 2026, a walk per name ----
const DAYS = []; for (let t = RealDate.UTC(2025, 6, 1); t <= RealDate.UTC(2026, 11, 10); t += 86400e3) { const wd = new RealDate(t).getUTCDay(); if (wd >= 1 && wd <= 5) DAYS.push(new RealDate(t).toISOString().slice(0, 10)); }
const walk = (seed) => { let v = 100 + seed * 7; return DAYS.map((d, i) => { v *= 1 + (((i * 7919 + seed * 131) % 97) / 97 - 0.5) * 0.04; return Math.round(v * 1e4) / 1e4; }); };
// a US name's bar is stamped 14:30 UTC of its day; a Taipei name's 16:30 UTC of the day before (00:30 in Taipei), so its
// UTC date is not its session's; a Tokyo name's 00:00 UTC
const stamp = (d, kind) => RealDate.parse(d + "T00:00:00Z") / 1000 + (kind === "us" ? 14.5 * 3600 : kind === "tw" ? -7.5 * 3600 : 0);
// `len` closes ending at `end`; `gap` the index of a close Yahoo sends as null
function seriesOf(seed, len, end, kind, gap = -1) {
  const v = walk(seed), last = DAYS.indexOf(end), first = Math.max(0, last - len + 1);
  return DAYS.slice(first, last + 1).map((d, k) => ({ d, t: stamp(d, kind), c: k === gap ? null : v[first + k] }));
}
// what the job books: the closes it keeps, by their session's date (istats.ts closeDay)
const booked = (x) => x.filter((b) => b.c != null).map((b) => ({ d: b.d, close: b.c }));
const US = [["AAA", 1, 300, 150], ["E59", 2, 60], ["E60", 3, 61], ["E61", 4, 62], ["TWO", 5, 2], ["ONE", 6, 1]];   // and ZERO, a name Yahoo does not know
const TW = [["2330.TW", 7, 300], ["2317.TW", 8, 80]], TK = [["7203.T", 9, 300]];
// a list of more than 500 names: the job writes a list in parts of 500 rows (istats.ts upsertStats), as TOPIX's 1,600 and
// more and TWSE's about 1,092 go on live in 4 and 3 parts. 1,201 stand-in New York names (3 parts) under NDX's name, a list
// no other check here books, with 2 to 300 closes each and Yahoo's gap in every fiftieth
const BIG = Array.from({ length: 1201 }, (_, k) => ["B" + String(k + 1).padStart(4, "0"), 100 + k, 2 + ((k * 37) % 299), k % 50 === 7 ? 20 : -1]);
function setWorld(end, phase, more = []) {
  Y.series = {}; Y.quote = {};
  const put = (list, kind) => { for (const [s, seed, len, gap] of list) Y.series[s] = seriesOf(seed, len, end, kind, gap ?? -1); };
  put(US, "us"); put(TW, "tw"); put(TK, "tk"); put(more, "us");
  for (const [s, x] of Object.entries(Y.series)) {
    const ks = booked(x), c0 = ks.at(-1)?.close, c1 = ks.at(-2)?.close ?? c0;
    // after a close the quote is that close; during 10 Dec's session it is 1.2% above 9 Dec's close
    const q = phase === "open" ? { price: Math.round(c0 * 1.012 * 1e4) / 1e4, prev: c0, time: "2026-12-10T15:29:00Z" } : { price: c0, prev: c1, time: phase === "tw" ? "2026-12-10T05:30:00Z" : phase === "tk" ? "2026-12-10T06:30:00Z" : end + "T21:00:00Z" };
    Y.quote[s] = { regularMarketPrice: q.price, regularMarketPreviousClose: q.prev, regularMarketTime: RealDate.parse(q.time) / 1000, regularMarketDayHigh: q.price * 1.01, regularMarketDayLow: q.price * 0.99, regularMarketVolume: 1e6, averageDailyVolume3Month: 9e5, marketCap: 5e11, ...(s.endsWith(".TW") ? { currency: "TWD" } : {}) };
  }
}

// ---- the databases: every migration file before this one, then (for the new database) this one twice ----
const STANDINS = `create role anon; create role authenticated; create role service_role;
  create schema cron; create table cron.job (jobid bigserial primary key, jobname text unique, schedule text not null, command text not null, active boolean not null default true);
  create table cron.job_run_details (runid bigserial primary key, jobid bigint, status text, start_time timestamptz, end_time timestamptz, return_message text);
  create function cron.schedule(job_name text, schedule text, command text) returns bigint language plpgsql as $f$ declare i bigint; begin insert into cron.job (jobname, schedule, command) values (job_name, schedule, command) on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid into i; return i; end $f$;
  create function cron.unschedule(job_name text) returns boolean language plpgsql as $f$ begin delete from cron.job where jobname = job_name; return found; end $f$;
  create schema vault; create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, secret text);
  create view vault.decrypted_secrets as select id, name, secret as decrypted_secret from vault.secrets;
  create function vault.create_secret(new_secret text, new_name text) returns uuid language sql as $f$ insert into vault.secrets (name, secret) values (new_name, new_secret) returning id $f$;
  create function vault.update_secret(secret_id uuid, new_secret text) returns void language sql as $f$ update vault.secrets set secret = new_secret where id = secret_id $f$;
  create schema net; create table net._http_response (id bigint primary key, status_code int, content text, created timestamptz default now(), timed_out boolean, error_msg text);
  create function net.http_post(url text, headers jsonb default '{}', body jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $f$ select 1::bigint $f$;
  create schema auth; create function auth.uid() returns uuid language sql as $f$ select null::uuid $f$; create function auth.role() returns text language sql as $f$ select 'service_role'::text $f$;`;
const names = fs.readdirSync(MIG).filter((f) => f.endsWith(".sql")).sort(), read = (f) => { try { return fs.readFileSync(path.join(MIG, f), "utf8"); } catch { return ""; } };
const noExt = (sql) => sql.replace(/create extension if not exists (pg_cron|pg_net|pgcrypto)[^;]*;/g, "");
async function databaseBefore() {
  const pg = new PGlite(); await pg.exec(STANDINS);
  const failed = [];
  for (const f of names.filter((f) => f < FILE)) { try { await pg.exec(noExt(read(f))); } catch (e) { failed.push(f); } }
  const members = [...US.map(([s]) => ["SP500", s]), ["SP500", "ZERO"], ...TW.map(([s]) => ["TWSE", s]), ...TK.map(([s]) => ["TOPIX", s])];
  for (const [idx, s] of members) await pg.query("insert into constituents (idx, symbol, name, name_en, sector, weight, as_of) values ($1, $2, $3, $4, 'Stand-in', null, '2026-12-01') on conflict do nothing", [idx, s, "Name " + s, "Name " + s]);
  return { pg, failed };
}

// ---- the server's code under Node: npm:@supabase/supabase-js@2 is the stand-in above, any other npm: package empty ----
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "orrery-msig-"));
fs.writeFileSync(path.join(tmp, "supabase.mjs"), "export function createClient() { return globalThis.__msigClient; }\n");
fs.writeFileSync(path.join(tmp, "empty.mjs"), "export default {};\n");
globalThis.__msigClient = client;
globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: "https://standin.invalid", SUPABASE_SERVICE_ROLE_KEY: "standin" })[k] } };
const shared = (f) => url.pathToFileURL(path.join(FN, "_shared", f)).href;
const api = fs.readFileSync(path.join(FN, "api", "index.ts"), "utf8");
const fnSrc = (head) => { const i = api.indexOf(head); if (i < 0) return ""; const j = api.indexOf("\n}\n", i); return j < 0 ? "" : api.slice(i, j + 2); };
// api/index.ts indexStats as the file writes it, its types stripped, with the names it uses from the file's own imports
async function routeOf() {
  const src = fnSrc("async function indexStats(idx: string) {"), scope = { Date: StandInDate };
  for (const m of api.matchAll(/^import \{([^}]*)\} from "\.\.\/_shared\/([^"]+)";$/gm)) {
    const want = m[1].split(",").map((x) => x.trim()).filter((x) => x && !x.startsWith("type ")).filter((x) => new RegExp(`\\b${x}\\b`).test(src));
    if (!want.length) continue;
    const mod = await import(shared(m[2]));
    for (const x of want) scope[x] = mod[x];
  }
  const tz = /^const LIST_TZ: Record<string, string> = \{[^}]*\};$/m.exec(api)?.[0] ?? "const LIST_TZ = {};";
  scope.LIST_TZ = new Function(Module.stripTypeScriptTypes(tz) + "\nreturn LIST_TZ;")();
  return { src, fn: new Function(...Object.keys(scope), Module.stripTypeScriptTypes(src) + "\nreturn indexStats;")(...Object.values(scope)) };
}
const strip = (r) => Object.fromEntries(Object.entries(r).filter(([k]) => !SIG.includes(k)));
const rowsOf = async (idx) => (await W.pg.query(`select coalesce(json_agg(t order by symbol), '[]'::json) as rows from (select * from constituent_stats where idx = $1) t`, [idx])).rows[0].rows;

(async () => {
  if (typeof Module.registerHooks !== "function" || typeof Module.stripTypeScriptTypes !== "function") { console.log("✗ this Node has no module.registerHooks or stripTypeScriptTypes (22.15 or later is needed)"); process.exit(1); }
  Module.registerHooks({ resolve: (spec, ctx, next) => spec.startsWith("npm:") ? { url: url.pathToFileURL(path.join(tmp, spec.startsWith("npm:@supabase/supabase-js@") ? "supabase.mjs" : "empty.mjs")).href, format: "module", shortCircuit: true } : next(spec, ctx) });
  const istats = await import(shared("istats.ts")), sigma = await import(shared("sigma.ts"));
  const route = await routeOf();
  const sql = read(FILE);

  console.log("\n[" + FILE + ": where it stands, what it adds, twice]");
  ck(`the file is there and sorts last of the ${names.length} migrations (${names.at(-1)}), after IDX-4a-2's ${PREV}`, sql !== "" && names.at(-1) === FILE && names.at(-2) === PREV, names.slice(-2));
  const B0 = await databaseBefore();
  W.pg = B0.pg;
  ck(`every earlier file applies on the stand-in in order (${names.filter((f) => f < FILE).length - B0.failed.length} of ${names.filter((f) => f < FILE).length}${B0.failed.length ? "; not: " + B0.failed.join(", ") : ""})`, B0.failed.length === 0, B0.failed);
  // the log prints fixed words and Postgres's code, never a message (job logs are public)
  const refused = await W.pg.query(`select ${SIG.join(", ")} from constituent_stats`).then(() => null, (e) => ({ code: e.code, gone: /does not exist/.test(String(e.message)) }));
  ck(`before the file a read of the σ columns is refused (${refused ? `${refused.code}, no such column: ${refused.gone}` : "answered"})`, !!refused && refused.code === "42703" && refused.gone);
  await W.pg.exec(`insert into constituent_stats (idx, symbol, name, d, close, prev, pct1d, q_price, q_prev, q_time) values ('SP500', 'OLD1', 'Old row', '2026-12-08', 101.5, 100, 1.5, 102, 101.5, '2026-12-09T15:00:00Z'), ('TOPIX', 'OLD2.T', 'Old row', '2026-12-09', 2000, 1990, 0.5, null, null, null)`);
  const rowsBefore = (await W.pg.query("select * from constituent_stats order by idx, symbol")).rows;
  let twice = true; try { await W.pg.exec(sql); await W.pg.exec(sql); } catch (e) { twice = "refused, " + (e.code ?? "no code"); }
  const cols = (await W.pg.query(`select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = 'constituent_stats' and column_name = any($1) order by column_name`, [SIG])).rows;
  const type = Object.fromEntries(cols.map((c) => [c.column_name, c.data_type]));
  ck(`the file applies, and again without an error (${twice === true ? "both runs" : twice})`, sql !== "" && twice === true, twice);
  ck(`it adds the eight columns under fn_table_stats' names (${cols.map((c) => `${c.column_name} ${c.data_type}`).join(", ") || "none"}), each nullable with no default`,
    cols.length === 8 && cols.every((c) => c.is_nullable === "YES" && c.column_default === null) && ["sd63", "sd63x"].every((c) => type[c] === "double precision") && ["n63", "n63x"].every((c) => type[c] === "integer") && ["from63", "to63", "from63x", "to63x"].every((c) => type[c] === "date"), cols);
  const rowsAfter = (await W.pg.query("select * from constituent_stats order by idx, symbol")).rows;
  ck(`no row changes: the ${rowsBefore.length} rows of before read the same, with the new columns null`, rowsAfter.length === rowsBefore.length && rowsAfter.every((r, i) => JSON.stringify(strip(r)) === JSON.stringify(rowsBefore[i]) && SIG.every((c) => r[c] === null)), rowsAfter);
  const sqlBare = sql.replace(/--[^\n]*/g, "").trim();
  ck("the file adds columns and does nothing else: no table, function, schedule, policy, grant, update or delete", sqlBare !== "" && sqlBare.split(";").map((s) => s.trim()).filter(Boolean).every((s) => /^alter table constituent_stats add column if not exists [a-z0-9_]+ (double precision|integer|date)$/.test(s.replace(/\s+/g, " "))));
  await W.pg.exec("delete from constituent_stats");
  const NEW = W.pg;

  // ---- one day on a database: booked after 9 Dec's close, quoted in 10 Dec's session, booked after 10 Dec's close ----
  async function day(pg) {
    W.pg = pg; const out = {};
    const step = async (name, iso, end, phase, fn) => { at(iso); setWorld(end, phase); const y = Y.sent.length, s = W.sent.length; out[name] = { result: await fn(), yahoo: yahooData(y), crumb: Y.sent.slice(y).length - yahooData(y).length, db: W.sent.slice(s).map((x) => `${x.table} ${x.verb}`) }; };
    await step("booked9", "2026-12-09T22:50:00Z", "2026-12-09", "closed", () => istats.computeIndexStats("SP500"));
    out.rows9 = await rowsOf("SP500");
    await step("flow", "2026-12-10T15:30:00Z", "2026-12-09", "open", () => istats.refreshQuotes("SP500"));
    out.rowsFlow = await rowsOf("SP500");
    await step("routeOpen", "2026-12-10T15:31:00Z", "2026-12-09", "open", () => route.fn("SP500"));
    await step("booked10", "2026-12-10T22:50:00Z", "2026-12-10", "closed", () => istats.computeIndexStats("SP500"));
    out.rows10 = await rowsOf("SP500");
    await step("routeClosed", "2026-12-10T22:55:00Z", "2026-12-10", "closed", () => route.fn("SP500"));
    await step("twse", "2026-12-10T10:10:00Z", "2026-12-10", "tw", () => istats.computeIndexStats("TWSE"));
    out.rowsTw = await rowsOf("TWSE");
    await step("topix", "2026-12-10T07:20:00Z", "2026-12-10", "tk", () => istats.computeIndexStats("TOPIX"));
    await step("routeTopix", "2026-12-10T07:25:00Z", "2026-12-10", "tk", () => route.fn("TOPIX"));
    return out;
  }
  const N = await day(NEW);
  const stored = (rows, s) => rows.find((r) => r.symbol === s);
  const sigOf = (r) => r ? Object.fromEntries(SIG.map((c) => [c, r[c] ?? null])) : null;
  const wantOf = (s, end, kind, gap) => { const st = sigma.sigmaStats(booked(seriesOf(...s, end, kind, gap)), "price"); return { sd63: st.sd, n63: st.n, from63: st.from, to63: st.to, sd63x: st.sdx, n63x: st.nx, from63x: st.fromx, to63x: st.tox }; };
  const same = (got, w) => !!got && near(got.sd63, w.sd63) && near(got.sd63x, w.sd63x) && ["n63", "from63", "to63", "n63x", "from63x", "to63x"].every((c) => got[c] === w[c]);
  const fmt = (g) => g ? `σ ${g.sd63 == null ? "null" : g.sd63.toFixed(6)} (${g.n63}, ${g.from63}–${g.to63}), x ${g.sd63x == null ? "null" : g.sd63x.toFixed(6)} (${g.n63x}, ${g.from63x}–${g.to63x})` : "no row";

  console.log("\n[a member's σ: the statistics job (istats.ts computeIndexStats) on the new database, against sigma.ts on the same closes]");
  for (const [tag, rows, end] of [["booked after 9 Dec's close", N.rows9, "2026-12-09"], ["booked after 10 Dec's close", N.rows10, "2026-12-10"]]) {
    const off = US.filter(([s, , len]) => len >= 2).map(([s, seed, len, gap]) => ({ s, got: sigOf(stored(rows, s)), want: wantOf([seed, len], end, "us", gap ?? -1) })).filter((x) => !same(x.got, x.want));
    const aaa = stored(rows, "AAA");
    ck(`${tag}: each stored member's two windows are sigmaStats(closes, "price") on the closes Yahoo sent (${US.filter(([, , len]) => len >= 2).length - off.length} of ${US.filter(([, , len]) => len >= 2).length}; AAA ${fmt(sigOf(aaa))}); the newest window ends at the row's close (to63 ${aaa?.to63} = d ${aaa?.d}) and the other at the close before it (to63x ${aaa?.to63x})`,
      off.length === 0 && !!aaa && aaa.to63 === aaa.d && aaa.to63x === DAYS[DAYS.indexOf(end) - 1] && aaa.n63 === 63 && aaa.n63x === 63, off);
  }
  ck(`AAA's null close (Yahoo's gap, kept as a gap) is left out of its windows as sigma.ts leaves it: 63 changes, its window from ${stored(N.rows10, "AAA")?.from63}`, same(sigOf(stored(N.rows10, "AAA")), wantOf([1, 300], "2026-12-10", "us", 150)));
  const edge = ["E59", "E60", "E61"].map((s) => { const r = stored(N.rows10, s); return { s, n: r?.n63, use: sigma.usableSd(r?.sd63, r?.n63), nx: r?.n63x, usex: sigma.usableSd(r?.sd63x, r?.n63x), sd: r?.sd63 }; });
  ck(`the edge of SIGMA_MIN (${sigma.SIGMA_MIN}): ${edge.map((e) => `${e.s} n63 ${e.n} → usableSd ${e.use == null ? "null" : "a σ"}, n63x ${e.nx} → ${e.usex == null ? "null" : "a σ"}`).join("; ")}; at 59 a value is stored all the same (${edge[0].sd?.toFixed(6)})`,
    sigma.SIGMA_MIN === 60 && edge[0].n === 59 && typeof edge[0].sd === "number" && edge[0].use === null && edge[0].nx === 58 && edge[0].usex === null && edge[1].n === 60 && edge[1].use !== null && edge[1].nx === 59 && edge[1].usex === null && edge[2].n === 61 && edge[2].use !== null && edge[2].nx === 60 && edge[2].usex !== null, edge);
  const two = sigOf(stored(N.rows10, "TWO"));
  ck(`too few closes: two closes store one change and no σ (${fmt(two)}); one close, or none from Yahoo, stores no row (ONE ${stored(N.rows10, "ONE") ? "stored" : "none"}, ZERO ${stored(N.rows10, "ZERO") ? "stored" : "none"}), as before`,
    !!two && two.sd63 === null && two.n63 === 1 && two.from63 === null && two.to63 === "2026-12-10" && two.sd63x === null && two.n63x === 0 && two.from63x === null && two.to63x === "2026-12-09" && !stored(N.rows10, "ONE") && !stored(N.rows10, "ZERO"), two);
  const offTw = TW.map(([s, seed, len]) => ({ s, got: sigOf(stored(N.rowsTw, s)), want: wantOf([seed, len], "2026-12-10", "tw") })).filter((x) => !same(x.got, x.want)), tw = stored(N.rowsTw, "2330.TW");
  ck(`a Taipei member's windows are dated by its Taipei session (closeDay): 2330.TW ${fmt(sigOf(tw))}, d ${tw?.d}; its last bar is stamped ${new RealDate(Y.series["2330.TW"].at(-1).t * 1000).toISOString().slice(0, 16)} UTC (${TW.length - offTw.length} of ${TW.length} as sigmaStats)`,
    offTw.length === 0 && !!tw && tw.d === "2026-12-10" && tw.to63 === "2026-12-10" && tw.to63x === "2026-12-09" && new RealDate(Y.series["2330.TW"].at(-1).t * 1000).toISOString().slice(0, 10) === "2026-12-09", offTw);
  const kept = US.filter(([, , len]) => len >= 2).every(([s]) => JSON.stringify(sigOf(stored(N.rowsFlow, s))) === JSON.stringify(sigOf(stored(N.rows9, s))));
  ck(`the flow job's quotes during 10 Dec's session (refreshQuotes: ${N.flow.result}) leave every stored σ as the job booked it`, kept && /^SP500: 5 of 5 quoted/.test(N.flow.result));

  // the list of 1,201 booked after 10 Dec's close on a database: its constituents first, then the statistics job; the
  // job's writes to constituent_stats counted
  async function bigRun(pg) {
    W.pg = pg;
    await pg.query("insert into constituents (idx, symbol, name, name_en, sector, weight, as_of) select 'NDX', s, 'Name ' || s, 'Name ' || s, 'Stand-in', null, '2026-12-01' from json_array_elements_text($1::json) s on conflict do nothing", [JSON.stringify(BIG.map(([s]) => s))]);
    at("2026-12-10T22:50:00Z"); setWorld("2026-12-10", "closed", BIG);
    const s = W.sent.length, result = await istats.computeIndexStats("NDX");
    return { result, ups: W.sent.slice(s).filter((x) => x.table === "constituent_stats" && x.verb === "upsert").length, rows: await rowsOf("NDX") };
  }
  const PART = 500, parts = Math.ceil(BIG.length / PART);
  console.log("\n[a list of more than 500 names on the new database: written in parts of 500 rows, every row with its σ]");
  const NB = await bigRun(NEW);
  const offB = BIG.map(([s, seed, len, gap]) => ({ s, got: sigOf(stored(NB.rows, s)), want: wantOf([seed, len], "2026-12-10", "us", gap) })).filter((x) => !same(x.got, x.want));
  const sdPart = Array.from({ length: parts }, (_, p) => NB.rows.slice(p * PART, (p + 1) * PART).filter((r) => r.sd63 != null).length);
  ck(`a list of ${BIG.length} names, ${NB.rows.length} rows booked, goes to the database in ${NB.ups} writes (${parts} parts of at most ${PART}), and every row's eight fields are sigmaStats on its closes (${BIG.length - offB.length} of ${BIG.length}; rows with a σ in each part: ${sdPart.join(", ")}); its detail says nothing of σ columns (${!NB.result.includes("σ not stored")})`,
    NB.rows.length === BIG.length && NB.ups === parts && offB.length === 0 && sdPart.every((n) => n > 0) && !NB.result.includes("σ not stored"), offB.slice(0, 4).map((x) => ({ s: x.s, got: fmt(x.got), want: fmt(x.want) })));

  console.log("\n[no new request: what each run asked of Yahoo and of the database]");
  const yahooSrc = fs.readFileSync(path.join(FN, "_shared", "yahoo.ts"), "utf8"), sparkN = Number(/symbols\.length; i \+= (\d+)\) \{\n\s*const batch = symbols\.slice\(i, i \+ \1\);\n\s*const j = \(await getJson\(`\/v8\/finance\/spark/.exec(yahooSrc)?.[1] ?? NaN), quoteN = 100;
  const want = (names, quoted) => Math.ceil(names / sparkN) + Math.ceil(quoted / quoteN);
  const runs = [["booked9", 7, 5], ["booked10", 7, 5], ["twse", 2, 2], ["topix", 1, 1]].map(([k, n, q]) => ({ k, got: N[k].yahoo.length, want: want(n, q), db: N[k].db }));
  ck(`each statistics run asks Yahoo for its closes and quotes and nothing more, as the job of before (a spark request a ${sparkN} names, a quote request a ${quoteN}): ${runs.map((r) => `${r.k} ${r.got} (${r.want})`).join(", ")}; the route asks Yahoo nothing (${N.routeOpen.yahoo.length + N.routeClosed.yahoo.length + N.routeTopix.yahoo.length})`,
    runs.every((r) => r.got === r.want) && N.routeOpen.yahoo.length + N.routeClosed.yahoo.length + N.routeTopix.yahoo.length === 0, runs);
  // the job of before (main 244276c), run on this world: its requests to the database, one for one
  const OLD_DB = { booked: ["constituents select", "constituent_stats select", "constituent_stats upsert", "constituent_stats select", "breadth_history upsert"], topix: ["constituents select", "constituent_stats select", "sessions_cal select", "constituent_stats upsert", "constituent_stats select", "breadth_history upsert"] };
  ck(`and the database the same requests as the job of before, one for one (booked: ${N.booked10.db.join(", ")}; TOPIX: ${N.topix.db.length} requests)`,
    JSON.stringify(N.booked9.db) === JSON.stringify(OLD_DB.booked) && JSON.stringify(N.booked10.db) === JSON.stringify(OLD_DB.booked) && JSON.stringify(N.twse.db) === JSON.stringify(OLD_DB.booked) && JSON.stringify(N.topix.db) === JSON.stringify(OLD_DB.topix), { b: N.booked10.db, t: N.topix.db });

  console.log("\n[EQUITIES' route (api/index.ts indexStats as written) on the new database: each member row with its σ]");
  const ro = N.routeOpen.result, rc = N.routeClosed.result;
  const rowSig = (ans, s) => sigOf(ans?.rows?.find((r) => r.symbol === s));
  const offO = ["AAA", "E59", "E60", "E61", "TWO"].filter((s) => JSON.stringify(rowSig(ro, s)) !== JSON.stringify(sigOf(stored(N.rowsFlow, s))));
  const ao = ro?.rows?.find((r) => r.symbol === "AAA");
  ck(`during 10 Dec's session the rows are at their quotes (live ${JSON.stringify(ro?.live)}; AAA ${ao?.close} against ${ao?.prev}, ${ao?.pct1d?.toFixed(2)}%), and each carries the σ the job stored (${5 - offO.length} of 5), whose newest window ends at the booked close the day is measured from (to63 ${ao?.to63} = d ${ao?.d})`,
    !!ro?.live && ro.live.n === 5 && offO.length === 0 && ao.to63 === ao.d && ao.d === "2026-12-09" && Math.abs(ao.pct1d - 1.2) < 1e-3, { offO, live: ro?.live });
  const offC = ["AAA", "E59", "E60", "E61", "TWO"].filter((s) => JSON.stringify(rowSig(rc, s)) !== JSON.stringify(sigOf(stored(N.rows10, s))));
  const ac = rc?.rows?.find((r) => r.symbol === "AAA"), mv = [...(rc?.movers?.top ?? []), ...(rc?.movers?.bottom ?? [])];
  ck(`after 10 Dec's close the rows are at their booked closes (live ${JSON.stringify(rc?.live)}), each with the σ stored (${5 - offC.length} of 5), the window before the day's change ending at the close before it (to63x ${ac?.to63x}); MOVERS' rows carry the same (${mv.filter((r) => JSON.stringify(sigOf(r)) === JSON.stringify(rowSig(rc, r.symbol))).length} of ${mv.length})`,
    rc?.live === null && offC.length === 0 && ac.to63x === "2026-12-09" && ac.d === "2026-12-10" && mv.length > 0 && mv.every((r) => SIG.every((c) => c in r) && JSON.stringify(sigOf(r)) === JSON.stringify(rowSig(rc, r.symbol))), { offC });
  const keysOld = ["symbol", "name", "sector", "industry", "weight", "d", "close", "prev", "pct1d", "pct1w", "pct1m", "pct3m", "pct6m", "pct12m", "pct36m", "dma50", "dma200", "hi52", "lo52", "mcap", "volume", "adv3m", "turnover", "adv_turnover", "quote_at", "mf_up", "mf_down", "mf_net", "mf_d", "mf_at", "q_price", "q_prev", "q_time"];
  // IDX-2σb (11 Dec 2026): each row's day in σ, worked out here as MARKETS' rule reads (tablecore.ts): at its quote the
  // window up to its booked close, at its booked close the window before it, each only where it ends where it should
  // (to63 = d; to63x before d), no σ under 60 changes or of zero; MOVERS' rows the same as their rows
  const dayWant = (r, quote) => {
    const fits = r.to63 === r.d && (quote || (typeof r.to63x === "string" && r.to63x < r.d));
    if (!fits) return { z1d: null, zN: null, zFrom: null, zTo: null };
    const sd = quote ? r.sd63 : r.sd63x, n = quote ? r.n63 : r.n63x, ok = typeof sd === "number" && sd > 0 && n >= 60;
    return { z1d: ok && typeof r.pct1d === "number" ? r.pct1d / sd : null, zN: n, zFrom: ok ? (quote ? r.from63 : r.from63x) : null, zTo: ok ? (quote ? r.to63 : r.to63x) : null };
  };
  const dayOf = (r) => (r ? Object.fromEntries(DAY.map((c) => [c, c in r ? r[c] : "absent"])) : null);
  const dayOk = (r, quote) => { const g = dayOf(r), w = dayWant(r, quote); return !!g && near(g.z1d, w.z1d) && g.zN === w.zN && g.zFrom === w.zFrom && g.zTo === w.zTo; };
  const dayWords = (ans) => ["AAA", "E59", "E60", "E61", "TWO"].map((s) => { const r = ans?.rows?.find((x) => x.symbol === s); return `${s} ${r?.z1d == null ? "–" : r.z1d.toFixed(2)} (${r?.zN ?? "no"} changes${r?.zTo ? ` to ${r.zTo}` : ""})`; }).join(", ");
  const mvAll = (ans) => [...(ans?.movers?.top ?? []), ...(ans?.movers?.bottom ?? [])];
  ck(`IDX-2σb: each row's day in σ (z1d, zN, zFrom, zTo) by MARKETS' rule: during 10 Dec's session against the window up to the booked close (${dayWords(ro)}), after the close against the window before it (${dayWords(rc)}); a dash at 59 changes, a σ at 60; MOVERS' rows the same as their rows (${mvAll(rc).filter((r) => JSON.stringify(dayOf(r)) === JSON.stringify(dayOf(rc?.rows?.find((x) => x.symbol === r.symbol)))).length} of ${mvAll(rc).length})`,
    !!ro?.rows?.length && !!rc?.rows?.length && ro.rows.every((r) => dayOk(r, true)) && rc.rows.every((r) => dayOk(r, false)) && ro.rows.some((r) => typeof r.z1d === "number") && rc.rows.some((r) => typeof r.z1d === "number")
      && rc.rows.some((r) => r.z1d === null && r.zN === 59) && rc.rows.some((r) => typeof r.z1d === "number" && r.zN === 60) && mvAll(rc).length > 0 && mvAll(rc).every((r) => JSON.stringify(dayOf(r)) === JSON.stringify(dayOf(rc.rows.find((x) => x.symbol === r.symbol)))),
    { open: ro?.rows?.filter((r) => !dayOk(r, true)).map((r) => ({ s: r.symbol, got: dayOf(r), want: dayWant(r, true) })), closed: rc?.rows?.filter((r) => !dayOk(r, false)).map((r) => ({ s: r.symbol, got: dayOf(r), want: dayWant(r, false) })) });
  ck(`a field is added, none renamed or removed: a row carries every field of before (${keysOld.filter((k) => k in (ac ?? {})).length} of ${keysOld.length}) and the eight (${SIG.filter((k) => k in (ac ?? {})).length}); the answer's own fields are those of before (${Object.keys(rc ?? {}).join(",")})`,
    !!ac && keysOld.every((k) => k in ac) && SIG.every((k) => k in ac) && Object.keys(rc).join(",") === "idx,asOf,live,quoteAt,mfAt,mfD,breadth,sectors,movers,shorts,rows,members");

  // the re-check's gap (e), on the database itself: after 10 Dec's booking by a server of before (every row's σ still the
  // close of 9 Dec's, from the booking before it: C/ledger.md I2s-S9a) and before the statistics job's first σ booking of
  // the list (every σ column null: I2b-SIG-B1), the route's rows, MOVERS' among them, carry no number in z1d or zN; the
  // page draws the column only where a row does (lib/membersigma.ts hasMemberSigma), so it draws none. 10 Dec's σ put
  // back, the rows are as before, the column there again.
  {
    const pg0 = W.pg; W.pg = NEW;
    const keep = await rowsOf("SP500");
    const put = async (valOf) => { for (const r of keep) await W.pg.query(`update constituent_stats set ${SIG.map((c, i) => `${c} = $${i + 3}`).join(", ")} where idx = $1 and symbol = $2`, ["SP500", r.symbol, ...SIG.map((c) => valOf(r, c))]); };
    const closed = async () => { at("2026-12-10T22:55:00Z"); setWorld("2026-12-10", "closed"); return route.fn("SP500"); };
    const all = (ans) => [...(ans?.rows ?? []), ...mvAll(ans)], numbers = (ans) => all(ans).filter((r) => typeof r.z1d === "number" || typeof r.zN === "number").length;
    const nulls = (ans) => all(ans).every((r) => DAY.every((c) => c in r && r[c] === null));
    let stale = null, unbooked = null, back = null;
    try {
      await put((r, c) => stored(N.rows9, r.symbol)?.[c] ?? null); stale = await closed();
      await put(() => null); unbooked = await closed();
    } finally { await put((r, c) => r[c] ?? null); back = await closed(); W.pg = pg0; }
    const staleTo = [...new Set((stale?.rows ?? []).map((r) => `${r.d}/${r.to63}`))].join(", ");
    ck(`(e) the database with every row's σ an earlier close's (d/to63: ${staleTo}): the route's ${all(stale).length} rows carry no number in z1d or zN (${numbers(stale)}), all four null (${nulls(stale)}); with no σ booked (every σ column null): ${numbers(unbooked)} (${nulls(unbooked)}); 10 Dec's σ put back, each row's day in σ as before (${JSON.stringify((back?.rows ?? []).map(dayOf)) === JSON.stringify((rc?.rows ?? []).map(dayOf))}), a number in ${numbers(back)}`,
      all(stale).length > 0 && (stale?.rows ?? []).every((r) => r.d === "2026-12-10" && r.to63 === "2026-12-09") && numbers(stale) === 0 && nulls(stale) && all(unbooked).length > 0 && numbers(unbooked) === 0 && nulls(unbooked)
        && numbers(back) > 0 && JSON.stringify((back?.rows ?? []).map(dayOf)) === JSON.stringify((rc?.rows ?? []).map(dayOf)), { stale: all(stale).filter((r) => r.z1d != null || r.zN != null).map((r) => [r.symbol, r.z1d, r.zN]), unbooked: all(unbooked).filter((r) => r.z1d != null || r.zN != null).map((r) => [r.symbol, r.z1d, r.zN]) });
  }

  console.log("\n[rule S: the new server on the database of before (every file but this one)]");
  const B1 = await databaseBefore(), O = await day(B1.pg), OB = await bigRun(B1.pg);
  const tailRe = /, Yahoo 429s \d+$/;
  const detailNew = N.booked10.result, detailOld = O.booked10.result;
  ck(`the statistics job goes through and says in words that no σ was stored, never with the database's own message: "${detailOld}" (on the new database "${detailNew}")`,
    detailOld === detailNew.replace(tailRe, "") + ", σ not stored: the database has no σ columns" + detailNew.match(tailRe)?.[0] && !/could not find|does not exist|schema cache|PGRST/i.test(detailOld) && O.twse.result.includes("σ not stored") && O.topix.result.includes("σ not stored"), { detailOld, detailNew });
  const diff = (a, b) => a.length === b.length && a.every((r, i) => JSON.stringify(strip(r)) === JSON.stringify(strip(b[i])));
  // istats.ts upsertStats: the σ refused once, the parts after it go without it; so a database from before the file costs
  // one write more in all, whatever the number of parts
  const ups1 = (x) => x.db.filter((d) => d === "constituent_stats upsert").length;
  ck(`it writes every other column as on the new database, row for row (after 9 Dec's booking ${diff(O.rows9, N.rows9)}, the session's quotes ${diff(O.rowsFlow, N.rowsFlow)}, 10 Dec's booking ${diff(O.rows10, N.rows10)}, Taipei's ${diff(O.rowsTw, N.rowsTw)}, the list of ${BIG.length} ${diff(OB.rows, NB.rows)}: ${O.rows10.length}, ${O.rowsTw.length} and ${OB.rows.length} rows), and asks the database for one write more in all, not one more for each part of ${PART} rows (${ups1(O.booked10)} writes for 1 part, against ${ups1(N.booked10)} on the new database; ${OB.ups} for the ${parts} parts of ${BIG.length} rows, against ${NB.ups})`,
    diff(O.rows9, N.rows9) && diff(O.rowsFlow, N.rowsFlow) && diff(O.rows10, N.rows10) && diff(O.rowsTw, N.rowsTw) && O.rows10.length === 5 && O.rows10.every((r) => SIG.every((c) => !(c in r))) && ups1(O.booked10) === 2 && ups1(N.booked10) === 1 && O.booked10.yahoo.length === N.booked10.yahoo.length
      && diff(OB.rows, NB.rows) && OB.rows.length === BIG.length && OB.rows.every((r) => SIG.every((c) => !(c in r))) && parts === 3 && NB.ups === parts && OB.ups === parts + 1 && OB.result.includes("σ not stored"));
  // since IDX-2σb the route's day in σ (DAY) goes with the eight: on the database of before neither is there, and the page
  // draws no 1D σ column (web/src/lib/membersigma.ts hasMemberSigma)
  const plain = (ans) => JSON.stringify(ans, (k, v) => (SIG.includes(k) || DAY.includes(k) ? undefined : v));
  const routes = [O.routeOpen.result, O.routeClosed.result, O.routeTopix.result], carry = routes.flatMap((a) => [...(a?.rows ?? []), ...mvAll(a)]).filter((r) => [...SIG, ...DAY].some((c) => c in r)).length;
  ck(`EQUITIES' route answers as on the new database without the eight fields and the day in σ (during the session ${plain(O.routeOpen.result) === plain(ro)}, after the close ${plain(O.routeClosed.result) === plain(rc)}, TOPIX ${plain(O.routeTopix.result) === plain(N.routeTopix.result)}); no row carries one (${carry})`,
    !!O.routeClosed.result?.rows?.length && plain(O.routeOpen.result) === plain(ro) && plain(O.routeClosed.result) === plain(rc) && plain(O.routeTopix.result) === plain(N.routeTopix.result) && carry === 0);
  const hol = (x) => x.db.filter((d) => d === "sessions_cal select").length;
  ck(`the limit chip is worked out on both databases: the route's TOPIX answer reads the TSE's holidays once on each (${hol(N.routeTopix)} and ${hol(O.routeTopix)}), with the chip's columns read (the second set of columns, as the route of before read them there)`, hol(N.routeTopix) === 1 && hol(O.routeTopix) === 1);

  console.log("\n[rule S: the server of before (main 244276c) on the new database, statement by statement as its code asks]");
  // its reads of constituent_stats (api/index.ts indexStats' three sets of columns, the job's storedRows and keyRows),
  // and its writes (the job's upsert, the flow job's upsert): the keys it wrote are the new job's without the eight
  const COLS0 = "symbol,name,sector,industry,weight,d,close,prev,pct1d,pct1w,pct1m,pct3m,pct6m,pct12m,pct36m,dma50,dma200,hi52,lo52,mcap,volume,adv3m,turnover,adv_turnover,quote_at,mf_up,mf_down,mf_net,mf_d,mf_at";
  const LIM0 = "q_high,q_low,prev_vol,prev2_vol,prev_qt,lim_run,lim_d";
  const OLD_READS = [COLS0 + ",q_price,q_prev,q_time," + LIM0, COLS0 + ",q_price,q_prev,q_time", COLS0, "symbol,name,d,close,prev,q_price,q_prev,q_time,volume," + LIM0, "symbol,name,d,close"];
  const answers = async (pg) => { W.pg = pg; const out = []; for (const c of OLD_READS) { const r = await from("constituent_stats").select(c).eq("idx", "SP500").order("symbol").range(0, 999); out.push(r.error ? "refused" : JSON.stringify(r.data)); } return out; };
  const onNew = await answers(NEW), onOld = await answers(B1.pg);
  ck(`its five reads get the same rows on the new database as on the database of before (${onNew.filter((x, i) => x === onOld[i] && x !== "refused").length} of ${OLD_READS.length})`, onNew.every((x, i) => x === onOld[i] && x !== "refused"));
  W.pg = NEW; at("2026-12-11T22:50:00Z"); setWorld("2026-12-10", "closed");
  const s0 = W.sent.length; await istats.computeIndexStats("SP500"); const newKeys = W.sent.slice(s0).find((x) => x.verb === "upsert" && x.table === "constituent_stats")?.cols.split(",") ?? [];
  // the keys the job of before wrote on this world (its upsert's columns, recorded from main 244276c's istats.ts)
  const OLD_KEYS0 = ["idx", "symbol", "name", "sector", "industry", "weight", "d", "close", "prev", "pct1d", "pct1w", "pct1m", "pct3m", "pct6m", "pct12m", "pct36m", "dma50", "dma200", "hi52", "lo52", "updated_at", "mcap", "volume", "adv3m", "turnover", "adv_turnover", "quote_at", "q_price", "q_prev", "q_time", "q_high", "q_low", "mf_up", "mf_down", "mf_net", "mf_d", "mf_at", "earnings_at", "earnings_est", "prev_vol", "prev2_vol", "prev_qt"];
  const OLD_KEYS = newKeys.filter((k) => !SIG.includes(k));
  const before = await rowsOf("SP500");
  const oldWrite = await from("constituent_stats").upsert(before.map((r) => ({ ...Object.fromEntries(OLD_KEYS.map((k) => [k, k === "close" ? r.close * 2 : r[k]])) })), { onConflict: "idx,symbol" });
  const after = await rowsOf("SP500");
  ck(`its write (the job's keys of before, ${OLD_KEYS0.length}, which are the new job's ${newKeys.length} but the eight: ${JSON.stringify(OLD_KEYS) === JSON.stringify(OLD_KEYS0)}) is taken on the new database (${oldWrite.error ? "refused" : "taken"}) and leaves every σ as it was (${after.filter((r, i) => JSON.stringify(sigOf(r)) === JSON.stringify(sigOf(before[i]))).length} of ${after.length} rows), writing what it names (every close doubled: ${after.every((r, i) => r.close === before[i].close * 2)})`,
    !oldWrite.error && newKeys.length === OLD_KEYS.length + 8 && JSON.stringify(OLD_KEYS) === JSON.stringify(OLD_KEYS0) && after.length === before.length && after.every((r, i) => JSON.stringify(sigOf(r)) === JSON.stringify(sigOf(before[i])) && r.close === before[i].close * 2) && before.some((r) => r.sd63 != null));

  console.log("\n[a write the new database refuses for another reason than a missing column: the job fails as before]");
  // sigma.ts lacksSigmaCols takes only a database's words for a column that is not there (Postgres's "does not exist",
  // PostgREST's "Could not find the") for the σ's absence. Any other refusal stops the statistics job as before: istats.ts
  // throws "constituent_stats: …", which jobs/stats_deno.ts logs in job_runs and names in GitHub's public log in fixed
  // words (jobs/lib/statsrun.ts causeOf); the job does not write the rows again without the σ, nor say that the database
  // has no σ columns. Two stand-in refusals on the new database, each added here and removed after: a check on the σ's
  // values (no σ is below 0: it stands for any refusal that falls on the σ), on a list with no row yet, and a trigger
  // that refuses every row
  const statsrun = await import(url.pathToFileURL(path.join(ROOT, "jobs", "lib", "statsrun.ts")).href);
  const refusedRun = async () => {
    W.pg = NEW; at("2026-12-10T22:50:00Z"); setWorld("2026-12-10", "closed");
    const s = W.sent.length; let detail = null, err = null; W.code = null;
    try { detail = await istats.computeIndexStats("SP500"); } catch (e) { err = e; }
    return { detail, err, code: W.code, ups: W.sent.slice(s).filter((x) => x.table === "constituent_stats" && x.verb === "upsert").length, rows: (await rowsOf("SP500")).length };
  };
  const how = (r) => `${r.err ? `it fails, "${statsrun.causeOf(r.err)}"` : `it goes through${r.detail.includes("σ not stored") ? ", saying the database has no σ columns" : ""}`}, after ${r.ups} write${r.ups === 1 ? "" : "s"}; ${r.rows} rows written`;
  const asBefore = (r) => !!r.err && r.detail === null && statsrun.causeOf(r.err) === "a database write failed" && /^constituent_stats: /.test(r.err.message) && r.ups === 1 && r.rows === 0;
  await NEW.exec("delete from constituent_stats where idx = 'SP500'; alter table constituent_stats add constraint standin_sigma check (sd63 is null or sd63 < 0) not valid");
  const ra = await refusedRun();
  await NEW.exec("alter table constituent_stats drop constraint standin_sigma");
  ck(`a check the rows' σ break (Postgres's ${ra.code}): ${how(ra)}`, asBefore(ra) && ra.code === "23514");
  await NEW.exec("delete from constituent_stats where idx = 'SP500'; create function standin_refuse() returns trigger language plpgsql as $f$ begin raise exception 'stand-in refusal' using errcode = 'P0001'; end $f$; create trigger standin_refuse before insert or update on constituent_stats for each row execute function standin_refuse()");
  const rb = await refusedRun();
  await NEW.exec("drop trigger standin_refuse on constituent_stats; drop function standin_refuse()");
  ck(`a trigger that refuses every row (Postgres's ${rb.code}): ${how(rb)}`, asBefore(rb) && rb.code === "P0001");

  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("✗ the checks stopped (" + (e && e.name || "error") + "; MSIG_DEBUG=1 prints the stack here, never on GitHub)"); if (process.env.MSIG_DEBUG === "1") console.error(e && e.stack); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(1); });
