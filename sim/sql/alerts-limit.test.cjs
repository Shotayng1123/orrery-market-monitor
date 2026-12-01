// A stock alert at Tokyo's daily price limit (migration 20261201000003; slice L-5 of C/limit-chip-plan.md), on PGlite
// with the alerts table as its own migrations make it. Rule S (flow/flow.md §2.4): the server of before (main 6baee9d)
// answers and pushes the same on the new database: its statements (the stock scans' upsert, the push's three reads and
// its marks, the alerts route and WATCHLIST's feed), run on a database without the migration and on one with it, give
// the same rows. Before the migration the new server's reads with the new columns are refused as a database refuses
// them (so it reads the columns there are). The migration adds three columns, nullable and with no default, and a check
// that keeps a limit to a stock alert; it changes no row, and a second run changes nothing. Afterwards the new server's
// writes are stored as written, and the server of before, which names none of them, leaves them as they were. A limit
// the new server finds or drops while the alert's figure and words stand is stored alone (L5m-E1): every other column,
// upd included, stays as the server of before left it.
// From sim/sql:  npm test
const { PGlite } = require("@electric-sql/pglite");
const fs = require("fs"), path = require("path");
let pass = 0, fail = 0;
const ck = (name, cond, detail) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail) : "")); } };
const MIG = path.join(__dirname, "..", "..", "supabase", "migrations"), FILE = "20261201000003_alerts_limit.sql";
const mig = (f) => fs.readFileSync(path.join(MIG, f), "utf8");
// the table as its migrations make it (the σ migration also makes the tables of its own, on the two it reads)
async function base() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create table instruments (symbol text primary key, name text not null default '', cls text not null default 'Futures', grp text not null, market text not null default 'CME', active boolean not null default true);
    create table prices_daily (symbol text not null references instruments(symbol), d date not null, close double precision not null, primary key (symbol, d));`);
  for (const f of ["20261107000005_alerts.sql", "20261115000002_news_alerts.sql", "20261118000001_push.sql", "20261120000001_sigma_moves.sql"]) await db.exec(mig(f));
  await db.exec(`insert into alerts (id, at, upd, d, symbol, name, kind, pct, price, market, msg, pushed_at, sigma, note, pushed_sigma) values
    (1, '2026-11-18T00:20:00Z', '2026-11-18T00:20:00Z', '2026-11-18', '5838.T', 'Rakuten Bank', 'stock', -7.2, 5568, 'TSE', 'Rakuten Bank down 7.2% intraday', '2026-11-18T00:21:00Z', null, null, null),
    (2, '2026-11-18T00:30:00Z', '2026-11-18T00:30:00Z', '2026-11-18', 'USDJPY=X', 'USD/JPY', 'sigma', 1.57, 158.4, 'FX', 'USD/JPY +1.6% · 2.7σ · 158.400', '2026-11-18T00:31:00Z', 2.7, 'σ of 63 daily changes', 2.5),
    (3, '2026-11-18T00:40:00Z', '2026-11-18T00:40:00Z', '2026-11-18', '^N225', 'Nikkei 225', 'index', -3.4, 48000, 'TSE', 'Nikkei 225 down 3.4%', null, null, null, null),
    (4, '2026-11-17T20:00:00Z', '2026-11-17T20:00:00Z', '2026-11-17', 'MU', 'Micron Technology', 'stock', -9.8, 795.23, 'NYSE', 'Micron Technology down 9.8% intraday', null, null, null, null);
    select setval('alerts_id_seq', 4);`);
  return db;
}
// the server of before, statement by statement as PostgREST runs what its code asks (alerts.ts, push.ts, api/index.ts at
// 6baee9d): a stock scan's upsert of a moved alert and of a new one, the push's reads and marks, the route and the feed
const OLD = [
  `insert into alerts (d, at, symbol, name, kind, pct, price, market, msg, upd) values ('2026-11-18', '2026-11-18T00:20:00Z', '5838.T', 'Rakuten Bank', 'stock', -16.666666666666664, 5000, 'TSE', 'Rakuten Bank down 17% intraday', '2026-11-18T01:40:00Z')
     on conflict (symbol, d, kind) do update set d = excluded.d, at = excluded.at, name = excluded.name, pct = excluded.pct, price = excluded.price, market = excluded.market, msg = excluded.msg, upd = excluded.upd`,
  `insert into alerts (d, at, symbol, name, kind, pct, price, market, msg, upd) values ('2026-11-18', '2026-11-18T01:45:00Z', '7203.T', 'Toyota Motor', 'stock', 16.7, 3487, 'TSE', 'Toyota Motor up 17% intraday', '2026-11-18T01:45:00Z')
     on conflict (symbol, d, kind) do update set d = excluded.d, at = excluded.at, name = excluded.name, pct = excluded.pct, price = excluded.price, market = excluded.market, msg = excluded.msg, upd = excluded.upd`,
  `select id, at, symbol, name, kind, pct, msg, sigma, note, pushed_sigma from alerts where pushed_at is null and at >= '2026-11-17T23:50:00Z' order by at limit 40`,
  `select id, at, symbol, name, kind, pct, msg, sigma, note, pushed_sigma from alerts where kind = 'sigma' and pushed_at is not null and upd >= '2026-11-17T23:50:00Z' order by upd limit 40`,
  `update alerts set pushed_at = '2026-11-18T01:46:00Z' where id in (3, 5)`,
  `update alerts set pushed_sigma = 2.7 where id = 2`,
  `select id, at, upd, d, symbol, name, kind, pct, price, market, msg, url, sigma, note from alerts where kind <> 'sigma' or sigma >= 2.5 or sigma <= -2.5 order by at desc, id desc limit 20`,
  `select id, at, d, symbol, name, kind, pct, market, msg, url, sigma, note from alerts where symbol in ('5838.T', 'MU') and (kind <> 'sigma' or sigma >= 2.5 or sigma <= -2.5) order by at desc limit 40`,
  `select id, at, upd, d, symbol, name, kind, pct, price, market, msg, url, sigma, note, pushed_at, pushed_sigma from alerts order by id`,
];
const run = async (db, list) => { const out = []; for (const q of list) { const r = await db.query(q); out.push(r.rows.length ? r.rows : r.affectedRows ?? 0); } return JSON.stringify(out); };
(async () => {
  if (!fs.existsSync(path.join(MIG, FILE))) { ck(`the migration ${FILE} is there`, false); console.log(`\n✗ ${fail} failed, ${pass} passed\n`); process.exit(1); }
  const NEW = ["lim", "lim_price", "pushed_lim"], sql = mig(FILE);
  const before = await base(), after = await base();
  const err = async (db, q) => { try { await db.query(q); return null; } catch (e) { return { code: e.code, message: e.message }; } };
  const refused = await err(before, "select symbol, d, pct, msg, lim, lim_price from alerts");
  const routeOld = (await before.query("select id from alerts order by id")).rows.length;
  ck(`before the migration the new server's read with the new columns is refused as a database refuses it (${refused && refused.code}: ${refused && refused.message}), so it reads the columns there are, which serve as before (${routeOld} rows)`, !!refused && refused.code === "42703" && /column "lim" does not exist/.test(refused.message) && routeOld === 4, refused);
  const rows0 = JSON.stringify((await after.query("select * from alerts order by id")).rows);
  let twice = true; try { await after.exec(sql); await after.exec(sql); } catch (e) { twice = e.message; }
  ck("the migration applies, and applies again without an error", twice === true, twice);
  const cols = (await after.query(`select column_name, data_type, is_nullable, column_default from information_schema.columns where table_name = 'alerts' and column_name in ('lim', 'lim_price', 'pushed_lim') order by column_name`)).rows;
  ck(`it adds the three columns, each nullable with no default: ${cols.map((c) => `${c.column_name} ${c.data_type}`).join(", ")}`, cols.length === 3 && cols.every((c) => c.is_nullable === "YES" && c.column_default === null) && cols.find((c) => c.column_name === "lim")?.data_type === "text" && cols.find((c) => c.column_name === "lim_price")?.data_type === "double precision" && cols.find((c) => c.column_name === "pushed_lim")?.data_type === "text", cols);
  const rows1 = (await after.query("select * from alerts order by id")).rows;
  ck("no row is added, lost or changed, and every row reads null in the new columns", JSON.stringify(rows1.map((r) => { const o = { ...r }; for (const c of NEW) delete o[c]; return o; })) === rows0 && rows1.length === 4 && rows1.every((r) => NEW.every((c) => r[c] === null)));
  // rule S: the server of before, on the database without the migration and on the one with it
  const a = await run(before, OLD), b = await run(after, OLD);
  ck(`rule S: the server of before (main 6baee9d) runs its ${OLD.length} statements (the stock scans' upsert of a moved and a new alert, the push's reads of new alerts and of grown σ moves and its two marks, the alerts route, WATCHLIST's feed, the table after) and gets the same answers on the new database as on the old (${a.length} characters of answers, ${a === b ? "the same" : "different"})`, a === b && a.length > 500, a === b ? undefined : { a: a.slice(0, 600), b: b.slice(0, 600) });
  // the new server's writes: Rakuten Bank's alert at its lower limit, then the push's mark of that side
  await after.exec(`update alerts set lim = 'down', lim_price = 5000, msg = 'Rakuten Bank down 17% intraday · LIMIT DOWN 5,000', upd = '2026-11-18T01:40:00Z' where symbol = '5838.T' and d = '2026-11-18' and kind = 'stock';
    update alerts set pushed_lim = 'down' where symbol = '5838.T' and d = '2026-11-18'`);
  const w = (await after.query("select lim, lim_price, pushed_lim, msg from alerts where symbol = '5838.T'")).rows[0];
  ck(`the new server's writes are stored as written (${JSON.stringify(w)})`, w.lim === "down" && w.lim_price === 5000 && w.pushed_lim === "down" && w.msg.endsWith("· LIMIT DOWN 5,000"), w);
  // the server of before, after a revert, upserts the same alert naming none of the columns: they stay as they were
  await after.exec(OLD[0]);
  const kept = (await after.query("select lim, lim_price, pushed_lim, msg from alerts where symbol = '5838.T'")).rows[0];
  ck(`an upsert by the server of before (a revert) names none of the new columns and leaves them as they were (${JSON.stringify(kept)}), its own message written`, kept.lim === "down" && kept.lim_price === 5000 && kept.pushed_lim === "down" && kept.msg === "Rakuten Bank down 17% intraday", kept);
  // L5m-E1: the new server's store of a limit alone (alerts.ts changedOnly, as PostgREST runs its update), on Toyota
  // Motor's alert as the server of before wrote it: the limit found, then dropped; nothing else in the row changes
  const toyota = async () => (await after.query("select * from alerts where symbol = '7203.T' and d = '2026-11-18' and kind = 'stock'")).rows[0];
  const t0 = await toyota(), others = (r) => { const o = { ...r }; delete o.lim; delete o.lim_price; return JSON.stringify(o); };
  await after.query("update alerts set lim = $1, lim_price = $2 where kind = $3 and symbol = $4 and d = $5", ["up", 3500, "stock", "7203.T", "2026-11-18"]);
  const t1 = await toyota();
  await after.query("update alerts set lim = $1, lim_price = $2 where kind = $3 and symbol = $4 and d = $5", [null, null, "stock", "7203.T", "2026-11-18"]);
  const t2 = await toyota();
  ck(`a limit stored alone (L5m-E1) changes the limit and nothing else: Toyota Motor's alert as the server of before wrote it takes ${t1.lim} ${t1.lim_price}, then none, with its upd (${t1.upd && t1.upd.toISOString()}), time, figure and words as they were`, t0 && t0.lim === null && t1.lim === "up" && t1.lim_price === 3500 && t2.lim === null && t2.lim_price === null && others(t1) === others(t0) && others(t2) === others(t0) && t0.upd.toISOString() === "2026-11-18T01:45:00.000Z", { t0, t1, t2 });
  const refuse = async (q) => { const e = await err(after, q); return !!e && e.code === "23514" && /alerts_lim_check/.test(e.message); };
  const no = [await refuse("update alerts set lim = 'up', lim_price = 158 where id = 2"), await refuse("update alerts set lim = 'down', lim_price = 47000 where id = 3"), await refuse("update alerts set lim = 'sideways', lim_price = 795 where id = 4"), await refuse("update alerts set lim = 'down', lim_price = null where id = 4"), await refuse("update alerts set lim = 'down', lim_price = 0 where id = 4")];
  ck(`a limit is kept on a stock alert only, as up or down with a price above 0: refused on a σ move, an index, a side 'sideways', no price and a price of 0 (${no.filter(Boolean).length} of ${no.length} refused)`, no.every(Boolean), no);
  const stmts = sql.split("\n").filter((l) => l.trim() && !l.trim().startsWith("--"));
  ck(`the migration is ${stmts.length} statements: three "add column if not exists", the check dropped if there and added, and nothing else`, stmts.length === 5 && stmts.slice(0, 3).every((l) => /^alter table alerts add column if not exists (lim|lim_price|pushed_lim) +(text|double precision);(\s+--.*)?$/.test(l.trim())) && /^alter table alerts drop constraint if exists alerts_lim_check;$/.test(stmts[3].trim()) && /^alter table alerts add constraint alerts_lim_check check \(/.test(stmts[4].trim()), stmts);
  console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
  process.exit(fail ? 1 : 0);
})();
