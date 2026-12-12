// Share lines of one company (GOOG / GOOGL, FOX / FOXA, NWS / NWSA, BRK-A / BRK-B) are one company: lib/rules/company.ts
// R1, the server's rule copied (C1-FIX, 11 Dec 2026). Panels that list companies (MOVERS, HEAT MAP, the sector drawer)
// merge them into one row, the line R2 puts first (the more traded, then the larger by cap): its symbol, name and moves;
// its cap and its share of the caps in Nasdaq's list the larger of its lines' (each line carries the whole company's),
// never added; its turnover, volume and flows each line's added.
import { companiesOf, largest, listOf, sameCompany, sectorsOf, type SectorLine } from "./rules/company";

export { sameCompany };
export interface ClassRow { symbol: string; name: string; mcap?: number | null; weight?: number | null; turnover?: number | null; adv_turnover?: number | null; volume?: number | null; mf_net?: number | null; mf_up?: number | null; mf_down?: number | null }

/** Merges a company's lines (R1) into the row of its first line (R2), which keeps its symbol, name and moves; `classes`
 *  its lines' symbols, that line first. Its cap and its share the larger of its lines' (R3); its sizes of trading added. */
export function mergeClasses<T extends ClassRow>(rows: T[]): Array<T & { classes?: string[] }> {
  const out: Array<T & { classes?: string[] }> = [];
  for (const c of companiesOf(rows)) {
    if (c.length === 1) { out.push(c[0]); continue; }
    const p = { ...c[0] } as T & { classes?: string[] };
    const sum = (k: keyof ClassRow) => c.some((x) => x[k] != null) ? c.reduce((a, x) => a + ((x[k] as number | null | undefined) ?? 0), 0) : null;
    // the cap and the share of the caps are the whole company's on every line: the larger, never added
    p.mcap = largest(c.map((x) => x.mcap));
    if (c.some((x) => x.weight != null)) p.weight = largest(c.map((x) => x.weight));
    p.turnover = sum("turnover"); p.adv_turnover = sum("adv_turnover"); p.volume = sum("volume"); p.mf_net = sum("mf_net"); p.mf_up = sum("mf_up"); p.mf_down = sum("mf_down");
    p.classes = c.map((x) => x.symbol);
    out.push(p);
  }
  return out;
}

/** The figures of SECTOR PERFORMANCE's rows that the rule decides. */
type SectorFigures = { sector: string; weight: number | null; mcapShare?: number | null; pct1d: number | null; pct1w: number | null; pct1m: number | null; pct3m: number | null; pct12m: number | null };
const KEYS = ["weight", "mcapShare", "pct1d", "pct1w", "pct1m", "pct3m", "pct12m"] as const;
const near = (a: number | null | undefined, b: number | null | undefined): boolean => (a == null || b == null ? (a ?? null) === (b ?? null) : Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)));
/** R10: the lines of each company of two or more in the answer's rows ("GOOGL and GOOG"; several joined by "; "), where
 *  the answer's sectors are the one rule's (lib/rules/company.ts sectorsOf on those rows): SECTOR PERFORMANCE's
 *  tooltips then say such a company counts once. Null where the rows hold none, or the sectors are not the rule's (a
 *  server of before, which added each line): the tooltips then keep their words of before. */
export function onceHere(idx: string, rows: ReadonlyArray<SectorLine>, sectors: ReadonlyArray<SectorFigures>): string | null {
  const many = companiesOf(rows).filter((c) => c.length > 1);
  if (!many.length) return null;
  const want = sectorsOf(idx, rows);
  if (want.length !== sectors.length) return null;
  for (const w of want) {
    const got = sectors.find((x) => x.sector === w.sector);
    if (!got || !KEYS.every((k) => near(w[k], got[k]))) return null;
  }
  return many.map((c) => listOf(c.map((l) => l.symbol))).join("; ");
}
