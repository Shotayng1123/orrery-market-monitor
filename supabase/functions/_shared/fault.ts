// What the page is told when a route fails for a reason that is not its database's (ERR-1): no imports and no client,
// so sim/logic.test.ts reads it under Node, as paging.ts.

/** Words a route means the page to read, thrown where they arise: the api answers its message, as it is, with its
 *  status ("no quote for X", 404: a symbol Yahoo Finance does not know). */
export class PageError extends Error {
  readonly status: number; readonly words: string;
  constructor(status: number, words: string) { super(words); this.name = "PageError"; this.status = status; this.words = words; }
}
/** A read of Yahoo Finance that failed (its quote, its chart): its own words stay in `message`, for the log and for the
 *  series route's test of an unknown symbol, as DbFailure keeps the database's; the page is told SOURCE_UNREAD. */
export class SourceFailure extends Error {
  constructor(e: unknown) { super(e instanceof Error ? e.message : String(e)); this.name = "SourceFailure"; }
}
/** The page's words for it: fixed, never the request's (its address can carry the crumb). */
export const SOURCE_UNREAD = "Yahoo Finance could not be read";
/** A failed request's words with its address and any crumb taken out, the rest kept (tick.ts's rule for the futures'
 *  note since B-27, for the notes the page shows with the feed's health). */
export function noAddress(s: string): string;
export function noAddress(s: string | null | undefined): string | null | undefined;
export function noAddress(s: string | null | undefined): string | null | undefined { return s == null ? s : s.replace(/https?:\/\/[^\s)]+/g, "(address)").replace(/crumb=[^&\s)]+/gi, "crumb=…"); }
/** A Yahoo read on a page's path that failed: its cause in the log (no address, no crumb), SourceFailure to the caller. */
export const sourceFailed = (what: string) => (e: unknown): never => { console.log(`${what}:`, noAddress(e instanceof Error ? e.message : String(e))); throw new SourceFailure(e); };
