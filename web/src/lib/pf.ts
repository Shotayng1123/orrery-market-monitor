// The paper portfolio's calls to the server (P-1, 21 Nov 2026), and their stand-in in the local copy.
// Every call is for the signed-in account; the server can answer for no other. In the dev server's mock feed
// (VITE_DEV_MOCK=1) the same routes run in the page against a list kept in this browser (lib/mockPf.ts): the same
// rules and the same words, so the local copy shows what the live Monitor will.
// What is read (the list, a book, the form's facts) stands in for a lost connection, shown with its time. Where the
// sign-in is to be remembered on this browser it is kept on the device for a week, as every screen's last answer is
// (lib/keep.ts), and emptied at sign-out. Where it is not (the box on the sign-in screen unticked: a shared computer),
// nothing of a book is written to the device: the last answers are held in memory and go with the tab. An answer that
// arrives after its sign-in has ended is not kept at all, and a book that is deleted, or that the server no longer
// finds in the account, takes its kept answer with it.
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, DB_UNREAD, getToken, onSignInEnd, remembered, tokenId } from "./api";
import { BACK_EVENT, backsSoFar, keptShown, refusalOver, REFRESH_EVENT } from "./net";
import { keepDel, keepDelIf, keepGet, keepKey, keepSet, type Kept } from "./keep";
import type { BookFull, BookRow, CashRate, ConsentState, FormFacts, OrderEvent, OrderRow, Refusal, Base, Kind, StartId } from "./pf/types.ts";
import type { Side, SizeOut } from "./pf/size.ts";
import type { FillFrom, Venue } from "./pf/calendar.ts";
import type { AdtvAnswer } from "./pf/adtv.ts";
import type { SizeLimits } from "./pf/checks.ts";
import type { Lim } from "./limit";
import { NOT_YET } from "./pf/words.ts";

/** A refusal or a failure, with what the page needs to say it: 0 no connection, 401 signed out, 404 no such
 *  portfolio, 409 the statement is asked first, 400 the server's words (and the fields it refuses). */
export class PfError extends Error {
  status: number; refusals: Refusal[] | null; consent: ConsentState | null;
  /** a create refused because an earlier press of the same form already made a book: that book */
  made: { id: string; name: string } | null;
  /** an order refused because an earlier press of the same ticket already placed one (P-2.2): that order */
  placed: OrderRow | null;
  constructor(status: number, message: string, body?: unknown) {
    super(message);
    const b = (body ?? {}) as { refusals?: Refusal[]; consent?: ConsentState; made?: { id?: unknown; name?: unknown }; placed?: { order?: OrderRow } };
    this.placed = b.placed?.order && typeof b.placed.order.qty === "number" ? b.placed.order : null;
    this.status = status; this.refusals = Array.isArray(b.refusals) ? b.refusals : null; this.consent = b.consent ?? null;
    this.made = b.made && typeof b.made.id === "string" && typeof b.made.name === "string" ? { id: b.made.id, name: b.made.name } : null;
  }
}
type Query = Record<string, string>;
// The local copy's stand-in store (lib/mockPf.ts) is asked for on demand behind a condition a build folds to false
// (as lib/useApi.ts's DEV_MOCK, written out here: a build does not fold a constant of another file), so no build
// carries that file or any of its stand-in rows, with the page's switch on or off.
const MOCK = import.meta.env.DEV && import.meta.env.VITE_DEV_MOCK === "1";

/** The account this page is signed in as, as the device's own stores name it: the id inside the sign-in token (in the
 *  local copy, which of its two stand-in accounts the page is set to). Null without a sign-in. What a screen keeps for
 *  an account (a form's draft, a last answer) carries this, and is never handed to another. */
export function accountId(): string | null {
  if (MOCK) { let n = ""; try { n = localStorage.getItem("om_mock_pf_account") ?? ""; } catch { /* storage blocked */ } return `stand-in account ${n === "2" ? 2 : 1}`; }
  return tokenId(getToken());
}

// ---- the last answers, for a lost connection ----
// In memory for a sign-in that is not to be remembered; on the device (lib/keep.ts) for one that is.
const inTab = new Map<string, Kept<unknown>>();
onSignInEnd(() => inTab.clear());
function hold(key: string, data: unknown): void { if (remembered()) keepSet(key, data); else inTab.set(key, { at: Date.now(), data }); }
async function held<T>(key: string): Promise<Kept<T> | null> { return (inTab.get(key) as Kept<T> | undefined) ?? (remembered() ? await keepGet<T>(key) : null); }
function drop(key: string): void { inTab.delete(key); keepDel(key); }
/** The books this page has seen gone (deleted here, or answered 404: forgetBook), each for its account, until it answers
 *  a read asked after it went. A list of books that lands with the row of one was read by the server before the book
 *  went: it is drawn, as any answer is, and not kept, in memory or on the device, so that the kept list never counts the
 *  deleted book. Its answer asked with the book's at their turn, landing after the book's 404, was kept with its row
 *  until the list's next turn, five refreshes on, the deleted book then drawn in an offline ALL PORTFOLIOS: the 404
 *  forgets the book once (PF-R2's `forgot`), and so judged the list kept before it, not one landing after (FOLLOW-2, 23
 *  Dec 2026; FOLLOW-1's second closing check, on main too); so was the book's page's list, read before a DELETE made here
 *  and landing after it, over ALL PORTFOLIOS' own read without the book (FOLLOW-2's review). Not stripped of the row: the
 *  list's open count is the server's, and the copy kept is an answer as sent.
 *  Each book is held with the number of the last read asked when it went (`asks`: useRead numbers its reads as it asks
 *  them). The book's own answer to a read asked by then was read by the server before the book went too: it is drawn
 *  and not kept, nor is its orders', and it says nothing of the book being back (FOLLOW-2's review, 23 Dec 2026: as
 *  first written, any answer of the book took it out of `gone`, so that with the book's turn on its way as DELETE was
 *  pressed here, the book's answer landing after DELETE's and then the list's, that list was kept with the deleted
 *  book's row; and, on main too, the book's answer was kept under the key forgetBook had just dropped, and offline the
 *  deleted book's own page was drawn from it). */
const gone = new Map<string, number>();   // `${account}|${book's id}` -> the number of the last read asked when it went
let asks = 0;                             // useRead's reads, numbered as each is asked
const namesGone = (who: string | null, l: ListAnswer): boolean => gone.size > 0 && Array.isArray(l?.rows) && l.rows.some((r) => gone.has(`${who}|${r?.id}`));
/** A book is gone (deleted here, or no longer found in the account): its last answer and its orders' go from memory and
 *  from the device, and so does the form's (as on main), and the list's where it has the book's row. A list that does
 *  not name it stays: the list's answer at the book's turn, already without it, that landed just before the book's 404
 *  went with the rest, and the device had no list until the list's next turn, five refreshes on (FOLLOW-1, 23 Dec
 *  2026; the review of PF-R's fix). The form's facts hold no ids: rules that kept a form's copy, by the book's name or
 *  by its fit with the list kept, each kept a stale one in some order of answers or clocks, the deleted book then
 *  counted open (FOLLOW-1's review, re-check and closing check). Memory is judged at once; the device in its own
 *  transaction (lib/keep.ts keepDelIf). The book is then one this page has seen gone (`gone`, below). */
function forgetBook(id: string): void {
  const who = accountId(), lk = keepKey(who, "pf_list", {});
  gone.set(`${who}|${id}`, asks);
  const hasBook = (l: ListAnswer | null | undefined): boolean => !Array.isArray(l?.rows) || l!.rows.some((r) => r?.id === id);
  drop(keepKey(who, "pf_get", { id })); drop(keepKey(who, "pf_orders", { id })); drop(keepKey(who, "pf_form", {}));
  const ml = inTab.get(lk) as Kept<ListAnswer> | undefined;
  if (ml && hasBook(ml.data)) inTab.delete(lk);
  void keepDelIf<ListAnswer>(lk, hasBook);
}
async function call<T>(action: string, query?: Query, body?: Record<string, unknown>): Promise<T> {
  if (MOCK) {
    const { mockPf } = await import("./mockPf");
    const r = await mockPf(action, body ? "POST" : "GET", query ?? {}, body ?? {});
    if (r.status !== 200) throw new PfError(r.status, (r.body as { error?: string }).error ?? `HTTP ${r.status}`, r.body);
    return r.body as T;
  }
  try { return await api<T>(action, query, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : undefined); }
  catch (e) { if (e instanceof ApiError) throw new PfError(e.status, e.message, e.body); throw new PfError(0, e instanceof Error ? e.message : String(e)); }
}

export interface ListAnswer { rows: BookRow[]; cap: number; open: number }
/** `nextOpens`: when a change made now is in force for the book day running (EN-9), the session that opens it; a server
 *  of before 22 Nov 2026 sends none. */
export interface BookAnswer { book: BookFull; today: string; valuationDay: string; nextSession: string; nextOpens?: { venue: Venue; at: string } | null; nyDate: string; rates: Record<Base, CashRate | null>; consent: ConsentState }
export const pfList = (): Promise<ListAnswer> => call("pf_list");
export const pfForm = (): Promise<FormFacts> => call("pf_form");
export const pfGet = (id: string): Promise<BookAnswer> => call("pf_get", { id });
export const pfCreate = (b: { requestId: string; start: string; name: string; values: Record<string, string> }): Promise<{ id: string }> => call("pf_create", undefined, b);
export const pfRename = (id: string, name: string): Promise<unknown> => call("pf_rename", undefined, { id, name });
export const pfSettingSet = (id: string, key: string, value: string, reason: string): Promise<{ effective: string }> => call("pf_setting_set", undefined, { id, key, value, reason });
export const pfTargetsSet = (id: string, x: string, vol: string): Promise<{ forYear: number }> => call("pf_targets_set", undefined, { id, x, vol });
export const pfNoteAdd = (id: string, body: string): Promise<unknown> => call("pf_note_add", undefined, { id, body });
export const pfNoteRemove = (id: string, note: number): Promise<unknown> => call("pf_note_remove", undefined, { id, note });
export const pfDelete = (id: string, name: string): Promise<unknown> => call("pf_delete", undefined, { id, name }).then((r) => { forgetBook(id); return r; });
export const consentAgree = (version: number): Promise<ConsentState> => call("consent_agree", undefined, { version });
/** The order ticket's read (P-2.1): the name's latest print with its time, age and source, USD/JPY where the currencies
 *  differ, the book's capital and the sides its position allows. It places nothing. A server of before 23 Nov 2026 has
 *  no such route: it answers 400 "unknown action". */
export interface TicketAnswer {
  book: { id: string; name: string; base: Base; kind: Kind; start: StartId; capital: number };
  /** `orders`: the server takes orders (P-2.2): the ticket then draws SEND; a server of before 24 Nov 2026 sends none,
   *  and the ticket is drawn as that server knows it, with its own `note` under it */
  symbol: string; position: number; sides: Side[]; note: string; orders?: boolean; asked: string;
  /** `market`: the market now by the Monitor's session table (a server of before 23 Nov 2026 15:00 UTC sends none) */
  instrument: { name: string | null; exchange: string | null; venue: Venue; ccy: Base; lot: number; market?: "open" | "break" | "closed" | "holiday" } | null;
  refusal: string | null;
  /** `lim` (L-6): the print's daily limit, sent only while a Tokyo print is at it; a server of before sends none */
  print: { price: number; at: string; source: string; ageMin: number; tooOld: boolean; why: string | null; lim?: Lim } | null;
  fx: { rate: number; at: string; source: string } | null;
  sized: SizeOut | null;
  /** when an order sent now can start to fill (P-2.3a): the venue now and the sentence the ticket shows; a server of
   *  before 30 Nov 2026 sends none, and the ticket says that the line is not on the server yet */
  fill?: FillFrom | null;
  /** the name's average daily volume and the bounds of an order's own participation rate (P-2.4a): a server of before
   *  sends neither, and the ticket then says that the average is not on the server yet and offers no rate */
  adtv?: AdtvAnswer; rate?: { min: number; max: number; def: number };
  /** the book's two limits on an order's size with its other working orders in the name (P-2.5 F3, PM A's A5), for the
   *  ticket to work the blocks of what is typed (lib/pf/checks.ts); and the blocks of the size asked. A server of before
   *  sends neither: the ticket then draws no block, and SEND is refused by the server where one holds */
  limits?: SizeLimits & { working: number }; blocks?: string[];
}
export const pfTicket = (id: string, s: string): Promise<TicketAnswer> => call("pf_ticket", { id, s });
/** Whether a failure is a server of before the ticket (no pf_ticket route), or of before orders (no pf_orders). */
export const noTicketRoute = (e: unknown): boolean => e instanceof PfError && e.status === 400 && /unknown action/i.test(e.message);
// ---- orders (P-2.2): SEND, the book's orders, one order with what happened to it, Cancel ----
/** `markets` (P-2.3a): for each venue with a working order in the answer, the venue now and when such an order can start
 *  to fill, as the ticket would say it; a server of before 30 Nov 2026 sends none (a working order then reads "working"). */
export type Markets = Partial<Record<Venue, FillFrom>>;
export interface OrdersAnswer { orders: OrderRow[]; max: number; asked: string; markets?: Markets }
export interface OrderAnswer { order: OrderRow; events: OrderEvent[]; markets?: Markets }
/** The sentence a working order's market has for it while it waits: none in a session, none once the moment it names
 *  has come (the next read says what holds then), none from a server of before. */
export const waitsFor = (o: OrderRow, markets: Markets | undefined): string | null => { const m = markets?.[o.venue]; return o.state === "working" && m && !m.now && !(m.at && Date.now() >= Date.parse(m.at)) ? m.words : null; };
/** `requestId`: the ticket's own, kept until its order is accepted, so that a second press or a retry places one order. */
export const pfOrderPlace = (b: { id: string; requestId: string; symbol: string; side: Side; by: string; value: number | null; rate?: number }): Promise<{ order: OrderRow; markets?: Markets }> => call("pf_order", undefined, b);
export const pfOrderCancel = (id: string, order: number): Promise<{ order: OrderRow }> => call("pf_order_cancel", undefined, { id, order });

/** The server's words as part of a sentence of the page's: without the full stop they may end in. */
export const serverWords = (e: unknown): string => (e instanceof Error ? e.message : String(e)).trim().replace(/\.+$/, "");
/** A 404 that is the server's own sentence for its paper switch off ("Paper portfolios are not available yet."), not
 *  "no such portfolio in your account". */
export const switchedOff = (e: unknown): boolean => e instanceof PfError && e.status === 404 && serverWords(e) === NOT_YET.replace(/\.+$/, "");
/** What a failed write says, in the page's words: offline, signed out, or the server's own sentence. */
export function failureWords(e: unknown, what: { offline: string; signedOut: string; refused: (words: string) => string }): string {
  const s = e instanceof PfError ? e.status : -1;
  return s === 0 ? what.offline : s === 401 ? what.signedOut : what.refused(serverWords(e));
}

export interface Read<T> { data: T | null; error: PfError | null; loading: boolean; keptAt: number | null; reload: () => void }
/** One of the five reads, asked when the screen opens, again whenever `tick` changes and after `reload()`. The last
 *  answer stays on screen while the next is on its way; without a connection, what this device last read (not of one
 *  order's own page, which needs the server, NET-5). */
export function useRead<T>(action: "pf_list" | "pf_form" | "pf_get" | "pf_orders" | "pf_order", query: Query | null, tick: number | string): Read<T> {
  const [s, set] = useState<{ data: T | null; error: PfError | null; loading: boolean; keptAt: number | null }>({ data: null, error: null, loading: query != null, keptAt: null });
  // PF-R1 (22 Dec 2026): when the answer on screen arrived (Date.now() as it lands), for the bar where the server then
  // refuses to read it again (below); a kept copy on screen has its own time, `keptAt`
  const [gotAt, setGotAt] = useState<number | null>(null);
  const [again, setAgain] = useState(0), key = query ? JSON.stringify(query) : null, last = useRef<string | null>(null);
  // NET-3 (21 Dec 2026): as a panel of the other tabs (lib/useApi.ts, NET-2): a read that got no answer asks again when the
  // connection comes back (BACK_EVENT, lib/net.ts), not at its own turn (the list and a book every five refreshes), and its
  // kept copy goes with its part of the bar. Until then it had no such path. `none`: the last read got no answer, set as
  // it fails (the kept copy is read after it); a read on its way is not asked again (`onItsWay`: its answer is coming);
  // `askedAgain`: the next read is the ask again below, which does not ask again.
  // PF-R2 (22 Dec 2026): a read the server refused (it answered with an error, not a sign-in that ended) asks again as a
  // panel of the other tabs does (lib/useApi.ts, BR-1 and NET-2b): at each of the app's refreshes (REFRESH_EVENT), and at a
  // BACK_EVENT whose count did not move (refusalOver's: another part the server refused is answered), never at the
  // connection's return (the count moved: it says nothing of a refusal), and never while a read is on its way. Until then a
  // refusal waited for RETRY or its turn (the list, a book and the form every five refreshes), and its "Not updated" line
  // and its part of the bar stood up to four refreshes after the server served again. `refusedLast`: the last read was
  // refused, set as it is; `backsSeen`: the connection's returns at the last BACK_EVENT, or when the read began to listen.
  // An answer after a refusal says that the server serves again: the other parts it refused ask again (refusalOver), as a
  // panel's answer does
  const none = useRef(false), onItsWay = useRef(false), askedAgain = useRef(false), refusedLast = useRef(false), backsSeen = useRef(0);
  // (`forgot`: the book this read has forgotten at a 404, until the book answers: a 404 asked again at each refresh (PF-R2)
  // forgets it once, not again each minute, which dropped the list of books' and the form's copies written since: PF-R's review)
  const forgot = useRef<string | null>(null);
  useEffect(() => { backsSeen.current = backsSoFar(); const f = () => { const conn = backsSoFar() !== backsSeen.current; backsSeen.current = backsSoFar(); if (!onItsWay.current && (none.current || (refusedLast.current && !conn))) setAgain((n) => n + 1); }; window.addEventListener(BACK_EVENT, f); return () => window.removeEventListener(BACK_EVENT, f); }, []);
  useEffect(() => { const f = () => { if (refusedLast.current && !onItsWay.current) setAgain((n) => n + 1); }; window.addEventListener(REFRESH_EVENT, f); return () => window.removeEventListener(REFRESH_EVENT, f); }, []);
  useEffect(() => {
    const retry = askedAgain.current; askedAgain.current = false;   // NET-3: this read is the ask again below
    // NET-5: a read whose query goes (one order's page closed, the only read that is ever asked for none) forgets its
    // answer: opened again, the order is read afresh, "loading…" meanwhile, and with no answer says so, not the last answer
    // of its earlier opening with nothing to say how old it is
    if (key == null) { last.current = null; none.current = false; refusedLast.current = false; set((x) => (x.data == null && x.error == null && !x.loading ? x : { data: null, error: null, loading: false, keptAt: null })); return; }
    let alive = true;
    // an answer is kept for the sign-in it was asked with: one that arrives after a sign-out is not written back
    // NET-5: one order's own page (components/pf/Orders.tsx, its reads followed to the connection's return as these are) is
    // not kept on the device: "Offline: an order's page needs the server", as before, and nothing of a deleted book's
    // orders is left behind under keys forgetBook cannot name
    const asked = getToken(), q = JSON.parse(key) as Query, kk = MOCK || action === "pf_order" ? null : keepKey(tokenId(asked), action, q);
    if (last.current !== `${action}|${key}`) { last.current = `${action}|${key}`; set({ data: null, error: null, loading: true, keptAt: null }); }   // another book: not the last one's rows
    const backs = backsSoFar();   // NET-3: how many times the connection had come back when this was asked
    onItsWay.current = true;
    // (FOLLOW-2's review: this read's number, and the book it reads, `gone`'s key, for the book's answer and its orders')
    const n = ++asks, its = (action === "pf_get" || action === "pf_orders") && typeof q.id === "string" ? `${tokenId(asked)}|${q.id}` : null;
    call<T>(action, q)
      .then((d) => {
        forgot.current = null;
        const went = its == null ? undefined : gone.get(its), before = went != null && n <= went;   // (asked before the book went)
        if (action === "pf_get" && went != null && !before) gone.delete(its!);   // (the book answers a read asked after it went: FOLLOW-2's `gone`)
        if (alive) { const was = refusedLast.current; onItsWay.current = false; none.current = false; refusedLast.current = false; set({ data: d, error: null, loading: false, keptAt: null }); setGotAt(Date.now()); if (was) refusalOver(); }
        if (kk && getToken() === asked && !before && !(action === "pf_list" && namesGone(tokenId(asked), d as ListAnswer))) hold(kk, d);
      })
      .catch(async (e: unknown) => {
        const err = e instanceof PfError ? e : new PfError(0, String(e));
        // NET-3: no answer, and the connection came back while this read was on its way: its BACK_EVENT found it on its way
        // and asked nothing, so it asks again now, once (as lib/useApi.ts); `onItsWay` stays set until that read is made.
        // Meanwhile what this device last read goes on screen where nothing is there yet, as it did before (the review of
        // NET-3: a first read showed "loading…" for as long as the ask again was out, on a link where that can be a minute)
        if (alive && err.status === 0 && !retry && backsSoFar() !== backs) {
          const kept = kk ? await held<T>(kk) : null;
          if (!alive) return;   // another read has begun meanwhile (another book, the next turn, RETRY): it asks for itself
          if (kept) set((x) => (x.data != null ? x : { data: kept.data, error: null, loading: false, keptAt: kept.at }));
          askedAgain.current = true; setAgain((n) => n + 1); return;
        }
        if (alive) { onItsWay.current = false; none.current = err.status === 0; refusedLast.current = err.status !== 0 && err.status !== 401; }   // (PF-R2)
        // no longer a book of this account; not when the server's paper switch is off (its own sentence): the book and
        // what this device keeps of it stay (DC-3 of the second review of P-1)
        if (kk && err.status === 404 && action === "pf_get" && !switchedOff(err) && getToken() === asked && typeof q.id === "string" && forgot.current !== q.id) { forgot.current = q.id; forgetBook(q.id); }
        const kept = kk && err.status === 0 ? await held<T>(kk) : null;
        // (one order's own page keeps no answer through a failure, as before NET-5, where it was read once: it says it needs
        // the server, or that the server refused the read, until a read gets through. An answer held through a failure had
        // no kept copy to date it, and came back WORKING after a cancel the server had made, with a live CANCEL; the
        // re-check of NET-5's review and its last checks, readers-B3 and orders-outdated-click-time)
        // (an answer that goes takes its kept time with it: the list, shown from this device's copy and then answered 404,
        // the server's paper switch off, kept the time with no rows, and its page said "loading…" for as long as it stood,
        // where its reader speaks for a read with nothing kept: the final review of STALE-1)
        if (alive) set((x) => { const drop = err.status === 404 || action === "pf_order"; return kept ? { data: kept.data, error: err, loading: false, keptAt: kept.at } : { data: drop ? null : x.data, error: err, loading: false, keptAt: drop ? null : x.keptAt }; });
      });
    return () => { alive = false; onItsWay.current = false; };
  }, [action, key, tick, again]);
  const reload = useCallback(() => setAgain((n) => n + 1), []);
  // a kept copy on screen is the bar's kept data, with its time (the second review of NC-1: until then the bar gave the
  // server's last answer to another screen, newer than the book shown)
  // A kept copy the server then refused to read again (it answered with an error) says so, as lib/useApi.ts's panels do
  // (DB-R2b), not "Slow connection" (the review of STALE-1: the bar said so over a server answering)
  const id = useRef(Symbol("pf-read"));
  const why = s.error && s.error.status !== 0 && s.error.status !== 401 ? (s.error.message === DB_UNREAD ? "db" : "server") : "slow";
  // PF-R1 (22 Dec 2026): so does a fresh answer whose next read the server refused, with the time it arrived, as a panel's
  // (useApi's DB-R2b: the kept time, else the answer's where refused); until then the bar said nothing of it, and the book,
  // the list of books, the form and ORDERS kept figures the server had not refreshed with nothing in the bar
  const keptOn = s.data == null ? null : s.keptAt ?? (why !== "slow" ? gotAt : null);
  useEffect(() => { keptShown(id.current, keptOn, why); const me = id.current; return () => keptShown(me, null); }, [keptOn, why]);
  // the drawing just after another book or order is asked for, before its ask is made, holds the last one's state: it
  // reads "loading", never the last one's error under the new one's name (NET-5's review, readers-3; useApi's `of`, ERR-1).
  // The ask then empties the state for the new one, so the next drawing agrees
  const stale = key != null && last.current !== `${action}|${key}`;
  return { ...s, ...(stale ? { error: null, loading: true } : {}), reload };
}
