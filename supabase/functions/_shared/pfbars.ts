// The paper portfolio's daily bars (P-2.4a, 30 Nov 2026): read with the Monitor's own chart reader (./yahoo.ts chart(),
// the one the stock page uses) and stored as fetched, for the average daily volume an order is paced on
// (./pf/adtv.ts holds the rules, with the plan's lines). The server's only read from outside for this is that reader,
// by the server's own code, never by a job on GitHub: a job's log is public, and the names a book trades are not
// (the plan's C-1, l.1373–1377: "a new name's ten years of bars are fetched by the server (one chart call)").
//
// WHAT IS STORED, AND WHEN (the plan's l.1432: daily bars of names "held, ever ordered, or benchmarks", stored as
// fetched and never re-adjusted; a 10-year backfill on first use). A name's bars are stored when an order in it is
// accepted (`keep`, which the route calls after the order is placed): the ten years the read brought, in one write.
// A ticket that only looks at a name not held stores nothing. For a name that is held, a later read adds the days after
// the last one held (by a look too); a day that is held is never written again.
// WHAT A READ GIVES. Every read leaves its newest daily bar out (the plan's V-37, l.1319: the average takes "trade
// dates up to the day before the newest; the newest bar's volume counts only once read again"): that bar is taken,
// and stored, from a later read that holds a newer bar after it. Its date is handed back (`newest`), so the average
// can say that a session is not counted yet rather than call it missing from the feed.
// HOW OFTEN THE SOURCE IS ASKED (the engineer's figures, which no screen shows and no README states as a bound). One
// request shape for every name, held or not: ten years of daily bars. A server instance keeps its 20 newest reads,
// one a name: a read that worked for ten minutes (the ticket asks again each minute while it is open), a read that
// failed for one minute; looks at a name whose read is kept or in flight share it. The read of a 21st name drops the
// oldest read of the 20, and that name is then asked again at its next look, whatever the read's age (the re-check of
// 30 Nov 2026: 21 names, then the first again, asked twice inside its ten minutes, and inside its minute after a
// failed read).
// WHICH NAMES ARE HELD IS NOT TOLD (the fix of 30 Nov 2026, the verifier's V-1). A look does the same work outside
// whether the name is held or not: the same request under the same rule, also where the bars held already reach the
// window's last session (before, such a look asked nothing, and the clock told a held name from another). Where the
// read fails the look fails for every name alike, in the same words: no answer is made of the store alone. Nothing
// handed back says which, so which names are stored cannot be read through the API. What is left: for a held name a
// look also writes a new day's row once (one call to the database, no outside request), and a held name's days keep
// the figures they were stored with where the source later restates them (./pf/adtv.ts, splits). Nothing here logs.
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
/** A one-minute bar as fetched (P-2.4b): its minute's start in seconds since 1970, and what the source gave (none kept
 *  as null). Stored, it also says its source and when the server made the read that brought it. */
export interface MinBar { t: number; o: number | null; h: number | null; l: number | null; c: number | null; v: number | null }
export interface StoredMinBar extends MinBar { source: string; at: string }
/** The stored one-minute bars of one name: the database's three functions on the server (./pfstore.ts sqlMinBars), a
 *  list in the checks. */
export interface MinBarsDb {
  /** adds bars as fetched, with the moment of their read; a minute that is held is left as it is; the minutes added */
  put(symbol: string, source: string, readAt: string, rows: MinBar[]): Promise<number[]>;
  /** the name's bars from a moment up to, not including, another, oldest first */
  get(symbol: string, from: string, to: string): Promise<StoredMinBar[]>;
  /** removes the bars whose own minute is more than 30 days old; hands nothing back */
  prune(): Promise<void>;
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
const MEMO_MS = 10 * 60e3, FAILED_MS = 60e3, RANGE = "10y";
/** What a failed read says, for every name alike: no address, no symbol, nothing of the source's own message. */
export const BARS_UNREAD = "the name's daily bars could not be read";

export function barsReader(db: BarsDb, o: { read?: ReadChart; now?: () => Date } = {}): (symbol: string, venue: Venue, want: { from: string; to: string }) => Promise<BarsRead> {
  const read = o.read ?? chart, now = o.now ?? (() => new Date());
  // one entry per name: the request in flight or its answer (null: it failed), and when it was started
  type Got = { rows: FetchedBar[]; newest: string | null };
  const memo = new Map<string, { at: number; failed: boolean; got: Promise<Got | null> }>();
  return async (symbol, venue, want) => {
    const held = await db.get(symbol, want.from), nothing = (): Promise<void> => Promise.resolve(), t = now().getTime();
    let m = memo.get(symbol);
    if (!m || t - m.at >= (m.failed ? FAILED_MS : MEMO_MS)) {
      const fresh = { at: t, failed: false, got: Promise.resolve<Got | null>(null) };
      fresh.got = read(symbol, RANGE, "1d").then((s): Got | null => barsOf(s, venue)).catch((): null => { fresh.failed = true; return null; });
      m = fresh; memo.delete(symbol); memo.set(symbol, m);
      if (memo.size > 20) memo.delete(memo.keys().next().value as string);   // (a read of ten years is some 2,500 bars: a few names' at most are kept)
    }
    const got = await m.got;
    if (!got) throw new Error(BARS_UNREAD);
    const after = got.rows.filter((b) => held.last == null || b.d > held.last), at = new Date(m.at).toISOString();
    // a name that is held: the days after the last one held are added now, as fetched (a failed write is the next read's)
    if (held.last != null && after.length) await db.put(symbol, BARS_SOURCE, after).catch(() => 0);
    const bars: DayBar[] = [...held.rows, ...after.filter((b) => b.d >= want.from).map((b) => ({ d: b.d, v: b.v, at }))];
    return { bars, newest: got.newest, keep: held.last == null ? async () => { await db.put(symbol, BARS_SOURCE, got.rows); } : nothing };
  };
}
