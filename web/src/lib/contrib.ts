// NASDAQ 100's contribution in EQUITIES' MOVERS (IDX-3c, 11 Dec 2026: slice 10 of the index pages' work order,
// C/idx-workorder.md §6.3; the designer's W-10 rev 1). Each member's 1D times its share of the market caps in Nasdaq's
// list (`weight`, supabase/functions/_shared/constituents.ts fetchNasdaq100: each line's cap over the caps of the list),
// in percentage points of the Nasdaq 100's move, an estimate (E): the Nasdaq 100's own weights are not read. The page
// works it out from what index_stats already sends (weight, pct1d, d; the market table's ^NDX row): no new field, no
// server change. Drawn on NASDAQ 100's page only, by its page id ("ndx"), never by its list's id: NASDAQ COMP reads the
// same list as a STAND-IN (lib/indices.ts), and a stand-in has no contribution. On a computer only, as 1D σ
// (lib/membersigma.ts): neither phone layout has room for it on a line. MOVERS' head adds together the five largest
// by share of the caps, against the Nasdaq 100's own 1D, only where every condition of W-10's Ruling 2 holds (fiveOf);
// TAIEX's MOVERS says why it shows none (Ruling 3). No React here, so that the logic checks read the page's own rule
// (sim/logic.test.ts [S10]).
import { cellPct, fmtNum, fmtPct, fmtSigned, signCls } from "./fmt";
import { pricedOf } from "./labels";
import { fmtDate } from "./time";

/** The page whose MOVERS draws the column and the head's part, and the one whose MOVERS says why it has none. */
export const CONTRIB_PAGE = "ndx", TAIEX_PAGE = "taiex";
/** The column's head (upper-cased by the stylesheet), its mark and unit in each list's caption, and its tooltip. */
export const CONTRIB = "Contrib.";
export const CONTRIB_CAPTION = "Contrib. in pp (E)";
export const CONTRIB_TIP = "Contribution: the member's 1D times its share of the market caps in Nasdaq's list, in percentage points, worked out by the Monitor. An estimate (E): the Nasdaq 100's own weights are not read. A dash where Nasdaq's list gives no market cap the Monitor can read for it. The panel's head adds together the contributions of the 5 largest by share of the market caps in Nasdaq's list, against the Nasdaq 100's move, only after the close: where the Nasdaq 100's row on MARKETS is at its booked close of the same day as the members' closes, and its 1D is 0.10% or more either way.";
/** A dash's tooltip: a line whose cap Nasdaq's list gives in no form the Monitor reads (constituents.ts: 0), or a list
 *  with no total (null). */
export const CONTRIB_DASH_TIP = "Nasdaq's list gives no market cap the Monitor can read for it";
/** TAIEX's MOVERS, after the STAND-IN badge: the Monitor would weight each company by its cap over TWSE's total market
 *  value, which it does not read (constituents.ts: TWSE's rows carry no weight). No "member" in any form (D-R6). */
export const TAIEX_PART = "contribution not shown: TWSE's total market value is not read";
export const TAIEX_PART_TIP = "Contribution, each company's weight times its 1D, is not shown here: the Monitor would weight each company by its market cap over TWSE's total market value, which it does not read.";
/** The least move of the Nasdaq 100, as MARKETS writes it (two decimals), against which the head shows the five. */
export const FIVE_MIN = 0.1;
/** A booked close's stamp in the market table: a date with no time of day (lib/time.ts, `opens.ts`), read by its first
 *  ten characters, never in a time zone. */
const BOOKED = /^\d{4}-\d{2}-\d{2}T00:00:00(\.000)?Z$/;

/** The fields of an index_stats row this reads; `weight` is the member's share of the caps in Nasdaq's list. */
export interface ContribRow { symbol: string; weight?: number | null; pct1d: number | null; d?: string; close?: number | null }
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const weighted = (w: unknown): w is number => num(w) && w > 0;
/** "A and B", "A, B and C": the lines, or the five, in their order. */
const listOf = (xs: ReadonlyArray<string>): string => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** A share as the tooltips write it: two decimals, "8.53". */
const share = (w: number): string => fmtNum(w, 2);

/** A member's contribution in pp: its share of the caps times its 1D, over 100; none without a share above 0 or a 1D. */
export const contribOf = (weight: number | null | undefined, pct1d: number | null | undefined): number | null => (weighted(weight) && num(pct1d) ? (weight * pct1d) / 100 : null);
/** Whether the answer's rows carry the members' shares of the caps (rule S: a list whose rows carry none, NASDAQ 100's
 *  list read with no total, or any other list, draws no column). */
export const hasWeights = (rows: ReadonlyArray<object>): boolean => rows.some((r) => weighted((r as { weight?: unknown }).weight));
/** Whether MOVERS draws the column: NASDAQ 100's page, on a computer, where the rows carry shares. MOVERS draws it,
 *  besides, only where a list has room for it, by the list's width (styles/tokens.css, `.mvwrap.cb`). */
export const drawsContrib = (page: string, phone: boolean, rows: ReadonlyArray<object>): boolean => page === CONTRIB_PAGE && !phone && hasWeights(rows);
/** Whether MOVERS' head says why TAIEX's page shows no contribution: on a computer only (no page shows one on a phone). */
export const drawsTaiexPart = (page: string, phone: boolean): boolean => page === TAIEX_PAGE && !phone;

export interface ContribCell { text: string; cls: string; tip: string; value: number | null }
/** A MOVERS row's cell: "+0.17", "-0.05", "0.00" with no sign or colour where it rounds to zero, "–" with no share. A row
 *  that merges two lines of one company (lib/classes.ts mergeClasses: `classes`, its symbols) adds each line's share
 *  times that line's own 1D, both read from the answer's rows by symbol: mergeClasses keeps the primary line's fields
 *  and adds no share. Its tooltip names each line; it is a dash where any line has no share above 0 or no 1D. */
export function contribCell(r: { symbol: string; weight?: number | null; pct1d: number | null; classes?: ReadonlyArray<string> }, bySymbol: ReadonlyMap<string, ContribRow>): ContribCell {
  if (r.classes && r.classes.length > 1) {
    const lines = r.classes.map((s) => bySymbol.get(s) ?? { symbol: s, weight: null, pct1d: null }), each = lines.map((l) => contribOf(l.weight, l.pct1d));
    if (each.some((c) => c == null)) return { text: "–", cls: "", tip: `${listOf(lines.map((l) => l.symbol))}: one of these lines has no market cap in Nasdaq's list the Monitor can read, or no 1D`, value: null };
    const v = each.reduce<number>((a, c) => a + (c ?? 0), 0);
    return { text: fmtSigned(v, 2), cls: signCls(v, 2), tip: `${lines.map((l) => `${l.symbol} ${share(l.weight as number)}% × 1D ${fmtPct(l.pct1d, 2)}`).join(" + ")}, each % a share of the market caps in Nasdaq's list`, value: v };
  }
  const v = contribOf(r.weight, r.pct1d);
  if (v == null) return { text: "–", cls: "", tip: weighted(r.weight) ? "" : CONTRIB_DASH_TIP, value: null };
  return { text: fmtSigned(v, 2), cls: signCls(v, 2), tip: `${share(r.weight as number)}% of the market caps in Nasdaq's list × 1D ${fmtPct(r.pct1d, 2)}`, value: v };
}

/** What the head's part reads (W-10's Ruling 2), or why it is not drawn. */
export type FiveWhy = "page" | "phone" | "live" | "index" | "booked" | "day" | "small" | "weights" | "share" | "priced" | "five";
export type Five = { shown: true; five: ContribRow[]; x: number; z: number; text: string; tip: string } | { shown: false; why: FiveWhy };
export interface FiveIn {
  page: string; phone: boolean; asOf: string | null | undefined; live: unknown;
  rows: ReadonlyArray<ContribRow>; members: { n: number } | null | undefined;
  /** The market table's row of the index (`main`, the row panel 01 draws): its stamp and its 1D. */
  index: { lastAt?: string | null; pct?: { d1?: number | null } } | null | undefined;
}
/** MOVERS' head part: "5 largest by cap share in Nasdaq's list together ‹x› pp (E) of the Nasdaq 100's ‹z›", x the
 *  sum of the contributions of the five rows of the answer (one per line, never MOVERS' merged rows) with the largest
 *  shares, rounded only at the end, z the ^NDX row's 1D as MARKETS writes it. Only where all of these hold, else the
 *  head is today's: (1) the members' figures are booked closes (no `live`); (2) the ^NDX row is its booked close of
 *  `asOf` (the booked stamp, its first ten characters `asOf`: a print is never enough, even one of the same day);
 *  (3) its 1D as shown is 0.10% or more either way; (4) every row has a share above 0, the shares the rows lack (the
 *  unpriced members') come to less than the fifth largest, the list's count is the rows' (pricedOf n = m), and each of
 *  the five has a 1D and its close of `asOf`; (5) on NASDAQ 100's page on a computer. */
export function fiveOf(f: FiveIn): Five {
  const no = (why: FiveWhy): Five => ({ shown: false, why });
  if (f.page !== CONTRIB_PAGE) return no("page");
  if (f.phone) return no("phone");
  if (f.live != null) return no("live");
  const asOf = f.asOf ?? null, ix = f.index ?? null, z = ix?.pct?.d1;
  if (!asOf || !ix || !num(z)) return no("index");
  const at = typeof ix.lastAt === "string" ? ix.lastAt : "";
  if (!BOOKED.test(at)) return no("booked");
  if (at.slice(0, 10) !== asOf) return no("day");
  if (!(Math.abs(Number(cellPct(z).replace(/[^0-9.]/g, ""))) >= FIVE_MIN)) return no("small");
  const rows = f.rows;
  if (rows.length < 5 || !rows.every((r) => weighted(r.weight))) return no("weights");
  const five = [...rows].sort((a, b) => (b.weight as number) - (a.weight as number) || (a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0)).slice(0, 5);
  const total = rows.reduce((a, r) => a + (r.weight as number), 0);
  if (!(100 - total < (five[4].weight as number))) return no("share");
  const p = pricedOf(rows.map((r) => ({ close: num(r.close) ? r.close : null })), f.members);
  if (!p || p.n !== p.m) return no("priced");
  if (!five.every((r) => num(r.pct1d) && r.d === asOf)) return no("five");
  const x = five.reduce((a, r) => a + ((r.weight as number) * (r.pct1d as number)) / 100, 0);
  return {
    shown: true, five, x, z,
    text: `5 largest by cap share in Nasdaq's list together ${fmtSigned(x, 2)} pp (E) of the Nasdaq 100's ${cellPct(z)}`,
    tip: `The 5 largest by share of the market caps in Nasdaq's list: ${listOf(five.map((r) => r.symbol))}. Their contributions added together, an estimate (E). The Nasdaq 100's 1D is its row's on MARKETS, at its booked close of ${fmtDate(asOf)}, the day of these members' closes.`,
  };
}
