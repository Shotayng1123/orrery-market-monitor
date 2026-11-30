// The paper portfolio's daily bars (P-2.4a, 30 Nov 2026): read with the Monitor's own chart reader (./yahoo.ts chart(),
// the one the stock page uses) and stored as fetched, for the average daily volume an order is paced on
// (./pf/adtv.ts holds the rules, with the plan's lines). The server's only read from outside for this is that reader,
// by the server's own code, never by a job on GitHub: a job's log is public, and the names a book trades are not
// (the plan's C-1, l.1373–1377: "a new name's ten years of bars are fetched by the server (one chart call)").
//
// WHAT IS STORED, AND WHEN (the plan's l.1432: daily bars of names "held, ever ordered, or benchmarks", stored as
// fetched and never re-adjusted; a 10-year backfill on first use). A name's bars are stored when an order in it is
// accepted (`keep`, which the route calls after the order is placed): the ten years the read brought, in one write.
// A ticket that only looks stores nothing. For a name that is held, a later read adds the days after the last one
// held; a day that is held is never written again.
// WHAT A READ GIVES. Every read leaves its newest daily bar out (the plan's V-37, l.1319: the average takes "trade
// dates up to the day before the newest; the newest bar's volume counts only once read again"): that bar is taken,
// and stored, from a later read that holds a newer bar after it. Its date is handed back (`newest`), so the average
// can say that a session is not counted yet rather than call it missing from the feed.
// HOW OFTEN THE SOURCE IS ASKED. Not at all while the bars held reach the window's last session. Otherwise one chart
// request per name: ten years of daily bars for a name not held (or held with a gap of five months or more), six
// months for a top-up; and at most one per name in ten minutes on one server instance (the ticket asks again each
// minute while it is open; ten minutes is the engineer's bound on requests, not a figure any screen shows).
// The same answer for a name that is held as for one that is not: nothing handed back says which, so which names are
// stored cannot be read through the API. Nothing here logs.
import { chart, type ChartSeries } from "./yahoo.ts";
import { VENUE_TZ, ymdIn, type Venue } from "./pf/calendar.ts";
import { BARS_SOURCE, type DayBar } from "./pf/adtv.ts";

/** A daily bar as fetched: its day in the exchange's own calendar, and what the source gave (none kept as null). */
export interface FetchedBar { d: string; o: number | null; h: number | null; l: number | null; c: number | null; v: number | null }
/** The stored bars of one name: the database's two functions on the server (./pfstore.ts sqlBars), a list in the checks. */
export interface BarsDb {
  /** the name's bars from a day on, oldest first, and the last day held for it (null: none) */
  get(symbol: string, from: string): Promise<{ last: string | null; rows: DayBar[] }>;
  /** adds bars as fetched; a day that is held is left as it is; how many were added */
  put(symbol: string, source: string, rows: FetchedBar[]): Promise<number>;
}
export type ReadChart = (symbol: string, range: string, interval: string) => Promise<ChartSeries>;
/** What a read hands the route: the bars before the feed's newest, that newest bar's day where the source was asked,
 *  and `keep`, which stores what was read for a name not held yet (called once an order in it is accepted). */
export interface BarsRead { bars: DayBar[]; newest: string | null; keep: () => Promise<void> }

/** A chart read's daily bars, by the exchange's own day, the newest day's left out; a day given twice is kept once,
 *  as first given. */
export function barsOf(s: ChartSeries, venue: Venue): { rows: FetchedBar[]; newest: string | null } {
  const num = (x: number | null | undefined): number | null => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const all = s.timestamp.map((t, i) => ({ d: ymdIn(VENUE_TZ[venue], new Date(t * 1000)), o: num(s.open[i]), h: num(s.high[i]), l: num(s.low[i]), c: num(s.close[i]), v: num(s.volume[i]) }));
  const newest = all.reduce<string | null>((m, b) => (m == null || b.d > m ? b.d : m), null), seen = new Set<string>();
  return { rows: all.filter((b) => b.d < (newest ?? "") && !seen.has(b.d) && !!seen.add(b.d)).sort((a, b) => (a.d < b.d ? -1 : 1)), newest };
}
const MEMO_MS = 10 * 60e3, GAP_DAYS = 150;

export function barsReader(db: BarsDb, o: { read?: ReadChart; now?: () => Date } = {}): (symbol: string, venue: Venue, want: { from: string; to: string }) => Promise<BarsRead> {
  const read = o.read ?? chart, now = o.now ?? (() => new Date());
  const memo = new Map<string, { at: number; whole: boolean; rows: FetchedBar[]; newest: string | null }>();
  return async (symbol, venue, want) => {
    const held = await db.get(symbol, want.from), nothing = (): Promise<void> => Promise.resolve();
    if (held.last != null && held.last >= want.to) return { bars: held.rows, newest: null, keep: nothing };
    const t = now(), whole = held.last == null || (t.getTime() - Date.parse(`${held.last}T00:00:00Z`)) / 86400e3 > GAP_DAYS;
    let m = memo.get(symbol);
    if (!m || t.getTime() - m.at >= MEMO_MS || (whole && !m.whole)) {
      m = { at: t.getTime(), whole, ...barsOf(await read(symbol, whole ? "10y" : "6mo", "1d"), venue) };
      memo.set(symbol, m);
      if (memo.size > 20) memo.delete(memo.keys().next().value as string);   // (a read of ten years is some 2,500 bars: a few names' at most are kept)
    }
    const got = m, after = got.rows.filter((b) => held.last == null || b.d > held.last), at = new Date(got.at).toISOString();
    // a name that is held: the days after the last one held are added now, as fetched (a failed write is the next read's)
    if (held.last != null && after.length) await db.put(symbol, BARS_SOURCE, after).catch(() => 0);
    const bars: DayBar[] = [...held.rows, ...after.filter((b) => b.d >= want.from).map((b) => ({ d: b.d, v: b.v, at }))];
    return { bars, newest: got.newest, keep: held.last == null ? async () => { await db.put(symbol, BARS_SOURCE, got.rows); } : nothing };
  };
}
