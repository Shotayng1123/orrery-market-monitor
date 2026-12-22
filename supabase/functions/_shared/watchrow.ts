// A watchlist row read from the market table, with its figures as MARKETS shows them (19 Nov 2026; the designer's
// findings D-01 and D-24). A yield's change is the change of its level, which the page prints in basis points as
// MARKETS does, never a per cent of the level; and every row says what its figures are as of, and whose they are.
// Pure: the `api` function's watch_list route uses it, and sim/logic.test.ts checks it.
import { freshQuote } from "./intraday.ts";
import { closePrint, LIMIT_LISTS, quotePrint, rowLimitState, withLim, type LimitCtx, type LimitStat } from "./rules/limitrow.ts";

/** What a row's figures are as of: a booked daily close, a print with its time, or an official publisher's daily
 *  figure (a yield read from a stored curve). */
export type AsOfKind = "close" | "print" | "published";

/** The market table's row (`computeTable`, table.ts), as far as a watchlist row needs it. `source` is the
 *  instrument's provider ("yahoo", "treasury", "mof", "curve"). */
export interface TableLike {
  symbol: string; name: string; cls: string; group: string; currency: string; source?: string | null; decimals?: number | null;
  last: number | null; lastAt: string | null;
  pct: Partial<Record<string, number | null>>; chg?: Partial<Record<string, number | null>>;
  pos52?: number | null; vs200?: number | null;
}

export interface WatchTableRow {
  symbol: string; name: string; kind: string; sector: null; ccy: string; last: number | null;
  asOf: string | null; asOfKind: AsOfKind | null; source: string;
  pct1d: number | null; pct1w: number | null; pct1m: number | null; pct3m: number | null; pct12m: number | null;
  chg1d: number | null; chg1w: number | null; chg1m: number | null; chg3m: number | null; chg12m: number | null;
  vs50: null; vs200: number | null; vs200chg: number | null; pos52: number | null;
  mcap: null; earningsAt: null; earningsEst: null; isYield: boolean;
  /** The instrument's own decimals (instruments.decimals), so the watchlist writes its level as every other screen
   *  does (the designer's D-05; 20 Nov 2026): USD/JPY 158.400, not 158.21. A page from before ignores it. */
  decimals: number | null;
}

/** A yield is compared in points, which MARKETS prints in bp; a bond future in the rates group is a price (table.ts). */
export const isYieldRow = (t: { group: string; symbol: string }): boolean => t.group === "rates" && !t.symbol.endsWith("=F");

// who publishes a yield read from a stored curve (instruments.provider "curve", provider_symbol "<country>:<years>")
const CURVE_SOURCES: Array<[RegExp, string]> = [[/^UST/, "US Treasury"], [/^JGB/, "Japan MOF"], [/^DE\d/, "Bundesbank"], [/^GB\d/, "Bank of England"], [/^EA\d/, "ECB"], [/^CA\d/, "Bank of Canada"]];
const official = (provider: string | null | undefined): boolean => provider === "treasury" || provider === "mof" || provider === "curve";

/** The publisher of a market-table row's figures, by name. */
export function sourceName(provider: string | null | undefined, symbol: string): string {
  if (provider === "treasury") return "US Treasury";
  if (provider === "mof") return "Japan MOF";
  if (provider === "curve") return CURVE_SOURCES.find(([re]) => re.test(symbol))?.[1] ?? "official yield curve";
  return "Yahoo Finance";
}

/** computeTable stamps a booked daily close "<date>T00:00:00Z" and a print with its quote's own time, which the
 *  database hands back as "…+00:00" (table.ts): the date of a booked close, or null for a print. */
export const closeDay = (lastAt: string | null | undefined): string | null => (lastAt && /^\d{4}-\d{2}-\d{2}T00:00:00Z$/.test(lastAt) ? lastAt.slice(0, 10) : null);

/** The Cboe's Treasury yield indices as Yahoo quotes them, the yield itself in per cent: ^IRX the 13-week bill, ^FVX
 *  five years, ^TNX ten, ^TYX thirty. The market table carries ^FVX, ^TNX and ^TYX; ^IRX reaches a watchlist only
 *  through search, as a plain quote. */
export const CBOE_YIELDS: readonly string[] = ["^IRX", "^FVX", "^TNX", "^TYX"];
/** Whether a quote outside the market table is a yield, not a price (the reviewer's R2A-06, 19 Nov 2026): one of the
 *  Cboe's yield indices, or an index Yahoo names as a Treasury yield or bill. A fund that holds bills is a price. */
export const isYieldQuote = (symbol: string, name: string | null | undefined, quoteType: string | null | undefined): boolean =>
  CBOE_YIELDS.includes(symbol) || (quoteType === "INDEX" && /\btreasury (?:yield|bill)/i.test(name ?? ""));

/** What a plain quote gives (yahoo.ts QuoteRow, as far as a watchlist row needs it). */
export interface QuoteLike {
  name: string | null; quoteType: string | null; currency: string | null; price: number | null; prevClose: number | null;
  time: number | null; marketCap: number | null; earningsAt: number | null; earningsEst: boolean | null;
}
/** The watchlist's row for a name that is neither a market-table instrument nor an index member: a plain quote, with
 *  its 1D change only (a quote has no history). A yield moves in points like the table's yields (the page prints bp)
 *  and has no per-cent change; a price keeps its per-cent change as before. No quote: the row's name and dashes, and
 *  `unread` where the read of the quotes failed (FAIL-1, 22 Dec 2026), so that the page says its figures were not read
 *  rather than draw it as a symbol Yahoo does not know; a page of before ignores it and draws the dashes, as before. */
export function watchRowFromQuote(symbol: string, listedName: string | null, q: QuoteLike | null | undefined, unread = false) {
  const y = !!q && isYieldQuote(symbol, q.name, q.quoteType);
  const move = q?.price != null && q.prevClose != null ? q.price - q.prevClose : null;
  return {
    symbol, name: q?.name ?? listedName ?? symbol, kind: y ? "Fixed income" : q?.quoteType ?? "–", sector: null, ccy: q?.currency ?? null, last: q?.price ?? null,
    asOf: q?.time ? new Date(q.time * 1000).toISOString() : null, asOfKind: (q?.time ? "print" : null) as AsOfKind | null, source: q ? "Yahoo Finance" : null,
    pct1d: !y && q?.price != null && q.prevClose ? (q.price / q.prevClose - 1) * 100 : null, pct1w: null, pct1m: null, pct3m: null, pct12m: null,
    chg1d: y ? move : null, chg1w: null, chg1m: null, chg3m: null, chg12m: null, vs200chg: null,
    vs50: null, vs200: null, pos52: null, mcap: y ? null : q?.marketCap ?? null,
    earningsAt: !y && q?.earningsAt ? new Date(q.earningsAt * 1000).toISOString() : null, earningsEst: y ? null : q?.earningsEst ?? null, isYield: y,
    decimals: null,   // no instruments row: the page's own rule for a stock, three decimals for a yield
    ...(unread && !q ? { unread: true as const } : {}),
  };
}

/** An index member's row of its list's statistics (constituent_stats), as far as a watchlist row needs it. The quote's
 *  columns (q_price, q_prev, q_time) are kept since migration 20261119000001; a database from before it has none. */
export interface StatLike {
  idx: string; symbol: string; name: string; sector: string | null; d: string; close: number;
  pct1d: number | null; pct1w: number | null; pct1m: number | null; pct3m: number | null; pct12m: number | null;
  dma50: number | null; dma200: number | null; hi52: number | null; lo52: number | null; mcap: number | null;
  earnings_at: string | null; earnings_est: boolean | null;
  q_price?: number | null; q_prev?: number | null; q_time?: string | null;
}
/** The lists in the order that gives a name in two of them its name and sector: the order of INDEX_IDS in
 *  constituents.ts (not imported: that file loads the workbook reader), each market's flagship index first. */
export const NAME_ORDER = ["SP500", "NK225", "NDX", "TOPIX", "KOSPI200", "HSI", "SSE180", "TWSE"];
/** Of a name's rows in two lists (the Nikkei 225 and TOPIX, the S&P 500 and the Nasdaq-100): the figures of the one
 *  with the newest booked close, then the newest quote (each list's quotes are read at its own minutes, the Nikkei
 *  225's every 10 and TOPIX's every 20), and the name and sector of the one whose list comes first in NAME_ORDER, so
 *  they do not change with whichever list was read last (W-1's check, F2-1). Each list's row takes them from its own
 *  row of `constituents`, filled by symbol from the same sources (Yahoo's English name; the GICS sector, official for
 *  the S&P 500's names, Yahoo's mapped for the rest), so they differ only where those two rows were filled differently
 *  (one not yet filled). Until 24 Nov 2026 the route took the first row the database returned, ordered by symbol alone. */
export function newestStats<T extends Pick<StatLike, "idx" | "symbol" | "name" | "sector" | "d" | "q_time">>(rows: T[]): Map<string, T> {
  const by = new Map<string, T>(), named = new Map<string, T>();
  const rank = (idx: string) => { const i = NAME_ORDER.indexOf(idx); return i < 0 ? NAME_ORDER.length : i; };
  for (const r of rows) {
    const o = by.get(r.symbol); if (!o || r.d > o.d || (r.d === o.d && (r.q_time ?? "") > (o.q_time ?? ""))) by.set(r.symbol, r);
    const n = named.get(r.symbol); if (!n || rank(r.idx) < rank(n.idx) || (rank(r.idx) === rank(n.idx) && r.idx < n.idx)) named.set(r.symbol, r);
  }
  for (const [s, r] of by) { const n = named.get(s) as T; if (n !== r) by.set(s, { ...r, name: n.name, sector: n.sector }); }
  return by;
}
/** Lists in NAME_ORDER, a list not in it after them all and such lists by name: the order a name's lists are read out in. */
export const byListOrder = (a: string, b: string): number => {
  const rank = (idx: string) => { const i = NAME_ORDER.indexOf(idx); return i < 0 ? NAME_ORDER.length : i; };
  return rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0);
};
/** A name's rows in two lists as one (TIE-1, 9 Dec 2026): the row of the list that comes first in NAME_ORDER, which
 *  gives it its name (and on the results calendar its sector, size and date, with Yahoo's conf./est. mark on it), as
 *  WATCHLIST names it (newestStats), with its lists once each in NAME_ORDER: "NK225, TOPIX", "SP500, NDX". One entry a
 *  name, at the place of that row among `rows` (so the calendar's answer keeps the order of its dates). Until 9 Dec
 *  2026 the results calendar and the news alerts' companies took the first row the database returned, ordered by
 *  symbol (the calendar: by date, then symbol), and its lists in that order. */
export function oneRowPerName<T extends { idx: string; symbol: string }>(rows: readonly T[]): Array<{ row: T; idxs: string[] }> {
  const by = new Map<string, { row: T; at: number; idxs: string[] }>();
  rows.forEach((r, at) => {
    const e = by.get(r.symbol);
    if (!e) { by.set(r.symbol, { row: r, at, idxs: [r.idx] }); return; }
    if (byListOrder(r.idx, e.row.idx) < 0) { e.row = r; e.at = at; }
    if (!e.idxs.includes(r.idx)) e.idxs.push(r.idx);
  });
  return [...by.values()].sort((a, b) => a.at - b.at).map(({ row, idxs }) => ({ row, idxs: idxs.sort(byListOrder) }));
}
/** The watchlist's row for an index member (W-1, PM A's finding 1.3a, 24 Nov 2026; until then always its booked close).
 *  While its quote printed on a later session than its booked close it is at that quote, as EQUITIES reads the same row
 *  (intraday.ts freshQuote, one row at a time): the quote's time, its 1D against the quote's previous close, its
 *  distances from the 50- and 200-day averages and its 52-week place at that price, as EQUITIES' screener draws them;
 *  its longer periods stay measured to the last close, as there. Otherwise it is at the booked close, by its session's
 *  date, as before. `sessionDate` gives the list's exchange's date of an instant. */
export function watchRowFromStat(s: StatLike, ccy: string | null, sessionDate: (iso: string) => string) {
  const q = freshQuote(s, sessionDate), last = q ? (s.q_price as number) : s.close;
  const pctOf = (b: number | null) => (b ? (last / b - 1) * 100 : null);
  return {
    symbol: s.symbol, name: s.name, kind: "Stock", sector: s.sector, ccy, last,
    asOf: q ? (s.q_time as string) : s.d, asOfKind: (q ? "print" : "close") as AsOfKind, source: "Yahoo Finance",
    pct1d: q ? (last / (s.q_prev as number) - 1) * 100 : s.pct1d, pct1w: s.pct1w, pct1m: s.pct1m, pct3m: s.pct3m, pct12m: s.pct12m,
    chg1d: null, chg1w: null, chg1m: null, chg3m: null, chg12m: null, vs200chg: null,   // a stock's changes are in per cent only
    vs50: pctOf(s.dma50), vs200: pctOf(s.dma200), pos52: s.hi52 != null && s.lo52 != null && s.hi52 > s.lo52 ? ((last - s.lo52) / (s.hi52 - s.lo52)) * 100 : null,
    mcap: s.mcap, earningsAt: s.earnings_at, earningsEst: s.earnings_est, isYield: false,
  };
}

/** A member's watchlist row (watchRowFromStat, W-1) with the limit chip's field (L-2 of C/limit-chip-plan.md): `lim` only
 *  while the print the row shows is at its daily limit, worked out on the very row its figures come from (the name's
 *  row newestStats gives) for that print: its stored quote where the row is at a print, its booked close otherwise
 *  (rules/limitrow.ts). Otherwise it is the very same row: with `c` null (a database without the chip's columns, or
 *  holiday rows that cannot be read) or a row of a list other than Tokyo's there is no `lim`. */
export function watchRowWithLim(s: StatLike & LimitStat, ccy: string | null, sessionDate: (iso: string) => string, c: LimitCtx | null) {
  const row = watchRowFromStat(s, ccy, sessionDate);
  return withLim(row, c && LIMIT_LISTS.includes(s.idx) ? rowLimitState(s, s.symbol, row.asOfKind === "print" ? quotePrint(s) : closePrint(s), c) : null);
}

/** The watchlist's row for a market-table instrument. The as-of is a date for a close or a published figure and the
 *  print's own time otherwise. A page older than 19 Nov 2026 reads only the fields it knows: it shows a yield's
 *  changes as dashes (they are no longer sent as a per cent), and everything else as before. */
export function watchRowFromTable(t: TableLike): WatchTableRow {
  const y = isYieldRow(t), c = t.chg ?? {}, day = closeDay(t.lastAt);
  const kind: AsOfKind = official(t.source) ? "published" : day ? "close" : "print";
  const pc = (k: string) => (y ? null : t.pct[k] ?? null);
  return {
    symbol: t.symbol, name: t.name, kind: t.cls, sector: null, ccy: t.currency, last: t.last,
    asOf: t.lastAt == null ? null : kind === "print" ? t.lastAt : day ?? t.lastAt.slice(0, 10), asOfKind: t.lastAt == null ? null : kind,
    source: sourceName(t.source, t.symbol),
    pct1d: pc("d1"), pct1w: pc("w1"), pct1m: pc("m1"), pct3m: pc("m3"), pct12m: pc("m12"),
    chg1d: c.d1 ?? null, chg1w: c.w1 ?? null, chg1m: c.m1 ?? null, chg3m: c.m3 ?? null, chg12m: c.m12 ?? null,
    vs50: null,                                   // the table keeps no 50-day average
    vs200: y ? null : t.vs200 ?? null,            // a price: per cent from its 200-day average
    vs200chg: y ? t.vs200 ?? null : null,         // a yield: points from its 200-day average (bp on the page)
    pos52: t.pos52 ?? null, mcap: null, earningsAt: null, earningsEst: null, isYield: y,
    decimals: typeof t.decimals === "number" && Number.isInteger(t.decimals) && t.decimals >= 0 && t.decimals <= 8 ? t.decimals : null,
  };
}
