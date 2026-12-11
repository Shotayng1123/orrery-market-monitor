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
// (sim/logic.test.ts [S10]). Since C1-FIX (11 Dec 2026; the product manager's R4 to R6, the designer's W1 to W5) each
// company counts once, however many share lines it has in the list (lib/rules/company.ts): Nasdaq's list gives each of
// its lines the whole company's cap, so its share is the larger line's, W_c, over the caps with its other lines taken
// out, T = 100 − D (D the shares those other lines carry): s_c = W_c × 100 / T, the share as stored where D = 0.
import { companiesOf, extraOf, listOf, onceShare, weightOf } from "./rules/company";
import { cellPct, fmtNum, fmtPct, fmtSigned, signCls } from "./fmt";
import { pricedOf } from "./labels";
import { fmtDate } from "./time";

/** The page whose MOVERS draws the column and the head's part, and the one whose MOVERS says why it has none. */
export const CONTRIB_PAGE = "ndx", TAIEX_PAGE = "taiex";
/** The column's head (upper-cased by the stylesheet), its mark and unit in each list's caption, and its tooltip. */
export const CONTRIB = "Contrib.";
export const CONTRIB_CAPTION = "Contrib. in pp (E)";
export const CONTRIB_TIP = "Contribution: the member's 1D times its share of the market caps in Nasdaq's list, in percentage points, worked out by the Monitor. Each company counts once, in its share and in the caps it is a share of: one with two share classes in the list (GOOG and GOOGL) is one row, at the larger of its classes' caps, times the 1D on that row. An estimate (E): the Nasdaq 100's own weights are not read. A dash where Nasdaq's list gives no market cap the Monitor can read for it. The panel's head adds together the contributions of the 5 largest companies by share of the market caps in Nasdaq's list, against the Nasdaq 100's move, only after the close: where the Nasdaq 100's row on MARKETS is at its booked close of the same day as the members' closes, and its 1D is 0.10% or more either way.";
/** W1's sentence on each company counted once (C1F-1, 11 Dec 2026): true only where the page sees every line of the list.
 *  The answer's rows are the priced lines; D is worked out from them alone, so a member with no price could be a company's
 *  second line, its cap still among the caps of the list that a share is of. */
export const CONTRIB_ONCE = " Each company counts once, in its share and in the caps it is a share of: one with two share classes in the list (GOOG and GOOGL) is one row, at the larger of its classes' caps, times the 1D on that row.";
/** The head's tooltip as drawn: CONTRIB_TIP where every member of the list is priced (pricedOf n = m, the five's own
 *  condition), else the same without CONTRIB_ONCE, as where the list's count is not sent (a server of before). */
export function contribTip(rows: ReadonlyArray<{ close?: number | null }>, members: { n: number } | null | undefined): string {
  const p = pricedOf(rows.map((r) => ({ close: num(r.close) ? r.close : null })), members);
  return p && p.n === p.m ? CONTRIB_TIP : CONTRIB_TIP.replace(CONTRIB_ONCE, "");
}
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

/** The fields of an index_stats row this reads; `weight` is the line's share of the caps in Nasdaq's list; `name`,
 *  `turnover` and `mcap` say which lines are one company and which line its row shows (lib/rules/company.ts R1, R2). */
export interface ContribRow { symbol: string; name?: string | null; weight?: number | null; pct1d: number | null; d?: string; close?: number | null; turnover?: number | null; mcap?: number | null }
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const weighted = (w: unknown): w is number => num(w) && w > 0;
/** D for the answer whose rows these are (lib/rules/company.ts extraOf), worked out once per answer. */
const extra = new WeakMap<object, number>();
const dOf = (key: object, rows: () => ContribRow[]): number => { let d = extra.get(key); if (d == null) { d = extraOf(companiesOf(rows())); extra.set(key, d); } return d; };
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
/** A MOVERS row's cell: "+0.17", "-0.05", "0.00" with no sign or colour where it rounds to zero, "–" with no share: its
 *  company's share counted once (s_c) times the row's 1D. A row that merges a company's lines (lib/classes.ts
 *  mergeClasses: `classes`, its symbols, the row's line first) is that company once: the larger of its lines' shares
 *  (each read from the answer's rows by symbol) over T, times the row's own 1D; the other lines' 1D named in its
 *  tooltip, never added. It is a dash where any of its lines has no share above 0 or is not in the answer, or the row
 *  has no 1D. Where no company of the answer has two lines with a share (D = 0), every cell and tooltip is as before. */
export function contribCell(r: { symbol: string; weight?: number | null; pct1d: number | null; classes?: ReadonlyArray<string> }, bySymbol: ReadonlyMap<string, ContribRow>): ContribCell {
  const d = dOf(bySymbol, () => [...bySymbol.values()]);
  if (r.classes && r.classes.length > 1) {
    const lines = r.classes.map((s) => bySymbol.get(s) ?? { symbol: s, weight: null, pct1d: null });
    if (!lines.every((l) => weighted(l.weight)) || !num(r.pct1d)) return { text: "–", cls: "", tip: `${listOf(lines.map((l) => l.symbol))}: one of these lines has no market cap in Nasdaq's list the Monitor can read, or no 1D`, value: null };
    const w = weightOf(lines), big = lines.find((l) => l.weight === w)?.symbol ?? r.symbol, sc = onceShare(w, d), v = (sc * r.pct1d) / 100;
    const others = lines.filter((l) => l.symbol !== r.symbol).map((l) => `${l.symbol}'s ${num(l.pct1d) ? fmtPct(l.pct1d, 2) : "–"}`).join(", ");
    return { text: fmtSigned(v, 2), cls: signCls(v, 2), tip: `${listOf(lines.map((l) => l.symbol))}, one company: ${share(sc)}% of the market caps in Nasdaq's list (each company once, at the larger of its classes' caps, ${big}'s) × ${r.symbol}'s 1D ${fmtPct(r.pct1d, 2)} (${others})`, value: v };
  }
  const v = contribOf(r.weight, r.pct1d);
  if (v == null) return { text: "–", cls: "", tip: weighted(r.weight) ? "" : CONTRIB_DASH_TIP, value: null };
  if (d === 0) return { text: fmtSigned(v, 2), cls: signCls(v, 2), tip: `${share(r.weight as number)}% of the market caps in Nasdaq's list × 1D ${fmtPct(r.pct1d, 2)}`, value: v };
  const sc = onceShare(r.weight as number, d), vc = (sc * (r.pct1d as number)) / 100;
  return { text: fmtSigned(vc, 2), cls: signCls(vc, 2), tip: `${share(sc)}% of the market caps in Nasdaq's list (each company once) × 1D ${fmtPct(r.pct1d, 2)}`, value: vc };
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
 *  sum of the contributions of the five companies of the answer with the largest shares (each company once, R6: its
 *  share W_c, the larger of its lines'; a tie by its row's symbol), each s_c times its row line's 1D, rounded only at
 *  the end, z the ^NDX row's 1D as MARKETS writes it. Only where all of these hold, else the head is today's: (1) the
 *  members' figures are booked closes (no `live`); (2) the ^NDX row is its booked close of `asOf` (the booked stamp,
 *  its first ten characters `asOf`: a print is never enough, even one of the same day); (3) its 1D as shown is 0.10%
 *  or more either way; (4) every row has a share above 0, there are five companies, the shares the rows lack (the
 *  unpriced members') come to less than the fifth company's (both of the caps with each company once: T less the
 *  rows' W_c), the list's count is the rows' (pricedOf n = m), and each of the five's row lines has a 1D and its close
 *  of `asOf`; (5) on NASDAQ 100's page on a computer. Where no company has two lines (D = 0) its figures and words are
 *  as before. */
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
  // each company once (R1, R2: its lines, its row's line first), at the larger of its lines' shares
  const cs = companiesOf(rows), d = extraOf(cs), first = new Map<ContribRow, number>(), rest = new Set<ContribRow>();
  if (cs.length < 5) return no("weights");
  const co = cs.map((c) => ({ row: c[0], lines: c, w: weightOf(c) }));
  for (const c of co) { first.set(c.row, c.w); for (const l of c.lines.slice(1)) rest.add(l); }
  const five = [...co].sort((a, b) => b.w - a.w || (a.row.symbol < b.row.symbol ? -1 : a.row.symbol > b.row.symbol ? 1 : 0)).slice(0, 5);
  const total = rows.reduce((a, r) => a + (rest.has(r) ? 0 : (first.get(r) as number)), 0);
  if (!(100 - d - total < five[4].w)) return no("share");
  const p = pricedOf(rows.map((r) => ({ close: num(r.close) ? r.close : null })), f.members);
  if (!p || p.n !== p.m) return no("priced");
  if (!five.every((c) => num(c.row.pct1d) && c.row.d === asOf)) return no("five");
  const x = five.reduce((a, c) => a + (onceShare(c.w, d) * (c.row.pct1d as number)) / 100, 0);
  const named = five.map((c) => (c.lines.length > 1 ? `${c.row.symbol} (with ${listOf(c.lines.slice(1).map((l) => l.symbol))})` : c.row.symbol));
  return {
    shown: true, five: five.map((c) => c.row), x, z,
    text: `5 largest by cap share in Nasdaq's list together ${fmtSigned(x, 2)} pp (E) of the Nasdaq 100's ${cellPct(z)}`,
    tip: `${d === 0 ? `The 5 largest by share of the market caps in Nasdaq's list: ${listOf(named)}` : `The 5 largest companies by share of the market caps in Nasdaq's list, each company once: ${listOf(named)}`}. Their contributions added together, an estimate (E). The Nasdaq 100's 1D is its row's on MARKETS, at its booked close of ${fmtDate(asOf)}, the day of these members' closes.`,
  };
}
