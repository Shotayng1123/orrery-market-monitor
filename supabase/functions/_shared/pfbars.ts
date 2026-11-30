// The paper portfolio's bars, read with the Monitor's own chart reader (./yahoo.ts chart(), the one the stock page uses)
// and stored as fetched: the daily bars (P-2.4a, 30 Nov 2026), for the average daily volume an order is paced on
// (./pf/adtv.ts holds the rules, with the plan's lines), and the one-minute bars (P-2.4b, 30 Nov 2026), for the fills of
// a later step (./pf/minute.ts holds the rules). The server's only read from outside for this is that reader, by the
// server's own code, never by a job on GitHub: a job's log is public, and the names a book trades are not (the plan's
// C-1, l.1373–1377: "a new name's ten years of bars are fetched by the server (one chart call)").
//
// WHAT IS STORED, AND WHEN (the plan's l.1432: daily bars of names "held, ever ordered, or benchmarks", stored as
// fetched and never re-adjusted; a 10-year backfill on first use). A name's bars are stored when an order in it is
// accepted (`keep`, which the route calls after the order is placed): the ten years the read brought, in one write.
// A ticket that only looks at a name not held stores no bars. For a name that is held, a later read adds the days after
// the last one held (by a look too); a day that is held is never written again. The stored bars are for marks and audit
// (PM A's A6): they enter no average. What a read hands the route is the read's own bars, for every name alike, and the
// route works the session's figure from them (./pf/adtv.ts, ONE FIGURE A SESSION).
// WHAT A READ GIVES. Every read leaves its newest daily bar out (the plan's V-37, l.1319: the average takes "trade
// dates up to the day before the newest; the newest bar's volume counts only once read again"): that bar is taken,
// and stored, from a later read that holds a newer bar after it. Its date is handed back (`newest`), so the average
// can say that a session is not counted yet rather than call it missing from the feed.
// HOW OFTEN THE SOURCE IS ASKED (README.md and supabase/README.md say it with these constants' figures, and
// sim/readme.test.ts reads them here, so the sentence cannot drift: the ledger's P24-R1). One request shape for every
// name, held or not: ten years of daily bars. A server instance keeps, FOR EACH ACCOUNT, its MEMO_NAMES newest reads,
// one a name: a read that worked for MEMO_MS (the ticket asks again each minute while it is open), a read that failed
// for FAILED_MS; that account's looks at a name whose read is kept or in flight share it. An account's reads serve no
// other account (PM A's A9, and the designer's D11 flag: a read kept for the name alone let another account's look,
// within ten minutes, be answered from it, and so be told by its figure and its time that the name had been looked at):
// another account's look at the name asks the source itself. So a look asks the source at most once, as before, and N
// accounts that look at one name within ten minutes on one instance ask N times where before they asked once. The read
// of an account's 21st name drops that account's oldest read of the 20, never another account's, and that name is then
// asked again at the account's next look, whatever the read's age (the re-check of 30 Nov 2026: 21 names, then the first
// again, asked twice inside its ten minutes, and inside its minute after a failed read). Reads past their time are let
// go, the oldest first and at most MEMO_NAMES at a look of any account, which changes no answer (a read past its time is
// asked again anyway) and keeps a look's own work the same however many reads other accounts hold (a sweep of every
// account's reads at each look took 0.8 ms with 20,000 held: C/p25g2/sweep.log). Each instance keeps its own: no bound
// holds across instances, and none on how many accounts' reads an instance holds within ten minutes. Each request waits at most READ_LIMIT_MS for a host's answer (the
// work order of 30 Nov 2026, §1: "Each call has its own limit of 8 s a host"; the chart reader's own is 40 s), and the
// ticket waits for the read at most ./pf/route.ts BARS_WAIT_MS: a read that takes longer goes on, and is the next
// look's (the ledger's P24-V5). The minute reader keeps nothing between runs: what it read is in the table.
// WHICH NAMES ARE HELD IS NOT TOLD (the fix of 30 Nov 2026, the verifier's V-1). A look does the same work outside
// whether the name is held or not: the same request under the same rule, also where the bars held already reach the
// window's last session (before, such a look asked nothing, and the clock told a held name from another). Where the
// read fails the look fails for every name alike, in the same words: no answer is made of the store alone. Nothing
// handed back says which, so which names are stored cannot be read through the API, and a held name's average is the
// read's as any other's (A6). What is left: for a held name a look also writes a new day's row once (one call to the
// database, no outside request). Nothing here logs.
// THE ONE-MINUTE BARS (P-2.4b). `minuteReader` reads the one name it is handed: which names is its caller's, the fills
// job of a later step (names with a working order: the plan's l.1431, A2), and nothing calls it yet. `day` reads the
// day so far (one request a name a run) and stores its complete bars; `before` reads the five sessions before a session
// in seven-day windows (no request where each of the five is held from a read made after its end plus the name's
// delay; else one, or two where one window does not reach the oldest). A session the source never gives is asked again
// at each call of `before`: how often it is called is its caller's to bound (the ledger's P24b-N4). A stored minute is
// never written again.
import { chart, type ChartSeries } from "./yahoo.ts";
import { VENUE_TZ, ymdIn, type Holidays, type Venue } from "./pf/calendar.ts";
import { BARS_SOURCE, sessionsBefore, type DayBar } from "./pf/adtv.ts";
import type { ChartOptions } from "./yahoo.ts";
import { completeOf, DAY_READ, dayAfter, dayStartsAt, endedFor, K_SESSIONS, MINUTE_SOURCE, minuteBarsOf, sessionEndsAt, sessionStartsAt, WINDOW_DAYS, WINDOWS_MAX, type MinBar } from "./pf/minute.ts";
export type { MinBar } from "./pf/minute.ts";

/** A daily bar as fetched: its day in the exchange's own calendar, and what the source gave (none kept as null). */
export interface FetchedBar { d: string; o: number | null; h: number | null; l: number | null; c: number | null; v: number | null }
/** The stored bars of one name: the database's two functions on the server (./pfstore.ts sqlBars), a list in the checks. */
export interface BarsDb {
  /** the name's bars from a day on, oldest first, and the last day held for it (null: none) */
  get(symbol: string, from: string): Promise<{ last: string | null; rows: DayBar[] }>;
  /** adds bars as fetched; a day that is held is left as it is; how many were added */
  put(symbol: string, source: string, rows: FetchedBar[]): Promise<number>;
}
/** A one-minute bar as stored (P-2.4b): as fetched (./pf/minute.ts MinBar), with its source and when the server made
 *  the read that brought it. */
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
export type ReadChart = (symbol: string, range: string, interval: string, o?: ChartOptions) => Promise<ChartSeries>;
/** What a read hands the route: the read's own bars before the feed's newest (for every name alike: the stored bars
 *  enter no average, A6), that newest bar's day, when the read was made (`at`), and `keep`, which stores what was read
 *  for a name not held yet (called once an order in it is accepted). */
export interface BarsRead { bars: DayBar[]; newest: string | null; at: string; keep: () => Promise<void> }

/** A chart read's daily bars, by the exchange's own day, the newest day's left out; a day given twice is kept once,
 *  as first given. */
export function barsOf(s: ChartSeries, venue: Venue): { rows: FetchedBar[]; newest: string | null } {
  const num = (x: number | null | undefined): number | null => (typeof x === "number" && Number.isFinite(x) ? x : null);
  const all = s.timestamp.map((t, i) => ({ d: ymdIn(VENUE_TZ[venue], new Date(t * 1000)), o: num(s.open[i]), h: num(s.high[i]), l: num(s.low[i]), c: num(s.close[i]), v: num(s.volume[i]) }));
  const newest = all.reduce<string | null>((m, b) => (m == null || b.d > m ? b.d : m), null), seen = new Set<string>();
  return { rows: all.filter((b) => b.d < (newest ?? "") && !seen.has(b.d) && !!seen.add(b.d)).sort((a, b) => (a.d < b.d ? -1 : 1)), newest };
}
export const MEMO_NAMES = 20, MEMO_MS = 10 * 60e3, FAILED_MS = 60e3, READ_LIMIT_MS = 8000;
const RANGE = "10y";
/** What a failed read says, for every name alike: no address, no symbol, nothing of the source's own message. */
export const BARS_UNREAD = "the name's daily bars could not be read";

export function barsReader(db: BarsDb, o: { read?: ReadChart; now?: () => Date } = {}): (symbol: string, venue: Venue, want: { from: string; to: string }, account?: string) => Promise<BarsRead> {
  const read = o.read ?? chart, now = o.now ?? (() => new Date());
  // for each account, one entry per name: the request in flight or its answer (null: it failed), and when it was started
  type Got = { rows: FetchedBar[]; newest: string | null };
  type Kept = { at: number; failed: boolean; got: Promise<Got | null> };
  const memo = new Map<string, Map<string, Kept>>(), stale = (k: Kept, t: number): boolean => t - k.at >= (k.failed ? FAILED_MS : MEMO_MS);
  // every kept read, oldest first, whoever's it is: what the sweep below walks (a read made again goes to the end)
  const order = new Map<Kept, { who: string; name: string }>();
  const drop = (k: Kept): void => { const e = order.get(k); order.delete(k); const kept = e ? memo.get(e.who) : undefined; if (e && kept?.get(e.name) === k) { kept.delete(e.name); if (!kept.size) memo.delete(e.who); } };
  return async (symbol, venue, want, account = "") => {
    const held = await db.get(symbol, want.from), nothing = (): Promise<void> => Promise.resolve(), t = now().getTime();
    // reads past their time are let go, the oldest first and at most MEMO_NAMES a look: each would be asked again at its
    // account's next look anyway, and a look's own work does not grow with the reads other accounts hold
    let swept = 0;
    for (const k of order.keys()) { if (swept++ >= MEMO_NAMES || !stale(k, t)) break; drop(k); }
    const mine = memo.get(account) ?? new Map<string, Kept>();
    let m = mine.get(symbol);
    if (!m || stale(m, t)) {
      const fresh: Kept = { at: t, failed: false, got: Promise.resolve<Got | null>(null) };
      fresh.got = read(symbol, RANGE, "1d", { limitMs: READ_LIMIT_MS }).then((s): Got | null => barsOf(s, venue)).catch((): null => { fresh.failed = true; return null; });
      if (m) drop(m);
      m = fresh; mine.set(symbol, m); order.set(m, { who: account, name: symbol });
      if (mine.size > MEMO_NAMES) drop(mine.values().next().value as Kept);   // (a read of ten years is some 2,500 bars: a few names' at most are kept for an account)
      memo.set(account, mine);
    }
    const got = await m.got;
    if (!got) throw new Error(BARS_UNREAD);
    const after = got.rows.filter((b) => held.last == null || b.d > held.last), at = new Date(m.at).toISOString();
    // a name that is held: the days after the last one held are added now, as fetched (a failed write is the next read's)
    if (held.last != null && after.length) await db.put(symbol, BARS_SOURCE, after).catch(() => 0);
    const bars: DayBar[] = got.rows.filter((b) => b.d >= want.from).map((b) => ({ d: b.d, v: b.v, at }));
    return { bars, newest: got.newest, at, keep: held.last == null ? async () => { await db.put(symbol, BARS_SOURCE, got.rows); } : nothing };
  };
}

// ---------- the one-minute bars (P-2.4b) ----------
/** What a failed minute read says: no address, no symbol, nothing of the source's own message. */
export const MINUTES_UNREAD = "the name's one-minute bars could not be read";
export const DELAY_UNKNOWN = "the name's declared delay is not known: no session's end completes a bar";
export const SESSIONS_UNKNOWN = "the holiday rows do not reach the five sessions before";
/** `before`'s answer: the requests it made, the minutes it added, and which of the five sessions are held from a read
 *  made after their end plus the name's delay, and which are not (A2, point 5: k waits for those). */
export type MinuteBefore = { state: "read"; asked: number; added: number[]; held: string[]; missing: string[] } | { state: "unknown"; why: string };
export interface MinuteReader {
  /** the day so far, one request; its complete bars stored; the minutes added */
  day(symbol: string, venue: Venue, delayMin: number | null, hol: Holidays): Promise<{ added: number[] }>;
  /** the five sessions before `session`: 0, 1 or 2 requests */
  before(symbol: string, venue: Venue, session: string, delayMin: number | null, hol: Holidays): Promise<MinuteBefore>;
}
export function minuteReader(db: MinBarsDb, o: { read?: ReadChart; now?: () => Date } = {}): MinuteReader {
  const read = o.read ?? chart, now = o.now ?? (() => new Date());
  // one request, its complete bars stored as fetched with the moment the read was made (its start)
  const once = async (symbol: string, venue: Venue, delayMin: number | null, hol: Holidays, window?: { period1: number; period2: number }): Promise<number[]> => {
    const at = now();
    const s = await read(symbol, DAY_READ.range, DAY_READ.interval, { ...(window ? { window } : {}), limitMs: READ_LIMIT_MS }).catch((): never => { throw new Error(MINUTES_UNREAD); });
    const done: MinBar[] = completeOf(minuteBarsOf(s), venue, at, delayMin, hol);
    return done.length ? await db.put(symbol, MINUTE_SOURCE, at.toISOString(), done) : [];
  };
  const iso = (ms: number): string => new Date(ms).toISOString();
  const held = async (symbol: string, venue: Venue, day: string, delayMin: number, hol: Holidays): Promise<boolean> =>
    (await db.get(symbol, iso(sessionStartsAt(venue, day)), iso(sessionEndsAt(venue, day, hol)))).some((b) => endedFor(venue, day, Date.parse(b.at), delayMin, hol));
  return {
    day: async (symbol, venue, delayMin, hol) => ({ added: await once(symbol, venue, delayMin, hol) }),
    before: async (symbol, venue, session, delayMin, hol) => {
      if (delayMin == null) return { state: "unknown", why: DELAY_UNKNOWN };
      const days = sessionsBefore(venue, session, K_SESSIONS, hol);
      if (!days) return { state: "unknown", why: SESSIONS_UNKNOWN };
      const missing = async (): Promise<string[]> => { const out: string[] = []; for (const d of days) if (!(await held(symbol, venue, d, delayMin, hol))) out.push(d); return out; };
      let want = await missing(), asked = 0;
      const added: number[] = [];
      if (want.length) {
        const oldest = sessionStartsAt(venue, want[0]);
        let p2 = Math.min(now().getTime(), dayStartsAt(venue, dayAfter(want[want.length - 1])));
        for (let w = 0; w < WINDOWS_MAX && p2 > oldest; w++) {
          const p1 = p2 - WINDOW_DAYS * 86400e3;
          asked++; added.push(...(await once(symbol, venue, delayMin, hol, { period1: p1 / 1000, period2: p2 / 1000 })));
          p2 = p1;
        }
        want = await missing();
      }
      return { state: "read", asked, added, held: days.filter((d) => !want.includes(d)), missing: want };
    },
  };
}
