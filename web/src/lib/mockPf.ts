// Dev-only: the paper portfolios of the local copy (P-1, 21 Nov 2026). Never in a production build (lib/pf.ts reaches
// this file only where VITE_DEV_MOCK=1, a condition every build folds to false; web/e2e/local-copy.cjs looks for its
// stand-in books in the published files).
// The API's own routes (lib/pf/route.ts) run here in the page, against a list kept in this browser's storage
// (`om_mock_pf`) in place of the database: the same rules and the same words as the server's
// (sim/sql/pf.test.cjs compares the two stores). Everything in it is a stand-in: no portfolio here is anyone's.
//   om_mock_pf                     the list (three stand-in books to start: the designer's hard cases)
//   ?mock=empty in the address     no book, and an account that has not agreed to the statement (kept in memory only)
//   ?mock=cap in the address       five open books: the most an account may hold (kept in memory only)
//   om_mock_pf_account = "2"       a second account, which sees none of them
//   om_mock_pf_refuse = "1"        every write is refused by the stand-in server ("stand-in failure");
//                      "offline"   … fails as without a connection; "signedout" … as with an expired sign-in;
//                      "lost"      … is made by the stand-in server, and its answer is lost on the way back
//   om_mock_pf_delay = "400"       every write is answered after that many milliseconds (a slow connection)
//   om_mock_pf_off = "1"           the stand-in server's paper switch is off: every route answers "not available yet"
//   om_mock_pf_ticket = "0"        a stand-in server of before the order ticket: pf_ticket is an unknown action
//   om_mock_pf_orders = "0"        a stand-in server of before orders (P-2.2): pf_order, pf_orders and pf_order_cancel are
//                                  unknown actions, and the ticket's answer does not say that orders are taken
//   om_mock_pf_fill = "0"          a stand-in server of before P-2.3a: no answer says when an order can start to fill
//   om_mock_pf_checks = "0"        a stand-in server of before P-2.5 F3: the ticket's answer carries no limits and no
//                                  blocks (its SEND still refuses an order over them, as this server does)
//   om_mock_pf_bars = "0"          a stand-in server of before P-2.4a: no average daily volume and no rate in any answer;
//                    "fail"        … whose read of a name's daily bars fails
//                    "slow"        … whose first read of a name in this page takes om_mock_pf_slow_ms (8,000 if not
//                                  set) ms, longer than the ticket's 4 s: the ticket answers it as unread, and the
//                                  read, once in, is the next look's, as the server's reader keeps it (the ledger's P24b-F2b)
//   om_mock_pf_lim = "0"           a stand-in server of before L-6: the ticket's print carries no `lim`
// On the limit chip's stand-in day (lib/mock.ts: om_limit = "1" and a set clock) 7203.T's print is that day's, as its
// stock page's (the ledger's P24-I3), and the ticket's answer carries `lim` while it is at a limit, as the server's
// (api/index.ts ticketLimit); om_mock_lim = "down" turns the day over its base, to its lower limit.
// A session's one average (P-2.5 F2) is kept with the list (`facts`), as the server keeps it in pf_session_facts.
// The page's clock (om_mock_now, lib/mockclock.ts) is this store's clock: 2026-12-15T02:00:00Z opens the targets' window.
import { pfRoute, type PfAnswer } from "./pf/route.ts";
import { emptyState, memFacts, memStore, type MemState } from "./pf/memstore.ts";
import { buildCreate, checkForm, defaultRaw, type Raw } from "./pf/form.ts";
import { bookDayStarts, changeDays, FEED_DELAY_MIN, nyDate, SEGMENTS, sessionOpens, valuationDay, venueNow, VENUE_TZ, venuesOf, ymdIn, type Venue } from "./pf/calendar.ts";
import type { DayBar } from "./pf/adtv.ts";
import type { PrintLim, TicketQuote } from "./pf/size.ts";
import { EARLY_CLOSES } from "./sessions";
import { STATEMENT_VERSION } from "./pf/statement.ts";
import type { PfStore, StartId } from "./pf/types.ts";
import { bookedDays, limTicket, mockHolidays } from "./mock";

const KEY = "om_mock_pf", FIRST = "preview@mock.local", SECOND = "second@mock.local";
const pref = (k: string): string => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } };
const mode = (): string => { try { return new URLSearchParams(location.search).get("mock") ?? ""; } catch { return ""; } };
const inMemory = (): boolean => mode() === "empty" || mode() === "cap";
const account = (): string => (pref("om_mock_pf_account") === "2" ? SECOND : FIRST);

let memory: MemState | null = null;
function load(): MemState {
  if (inMemory()) return (memory ??= emptyState());
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as MemState | null; if (v && Array.isArray(v.books) && v.consents) return v; } catch { /* nothing kept, or storage blocked */ }
  return (memory ??= emptyState());
}
function save(s: MemState): void {
  memory = s;
  if (inMemory()) return;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* kept in memory for this page */ }
}
const newId = (): string => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16)));

// The stand-in facts: the overnight rates as the probes of 19 and 20 Nov 2026 read them (EFFR from the New York Fed,
// TONA from the Bank of Japan), which the live server will store with the daily NAV; the stand-in feed's USD/JPY.
const fxDay = (): string => bookedDays("FX", Date.now(), 1)?.[0] ?? valuationDay(new Date());
const FX_RATE = 158.4, FX_SOURCE = "Yahoo Finance, unofficial", HELD_FROM = Date.parse("2026-01-03T00:00:00Z");
const facts = () => Promise.resolve({
  rates: { USD: { name: "EFFR", rate: 3.88, d: "2026-11-18", source: "New York Fed", standIn: false }, JPY: { name: "TONA", rate: 1.227, d: "2026-11-18", source: "Bank of Japan", standIn: false } },
  // the holiday rows reach as the Monitor's do (supabase/functions/_shared/sessions.ts HOLIDAY_SOURCES, "through")
  // (since P-2.4a every row from the calendar's first day, 1 Jan 2026: a name's average counts the 60 sessions before one)
  usdjpy: { rate: FX_RATE, d: fxDay(), source: FX_SOURCE }, holidays: { ...mockHolidays(HELD_FROM), through: "2027-12-31", since: "2026-01-01", early: { NYSE: EARLY_CLOSES.NYSE ?? {} } },
});

// ---- the order ticket's stand-in prints (P-2.1): made-up prices, timed by the page's clock as the feed would time them:
// in a session the feed's delay old (Tokyo 20 minutes), in Tokyo's lunch the morning's last, else the last session's
// close. 9984.T's feed has stopped (its print is from before its last session: too old to size on). ----
const PRINTS: Record<string, { name: string; price: number; type: string; exchange: string; stopped?: boolean }> = {
  "7203.T": { name: "Toyota Motor", price: 2987, type: "EQUITY", exchange: "Tokyo" },
  "6758.T": { name: "Sony Group", price: 3412, type: "EQUITY", exchange: "Tokyo" },
  "1306.T": { name: "NEXT FUNDS TOPIX ETF", price: 3150.5, type: "ETF", exchange: "Tokyo" },
  "9984.T": { name: "SoftBank Group", price: 18000, type: "EQUITY", exchange: "Tokyo", stopped: true },
  "NVDA": { name: "NVIDIA", price: 187.3, type: "EQUITY", exchange: "NasdaqGS" },
  "AAPL": { name: "Apple", price: 231.45, type: "EQUITY", exchange: "NasdaqGS" },
  "SPY": { name: "SPDR S&P 500 ETF Trust", price: 671.2, type: "ETF", exchange: "NYSEArca" },
  "9999.T": { name: "Stand-in new listing", price: 1520, type: "EQUITY", exchange: "Tokyo" },
  "ESZ26.CME": { name: "E-Mini S&P 500 Dec 26", price: 6712.25, type: "FUTURE", exchange: "CME" },
  "^N225": { name: "Nikkei 225", price: 49500, type: "INDEX", exchange: "Osaka" },
};
function printTime(venue: Venue, now: number): number {
  const hol = { ...mockHolidays(now), early: { NYSE: EARLY_CLOSES.NYSE ?? {} } }, v = venueNow(venue, new Date(now), hol), segs = SEGMENTS[venue];
  if (v.state === "open") return now - (FEED_DELAY_MIN[venue] + 1) * 60e3;
  if (v.state === "break") return v.lastOpen! + (segs[0][1] - segs[0][0]) * 60e3;
  const day = ymdIn(VENUE_TZ[venue], new Date(v.lastOpen ?? now)), end = (venue === "NYSE" ? EARLY_CLOSES.NYSE?.[day] : undefined) ?? segs[segs.length - 1][1];
  return (v.lastOpen ?? now) + (end - segs[0][0]) * 60e3;
}
/** USD/JPY's stand-in print: a minute old while the currency market trades, Friday's 17:00 New York over a weekend. */
function fxTime(now: number): number {
  const ny = nyDate(new Date(now)), wd = new Date(`${ny}T00:00:00Z`).getUTCDay(), fri17 = (sat: string) => Date.parse(bookDayStarts(sat));
  const plus = (d: string, k: number) => new Date(Date.parse(`${d}T00:00:00Z`) + k * 86400e3).toISOString().slice(0, 10);
  const shut = wd === 6 ? fri17(ny) : wd === 0 ? (now < Date.parse(bookDayStarts(plus(ny, 1))) ? fri17(plus(ny, -1)) : null) : wd === 5 && now >= fri17(plus(ny, 1)) ? fri17(plus(ny, 1)) : null;
  return shut ?? now - 60e3;
}
/** The print's daily limit as the server's rule gives it (L-6): the stand-in day's, worked out with the print it was
 *  read with (the stand-in print's time moves with the clock), and only for that print. */
const dayLim = new Map<string, { price: number; at: string; lim: PrintLim | null }>();
const standInLimit = (symbol: string, q: TicketQuote): Promise<PrintLim | null> => {
  const day = dayLim.get(symbol);
  return Promise.resolve(day && q.price === day.price && q.at === day.at ? day.lim : null);
};
const standInQuotes = (symbols: string[]): Promise<Record<string, TicketQuote | null>> => {
  const now = Date.now();
  return Promise.resolve(Object.fromEntries(symbols.map((s) => {
    if (s === "USDJPY=X") return [s, { symbol: s, name: "USD/JPY", price: FX_RATE, at: new Date(fxTime(now)).toISOString(), currency: "JPY", exchange: "CCY", quoteType: "CURRENCY", source: FX_SOURCE }];
    // 7203.T on the limit chip's stand-in day: that day's print, as its stock page shows it (the ledger's P24-I3)
    const day = limTicket(s);
    if (day) dayLim.set(s, { price: day.price, at: day.at, lim: day.lim }); else dayLim.delete(s);
    if (day) return [s, { symbol: s, name: PRINTS[s].name, price: day.price, at: day.at, currency: "JPY", exchange: PRINTS[s].exchange, quoteType: PRINTS[s].type, source: FX_SOURCE, high: day.high, low: day.low, prevClose: day.prevClose }];
    const p = PRINTS[s];
    if (!p) return [s, null];
    const venue: Venue = s.endsWith(".T") ? "TSE" : "NYSE", at = p.type === "EQUITY" || p.type === "ETF" ? printTime(venue, now) - (p.stopped ? 7 * 86400e3 : 0) : now - 10 * 60e3;
    return [s, { symbol: s, name: p.name, price: p.price, at: new Date(at).toISOString(), currency: venue === "TSE" ? "JPY" : "USD", exchange: p.exchange, quoteType: p.type, source: FX_SOURCE }];
  })));
};

// ---- the stand-in daily bars (P-2.4a): made-up volumes for the sessions asked about, as the feed would give them at
// the page's clock: every session of the venue before the feed's newest bar (its latest session day that has opened),
// which is left out and named, as the server's reader does. 7203.T trades 25.0m a session (the designer's figure);
// 1306.T 1.0m with three sessions of none (the plan's X-3 example: 0.95m); AAPL has three sessions missing from the
// feed; 9999.T was listed 12 sessions ago: under 20, no order. ----
const VOLUMES: Record<string, { v: number; zero?: number[]; gap?: number[]; last?: number }> = {
  "7203.T": { v: 25_000_000 }, "6758.T": { v: 12_400_000 }, "1306.T": { v: 1_000_000, zero: [10, 25, 40] }, "9984.T": { v: 9_800_000 }, "9999.T": { v: 480_000, last: 12 },
  "NVDA": { v: 187_300_000 }, "AAPL": { v: 52_000_000, gap: [5, 20, 35] }, "SPY": { v: 71_500_000 },
};
// a slow source (om_mock_pf_bars = "slow"): a name's first read in this page waits; a read under way is joined, and one
// that is in answers at once, as the server's reader keeps a read for the next look
const slowDone = new Set<string>(), slowRead = new Map<string, Promise<void>>();
const standInBars = (symbol: string, venue: Venue, want: { from: string; to: string }): Promise<{ bars: DayBar[]; newest: string | null; at: string } | null> => {
  if (pref("om_mock_pf_bars") === "slow" && !slowDone.has(symbol)) {
    let w = slowRead.get(symbol);
    if (!w) { w = new Promise<void>((r) => setTimeout(r, Number(pref("om_mock_pf_slow_ms")) || 8000)).then(() => { slowDone.add(symbol); }); slowRead.set(symbol, w); }
    return w.then(() => barsNow(symbol, venue, want));
  }
  return barsNow(symbol, venue, want);
};
const barsNow = (symbol: string, venue: Venue, want: { from: string; to: string }): Promise<{ bars: DayBar[]; newest: string | null; at: string } | null> => {
  const spec = VOLUMES[symbol], now = Date.now(), hol = { ...mockHolidays(HELD_FROM), early: { NYSE: EARLY_CLOSES.NYSE ?? {} } };
  if (!spec || pref("om_mock_pf_bars") === "fail") return Promise.reject(new Error("stand-in: the daily bars could not be read"));
  const lastOpen = venueNow(venue, new Date(now), hol).lastOpen, newest = lastOpen != null ? ymdIn(VENUE_TZ[venue], new Date(lastOpen)) : null;
  const days: string[] = [];
  for (let d = want.from; d <= want.to; d = new Date(Date.parse(`${d}T00:00:00Z`) + 86400e3).toISOString().slice(0, 10)) if (sessionOpens(venue, d, hol) != null) days.push(d);
  const at = new Date(now - 60e3).toISOString();
  const bars = days.map((d, i): DayBar | null => (spec.gap?.includes(i) || (spec.last != null && i < days.length - spec.last) ? null : { d, v: spec.zero?.includes(i) ? 0 : spec.v, at })).filter((b): b is DayBar => !!b && (newest == null || b.d < newest));
  return Promise.resolve({ bars, newest, at });
};

// ---- the stand-in books (the designer's hard cases, D/p1-design.md §8) ----
const LONG_NAME = "Global long/short on a yen base, every region through an ETF";   // 60 characters: the most a name may hold
const REASON_140 = "Short side trimmed ahead of the half-year results: three of the five names report inside two weeks, and their borrow turned warm this month.";   // 140 characters
const NOTE_1900 = ("Autos into results: the three names report inside one week, and the book is long two of them at the limit. What would change the view: a guidance cut at either, or a yen move past the level the hedges were sized at. ").repeat(12).slice(0, 1900).trimEnd().padEnd(1900, ".");
async function seed(cap: boolean): Promise<void> {
  let t = Date.parse("2026-10-01T01:12:00Z"), k = 0, n = 0;
  // the stand-in books' ids are fixed (…0001 Tokyo L/S, …0002 the long name, …0003 Macro; …0004 and …0005 at the cap),
  // so a check can name a book's address; a book made in the page gets an id of its own
  const st = memStore({ load, save, now: () => new Date(t), newId: () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}` });
  const make = async (start: StartId, name: string, at: string, edits: Raw = {}): Promise<string> => {
    t = Date.parse(at);
    const raw = { ...defaultRaw(start, edits.base === "JPY" ? "JPY" : "USD"), ...edits }, c = checkForm(start, name, raw, []);
    const b = buildCreate(start, name, c, { requestId: `stand-in-${String(++k).padStart(4, "0")}`, startedOn: valuationDay(new Date(t)), usdjpy: { rate: FX_RATE, d: "2026-10-09", source: FX_SOURCE } });
    return (await st.create(FIRST, b.book, b.settings)).id;
  };
  await st.consentAgree(FIRST, STATEMENT_VERSION);
  const tokyo = await make("ar-ls-jp", "Tokyo L/S", "2026-10-01T01:12:00Z");
  // two changes: one in force, with a long reason; one made two hours ago, pending until the next session
  t = Date.parse("2026-11-12T02:02:00Z");
  await st.settingSet(FIRST, tokyo, { key: "one_short", value: 4, reason: REASON_140, effective: "2026-11-13", today: "2026-11-12" });
  const now = Date.now();
  t = now - 2 * 3600e3;
  // by the route's own rule for a Japan book (EN-9): a change made before Tokyo opens is in force for that day's sessions
  const cd = changeDays(new Date(t), mockHolidays(t), venuesOf("ar-ls-jp"));
  await st.settingSet(FIRST, tokyo, { key: "sector_net", value: 15, reason: "Narrower sector bets while the results season runs.", effective: cd.effective, today: cd.traded });
  // four notes: a long one, one with line breaks, one in Japanese, one removed
  const note = async (at: string, body: string): Promise<void> => { t = Date.parse(at); await st.noteAdd(FIRST, tokyo, body); };
  await note("2026-10-06T02:40:00Z", "A first note, written by mistake.");
  await note("2026-11-05T08:15:00Z", NOTE_1900);
  await note("2026-11-17T01:05:00Z", "決算前に自動車の比率を下げる。\n円高が進めばヘッジを見直す。");
  await note("2026-11-19T09:20:00Z", "Trim autos into results; add on weakness.\nReview the hedge ratio after the print.\n\nNo change to the short book.");
  const first = (await st.get(FIRST, tokyo))?.notes.find((n) => n.body === "A first note, written by mistake.");
  t = Date.parse("2026-10-06T02:44:00Z");
  if (first) await st.noteRemove(FIRST, tokyo, first.id);
  await make("ar-ls-gl", LONG_NAME, "2026-10-12T03:30:00Z", { base: "JPY", ladder_base: "start", target_x: "3.0", target_vol: "6.0", region_max: "80" });
  await make("ar-macro", "Macro", "2026-11-02T00:45:00Z", { blend: "70", ladder_base: "yearly" });
  if (cap) { await make("ar-ls-jp", "Japan value", "2026-11-09T02:00:00Z"); await make("ar-macro", "Rates and FX", "2026-11-16T02:00:00Z"); }
}
let ready: Promise<void> | null = null;
/** The list as this browser has it; made once, with its stand-in books, where there is none. */
function prepared(): Promise<void> {
  ready ??= (async () => {
    if (mode() === "empty") return;                               // no book, and no agreement
    if (mode() === "cap") { await seed(true); return; }
    let kept = false; try { kept = localStorage.getItem(KEY) != null; } catch { kept = memory != null; }
    if (!kept) await seed(false);
  })();
  return ready;
}

export async function mockPf(action: string, method: string, query: Record<string, string>, body: Record<string, unknown>): Promise<PfAnswer> {
  await prepared();
  const refuse = pref("om_mock_pf_refuse"), delay = Number(pref("om_mock_pf_delay")) || 0;
  if (method === "POST" && delay > 0) await new Promise((r) => setTimeout(r, Math.min(delay, 10_000)));
  if (method === "POST" && refuse && refuse !== "lost") return refuse === "offline" ? { status: 0, body: { error: "No connection to the Monitor's server" } } : refuse === "signedout" ? { status: 401, body: { error: "Signed out" } } : { status: 500, body: { error: "stand-in failure" } };
  const store: PfStore = memStore({ load, save, now: () => new Date(), newId });
  // a stand-in server of before the ticket (om_mock_pf_ticket = "0"): pf_ticket is an unknown action there; and one of
  // before orders (om_mock_pf_orders = "0"): the three routes are unknown, and the ticket's answer has no `orders`
  const old = pref("om_mock_pf_orders") === "0";
  if ((action === "pf_ticket" && pref("om_mock_pf_ticket") === "0") || (old && /^pf_order/.test(action))) return { status: 400, body: { error: "unknown action" } };
  // and one of before P-2.4a (om_mock_pf_bars = "0"): it reads no daily bars, so no answer carries an average or a rate
  const r = await pfRoute({ on: pref("om_mock_pf_off") !== "1", store, now: () => new Date(), facts, quotes: standInQuotes, ...(pref("om_mock_pf_bars") === "0" ? {} : { bars: standInBars, sessions: memFacts({ load, save }) }), ...(pref("om_mock_pf_lim") === "0" ? {} : { limit: standInLimit }) }, action, account(), method, (k) => query[k] ?? null, body);
  if (old && action === "pf_ticket" && r.status === 200) delete (r.body as { orders?: boolean }).orders;
  // and one of before P-2.3a (om_mock_pf_fill = "0"): no answer says when an order can start to fill
  if (pref("om_mock_pf_checks") === "0" && action === "pf_ticket" && r.status === 200) { delete (r.body as { limits?: unknown }).limits; delete (r.body as { blocks?: unknown }).blocks; }
  if (pref("om_mock_pf_fill") === "0" && r.status === 200) { delete (r.body as { fill?: unknown }).fill; delete (r.body as { markets?: unknown }).markets; }
  // the write is made, and its answer never arrives (om_mock_pf_refuse = "lost"): the page cannot know which
  return method === "POST" && refuse === "lost" ? { status: 0, body: { error: "No connection to the Monitor's server" } } : r;
}
