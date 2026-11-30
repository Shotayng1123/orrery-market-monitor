// COPY of supabase/functions/_shared/pf/checks.ts: edit that file, then run `node tools/sync-pf.cjs` from web/.
// The paper portfolio's checks before an order is sent (P-2.5 F3, 30 Nov 2026; the plan's checks.ts, its first two
// rows). Pure: the book's settings, the order, the book's other working orders in the name, the price and the average
// are handed in. PM A's ruling A5 of 30 Nov 2026 (the ledger's P22-F2a): two blocks, built before the first fill, from
// the book's own settings; no new figure and no override ("No override (A)": the plan's l.2037–2038; design l.879).
//   ONE NAME (A5, point 1). The position in the name after a full fill of this order and of the book's other working
//     orders in it (each signed: a buy or a cover adds shares, a sale or a short takes them away; nothing fills yet, so
//     no position is held), at the sizing price, in % of capital, may not be above the book's "One name, long" setting
//     where a buy leaves it long, or "One name, short" where a short leaves it short (presets.ts: 10% and 5% in the two
//     equity long/short starts, 5% and 3% in Global macro). Capital is the starting NAV until the ladder can move it
//     (A5, "Not known").
//   DAYS TO EXIT (A5, point 2). That position's shares ÷ (20% × the session's avg daily volume (60d)), compared
//     unrounded, may not be above the book's "Days to exit" setting for its side (the equity starts: "Days to exit a
//     long at 20% of avg daily volume (60d)", 5, and "Days to exit a short", 3; Global macro: "Days to exit one
//     position at 20% of avg daily volume (60d)", 5, for both). It uses the owner's 20%, not the order's own rate.
//   WHICH ORDERS (A5, point 4). Both bind an order that adds to a position, a buy or a short; a sale or a cover is bound
//     by "no order crosses zero" (size.ts), not here. A buy is checked only where the position after it is long, against
//     the long limits; a short only where it is short, against the short limits (A5, point 1: "One name, long" for a
//     buy, "One name, short" for a short); one that leaves the position on the other side or at zero adds to none.
//   NOT A SIZE (A5, point 5; the designer's D8). A size that is not a whole number of shares from 1 to
//     9,007,199,254,740,991 (the largest whole number a JavaScript number holds exactly: the Monitor's own bound) is
//     refused before any check, in D8's words. A share count typed is tested before it is rounded to a lot
//     (`typedNotSize`): a whole number above the bound gets those words and nothing else (A2-r's G-N1).
//   THE WORDS. A block's sentence is A5's, in the designer's form (design l.876): "One name, long: limit 10.0% of capital
//     (USD 10.0m); after this order 10.5% (USD 10.5m)." and "Days to exit a long at 20% of avg daily volume (60d): limit
//     5 sessions; after this order 40.0 (8,000,000 sh against an average of 1.00m sh)." Each names the setting by the
//     book's own label. The figure after the order (the %, its money, the days) is ROUNDED DOWN, never to nearest, at the
//     fewest decimals from 1 to 4 at which it reads above the limit (the designer's D7): "after this order 10.04% (USD
//     10.04m)", "after this order 5.005"; where 4 decimals do not tell it from the limit, "more than" and the limit's own
//     form ("after this order more than 10.0% (more than USD 10.0m)"). So a printed figure is never more than the figure
//     and never reads equal to its limit. The limit prints as its setting, at one decimal.
// NOT KNOWN, and said so: where the name's currency is not the book's and no USD/JPY rate is held, the position cannot be
// valued in the book's currency, and the one-name check is not made (the days to exit still is); a start with neither
// setting (A5, point 6: none of the offered starts lacks them) gets no block from the missing one.
import type { BookFull, Base } from "./types.ts";
import { convert, type Side } from "./size.ts";
import { sharesShort } from "./adtv.ts";
import { STARTS } from "./presets.ts";
import { settingsNow, valuesNow } from "./view.ts";

/** The owner's participation rate the days to exit are read at (A5, point 2; the spec's P-A21: "at the owner's 20%"). */
export const EXIT_RATE = 20;
/** The largest size the engine holds exactly (A5, point 5: the engineer's bound). */
export const SIZE_MAX = Number.MAX_SAFE_INTEGER;
export const NOT_A_SIZE = "Not a size: an order holds a whole number of shares up to 9,007,199,254,740,991, the most the Monitor keeps exactly.";
/** A book's limits for the two blocks, as its settings in force give them, each with its setting's own label; null
 *  where the book's start has no such setting. */
export interface SizeLimits {
  oneLong: { label: string; pct: number } | null; oneShort: { label: string; pct: number } | null;
  exitLong: { label: string; sessions: number } | null; exitShort: { label: string; sessions: number } | null;
  /** "capital" (an absolute-return book) or "NAV" */
  of: "capital" | "NAV";
}
/** The book's limits in force on a day: "One name, long" and "short", "Days to exit" for each side (Global macro's one
 *  setting for both). */
export function sizeLimits(book: BookFull, day: string): SizeLimits {
  const v = valuesNow(settingsNow(book, day)), fields = STARTS[book.start]?.fields ?? [];
  const pick = (key: string): { label: string; n: number } | null => { const f = fields.find((x) => x.key === key), n = v[key]; return f && typeof n === "number" && Number.isFinite(n) ? { label: f.label, n } : null; };
  const pct = (key: string) => { const x = pick(key); return x ? { label: x.label, pct: x.n } : null; }, days = (key: string) => { const x = pick(key); return x ? { label: x.label, sessions: x.n } : null; };
  return { oneLong: pct("one_long"), oneShort: pct("one_short"), exitLong: days("exit_long") ?? days("exit_one"), exitShort: days("exit_short") ?? days("exit_one"), of: book.kind === "AR" ? "capital" : "NAV" };
}

export interface CheckIn {
  side: Side; qty: number;
  /** the book's other working orders in the name, signed shares (a buy or a cover +, a sale or a short −) */
  working: number;
  /** the sizing price, in the name's currency; null where there is none */
  price: number | null;
  ccy: Base; base: Base; usdjpy: number | null;
  /** the book's capital (or NAV), in its base currency */
  capital: number;
  /** the session's avg daily volume (60d), in shares; null where there is none */
  adtv: number | null;
  limits: SizeLimits;
}
const group = (n: number): string => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** A figure with one decimal, grouped in thousands: "10.0", "5,000.0". */
const one = (n: number): string => { if (!(Math.abs(n) < 1e21)) return n.toExponential(1); const [i, f] = Math.abs(n).toFixed(1).split("."); return `${n < 0 ? "-" : ""}${i.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${f}`; };
/** Money in millions of the book's currency, one decimal: "USD 10.0m", "JPY 1,500.0m". */
const millions = (ccy: Base, n: number): string => `${ccy} ${one(n / 1e6)}m`;
/** A figure rounded DOWN at d decimals, grouped in thousands ("10.04", "5,000.0"). Where the figure times 10^d lies
 *  within a billionth of a whole number it is taken as that number, so that the last binary digit of a quotient does not
 *  take a figure such as 10.04 down to 10.03 (the check compares the print with the figure to that tolerance). */
const down = (n: number, d: number): string => {
  const f = 10 ** d, y = n * f, r = Math.round(y), v = (Math.abs(y - r) <= 1e-9 * Math.max(1, Math.abs(y)) ? r : Math.floor(y)) / f;
  const [i, frac] = v.toFixed(d).split(".");
  return `${i.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${frac}`;
};
/** The figure after the order, against its limit (the designer's D7): rounded down at the fewest decimals (1 to 4) at
 *  which it reads above the limit's true value; where 4 do not tell it from the limit, null (the caller says "more
 *  than" and the limit's own form). Only ever asked of a figure above its limit. */
export function pastLimit(value: number, limit: number): string | null {
  if (!(Math.abs(value) < 1e21)) return value.toExponential(1);
  for (let d = 1; d <= 4; d++) { const s = down(value, d); if (Number(s.replace(/,/g, "")) > limit) return s; }
  return null;
}
const SIGN: Record<Side, 1 | -1> = { buy: 1, cover: 1, sell: -1, short: -1 };

/** A size the engine can hold: a whole number of shares from 1 to SIZE_MAX. */
export const isSize = (qty: number): boolean => Number.isSafeInteger(qty) && qty >= 1;
/** A share count as typed that is a whole number above SIZE_MAX (the designer's D8: tested before it is rounded to a
 *  lot). A figure that is not whole, or not above zero, is size.ts's to refuse, in its own words. */
export const typedNotSize = (by: string, value: number | null): boolean => by === "shares" && typeof value === "number" && value > 0 && Number.isInteger(value) && !isSize(value);
/** The blocks an order meets, in A5's sentences, one-name first; none for a sale or a cover. "Not a size" first and
 *  alone where the size is none the engine can hold. */
export function sizeBlocks(i: CheckIn): string[] {
  if (!isSize(i.qty)) return [NOT_A_SIZE];
  if (i.side !== "buy" && i.side !== "short") return [];
  // the long limits bind a buy and the short limits a short, each only where the order adds to a position (A5, points 1
  // and 4): a buy that leaves the position short or at zero, or a short that leaves it long or at zero, brings it nearer
  // zero (P-2.5 gamma's fix round: a buy of 100 against working shorts of 3,000,000 was refused on "One name, short")
  const after = i.working + SIGN[i.side] * i.qty, long = i.side === "buy", out: string[] = [];
  if (long ? after <= 0 : after >= 0) return out;
  const one1 = long ? i.limits.oneLong : i.limits.oneShort, exit = long ? i.limits.exitLong : i.limits.exitShort;
  // one name: the position after, at the sizing price, in the book's currency, over capital
  const value = i.price != null && i.price > 0 ? convert(Math.abs(after) * i.price, i.ccy, i.base, i.usdjpy) : null;
  if (one1 && value != null && i.capital > 0) {
    const pct = (value / i.capital) * 100;
    if (pct > one1.pct + 1e-9) {
      const limMoney = (one1.pct / 100) * i.capital, p = pastLimit(pct, one1.pct), m = pastLimit(value / 1e6, limMoney / 1e6);
      out.push(`${one1.label}: limit ${one(one1.pct)}% of ${i.limits.of} (${millions(i.base, limMoney)}); after this order ${p == null ? `more than ${one(one1.pct)}` : p}% (${m == null ? `more than ${millions(i.base, limMoney)}` : `${i.base} ${m}m`}).`);
    }
  }
  // days to exit at the owner's 20% of the session's average, unrounded
  if (exit && i.adtv != null && i.adtv > 0) {
    const days = Math.abs(after) / ((EXIT_RATE / 100) * i.adtv);
    if (days > exit.sessions + 1e-9) { const d = pastLimit(days, exit.sessions); out.push(`${exit.label}: limit ${group(exit.sessions)} session${exit.sessions === 1 ? "" : "s"}; after this order ${d == null ? `more than ${one(exit.sessions)}` : d} (${group(after)} sh against an average of ${sharesShort(i.adtv)}).`); }
  }
  return out;
}
