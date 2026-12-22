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
/** Yahoo's own answer that it holds no chart for a symbol (a 404, "No data found", delisted, no result): an answer, not
 *  a failed read. The series route reads it as "unknown symbol", and the stock page as a name with no history (FAIL-1). */
export const noSuchChart = (e: unknown): boolean => /HTTP 404|No data found|delisted|no result/i.test(e instanceof Error ? e.message : String(e));
/** A failed request's words with its address and any crumb taken out, the rest kept (tick.ts's rule for the futures'
 *  note since B-27, for the notes the page shows with the feed's health). */
export function noAddress(s: string): string;
export function noAddress(s: string | null | undefined): string | null | undefined;
// (an address is taken out to the next space, whatever it holds: a ")" in what was asked, which encodeURIComponent leaves
// as it is, ended it there, and the rest of the address went to the log; FAIL-1's review. The marks that close the
// sentence around it, ")", ":" and the like, are kept)
export function noAddress(s: string | null | undefined): string | null | undefined { return s == null ? s : s.replace(/https?:\/\/\S+/g, (u) => "(address)" + (/[)\]:;,.]*$/.exec(u)?.[0] ?? "")).replace(/crumb=[^&\s)]+/gi, "crumb=…"); }
/** A Yahoo read on a page's path that failed: its cause in the log (no address, no crumb), SourceFailure to the caller. */
export const sourceFailed = (what: string) => (e: unknown): never => { console.log(`${what}:`, noAddress(e instanceof Error ? e.message : String(e))); throw new SourceFailure(e); };
/** A fault of the server's own, which the api answers with fixed words (SERVER_FAULT): the route, the fault's kind and
 *  where in the code it arose go to the log, never its message, which can hold a request's body or an account (the
 *  api's own file writes no log line for that reason, RT-10). Until ERR-1 its message was the answer, and nothing logged
 *  it; ERR-1 as first written left no trace of it anywhere (its review, SRV-2). */
export function faultLogged(action: string, e: unknown): void {
  const route = /^[a-z_]{1,40}$/.test(action) ? action : "(no action)";
  try {
    const name = e instanceof Error && typeof e.name === "string" && /^[A-Za-z]{1,40}$/.test(e.name) ? e.name : e instanceof Error ? "an error" : `a thrown ${typeof e}`;
    let at = "";
    if (e instanceof Error && typeof e.stack === "string" && typeof e.message === "string") {
      // the frames start after the head, "<name>: <message>", which can run over several lines: a line of the message is
      // never read as a frame (the re-check of ERR-1's review, SRV-R3); a frame's file is a file's name, nothing else
      for (const l of e.stack.split("\n").slice(e.message.split("\n").length)) {
        const m = /^\s*at (?:([\w$.<>\[\]]+(?: [\w$.<>\[\]]+)?) )?\(?(?:[^()\s]*\/)?([\w.-]+\.[cm]?[jt]sx?):(\d+):\d+\)?\s*$/.exec(l);
        if (m) { at = ` at ${m[1] ? m[1] + " " : ""}${m[2]}:${m[3]}`; break; }
      }
    }
    console.log(`api: ${route}: ${name}${at}`);
  } catch { console.log(`api: ${route}: a fault`); }   // (an error whose stack or name cannot be read: SRV-R2)
}

