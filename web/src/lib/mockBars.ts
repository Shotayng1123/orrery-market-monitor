// Dev-only (the local copy, `VITE_DEV_MOCK=1`): the stand-in daily bars, one source for the order ticket's stand-in
// server (lib/mockPf.ts) and the stock page's KEY DATA (lib/mockStock.ts). Since A7 (8 Dec 2026; the ledger's P24-I3:
// KEY DATA said 20.0m and the ticket 25.0m for 7203.T) both work one figure by one rule, the ticket's (lib/pf/adtv.ts
// adtvOf, the server's own file), from these made-up volumes at the page's clock (`om_mock_now`). Never in a
// production build: only the stand-in files reach it.
import { adtvOf, ADTV_SESSIONS, sessionOf, sessionsBefore, type DayBar } from "./pf/adtv.ts";
import { sessionOpens, venueNow, VENUE_TZ, ymdIn, type Holidays, type Venue } from "./pf/calendar.ts";
import { EARLY_CLOSES } from "./sessions";

/** The stand-in volumes in shares a session, as the feed would give them at the page's clock: every session of the
 *  venue before the feed's newest bar (its latest session day that has opened), which is left out and named, as the
 *  server's reader does. 7203.T trades 25.0m a session (the designer's figure); 1306.T 1.0m with three sessions of none
 *  (the plan's X-3 example: 0.95m); AAPL has three sessions missing from the feed; 9997.T trades 8.0m with three sessions
 *  of none (A7's case 1 on a stock's page, as 1306.T's is a fund's: 7.6m); 9998.T was listed 45 sessions ago (A7's
 *  case 4: the mean of 45 of 60); 9999.T 12 sessions ago: under 20, no order. A name not listed here trades 20.0m
 *  a session on the stock page (its stand-in figure before A7); the ticket has no print for it. */
export const VOLUMES: Record<string, { v: number; zero?: number[]; gap?: number[]; last?: number }> = {
  "7203.T": { v: 25_000_000 }, "6758.T": { v: 12_400_000 }, "1306.T": { v: 1_000_000, zero: [10, 25, 40] }, "9984.T": { v: 9_800_000 }, "9997.T": { v: 8_000_000, zero: [10, 25, 40] }, "9998.T": { v: 2_400_000, last: 45 }, "9999.T": { v: 480_000, last: 12 },
  "NVDA": { v: 187_300_000 }, "AAPL": { v: 52_000_000, gap: [5, 20, 35] }, "SPY": { v: 71_500_000 },
};
const OTHERS = { v: 20_000_000 };
/** The holiday rows the stand-in server holds (lib/mockPf.ts facts): `rows` as lib/mock.ts mockHolidays gives them. */
export const standInHolidays = (rows: Partial<Record<string, string[]>>): Holidays => ({ ...rows, through: "2027-12-31", since: "2026-01-01", early: { NYSE: EARLY_CLOSES.NYSE ?? {} } } as Holidays);
/** A read of a name's daily bars between two days, at `now`: the ticket's stand-in reader asks for the window's days,
 *  KEY DATA the same. Null for a name with no stand-in bars where `others` is false (the ticket's reader then fails). */
export function standInRead(symbol: string, venue: Venue, want: { from: string; to: string }, now: number, hol: Holidays, others = false): { bars: DayBar[]; newest: string | null; at: string } | null {
  const spec = VOLUMES[symbol] ?? (others ? OTHERS : null);
  if (!spec) return null;
  const lastOpen = venueNow(venue, new Date(now), hol).lastOpen, newest = lastOpen != null ? ymdIn(VENUE_TZ[venue], new Date(lastOpen)) : null;
  const days: string[] = [];
  for (let d = want.from; d <= want.to; d = new Date(Date.parse(`${d}T00:00:00Z`) + 86400e3).toISOString().slice(0, 10)) if (sessionOpens(venue, d, hol) != null) days.push(d);
  const at = new Date(now - 60e3).toISOString();
  const bars = days.map((d, i): DayBar | null => (spec.gap?.includes(i) || (spec.last != null && i < days.length - spec.last) ? null : { d, v: spec.zero?.includes(i) ? 0 : spec.v, at })).filter((b): b is DayBar => !!b && (newest == null || b.d < newest));
  return { bars, newest, at };
}
/** KEY DATA's 60-day figures on the stand-in page, as the server works them (supabase/functions/_shared/stockstats.ts
 *  keyVolume): the ticket's rule over the stand-in read, for the session an order sent now would first work in. The
 *  value is the figure times the stand-in's price (its bars carry no closes). */
export function standInVolume(symbol: string, venue: Venue, now: number, hol: Holidays, price: number) {
  const session = sessionOf(venue, new Date(now), hol), days = session ? sessionsBefore(venue, session, ADTV_SESSIONS, hol) : null;
  if (!session || !days) return { rule: "x3" as const, state: "calendar" as const, shares: null, value: null };
  const r = standInRead(symbol, venue, { from: days[0], to: days[days.length - 1] }, now, hol, true)!, a = adtvOf(venue, session, r.bars, hol, { newest: r.newest });
  if (!a) return { rule: "x3" as const, state: "calendar" as const, shares: null, value: null };
  const held = new Set(r.bars.map((b) => b.d)), last = [...days].reverse().find((d) => held.has(d)) ?? null;
  return { rule: "x3" as const, state: a.state, shares: a.shares, value: a.shares == null ? null : a.shares * price, session: a.session, from: a.from, to: a.to, last, sessions: a.sessions, window: a.window, zero: a.zero, gaps: a.gaps, pending: a.pending,
    // the 20-day figures by the old rule over the same read: the 20 most recent days with a trade before the newest bar
    d20: ((t) => (t.length < 20 ? null : t.reduce((x, b) => x + (b.v as number), 0) / 20))(r.bars.filter((b) => (b.v ?? 0) > 0).slice(-20)) };
}
