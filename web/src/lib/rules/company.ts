// COPY of supabase/functions/_shared/rules/company.ts: edit that file, then run `node tools/sync-pf.cjs` from web/.
// One company, however many share lines it has in a list (C1-FIX, 11 Dec 2026; the product manager's rules R1 to R4 and
// R7). Nasdaq's list gives each of a company's lines the whole company's market cap, and Yahoo Finance's quote gives the
// whole company's on each line too: on live, 11 Dec 2026 (live check 48850851533), GOOG's and GOOGL's shares of the caps
// in Nasdaq's list were 8.35% and 8.46%, together 16.81%, beside MSFT's 8.28%. So every figure that shares out caps
// among a list's members counts such a company once, at the larger of its lines' caps (each line carries the whole
// company's; there is no share count per class to split it by), with the move of the line its row shows. Stored data
// is unchanged: `weight` (each line's cap over the caps of Nasdaq's list) and `mcap` (Yahoo's, per symbol) are true line
// by line; the sums are worked out here, when they are read. Nikkei's published weights are each line's own and add.
// One rule for both sides: the server's SECTOR PERFORMANCE (api/index.ts indexStats) and the page's MOVERS, HEAT MAP,
// sector drawer and Contrib. (web/src/lib/classes.ts, contrib.ts); web/src/lib/rules/ is a copy, written by
// `node tools/sync-pf.cjs` from web/. Pure: it imports nothing and reads no clock, network or store.

/** What the rule reads of a row: its symbol and name, and where it has them its turnover, Yahoo's cap and its share of
 *  the caps in Nasdaq's list. */
export interface CoLine { symbol: string; name?: string | null; turnover?: number | null; mcap?: number | null; weight?: number | null }

/** One trailing share-class mark: " (Class A)" (Wikipedia's list), or " Class C" with any words after it (Nasdaq's list,
 *  "Class C Capital Stock"), the class a single capital letter. */
const CLASS_MARK = / (?:\(Class [A-Z]\)|Class [A-Z](?: .*)?)$/;
/** A row's name without its one trailing share-class mark: "Alphabet Inc. (Class C)" and "Alphabet Inc. Class C Capital
 *  Stock" are "Alphabet Inc.". */
export const companyName = (name: string): string => name.replace(CLASS_MARK, "");
const bare = (s: string): string => s.replace(/\.[A-Z]+$/, "");
const root = (s: string): string => bare(s).replace(/[-.]?[A-Z]$/, "");
/** R1: two rows of one list are one company where (a) one symbol, without its exchange suffix, starts with the other or
 *  both have the same root (GOOG and GOOGL, FOX and FOXA, BRK-A and BRK-B), and (b) their names are equal, or equal once
 *  one trailing share-class mark is taken off each. A row with no name is a company of its own. */
export function sameCompany(a: { symbol: string; name?: string | null }, b: { symbol: string; name?: string | null }): boolean {
  if (a.symbol === b.symbol || !a.name || !b.name || companyName(a.name) !== companyName(b.name)) return false;
  const x = bare(a.symbol), y = bare(b.symbol);
  return x.startsWith(y) || y.startsWith(x) || root(x) === root(y);
}
/** R2: the line a company's row shows, first: the more traded, then the larger by Yahoo's cap, then the answer's order. */
export const rowLineFirst = (a: CoLine, b: CoLine): number => (b.turnover ?? 0) - (a.turnover ?? 0) || (b.mcap ?? 0) - (a.mcap ?? 0);
/** The answer's rows as companies (R1), each its lines with the line its row shows first (R2), in the order of the
 *  rows' names. */
export function companiesOf<T extends CoLine>(rows: ReadonlyArray<T>): T[][] {
  const byName = new Map<string, T[]>();
  for (const r of rows) { const k = companyName(r.name ?? ""), g = byName.get(k); if (g) g.push(r); else byName.set(k, [r]); }
  const out: T[][] = [];
  for (const group of byName.values()) {
    if (group.length === 1) { out.push(group); continue; }
    const used = new Set<number>();
    for (let i = 0; i < group.length; i++) {
      if (used.has(i)) continue;
      const cluster = [group[i]]; used.add(i);
      for (let j = i + 1; j < group.length; j++) if (!used.has(j) && sameCompany(group[i], group[j])) { cluster.push(group[j]); used.add(j); }
      cluster.sort(rowLineFirst);
      out.push(cluster);
    }
  }
  return out;
}
/** R3: a company's cap, the larger of its lines' (each carries the whole company's), never their sum; null where no line
 *  has one, 0 for a line that has none beside one that has. */
export const largest = (xs: ReadonlyArray<number | null | undefined>): number | null => (xs.some((v) => v != null) ? Math.max(...xs.map((v) => v ?? 0)) : null);
const pos = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
/** W_c: a company's share of the caps in Nasdaq's list as stored, the larger of its lines' shares above 0; 0 where none
 *  has one. */
export const weightOf = (c: ReadonlyArray<CoLine>): number => c.reduce((m, l) => (pos(l.weight) && l.weight > m ? l.weight : m), 0);
/** R4's D: the shares of the caps in Nasdaq's list that the lines beyond a company's first carry (each company's lines'
 *  shares above 0, less its own W_c). Exactly 0 where no company has two lines with a share. */
export const extraOf = (cs: ReadonlyArray<ReadonlyArray<CoLine>>): number => cs.reduce((a, c) => (c.length > 1 ? a + (c.reduce((s, l) => s + (pos(l.weight) ? l.weight : 0), 0) - weightOf(c)) : a), 0);
/** R4: a company's share of the caps in Nasdaq's list, each company once: W_c × 100 / (100 − D); the share as stored,
 *  exactly, where D = 0. */
export const onceShare = (w: number, d: number): number => (d === 0 ? w : (w * 100) / (100 - d));
/** "A and B", "A, B and C". */
export const listOf = (xs: ReadonlyArray<string>): string => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** The fields of an index_stats row SECTOR PERFORMANCE and FLOW BY SECTOR read. */
export interface SectorLine extends CoLine {
  sector: string | null; close: number; dma200: number | null; pct1d: number | null; pct1w: number | null; pct1m: number | null; pct3m: number | null; pct12m: number | null;
  adv_turnover?: number | null; mf_up?: number | null; mf_down?: number | null; mf_net?: number | null;
}
/** The lists whose `weight` is the publisher's own weight of each line (Nikkei's): each line its own constituent, its
 *  weight added and its move its own. Every other list's `weight` (NDX's) is a line's cap over the caps of its list. */
export const PUBLISHED_WEIGHTS: ReadonlyArray<string> = ["NK225"];
/** SECTOR PERFORMANCE and FLOW BY SECTOR (index_stats' `sectors`), R7: over companies where caps are shared out, a
 *  company in the sector of the line its row shows.
 *  - `weight` (Wt %): NDX each sector's companies' W_c × 100 / (100 − D); Nikkei's published weights added line by line.
 *  - `mcapShare` (Mkt cap %): each sector's companies' caps (the larger of each one's lines' Yahoo caps, M_c) over the
 *    list's.
 *  - `pct1d` to `pct12m`: each company once, at W_c (NDX), M_c (the other lists) or else 1, with its row line's move; a
 *    company whose row line has no move for a period is left out of it. Nikkei 225: each line by its own weight.
 *  - `n`, `above200`, `turnover`, `turnoverShare`, `flow`, `mfUp`, `mfDown`, `mfNet`: each line's own, added.
 *  A list with no company of two lines gets, field for field, what the server sent before C1-FIX. */
export function sectorsOf<T extends SectorLine>(idx: string, rows: ReadonlyArray<T>) {
  const published = PUBLISHED_WEIGHTS.includes(idx), companies = companiesOf(rows);
  // each company of two or more lines: its row line stands for it (its lines' values), every other line counts nothing
  const lead = new Map<T, T[]>(), rest = new Set<T>();
  for (const c of companies) if (c.length > 1) { lead.set(c[0], c); for (const l of c.slice(1)) rest.add(l); }
  const d = published ? 0 : extraOf(companies);
  const wTerm = (r: T): number => (published ? r.weight ?? 0 : rest.has(r) ? 0 : lead.has(r) ? largest(lead.get(r)!.map((l) => l.weight)) ?? 0 : r.weight ?? 0);
  const mTerm = (r: T): number => (rest.has(r) ? 0 : lead.has(r) ? largest(lead.get(r)!.map((l) => l.mcap)) ?? 0 : r.mcap ?? 0);
  const moveW = (r: T): number => { const c = lead.get(r); if (published || !c) return r.weight ?? r.mcap ?? 1; return c.some((l) => l.weight != null) ? largest(c.map((l) => l.weight))! : c.some((l) => l.mcap != null) ? largest(c.map((l) => l.mcap))! : 1; };
  const bySector = new Map<string, T[]>();
  for (const r of rows) { const k = r.sector ?? "Other"; bySector.set(k, [...(bySector.get(k) ?? []), r]); }
  // sector moves weighted by the published index weight where there is one (Nikkei 225), by each company's share of the
  // caps in Nasdaq's list on NDX, otherwise by market cap, so the sector figure matches what a cap-weighted sector index
  // would show; equal weight only as a last resort
  const wavg = (xs: T[], f: (r: T) => number | null) => { let s = 0, w = 0; for (const r of xs) { if (!published && rest.has(r)) continue; const v = f(r); if (v == null) continue; const ww = moveW(r); s += v * ww; w += ww; } return w ? s / w : null; };
  const totalTurn = rows.reduce((a, r) => a + (r.turnover ?? 0), 0), totalMcap = rows.reduce((a, r) => a + mTerm(r), 0);
  return [...bySector.entries()].map(([sector, xs]) => {
    const turnover = xs.reduce((a, r) => a + (r.turnover ?? 0), 0), advT = xs.reduce((a, r) => a + (r.adv_turnover ?? 0), 0), mcap = xs.reduce((a, r) => a + mTerm(r), 0);
    const wsum = xs.reduce((a, r) => a + wTerm(r), 0);
    return { sector, n: xs.length, weight: xs.some((r) => r.weight != null) ? (d === 0 ? wsum : (wsum * 100) / (100 - d)) : null, mcapShare: totalMcap ? (mcap / totalMcap) * 100 : null,
      pct1d: wavg(xs, (r) => r.pct1d), pct1w: wavg(xs, (r) => r.pct1w), pct1m: wavg(xs, (r) => r.pct1m), pct3m: wavg(xs, (r) => r.pct3m), pct12m: wavg(xs, (r) => r.pct12m), above200: xs.filter((r) => r.dma200 != null && r.close > r.dma200).length,
      turnover, turnoverShare: totalTurn ? (turnover / totalTurn) * 100 : null, flow: advT ? turnover / advT : null,   // flow = today's traded value vs the 3-month average
      mfUp: xs.reduce((a, r) => a + (r.mf_up ?? 0), 0), mfDown: xs.reduce((a, r) => a + (r.mf_down ?? 0), 0), mfNet: xs.some((r) => r.mf_net != null) ? xs.reduce((a, r) => a + (r.mf_net ?? 0), 0) : null };
  }).sort((a, b) => (b.pct1d ?? -1e9) - (a.pct1d ?? -1e9));
}
