// The LIMIT UP / LIMIT DOWN chip on the page (slice L-3 of C/limit-chip-plan.md, 24 Nov 2026; the owner's cards of 24
// Nov: "Yes, that", and English on the chip with ストップ高 / ストップ安 in its card). The server works out the state of each
// Tokyo row from the print the row shows (supabase/functions/_shared/rules/limitrow.ts, L-2): a row carries `lim` only
// while that print is at its daily limit, the stock page `limits` for a placed name every day. The page draws them and
// works out nothing of its own but the words, and "since" on the stock page from its own one-minute bars.
//
// The switch (limitChip). LIMIT_CHIP_FOR_EVERYONE is false on the live site, as the Home Screen app's frame is
// (lib/scroller.ts FRAME_FOR_EVERYONE): the chip, the stock page's "Daily limits" line and Help's paragraph are drawn
// only for an account in the server's preview list (lib/paper.ts: the API's `me`, `paperPreview`; the repository secret
// PF_PREVIEW_EMAILS, the owner's), and everyone else sees the page as before. The local copy and the checks' development
// servers draw them only with `om_limit` = "1" in the browser's storage (it also puts the local copy's stand-in limit day
// in, lib/mock.ts), or when started with VITE_DEV_LIMIT=1, so that no other check changes. To turn it on for everyone, once the PMs have accepted it, a
// five-lens review has read what it shows and the owner has said yes (slice L-S): LIMIT_CHIP_FOR_EVERYONE = true.
import { usePreviewAccount } from "./paper";
import { EQUAL_YEN, LIMIT_SOURCE, prevSession, tseDay, type LimitWhy } from "./rules/pricelimit";
import { fmtNum, stockDecimals } from "./fmt";
import { haveHolidays, holidaysNow } from "./sessions";
import { fmtDate, fmtDayMon, fmtStamp, fmtWhen, SGT } from "./time";

export const LIMIT_CHIP_FOR_EVERYONE = false;

/** The local copy's switch (development servers only): `om_limit` = "1" in this browser's storage, "0" off; without it,
 *  on where the development server was started with VITE_DEV_LIMIT=1 (so that the other browser checks can be run with
 *  the switch on, unchanged). */
export const devLimitOn = (): boolean => { try { const v = localStorage.getItem("om_limit"); return v === "1" || (v !== "0" && import.meta.env.VITE_DEV_LIMIT === "1"); } catch { return false; } };
/** Whether the chip and its lines are drawn: drawn again when the server's word on the preview list arrives. */
export function useLimitChip(): boolean {
  const preview = usePreviewAccount();
  return import.meta.env.DEV ? devLimitOn() : LIMIT_CHIP_FOR_EVERYONE || preview;
}

/** A row's or the stock page's `lim` (limitrow.ts limOf): the print at its limit, its base and width, its time. */
export interface Lim { side: "up" | "down"; price: number; base: number; width: number; at: string; closed: boolean }
/** The stock page's `limits` (limitrow.ts stockLimitFields): the day's limits, or why they are not known (`why`). */
export interface Limits { upper: number | null; lower: number | null; base: number | null; baseDay: string | null; width: number | null; why: LimitWhy | null }

export const LIM_WORD = { up: "LIMIT UP", down: "LIMIT DOWN" } as const;
export const LIM_JA = { up: "ストップ高", down: "ストップ安" } as const;
/** A yen figure as a stock's price is written on every screen (lib/fmt.ts stockDecimals); a limit's width, which JPX
 *  sets in whole yen, without decimals. */
export const yen = (x: number): string => fmtNum(x, stockDecimals(x));
const width = (x: number): string => fmtNum(x, 0);
/** "10:12 SGT (11:12 JST)", with the day on another day than today in Singapore ("20 Nov 14:30 SGT (15:30 JST)"). */
export function bothZones(at: string): string {
  const sgt = fmtWhen(at), jst = fmtStamp(at, "Asia/Tokyo").replace(/^\d+ \w{3} /, "");
  return `${sgt} SGT (${jst})`;
}
/** Why the day's limits are not known, as KEY DATA and the card say it (pricelimit.ts LimitWhy). */
export const WHY_WORDS: Record<LimitWhy, string> = {
  "not-placed": "not a stock of the Monitor's Nikkei 225 or TOPIX lists",
  "no-print": "no trade of a Tokyo session to work them out for",
  "no-base": "the close they rest on, the session before's, is not booked",
  unconfirmed: "JPX's band for this base rests on one read of its page",
  "base-in-doubt": "the base may not be JPX's (the quote's previous close is not the booked one, or that session's last trade was before the closing auction or it had none)",
  "ex-day": "the month's second-to-last session, when dividends and splits go ex and JPX's base may take a dividend off",
  run: "two sessions in a row closed at a limit or without a trade, and the limit may be broadened",
  beyond: "a trade outside the limits worked out, so JPX's are not those today",
};
/** "since 10:12 SGT (11:12 JST)": the first one-minute bar from which every bar of the print's session up to the print
 *  closed at the limit (A §2.8), from the stock page's own intraday series; null where the bars do not show it: none of
 *  the print's session, or the last bar up to the print's minute off the limit. */
export function limSince(points: ReadonlyArray<{ t: number; v: number }> | null | undefined, lim: Lim): string | null {
  const at = Date.parse(lim.at) / 1000, day = tseDay(lim.at);
  const bars = (points ?? []).filter((p) => p.t <= at + 59 && tseDay(new Date(p.t * 1000)) === day);
  if (!bars.length || !(Math.abs(bars[bars.length - 1].v - lim.price) < EQUAL_YEN)) return null;
  let k = bars.length - 1;
  while (k > 0 && Math.abs(bars[k - 1].v - lim.price) < EQUAL_YEN) k--;
  return bothZones(new Date(bars[k].t * 1000).toISOString());
}
/** The session whose close a `lim` rests on: the TSE's session before the print's, which is the only base the rule gives a
 *  chip on (pricelimit.ts: no-base otherwise), from the holidays the page holds (the server's own rows of sessions_cal,
 *  through the health answer); null until they have come. A row's `lim` carries no day of its own (PM A's F1-1 of L-3). */
export function limBaseDay(lim: Lim): string | null {
  const hol = holidaysNow().TSE;
  return haveHolidays() && hol ? prevSession(tseDay(lim.at), hol) || null : null;
}
/** The chip's card, part by part (C/limit-chip-plan.md §1, in the designer's order): what it is, in Japanese too; the
 *  print and its time in both zones; "since" where the stock page's bars give it; the day's limits from their base and its
 *  close's date; the source; the delay; what is never shown. `baseDay`: the base's session where the answer gives it (the
 *  stock page); otherwise the session before the print's by the page's calendar, or, before the calendar has come, named
 *  as that (WATCHLIST's rows, and the lists' of L-4). */
export function limCard(lim: Lim, o: { baseDay?: string | null; since?: string | null; delayMin?: number } = {}): string[] {
  const word = LIM_WORD[lim.side], ja = LIM_JA[lim.side], lower = lim.base > lim.width ? yen(lim.base - lim.width) : "–";   // a base of 30 yen or less has none known
  const day = tseDay(lim.at), baseDay = o.baseDay ?? limBaseDay(lim);
  return [
    lim.closed ? `closed at ${word} (${ja}) · ${fmtDayMon(day)}` : `${word} (${ja})`,
    `last ${yen(lim.price)} JPY at ${bothZones(lim.at)} is the day's ${lim.side === "up" ? "upper" : "lower"} limit`,
    ...(o.since ? [`since ${o.since}`] : []),
    `daily limits ${lower}–${yen(lim.base + lim.width)}: base ${yen(lim.base)} (${baseDay ? `close of ${fmtDayMon(baseDay)}` : `close of the session before ${fmtDayMon(day)}`}) ± ${width(lim.width)}`,
    LIMIT_SOURCE.replace(/ \(page of [^)]*\)/, ""),
    `Yahoo Finance, about ${o.delayMin ?? 20} min late: it may have left the limit since`,
    "a bid at the limit with no trade is not shown",
  ];
}
/** KEY DATA's line, every day for a placed name: "2,487–3,487 JPY" and "base 2,987 ± 500, close of 20 Nov", or "not known
 *  today" and why. */
export function limitsLine(l: Limits): { value: string; sub: string; known: boolean } {
  if (l.why !== null || l.upper === null || l.base === null || l.width === null) return { value: "not known today", sub: WHY_WORDS[l.why ?? "no-base"], known: false };
  return { value: `${l.lower === null ? "–" : yen(l.lower)}–${yen(l.upper)} JPY`, sub: `base ${yen(l.base)} ± ${width(l.width)}${l.baseDay ? `, close of ${fmtDate(l.baseDay, SGT).replace(/ \d{4}$/, "")}` : ""}`, known: true };
}
