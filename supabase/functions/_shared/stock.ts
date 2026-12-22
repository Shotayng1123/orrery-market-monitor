// A stock's own page (Shota, 18 Nov 2026): one answer with the quote, the change over each horizon against the
// benchmark, the figures worked out from the price history, share counts, short interest, valuation and the
// statements. The arithmetic lives in stockstats.ts and fin.ts and the reading of each source in finsrc.ts
// (all three checked in sim/logic.test.ts); this file only fetches, caches and puts the parts together.
import { db } from "./db.ts";
import { fetchText } from "./http.ts";
import { keyStats, quotes, type ChartSeries, type KeyStats } from "./yahoo.ts";
import { barsFromRead, benchmarksFor, dailyBars, dailyRead, limitFactsRead, quoteFor, type LimitFactsRead } from "./assets.ts";
import { LIMIT_LISTS, pagePrint, rowLimitState, stockLimitFields } from "./rules/limitrow.ts";
import { FEED_DAYS, feedFor, pageOrQuote, type StockFeed } from "./pagefeed.ts";
import { avgTurnover, betaCorr, keyVolume, maxDrawdown, perfRows, range52w, realisedVol, type Bar } from "./stockstats.ts";
import { barsOf } from "./pfbars.ts";
import { venueOfSymbol } from "./pf/size.ts";
import type { Holidays } from "./pf/calendar.ts";
import { justReported, resultsDateToWatch, valuation, type Fin, type FinLine } from "./fin.ts";
import { yahooFin, yahooFinTypes } from "./finsrc.ts";
import { EDB_NO_KEY, EDB_USED_UP, edinetStatements } from "./edinet.ts";
import { noAddress, noSuchChart, PageError, SOURCE_UNREAD } from "./fault.ts";
import { missingColumn } from "./paging.ts";
import { MOVE_RULE, SWING_D1, SWING_PCT, SWING_PCT_2, bigMoves, isLargeCap, moveCtx, moveText, settledBars, siblingKind, type BigMove, type MoveRule } from "./bigmoves.ts";
import { stockMarket } from "./moves.ts";
import { localDate, marketById, marketState } from "./sessions.ts";
import type { MoveCtx } from "./movecause.ts";

const today = (): string => new Date().toISOString().slice(0, 10);
const isoDay = (t: number | null | undefined): string | null => (t == null ? null : new Date(t * 1000).toISOString().slice(0, 10));
const soft = async <T>(p: Promise<T>, fallback: T, what: string): Promise<T> => { try { return await p; } catch (e) { console.log(`stock: ${what}:`, noAddress(e instanceof Error ? e.message : String(e))); return fallback; } };

// ---- statements: kept in asset_cache, since they change four times a year and the sources are rationed ----
const FIN_TTL = 7 * 86400e3, FIN_RETRY = 86400e3;   // a week; a day after a failure, a stand-in source, or fresh results
const FIN_PRIMARY = 6 * 3600e3;                    // EDINET DB's answers are stored and rationed one by one in edinet.ts
async function yahooStatements(symbol: string, currency: string | null): Promise<Fin> {
  const p2 = Math.floor(Date.now() / 1000), p1 = p2 - 12 * 366 * 86400;
  const answers = await Promise.all(yahooFinTypes().map(async (types) => JSON.parse(await fetchText(`https://query2.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${encodeURIComponent(symbol)}?symbol=${encodeURIComponent(symbol)}&type=${types}&period1=${p1}&period2=${p2}`, { headers: { "user-agent": "Mozilla/5.0", accept: "application/json" } }, 30000)) as unknown));
  return yahooFin(answers, currency, today());
}
/** The statements for a symbol, from the cache while it is fresh.
 *    primary          the fuller source for the market (EDINET DB for Tokyo). Yahoo stands in when it has none or
 *                     cannot answer, and then the cache is kept for a day only, so the fuller source is asked
 *                     again tomorrow
 *    nextEarningsAt   the next results date the quote knows (Unix seconds). It is stored with the statements:
 *                     once it has passed they are asked for again daily for a few days (fin.ts justReported),
 *                     so new results do not wait for the weekly refresh */
export async function finFor(symbol: string, currency: string | null, primary?: (symbol: string) => Promise<Fin | null>, nextEarningsAt?: number | null): Promise<{ fin: Fin | null; note: string | null }> {
  const key = `fin2:${symbol}`, now = Date.now();
  const { data } = await db.from("asset_cache").select("payload,fetched_at").eq("key", key).maybeSingle();
  const c = data ? (data.payload as { fin: Fin | null; note: string | null; ttl: number; due?: number | null }) : null;
  if (data && c) {
    const ttl = justReported(c.due, now) ? Math.min(c.ttl ?? FIN_RETRY, FIN_RETRY) : c.ttl ?? FIN_RETRY;
    if (now - Date.parse(data.fetched_at) < ttl) return { fin: c.fin, note: c.note };
  }
  let fin: Fin | null = null, note: string | null = null, ttl = FIN_TTL;
  // (each failure in the page's words, its own in the log: ERR-1)
  if (primary) { try { fin = await primary(symbol); if (fin) ttl = FIN_PRIMARY; } catch (e) { const m = e instanceof Error ? e.message : String(e); console.log(`stock: ${symbol} EDINET DB:`, noAddress(m)); note = m === EDB_NO_KEY || m === EDB_USED_UP ? m : "EDINET DB could not be read"; ttl = FIN_RETRY; } }
  if (!fin) {
    try { fin = await yahooStatements(symbol, currency); if (primary) ttl = FIN_RETRY; if (!fin.annual.periods.length && !fin.quarterly.periods.length) { fin = null; note = [note, "Yahoo Finance has no statements for this name"].filter(Boolean).join("; "); } }
    catch (e) { console.log(`stock: ${symbol} statements:`, noAddress(e instanceof Error ? e.message : String(e))); note = [note, `statements unavailable: ${SOURCE_UNREAD}`].filter(Boolean).join("; "); ttl = Math.min(ttl, 3600e3); }
  }
  if (fin && note) fin.notes.push(`The fuller source could not be used (${note}); it is tried again tomorrow.`);
  const due = resultsDateToWatch(c?.due, nextEarningsAt == null ? null : nextEarningsAt * 1000, now);
  await db.from("asset_cache").upsert({ key, payload: { fin, note, ttl, due } as unknown as Record<string, unknown>, fetched_at: new Date().toISOString() });
  return { fin, note };
}

/** The value of a line in the latest fiscal year of a set (not the guidance column), and that year's label. */
function lastFy(fin: Fin | null, id: FinLine): number | null {
  if (!fin) return null;
  for (let i = fin.annual.periods.length - 1; i >= 0; i--) if (fin.annual.periods[i].kind === "FY") return fin.annual.lines[id]?.[i] ?? null;
  return null;
}
function guided(fin: Fin | null, id: FinLine): number | null {
  const i = fin ? fin.annual.periods.findIndex((p) => p.kind === "FC") : -1;
  return i < 0 ? null : fin!.annual.lines[id]?.[i] ?? null;
}

// ---- big moves and their reasons (large companies only) ----
const USD_PAIR: Record<string, string> = { JPY: "USDJPY=X", KRW: "KRW=X", HKD: "HKD=X", CNY: "CNY=X" };
/** Units of a currency per US dollar from the market table's quotes; null for a currency the table does not follow.
 *  Where the read of the rate fails, `unread` is told "size" (DB-R2a, 14 Dec 2026): the size is not known, and the
 *  page is answered as before, with no big moves. */
async function perUsd(ccy: string | null, unread?: Set<Unread>): Promise<number | null> {
  if (ccy === "USD") return 1;
  const pair = ccy ? USD_PAIR[ccy] : undefined;
  if (!pair) return null;
  const { data, error } = await db.from("quotes_latest").select("price").eq("symbol", pair).maybeSingle();
  if (error) unread?.add("size");
  const v = (data as { price: number } | null)?.price;
  return v && v > 0 ? v : null;
}
const MOVES_SHOWN_MONTHS = 37;    // the chart's longest view is 36 months
const CAUSES_FOR_DAYS = 366;      // reasons are looked up for moves of the last twelve months
const QUEUE_PER_VIEW = 15;        // at most this many new look-ups are queued by one opening of a page
const CAUSE_TRIES = 3;            // the job gives a look-up that fails this many tries, then leaves it (jobs/move_causes.ts)
type MoveOut = BigMove & { text: string; status: "found" | "not_found" | "queued" | "failed" | "old" | "off" | "unread"; cause: string | null; sources: Array<{ title: string; url: string }> };
/** The big moves of a large company with the reason stored for each. A move of the last twelve months with no
 *  reason yet is put on the queue for the job that finds them (jobs/move_causes.ts) and shown as being looked up.
 *  Where the store is not there (a database from before this change) the moves are shown without reasons ("off").
 *  FAIL-1 (22 Dec 2026): where the store is there and its read fails, each move's reason is "unread" (until then "off",
 *  which the page words as reasons not looked up on this server, a found reason too) and nothing is queued, as what is
 *  stored is not known; and while the benchmark's history could not be read (`benchUnread`) nothing is queued either,
 *  since a move's question keeps the benchmark's change it is queued with (until then "not available" for good): it is
 *  queued at the page's next update with the benchmark read, and shown as being looked up meanwhile, as before. */
async function movesFor(symbol: string, q: { name: string | null; exchange: string | null; currency: string | null; marketCap: number | null }, sector: string | null, own: Bar[], bench: { name: string; bars: Bar[] } | null, unread?: Set<Unread>, benchUnread = false): Promise<{ eligible: boolean; rule: MoveRule; sizes?: { day: number; large: number; small: number }; rows: MoveOut[] }> {
  const rule = MOVE_RULE;
  if (!isLargeCap(q.marketCap, q.currency, q.currency === "JPY" ? 1 : await perUsd(q.currency, unread))) return { eligible: false, rule, rows: [] };
  const now = Date.now() / 1000;
  // a session still in progress is not yet a day's move
  const market = marketById(stockMarket(symbol) ?? ""), state = market ? marketState(market, new Date()) : "CLOSED";
  const found = bigMoves(settledBars(own, state === "OPEN" || state === "BREAK", market ? localDate(market.tz, now) : ""), now - MOVES_SHOWN_MONTHS * 30.5 * 86400, rule);
  const { data, error } = await db.from("move_causes").select("kind,d,status,cause,sources,tries").eq("symbol", symbol);
  // the store not there: a database from before it (no table, or one from before its columns), as the job reads it
  const off = !!error && (error.code === "PGRST205" || error.code === "42P01" || missingColumn(error));
  const stored = new Map(((data ?? []) as Array<{ kind: string; d: string; status: string; cause: string | null; sources: Array<{ title: string; url: string }> | null; tries: number }>).map((r) => [`${r.kind}|${r.d}`, r]));
  const queue: Array<Record<string, unknown>> = [];
  const rows = found.map((m): MoveOut => {
    // a turning point keeps its answer when it passes from the smaller level to the large one (siblingKind)
    const sib = siblingKind(m.kind), own = stored.get(`${m.kind}|${m.to}`), other = sib ? stored.get(`${sib}|${m.to}`) : undefined;
    const answered = (x?: { status: string }) => !!x && (x.status === "found" || x.status === "not_found");
    const text = moveText(m), hit = answered(own) || !answered(other) ? own ?? other : other;
    if (error) return { ...m, text, status: off ? "off" : "unread", cause: null, sources: [] };
    if (hit) return { ...m, text, status: hit.status === "found" ? "found" : hit.status === "not_found" ? "not_found" : hit.status === "error" && hit.tries >= CAUSE_TRIES ? "failed" : "queued", cause: hit.status === "found" ? hit.cause : null, sources: hit.status === "found" ? hit.sources ?? [] : [] };
    if (now - m.t > CAUSES_FOR_DAYS * 86400) return { ...m, text, status: "old", cause: null, sources: [] };
    if (queue.length < QUEUE_PER_VIEW && !benchUnread) {
      const ctx: MoveCtx = moveCtx(m, { symbol, name: q.name ?? symbol, exchange: q.exchange, sector, currency: q.currency }, bench);
      queue.push({ symbol, kind: m.kind, d: m.to, from_d: m.from, pct: m.pct, ctx });
    }
    return { ...m, text, status: "queued", cause: null, sources: [] };
  });
  if (queue.length) {
    const { error: e } = await db.from("move_causes").upsert(queue, { onConflict: "symbol,kind,d", ignoreDuplicates: true });
    if (e) console.log("stock: queueing moves:", noAddress(e.message)); else await db.rpc("move_causes_kick");
  }
  return { eligible: true, rule, ...(rule === "swings" ? { sizes: { day: SWING_D1, large: SWING_PCT, small: SWING_PCT_2 } } : {}), rows };
}

// ---- the page's NEWS panel and an instrument's own page: pagefeed.ts (the reads, with the client handed in, so the
// checks and live-check run them too; the reviewer's R2B-03) ----
export { FEED_ALERTS, FEED_DAYS, FEED_NEWS, type StockFeed } from "./pagefeed.ts";

/** `holidays`: the holiday rows the order ticket reads (api/index.ts heldHolidays), for KEY DATA's 60-day volume of a
 *  Tokyo or New York name (A7, stockstats.ts keyVolume); without them, or where they cannot be read, that figure is
 *  not worked out, as the ticket says of a name whose 60 sessions the calendar does not reach. */
/** The parts of a stock's answer whose read of the Monitor's database failed (DB-R2a, 14 Dec 2026), in this order, sent
 *  as `unread` only where there is one, so that the page says so rather than show a part as empty: "lists" its index
 *  memberships, sector and industry; "short" its short data, where nothing else gives it; "limits" a Tokyo name's daily
 *  limits, where the name is on a list that has them or the lists were not read; "size" the exchange rate its size is
 *  measured with (the page draws nothing of it: no big moves, as before). Since FAIL-1 (22 Dec 2026) three parts read from
 *  Yahoo Finance as well, after them: "history" its own daily bars (PERFORMANCE, the figures worked out from them and its
 *  big moves; until then a failed read was answered as a name with no history: no big moves, PERFORMANCE empty),
 *  "bench" a benchmark's (its row in PERFORMANCE, its beta) and "interest" the short interest of Yahoo's key statistics,
 *  for a name outside Japan (until then "No short data", or a FINRA share alone as if Yahoo had none); never where
 *  Yahoo says it holds none for the symbol (a 404, fault.ts noSuchChart): that is a name with no history or no key
 *  statistics, as before. */
export type Unread = "lists" | "short" | "limits" | "size" | "history" | "bench" | "interest";
export const UNREAD_ORDER: Unread[] = ["lists", "short", "limits", "size", "history", "bench", "interest"];
/** Whether a Tokyo name's limits were not read: where its lists were read, a name on a list with limits whose row or
 *  holiday rows failed; where they were not, a name whose row failed, or whose row was found (it is on such a list) and
 *  whose limits could have been worked out (the holiday rows read, or failed; not where the calendar ends within a
 *  month, when no limits are drawn with the lists read either). Never where the database is from before the chip's
 *  columns. */
export function limitsUnread(lr: LimitFactsRead | null, listsRead: boolean, placed: boolean): boolean {
  if (!lr || lr.out) return false;
  return listsRead ? placed && (lr.rowFailed || lr.holFailed) : lr.rowFailed || (lr.found && (lr.facts != null || lr.holFailed));
}

export async function stockPage(symbol: string, o: { holidays?: () => Promise<Holidays> } = {}) {
  if (!symbol) throw new PageError(400, "symbol required");
  // a Monitor instrument has its own page (a yield read from an official curve has no quote to ask for), and so does
  // a plain quote that is not a stock: an index, a pair, a future, a coin (pagefeed.ts pageOrQuote)
  const first = await pageOrQuote({ db, dailyBars, quote: (s: string) => quotes([s]).then((x) => x[s] ?? null), quoteFor }, symbol);
  if ("instrument" in first) return first.instrument;
  const q = first.stock;
  const benchmarks = benchmarksFor(symbol), jp = /\.T$/.test(symbol), equity = q.quoteType === "EQUITY", venue = venueOfSymbol(symbol);
  const unread = new Set<Unread>();
  // the reads of Yahoo that failed (FAIL-1): a symbol's daily bars, "keystats" its key statistics; never where Yahoo says
  // it holds none for the symbol (a 404, fault.ts noSuchChart), which is an answer, as before
  const failed = new Set<string>();
  const noted = <T>(p: Promise<T>, what: string): Promise<T> => p.catch((e) => { if (!noSuchChart(e)) failed.add(what); throw e; });
  const [{ data: con, error: conErr }, read, benches, fin, ks, feed, lr, hol] = await Promise.all([
    db.from("constituents").select("idx,sector,gics_industry,gics_source").eq("symbol", symbol).neq("idx", "TWSE").limit(5),   // TWSE's list on no screen until IDX-10 (IDX-4a-1)
    soft(noted(dailyRead(symbol), symbol), null as ChartSeries | null, "price history"),
    Promise.all(benchmarks.map((b) => soft(noted(dailyBars(b.symbol), b.symbol), [] as Bar[], `${b.name} history`))),
    equity ? finFor(symbol, q.currency, jp ? edinetStatements : undefined, q.earningsAt) : Promise.resolve({ fin: null, note: "Statements are available for equities only." }),
    equity ? soft(noted(keyStats(symbol), "keystats"), null as KeyStats | null, "key statistics") : Promise.resolve(null),
    soft(feedFor(db, symbol), { days: FEED_DAYS, news: [], alerts: [], error: "the headlines and the alerts" } as StockFeed, "news and alerts"),
    jp ? limitFactsRead(symbol) : Promise.resolve(null),
    venue && o.holidays ? soft(o.holidays(), { through: null } as Holidays, "holiday rows") : Promise.resolve({ through: null } as Holidays),
  ]);
  const own = read ? barsFromRead(read) : [], lf = lr?.facts ?? null;
  if (conErr) unread.add("lists");
  if (failed.has(symbol)) unread.add("history");
  if (benchmarks.some((b) => failed.has(b.symbol))) unread.add("bench");
  const member = (con ?? []).find((c) => c.sector) ?? (con ?? [])[0] ?? null;
  // KEY DATA's average daily volume and value: the 20-day figures by the old rule (stockstats.ts avgTurnover); the
  // 60-day ones of a Tokyo or New York name by the order ticket's rule over the same read (A7: keyVolume; `rule`,
  // `state`, the counts and the sessions say which and how, for the page's words: a page of before reads shares and
  // value alone), and of a name listed elsewhere, which no ticket takes, by the old rule (no `rule`)
  const d20 = avgTurnover(own, 20);
  const d60 = venue ? keyVolume(venue, new Date(), read ? barsOf(read, venue) : null, hol) : avgTurnover(own, 60);
  const moves = equity ? await soft(movesFor(symbol, q, member?.sector ?? null, own, benchmarks.length ? { name: benchmarks[0].name, bars: benches[0] } : null, unread, benchmarks.length > 0 && failed.has(benchmarks[0].symbol)), { eligible: false, rule: "classic" as MoveRule, rows: [] as MoveOut[] }, "big moves") : { eligible: false, rule: "classic" as MoveRule, rows: [] as MoveOut[] };

  // short interest: Japan = the positions of 0.5% and above reported to the exchange; elsewhere the exchange-reported
  // short interest Yahoo republishes, with FINRA's daily short-volume share beside it where there is one
  let short: Record<string, unknown> | null = null;
  if (jp) {
    const { data, error } = await db.from("jp_short_positions").select("d,holder,ratio,shares").eq("code", symbol.replace(/\.T$/, "")).gte("d", new Date(Date.now() - 60 * 86400e3).toISOString().slice(0, 10)).order("d", { ascending: false }).limit(200);
    if (error) unread.add("short");
    if (data?.length) {
      const seen = new Map<string, { holder: string; ratio: number; shares: number | null; d: string }>();
      for (const r of data) if (!seen.has(r.holder)) seen.set(r.holder, { holder: r.holder, ratio: r.ratio, shares: r.shares ?? null, d: r.d });
      const live = [...seen.values()].filter((x) => x.ratio >= 0.005).sort((a, b) => b.ratio - a.ratio);
      const shares = live.length && live.every((x) => x.shares != null) ? live.reduce((a, x) => a + (x.shares as number), 0) : null;
      short = { kind: "jpx", d: data[0].d, ratio: live.reduce((a, x) => a + x.ratio, 0), shares, daysToCover: shares != null && d60.shares ? shares / d60.shares : null, holders: live.map(({ holder, ratio, d }) => ({ holder, ratio, d })) };
    }
  } else {
    let finra: { d: string; ratio: number } | null = null, finraFailed = false;
    if (/^[A-Z.-]+$/.test(symbol)) {
      const { data, error } = await db.from("short_volume").select("d,ratio").eq("symbol", symbol).order("d", { ascending: false }).limit(1);
      if (error) finraFailed = true;
      if (data?.length) finra = { d: data[0].d, ratio: data[0].ratio };
    }
    if (ks?.sharesShort != null) short = { kind: "interest", d: isoDay(ks.dateShortInterest), shares: ks.sharesShort, pctFloat: ks.shortPercentOfFloat == null ? null : ks.shortPercentOfFloat * 100, pctOut: ks.sharesPercentSharesOut == null ? null : ks.sharesPercentSharesOut * 100, daysToCover: ks.shortRatio, prior: ks.sharesShortPriorMonth, priorDate: isoDay(ks.sharesShortPreviousMonthDate), finra };
    else if (finra) short = { kind: "finra", ...finra };
    else if (finraFailed) unread.add("short");
    // FAIL-1: Yahoo's short interest not read (its key statistics failed), with or without a FINRA share beside it
    if (failed.has("keystats")) unread.add("interest");
  }

  // share counts. Japan: the company's own count in its latest 決算短信 (treasury shares included, and shown
  // beside it), since that is the count its market value is quoted on. Elsewhere Yahoo's key statistics, and
  // failing those the latest annual statements.
  const f = fin.fin;
  const finShares = lastFy(f, "shares"), finDiluted = lastFy(f, "dilutedShares"), now = f?.sharesNow ?? null;
  const shares = {
    outstanding: now?.outstanding ?? ks?.sharesOutstanding ?? finShares, diluted: finDiluted,
    dilutedNote: finDiluted == null ? (f?.source === "edinetdb" ? "No diluted share count: the company reports no diluted EPS for the latest fiscal year (nothing that would dilute), or a later split changed the share basis" : "The source gives no diluted share count for this company")
      : f?.source === "edinetdb" ? "Implied by the latest fiscal year's diluted EPS: net income over diluted EPS (a company in Japan reports the diluted EPS, not the share count behind it)" : "Weighted average diluted shares of the latest fiscal year, as in the statements",
    treasury: now?.treasury ?? null, float: ks?.floatShares ?? null,
    asOf: now ? now.asOf : ks?.sharesOutstanding != null ? today() : null,
    source: now ? "The company's latest 決算短信 (EDINET DB); treasury shares included" : ks?.sharesOutstanding != null ? "Yahoo Finance" : finShares != null ? "the latest annual statements" : null,
  };

  // valuation on the latest fiscal year and on the company's guidance; book value per share from the statements
  const eq = lastFy(f, "equity"), sh = lastFy(f, "shares");
  const bps = lastFy(f, "bps") ?? (eq != null && sh != null && sh > 0 ? eq / sh : null);
  const val = { ...valuation(q.price, { eps: lastFy(f, "eps"), epsGuide: guided(f, "eps"), bps, dps: lastFy(f, "dps"), dpsGuide: guided(f, "dps") }), basis: f ? "Price over the latest fiscal year's EPS and book value per share, and over the company's guidance where it gives one; yield = DPS over price" : null };

  // the limit chip (L-2): a placed Tokyo name's daily limits for the page's own quote, on the row the lists read
  // (rules/limitrow.ts); a name not placed, or a database from before the chip's columns, gets neither field
  const placed = new Set((con ?? []).some((c: { idx: string }) => LIMIT_LISTS.includes(c.idx)) ? [symbol] : []);
  if (jp && limitsUnread(lr, !conErr, placed.size > 0)) unread.add("limits");
  const limit = lf ? rowLimitState(lf.stat, symbol, pagePrint(q), { members: placed, holidays: lf.holidays, now: new Date() }) : null;

  return {
    symbol, name: q.name ?? symbol, exchange: q.exchange, currency: q.currency, quoteType: q.quoteType,
    sector: member?.sector ?? null, industry: member?.gics_industry ?? null, indices: (con ?? []).map((c) => c.idx),
    price: q.price, prevClose: q.prevClose, pct: q.price != null && q.prevClose ? (q.price / q.prevClose - 1) * 100 : null, asOf: q.time ? new Date(q.time * 1000).toISOString() : null,
    open: q.open ?? null, high: q.high ?? null, low: q.low ?? null, volume: q.volume, mcap: q.marketCap,
    benchmarks, perf: perfRows(own, benches, q.price, q.prevClose), range: range52w(own, q.price),
    vol: { m1: realisedVol(own, 21), m3: realisedVol(own, 63), m12: realisedVol(own, 252) },
    beta: benches.map((b) => betaCorr(own, b, 252)), drawdown: maxDrawdown(own, 12),
    turnover: { d20: { shares: d20.shares, value: d20.value }, d60 },
    shares, short, moves,
    earningsAt: q.earningsAt ? new Date(q.earningsAt * 1000).toISOString() : null, earningsEst: q.earningsEst ?? null,
    val, fin: f, finNote: fin.note,
    feed,   // since 20 Nov 2026; a page from before ignores it, and the page shows no NEWS panel without it
    ...stockLimitFields(limit),   // `limits` and, at a limit, `lim` (since 24 Nov 2026; no page reads them yet)
    ...(unread.size ? { unread: UNREAD_ORDER.filter((u) => unread.has(u)) } : {}),   // DB-R2a (14 Dec 2026)
  };
}
