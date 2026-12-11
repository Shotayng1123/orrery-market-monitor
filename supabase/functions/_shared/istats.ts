// Constituent statistics for the EQUITIES pages, from Yahoo daily closes (spark, one request per 20 names,
// five years of history): day / week / month / quarter / half-year / year / three-year changes, 50- and
// 200-day averages, 52-week range; since IDX-2σa (10 Dec 2026) the σ of the daily changes over the 63 sessions to the
// newest close and to the one before (sigma.ts memberSigma); a daily breadth history over the last three years; market cap, volume and
// average volume from the quote endpoint (treemap sizing and flow by sector); net money flow from minute bars.
// Plus FINRA daily US short-volume ratios.
import { chunk, db, selectAll } from "./db.ts";
import { fetchText } from "./http.ts";
import { newTally, quotes, spark, tallyFailure, tallyTail, type QuoteRow } from "./yahoo.ts";
import type { IndexId } from "./constituents.ts";
import { scanQuoteAlerts } from "./alerts.ts";
import { selectCols } from "./paging.ts";
import { localDate } from "./sessions.ts";
import { tseHolidays } from "./assets.ts";
import { LIMIT_COLS, LIMIT_LISTS, beyondNote, lacksLimitCols, quotePrint, rowLimitState, runCols, shiftPrev, untradedOf, withoutLimitCols, type LimitStat } from "./rules/limitrow.ts";
import { lacksSigmaCols, memberSigma, withoutSigmaCols } from "./sigma.ts";

interface Constituent { idx: string; symbol: string; name: string; name_en: string | null; sector: string | null; gics_industry: string | null; weight: number | null }

const pct = (a: number | null, b: number | null) => (a == null || b == null || a === 0 ? null : (b / a - 1) * 100);

/** Rolling max and min over a trailing window, O(n) with monotonic deques; null until the window is full. */
function rollingExtrema(vals: number[], win: number): { hi: Array<number | null>; lo: Array<number | null> } {
  const n = vals.length, hi: Array<number | null> = new Array(n).fill(null), lo: Array<number | null> = new Array(n).fill(null);
  const dq: number[] = [], dqMin: number[] = [];
  for (let i = 0; i < n; i++) {
    while (dq.length && vals[dq[dq.length - 1]] <= vals[i]) dq.pop(); dq.push(i); while (dq[0] <= i - win) dq.shift();
    while (dqMin.length && vals[dqMin[dqMin.length - 1]] >= vals[i]) dqMin.pop(); dqMin.push(i); while (dqMin[0] <= i - win) dqMin.shift();
    if (i >= win - 1) { hi[i] = vals[dq[0]]; lo[i] = vals[dqMin[0]]; }
  }
  return { hi, lo };
}
function rollingMean(vals: number[], win: number): Array<number | null> {
  const out: Array<number | null> = new Array(vals.length).fill(null);
  let s = 0;
  for (let i = 0; i < vals.length; i++) { s += vals[i]; if (i >= win) s -= vals[i - win]; if (i >= win - 1) out[i] = s / win; }
  return out;
}

/** Net money flow for the session from the quote: the day's turnover signed by the move from the previous close,
 *  scaled by the day's range and capped at ±1 (k = (last − previous close) / (high − low)): a move the size of the
 *  range counts the whole turnover as in- or outflow, a flat day counts nothing. Includes the overnight gap and the
 *  auctions (absent from Yahoo's minute bars), and refreshes with every quote pull. up = turnover × (1 + k) / 2. */
export function flowFromQuote(x: QuoteRow, px: number): { mf_up: number | null; mf_down: number | null; mf_net: number | null; mf_d: string | null } {
  if (x.volume == null || x.high == null || x.low == null || x.prevClose == null || !(x.high > x.low)) return { mf_up: null, mf_down: null, mf_net: null, mf_d: null };
  const turnover = x.volume * px, k = Math.min(1, Math.max(-1, (px - x.prevClose) / (x.high - x.low)));
  const up = turnover * (1 + k) / 2, down = turnover - up;
  const d = x.time ? new Date(x.time * 1000).toLocaleDateString("en-CA", { timeZone: tzOf(x.symbol) }) : null;
  return { mf_up: up, mf_down: down, mf_net: up - down, mf_d: d };
}
const tzOf = (symbol: string) => /\.T$/.test(symbol) ? "Asia/Tokyo" : /\.KS$/.test(symbol) ? "Asia/Seoul" : /\.HK$/.test(symbol) ? "Asia/Hong_Kong" : /\.SS$|\.SZ$/.test(symbol) ? "Asia/Shanghai" : /\.TW$/.test(symbol) ? "Asia/Taipei" : "America/New_York";
/** The day a daily bar's close is booked under: a Taipei stock's (.TW, TWSE's list since IDX-4a-2) by Taipei's date, as
 *  whether Yahoo's daily stamp for .TW falls on Taipei's date in UTC is not known; every other symbol by its UTC date,
 *  as before. */
export const closeDay = (symbol: string, t: number): string => /\.TW$/.test(symbol) ? localDate("Asia/Taipei", t) : new Date(t * 1000).toISOString().slice(0, 10);
/** TWSE's flow detail adds how many of its priced quotes are in TWD (A-8, D-R10): ", ‹N› of ‹M› in TWD". No other list's. */
export const twdClause = (idx: string, qs: Array<QuoteRow | undefined>): string => {
  if (idx !== "TWSE") return "";
  const priced = qs.filter((x): x is QuoteRow => !!x && x.price != null);
  return `, ${priced.filter((x) => x.currency === "TWD").length} of ${priced.length} in TWD`;
};

/** The not-null columns of constituent_stats, needed on every upsert even when only a few fields change. */
async function keyRows(idx: string): Promise<Array<{ symbol: string; name: string; d: string; close: number }>> {
  return selectAll<{ symbol: string; name: string; d: string; close: number }>(() => db.from("constituent_stats").select("symbol,name,d,close").eq("idx", idx).order("symbol"));
}

/** The rows a list's jobs read before they write: the not-null columns and, for the limit chip (migration 20261124000001),
 *  the stored quote with the columns kept beside it. `lim` is false where the database has none of those yet: the jobs
 *  then read and write none of them, as before. Any other failure stops the job, as it did. */
async function storedRows(idx: string): Promise<{ rows: Array<LimitStat & { name: string }>; lim: boolean }> {
  const { rows, set } = await selectCols<LimitStat & { name: string }>((cols) => db.from("constituent_stats").select(cols).eq("idx", idx).order("symbol"), ["symbol,name,d,close,prev,q_price,q_prev,q_time,volume," + LIMIT_COLS.join(","), "symbol,name,d,close"], (e) => lacksLimitCols(e instanceof Error ? e.message : String(e)));
  return { rows, lim: set === 0 };
}
/** A list's rows upserted; on a database without the chip's columns, or without the members' σ (migration
 *  20261210000001, IDX-2σa), or one whose schema has not caught up with them, written without them (key for key as
 *  before) rather than not at all. False where the σ was not stored for that reason (the job's detail says so in fixed
 *  words, never the database's message). */
async function upsertStats(rows: Array<Record<string, unknown>>, lim: boolean): Promise<boolean> {
  if (!lim) for (const r of rows) withoutLimitCols(r);
  let sig = true;
  for (const part of chunk(rows, 500)) {
    let body = sig ? part : part.map((r) => withoutSigmaCols({ ...r })), withLim = lim;
    for (;;) {   // at most three tries: as is, then without the σ, then without the chip's columns
      const { error: ue } = await db.from("constituent_stats").upsert(body, { onConflict: "idx,symbol" });
      if (!ue) break;
      if (sig && lacksSigmaCols(ue.message)) { sig = false; body = body.map((r) => withoutSigmaCols({ ...r })); continue; }
      if (withLim && lacksLimitCols(ue.message)) { withLim = false; body = body.map((r) => withoutLimitCols({ ...r })); continue; }
      throw new Error("constituent_stats: " + ue.message);
    }
  }
  return sig;
}
/** The detail's clause where the database has no σ columns yet (IDX-2σa): fixed words. */
const SIGMA_NOT_STORED = ", σ not stored: the database has no σ columns";
const sessionOf = (symbol: string) => (iso: string) => localDate(tzOf(symbol), Date.parse(iso) / 1000);

// Each list job counts Yahoo's 429 answers in its own run (IDX-1a-1): the detail line ends ", Yahoo 429s N", and a run
// that fails after a 429 says so in fixed words (yahoo.ts tallyFailure). `jobs/stats_deno.ts` prints these lines in
// GitHub's public log: nothing here puts an error's own message into a detail or a log line.
export async function computeIndexStats(idx: IndexId, log: (s: string) => void = () => {}): Promise<string> {
  const t = newTally();
  const list = await selectAll<Constituent>(() => db.from("constituents").select("idx,symbol,name,name_en,sector,gics_industry,weight").eq("idx", idx).order("symbol"));
  if (!list.length) return `${idx}: no constituents loaded${tallyTail(t)}`;
  const series = await spark(list.map((c) => c.symbol), "5y", "1d", t).catch((e) => { throw tallyFailure("spark", t, e); });
  const { rows: stored, lim } = await storedRows(idx), tokyo = lim && LIMIT_LISTS.includes(idx), tails = new Map<string, Array<{ d: string; v: number }>>();
  const rows: Array<Record<string, unknown>> = [];
  const breadth = new Map<string, { n: number; adv: number; dec: number; above50: number; above200: number; new_hi: number; new_lo: number }>();
  const sinceBreadth = new Date(Date.now() - 3.1 * 365.25 * 86400e3).toISOString().slice(0, 10);
  let missing = 0;
  for (const c of list) {
    const s = series[c.symbol];
    if (!s) { missing++; continue; }
    const closes: Array<{ d: string; v: number }> = [];
    for (let i = 0; i < s.close.length; i++) { const v = s.close[i]; if (v != null && Number.isFinite(v)) closes.push({ d: closeDay(c.symbol, s.timestamp[i]), v }); }
    if (closes.length < 2) { missing++; continue; }
    if (tokyo) tails.set(c.symbol, closes.slice(-30));
    const vals = closes.map((x) => x.v), n = vals.length, last = vals[n - 1];
    const back = (k: number) => (n - 1 - k >= 0 ? vals[n - 1 - k] : null);
    const m50 = rollingMean(vals, 50), m200 = rollingMean(vals, 200), ex = rollingExtrema(vals, 252);
    rows.push({
      idx, symbol: c.symbol, name: c.name_en ?? c.name, sector: c.sector, industry: c.gics_industry, weight: c.weight, d: closes[n - 1].d,
      close: last, prev: back(1), pct1d: pct(back(1), last), pct1w: pct(back(5), last), pct1m: pct(back(21), last), pct3m: pct(back(63), last), pct6m: pct(back(126), last),
      pct12m: pct(back(252) ?? (n >= 200 ? vals[0] : null), last), pct36m: pct(back(756) ?? (n >= 600 ? vals[0] : null), last),
      dma50: m50[n - 1], dma200: m200[n - 1], hi52: ex.hi[n - 1] ?? Math.max(...vals.slice(-252)), lo52: ex.lo[n - 1] ?? Math.min(...vals.slice(-252)), updated_at: new Date().toISOString(),
      // IDX-2σa: the σ of the daily changes, both windows, by the market table's rule on these very closes (no request more)
      ...memberSigma(closes.map((x) => ({ d: x.d, close: x.v }))),
    });
    // breadth history: one count per date over the last three years
    for (let i = 1; i < n; i++) {
      const d = closes[i].d; if (d < sinceBreadth) continue;
      const b = breadth.get(d) ?? { n: 0, adv: 0, dec: 0, above50: 0, above200: 0, new_hi: 0, new_lo: 0 };
      b.n++; if (vals[i] > vals[i - 1]) b.adv++; else if (vals[i] < vals[i - 1]) b.dec++;
      if (m50[i] != null && vals[i] > m50[i]!) b.above50++; if (m200[i] != null && vals[i] > m200[i]!) b.above200++;
      if (ex.hi[i] != null && vals[i] >= ex.hi[i]! * 0.999) b.new_hi++; if (ex.lo[i] != null && vals[i] <= ex.lo[i]! * 1.001) b.new_lo++;
      breadth.set(d, b);
    }
  }
  // quotes: market cap, volume, average volume -> turnover and average turnover in local currency
  let quoted = 0;
  try {
    const q = await quotes(rows.map((r) => r.symbol as string), t);
    const at = new Date().toISOString();
    for (const r of rows) {
      const x = q[r.symbol as string]; if (!x) continue;
      const px = x.price ?? (r.close as number);
      Object.assign(r, { mcap: x.marketCap, volume: x.volume, adv3m: x.adv3m, turnover: x.volume != null ? x.volume * px : null, adv_turnover: x.adv3m != null ? x.adv3m * px : null, quote_at: at, ...lastPrint(x), ...flowFromQuote(x, px), mf_at: at, earnings_at: x.earningsAt ? new Date(x.earningsAt * 1000).toISOString() : null, earnings_est: x.earningsEst });
      quoted++;
    }
  } catch { log(`quotes failed (Yahoo 429s ${t.n429})`); }
  // the limit chip (L-2): the session before each row's quote, shifted as the flow job shifts it, and, for a Tokyo list,
  // the run its booked close's own limit rests on, from the closes in hand, with the last session it covers (rules/
  // limitrow.ts runCols): a reader takes the run only for the booked close it was worked out for
  if (lim) {
    const by = new Map(stored.map((s) => [s.symbol, s])), hol = tokyo ? await tseHolidays().catch(() => null) : null;
    for (const r of rows) {
      const s = by.get(r.symbol as string), at = (r.q_time as string | null | undefined) ?? null, prevCols = shiftPrev(s, at, sessionOf(r.symbol as string));
      Object.assign(r, prevCols);
      if (tokyo) Object.assign(r, hol ? runCols(tails.get(r.symbol as string) ?? [], hol, untradedOf({ q_time: at ?? s?.q_time ?? null, volume: at ? (r.volume as number | null) : s?.volume ?? null, ...prevCols }, hol)) : { lim_run: null, lim_d: null });
    }
  }
  const sig = await upsertStats(rows, lim);
  // drop statistics of names that left the index
  const keep = new Set(rows.map((r) => r.symbol as string));
  const stale = (await keyRows(idx)).map((r) => r.symbol).filter((s) => !keep.has(s));
  if (stale.length) await db.from("constituent_stats").delete().eq("idx", idx).in("symbol", stale);
  // only dates where most names reported (avoids partial last days and holidays of a subset)
  const bh = [...breadth.entries()].filter(([, b]) => b.n >= rows.length * 0.6).map(([d, b]) => ({ idx, d, ...b }));
  for (const part of chunk(bh, 1000)) { const { error: be } = await db.from("breadth_history").upsert(part, { onConflict: "idx,d" }); if (be) throw new Error("breadth_history: " + be.message); }
  log(`${idx}: ${rows.length} names`);
  return `${idx}: ${rows.length} names, ${quoted} quoted, ${bh.length} breadth days${missing ? `, ${missing} without data` : ""}${stale.length ? `, ${stale.length} removed` : ""}${sig ? "" : SIGMA_NOT_STORED}${tallyTail(t)}`;
}

/** The quote's own price, the previous close it is measured against and the time it printed: what EQUITIES shows
 *  while the market is open (intraday.ts). Columns of migration 20261119000001; since the limit chip's L-2
 *  (20261124000001) also its day high and low, for the rule's "beyond". */
const lastPrint = (x: { price: number | null; prevClose: number | null; time: number | null; high: number | null; low: number | null }) => ({ q_price: x.price, q_prev: x.prevClose, q_time: x.time ? new Date(x.time * 1000).toISOString() : null, q_high: x.high, q_low: x.low });

/** Intraday refresh of market cap, day volume and turnover for one index (no history), for flow by sector. */
export async function refreshQuotes(idx: IndexId): Promise<string> {
  const t = newTally();
  const { rows, lim } = await storedRows(idx);
  if (!rows.length) return `${idx}: no statistics yet${tallyTail(t)}`;
  const q = await quotes(rows.map((r) => r.symbol), t).catch((e) => { throw tallyFailure("quotes", t, e); });
  const at = new Date().toISOString();
  // the limit chip (L-2): a Tokyo list's print beyond its computed limits gets one line in the log per name and day
  const hol = lim && LIMIT_LISTS.includes(idx) ? await tseHolidays().catch(() => null) : null;
  const ctx = hol ? { members: new Set(rows.map((r) => r.symbol)), holidays: hol, now: new Date() } : null;
  const upd: Array<Record<string, unknown>> = [], beyond: string[] = [];
  for (const r of rows) {
    const x = q[r.symbol]; if (!x) continue;
    const px = x.price ?? r.close, p = lastPrint(x);
    const row: Record<string, unknown> = { idx, symbol: r.symbol, name: r.name, d: r.d, close: r.close, mcap: x.marketCap, volume: x.volume, adv3m: x.adv3m, turnover: x.volume != null ? x.volume * px : null, adv_turnover: x.adv3m != null ? x.adv3m * px : null, quote_at: at, ...p, ...flowFromQuote(x, px), mf_at: at, earnings_at: x.earningsAt ? new Date(x.earningsAt * 1000).toISOString() : null, earnings_est: x.earningsEst };
    if (lim) Object.assign(row, shiftPrev(r, p.q_time, sessionOf(r.symbol)));
    if (ctx) {
      const next = { ...r, ...row } as LimitStat, was = r.q_time ? rowLimitState(r, r.symbol, quotePrint(r), ctx) : null;
      const note = beyondNote(r.symbol, was, rowLimitState(next, r.symbol, quotePrint(next), ctx), quotePrint(next));
      if (note) { console.log(note); beyond.push(r.symbol); }
    }
    upd.push(row);
  }
  await upsertStats(upd, lim);
  // excessive moves among the companies of this list that the minute scan does not cover (alerts.ts)
  let alertNote = "";
  try { const n = await scanQuoteAlerts(idx, rows.filter((r) => q[r.symbol]).map((r) => ({ symbol: r.symbol, name: r.name, q: q[r.symbol] })), new Date()); alertNote = `, alerts ${n}`; }
  catch { alertNote = ", alerts failed"; }   // the error's own message is not written: stats_deno prints this line publicly
  return `${idx}: ${upd.length} of ${rows.length} quoted${twdClause(idx, rows.map((r) => q[r.symbol]))}${alertNote}${beyond.length ? `, beyond the computed daily limits (the log has a line each): ${beyond.join(" ")}` : ""}${tallyTail(t)}`;
}

/** Kept for the schedules and the Actions job: the net flow comes with the quotes now. */
export async function computeMoneyFlow(idx: IndexId, _log: (s: string) => void = () => {}): Promise<string> { return refreshQuotes(idx); }

/** FINRA consolidated short-sale volume for one trading day: the most recent available (tries the last six
 *  days) or, with `back`, the day that many calendar days ago (for backfilling the history). Also stores the
 *  index averages in short_agg. */
export async function loadShortVolume(back?: number): Promise<string> {
  const tries = back ? [back] : [1, 2, 3, 4, 5, 6];
  for (const b of tries) {
    const day = new Date(Date.now() - b * 86400e3);
    if (day.getUTCDay() === 0 || day.getUTCDay() === 6) { if (back) return `FINRA: ${day.toISOString().slice(0, 10)} is a weekend`; continue; }
    const ymd = day.toISOString().slice(0, 10), tag = ymd.replace(/-/g, "");
    let text: string;
    try { text = await fetchText(`https://cdn.finra.org/equity/regsho/daily/CNMSshvol${tag}.txt`, {}, 60000); } catch { if (back) return `FINRA: no file for ${ymd}`; continue; }
    const cons = await selectAll<{ symbol: string; idx: string }>(() => db.from("constituents").select("symbol,idx").in("idx", ["SP500", "NDX"]).order("symbol").order("idx"));   // the list last: a unique order (TIE-1)
    const want = new Map<string, string[]>();   // FINRA symbol (BRK.B) -> indices
    for (const c of cons) { const k = c.symbol.replace(/-/g, "."); want.set(k, [...(want.get(k) ?? []), c.idx]); }
    const rows: Array<Record<string, unknown>> = [];
    const byIdx: Record<string, number[]> = { SP500: [], NDX: [] };
    for (const line of text.split(/\r?\n/).slice(1)) {
      const c = line.split("|");
      if (c.length < 4 || !want.has(c[1])) continue;
      const sv = Number(c[2]), tv = Number(c[4] ?? c[3]);
      if (!Number.isFinite(sv) || !Number.isFinite(tv) || tv <= 0) continue;
      rows.push({ d: ymd, symbol: c[1].replace(/\./g, "-"), short_vol: Math.round(sv), total_vol: Math.round(tv), ratio: sv / tv });
      for (const ix of want.get(c[1])!) byIdx[ix].push(sv / tv);
    }
    for (const part of chunk(rows, 1000)) { const { error } = await db.from("short_volume").upsert(part, { onConflict: "d,symbol" }); if (error) throw new Error("short_volume: " + error.message); }
    const agg = Object.entries(byIdx).filter(([, xs]) => xs.length).map(([idx, xs]) => ({ d: ymd, idx, metric: "finra_avg_ratio", value: xs.reduce((a, v) => a + v, 0) / xs.length, n: xs.length }));
    if (agg.length) { const { error } = await db.from("short_agg").upsert(agg, { onConflict: "d,idx,metric" }); if (error) throw new Error("short_agg: " + error.message); }
    return `FINRA ${ymd}: ${rows.length} names`;
  }
  throw new Error("FINRA: no short-volume file found for the last six days");
}
