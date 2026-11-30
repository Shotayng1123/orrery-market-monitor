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
//   NOT HERE: limit orders and the auctions (P-2.3b); every price and cost (P-2.6).
import { SEGMENTS, venueAt, type Holidays, type Venue } from "./calendar.ts";
import { barDay, type MinBar } from "./minute.ts";
import { RATE_DEFAULT, RATE_MAX, RATE_MIN } from "./adtv.ts";

/** The owner's participation rate, in %: the caps per name (l.1545: "default 20% (the owner's figure, also the maximum)"). */
export const RHO = RATE_MAX;
/** Why a session's bars are not worked yet (A1, point 3, its own words). */
export const NO_FIGURE = "No fixed figure, no fill";

/** An order as the engine reads it. `accepted`: its acceptance stamp; `cancelled`: its cancel's stamp, if any; `rate`:
 *  its own rate in %, none kept for an order of a server of before. */
export interface FillOrder {
  book: string; id: number; side: "buy" | "sell" | "short" | "cover"; qty: number; lot: number;
  rate?: number | null; accepted: string; cancelled?: string | null;
}
/** A fill: the order, its bar (the minute's start, seconds since 1970) and the bar's session, the shares, the bar's
 *  volume as fetched, and the rate it worked at (`kept`: false where the order kept none). */
export interface Fill { book: string; id: number; t: number; session: string; qty: number; v: number; rate: number; kept: boolean }
/** A session's fixed figure (A1, point 2): its avg daily volume (60d) in shares, null where it has none, and how many
 *  sessions that is the mean of. */
export interface SessionFigure { adtv: number | null; sessions: number }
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
  const notKnown: FillResult["notKnown"] = [], notWorked = new Map<string, number[]>(), fills: Fill[] = [];
  // the orders in the order they were accepted; one the engine cannot read is named, never guessed
  const orders: Array<{ o: FillOrder; key: string; from: number; until: number; rate: number; kept: boolean }> = [];
  for (const o of r.orders) {
    const acc = Date.parse(o.accepted), cxl = o.cancelled == null ? Number.POSITIVE_INFINITY : Date.parse(o.cancelled), rate = rateOf(o);
    const why = !Number.isFinite(acc) ? "its acceptance stamp cannot be read" : Number.isNaN(cxl) ? "its cancel's stamp cannot be read"
      : !(Number.isInteger(o.lot) && o.lot > 0) || !(Number.isFinite(o.qty) && o.qty >= 0) ? "its size or lot is not a whole number of shares"
      : !rate ? `its rate kept (${o.rate}) is not from ${RATE_MIN}% to ${RATE_MAX}%` : null;
    if (why) { notKnown.push({ book: o.book, id: o.id, words: `not known: ${why}, and no rule says how it fills` }); continue; }
    orders.push({ o, key: `${o.book}#${o.id}`, from: Math.floor(acc / 60e3) * 60e3, until: cxl, rate: rate!.rate, kept: rate!.kept });
  }
  orders.sort((a, b) => a.from - b.from || Date.parse(a.o.accepted) - Date.parse(b.o.accepted) || a.o.id - b.o.id || (a.o.book < b.o.book ? -1 : a.o.book > b.o.book ? 1 : 0));
  // the state: the fills on every bar but the batch's
  const total = new Map<string, number>(), own = new Map<string, number>(), nameBar = new Map<string, number>(), nameDay = new Map<string, number>();
  const bump = (m: Map<string, number>, k: string, q: number) => m.set(k, (m.get(k) ?? 0) + q);
  const book = (f: Fill) => { const k = `${f.book}#${f.id}`; bump(total, k, f.qty); bump(own, `${k}|${f.session}`, f.qty); bump(nameBar, `${f.book}|${f.t}`, f.qty); bump(nameDay, `${f.book}|${f.session}`, f.qty); };
  for (const f of r.fills) if (!worked.has(f.t)) book(f);
  for (const bar of work) {
    if (!inSession(venue, bar.t, r.hol)) continue;
    const session = barDay(venue, bar.t), fig = r.figures[session];
    if (!fig || fig.adtv == null || !Number.isFinite(fig.adtv)) { notWorked.set(session, [...(notWorked.get(session) ?? []), bar.t]); continue; }
    const v = bar.v;
    if (v == null || !(v > 0)) continue;
    for (const x of orders) {
      const start = bar.t * 1000;
      if (!(start > x.from) || start > x.until) continue;   // after the acceptance minute; not a bar that starts after the cancel
      const { o } = x, lot = o.lot, rho = RHO / 100, rhoO = x.rate / 100, adtv = fig.adtv;
      const q = lotFloor(Math.max(0, Math.min(
        o.qty - (total.get(x.key) ?? 0),
        lotFloor(rhoO * v, lot),
        lotFloor(rhoO * adtv, lot) - (own.get(`${x.key}|${session}`) ?? 0),
        lotFloor(rho * v, lot) - (nameBar.get(`${o.book}|${bar.t}`) ?? 0),
        lotFloor(rho * adtv, lot) - (nameDay.get(`${o.book}|${session}`) ?? 0),
      )), lot);
      if (q <= 0) continue;
      const f: Fill = { book: o.book, id: o.id, t: bar.t, session, qty: q, v, rate: x.rate, kept: x.kept };
      fills.push(f); book(f);
    }
  }
  return { fills, notWorked: [...notWorked].map(([session, bars]) => ({ session, bars, words: NO_FIGURE })), notKnown };
}
