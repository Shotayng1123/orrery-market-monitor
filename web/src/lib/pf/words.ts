// COPY of supabase/functions/_shared/pf/words.ts: edit that file, then run `node tools/sync-pf.cjs` from web/.
// The paper portfolio's refusals that the store itself makes (P-1), in the words the page shows. The database raises
// the same sentences (supabase/migrations/20261121000001_pf_store.sql); sim/sql/pf.test.cjs compares the two.
import { WINDOW_OPENS } from "./calendar.ts";
export const NOT_YET = "Paper portfolios are not available yet.";
export const NO_SUCH = "No such paper portfolio in your account.";
export const NEEDS_STATEMENT = "the statement is not agreed";
export const OLD_VERSION = "this is not the statement's current version";
export const NAME_TAKEN = "you already have an open portfolio with this name";
export const NOT_ITS_NAME = "that is not this portfolio's name";
export const FIXED_SETTING = "this setting is fixed at creation";
export const TOGETHER = "the targets are re-set together, in their window";
export const FIXED_TARGETS = "the targets are fixed under \"since the start\"";
export const WINDOW_CLOSED = `the targets can be re-set from ${WINDOW_OPENS}, to the January reset`;
/** The database's own refusal for the same (20261121000001_pf_store.sql, pf_targets_set), as applied on 22 Nov 2026: a
 *  second guard behind the route's, which answers first with WINDOW_CLOSED. Its words change with a migration that may
 *  replace a function owned by monitor_account on the hosted database (C/backlog.md, B.0.2). */
export const STORE_WINDOW_CLOSED = "the targets can be re-set from 1 Dec to the January reset";
export const NEVER_BACK = "a change is in force from the next session, never backwards";
export const REASON_SHORT = "give a reason of at least 10 characters: it is kept in the history";
export const REASON_LONG = "500 characters at most";
export const NOTE_LONG = "2,000 characters at most";
export const NO_NOTE = "no such note";
// What a portfolio may hold (the second review of P-1, SQ-4 and RT-7). Every row is kept, so a full history refuses the
// next entry in these words; nothing is ever dropped to make room. pf_get returns a portfolio whole, so these bound
// one answer too. The numbers are the engineer's, for the PMs to accept (C/portfolio-plan.md §0.7).
export const NOTES_MAX = 500, CHANGES_MAX = 500, RENAMES_MAX = 50, RESETS_MAX = 20;
export const NOTES_FULL = "this portfolio holds 500 notes, the most one may hold: every note is kept (a removed one keeps its line), so no further note can be saved";
/** From 450 notes, under the box (PM B's answer on R-50, 22 Nov 2026: "50 notes left: every note is kept"), until the
 *  notes are read in pages and the cap is raised (PM A asks 5,000, PM B 2,500: the plan's §0.13). Null before. */
export const notesLeftLine = (held: number): string | null => { const left = Math.max(0, NOTES_MAX - held); return left > 50 ? null : `${left} note${left === 1 ? "" : "s"} left: every note is kept`; };
export const CHANGES_FULL = "this portfolio's history holds 500 changes of its limits and assumptions, the most one may hold: every change is kept, so no further change can be saved";
export const RENAMES_FULL = "this portfolio has been renamed 50 times, the most one may be: every name is kept in its history, so it keeps the name it has";
export const resetsFull = (year: number): string => `the targets for ${year} have been entered 20 times, the most a year may hold: every entry is kept, and the last one stands`;
/** A create whose request id has made a book already, with other settings than these (RT-4): nothing new is made. */
export const madeBefore = (name: string): string => `an earlier press of this form created "${name}", with other settings: nothing new was created`;
/** A change whose session cannot be named: the holiday rows end before it, or could not be read (EN-15). */
export const calendarPast = (year: string): string => `the holiday calendar is not held for ${year}, so the session a change is in force from cannot be named`;
export const CALENDAR_UNREAD = "the holiday calendar could not be read, so the session a change is in force from cannot be named";
/** The status a store's refusal travels with: a portfolio that is not the account's is not found; a missing
 *  agreement asks for the statement; the rest are the asker's to put right. */
export const refusalStatus = (message: string): number => (message === NO_SUCH || message === NO_ORDER ? 404 : message === NEEDS_STATEMENT ? 409 : 400);
/** The order ticket's line while it only sizes (P-2.1, 23 Nov 2026): placing an order is the next step's. */
export const TICKET_NOTE = "Placing orders comes next: for now the ticket works out an order's size and places nothing.";
/** The ticket's words when the server has no pf_ticket yet (a page newer than its server). */
export const TICKET_NOT_ON_SERVER = "The order ticket is not on the Monitor's server yet: it comes with the server's next update.";
// ---- orders (P-2.2, 24 Nov 2026) ----
// TICKET_NOTE above stays the server's `note`: a page of before P-2.2 shows it under a ticket that has no SEND, and for
// that page it is true. The page of now reads `orders: true` in the ticket's answer and writes its own line under SEND.
export const SEND_NOTE = "Nothing fills yet: an order sent here is working until it is cancelled; fills come with a later step.";
export const ORDERS_NOTE = "Nothing fills yet: a working order waits until it is cancelled. Fills on the market's own one-minute bars come with a later step.";
/** ORDERS' words when the server has no orders yet (a page newer than its server). */
export const ORDERS_NOT_ON_SERVER = "Orders are not on the Monitor's server yet: they come with the server's next update.";
export const NO_ORDER = "No such order in this portfolio.";
export const NO_REQUEST = "the ticket sent no request id";
export const BOOK_NOT_OPEN = "this portfolio is not open: it takes no orders";
export const LESS_THAN_A_LOT = "Less than one lot: nothing would be placed.";
/** An order is accepted on the latest print, kept with its time and source: with none read there is nothing to keep. */
export const noPrint = (symbol: string): string => `No price has been read for ${symbol}: an order is accepted on one.`;
/** A ticket's request id that has placed an order already, sent again with another order (the first answer was lost
 *  and the ticket changed since): nothing new is placed, and the page is told what that id placed. */
export const placedBefore = (order: string): string => `an earlier press of this ticket placed ${order}: nothing new was placed`;
/** Every order is kept, and pf_orders returns a book's orders whole, so a book holds a bound of them until the log is
 *  read in pages (the engineer's number, for the PMs to accept, as R-50's). */
export const ORDERS_MAX = 500;
export const ORDERS_FULL = "this portfolio holds 500 orders, the most one may hold until its log is read in pages: every order is kept, so no further order can be placed";
// ---- when an order can start to fill (P-2.3a, 30 Nov 2026) ----
/** The ticket's words where its server sends no such line yet (a page newer than its server). */
export const FILL_NOT_ON_SERVER = "When an order can start to fill is not on the Monitor's server yet: it comes with the server's next update.";
/** What a route answers for anything that is not a store's refusal (P22-F2b): fixed words, never a thrown error's own
 *  message, which may carry what the page must not see (a request's address, a private table's name). */
export const SERVER_FAULT = "the Monitor's server met an error of its own and could not answer";
