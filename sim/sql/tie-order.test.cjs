// TIE-1 (9 Dec 2026; PM A's rulings for IDX-4a-2, Q1): a name in two lists (the Nikkei 225 and TOPIX, the S&P 500 and
// the Nasdaq-100) has a row in each, and the readers that take every list's rows at once read them in pages of 1,000
// (selectAll: PostgREST's range, LIMIT and OFFSET). Ordered by a key that is not unique (symbol alone; the results date,
// then symbol), a twin pair that straddles a page boundary can come back as one row twice and its twin not at all:
// Postgres's sort is not stable, and a bounded sort (the first page's) and a full one (the next page's) put a tie in
// different orders. Here on PGlite (Postgres inside Node), with `constituent_stats` as its migrations make it (its key,
// its index on the results date, every column), in worlds of about 3,000 rows (the seven lists' size) whose twin pairs
// sit across the boundaries at 1,000 and 2,000, and whose rows are stored list by list (each list's job writes its
// own): first that the order of before (symbol alone; date then symbol) loses a twin there, which is what makes these
// worlds a test at all; then the readers as written, each once in each world:
//   - the news alerts' companies (_shared/newsalerts.ts loadUniverse, the module itself, its database client the
//     stand-in below): every row once, each company's lists in NAME_ORDER (watchrow.ts) with the Nikkei 225 kept for
//     every twin, so a headline that names one by its one-word alias (ALIAS_INDICES) still finds it;
//   - the results calendar (api/index.ts earnings, the function as the file writes it, run with the server's own
//     helpers; api/index.ts cannot load whole under Node): each company once, its lists in NAME_ORDER ("NK225, TOPIX",
//     "SP500, NDX" in the row's tooltip), its name, sector, market cap and date (with Yahoo's conf./est. mark on it)
//     from the first of them, whichever twin the database returns first (a Tokyo twin whose TOPIX row has the earlier
//     date; a US twin whose Nasdaq-100 row sorts first), and the answer in the order of those dates;
//   - WATCHLIST's read (api/index.ts watchList, its selectCols as written), asked for every name: more than the 200 a
//     watchlist holds, which keep its read under one page on live, so that its order is held across a boundary too.
// The stand-in client turns supabase-js's chain into the SQL PostgREST runs (json_agg over the ordered, limited select)
// and records every request. No live database is touched. From sim/sql:  npm test
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path"), os = require("os"), url = require("url"), Module = require("node:module");
const ROOT = path.join(__dirname, "..", ".."), FN = path.join(ROOT, "supabase", "functions"), MIG = path.join(ROOT, "supabase", "migrations");
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail) : "")); } };

// ---- the stand-in supabase-js client: the chain becomes PostgREST's SQL on the world in use ----
const W = { pg: null, sent: [] };
const ident = (c) => { const s = String(c).trim(); if (!/^[a-z_][a-z_0-9]*$/.test(s)) throw new Error("stand-in: not a column: " + s); return s; };
const lit = (v) => (v === null ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
function from(table) {
  const st = { table: ident(table), cols: "*", where: [], order: [], limit: null, offset: 0, one: false };
  const op = (sym) => (c, v) => { st.where.push(`${ident(c)} ${sym} ${lit(v)}`); return q; };
  const q = {
    select: (c = "*") => { st.cols = c; return q; },
    eq: op("="), neq: op("<>"), gt: op(">"), gte: op(">="), lt: op("<"), lte: op("<="),
    in: (c, vs) => { st.where.push(vs.length ? `${ident(c)} in (${vs.map(lit).join(", ")})` : "false"); return q; },
    // PostgREST's order: ascending unless told, Postgres's own place for nulls unless told
    order: (c, o = {}) => { st.order.push(`${ident(c)} ${o.ascending === false ? "desc" : "asc"}${o.nullsFirst === true ? " nulls first" : o.nullsFirst === false ? " nulls last" : ""}`); return q; },
    range: (a, b) => { st.offset = a; st.limit = b - a + 1; return q; },
    limit: (n) => { st.limit = n; return q; },
    maybeSingle: () => { st.one = true; return q; },
    then: (res, rej) => run(st).then(res, rej),
  };
  return q;
}
async function run(st) {
  const cols = st.cols === "*" ? "*" : st.cols.split(",").map(ident).join(", ");
  const inner = `select ${cols} from ${st.table}${st.where.length ? " where " + st.where.join(" and ") : ""}${st.order.length ? " order by " + st.order.join(", ") : ""}${st.limit != null ? " limit " + st.limit : ""}${st.offset ? " offset " + st.offset : ""}`;
  W.sent.push({ table: st.table, order: st.order.map((o) => o.replace(/ asc$/, "")).join(","), offset: st.offset, limit: st.limit });
  try {
    const rows = (await W.pg.query(`select coalesce(json_agg(t), '[]'::json) as rows from (${inner}) t`)).rows[0].rows;
    return { data: st.one ? rows[0] ?? null : rows, error: null };
  } catch (e) { return { data: null, error: { message: String(e.message) } }; }
}
const client = { from, rpc: () => { throw new Error("stand-in: no rpc in these worlds"); } };

// the server's modules under Node: npm:@supabase/supabase-js@2 is the stand-in above, any other npm: package is empty;
// Deno's variables are stand-ins (db.ts reads two)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "orrery-tie-"));
fs.writeFileSync(path.join(tmp, "supabase.mjs"), "export function createClient() { return globalThis.__tieClient; }\n");
fs.writeFileSync(path.join(tmp, "empty.mjs"), "export default {};\n");
globalThis.__tieClient = client;
globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: "https://standin.invalid", SUPABASE_SERVICE_ROLE_KEY: "standin" })[k] } };

// ---- the table as its migrations make it ----
const tableSql = (name) => {
  const out = [];
  for (const f of fs.readdirSync(MIG).filter((x) => x.endsWith(".sql")).sort()) {
    const text = fs.readFileSync(path.join(MIG, f), "utf8").replace(/--[^\n]*/g, "");
    for (const s of text.split(/;\s*\n/)) if (new RegExp(`^\\s*(create table if not exists ${name}\\b|alter table ${name}\\b|create (unique )?index [^;]*\\bon ${name}\\b)`, "i").test(s)) out.push(s.trim() + ";");
  }
  return out.join("\n");
};

// ---- the worlds ----
const NOW = Date.parse("2026-12-09T00:00:00Z"), T0 = "2026-12-15T06:00:00Z";
const pad = (n) => String(n).padStart(4, "0");
// `n` rows: one each for most symbols (filler: TOPIX two in three, NK225 the rest), twin pairs at `at` (the positions of
// their first row in the order symbol, idx); stored list by list, `first` list's rows first; then two more pairs, which
// sort after them by symbol and by date: a Tokyo pair whose TOPIX row has the earlier results date (so it comes first
// however the rows are ordered), and a US pair on one date whose Nasdaq-100 row sorts before its S&P 500 row by list;
// and a name in TOPIX alone whose date falls between the Tokyo pair's two, so the answer's order shows which of the
// pair's rows placed it. A twin's two rows differ in every figure a reader takes from one of them, so the one it took
// shows.
const D1 = "2026-12-16T06:00:00Z", D1B = "2026-12-16T18:00:00Z", D2 = "2026-12-17T06:00:00Z", D3 = "2026-12-17T21:00:00Z";
const EXTRA = [
  { idx: "TOPIX", symbol: "T9001.T", name: "ヴァルデン重工", sector: "Machinery", mcap: 2.9e12, earnings_at: D1, earnings_est: false },
  { idx: "NK225", symbol: "T9001.T", name: "Valden Heavy Industries", sector: "Industrials", mcap: 3e12, earnings_at: D2, earnings_est: true },
  { idx: "TOPIX", symbol: "T9002.T", name: "Orvane Chemical", sector: "Chemicals", mcap: 1.5e12, earnings_at: D1B, earnings_est: false },
  { idx: "NDX", symbol: "UZZZ", name: "Uzzle Systems (the Nasdaq-100's row)", sector: "Technology", mcap: 2.1e12, earnings_at: D3, earnings_est: false },
  { idx: "SP500", symbol: "UZZZ", name: "Uzzle Systems Inc.", sector: "Information Technology", mcap: 2e12, earnings_at: D3, earnings_est: true },
];
const ALIASES = ["Quorvath", "Zelvanta", "Brindlemoor", "Ostravelle"];
function tokyoWorld(n, at, first) {
  const rows = [], twins = [];
  let pos = 0, k = 0;
  while (pos < n) {
    const sym = "S" + pad(k) + ".T";
    if (at.includes(pos)) {
      const word = ALIASES[twins.length % ALIASES.length];
      twins.push({ symbol: sym, alias: word });
      rows.push({ idx: "NK225", symbol: sym, name: `${word} Motor Corporation`, sector: "Automobiles", mcap: 4.5e12, earnings_at: T0, earnings_est: true });
      rows.push({ idx: "TOPIX", symbol: sym, name: `${word}自動車`, sector: "Transportation Equipment", mcap: 4.4e12, earnings_at: T0, earnings_est: false });
      pos += 2;
    } else { rows.push({ idx: k % 3 ? "TOPIX" : "NK225", symbol: sym, name: `Filler ${pad(k)} Co.`, sector: null, mcap: 1e9, earnings_at: T0, earnings_est: null }); pos += 1; }
    k++;
  }
  const other = first === "NK225" ? "TOPIX" : "NK225";
  return { rows: [...rows.filter((r) => r.idx === first), ...rows.filter((r) => r.idx === other), ...EXTRA], twins };
}
async function load(world) {
  W.pg = new PGlite();
  await W.pg.exec(tableSql("constituent_stats") + "\ncreate table quotes_latest (symbol text primary key, price double precision);");
  const all = world.rows;
  for (let i = 0; i < all.length; i += 500) {
    const vals = all.slice(i, i + 500).map((r) => `(${[r.idx, r.symbol, r.name, r.sector, r.mcap, r.earnings_at, r.earnings_est, "2026-12-07", 1000].map(lit).join(", ")})`).join(",\n");
    await W.pg.exec(`insert into constituent_stats (idx, symbol, name, sector, mcap, earnings_at, earnings_est, d, close) values ${vals};`);
  }
  await W.pg.exec(`insert into quotes_latest values ('USDJPY=X', 150), ('KRW=X', 1400), ('HKD=X', 7.8), ('CNY=X', 7.2), ('EURUSD=X', 1.08), ('GBPUSD=X', 1.27); analyze constituent_stats;`);
  W.sent = [];
}
// the order of before, paged as selectAll pages it: which of the twins' rows come back
async function pagedOld(order, where = "") {
  const out = [];
  for (let off = 0; ; off += 1000) {
    const r = (await W.pg.query(`select coalesce(json_agg(t), '[]'::json) as rows from (select idx, symbol from constituent_stats where idx <> 'TWSE'${where} order by ${order} limit 1000 offset ${off}) t`)).rows[0].rows;
    out.push(...r); if (r.length < 1000) break;
  }
  return out;
}
const key = (r) => r.idx + " " + r.symbol;
const once = (rows) => { const seen = new Map(); for (const r of rows) seen.set(key(r), (seen.get(key(r)) ?? 0) + 1); return seen; };
// the planted twins' positions in a unique order: the world is what it says
const positions = async (twins, order) => {
  const r = (await W.pg.query(`select symbol, idx, (row_number() over (order by ${order}) - 1)::int as p from constituent_stats where idx <> 'TWSE'`)).rows;
  return twins.map((t) => r.filter((x) => x.symbol === t.symbol).map((x) => x.p).sort((a, b) => a - b).join("/"));
};
// what the order of before did to the twins at the boundaries
const lostIn = (got, world) => world.twins.map((t) => { const n = once(got); const nk = n.get("NK225 " + t.symbol) ?? 0, tp = n.get("TOPIX " + t.symbol) ?? 0; return nk === 1 && tp === 1 ? null : `${t.symbol} NK225 ×${nk}, TOPIX ×${tp}`; }).filter(Boolean);

// a function of api/index.ts as the file writes it, its types stripped, run with the server's own helpers in scope
const api = fs.readFileSync(path.join(FN, "api", "index.ts"), "utf8");
const fnSrc = (head) => { const i = api.indexOf(head); if (i < 0) return ""; const j = api.indexOf("\n}\n", i); return j < 0 ? "" : api.slice(i, j + 2); };
// an argument as written: from `start` to the comma or closing parenthesis that ends it
const argAt = (src, start) => {
  let d = 0, q = null;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === "`") q = c;
    else if ("([{".includes(c)) d++;
    else if (")]}".includes(c)) { if (d === 0) return src.slice(start, i); d--; }
    else if (c === "," && d === 0) return src.slice(start, i);
  }
  return "";
};

(async () => {
  if (typeof Module.registerHooks !== "function" || typeof Module.stripTypeScriptTypes !== "function") { console.log("✗ this Node has no module.registerHooks or stripTypeScriptTypes (22.15 or later is needed)"); process.exit(1); }
  Module.registerHooks({ resolve: (spec, ctx, next) => spec.startsWith("npm:") ? { url: url.pathToFileURL(path.join(tmp, spec.startsWith("npm:@supabase/supabase-js@") ? "supabase.mjs" : "empty.mjs")).href, format: "module", shortCircuit: true } : next(spec, ctx) });
  const shared = (f) => url.pathToFileURL(path.join(FN, "_shared", f)).href;
  const paging = await import(shared("paging.ts")), watchrow = await import(shared("watchrow.ts"));
  let worldNo = 0;
  const newsalerts = async () => import(shared("newsalerts.ts") + "?world=" + ++worldNo);   // a module of its own per world: loadUniverse keeps its companies six hours

  console.log("\n[the worlds: constituent_stats as its migrations make it, twin pairs across the page boundaries, the order of before losing a twin]");
  const ddl = tableSql("constituent_stats");
  ck(`the table is the migrations' (${ddl.split(";\n").length} statements: its key (idx, symbol), its index on the results date, every column added since)`, /primary key \(idx, symbol\)/.test(ddl) && /create index if not exists constituent_stats_earnings on constituent_stats \(earnings_at\)/.test(ddl) && /add column if not exists earnings_at/.test(ddl) && /add column if not exists q_time/.test(ddl), ddl.slice(0, 200));
  const WORLDS = [["A", 3050, "NK225"], ["B", 3000, "TOPIX"]].map(([name, n, first]) => ({ name, n, first, world: tokyoWorld(n, [999, 1999], first) }));
  for (const w of WORLDS) {
    await load(w.world);
    const pos = await positions(w.world.twins, "symbol, idx"), oldU = await pagedOld("symbol"), oldE = await pagedOld("earnings_at, symbol", ` and earnings_at >= '${new Date(NOW - 86400e3).toISOString()}' and earnings_at <= '${new Date(NOW + 21 * 86400e3).toISOString()}'`);
    w.lostU = lostIn(oldU, w.world); w.lostE = lostIn(oldE, w.world);
    ck(`world ${w.name}: ${w.world.rows.length} rows stored list by list, ${w.first}'s first; its twin pairs at ${pos.join(" and ")} straddle the pages' boundaries; paged in the order of before, symbol alone loses a twin (${w.lostU.join("; ") || "none"}), and so does results date then symbol (${w.lostE.join("; ") || "none"})`,
      JSON.stringify(pos) === JSON.stringify(["999/1000", "1999/2000"]) && w.lostU.length > 0 && w.lostE.length > 0, { pos, lostU: w.lostU, lostE: w.lostE });
  }
  ck(`between them the worlds lose each list's row: TOPIX's in world A, the Nikkei 225's (and with it the one-word alias) in world B`, WORLDS[0].lostU.some((x) => /TOPIX ×0/.test(x)) && WORLDS[1].lostU.some((x) => /NK225 ×0/.test(x)), WORLDS.map((w) => w.lostU));

  console.log("\n[the news alerts' companies: newsalerts.ts loadUniverse as written]");
  for (const w of WORLDS) {
    await load(w.world);
    const N = await newsalerts();
    let u = null, threw = ""; try { u = await N.loadUniverse(); } catch (e) { threw = String(e.message); }
    const companies = u?.companies ?? [], bySym = new Map(companies.map((c) => [c.symbol, c]));
    const want = new Map(); for (const r of w.world.rows) want.set(r.symbol, [...(want.get(r.symbol) ?? []), r.idx]);
    const asked = W.sent.filter((s) => s.table === "constituent_stats");
    const wrong = [...want].filter(([s, l]) => { const c = bySym.get(s); return !c || c.idxs.length !== l.length || [...l].sort().join() !== [...c.idxs].sort().join(); }).map(([s]) => `${s} ${JSON.stringify(bySym.get(s)?.idxs ?? null)}`);
    ck(`world ${w.name}: every row once, in ${asked.length} pages (order ${asked[0]?.order ?? "–"}): ${companies.length} companies of ${want.size}, each with each of its lists once (${wrong.length} not${wrong.length ? ": " + wrong.slice(0, 4).join(", ") : ""})${threw ? "; it threw: " + threw : ""}`,
      !threw && companies.length === want.size && wrong.length === 0 && asked.length === Math.ceil((w.world.rows.length + 1) / 1000), { wrong: wrong.slice(0, 8), threw });
    const tw = w.world.twins.map((t) => ({ ...t, c: bySym.get(t.symbol) }));
    ck(`world ${w.name}: each twin's lists in NAME_ORDER, the Nikkei 225's kept (${tw.map((t) => `${t.symbol} ${t.c ? t.c.idxs.join(", ") : "missing"}`).join("; ")}); its name the Nikkei 225 row's and its size the larger twin's (${tw.map((t) => `"${t.c?.name}" USD ${t.c ? Math.round(t.c.mcapUsd / 1e9) : "–"}bn`).join("; ")})`,
      tw.every((t) => t.c && JSON.stringify(t.c.idxs) === '["NK225","TOPIX"]' && t.c.name === `${t.alias} Motor Corporation` && t.c.short === `${t.alias} Motor` && t.c.mcapUsd === 4.5e12 / 150), tw.map((t) => t.c));
    const vd = bySym.get("T9001.T"), uz = bySym.get("UZZZ");
    ck(`world ${w.name}: the other two pairs alike: ${vd ? `"${vd.name}" ${vd.idxs.join(", ")}` : "T9001.T missing"} (the Nikkei 225 row's, though TOPIX's has the earlier date), ${uz ? `"${uz.name}" ${uz.idxs.join(", ")}` : "UZZZ missing"} (the S&P 500 row's, though the Nasdaq-100's sorts first by list), each at the larger twin's size`,
      !!vd && vd.name === "Valden Heavy Industries" && JSON.stringify(vd.idxs) === '["NK225","TOPIX"]' && vd.mcapUsd === 3e12 / 150 && !!uz && uz.name === "Uzzle Systems Inc." && JSON.stringify(uz.idxs) === '["SP500","NDX"]' && uz.mcapUsd === 2.1e12, { vd, uz });
    const heads = tw.map((t) => [`${t.alias} lifts its profit outlook as the yen weakens`, t.symbol]), tagged = heads.map(([h, s]) => ({ h, s, got: N.tagHeadline(h, companies) }));
    ck(`world ${w.name}: a headline that names a twin by its one-word alias finds it (${tagged.map((x) => `"${x.h.split(" ")[0]} …" ${JSON.stringify(x.got)}`).join("; ")})`, tagged.every((x) => x.got.includes(x.s)), tagged);
  }

  console.log("\n[the results calendar: api/index.ts earnings as written]");
  const earnSrc = fnSrc("async function earnings(days: number) {");
  ck(`the function is in the file (${earnSrc.split("\n").length} lines)`, earnSrc.length > 200, earnSrc.slice(0, 80));
  class StandInDate extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }
  for (const w of WORLDS) {
    await load(w.world);
    const N = await newsalerts();
    const scope = { ...paging, ...watchrow, db: client, loadUniverse: N.loadUniverse, CCY: N.CCY, Date: StandInDate };
    let out = null, threw = "";
    try { const earnings = new Function(...Object.keys(scope), Module.stripTypeScriptTypes(earnSrc) + "\nreturn earnings;")(...Object.values(scope)); out = await earnings(21); } catch (e) { threw = String(e.message).slice(0, 200); }
    const rows = out?.rows ?? [], bySym = new Map(rows.map((r) => [r.symbol, r]));
    const want = new Map(); for (const r of w.world.rows) want.set(r.symbol, [...(want.get(r.symbol) ?? []), r.idx]);
    const asked = W.sent.filter((s) => s.table === "constituent_stats"), dup = rows.length - bySym.size;
    const wrong = [...want].filter(([s, l]) => { const r = bySym.get(s); return !r || r.indices.length !== l.length || [...l].sort().join() !== [...r.indices].sort().join(); }).map(([s]) => `${s} ${JSON.stringify(bySym.get(s)?.indices ?? null)}`);
    ck(`world ${w.name}: each company once (${rows.length} rows, ${bySym.size} companies of ${want.size}, ${dup} twice), with each of its lists (${wrong.length} not${wrong.length ? ": " + wrong.slice(0, 4).join(", ") : ""}), in ${asked.filter((s) => s.order.startsWith("earnings_at")).length} pages (order ${asked.find((s) => s.order.startsWith("earnings_at"))?.order ?? "–"})${threw ? "; it threw: " + threw : ""}`,
      !threw && rows.length === want.size && dup === 0 && wrong.length === 0, { wrong: wrong.slice(0, 8), threw });
    // the tooltip's words before the credit (Earnings.tsx, NewsPhone.tsx): `${name} (${symbol}) · ${indices.join(", ")}`
    const tip = (r) => r ? `${r.name} (${r.symbol}) · ${r.indices.join(", ")}` : "missing";
    const tokyo = [...w.world.twins.map((t) => ({ s: t.symbol, name: `${t.alias} Motor Corporation`, sector: "Automobiles", usd: 4.5e12 / 150, at: T0, est: true })), { s: "T9001.T", name: "Valden Heavy Industries", sector: "Industrials", usd: 3e12 / 150, at: D2, est: true }];
    const sameAt = (a, b) => !!a && Date.parse(a) === Date.parse(b);
    ck(`world ${w.name}: a Tokyo twin's row is the Nikkei 225 row's, its name, sector, size and date with Yahoo's mark on it, whichever twin comes first (T9001.T's TOPIX row has the earlier date), and its lists read "NK225, TOPIX" (${tokyo.map((t) => tip(bySym.get(t.s))).join("; ")})`,
      tokyo.every((t) => { const r = bySym.get(t.s); return r && r.name === t.name && r.sector === t.sector && r.mcapUsd === t.usd && sameAt(r.at, t.at) && r.estimate === t.est && JSON.stringify(r.indices) === '["NK225","TOPIX"]'; }), tokyo.map((t) => bySym.get(t.s) ?? null));
    // the answer in the order of its rows' dates: T9001.T at its Nikkei 225 row's date, after T9002.T's, though its
    // TOPIX row, read first, is dated before it (the page sorts by day again, but not within one time)
    const ats = rows.map((r) => Date.parse(r.at)), inOrder = ats.every((t, i) => i === 0 || ats[i - 1] <= t);
    ck(`world ${w.name}: the answer in the order of its dates (${rows.slice(-3).map((r) => `${r.symbol} ${r.at.slice(5, 16)}`).join(", ")} last)`, !threw && inOrder && rows.length > 3, rows.slice(-4).map((r) => [r.symbol, r.at]));
    const us = bySym.get("UZZZ");
    ck(`world ${w.name}: a US twin's row is the S&P 500 row's, though the Nasdaq-100's sorts first by list, and its lists read "SP500, NDX" (${tip(us)}, ${us?.sector}, USD ${us ? us.mcapUsd / 1e9 : "–"}bn)`,
      !!us && us.name === "Uzzle Systems Inc." && us.sector === "Information Technology" && us.mcapUsd === 2e12 && us.estimate === true && JSON.stringify(us.indices) === '["SP500","NDX"]', us ?? null);
  }

  console.log("\n[WATCHLIST's read: api/index.ts watchList's selectCols as written, asked for every name of the world]");
  const wl = fnSrc("async function watchList(userId: string) {"), mark = "selectCols<StatLike & LimitStat>((cols) => ", at = wl.indexOf(mark), body = at < 0 ? "" : argAt(wl, at + mark.length);
  ck(`the read is in the file: ${body || "not found"}`, /^db\.from\("constituent_stats"\)/.test(body), body);
  for (const w of WORLDS) {
    await load(w.world);
    const syms = [...new Set(w.world.rows.map((r) => r.symbol))];
    let rows = [], threw = "";
    try { const build = new Function("db", "syms", "return (cols) => " + body)(client, syms); rows = (await paging.selectCols(build, ["idx,symbol,name,sector,d,q_time"])).rows; } catch (e) { threw = String(e.message).slice(0, 200); }
    const want = w.world.rows.filter((r) => syms.includes(r.symbol)), n = once(rows), off = want.filter((r) => n.get(key(r)) !== 1).map((r) => `${key(r)} ×${n.get(key(r)) ?? 0}`);
    const asked = W.sent.filter((s) => s.table === "constituent_stats");
    ck(`world ${w.name}: ${syms.length} names (a watchlist holds 200), ${want.length} rows, each once (${off.length} not${off.length ? ": " + off.join(", ") : ""}), in ${asked.length} pages (order ${asked[0]?.order ?? "–"})${threw ? "; it threw: " + threw : ""}`, !threw && rows.length === want.length && off.length === 0 && want.length > 1000, { off, threw });
  }

  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log("✗ the checks stopped: " + String(e && e.stack).slice(0, 600)); process.exit(1); });
