// COPY of supabase/functions/_shared/pf/route.ts: edit that file, then run `node tools/sync-pf.cjs` from web/.
// The paper portfolio's routes (P-1; the ticket P-2.1; orders P-2.2), over a store: the server hands in the database's functions
// (_shared/pfstore.ts), the local copy a list kept in the browser (./memstore.ts). One set of rules for both.
//
// Every route is for the signed-in account and can name no other. With the switch off (./switch.ts) every route
// refuses before it reads or writes anything. Nothing here logs: a portfolio's name, a note, a setting or an account
// never reaches a log line; a refusal goes back to the page that asked, in words it shows.
import type { Base, BookFull, CashRate, FormFacts, NewBook, NewSetting, OrderRow, PfStore } from "./types.ts";
import { StoreRefusal } from "./types.ts";
import { calendarGap, changeDays, fillFrom, nextSessionDay, nyDate, sgDate, targetWindow, valuationDay, venueNow, venuesOf, type FillFrom, type Holidays, type Venue } from "./calendar.ts";
import { BOOK_NOT_OPEN, CALENDAR_UNREAD, calendarPast, FIXED_TARGETS, LESS_THAN_A_LOT, madeBefore, NEEDS_STATEMENT, NO_NOTE, NO_ORDER, NO_REQUEST, NO_SUCH, noPrint, NOT_YET, OLD_VERSION, ORDERS_MAX, placedBefore, SERVER_FAULT, TICKET_NOTE, WINDOW_CLOSED } from "./words.ts";
import { buildCreate, checkChange, checkForm, checkTargets, cleanName, nameRefusal, noteRefusal, outOfRange, reasonRefusal, type Raw } from "./form.ts";
import { CAP_LINE, isStart, OPEN_CAP, STARTS } from "./presets.ts";
import { changeBasis, settingsNow, valuesAhead, valuesNow } from "./view.ts";
import { orderWords, printAge, SIDES, SIZE_BYS, sidesFor, sizeOrder, tradable, VENUE_CCY, venueOfSymbol, type PrintLim, type Side, type SizeBy, type TicketQuote } from "./size.ts";
import { fromMinor } from "./money.ts";
import { isSize, NOT_A_SIZE, sizeBlocks, sizeLimits, typedNotSize } from "./checks.ts";
import { adtvOf, ADTV_SESSIONS, answerOfFact, BARS_SOURCE, FIXED_KIND, fixedOf, noOrderWords, RATE_DEFAULT, RATE_MAX, RATE_MIN, rateOf, sessionOf, sessionsBefore, type AdtvAnswer, type DayBar, type FactsDb } from "./adtv.ts";

export const PF_ACTIONS = ["pf_form", "pf_list", "pf_get", "pf_create", "pf_rename", "pf_setting_set", "pf_targets_set", "pf_note_add", "pf_note_remove", "pf_delete", "consent", "consent_agree", "pf_ticket", "pf_order", "pf_orders", "pf_order_cancel"] as const;
export const isPfAction = (a: string): boolean => (PF_ACTIONS as readonly string[]).includes(a);
// (pf_order is a write when it is a POST, the placing of an order, and a read of one order otherwise)
const WRITES = new Set<string>(["pf_create", "pf_rename", "pf_setting_set", "pf_targets_set", "pf_note_add", "pf_note_remove", "pf_delete", "consent_agree", "pf_order_cancel"]);
/** The writes to one portfolio: each names it by its id, and one that names none is refused as no such portfolio. */
const OF_A_BOOK = new Set<string>(["pf_rename", "pf_setting_set", "pf_targets_set", "pf_note_add", "pf_note_remove", "pf_delete", "pf_order_cancel"]);

export interface PfFacts { rates: Record<Base, CashRate | null>; usdjpy: { rate: number; d: string; source: string } | null; holidays: Holidays }
export interface PfDeps {
  /** the server's switch: off, every route refuses and nothing is read or written */
  on: boolean;
  store: PfStore;
  now: () => Date;
  /** what the server holds besides the books: the overnight rates once they are stored, the USD/JPY close, the holidays */
  facts: () => Promise<PfFacts>;
  /** the latest prints of these symbols, as the server reads them (Yahoo Finance's quote); null for one it has none of.
   *  Asked only by the ticket (P-2.1) and by an order's acceptance (P-2.2), only for an account the routes admit */
  quotes?: (symbols: string[]) => Promise<Record<string, TicketQuote | null>>;
  /** a name's daily bars between two of its exchange's sessions, as the server holds or reads them (P-2.4a; on the
   *  server _shared/pfbars.ts: Yahoo Finance's chart beside the bars stored), the feed's newest bar left out and its day
   *  handed back; `keep` stores what was read, and is called once an order in the name is accepted. Asked only by the
   *  ticket and by an order's acceptance. A server without it answers as one of before P-2.4a: no average, no rate.
   *  `account` (P-2.5, PM A's A9): whose look it is; the server's reader keeps each account's reads apart, so the read
   *  that fixes an account's figure is made for that account. */
  bars?: (symbol: string, venue: Venue, want: { from: string; to: string }, account?: string) => Promise<{ bars: DayBar[]; newest: string | null; at?: string; keep?: () => Promise<void> } | null>;
  /** the stored session figures (P-2.5 F2; on the server _shared/pfstore.ts sqlFacts, in the local copy ./memstore.ts
   *  memFacts): an account's one average for a session is stored at the account's first read made in the session that
   *  holds its own daily bar, and read by every later look and order of that account in the session (PM A's A9: each
   *  account's own row). A server without it answers from each read, provisional. */
  sessions?: FactsDb;
  /** how long the ticket and an order's acceptance wait for `bars` (ms; left out, BARS_WAIT_MS) */
  barsWaitMs?: number;
  /** the print's daily limit (L-6): the server's rule for the stock page's chip (rules/limitrow.ts), worked out for the
   *  ticket's own quote; null off the limit or where it cannot be known. Asked only by the ticket, for a Tokyo print,
   *  never by an order's acceptance. A server without it, or whose read fails or takes over LIMIT_WAIT_MS, answers as
   *  one of before L-6: no `lim` on the print. */
  limit?: (symbol: string, q: TicketQuote) => Promise<PrintLim | null>;
}
/** The longest the ticket waits for the print's daily limit (L-6): it reads one stored row and the name's lists, and is
 *  worked out beside the volume's read; a slower one leaves the print without it, as a server of before. */
export const LIMIT_WAIT_MS = 2_000;
/** The longest the ticket and SEND wait for a name's daily bars (P-2.4b, the ledger's P24-V5: a slow source no longer
 *  holds the ticket's size and price; the engineer's figure, as the work order of 30 Nov 2026 gives it). A read that
 *  takes longer is answered as one that could not be read, for every name alike and in the same words; it goes on, and
 *  the server's reader keeps it for the next look (_shared/pfbars.ts). */
export const BARS_WAIT_MS = 4000;
export interface PfAnswer { status: number; body: unknown }
const ok = (body: unknown): PfAnswer => ({ status: 200, body });
const no = (status: number, error: string, more: Record<string, unknown> = {}): PfAnswer => ({ status, body: { error, ...more } });
const str = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
/** The session a change of a book is in force from (EN-9): by its start's rule, with the Japan start's limit on names
 *  listed outside Tokyo as it stands today. */
const changeDaysOf = (book: BookFull, now: Date, hol: Holidays) => changeDays(now, hol, venuesOf(book.start, valuesNow(settingsNow(book, valuationDay(now))).foreign));
/** A portfolio's own id, as the store makes them; anything else names no portfolio. */
const isId = (v: string): boolean => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
/** An order's number in its book: a whole number from 1. */
const isN = (n: number): boolean => Number.isInteger(n) && n >= 1 && n <= 2147483647;
const SYMBOL = /^[A-Z0-9^][A-Z0-9.=^-]{0,19}$/, SYMBOL_WORDS = "type a symbol, for example 7203.T or NVDA";
/** What the ticket and an order's acceptance read alike (P-2.1, P-2.2), in one request to the quote reader: whether the
 *  name can be traded here, its latest print with its time, age and source, and USD/JPY where its currency is not the
 *  book's. */
async function priced(deps: PfDeps, book: BookFull, symbol: string, now: Date) {
  const f = await deps.facts(), v0 = venueOfSymbol(symbol), read = await deps.quotes!(v0 && VENUE_CCY[v0] !== book.base ? [symbol, "USDJPY=X"] : [symbol]);
  const q = read[symbol] ?? null, t = tradable(symbol, q);
  if (!t.ok) return { f, q, t, print: null, fx: null };
  const fxq = t.ccy !== book.base ? read["USDJPY=X"] ?? null : null;
  const fx = fxq && typeof fxq.price === "number" && fxq.price > 0 && fxq.at ? { rate: fxq.price, at: fxq.at, source: fxq.source } : null;
  const age = q!.at && typeof q!.price === "number" && q!.price > 0 ? printAge(t.venue, q!.at, now, f.holidays) : null;
  const print = age ? { price: q!.price!, at: q!.at!, source: q!.source, ageMin: age.ageMin, tooOld: age.tooOld, why: age.why } : null;
  return { f, q, t, print, fx };
}
/** How often SEND reads the book's orders and checks again where they changed while it was checked (P-2.5 F3). */
const PLACE_TRIES = 5;
/** The book's other working orders in a name, in signed shares (a buy or a cover +, a sale or a short −): what A5's
 *  blocks add to the order's own (P-2.5 F3). */
const workingIn = (orders: OrderRow[], symbol: string): number => orders.filter((o) => o.symbol === symbol && o.state === "working").reduce((n, o) => n + (o.side === "buy" || o.side === "cover" ? o.qty : -o.qty), 0);
/** What a promise gives within `ms`, else null (also where it fails); the timer is cleared once it is settled. */
function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((done) => {
    const timer = setTimeout(() => done(null), Math.max(0, ms));
    p.then((v) => { clearTimeout(timer); done(v); }, () => { clearTimeout(timer); done(null); });
  });
}
/** A name's average daily volume for the session an order sent now first works in (P-2.4a; adtv.ts holds the rules):
 *  the figures, or in a word why there are none: the holiday rows do not reach its 60 sessions ("calendar"), or its
 *  daily bars could not be read, or not within BARS_WAIT_MS ("unread"). `keep` stores the bars that were read.
 *  ONE FIGURE A SESSION, FOR EACH ACCOUNT (P-2.5 F2; PM A's A1, A6, A9 and A11): every look makes the same read under
 *  the same rule, whether the session's figure is stored or not, and fails alike where the read fails; the read is the
 *  account's own (the reader keeps each account's reads apart). Then exactly one call to the figures' store, for every
 *  name alike, with the account: where the read holds a daily bar dated the session, the figure worked from it is
 *  stored as the account's own row and that row is the answer (the account's first such read's); else the account's
 *  row for the session, if any; else the read's own figure, provisional and with no time. A fixed figure carries the
 *  time of the account's read that fixed it (`readAt`). No other account's row is read. A store that is missing or
 *  cannot be reached leaves the read's figure, provisional: its failure is never answered. */
async function volumeOf(deps: PfDeps, account: string, symbol: string, venue: Venue, now: Date, hol: Holidays): Promise<{ answer: AdtvAnswer; keep: (() => Promise<void>) | null }> {
  const session = sessionOf(venue, now, hol), days = session ? sessionsBefore(venue, session, ADTV_SESSIONS, hol) : null;
  if (!session || !days) return { answer: { state: "calendar", source: BARS_SOURCE }, keep: null };
  const r = await within(deps.bars!(symbol, venue, { from: days[0], to: days[days.length - 1] }, account), deps.barsWaitMs ?? BARS_WAIT_MS);
  const a = r ? adtvOf(venue, session, r.bars, hol, { newest: r.newest }) : null;
  if (!r || !a) return { answer: { state: "unread", source: BARS_SOURCE }, keep: null };
  const store = deps.sessions, read: AdtvAnswer = { ...a, source: BARS_SOURCE, provisional: true };
  const fixed = !store ? null : await (r.newest === session
    ? store.put(account, symbol, session, FIXED_KIND, { ...fixedOf(a, r.bars, venue, hol) }, r.at ?? now.toISOString(), BARS_SOURCE)
    : store.get(account, symbol, session).then((rows) => rows.find((x) => x.kind === FIXED_KIND) ?? null)).then((row) => (row ? answerOfFact(row) : null), () => null);
  return { answer: fixed ?? read, keep: r.keep ?? null };
}
/** When a working order can start to fill (P-2.3a): for each venue with a working order among these, the venue now and
 *  the sentence the ticket would say now (calendar.ts fillFrom). The orders are listed whatever becomes of the
 *  calendar's read: where it fails, the sentence says that it could not be read. */
async function marketsOf(deps: PfDeps, orders: OrderRow[], now: Date): Promise<Partial<Record<Venue, FillFrom>>> {
  const venues = [...new Set(orders.filter((o) => o.state === "working").map((o) => o.venue))];
  if (!venues.length) return {};
  const hol: Holidays = await deps.facts().then((f) => f.holidays, () => ({ through: null }));
  return Object.fromEntries(venues.map((v) => [v, fillFrom(v, now, hol)]));
}
/** Whether a stored book is what this create asks for (RT-4): the same name and every value fixed or set at creation.
 *  The USD equivalent of a yen book is left out: it follows the day's close, which may have moved between presses. */
function sameCreate(had: BookFull, book: NewBook, settings: NewSetting[]): boolean {
  const a: Record<string, unknown> = { name: had.name, start: had.start, base: had.base, nav: had.startingNav, x: had.targetX, vol: had.targetVol, blend: had.blend, lb: had.ladderBase, ladder: had.ladder, hm: had.houseMultiple };
  const b: Record<string, unknown> = { name: book.name, start: book.start, base: book.base, nav: book.startingNav, x: book.targetX, vol: book.targetVol, blend: book.blend, lb: book.ladderBase, ladder: book.ladder, hm: book.houseMultiple };
  // (an object's keys in one order: the database hands a JSON object back with its keys in an order of its own)
  const canon = (v: unknown): string => (v && typeof v === "object" ? `{${Object.keys(v as object).sort().map((k) => `${k}:${canon((v as Record<string, unknown>)[k])}`).join(",")}}` : JSON.stringify(v ?? null));
  if (Object.keys(a).some((k) => canon(a[k]) !== canon(b[k]))) return false;
  const first = new Map(had.settings.filter((r) => r.origin === "creation").map((r) => [r.key, r.value]));
  return settings.every((x) => first.has(x.key) && first.get(x.key) === x.value);
}

export async function pfRoute(deps: PfDeps, action: string, account: string, method: string, query: (k: string) => string | null, body: Record<string, unknown>): Promise<PfAnswer> {
  if (!deps.on) return no(404, NOT_YET);
  if (!isPfAction(action)) return no(400, "unknown action");
  if (WRITES.has(action) && method !== "POST") return no(405, "POST required");
  const { store } = deps, now = deps.now();
  try {
    // a write that names no portfolio, or a number that is not a whole one, is refused in words as the stand-in store
    // refuses it, never sent to the database to fail there (the second review's question 9)
    if ((action.startsWith("pf_") && "id" in body && !isId(str(body.id))) || (OF_A_BOOK.has(action) && !isId(str(body.id)))) return no(404, NO_SUCH);
    if (action === "pf_note_remove" && !(Number.isInteger(Number(body.note)) && Number(body.note) >= 1 && Number(body.note) <= 2147483647)) return no(400, NO_NOTE);
    if (action === "consent_agree" && !Number.isInteger(Number(body.version))) return no(400, OLD_VERSION);
    switch (action) {
      case "consent": return ok(await store.consent(account));
      case "consent_agree": return ok(await store.consentAgree(account, Number(body.version)));
      case "pf_list": {
        const rows = await store.list(account);
        return ok({ rows, cap: OPEN_CAP, open: rows.filter((r) => r.status === "open").length });
      }
      case "pf_form": {
        const [f, rows, consent] = await Promise.all([deps.facts(), store.list(account), store.consent(account)]);
        const open = rows.filter((r) => r.status === "open");
        const facts: FormFacts = { today: sgDate(now), nextSession: nextSessionDay(now, f.holidays), valuationDay: valuationDay(now), nyDate: nyDate(now), rates: f.rates, usdjpy: f.usdjpy, cap: OPEN_CAP, open: open.length, names: open.map((r) => r.name), consent };
        return ok(facts);
      }
      case "pf_get": {
        const id = str(query("id"));
        if (!isId(id)) return no(404, NO_SUCH);
        const [book, f, consent] = await Promise.all([store.get(account, id), deps.facts(), store.consent(account)]);
        if (!book) return no(404, NO_SUCH);
        // the day a change made now is in force from, by the book's own start (EN-9); `nextOpens`, when it is the day
        // running: the session that opens it, for the form's "In force for Tue 24 Nov 2026's sessions (Tokyo opens 08:00
        // SGT)". A page of before 22 Nov 2026 reads `nextSession` alone.
        const cd = changeDaysOf(book, now, f.holidays);
        return ok({ book, today: sgDate(now), valuationDay: valuationDay(now), nextSession: cd.effective, nextOpens: cd.opens, nyDate: nyDate(now), rates: f.rates, consent });
      }
      case "pf_create": {
        const start = str(body.start), name = str(body.name), requestId = str(body.requestId);
        if (!isStart(start) || !STARTS[start].offered) return no(400, "this start is not offered yet");
        if (!/^[A-Za-z0-9_-]{8,64}$/.test(requestId)) return no(400, "the form sent no request id");
        const raw: Raw = {};
        for (const [k, v] of Object.entries((body.values ?? {}) as Record<string, unknown>)) raw[k] = str(v);
        const [consent, rows, f, before] = await Promise.all([store.consent(account), store.list(account), deps.facts(), store.findRequest(account, requestId)]);
        if (before) {
          // A second press of the same form is the first one's answer, never a second book. A form that has changed since
          // that press (its answer lost on the way) is not the same press: nothing is made, and the page is told which
          // book the request id made, so that it never announces one that was not created (RT-4).
          const had = await store.get(account, before);
          if (!had) return no(404, NO_SUCH);
          const others = rows.filter((r) => r.status === "open" && r.id !== before).map((r) => r.name), c0 = checkForm(start, name, raw, others);
          const again = c0.refusals.length ? null : buildCreate(start, name, c0, { requestId, startedOn: had.startedOn, usdjpy: f.usdjpy });
          return again && sameCreate(had, again.book, again.settings) ? ok({ id: before }) : no(400, madeBefore(had.name), { made: { id: had.id, name: had.name } });
        }
        if (!consent.agreedAt) return no(409, NEEDS_STATEMENT, { consent });
        const open = rows.filter((r) => r.status === "open");
        if (open.length >= OPEN_CAP) return no(400, CAP_LINE);
        const c = checkForm(start, name, raw, open.map((r) => r.name));
        if (c.refusals.length) return no(400, outOfRange(c.refusals.length), { refusals: c.refusals });
        const made = buildCreate(start, name, c, { requestId, startedOn: valuationDay(now), usdjpy: f.usdjpy });
        return ok(await store.create(account, made.book, made.settings));
      }
      case "pf_rename": {
        const id = str(body.id), name = str(body.name), rows = await store.list(account), book = rows.find((r) => r.id === id);
        if (!book) return no(404, NO_SUCH);
        const t = nameRefusal(name, rows.filter((r) => r.status === "open" && r.id !== id).map((r) => r.name));
        if (t) return no(400, t);
        if (cleanName(name) === book.name) return no(400, "this is its name already");
        await store.rename(account, id, cleanName(name), valuationDay(now));
        return ok({ ok: true });
      }
      case "pf_setting_set": {
        const id = str(body.id), key = str(body.key), [book, f] = await Promise.all([store.get(account, id), deps.facts()]);
        if (!book) return no(404, NO_SUCH);
        // against what will be in force with it: the changes already saved, and the targets after a January re-set
        const day = valuationDay(now), p = checkChange(book, key, str(body.value), changeBasis(book, day, day));
        if (!p.ok) return no(400, p.text);
        const r = reasonRefusal(str(body.reason));
        if (r) return no(400, r);
        // in force from the session that opens next (EN-9); the store's own guard is told the last book day the book's
        // markets have traded in: a change is never in force in one of those, never backwards
        const { effective, traded } = changeDaysOf(book, now, f.holidays), gap = calendarGap(effective, f.holidays);
        if (gap) return no(400, "unread" in gap ? CALENDAR_UNREAD : calendarPast(gap.past));
        await store.settingSet(account, id, { key, value: p.v, reason: str(body.reason).trim(), effective, today: traded });
        return ok({ ok: true, effective });
      }
      case "pf_targets_set": {
        const id = str(body.id), book = await store.get(account, id);
        if (!book) return no(404, NO_SUCH);
        // the window opens with the book day of 1 Dec (PM A's answer of 22 Nov 2026): it is judged by the book day now
        const day = valuationDay(now), w = targetWindow(day, book.ladderBase, book.resets, book.startedOn);
        if (w.fixed) return no(400, FIXED_TARGETS);
        if (!w.open) return no(400, WINDOW_CLOSED);
        // the VaR limit the pair will stand beside: a lowering that waits for its session included (RT-2)
        const lim = valuesAhead(settingsNow(book, day)).var, c = checkTargets(book.start, str(body.x), str(body.vol), typeof lim === "number" ? lim : null);
        if (!c.ok) return no(400, c.refusals[0].text, { refusals: c.refusals });
        return ok({ ok: true, ...(await store.targetsSet(account, id, { x: c.x, vol: c.vol, day })) });
      }
      case "pf_note_add": {
        const text = str(body.body), t = noteRefusal(text);
        if (t) return no(400, t);
        await store.noteAdd(account, str(body.id), text);
        return ok({ ok: true });
      }
      case "pf_note_remove": await store.noteRemove(account, str(body.id), Number(body.note)); return ok({ ok: true });
      case "pf_delete": await store.remove(account, str(body.id), cleanName(str(body.name))); return ok({ ok: true });
      case "pf_ticket": {
        // the ticket (P-2.1): what an order would come to, on the latest print, before anything is placed. It reads the
        // book and the quotes and writes nothing: no order, no row, no log line
        const id = str(query("id")), symbol = str(query("s")).trim().toUpperCase();
        if (!isId(id)) return no(404, NO_SUCH);
        if (!SYMBOL.test(symbol)) return no(400, SYMBOL_WORDS);
        if (!deps.quotes) return no(503, "the ticket's prices cannot be read on this server");
        const book = await store.get(account, id);
        if (!book) return no(404, NO_SUCH);
        const capital = fromMinor(book.base, book.startingNav), position = 0;   // nothing fills before P-2.5: no position
        // `note`: the line a page of before P-2.2 shows under its ticket, which has no SEND; `orders`: this server takes
        // orders (the page of now then draws SEND, with its own line)
        const answer = { book: { id: book.id, name: book.name, base: book.base, kind: book.kind, start: book.start, capital }, symbol, position, sides: sidesFor(position), note: TICKET_NOTE, orders: true, asked: now.toISOString() };
        // one read for the name and, where its currency is not the book's, USD/JPY (the server's one request to Yahoo)
        const { f, q, t, print, fx } = await priced(deps, book, symbol, now);
        if (!t.ok) return ok({ ...answer, instrument: null, refusal: t.text, print: null, fx: null, sized: null });
        // `lim` (L-6): the print's daily limit by the stock page's rule, for a Tokyo print only, read beside the volume;
        // the ticket warns on it and never refuses (the size below is the one of before). A page of before reads none
        const limitRead = deps.limit && print && t.venue === "TSE" ? within(Promise.resolve().then(() => deps.limit!(symbol, q!)), LIMIT_WAIT_MS) : null;
        const side = str(query("side")) as Side, by = str(query("by")) as SizeBy, v = str(query("v"));
        // a share count typed above the most the engine holds exactly is "not a size", tested before it is rounded to a
        // lot (the designer's D8): no size is worked from it, and the block is that sentence alone
        const notSize = SIDES.includes(side) && typedNotSize(by, v.trim() === "" ? null : Number(v.replace(/,/g, "")));
        const sized = !notSize && SIDES.includes(side) && SIZE_BYS.includes(by) && v.trim() !== "" ? sizeOrder({ side, by, value: Number(v.replace(/,/g, "")), position, lot: t.lot, price: print && !print.tooOld ? print.price : null, ccy: t.ccy, base: book.base, usdjpy: fx?.rate ?? null, kind: book.kind, capital }) : null;
        // the market now, by the Monitor's session table and holidays: "open", "break" (Tokyo's lunch), "closed", "holiday"
        const market = venueNow(t.venue, now, f.holidays).state;
        // `adtv` and `rate` (P-2.4a): the name's average daily volume over the 60 sessions before the session an order sent
        // now first works in, with its count, its dates and its source, and the bounds of an order's own rate; the page
        // works the pace out with the same file. A page of before reads neither.
        const pace = deps.bars ? { adtv: (await volumeOf(deps, account, symbol, t.venue, now, f.holidays)).answer, rate: { min: RATE_MIN, max: RATE_MAX, def: RATE_DEFAULT } } : {};
        // `limits` and `blocks` (P-2.5 F3, PM A's A5): the book's two limits on an order's size, with its other working
        // orders in the name, for the page to work the same blocks from what is typed; and the blocks of the size asked
        // here, in A5's sentences. A page of before reads neither, and the server's 400 then says the block
        const limits = { ...sizeLimits(book, valuationDay(now)), working: workingIn(await store.orders(account, id), symbol) }, va = "adtv" in pace ? pace.adtv : null;
        const blocks = notSize ? [NOT_A_SIZE] : sized && sized.ok && sized.qty > 0 ? sizeBlocks({ side, qty: sized.qty, working: limits.working, price: print?.price ?? null, ccy: t.ccy, base: book.base, usdjpy: fx?.rate ?? null, capital, adtv: va && va.state === "ok" ? va.shares : null, limits }) : [];
        // `fill` (P-2.3a): when an order sent now can start to fill, in the sentence the ticket shows; a page of before reads `market`
        const lim = limitRead ? await limitRead : null;
        return ok({ ...answer, instrument: { name: q!.name, exchange: q!.exchange, venue: t.venue, ccy: t.ccy, lot: t.lot, market }, refusal: null, print: print && lim ? { ...print, lim } : print, fx, sized, fill: fillFrom(t.venue, now, f.holidays), ...pace, limits, blocks });
      }
      case "pf_order": {
        if (method !== "POST") {
          // one order, with what happened to it
          const id = str(query("id")), n = Number(str(query("order")) || "x");
          if (!isId(id)) return no(404, NO_SUCH);
          const got = isN(n) ? await store.order(account, id, n) : null;
          return got ? ok({ ...got, markets: await marketsOf(deps, [got.order], now) }) : no(404, NO_ORDER);
        }
        // SEND (P-2.2): a paper order, accepted. The server sizes it again, on the print it reads now, and the order
        // keeps that price with its time and source. One request id per ticket: a second press, or a retry whose first
        // answer was lost, is the first order's answer and places nothing. Nothing fills (P-2.5).
        const id = str(body.id), requestId = str(body.requestId), symbol = str(body.symbol).trim().toUpperCase(), side = str(body.side) as Side, by = str(body.by) as SizeBy;
        const value = by === "close" ? null : typeof body.value === "number" ? body.value : body.value == null || str(body.value).trim() === "" ? Number.NaN : Number(str(body.value).replace(/,/g, ""));
        if (!isId(id)) return no(404, NO_SUCH);
        if (!/^[A-Za-z0-9_-]{8,64}$/.test(requestId)) return no(400, NO_REQUEST);
        if (!SYMBOL.test(symbol)) return no(400, SYMBOL_WORDS);
        if (!SIDES.includes(side) || !SIZE_BYS.includes(by)) return no(400, "No such way to size an order.");
        if (!deps.quotes) return no(503, "the ticket's prices cannot be read on this server");
        // the order's own participation rate (P-2.4a): 5 to 20% of the name's average daily volume a session; none sent
        // (a page of before) is the default, 20%
        const rate = deps.bars ? rateOf(body.rate) : null;
        if (rate && !rate.ok) return no(400, rate.text);
        const before = await store.orderByRequest(account, requestId);
        if (before) {
          // the same ticket again is its order; a ticket changed since (its first answer lost on the way) is not the
          // same press: nothing is placed, and the page is told what that id placed, so it announces no other order
          const o = before.order, same = before.bookId === id && o.symbol === symbol && o.side === side && o.by === by && o.value === value && (!rate || !rate.ok || (o.sized.rate ?? RATE_DEFAULT) === rate.rate);
          // (with what its market says of it now, as the first answer had: a retry after a lost answer is the one the page shows)
          return same ? ok({ order: o, markets: await marketsOf(deps, [o], now) }) : no(400, placedBefore(orderWords(o)), { placed: { id: before.bookId, order: o } });
        }
        const book = await store.get(account, id);
        if (!book) return no(404, NO_SUCH);
        if (book.status !== "open") return no(400, BOOK_NOT_OPEN);
        // a share count typed above the most the engine holds exactly is refused before any check and before it is
        // rounded to a lot (A5, point 5; the designer's D8), in those words alone
        if (typedNotSize(by, value)) return no(400, NOT_A_SIZE);
        const { f, q, t, print, fx } = await priced(deps, book, symbol, now);
        if (!t.ok) return no(400, t.text);
        if (!print) return no(400, noPrint(symbol));
        const capital = fromMinor(book.base, book.startingNav);
        const sized = sizeOrder({ side, by, value, position: 0, lot: t.lot, price: print.tooOld ? null : print.price, ccy: t.ccy, base: book.base, usdjpy: fx?.rate ?? null, kind: book.kind, capital });
        if (!sized.ok) return no(400, sized.text);
        if (!(sized.qty > 0)) return no(400, LESS_THAN_A_LOT);
        // a size the engine cannot hold exactly is refused before any check (A5, point 5)
        if (!isSize(sized.qty)) return no(400, NOT_A_SIZE);
        // no average daily volume, no order (P-2.4a; the plan's X-3 and P-A14: under 20 sessions; nor where it could not be
        // worked out): refused in words, and nothing is placed or stored
        const vol = rate && rate.ok ? await volumeOf(deps, account, symbol, t.venue, now, f.holidays) : null, va = vol?.answer ?? null;
        if (va && va.state !== "ok") return no(400, noOrderWords(va)!);
        // the average it is accepted on, kept with it, marked provisional where the session's figure was not fixed yet
        // (A1, point 5; P-2.5 F2: a new key, `provisional`), and, where it was fixed, the time of the account's own read
        // that fixed it (A11: a new key, `readAt`)
        const pace = va && va.state === "ok" && rate && rate.ok ? { rate: rate.rate, adtv: { shares: va.shares!, sessions: va.sessions, window: va.window, gaps: va.gaps, pending: va.pending, session: va.session, from: va.from, to: va.to, source: va.source, provisional: va.provisional !== false, ...(va.provisional === false && va.readAt ? { readAt: va.readAt } : {}) } } : {};
        // the FX rate is kept only where the size went through it (an amount in the book's currency of a name in another)
        const through = sized.askedBase != null && t.ccy !== book.base ? fx : null;
        const asked = { requestId, symbol, name: q!.name, venue: t.venue, ccy: t.ccy, lot: t.lot, side, by, value, qty: sized.qty, price: { price: print.price, at: print.at, source: print.source, tooOld: print.tooOld }, fx: through,
          sized: { askedBase: sized.askedBase, askedLocal: sized.askedLocal, placedLocal: sized.placedLocal, leftLocal: sized.leftLocal, leftShares: sized.leftShares, capital, ...pace } };
        // the ceiling on an order's size (P-2.5 F3, PM A's A5): one name in % of capital and days to exit at 20% of the
        // average, after a full fill of this order and of the book's other working orders in the name, against the book's
        // own settings; refused in A5's sentences, and nothing is placed and no order and no bar stored (the session's
        // figure is, as by any look: volumeOf above). The store places the order only while the book's working orders in
        // the name are those it was checked against (supabase/migrations/20261130000004_pf_order_within.sql), so two SENDs
        // at the same moment are checked one after the other: where they changed, they are read and it is checked again
        const limits = sizeLimits(book, valuationDay(now));
        let order: OrderRow | null = null;
        for (let tries = 0; !order; tries++) {
          if (tries === PLACE_TRIES) throw new Error("the book's orders in the name kept changing");   // the server's own fault, said in no detail
          const working = workingIn(await store.orders(account, id), symbol);
          const blocks = sizeBlocks({ side, qty: sized.qty, working, price: print.price, ccy: t.ccy, base: book.base, usdjpy: fx?.rate ?? null, capital, adtv: va && va.state === "ok" ? va.shares : null, limits });
          if (blocks.length) return no(400, blocks.join(" "), { blocks });
          const placed = await store.orderPlaceWithin(account, id, asked, working);
          if (!("changed" in placed)) order = placed;
        }
        // the name has an order now: the daily bars that were read for it are stored, as fetched (a write that fails
        // leaves the order as placed; the next read of the name stores them)
        if (vol?.keep) await vol.keep().catch(() => undefined);
        return ok({ order, markets: order.state === "working" ? { [order.venue]: fillFrom(order.venue, now, f.holidays) } : {} });
      }
      case "pf_orders": {
        const id = str(query("id"));
        if (!isId(id)) return no(404, NO_SUCH);
        const orders = await store.orders(account, id);
        return ok({ orders, max: ORDERS_MAX, asked: now.toISOString(), markets: await marketsOf(deps, orders, now) });
      }
      case "pf_order_cancel": { const n = Number(body.order); return isN(n) ? ok({ order: await store.orderCancel(account, str(body.id), n) }) : no(404, NO_ORDER); }
      default: return no(400, "unknown action");
    }
  } catch (e) {
    if (e instanceof StoreRefusal) return no(e.status, e.message);
    // anything else is the server's own fault, and its message stays here: a failed request's wording may carry the
    // request's address, a database's a private table's name (P22-F2b). Nothing here logs.
    return no(500, SERVER_FAULT);
  }
}
