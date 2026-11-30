// COPY of supabase/functions/_shared/pf/minute.ts: edit that file, then run `node tools/sync-pf.cjs` from web/.
// The paper portfolio's one-minute bars (P-2.4b, 30 Nov 2026): a chart read's minute bars, and which of them are
// complete, so that only those are stored. Pure: the read, the moment it was made, the name's declared delay and the
// holidays are handed in. The server's reader (../pfbars.ts minuteReader) stores what this says; the fills of a later
// step read the stored bars. Every rule here has its line:
//   WHAT IS STORED (the plan's l.1431: "one-minute OHLCV for names with working orders, as fetched, kept 30 days; a bar
//     is used only once complete"; PM A's A2 of 30 Nov 2026). A bar is stored as fetched once it is complete, and never
//     written again: the source's one-minute bars of an ended session differ between reads (7203.T's 19 Nov, read on
//     20 and on 21 Nov: A2), so the stored bar is the record (the plan's l.1541–1542). The partial bar at the end of a
//     read is never stored (X-5, l.1541).
//   COMPLETE (the plan's l.1540–1541 with A8's gap 4). A bar is complete when a later bar of the name is in the same
//     read, or the read was made after its session's end PLUS THE NAME'S DECLARED DELAY. The declared field governs (A8:
//     20 minutes Tokyo, 15 the Nasdaq-listed names, 0 SPY; the plan's V-5: "each name's delay from the quote's own
//     field"); it is handed in, and where it is not known (null) only the first arm completes a bar. The plan's check
//     (l.1544): a read whose newest bar is 10:05 completes nothing of 10:05 until a read holds 10:06.
//   Read cautiously, where the lines leave a choice (nothing here is a figure of its own):
//     - "a later bar" is a later minute of the read that carries a figure (open, high, low, close or volume); a minute
//       the read lists with none at all does not complete the bars before it;
//     - "its session's end" is the end of the day's last session at its exchange (Tokyo 15:30 JST, New York 16:00 ET,
//       or the early close the Monitor's table holds for that day): Tokyo's morning session's end does not complete its
//       last bar, which completes when the afternoon's first bar is read;
//     - a bar whose time is not a minute's start (the read's bar in progress) is not a minute bar and is never stored;
//       a minute the read gives twice is kept as first given.
//   HOW MANY SESSIONS (A2: "its one-minute bars of the five sessions before (for k), by one read by the server; then
//     each session's bars as they complete"; the work order of 30 Nov 2026, §1): the day's read, `range=1d&interval=1m`,
//     and for the five sessions before, ONE request shape: a window of seven days by `period1`/`period2` with
//     `interval=1m` (the shape the probe pf_yahoo_hist read, its log l.54–61), a second window where the first does not
//     reach the oldest of the five, and no more.
import { SEGMENTS, VENUE_TZ, venueAt, ymdIn, type Holidays, type Venue } from "./calendar.ts";

/** Where the one-minute bars come from, as each stored row says. */
export const MINUTE_SOURCE = "Yahoo Finance one-minute bars, unofficial";
/** The day's read of a name. */
export const DAY_READ = { range: "1d", interval: "1m" } as const;
/** The five sessions' read: windows of seven days, at most two, for the five sessions before a session (k: A2). */
export const WINDOW_DAYS = 7, WINDOWS_MAX = 2, K_SESSIONS = 5;

/** A one-minute bar as fetched: its minute's start in seconds since 1970, and what the source gave (none kept as null). */
export interface MinBar { t: number; o: number | null; h: number | null; l: number | null; c: number | null; v: number | null }
/** The part of a chart read this file reads. */
export interface MinuteSeries { timestamp: number[]; open: Array<number | null>; high: Array<number | null>; low: Array<number | null>; close: Array<number | null>; volume: Array<number | null> }

const num = (x: number | null | undefined): number | null => (typeof x === "number" && Number.isFinite(x) ? x : null);
const given = (b: MinBar): boolean => b.o != null || b.h != null || b.l != null || b.c != null || b.v != null;

/** A read's minute bars, oldest first: only those stamped at a minute's start, a minute given twice kept as first given. */
export function minuteBarsOf(s: MinuteSeries): MinBar[] {
  const seen = new Set<number>(), out: MinBar[] = [];
  s.timestamp.forEach((t, i) => {
    if (!Number.isInteger(t) || t % 60 !== 0 || seen.has(t)) return;
    seen.add(t); out.push({ t, o: num(s.open[i]), h: num(s.high[i]), l: num(s.low[i]), c: num(s.close[i]), v: num(s.volume[i]) });
  });
  return out.sort((a, b) => a.t - b.t);
}
/** The day of a bar at its exchange. */
export const barDay = (venue: Venue, t: number): string => ymdIn(VENUE_TZ[venue], new Date(t * 1000));
/** When a day's last session ends at the venue (ms): its regular end, or the early close the holidays hold for it. */
export function sessionEndsAt(venue: Venue, ymd: string, hol: Holidays): number {
  const segs = SEGMENTS[venue];
  return venueAt(venue, ymd, hol.early?.[venue]?.[ymd] ?? segs[segs.length - 1][1]);
}
/** The day after a day. */
export const dayAfter = (ymd: string): string => new Date(Date.parse(`${ymd}T00:00:00Z`) + 86400e3).toISOString().slice(0, 10);
/** When a day begins at the venue, its midnight (ms). */
export const dayStartsAt = (venue: Venue, ymd: string): number => venueAt(venue, ymd, 0);
/** When a day's first session opens at the venue (ms). */
export const sessionStartsAt = (venue: Venue, ymd: string): number => venueAt(venue, ymd, SEGMENTS[venue][0][0]);
/** Whether the moment `at` (ms) is past a day's session end plus the declared delay; never where the delay is not known. */
export const endedFor = (venue: Venue, ymd: string, at: number, delayMin: number | null, hol: Holidays): boolean =>
  delayMin != null && Number.isFinite(delayMin) && delayMin >= 0 && at >= sessionEndsAt(venue, ymd, hol) + delayMin * 60e3;

/** The complete bars of a read made at `readAt`: those with a later bar carrying a figure in the same read, and those of
 *  a day whose session had ended, plus the declared delay, when the read was made. */
export function completeOf(bars: MinBar[], venue: Venue, readAt: Date, delayMin: number | null, hol: Holidays): MinBar[] {
  const newest = bars.reduce((m, b) => (given(b) && b.t > m ? b.t : m), Number.NEGATIVE_INFINITY), at = readAt.getTime();
  return bars.filter((b) => b.t < newest || endedFor(venue, barDay(venue, b.t), at, delayMin, hol));
}
