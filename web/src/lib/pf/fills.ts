// COPY of supabase/functions/_shared/pf/fills.ts: edit that file, then run `node tools/sync-pf.cjs` from web/.
// The paper portfolio's fills (P-2.5, 30 Nov 2026): which stored one-minute bars fill a working order, and how much.
// Pure: no database, no clock, no network. The stored bars, the orders, the fills already booked and each session's
// fixed figure are handed in; nothing here reads the moment now. Nothing calls this file yet: the fills job (W1) will,
// from the server's `daily` function only (the work order's §1, C-1). Every rule here has its line:
//   WHICH BARS (the plan's §2.2, l.1539–1541). A bar fills an order only if it starts after the order's acceptance
//     minute, lies inside a regular session (calendar.ts SEGMENTS, and an early close the holidays hold), has volume
//     above zero, and is complete. The bars handed in are the stored ones, and a bar is stored only once complete
//     (./minute.ts), so every bar handed in is complete; a minute not handed in fills nothing.
//   HOW MUCH (l.1545–1551; X-4). q_b = min(left, lot_floor(rho_o × v_b), lot_floor(rho_o × ADTV) − own_today,
//     lot_floor(rho × v_b) − name_bar, lot_floor(rho × ADTV) − name_today), never below zero, in whole lots. rho is the
//     owner's 20%; rho_o the order's own rate (5–20%). own_today is this order's fills in the session; name_bar and
//     name_today all the book's fills in the name in the bar and in the session. Orders in one name share the caps in
//     the order they were accepted (the acceptance stamp, then the order's number). The caps are a book's own: "across
//     all of the portfolio's orders in it".
//   NO RATE KEPT (A8, gap 5; check/P24/verify-server.md §2): an order of a server of before has no rate and works at
//     20%; its fills say the rate was not kept, so its page can say so.
//   NO FIXED FIGURE, NO FILL (A1, point 3; l.1591–1592). ADTV is the session's one fixed figure (A1, point 2), handed
//     in. Until it is fixed no bar of the session fills; its bars are named as not worked and fill once it is fixed,
//     stamped with their own time.
//   CANCELS (l.1593–1594): a cancel acts on bars that start after it; a bar from before it, stored later because of the
//     feed's delay, may still fill.
//   THE SAME TWICE (the work order's §1). Bars are worked in batches as they are stored. A batch is worked from the
//     fills on every other bar: a fill handed in on a bar of the batch is set aside, so the same batch on the same state
//     gives the same fills to the share, also in a run that finds its own rows of a run that died.
//   K (A2; C-33 and V-3, the plan's l.1552–1557 and l.1210). k for a session S = the five sessions before S's daily
//     volume, from the read that fixed S's figure (handed in), over their summed stored one-minute volume, every stored
//     bar in (V-24: the first bar and the lunch edges' bars too). v' = v × min(1, k) in the two per-bar terms; the two
//     daily terms use the fixed figure. k is worked once a session, with the figure, and handed in with it: a figure
//     handed in with no k is not fixed. NO K, NO FILL (A2, point 5): where a session of the five has a daily volume
//     but its one-minute bars are not held from a read made after its end plus the name's declared delay
//     (./minute.ts endedFor), or the minute sum is zero while the daily is not, no bar of S fills, and the reason is
//     kept in A2's words: "no per-bar factor for <date>: one-minute bars of n of 5 sessions". No stand-in value.
//   TOKYO, AN ORDER THAT TAKES PART (A3's five lines). In each half of the session (calendar.ts SEGMENTS), from the
//     stored bars in time order: left out, every bar up to and including the half's first bar with volume above zero;
//     the bars stamped at the lunch break's two edges (where the morning ends and the afternoon starts); every bar
//     stamped after calendar.ts TSE_LAST_BAR. Left out: no fill on the bar, and its volume in no cap. No minute of the
//     open is written here: the rule is read off the bars. New York: no bar left out.
//   A LIMIT-LOCKED TOKYO BAR (the plan's l.1542–1544): high = low = the day's limit, from JPX's table
//     (../rules/pricelimit.ts) and the stored close of the session before, gives no buy (nor cover) at limit-up and no
//     sell (nor short) at limit-down. Where that close is not stored, or gives no limit, no bar of the session fills for
//     the name: no limit is assumed.
//   HELD, NEVER FILLED (A8, gaps 3 and 5). A working order is held when: it is a short ("Held: a short fills once its
//     locate and price tests are built."); one of A5's two blocks refuses it (its sentence handed in, from the size
//     checks); A4 refuses its instrument (its sentence handed in, from the lot rule); its name's session has fewer than
//     20 counted sessions. One reason an order, the first of those four (the work order's order of them); the form
//     "held: <limit> <value>" is BP-10's (the plan's l.2065–2067). A held order never fills and is not changed; one
//     held already gets no second reason.
//   NOT HERE: limit orders and the auctions (P-2.3b); every price and cost (P-2.6); the position after a fill (R2).
import { dm, SEGMENTS, TSE_LAST_BAR, venueAt, type Holidays, type Venue } from "./calendar.ts";
import { barDay, endedFor, K_SESSIONS, type MinBar } from "./minute.ts";
import { ADTV_MIN, ADTV_SESSIONS, ADTV_SHORT, RATE_DEFAULT, RATE_MAX, RATE_MIN, sessionsBefore, type DayBar } from "./adtv.ts";
import { EQUAL_YEN, limitsOf } from "../rules/pricelimit.ts";

/** The owner's participation rate, in %: the caps per name (l.1545: "default 20% (the owner's figure, also the maximum)"). */
export const RHO = RATE_MAX;
/** Why a session's bars are not worked yet (A1, point 3, its own words). */
export const NO_FIGURE = "No fixed figure, no fill";
/** A working short (A8, gap 3, its own sentence). */
export const SHORT_HELD = "Held: a short fills once its locate and price tests are built.";
/** No limit is known for a Tokyo session (the work order's E2, its own words). */
export const NO_PREV_CLOSE = "no bar of the session fills for the name: no limit is assumed (the close of the session before is not stored)";
/** No k for a session (A2, point 5, its own sentence). */
export const noKWords = (session: string, n: number): string => `no per-bar factor for ${dm(session)}: one-minute bars of ${n} of ${K_SESSIONS} sessions`;

/** An order as the engine reads it. `accepted`: its acceptance stamp; `cancelled`: its cancel's stamp, if any; `rate`:
 *  its own rate in %, none kept for an order of a server of before. */
export interface FillOrder {
  book: string; id: number; side: "buy" | "sell" | "short" | "cover"; qty: number; lot: number;
  rate?: number | null; accepted: string; cancelled?: string | null;
  /** the order's held reason already booked, if any */
  held?: string | null;
  /** handed in: the sentence of one of A5's two blocks that would refuse the order now, and of A4's refusal of its
   *  instrument; null or left out where none does */
  block?: string | null; unit?: string | null;
}
/** A fill: the order, its bar (the minute's start, seconds since 1970) and the bar's session, the shares, the bar's
 *  volume as fetched, the rate it worked at (`kept`: false where the order kept none), k with its five dates, and the
 *  volume counted (v × min(1, k)). */
export interface Fill { book: string; id: number; t: number; session: string; qty: number; v: number; rate: number; kept: boolean; k: number; days: string[]; counted: number }
/** k for a session (A2), or why there is none. */
export type KFigure = { k: number; days: string[]; daily: number; minutes: number } | { k: null; days: string[] | null; words: string };
/** A session's fixed figure (A1, point 2): its avg daily volume (60d) in shares, null where it has none; how many
 *  sessions that is the mean of; its k (A2), fixed with it; and, for Tokyo, the stored close of the session before. */
export interface SessionFigure { adtv: number | null; sessions: number; k?: KFigure; prevClose?: number | null }
/** A stored one-minute bar with the time of the read it was stored from. */
export interface StoredBar extends MinBar { readAt: string }
export interface FillRun {
  venue: Venue;
  /** the name's stored one-minute bars (stored, so complete) */
  bars: MinBar[];
  /** the minutes of the bars this run works; left out, every bar handed in */
  batch?: number[];
  /** the name's orders, every book's */
  orders: FillOrder[];
  /** the fills already booked in the name, every book's: the state */
  fills: Fill[];
  /** each session's fixed figure, by the session's date at its exchange; a session not here has none yet */
  figures: Record<string, SessionFigure>;
  /** the early closes the Monitor holds (`early`) */
  hol?: Holidays;
}
/** What a run gives: its fills, in bar then acceptance order; the sessions whose bars it did not work, with why; and
 *  the orders it could not work, with what is not known. */
export interface FillResult {
  fills: Fill[];
  /** the held reasons this run gives, one an order */
  held: Array<{ book: string; id: number; words: string }>;
  notWorked: Array<{ session: string; bars: number[]; words: string }>;
  notKnown: Array<{ book: string; id: number; words: string }>;
}

/** Whole lots, always down (l.1547's lot_floor; as ./adtv.ts paceOf). */
const lotFloor = (x: number, lot: number): number => Math.floor(x / lot + 1e-9) * lot;
/** A bar's minute of its exchange's day. */
const minuteOf = (venue: Venue, t: number): number => Math.round((t * 1000 - venueAt(venue, barDay(venue, t), 0)) / 60e3);
/** Whether a bar lies inside a regular session of its day (SEGMENTS, cut at an early close). */
function inSession(venue: Venue, t: number, hol?: Holidays): boolean {
  const m = minuteOf(venue, t), end = hol?.early?.[venue]?.[barDay(venue, t)];
  return SEGMENTS[venue].some(([a, b]) => m >= a && m < Math.min(b, end ?? b));
}
/** k for a session (the rule at this file's head). `daily`: the five sessions' daily bars from the read that fixed the
 *  session's figure; `bars`: the name's stored one-minute bars of those sessions; `delayMin`: the name's declared delay. */
export function kOf(venue: Venue, session: string, daily: DayBar[], bars: StoredBar[], delayMin: number | null, hol: Holidays): KFigure {
  const days = sessionsBefore(venue, session, K_SESSIONS, hol);
  if (!days) return { k: null, days: null, words: `not known: the holiday calendar does not reach the ${K_SESSIONS} sessions before ${dm(session)}, and no rule gives k then` };
  let d = 0, m = 0, whole = 0;
  for (const day of days) {
    const b = daily.find((x) => x.d === day);
    if (!b || typeof b.v !== "number" || !Number.isFinite(b.v) || b.v < 0) return { k: null, days, words: `not known: the daily volume of ${dm(day)} is not in the read that fixed the figure, and no rule gives k then` };
    d += b.v;
    const mine = bars.filter((x) => barDay(venue, x.t) === day);
    if (mine.some((x) => endedFor(venue, day, Date.parse(x.readAt), delayMin, hol))) whole++;
    for (const x of mine) if (typeof x.v === "number" && Number.isFinite(x.v) && x.v > 0) m += x.v;
  }
  if (whole < K_SESSIONS || (m === 0 && d > 0)) return { k: null, days, words: noKWords(session, whole) };
  if (m === 0) return { k: null, days, words: `not known: no volume in the ${K_SESSIONS} sessions' daily or one-minute bars, and no rule gives k then` };
  return { k: d / m, days, daily: d, minutes: m };
}
/** Tokyo's left-out bars (A3), from the stored bars: the minutes of the session's day that no order that takes part fills on. */
function leftOut(venue: Venue, stored: MinBar[]): (t: number) => boolean {
  if (venue !== "TSE") return () => false;
  const halves = SEGMENTS[venue], first = new Map<string, number>();   // a day's half → its first bar with volume
  const halfOf = (m: number): number => halves.findIndex(([a, b]) => m >= a && m < b);
  for (const b of [...stored].sort((x, y) => x.t - y.t)) {
    const h = halfOf(minuteOf(venue, b.t)), k = `${barDay(venue, b.t)}|${h}`;
    if (h >= 0 && b.v != null && b.v > 0 && !first.has(k)) first.set(k, b.t);
  }
  const edges = new Set([...halves.slice(0, -1).map(([, b]) => b), ...halves.slice(1).map(([a]) => a)]);
  return (t) => {
    const m = minuteOf(venue, t), h = halfOf(m), f = first.get(`${barDay(venue, t)}|${h}`);
    return edges.has(m) || m > TSE_LAST_BAR || h < 0 || f === undefined || t <= f;
  };
}
/** The order's rate: its own where it kept one from 5 to 20%; none kept, 20%; anything else is not known. */
function rateOf(o: FillOrder): { rate: number; kept: boolean } | null {
  if (o.rate == null) return { rate: RATE_DEFAULT, kept: false };
  return Number.isFinite(o.rate) && o.rate >= RATE_MIN && o.rate <= RATE_MAX ? { rate: o.rate, kept: true } : null;
}

export function fillsOf(r: FillRun): FillResult {
  const { venue } = r, stored = new Map<number, MinBar>();
  for (const b of r.bars) if (Number.isInteger(b.t) && !stored.has(b.t)) stored.set(b.t, b);
  const batch = r.batch ? new Set(r.batch) : null;
  const work = [...stored.values()].filter((b) => !batch || batch.has(b.t)).sort((a, b) => a.t - b.t), worked = new Set(work.map((b) => b.t));
  const notKnown: FillResult["notKnown"] = [], notWorked = new Map<string, { bars: number[]; words: string }>(), fills: Fill[] = [], held: FillResult["held"] = [];
  const skip = leftOut(venue, [...stored.values()]);
  // the orders in the order they were accepted; one the engine cannot read is named, never guessed
  const orders: Array<{ o: FillOrder; key: string; from: number; until: number; rate: number; kept: boolean; holds: string | null }> = [];
  for (const o of r.orders) {
    const acc = Date.parse(o.accepted), cxl = o.cancelled == null ? Number.POSITIVE_INFINITY : Date.parse(o.cancelled), rate = rateOf(o);
    const why = !Number.isFinite(acc) ? "its acceptance stamp cannot be read" : Number.isNaN(cxl) ? "its cancel's stamp cannot be read"
      : !(Number.isInteger(o.lot) && o.lot > 0) || !(Number.isFinite(o.qty) && o.qty >= 0) ? "its size or lot is not a whole number of shares"
      : !rate ? `its rate kept (${o.rate}) is not from ${RATE_MIN}% to ${RATE_MAX}%` : null;
    if (why) { notKnown.push({ book: o.book, id: o.id, words: `not known: ${why}, and no rule says how it fills` }); continue; }
    const holds = o.side === "short" ? SHORT_HELD : o.block ? `held: ${o.block}` : o.unit ? `held: ${o.unit}` : null;
    orders.push({ o, key: `${o.book}#${o.id}`, from: Math.floor(acc / 60e3) * 60e3, until: cxl, rate: rate!.rate, kept: rate!.kept, holds });
  }
  orders.sort((a, b) => a.from - b.from || Date.parse(a.o.accepted) - Date.parse(b.o.accepted) || a.o.id - b.o.id || (a.o.book < b.o.book ? -1 : a.o.book > b.o.book ? 1 : 0));
  // the state: the fills on every bar but the batch's
  const total = new Map<string, number>(), own = new Map<string, number>(), nameBar = new Map<string, number>(), nameDay = new Map<string, number>();
  const bump = (m: Map<string, number>, k: string, q: number) => m.set(k, (m.get(k) ?? 0) + q);
  const book = (f: Fill) => { const k = `${f.book}#${f.id}`; bump(total, k, f.qty); bump(own, `${k}|${f.session}`, f.qty); bump(nameBar, `${f.book}|${f.t}`, f.qty); bump(nameDay, `${f.book}|${f.session}`, f.qty); };
  for (const f of r.fills) if (!worked.has(f.t)) book(f);
  const working = (x: (typeof orders)[number]) => x.o.cancelled == null && x.o.qty - (total.get(x.key) ?? 0) > 0;
  // held: an order already held stays so; a working one a rule holds now gets one reason, the first that holds
  const sessions = new Set(work.filter((b) => inSession(venue, b.t, r.hol)).map((b) => barDay(venue, b.t)));
  const few = [...sessions].sort().map((d) => r.figures[d]).find((f) => f && Number.isFinite(f.sessions) && f.sessions < ADTV_MIN);
  for (const x of orders) {
    if (x.o.held) { x.holds = x.o.held; continue; }
    if (!x.holds && few) x.holds = `held: ${ADTV_SHORT} (${few.sessions} of ${ADTV_SESSIONS} sessions)`;
    if (x.holds && working(x)) held.push({ book: x.o.book, id: x.o.id, words: x.holds });
  }
  const limits = (fig: SessionFigure) => { const l = fig.prevClose != null && fig.prevClose > 0 ? limitsOf(fig.prevClose) : null; return l && l.confirmed ? l : null; };
  for (const bar of work) {
    if (!inSession(venue, bar.t, r.hol)) continue;
    const session = barDay(venue, bar.t), fig = r.figures[session];
    const words = !fig || !fig.k ? NO_FIGURE : fig.adtv == null || !Number.isFinite(fig.adtv) ? (fig.sessions < ADTV_MIN ? `${ADTV_SHORT} (${fig.sessions} of ${ADTV_SESSIONS} sessions)` : NO_FIGURE)
      : fig.k.k === null ? fig.k.words : venue === "TSE" && !limits(fig) ? NO_PREV_CLOSE : null;
    if (words || !fig || fig.adtv == null || !fig.k || fig.k.k === null) { const w = notWorked.get(session) ?? { bars: [], words: words ?? NO_FIGURE }; w.bars.push(bar.t); notWorked.set(session, w); continue; }
    const v = bar.v;
    if (v == null || !(v > 0) || skip(bar.t)) continue;
    const k = fig.k.k, counted = v * Math.min(1, k), lim = venue === "TSE" ? limits(fig) : null;
    const locked = !!lim && bar.h != null && bar.l != null && Math.abs(bar.h - bar.l) < EQUAL_YEN;
    const lockedUp = locked && Math.abs(bar.h! - lim!.upper) < EQUAL_YEN, lockedDown = locked && lim!.lower != null && Math.abs(bar.l! - lim!.lower) < EQUAL_YEN;
    for (const x of orders) {
      if (x.holds) continue;
      const buys = x.o.side === "buy" || x.o.side === "cover";
      if ((buys && lockedUp) || (!buys && lockedDown)) continue;
      const start = bar.t * 1000;
      if (!(start > x.from) || start > x.until) continue;   // after the acceptance minute; not a bar that starts after the cancel
      const { o } = x, lot = o.lot, rho = RHO / 100, rhoO = x.rate / 100, adtv = fig.adtv;
      const q = lotFloor(Math.max(0, Math.min(
        o.qty - (total.get(x.key) ?? 0),
        lotFloor(rhoO * counted, lot),
        lotFloor(rhoO * adtv, lot) - (own.get(`${x.key}|${session}`) ?? 0),
        lotFloor(rho * counted, lot) - (nameBar.get(`${o.book}|${bar.t}`) ?? 0),
        lotFloor(rho * adtv, lot) - (nameDay.get(`${o.book}|${session}`) ?? 0),
      )), lot);
      if (q <= 0) continue;
      const f: Fill = { book: o.book, id: o.id, t: bar.t, session, qty: q, v, rate: x.rate, kept: x.kept, k, days: fig.k.days, counted };
      fills.push(f); book(f);
    }
  }
  return { fills, held, notWorked: [...notWorked].map(([session, w]) => ({ session, bars: w.bars, words: w.words })), notKnown };
}
