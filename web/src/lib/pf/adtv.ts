// COPY of supabase/functions/_shared/pf/adtv.ts: edit that file, then run `node tools/sync-pf.cjs` from web/.
// A name's average daily volume and an order's pace (P-2.4a, 30 Nov 2026). Pure: the bars, the holidays and the
// moment are handed in. Every rule here is the plan's settled text (C/portfolio-plan.md, the line beside each); where
// the plan gives no rule, the case is said in words and no figure is made up.
//
// THE AVERAGE (the plan's §2.2 "ADTV for the cap", X-3: l.390, l.1566–1572). For each session (the plan: "fixed at its
// start"; ONE FIGURE A SESSION below says how): the mean volume in shares of the 60 sessions of the
// name's exchange before that session, by the exchange's own calendar (`sessions_cal`, handed in as the holidays). A
// session the exchange held with zero volume counts 0. A session missing from the feed is left out and counted in
// `gaps`. With 20 to 59 sessions, the mean of those, with its count; under 20, no order (P-A14; the designer's PF-5
// table: "No avg daily volume (60d): fewer than 20 sessions"). The session's own bar is never in it: with 60 sessions
// of 1.0m shares the average is 1.0m all day, whatever the day's bar has reached; with three of them at zero, 0.95m
// (l.2319).
// THE FEED'S NEWEST BAR (V-37, l.1319: "the 60-session average … take[s] trade dates up to the day before the newest;
// the newest bar's volume counts only once read again"). A read's newest daily bar is not taken; it is taken from a
// later read that holds a newer bar after it. While a session of the window is still the feed's newest bar it is not
// counted, and is named as such (`pending`), never as a gap.
// ONE FIGURE A SESSION, FOR EACH ACCOUNT (P-2.5 F2, 30 Nov 2026; PM A's A1, points 1 to 3, 5 and 7, A6, and A9, which
// makes it per account). An account's figure for a session is worked once, at the account's first read of the name made
// in that session that holds a daily bar dated that session (then the session before has a newer bar after it, so all
// 60 may count), a read made for that account (its ticket's look or its SEND; ../pfbars.ts keeps each account's reads
// apart), for every name alike, held or not. It is stored as the account's own row, with its counts, its window and the
// five sessions before it as that read gave them (`fixedOf`: k's daily volumes, A2), and the moment of that read
// (`readAt`, A11), and never worked again for that account: every later look and order of the account in the session
// reads it, also where the source has since restated its figures. Two accounts may hold two figures for one name and
// session, each true of the read it came from; no answer reads another account's row or its time. Before that read
// (before the open, a weekend, a holiday, the minutes after the open) the figure is the read's own, marked
// `provisional`, with no time; an order accepted on it keeps it, marked. A name that does not trade in a session shows
// no bar dated it, so its figure is never fixed. The average is worked from the read for every name (A6): the stored
// daily bars enter none.
// SPLITS (X-6, l.393, l.1753–1758): a bar is stored as fetched and never re-adjusted; a statistic reads the bars
// through "the splits recorded … after each bar was stored": a bar from before a split's ex-date, stored before the
// split was recorded, counts × the ratio, from the session of the ex-date on. After a split of one share into ten the
// next day's average in shares is ten times the day before's (l.2321). A bar stored on or after the ex-date, by the
// exchange's own day, is never multiplied, whenever the split was recorded: a read made then "arrives split-adjusted"
// (l.1432, l.1756), so it is in new shares already (the fix of 30 Nov 2026: a split recorded some hours late no longer
// multiplies twice the bars read on its ex-date).
// THE RATE (X-4, l.391, l.1545): each order has its own participation rate, 5–20%, default 20%, the maximum.
// THE PACE: an order fills in one session at most lot_floor(rate × the average) shares (l.1547, the order's own daily
// cap), so an order of q shares needs at least ceil(q ÷ that) sessions. It is an estimate (E): each later session has
// its own average, and the caps per bar and per name (P-2.5) can only slow it.
//
// NOT KNOWN, and said so where it shows:
//   – whether a daily bar of a session that has ended may count while it is still the feed's newest bar. V-37 was read
//     on futures; the plan gives no test for "settled" for a stock's daily volume, and PM A's A1 (point 1) adds no clock
//     test, so the newest bar waits for a later read (before an open and over a weekend the line reads "59 of 60
//     sessions", provisional). The probe that would settle it is A1's (a part of pf_yahoo), not run.
//   – the splits: the table of corporate actions (`ca_events`) comes with P-3, so none is recorded yet and the line
//     says "splits not read yet". The average reads the source's own adjusted series for every name (A6), so a held name
//     and another read alike; whether the source adjusts volumes across a split as it does closes is not known (A6's
//     probe, not run). For P-3: the hour at which the source restates its bars on an ex-date (a bar stored earlier that day is
//     taken as adjusted), and a split recorded before its ex-date (the plan's words "recorded after the bar was
//     stored" would leave the bars stored between the two unmultiplied).
//   – the step of the rate: the plan gives its bounds and its default, no step; any figure from 5 to 20 is taken.
import { calendarGap, dm, dmy, sessionOpens, venueNow, VENUE_TZ, ymdIn, type Holidays, type Venue } from "./calendar.ts";
import { K_SESSIONS } from "./minute.ts";

/** The window (l.1567) and the fewest sessions an order needs (l.1570). */
export const ADTV_SESSIONS = 60, ADTV_MIN = 20;
/** An order's own participation rate, in % of the average a session (l.1545). */
export const RATE_MIN = 5, RATE_MAX = 20, RATE_DEFAULT = 20;
/** The glossary's word for it on every screen (the designer's glossary, D/portfolio-design.md l.237). */
export const ADTV_WORD = "avg daily volume (60d)";
export const BARS_SOURCE = "Yahoo Finance daily bars, unofficial";
export const SPLITS_NOT_READ = "splits not read yet";

/** A daily bar as the feed gave it: its date in the exchange's own day, its volume in shares (null: none given), and
 *  when it was read (stored bars: when they were stored). */
export interface DayBar { d: string; v: number | null; at?: string | null }
/** A recorded split: its ex-date, new shares per old share, and when the Monitor recorded it. */
export interface Split { ex: string; ratio: number; recordedAt: string }

const addDays = (ymd: string, n: number): string => new Date(Date.parse(`${ymd}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
const trades = (venue: Venue, ymd: string, hol: Holidays): boolean => sessionOpens(venue, ymd, hol) != null;

/** The session an order sent now first works in: the venue's own day while its session has not ended, else its next
 *  session day. Null where the holiday rows do not reach it (or could not be read). */
export function sessionOf(venue: Venue, now: Date, hol: Holidays): string | null {
  const today = ymdIn(VENUE_TZ[venue], now), v = venueNow(venue, now, hol);
  const ended = v.state === "closed" && v.lastOpen != null && ymdIn(VENUE_TZ[venue], new Date(v.lastOpen)) === today;
  let d = today;
  if (!trades(venue, d, hol) || ended) { d = addDays(d, 1); for (let k = 0; k < 20 && !trades(venue, d, hol); k++) d = addDays(d, 1); }
  return trades(venue, d, hol) && !calendarGap(d, hol) ? d : null;
}
/** The `n` sessions of the venue before a day, oldest first. Null where the holiday rows do not reach back that far
 *  (`since`: the first day they are held for). */
export function sessionsBefore(venue: Venue, day: string, n: number, hol: Holidays): string[] | null {
  const out: string[] = [];
  for (let d = addDays(day, -1), k = 0; out.length < n && k < n * 3 + 30; d = addDays(d, -1), k++) if (trades(venue, d, hol)) out.unshift(d);
  if (out.length < n || calendarGap(day, hol) || (hol.since && out[0] < hol.since)) return null;
  return out;
}

/** An account's stored figures for one name and session (P-2.5 F1; supabase/migrations/20261130000003_pf_session_facts.sql),
 *  of one kind: "adtv", the session's one average for the account (PM A's A1, point 2; A9), or "k", the fills' per-bar
 *  factor (A2), with when the read they were worked from was made for the account and its source. */
export type FactKind = "adtv" | "k";
export interface FactRow { kind: FactKind; figures: Record<string, unknown>; at: string; source: string }
/** The stored session figures: the database's two functions on the server (../pfstore.ts sqlFacts), a list in the
 *  local copy (./memstore.ts memFacts). Each answers for the one account, name and session it is asked for (A9). */
export interface FactsDb {
  /** the account's rows of the name for the session, every kind, by kind */
  get(account: string, symbol: string, session: string): Promise<FactRow[]>;
  /** stores the figures where the account holds no row of that name, session and kind, and hands back its row that stands */
  put(account: string, symbol: string, session: string, kind: FactKind, figures: Record<string, unknown>, readAt: string, source: string): Promise<FactRow | null>;
}

export interface Adtv {
  /** "ok": 20 sessions or more; "short": fewer, no order (P-A14) */
  state: "ok" | "short";
  /** the session it is fixed for, and its window's first and last session */
  session: string; from: string; to: string;
  /** the mean of the sessions counted, in shares; null under 20 */
  shares: number | null;
  /** how many sessions of the window have a volume (a zero counts), of how many; how many of them traded nothing */
  sessions: number; window: number; zero: number;
  /** sessions of the window missing from the feed; and the one that is the feed's newest bar, not counted yet */
  gaps: number; pending: string | null;
  /** how many recorded splits were applied */
  splits: number;
}
/** The average for one session (the rules at this file's head). `bars`: what the feed gave before its newest bar;
 *  `newest`: the date of that newest bar, where a read was made. Null where the calendar does not reach the window. */
export function adtvOf(venue: Venue, session: string, bars: DayBar[], hol: Holidays, o: { newest?: string | null; splits?: Split[] } = {}): Adtv | null {
  const days = sessionsBefore(venue, session, ADTV_SESSIONS, hol);
  if (!days) return null;
  const by = new Map<string, DayBar>();
  for (const b of bars) if (!by.has(b.d)) by.set(b.d, b);
  const applied = new Set<string>();
  let sum = 0, n = 0, zero = 0, gaps = 0, pending: string | null = null;
  for (const d of days) {
    const b = by.get(d);
    if (!b || typeof b.v !== "number" || !Number.isFinite(b.v) || b.v < 0) { if (o.newest === d) pending = d; else gaps++; continue; }
    let v = b.v;
    for (const s of o.splits ?? []) if (d < s.ex && s.ex <= session && s.ratio > 0 && b.at != null && Date.parse(s.recordedAt) > Date.parse(b.at) && ymdIn(VENUE_TZ[venue], new Date(b.at)) < s.ex) { v *= s.ratio; applied.add(s.ex); }
    sum += v; n++; if (v === 0) zero++;
  }
  const ok = n >= ADTV_MIN;
  return { state: ok ? "ok" : "short", session, from: days[0], to: days[days.length - 1], shares: ok ? sum / n : null, sessions: n, window: ADTV_SESSIONS, zero, gaps, pending, splits: applied.size };
}

/** The rate an order asks for: none given is the default; a figure outside 5–20 is refused in words. */
export const RATE_WORDS = `The participation rate is from ${RATE_MIN}% to ${RATE_MAX}% of ${ADTV_WORD} a session.`;
export function rateOf(v: unknown): { ok: true; rate: number } | { ok: false; text: string } {
  if (v == null || (typeof v === "string" && v.trim() === "")) return { ok: true, rate: RATE_DEFAULT };
  const n = typeof v === "number" ? v : typeof v === "string" && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v.trim()) : Number.NaN;
  return Number.isFinite(n) && n >= RATE_MIN && n <= RATE_MAX ? { ok: true, rate: n } : { ok: false, text: RATE_WORDS };
}
/** The most an order may fill in one session at its rate, in whole lots, always down (l.1547), and the fewest
 *  sessions an order of `qty` shares then needs; null where the rate's share of the average is less than one lot. */
export function paceOf(qty: number, lot: number, shares: number, rate: number): { perSession: number; sessions: number | null } {
  const perSession = Math.floor((rate / 100) * shares / lot + 1e-9) * lot;
  return { perSession, sessions: perSession > 0 && qty > 0 ? Math.ceil(qty / perSession - 1e-9) : null };
}

// ---- the words ----
const group = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** Shares in short: "25.0m sh", "0.95m sh", "1.23bn sh"; under 100,000 the whole figure, "61,700 sh". */
export function sharesShort(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}bn sh`;
  if (n >= 1e5) return `${(n / 1e6).toFixed(n >= 1e7 ? 1 : 2)}m sh`;
  return `${group(n)} sh`;
}
/** What the server answers of a name's average: the figures, or why there are none. `provisional` (P-2.5 F2): true where
 *  the figures are the read's own, the session's one figure not fixed yet (A1, point 4); false where they are the
 *  account's fixed figure for the session; left out by a server of before. `readAt` (A11): where the figure is fixed, the
 *  moment of the account's own read that fixed it, from the account's own row; never given with a provisional figure,
 *  and left out by a server of before. */
export type AdtvAnswer = (Adtv & { source: string; provisional?: boolean; readAt?: string }) | { state: "unread"; source: string } | { state: "calendar"; source: string };
/** The kind of a stored session figure that is the session's one average (A1, point 2). */
export const FIXED_KIND: FactKind = "adtv";
/** What is stored of a session's one figure: the average's figures, and the five sessions before it as the read gave
 *  them (their daily volumes, for k: A2, point 2). Kept as the account's own row (A9). */
export interface FixedFigure { shares: number | null; sessions: number; window: number; zero: number; gaps: number; session: string; from: string; to: string; splits: number; five: Array<{ d: string; v: number | null }> }
/** The figure to store for a session, from the read that holds the session's own daily bar: the average worked from
 *  that read's bars, and the five sessions before the session as that read gave them (none given kept as none). */
export function fixedOf(a: Adtv, bars: DayBar[], venue: Venue, hol: Holidays): FixedFigure {
  const by = new Map<string, number | null>();
  for (const b of bars) if (!by.has(b.d)) by.set(b.d, typeof b.v === "number" && Number.isFinite(b.v) ? b.v : null);
  const five = (sessionsBefore(venue, a.session, K_SESSIONS, hol) ?? []).map((d) => ({ d, v: by.get(d) ?? null }));
  return { shares: a.shares, sessions: a.sessions, window: a.window, zero: a.zero, gaps: a.gaps, session: a.session, from: a.from, to: a.to, splits: a.splits, five };
}
/** The answer from an account's stored session figure: its fixed figure (nothing pending: its read held the session's
 *  own bar), with the time of the read that fixed it (A11). Null where the row is not one this file wrote. */
export function answerOfFact(row: FactRow, source = BARS_SOURCE): AdtvAnswer | null {
  const f = row.figures as Partial<FixedFigure>, num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
  if (row.kind !== FIXED_KIND || !num(f.sessions) || !num(f.window) || typeof f.session !== "string" || typeof f.from !== "string" || typeof f.to !== "string") return null;
  const ok = f.sessions >= ADTV_MIN && num(f.shares);
  return { state: ok ? "ok" : "short", session: f.session, from: f.from, to: f.to, shares: ok ? f.shares! : null, sessions: f.sessions, window: f.window, zero: num(f.zero) ? f.zero : 0, gaps: num(f.gaps) ? f.gaps : 0, pending: null, splits: num(f.splits) ? f.splits : 0, source: row.source || source, provisional: false, readAt: row.at };
}
export const ADTV_UNREAD = `${ADTV_WORD}: – (the name's daily bars could not be read)`;
export const ADTV_NO_CALENDAR = `${ADTV_WORD}: – (the holiday calendar is not held for its 60 sessions)`;
export const ADTV_NOT_ON_SERVER = "The name's avg daily volume is not on the Monitor's server yet: it comes with the server's next update.";
/** The designer's BLOCK (PF-5's table); the line adds the count the plan asks beside every short history. */
export const ADTV_SHORT = `No ${ADTV_WORD}: fewer than ${ADTV_MIN} sessions`;
/** An order that cannot be accepted for want of the average, in the server's words (P-A14: no ADTV, no order). */
export function noOrderWords(a: AdtvAnswer): string | null {
  if (a.state === "ok") return null;
  if (a.state === "short") return `${ADTV_SHORT} (${a.sessions} of ${a.window} in the feed): no order can be placed in this name`;
  return `An order needs the name's ${ADTV_WORD}: ${a.state === "unread" ? "its daily bars could not be read" : "the holiday calendar is not held for its 60 sessions"}`;
}
/** What an accepted order keeps of its pace: its rate, and the average it was accepted on. */
export interface OrderPace { rate: number; adtv: { shares: number; sessions: number; window: number; gaps: number; pending: string | null; session: string; from: string; to: string; source: string; provisional?: boolean; readAt?: string } }
/** An accepted order's own rate and the average it was accepted on, in the words of the ticket's accepted block and of
 *  the order's page: "at most 12.5% of avg daily volume (60d) a session (25.0m sh over 60 sessions, Yahoo Finance daily
 *  bars, unofficial)". */
export function keptLine(p: { rate: number; adtv: { shares: number; sessions: number; source: string } }): string {
  return `at most ${p.rate}% of ${ADTV_WORD} a session (${sharesShort(p.adtv.shares)} over ${p.adtv.sessions} sessions, ${p.adtv.source})`;
}
/** The ticket's line: the figure, how many sessions it is the mean of and the last of them (the exchange's 60
 *  sessions that end on that day), the source, and what is not read. "avg daily volume (60d) 25.0m sh · 60 sessions
 *  to 27 Nov 2026 · Yahoo Finance daily bars, unofficial · splits not read yet". */
export function adtvLine(a: AdtvAnswer): string {
  if (a.state === "unread") return ADTV_UNREAD;
  if (a.state === "calendar") return ADTV_NO_CALENDAR;
  const count = `${a.sessions === a.window ? a.window : `${a.sessions} of ${a.window}`} sessions to ${dmy(a.to)}`;
  const why = [a.gaps ? `${a.gaps} not in the feed` : "", a.pending ? `${dm(a.pending)} not counted yet (the feed's newest bar)` : "", a.zero ? `${a.zero} with no volume` : ""].filter(Boolean);
  const head = a.state === "ok" && a.shares != null ? `${ADTV_WORD} ${sharesShort(a.shares)}` : ADTV_SHORT;
  return [head, count, ...why, a.source, a.splits ? `${a.splits} split${a.splits === 1 ? "" : "s"} applied` : SPLITS_NOT_READ].join(" · ");
}
/** The ticket's pace line (E): "sessions to fill at 20% of avg daily volume (60d): at least 1 (E) · at most 5,000,000
 *  shares a session". */
export function paceLine(qty: number, lot: number, a: Adtv, rate: number): string {
  const head = `sessions to fill at ${rate}% of ${ADTV_WORD}`;
  if (a.shares == null) return `${head}: –`;
  const p = paceOf(qty, lot, a.shares, rate);
  if (p.sessions == null) return `${head}: – (${rate}% of it is less than one lot: nothing could fill)`;
  return `${head}: at least ${group(p.sessions)} (E) · at most ${group(p.perSession)} shares a session`;
}
