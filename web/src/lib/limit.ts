// The LIMIT UP / LIMIT DOWN chip on the page (slice L-3 of C/limit-chip-plan.md, 24 Nov 2026; the owner's cards of 24
// Nov: "Yes, that", and English on the chip with ストップ高 / ストップ安 in its card). The server works out the state of each
// Tokyo row from the print the row shows (supabase/functions/_shared/rules/limitrow.ts, L-2): a row carries `lim` only
// while that print is at its daily limit, the stock page `limits` for a placed name every day. The page draws the stock
// page's `lim`, as the chip in its head, with its base's session from `limits`, and works out nothing of its own but the
// words, and "since" from the page's own one-minute bars. KEY DATA's line of the day's limits and WATCHLIST's chip went
// back to the live site's form after a second B each (BRIEF rule 16; check/L3/reverify.md R-1 and R-2) and returned as
// slices of their own (L-3b; L-3c: WATCHLIST's rows draw their `lim`, components/LimitChip.tsx RowLimit, the base's
// session from the page's calendar, limBaseDay); so did the chip in the classic phone layout (check/L3/verify-ship2.md S2-1 and S2-2):
// the stock page draws it on a computer and in the phone layout, the Home Screen frame included. KEY DATA's line is back
// since L-3b (30 Nov 2026), behind the same switch, on every layout (limitsLine, components/LimitChip.tsx LimitsLabel),
// with the limits of the print's session, its day named where it is not today in Tokyo (limitsSession).
//
// The switch (limitChip). LIMIT_CHIP_FOR_EVERYONE is false on the live site, as the Home Screen app's frame was in its
// first week (lib/scroller.ts FRAME_FOR_EVERYONE, true since 30 Nov 2026): the chip, KEY DATA's line and Help's paragraph are drawn only
// for an account in the server's preview list (lib/paper.ts: the API's `me`, `paperPreview`; the repository secret
// PF_PREVIEW_EMAILS, the owner's), and everyone else sees the page as before. The local copy and the checks'
// development servers draw them only with `om_limit` = "1" in the browser's storage (it also puts the local copy's
// stand-in limit day in, lib/mock.ts), or when started with VITE_DEV_LIMIT=1, so that no other check changes. To turn
// it on for everyone, once the PMs have accepted it, a five-lens review has read what it shows and the owner has said
// yes (slice L-S): LIMIT_CHIP_FOR_EVERYONE = true.
import { usePreviewAccount } from "./paper";
import { EQUAL_YEN, LIMIT_SOURCE, prevSession, tseDay, type LimitWhy } from "./rules/pricelimit";
import { fmtNum, stockDecimals } from "./fmt";
import { PERSONAL_USE_TEXT } from "./labels";
import { haveHolidays, holidaysNow } from "./sessions";
import { fmtDayMon, fmtStamp, fmtWhen } from "./time";

export const LIMIT_CHIP_FOR_EVERYONE = false;

/** The local copy's switch (development servers only): `om_limit` = "1" in this browser's storage, "0" off; without it,
 *  on where the development server was started with VITE_DEV_LIMIT=1 (so that the other browser checks can be run with
 *  the switch on, unchanged). */
export const devLimitOn = (): boolean => { try { const v = localStorage.getItem("om_limit"); return v === "1" || (v !== "0" && import.meta.env.VITE_DEV_LIMIT === "1"); } catch { return false; } };
/** Whether the chip and Help's paragraph are drawn: drawn again when the server's word on the preview list arrives. */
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
/** JPX's credit as the chip's card and KEY DATA's line give it: the source line without the page's own date. */
export const LIMIT_CREDIT = LIMIT_SOURCE.replace(/ \(page of [^)]*\)/, "");
/** The day's limits and their base, in the words the chip's card and KEY DATA's line share (one place for both): the
 *  range, "2,487–3,487" ("–" for a lower limit not known: a base of 30 yen or less), and the base with its close's day
 *  and its width, "base 2,987 (close of 20 Nov) ± 500" (without the day: the close of the session before `printDay`). */
export function limitsRange(lower: number | null, upper: number): string { return `${lower === null ? "–" : yen(lower)}–${yen(upper)}`; }
export function limitsBase(base: number, w: number, baseDay: string | null | undefined, printDay?: string): string {
  return `base ${yen(base)} (${baseDay ? `close of ${fmtDayMon(baseDay)}` : `close of the session before ${printDay ? fmtDayMon(printDay) : "the print's"}`}) ± ${width(w)}`;
}
/** "10:12 SGT (11:12 JST)", with the day on another day than today in Singapore ("20 Nov 14:30 SGT (15:30 JST)"). */
export function bothZones(at: string): string {
  const sgt = fmtWhen(at), jst = fmtStamp(at, "Asia/Tokyo").replace(/^\d+ \w{3} /, "");
  return `${sgt} SGT (${jst})`;
}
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
/** The session whose close a list row's `lim` rests on (WATCHLIST, slice L-3c), for its card's base: a row's `lim` carries
 *  no day of its own, as the stock page's `limits` does, and the rule gives a chip on no base but the close of the TSE's
 *  session before the print's (pricelimit.ts: no-base otherwise), so that is the day: by the holidays the page holds (the
 *  server's rows of sessions_cal, through the health answer); null until they have come, and the card then names it as
 *  the session before the print's day (PM A's F1-1 of L-3). */
export function limBaseDay(lim: Lim): string | null {
  const hol = holidaysNow().TSE;
  return haveHolidays() && hol ? prevSession(tseDay(lim.at), hol) || null : null;
}
/** The chip's card, part by part (C/limit-chip-plan.md §1, in the designer's order): what it is, in Japanese too; the
 *  print and its time in both zones; "since" where the stock page's bars give it; the day's limits from their base and its
 *  close's date; the source; the delay; what is never shown. `baseDay`: the base's session, as the stock page's answer
 *  gives it (`limits`: with a `lim` always, the rule giving a chip on no other base); without it the base is named as the
 *  close of the session before the print's day. */
export function limCard(lim: Lim, o: { baseDay?: string | null; since?: string | null; delayMin?: number } = {}): string[] {
  const word = LIM_WORD[lim.side], ja = LIM_JA[lim.side], lower = lim.base > lim.width ? lim.base - lim.width : null;   // a base of 30 yen or less has none known
  const day = tseDay(lim.at);
  return [
    lim.closed ? `closed at ${word} (${ja}) · ${fmtDayMon(day)}` : `${word} (${ja})`,
    `last ${yen(lim.price)} JPY at ${bothZones(lim.at)} is its session's ${lim.side === "up" ? "upper" : "lower"} limit`,
    ...(o.since ? [`since ${o.since}`] : []),
    `daily limits ${limitsRange(lower, lim.base + lim.width)}: ${limitsBase(lim.base, lim.width, o.baseDay, day)}`,
    LIMIT_CREDIT,
    `Yahoo Finance, about ${o.delayMin ?? 20} min late: it may have left the limit since`,
    "a bid at the limit with no trade is not shown",
  ];
}

/** A stock alert's limit (slice L-5; the server's alertlimit.ts, the `alerts` answer's `lim`): the side and the price of
 *  the daily limit its session's extreme reached. */
export interface AlertLim { side: "up" | "down"; price: number }
/** The alert chip's card, its tooltip on a computer: what it is, in Japanese too; the limit the session's extreme
 *  reached; that the alert keeps it for its session, as it keeps its figure, while the stock's own rows and page give
 *  the print now; the limits' source; the prices' source and delay, as every chip's card gives them. */
export function alertLimCard(l: AlertLim): string[] {
  return [
    `${LIM_WORD[l.side]} (${LIM_JA[l.side]})`,
    `the session's ${l.side === "up" ? "high" : "low"} reached its ${l.side === "up" ? "upper" : "lower"} daily limit, ${yen(l.price)} JPY`,
    "the alert keeps it for its session, as it keeps its figure: the stock may have left the limit since (its page and its rows give the last print)",
    LIMIT_CREDIT,
    "Yahoo Finance's prices, about 20 min late",
  ];
}

/** Why the day's limits are not known, whole: the row's tooltip on a computer, the line's sheet on a phone's screen, and
 *  Help's list (pricelimit.ts LimitWhy). Each names every case the rule gives that reason for, those where the Monitor
 *  does not hold what the rule needs among them (the server's limitrow.ts: a base session whose quote was not kept gives
 *  base-in-doubt, a run not booked gives run, or no-base for the booked session's own print; PM A's B-1 of L-3, 24 Nov
 *  2026: the words named causes that had not happened). Each is true of the session it is given for, today's or an
 *  earlier one (KEY DATA's line names that session first): no "today" and no "the day" (the re-check's R-a of L-3b,
 *  30 Nov 2026: 'beyond' read "not those today" under "Daily limits of 27 Nov"). */
export const WHY_WORDS: Record<LimitWhy, string> = {
  "not-placed": "not a stock of the Monitor's Nikkei 225 or TOPIX lists",
  "no-print": "no trade of a Tokyo session to work them out for",
  "no-base": "the close they rest on, the session before's, is not booked, or the run it rests on is not known",
  unconfirmed: "JPX's band for this base rests on one read of its page",
  "base-in-doubt": "the base may not be JPX's: the quote's previous close is not the booked one, that session's last trade was before the closing auction or it had none, or the Monitor does not hold that session's last trade or volume",
  "ex-day": "the month's second-to-last session, when dividends and splits go ex and JPX's base may take a dividend off",
  run: "two sessions in a row closed at a limit or without a trade, or the run of sessions before is not known: the limit may be broadened",
  beyond: "a trade was outside the limits worked out, so JPX's are not those",
};
/** The same in a few words, on KEY DATA's line under its label (the designer's LK-1 of L-3): true of every case of its
 *  reason. */
export const WHY_SHORT: Record<LimitWhy, string> = {
  "not-placed": "not in the Monitor's lists",
  "no-print": "no trade in a session",
  "no-base": "base not known",
  unconfirmed: "band read once",
  "base-in-doubt": "base in doubt",
  "ex-day": "month's ex-date",
  run: "limit may be broadened",
  beyond: "traded outside them",
};
const NB = "\u00a0";
/** The Tokyo session a stock page's `limits` are for: the day of its print (the answer's `asOf`, the time the server's
 *  rule read them for: limitrow.ts pagePrint), null without one. Before that day's first trade, on a weekend and on a
 *  holiday it is the last session, not today (the page verifier's L3b-B1, 30 Nov 2026). */
export function limitsSession(at: string | null | undefined): string | null { return at && Number.isFinite(Date.parse(at)) ? tseDay(at) : null; }
/** KEY DATA's "Daily limits" line, every day for a placed name (the plan's L-3; slice L-3b, 30 Nov 2026), from the
 *  stock page's `limits` as the server's rule gives them for the session of its print (`at`, the answer's `asOf`), in
 *  the chip card's words (limitsRange, limitsBase). Its label names that session's day where it is not today in Tokyo
 *  ("Daily limits of 20 Nov", before Tokyo's first trade of the day, on a weekend or a holiday); its value "2,487–3,487
 *  JPY", or "not known today" ("not known" for another session); under its label (`sub`) the base, its width and its
 *  close's day ("19 Nov close 2,987 ± 500") or in a few words why the limits are not known; the row's tooltip
 *  (`tip`) on a computer, and the sheet a tap opens on a phone's screen (`card`), with all of it, the session's day,
 *  the whole reason and JPX's credit. No-break spaces keep only a sign with its figure and a day with its month: the
 *  line wraps anywhere else, and takes no width of its own in its table (the page verifier's R-1 and B-1 of L-3: one
 *  long unbreakable piece widened a phone's table past the screen). */
export function limitsLine(l: Limits, at?: string | null, now: Date = new Date()): { label: string; value: string; sub: string; tip: string; card: string[]; known: boolean } {
  const day = l.why === "no-print" ? null : limitsSession(at), today = day !== null && day === tseDay(now), dm = day ? fmtDayMon(day) : null;
  const label = dm && !today ? `Daily limits of ${dm.replace(" ", NB)}` : "Daily limits";
  const head = dm ? `Daily limits of ${dm}${today ? " (today)" : ""}` : "Daily limits";
  if (l.why !== null || l.upper === null || l.base === null || l.width === null) {
    const why = l.why ?? "no-base", line = `${head} not known: ${WHY_WORDS[why]}`;
    return { label, value: today ? "not known today" : "not known", sub: WHY_SHORT[why], tip: `${line} · ${LIMIT_SOURCE}`, known: false, card: [line, LIMIT_CREDIT, PERSONAL_USE_TEXT] };
  }
  const range = limitsRange(l.lower, l.upper), bd = l.baseDay ? fmtDayMon(l.baseDay) : null, line = `${head}: ${range} JPY, ${limitsBase(l.base, l.width, l.baseDay, day ?? undefined)}`;
  return {
    label, value: `${range} JPY`, known: true,
    sub: `${bd ? `${bd.replace(" ", NB)} close` : "base"} ${yen(l.base)} ±${NB}${width(l.width)}`,   // the base as the close it is, by its day: never a bare day, read as the limits' (PM A's B of L-3b)
    tip: `${line} · ${LIMIT_SOURCE}`, card: [line, LIMIT_CREDIT, PERSONAL_USE_TEXT],
  };
}
