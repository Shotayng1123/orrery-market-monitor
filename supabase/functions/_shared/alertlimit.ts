// A stock alert at Tokyo's daily price limit (slice L-5 of C/limit-chip-plan.md; PM A's spec §4.1-4.2: no new alert kind,
// the stock alert says the limit, and one more notification per side). The scans (alerts.ts) keep, with a Tokyo stock's
// alert, the side and the price of the limit its session's extreme reached (`alerts.lim`, `alerts.lim_price`, migration
// 20261201000003), by the rule every screen runs on the name's row of constituent_stats (rules/limitrow.ts). The push
// (push.ts) offers such an alert once more per side (`alerts.pushed_lim`; pushrules.ts limReoffer). Pure: the rows, the
// moment and the holidays are handed in. Checked in sim/logic.test.ts ([BP]).
import { EQUAL_YEN } from "./rules/pricelimit.ts";
import { rowLimitState, type LimitCtx, type LimitPrint, type LimitStat } from "./rules/limitrow.ts";

/** The server's switch (BRIEF rule 3): the limit's words in a stock alert's message, and the one more notification at
 *  the first print at the limit. false on the live site: every message and every notification is as before. The alert's
 *  `lim` and `lim_price` are kept either way; the page draws them only behind its own switch (web/src/lib/limit.ts,
 *  the preview list). It goes on with the page's switch in slice L-S, after the PMs, a five-lens review and the owner's
 *  yes. */
export const LIMIT_ALERTS = false;

export type LimSide = "up" | "down";
/** An alert's limit: the side its session's extreme reached, and that limit's price in yen. */
export interface AlertLim { lim: LimSide; lim_price: number }
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Whether a stock alert's own extreme (the largest move of its session: a one-minute bar's close, the quote's day low or
 *  high, or the official close; `p`, with that print's time and the day's range where held) is at its session's daily
 *  limit on the move's side, by the rule of every screen (rowLimitState, on the name's row `s`): null where it is not,
 *  or where the limit cannot be known (a name not placed, a base in doubt, an ex-day, a run, a trade beyond: the rule's
 *  `why`). Misses are allowed, a false LIMIT never. */
export function alertLimOf(s: LimitStat | null | undefined, symbol: string, p: LimitPrint, pct: number, c: LimitCtx): AlertLim | null {
  const st = rowLimitState(s, symbol, p, c);
  if (st.why !== null || st.side === null || (st.side === "down") !== (pct < 0)) return null;
  const at = st.side === "up" ? st.upper : st.lower;
  return at === null ? null : { lim: st.side, lim_price: r1(at) };
}
/** An alert keeps its limit for the session once its extreme reached it (the plan's §5.8): the alert records its
 *  session's extreme, as its figure does, and the rows' chips give the state now. Where the rule cannot be read again
 *  (`found` null) and the extreme is still the stored limit's price, the stored limit stands; an extreme beyond it (a
 *  limit broadened) drops it. */
export function keptLim(found: AlertLim | null, old: { lim?: string | null; lim_price?: number | null } | undefined, price: number): AlertLim | null {
  if (found) return found;
  return old && (old.lim === "up" || old.lim === "down") && old.lim_price != null && Math.abs(price - old.lim_price) < EQUAL_YEN ? { lim: old.lim, lim_price: old.lim_price } : null;
}
/** " · LIMIT DOWN 1,234": what a stock alert's message says of its limit (PM A's §4.1). */
export const limitWords = (l: AlertLim): string => ` · LIMIT ${l.lim === "up" ? "UP" : "DOWN"} ${l.lim_price.toLocaleString("en-US", { maximumFractionDigits: 1 })}`;
/** The message with the limit's words, only with the switch on (`on`): off, the message is the one of before. */
export const limMsg = (msg: string, l: AlertLim | null, on: boolean): string => (on && l ? msg + limitWords(l) : msg);
