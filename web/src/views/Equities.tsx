import { INDICES, indexPages } from "../lib/indices";
import { usePreviewAccount } from "../lib/paper";
import { KeyDataLink, PricedCount } from "../components/IndexLink";
import { zoomNow } from "../lib/prefs";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Empty, Panel, ReadEmpty, SrcParts } from "../components/Panel";
import { ChartPanel, type ChartPeriod } from "../components/ChartPanel";
import { PeriodBar } from "../components/PeriodBar";
import { Pick } from "../components/Pick";
import type { SigmaWindow } from "../components/SigmaChart";
import { Treemap, type TreeGroup } from "../components/Treemap";
import { hideCard, money, openAsset, showCard } from "../components/CompanyCard";
import { SectorDrawer } from "../components/SectorDrawer";
import { Bars } from "../components/Bars";
import { BreadthChart } from "../components/BreadthChart";
import { Star } from "../components/Star";
import { useApi } from "../lib/useApi";
import { keepKey } from "../lib/keep";
import type { TableRow } from "../lib/types";
import { fmtNum, fmtPct, fmtSigned, signCls, stockDecimals } from "../lib/fmt";
import { fmtDate, fmtDayMon, fmtStamp, fmtWhen } from "../lib/time";
import { aboveStartTip, SIGMA_1D_MEMBER, sigma1dMemberTip, breadthCaption, breadthTip, DRIVERS, indexName, MEMBERS_SOURCE, membersLine, membersShort, MKT_CAP, MKT_CAP_TIP, mcapShareTip, NO_SHORT_TEXT, NO_SHORT_TITLE, pastMembers, PERIOD, sectorsTip, VS_200D, VS_50D, weightTip } from "../lib/labels";
import { PersonalUse } from "../components/PersonalUse";
import { mergeClasses, onceHere } from "../lib/classes";
import { RANGE_52W } from "./Market";
import { sectorShort } from "../lib/sectors";
import { RowLimit, useFitsLine } from "../components/LimitChip";
import { useLimitChip, type Lim } from "../lib/limit";
import { usePhone } from "../lib/phone";
import { drawsMemberSigma, memberSigmaCell, memberSigmaTip } from "../lib/membersigma";
import { CONTRIB, CONTRIB_CAPTION, contribCell, contribTip, drawsContrib, drawsTaiexPart, fiveOf, TAIEX_PART, TAIEX_PART_TIP, type ContribRow } from "../lib/contrib";
import { Sig } from "../components/Sig";

export { INDICES, type IndexId } from "../lib/indices";
/** The pages the INDEX picker offers here (lib/indices.ts: NASDAQ 100's behind its switch), drawn again when the server's
 *  word on the preview list arrives; an address of a page not among them opens INDICES[1], as an unknown one does. */
export function useIndexPages() { usePreviewAccount(); const pages = indexPages(); return { pages, of: (sub: string) => pages.find((i) => i.id === sub) ?? INDICES[1] }; }

export interface StatRow {
  symbol: string; name: string; sector: string | null; weight: number | null; d: string; close: number; prev: number | null;
  pct1d: number | null; pct1w: number | null; pct1m: number | null; pct3m: number | null; pct6m?: number | null; pct12m: number | null; pct36m?: number | null;
  industry?: string | null; dma50: number | null; dma200: number | null; hi52: number | null; lo52: number | null; shortRatio?: number | null; shortHolders?: number | null;
  mcap?: number | null; volume?: number | null; adv3m?: number | null; turnover?: number | null; adv_turnover?: number | null; mf_up?: number | null; mf_down?: number | null; mf_net?: number | null; mf_d?: string | null;
  /** A Tokyo list's row while the print it shows is at its daily limit (since 24 Nov 2026, slice L-2): the chip, drawn
   *  since L-4 behind its switch (lib/limit.ts; components/LimitChip.tsx RowLimit). */
  lim?: Lim;
  /** The member's 1D in σ and the changes it is measured against, under the market table's names (since 11 Dec 2026,
   *  IDX-2σb: supabase/functions/_shared/sigma.ts memberDay); absent from a server of before (lib/membersigma.ts). */
  z1d?: number | null; zN?: number | null; zFrom?: string | null; zTo?: string | null;
}
/** Whether MOVERS and SCREENER draw the 1D σ column (IDX-2σb): where a row of the answer carries changes stored for its
 *  close (rule S: a server from before sends none, and a list not yet booked with σ has none; then there is no column,
 *  lib/membersigma.ts), on a computer only: the classic phone layout, which
 *  draws this page on a phone's screen, has no room for it beside the name, nor has the phone layout's line. The rule is
 *  lib/membersigma.ts drawsMemberSigma, which the logic checks read. MOVERS draws it, besides, only where a list has
 *  room for its widest figures, by the list's own width (styles/tokens.css, `table.mvT.eqmv.sg`: a container query, so
 *  it follows a resize and a change of text size at once; the re-check's I2br-W2). */
export const useMemberSigma = (rows: StatRow[]): boolean => drawsMemberSigma(usePhone(), rows);
/** Whether EQUITIES draws the limit chip of a row (slice L-4; behind its switch, lib/limit.ts): on a computer, never in
 *  the classic phone layout, which draws this page on a phone's screen and no chip anywhere (as WATCHLIST, L-3c). */
export const useRowLimits = (): boolean => { const on = useLimitChip(), phone = usePhone(); return on && !phone; };
export interface SectorRow { sector: string; n: number; weight: number | null; mcapShare?: number | null; pct1d: number | null; pct1w: number | null; pct1m: number | null; pct3m: number | null; pct12m: number | null; above200: number; turnover?: number | null; turnoverShare?: number | null; flow?: number | null; mfUp?: number | null; mfDown?: number | null; mfNet?: number | null }
export interface IndexStats {
  idx: string; asOf: string | null; quoteAt?: string | null; mfAt?: string | null; mfD?: string | null; rows: StatRow[];
  /** Set while the list's market is open: the rows' price and 1D change are today's (the quotes of `asOf`, pulled
   *  every ten to twenty minutes); changes over longer periods are still measured to the last close. */
  live?: { asOf: string; n: number } | null;
  breadth: { n: number; adv: number; dec: number; above50: number; above200: number; newHi: number; newLo: number; over2: number; under2: number } | null;
  sectors: SectorRow[]; movers: { top: StatRow[]; bottom: StatRow[] };
  shorts: { d: string; avgRatio: number; top: Array<{ symbol: string; name: string; ratio: number }>; history?: Array<{ d: string; v: number | null }> } | null;
  /** The list's own count and date as the Monitor holds it (IDX-1a-1; `constituents`): absent from a server of before,
   *  and then no members line claims a date. */
  members?: { n: number; asOf: string | null } | null;
}
/** The date of the list's members ("24 Nov 2026" and "24 Nov"), where the server gives it. */
export const membersDate = (s: IndexStats | null): { d: string | null; dm: string | null } => { const a = s?.members?.asOf; return a ? { d: fmtDate(a), dm: fmtDayMon(a) } : { d: null, dm: null }; };
export interface BreadthRow { d: string; n: number; adv: number; dec: number; above50: number; above200: number; new_hi: number; new_lo: number }
export interface JpShorts {
  idx: string; market: Array<{ d: string; ratio: number | null; restricted: number | null; total: number | null }>; sectorsAsOf: string | null; sectors: Array<{ sector: string; ratio: number | null; total: number | null }>;
  positions: { asOf: string | null; names: number; covered: number; avgRatio: number | null; top: Array<{ symbol: string; name: string; sector: string | null; holders: number; ratio: number; d: string }>; history?: Array<{ d: string; v: number | null }>; namesHistory?: Array<{ d: string; v: number | null }> };
  margin: Array<{ d: string; sellShares: number | null; sellValue: number | null; buyShares: number | null; buyValue: number | null }>;
}

/** FLOW BY SECTOR's short source line: its cells are bare ("12.3bn"), so the currency is their unit and stays, with
 *  both as-of times; the index's name goes (the designer's B.0.3). */
const flowShort = (ccy: string, turnover: string, net: string, badge: ReactNode): ReactNode[] => {
  const xs: ReactNode[] = [ccy, turnover, net].filter((x) => x !== "");
  if (badge && xs.length) xs[xs.length - 1] = <>{xs[xs.length - 1]}{badge}</>;
  return xs;
};
// TWSE's list (TAIEX's stand-in, IDX-4b): TWD. Drawn only on TAIEX's page, which is behind its switch until slice 11, whose
// gate holds three weekdays of IDX-4a-2's runs with every priced `.TW` quote in TWD (C/idx-workorder.md §6.2 (c), A-8,
// D-R10). The server's alert currency table (newsalerts.ts) is not this one and does not carry TWSE (ledger I4a2-N3)
export const CCY: Record<string, string> = { SP500: "USD", NDX: "USD", NK225: "JPY", TOPIX: "JPY", KOSPI200: "KRW", HSI: "HKD", SSE180: "CNY", TWSE: "TWD" };
const UP_RGB = "63,208,126", DN_RGB = "255,77,66";
const shade = (v: number | null | undefined, full = 6) => (v == null || v === 0 ? undefined : `rgba(${v > 0 ? UP_RGB : DN_RGB},${(Math.min(1, Math.abs(v) / full) * 0.55).toFixed(3)})`);
const flowShade = (v: number | null | undefined, full = 3) => (v == null || v === 0 ? undefined : v > 0 ? `rgba(31,209,193,${(Math.min(1, v / full) * 0.5).toFixed(3)})` : `rgba(138,135,126,${(Math.min(1, -v / full) * 0.4).toFixed(3)})`);
export const pos52 = (r: StatRow) => (r.hi52 != null && r.lo52 != null && r.hi52 > r.lo52 ? ((r.close - r.lo52) / (r.hi52 - r.lo52)) * 100 : null);
export const vs = (close: number, dma: number | null) => (dma == null || dma === 0 ? null : (close / dma - 1) * 100);
/** A tile-sized company name: drops legal suffixes and keeps the first words. */
export const shortName = (n: string) => n.replace(/[,.]?\s*(Corporation|Corp\.?|Co\.,? Ltd\.?|Co\.?|Company|Holdings?|Hldgs\.?|Group|Inc\.?|Incorporated|Ltd\.?|Limited|plc|PLC|AG|SE|NV|N\.V\.|S\.A\.|SA|KK|K\.K\.|株式会社|ホールディングス)\s*$/i, "").replace(/[,.]?\s*(Corporation|Corp\.?|Co\.,? Ltd\.?|Holdings?|Inc\.?|Ltd\.?|Limited)\s*$/i, "").trim().slice(0, 18);
export const signed = (v: number | null | undefined) => { if (v == null) return "–"; const m = money(Math.abs(v)); return `${/[1-9]/.test(m) ? (v > 0 ? "+" : v < 0 ? "−" : "") : ""}${m}`; };

const Name = ({ r }: { r: { symbol: string; name: string }; sub?: boolean }) => <span className="lnk" title={r.symbol} onMouseEnter={(e) => showCard(r.symbol, e)} onMouseLeave={hideCard} onClick={() => openAsset(r.symbol)}>{r.name}</span>;

// ---- market breadth as a table by period ----
export const PERIODS = [["1D", "pct1d", 1], ["1W", "pct1w", 7], ["1M", "pct1m", 31], ["3M", "pct3m", 92], ["6M", "pct6m", 183], ["12M", "pct12m", 366], ["36M", "pct36m", 1096]] as const;
function BreadthTable({ s, hist }: { s: IndexStats; hist: BreadthRow[] }) {
  const b = s.breadth!;
  const cols = PERIODS.map(([label, key, days]) => {
    const vals = s.rows.map((r) => r[key] ?? null).filter((v): v is number => v != null).sort((a, c) => a - c);
    const up = vals.filter((v) => v > 0).length, down = vals.filter((v) => v < 0).length;
    const median = vals.length ? vals[Math.floor(vals.length / 2)] : null;
    const mean = vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : null;
    const target = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
    const then = label === "1D" ? hist[hist.length - 1] ?? null : [...hist].reverse().find((h) => h.d <= target) ?? null;
    return { label, n: vals.length, up, down, median, mean, then };
  });
  const pc = (num: number, den: number) => (den ? `${Math.round((num / den) * 100)}%` : "–");
  return (
    <>
      <div className="krow">
        <span><span className="k">Advancers today</span><span className="v">{b.adv}<span className="mut" style={{ fontSize: 11, fontWeight: 400 }}> / {b.dec} down</span></span></span>
        <span><span className="k">Above 50D</span><span className="v">{pc(b.above50, b.n)}</span></span>
        <span><span className="k">Above 200D</span><span className="v">{pc(b.above200, b.n)}</span></span>
        <span><span className="k">52W highs / lows</span><span className="v">{b.newHi} / {b.newLo}</span></span>
        <span><span className="k">Up / down ≥ 2%</span><span className="v">{b.over2} / {b.under2}</span></span>
      </div>
      <table className="secT brT">
        <thead><tr><th className="l">{PERIOD}</th>{cols.map((c) => <th key={c.label}>{c.label}</th>)}</tr></thead>
        <tbody>
          <tr><td className="l">Names up</td>{cols.map((c) => <td key={c.label} className="num up" style={{ background: shade((c.up / (c.n || 1)) * 100 - 50, 50) }}>{pc(c.up, c.n)}</td>)}</tr>
          <tr><td className="l">Names down</td>{cols.map((c) => <td key={c.label} className="num dn">{pc(c.down, c.n)}</td>)}</tr>
          <tr><td className="l">Median move</td>{cols.map((c) => <td key={c.label} className={`num ${signCls(c.median, 1)}`}>{fmtPct(c.median, 1)}</td>)}</tr>
          <tr><td className="l">Average move</td>{cols.map((c) => <td key={c.label} className={`num ${signCls(c.mean, 1)}`}>{fmtPct(c.mean, 1)}</td>)}</tr>
          <tr className="sep"><td className="l" title={aboveStartTip(b.n, 50, s.idx)}>Above 50D, window start</td>{cols.map((c) => <td key={c.label} className="num">{c.then ? pc(c.then.above50, c.then.n) : "–"}</td>)}</tr>
          <tr><td className="l" title={aboveStartTip(b.n, 200, s.idx)}>Above 200D, window start</td>{cols.map((c) => <td key={c.label} className="num">{c.then ? pc(c.then.above200, c.then.n) : "–"}</td>)}</tr>
          <tr><td className="l">52W highs / lows, window start</td>{cols.map((c) => <td key={c.label} className="num mut">{c.then ? `${c.then.new_hi} / ${c.then.new_lo}` : "–"}</td>)}</tr>
          <tr><td className="l mut">Session</td>{cols.map((c) => <td key={c.label} className="num mut" style={{ fontSize: 9.5 }}>{fmtDate(c.then?.d)}</td>)}</tr>
        </tbody>
      </table>
      <div className="brnote mut" id="br-members">{pastMembers(b.n, true, s.idx)}</div>
    </>
  );
}

// ---- flow by sector: turnover against the three-month pattern, plus the day's net money flow ----
function SectorFlow({ s, onSector }: { s: IndexStats; onSector: (sector: string) => void }) {
  const xs = s.sectors.filter((x) => x.turnover != null && x.turnover > 0);
  if (!xs.length) return <Empty title="Turnover not loaded yet">The flow job refreshes volume and market cap every ten minutes during the session.</Empty>;
  const total = xs.reduce((a, x) => a + (x.turnover ?? 0), 0);
  const avgOf = (x: SectorRow) => (x.flow && x.turnover ? x.turnover / x.flow : null);
  const totalAvg = xs.reduce((a, x) => a + (avgOf(x) ?? 0), 0);
  const rows = [...xs].map((x) => { const avg = avgOf(x); const share = (x.turnover! / total) * 100; const avgShare = avg != null && totalAvg ? (avg / totalAvg) * 100 : null; return { ...x, share, avgShare, dShare: avgShare == null ? null : share - avgShare }; }).sort((a, b) => b.turnover! - a.turnover!);
  const maxShare = Math.max(...rows.map((r) => r.share));
  const hasMf = rows.some((r) => r.mfNet != null);
  const totMf = rows.reduce((a, r) => a + (r.mfNet ?? 0), 0);
  const maxMf = Math.max(1, ...rows.map((r) => Math.abs(r.mfNet ?? 0)));
  return (
    <table className="secT flowT">
      <thead><tr><th className="l">Sector</th><th>Turnover</th><th className="l" style={{ width: "16%" }}>Share</th><th>Share %</th><th>Avg %</th><th>Δ pp</th><th>Day / avg</th>{hasMf && <th title="Net money flow: the day's turnover signed by the move from the previous close and scaled by the day's range, capped at ±1. A move as large as the range counts the whole turnover as in- or outflow; a flat day counts nothing. One session only: it does not follow the PERIOD selector.">Net flow 1D</th>}{hasMf && <th className="l" style={{ width: "14%" }} />}<th>1D %</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.sector}>
            <td className="l"><span className="lnk" onClick={() => onSector(r.sector)}>{r.sector}</span></td>
            <td className="num">{money(r.turnover)}</td>
            <td><span className="bbar" title={`${r.share.toFixed(1)}% of the day's turnover${r.avgShare != null ? ` · ${r.avgShare.toFixed(1)}% on average` : ""}`}><span style={{ width: `${(r.share / maxShare) * 100}%`, background: "var(--cyan)" }} />{r.avgShare != null && <i className="mark" style={{ left: `${Math.min(100, (r.avgShare / maxShare) * 100)}%` }} />}</span></td>
            <td className="num">{r.share.toFixed(1)}</td>
            <td className="num mut">{r.avgShare == null ? "–" : r.avgShare.toFixed(1)}</td>
            <td className="num" style={{ background: flowShade(r.dShare) }}>{fmtSigned(r.dShare, 1)}</td>
            <td className="num" style={{ background: flowShade(r.flow == null ? null : (r.flow - 1) * 3, 3) }}>{r.flow == null ? "–" : `${r.flow.toFixed(2)}×`}</td>
            {hasMf && <td className={`num ${signCls(r.mfNet, 0)}`}>{signed(r.mfNet)}</td>}
            {hasMf && <td><span className="mfbar"><span className="mid" />{r.mfNet != null && <span className={r.mfNet >= 0 ? "pos" : "neg"} style={{ width: `${(Math.abs(r.mfNet) / maxMf) * 50}%` }} />}</span></td>}
            <td className={`num ${signCls(r.pct1d, 1)}`} style={{ background: shade(r.pct1d, 4) }}>{fmtPct(r.pct1d, 1)}</td>
          </tr>
        ))}
        <tr className="tot"><td className="l">Index</td><td className="num">{money(total)}</td><td /><td className="num">100</td><td className="num mut">100</td><td /><td className="num">{totalAvg ? `${(total / totalAvg).toFixed(2)}×` : "–"}</td>{hasMf && <td className={`num ${signCls(totMf, 0)}`}>{signed(totMf)}</td>}{hasMf && <td />}<td /></tr>
      </tbody>
    </table>
  );
}

function Sectors({ s, onSector, here }: { s: IndexStats; onSector: (sector: string) => void; here: string | null }) {
  const hasW = s.sectors.some((x) => x.weight != null), hasM = s.sectors.some((x) => x.mcapShare != null);
  // each weight column says what it is (F-1, the designer's §2.2): Nikkei's published weights, or each sector's share of
  // the caps in Nasdaq's list (its head keeps "Wt %" while the owner's Q2 is open), and Yahoo's caps; the weights with no
  // date, as live: the list's date is not theirs (B-1 of the check of IDX-1a-2). `here` (C1-FIX): the lines of each
  // company of two share classes the answer's sectors count once, named in the words (lib/classes.ts onceHere)
  const wTip = weightTip(s.idx, here), mTip = mcapShareTip(s.quoteAt ? fmtStamp(s.quoteAt) : null, s.idx, here);
  return (
    <table className="secT">
      <thead><tr><th className="l">Sector</th><th>N</th>{hasW && <th title={wTip}>Wt %</th>}{hasM && <th title={mTip}>{MKT_CAP} %</th>}<th>1D</th><th>1W</th><th>1M</th><th>3M</th><th>12M</th><th title="Share of the sector's names above their 200-day average">&gt;200D</th></tr></thead>
      <tbody>{s.sectors.map((x) => <tr key={x.sector}><td className="l"><span className="lnk" onClick={() => onSector(x.sector)}>{x.sector}</span></td><td className="num mut">{x.n}</td>{hasW && <td className="num mut">{x.weight == null ? "–" : x.weight.toFixed(1)}</td>}{hasM && <td className="num mut">{x.mcapShare == null ? "–" : x.mcapShare.toFixed(1)}</td>}
        {([x.pct1d, x.pct1w, x.pct1m, x.pct3m, x.pct12m] as Array<number | null>).map((v, i) => <td key={i} className={`num ${signCls(v, 1)}`} style={{ background: shade(v, i === 0 ? 4 : i < 3 ? 8 : 25) }}>{fmtPct(v, 1)}</td>)}
        <td className="num mut">{x.n ? `${Math.round((x.above200 / x.n) * 100)}%` : "–"}</td></tr>)}</tbody>
    </table>
  );
}

/** One list of MOVERS, headed NAME · SECTOR · LAST · 1D · 1W (the designer's D-04, 19 Nov 2026: the fifth column was
 *  the 1W change and nothing said so), and 1D σ where the answer carries it (`sigOn`; IDX-2σb, the designer's R4: each
 *  member's 1D in σ, its window on the cell's tooltip) and the list has room for its widest figures (tokens.css,
 *  `table.mvT.eqmv.sg`, by the list's width: under it the column's cells are not drawn and the list is as without it).
 *  The sector goes first when the list is narrow (`.mvwrap`); 1D σ takes its room from LAST, 1D and 1W, never from
 *  NAME or SECTOR. On NASDAQ 100's page (`cbOn`; IDX-3c, the designer's W-10 Ruling 1) a last column, Contrib.: each
 *  member's 1D times its share of the caps in Nasdaq's list, in pp, an estimate (lib/contrib.ts), its mark and unit in the
 *  list's caption; drawn, caption suffix and all, only where the list has room for it with its head (tokens.css,
 *  `.mvwrap.cb`), its room from LAST, 1D, 1W and 1D σ, never from NAME or SECTOR; its head's tooltip says each company
 *  counts once only where every member of the list is priced (lib/contrib.ts contribTip, C1F-1). On any other page
 *  neither the head, its tooltip, the caption's suffix nor a cell is in the page. */
function Movers({ rows, title, s, limOn, sigOn, cbOn, bySymbol }: { rows: Array<StatRow & { classes?: string[] }>; title: string; s: IndexStats; limOn: boolean; sigOn: boolean; cbOn: boolean; bySymbol: ReadonlyMap<string, ContribRow> }) {
  const live = s.live ? `today's quotes of ${fmtStamp(s.live.asOf)}` : null;
  return (
    <div className={`mvwrap${cbOn ? (sigOn ? " cb cbs" : " cb") : ""}`}>
      <div className="minih">{title}{cbOn && <span className="c-cbcap"> · {CONTRIB_CAPTION}</span>}</div>
      <table className={`secT mvT eqmv${sigOn ? " sg" : ""}`}>
        <thead><tr>
          <th className="l c-nm">Name</th><th className="l c-sec">Sector</th>
          <th className="c-px" title={live ? `Price: ${live}` : `Close of ${fmtDate(s.asOf)}`}>Last</th>
          <th className="c-ch" title={live ? `INTRADAY: today's move so far, from ${live}` : `Change from the previous close to the close of ${fmtDate(s.asOf)}`}>1D</th>
          <th className="c-ch" title={`Change over one week, to the close of ${fmtDate(s.asOf)}`}>1W</th>
          {sigOn && <th className="c-sg" title={sigma1dMemberTip(s.idx)}><Sig>{SIGMA_1D_MEMBER}</Sig></th>}
          {cbOn && <th className="c-cb" title={contribTip(s.rows, s.members)}>{CONTRIB}</th>}
        </tr></thead>
        {/* the limit chip at the end of NAME (slice L-4; the designer's §3.1), laid over the cell so that no row or column
            changes, and only where the whole name stands beside it (components/LimitChip.tsx RowLimit, "line") */}
        <tbody>{rows.map((r) => { const lim = limOn ? r.lim ?? null : null; return <tr key={r.symbol}><td className={`l nm c-nm${lim ? " lim1" : ""}`} title={`${r.name} (${r.symbol})`}><Name r={r} />{lim && <RowLimit lim={lim} form="line" name={r.name} onName={{ enter: (e) => showCard(r.symbol, e), leave: hideCard, click: () => openAsset(r.symbol) }} />}</td><td className="l mut nm c-sec" title={r.sector ?? ""}>{r.sector ?? ""}</td><td className="num c-px">{fmtNum(r.close, stockDecimals(r.close))}</td><td className={`num c-ch ${signCls(r.pct1d, 1)}`}>{fmtPct(r.pct1d, 1)}</td><td className={`num c-ch ${signCls(r.pct1w, 1)}`}>{fmtPct(r.pct1w, 1)}</td>{sigOn && <td className={`num c-sg ${signCls(r.z1d, 1)}`} title={memberSigmaTip(r)}>{memberSigmaCell(r)}</td>}{cbOn && (() => { const c = contribCell(r, bySymbol); return <td className={`num c-cb ${c.cls}`} title={c.tip}>{c.text}</td>; })()}</tr>; })}</tbody>
      </table>
    </div>
  );
}

/** Market-cap-weighted treemap: names grouped by sector, no gaps, solid white text. Hover = company card, click = asset page. */
export function HeatMap({ s, rows, height }: { s: IndexStats; rows: StatRow[]; height?: number }) {
  const groups = useMemo<TreeGroup[]>(() => {
    const hasM = rows.some((r) => r.mcap != null && r.mcap > 0), hasW = rows.some((r) => r.weight != null && r.weight > 0);
    const minM = hasM ? Math.min(...rows.filter((r) => r.mcap != null && r.mcap > 0).map((r) => r.mcap!)) : 1;
    const size = (r: StatRow) => (hasM ? (r.mcap && r.mcap > 0 ? r.mcap : minM) : hasW ? (r.weight && r.weight > 0 ? r.weight : 0.01) : 1);
    const by = new Map<string, StatRow[]>();
    for (const r of rows) { const k = r.sector ?? "Other"; by.set(k, [...(by.get(k) ?? []), r]); }
    return [...by.entries()].map(([sector, rs]) => ({ id: sector, label: sector, leaves: rs.map((r) => ({ id: r.symbol, label: shortName(r.name), name: shortName(r.name), value: size(r), pct: r.pct1d, title: r.name })) }));
  }, [rows, s.idx]);
  return <Treemap groups={groups} height={height ?? (document.body.classList.contains("term") ? "fill" : Math.max(640, Math.min(900, Math.round((window.innerWidth / zoomNow()) * 0.42))))} onEnter={(id, e) => showCard(id, e)} onLeave={hideCard} onClick={openAsset} />;
}

// ---- Japan short selling (JPX) ----
/** SHORT INTEREST for a Tokyo list (JPX): three columns at natural height, nothing in a box of its own (D-07; the
 *  panel was a 188-px box over 538 px of content): the market's short-selling share with its chart; the largest
 *  reported positions, headed; the share by sector, then the margin balances. One column on a phone. */
export function JpShortPanel({ idx }: { idx: string }) {
  const j = useApi<JpShorts>("jp_shorts", { idx }, 0);
  const d = j.data;
  if (!d) return <ReadEmpty read={j} title="Loading JPX short data" wait="Loading JPX short data" />;   // ERR-2: "Not read" where it failed
  const last = d.market[d.market.length - 1] ?? null;
  const avg = (n: number) => { const xs = d.market.slice(-n).map((m) => m.ratio).filter((v): v is number => v != null); return xs.length ? xs.reduce((a, v) => a + v, 0) / xs.length : null; };
  const mg0 = d.margin[0], mg1 = d.margin[1];
  const wow = (a: number | null | undefined, b: number | null | undefined) => (a != null && b ? fmtSigned(((a - b) / b) * 100, 1, "%") : "–");
  return (
    <div className="msg3" id="eq-short">
      <div>
        <div className="minih">TSE short-selling share</div>
        <div className="krow">
          <span><span className="k">Short-selling share · <span className="nb">{fmtDate(last?.d)}</span></span><span className="v">{last?.ratio == null ? "–" : `${last.ratio.toFixed(1)}%`}</span></span>
          <span><span className="k">5-day / 20-day avg</span><span className="v" style={{ fontSize: 13 }}>{avg(5)?.toFixed(1) ?? "–"}% / {avg(20)?.toFixed(1) ?? "–"}%</span></span>
          <span><span className="k">Reported positions ≥0.5% · <span className="nb">{fmtDate(d.positions.asOf)}</span></span><span className="v" style={{ fontSize: 13 }}>{d.positions.names} of {d.positions.covered} names</span></span>
        </div>
        <div className="minih">Share of TSE turnover sold short, daily · 12 months</div>
        <Bars data={d.market.map((m) => ({ d: m.d, v: m.ratio }))} fmt={(v) => `${v.toFixed(1)}%`} baseline={avg(20)} height={120} />
      </div>
      <div>
        <div className="minih">Largest reported positions (holders ≥ 0.5%) · <span className="nb">{fmtDate(d.positions.asOf)}</span></div>
        <table className="secT shpos"><thead><tr><th className="l">Name</th><th className="l sec">Sector</th><th title="Holders reporting a short position of 0.5% or more">Holders</th><th title="Their short positions together, as a share of the shares outstanding">% of shares</th><th className="dt" title="The latest report among them">Date</th></tr></thead>
          <tbody>{d.positions.top.slice(0, 12).map((p) => { const sc = sectorShort(p.sector, 25); return <tr key={p.symbol}><td className="l nm"><Name r={p} /></td><td className="l mut sec" title={sc.full}>{sc.text}</td><td className="num mut">{p.holders}</td><td className="num">{(p.ratio * 100).toFixed(2)}%</td><td className="num mut dt">{fmtDate(p.d)}</td></tr>; })}</tbody></table>
      </div>
      <div>
        <div className="minih">Short-selling share by sector · <span className="nb">{fmtDate(d.sectorsAsOf)}</span></div>
        <table className="secT"><thead><tr><th className="l">Sector</th><th title="The sector's TSE turnover that day, JPY">Turnover</th><th title="Short selling's share of that turnover">Short %</th></tr></thead><tbody>{[...d.sectors.slice(0, 6), ...d.sectors.slice(-4)].map((x, i) => { const sc = sectorShort(x.sector); return <tr key={x.sector + i}><td className="l wrap" title={sc.full}>{sc.text}</td><td className="num mut">{money(x.total == null ? null : x.total * 1e6)}</td><td className="num" style={{ background: shade((x.ratio ?? 0) - (last?.ratio ?? 0), 15) }}>{x.ratio == null ? "–" : `${x.ratio.toFixed(1)}%`}</td></tr>; })}</tbody></table>
        {mg0 && (
          <>
            <div className="minih" style={{ marginTop: 8 }}>Margin balances, market total · week to <span className="nb">{fmtDate(mg0.d)}</span></div>
            <table className="secT"><tbody>
              <tr><td className="l">Shares sold short (売残)</td><td className="num">{money((mg0.sellValue ?? 0) * 1e6)} JPY</td><td className={`num ${signCls(mg0.sellValue != null && mg1?.sellValue ? ((mg0.sellValue - mg1.sellValue) / mg1.sellValue) * 100 : null, 1)}`}>{wow(mg0.sellValue, mg1?.sellValue)}</td></tr>
              <tr><td className="l">Bought on margin (買残)</td><td className="num">{money((mg0.buyValue ?? 0) * 1e6)} JPY</td><td className={`num ${signCls(mg0.buyValue != null && mg1?.buyValue ? ((mg0.buyValue - mg1.buyValue) / mg1.buyValue) * 100 : null, 1)}`}>{wow(mg0.buyValue, mg1?.buyValue)}</td></tr>
              <tr><td className="l">Buy / sell ratio (倍率)</td><td className="num">{mg0.buyShares && mg0.sellShares ? (mg0.buyShares / mg0.sellShares).toFixed(2) : "–"}×</td><td className="num mut">{mg1?.buyShares && mg1.sellShares ? `${(mg1.buyShares / mg1.sellShares).toFixed(2)}× prior` : ""}</td></tr>
            </tbody></table>
          </>
        )}
      </div>
    </div>
  );
}

type SortKey = "symbol" | "name" | "sector" | "close" | "pct1d" | "z1d" | "pct1w" | "pct1m" | "pct3m" | "pct12m" | "vs50" | "vs200" | "pos52" | "shortRatio" | "mcap" | "turnover" | "volRel" | "mf_net";
/** SCREENER: every member, sortable by each column; 1D σ right after 1D where the answer carries it (`sigOn`, IDX-2σb). */
function Screener({ s, limOn, sigOn }: { s: IndexStats; limOn: boolean; sigOn: boolean }) {
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("All");
  const [above200, setAbove200] = useState(false);
  const [nearHi, setNearHi] = useState(false);
  const [nearLo, setNearLo] = useState(false);
  // the filter chips "at limit up" and "at limit down" (slice L-4; A's spec §0.2), on a Tokyo list with the chip's
  // switch on: the rows whose print is at that limit, as the server marks them (`lim`). Where they would take the filter
  // line onto one more line (a large text size), they are not shown, and filter nothing (useFitsLine)
  const [limSide, setLimSide] = useState<"up" | "down" | null>(null);
  const bar = useRef<HTMLDivElement>(null), jpLim = limOn && (s.idx === "NK225" || s.idx === "TOPIX"), fits = useFitsLine(bar, jpLim), side = jpLim && fits !== false ? limSide : null;
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "pct1d", dir: -1 });
  const sectors = useMemo(() => ["All", ...[...new Set(s.rows.map((r) => r.sector ?? "Other"))].sort()], [s.rows]);
  const hasShort = s.rows.some((r) => r.shortRatio != null), hasM = s.rows.some((r) => r.mcap != null), hasT = s.rows.some((r) => r.turnover != null), hasF = s.rows.some((r) => r.mf_net != null);
  const jp = s.idx === "NK225" || s.idx === "TOPIX";
  const volRel = (r: StatRow) => (r.volume != null && r.adv3m ? (r.volume / r.adv3m) * 100 : null);
  const val = (r: StatRow, k: SortKey): number | string | null => k === "vs50" ? vs(r.close, r.dma50) : k === "vs200" ? vs(r.close, r.dma200) : k === "pos52" ? pos52(r) : k === "shortRatio" ? (r.shortRatio == null ? null : r.shortRatio * 100) : k === "volRel" ? volRel(r) : k === "mcap" || k === "turnover" || k === "mf_net" || k === "z1d" ? (r[k] ?? null) : (r[k] as number | string | null);
  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const f = s.rows.filter((r) => (sector === "All" || (r.sector ?? "Other") === sector) && (!qq || r.symbol.toLowerCase().includes(qq) || r.name.toLowerCase().includes(qq)) && (!above200 || (r.dma200 != null && r.close > r.dma200)) && (!nearHi || (r.hi52 != null && r.close >= r.hi52 * 0.97)) && (!nearLo || (r.lo52 != null && r.close <= r.lo52 * 1.03)) && (!side || r.lim?.side === side));
    return f.sort((a, b) => { const x = val(a, sort.k), y = val(b, sort.k); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (typeof x === "string" ? x.localeCompare(String(y)) : (x as number) - (y as number)) * sort.dir; });
  }, [s.rows, q, sector, above200, nearHi, nearLo, side, sort]);
  const th = (k: SortKey, label: ReactNode, left = false, title?: string) => <th className={`sortable${left ? " l" : ""}`} title={title} onClick={() => setSort((p) => ({ k, dir: p.k === k ? (p.dir === 1 ? -1 : 1) : -1 }))}>{label}{sort.k === k ? (sort.dir === 1 ? " ▲" : " ▼") : ""}</th>;
  const cell = (v: number | null, full = 6, d = 1) => <td className={`num ${signCls(v, d)}`} style={{ background: shade(v, full) }}>{fmtPct(v, d)}</td>;
  return (
    <>
      <div className="searchrow" ref={bar}>
        <input type="text" placeholder="symbol or name" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 200 }} />
        <select value={sector} onChange={(e) => setSector(e.target.value)} style={{ width: 220 }}>{sectors.map((x) => <option key={x}>{x}</option>)}</select>
        <span className={`chip-sm${above200 ? " on" : ""}`} onClick={() => setAbove200(!above200)}>above 200D</span>
        {jpLim && <span className={`chip-sm lim-f${side === "up" ? " on" : ""}`} id="sc-lim-up" title="The names whose last trade is at their daily upper limit (ストップ高), as the LIMIT UP chip marks them" onClick={() => setLimSide(side === "up" ? null : "up")}>at limit up</span>}
        {jpLim && <span className={`chip-sm lim-f${side === "down" ? " on" : ""}`} id="sc-lim-dn" title="The names whose last trade is at their daily lower limit (ストップ安), as the LIMIT DOWN chip marks them" onClick={() => setLimSide(side === "down" ? null : "down")}>at limit down</span>}
        <span className={`chip-sm${nearHi ? " on" : ""}`} onClick={() => setNearHi(!nearHi)}>within 3% of 52W high</span>
        <span className={`chip-sm${nearLo ? " on" : ""}`} onClick={() => setNearLo(!nearLo)}>within 3% of 52W low</span>
        <span className="cnt">{rows.length} of {s.rows.length}</span>
      </div>
      <div style={{ maxHeight: 520, overflow: "auto" }}>
        <table className="secT">
          <thead><tr>{th("symbol", "Symbol", true)}{th("name", "Name", true)}{th("sector", "Sector", true)}{th("close", "Last")}{th("pct1d", "1D")}{sigOn && th("z1d", <Sig>{SIGMA_1D_MEMBER}</Sig>, false, sigma1dMemberTip(s.idx))}{th("pct1w", "1W")}{th("pct1m", "1M")}{th("pct3m", "3M")}{th("pct12m", "12M")}{th("vs50", VS_50D)}{th("vs200", VS_200D)}{th("pos52", RANGE_52W)}{hasM && th("mcap", MKT_CAP, false, MKT_CAP_TIP)}{hasT && th("turnover", "Turnover")}{hasT && th("volRel", "Vol / 3M avg")}{hasF && th("mf_net", "Net flow 1D")}{hasShort && th("shortRatio", jp ? "Short pos %" : "Short vol %")}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r.symbol}><td className="l"><Star symbol={r.symbol} name={r.name} /> <b className="lnk" onMouseEnter={(e) => showCard(r.symbol, e)} onMouseLeave={hideCard} onClick={() => openAsset(r.symbol)}>{r.symbol}</b></td><td className="l nm"><Name r={r} /></td><td className="l mut" title={r.industry ?? ""}>{r.sector ?? ""}{r.industry ? <span className="mut"> · {r.industry}</span> : null}</td><td className="num">{limOn && r.lim && <RowLimit lim={r.lim} form="num" />}{fmtNum(r.close, stockDecimals(r.close))}</td>{cell(r.pct1d, 4)}{sigOn && <td className={`num ${signCls(r.z1d, 1)}`} style={{ background: shade(r.z1d, 4) }} title={memberSigmaTip(r)}>{memberSigmaCell(r)}</td>}{cell(r.pct1w, 8)}{cell(r.pct1m, 12)}{cell(r.pct3m, 20)}{cell(r.pct12m, 50)}{cell(vs(r.close, r.dma50), 10)}{cell(vs(r.close, r.dma200), 20)}<td className="num mut">{pos52(r) == null ? "–" : `${Math.round(pos52(r)!)}%`}</td>{hasM && <td className="num mut">{money(r.mcap)}</td>}{hasT && <td className="num mut">{money(r.turnover)}</td>}{hasT && <td className="num" style={{ background: flowShade(volRel(r) == null ? null : (volRel(r)! - 100) / 50, 3) }}>{volRel(r) == null ? "–" : `${Math.round(volRel(r)!)}%`}</td>}{hasF && <td className={`num ${signCls(r.mf_net, 0)}`}>{signed(r.mf_net)}</td>}{hasShort && <td className="num mut">{r.shortRatio == null ? "–" : `${(r.shortRatio * 100).toFixed(jp ? 2 : 0)}%`}</td>}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}

/** The one-screen layout: a source line on its head's second line (the designer's B.0.3: the whole line, else its short
 *  form beside the title, else that form under it) takes its height from the chart beside it, never from a table. The
 *  head grew into the panel's body, and whole table rows of SECTOR PERFORMANCE, FLOW BY SECTOR and MARKET BREADTH went
 *  behind the panel's own scroll (DP-1 of the final review of pull request #50: two lines while the market is open).
 *  Each head's height beyond its first line is set on the grid, and the stylesheet moves the panels' edges by it:
 *  BREADTH and FLOW down into the heat map under them, SECTORS and SHORT INTEREST up into the index and its drivers above
 *  them (tokens.css). Measured when a head's size changes (a ResizeObserver: the fit, a resize, the fonts), never on a
 *  timer. */
function useHeadRoom(): void {
  useLayoutEffect(() => {
    const grid = document.getElementById("grid");
    if (!grid || typeof ResizeObserver === "undefined") return;
    const head = (k: string) => grid.querySelector<HTMLElement>(`:scope > .panel[data-k="${k}"] > .phead`);
    const heads = { b: head("eq-breadth"), f: head("eq-flow"), s: head("eq-sectors"), h: head("eq-short") };
    // a head's height below its first line (the title's), in CSS px: what its source line takes under the title
    const extra = (h: HTMLElement | null): number => {
      const t = h?.querySelector<HTMLElement>(":scope > .t");
      if (!h || !t || !document.body.classList.contains("term")) return 0;
      const z = zoomNow(), tr = t.getBoundingClientRect(), cs = getComputedStyle(h);
      let first = tr.bottom;
      for (const c of h.children) { const r = c.getBoundingClientRect(); if (r.height > 0 && r.top < tr.bottom && r.bottom > tr.top) first = Math.max(first, r.bottom); }
      const x = (h.getBoundingClientRect().bottom - (parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth)) * z - first) / z;
      return x > 0.5 ? Math.round(x * 100) / 100 : 0;
    };
    const set = () => {
      const v = { "--eq-xb": extra(heads.b), "--eq-xf": extra(heads.f), "--eq-xs": Math.max(extra(heads.s), extra(heads.h)) };
      for (const [k, x] of Object.entries(v)) if (grid.style.getPropertyValue(k) !== `${x}px`) grid.style.setProperty(k, `${x}px`);
    };
    const ro = new ResizeObserver(set);
    for (const h of Object.values(heads)) if (h) ro.observe(h);
    set();
    return () => { ro.disconnect(); for (const k of ["--eq-xb", "--eq-xf", "--eq-xs"]) grid.style.removeProperty(k); };
  }, []);
}

export function EquitiesView({ sub, onSub, tick }: { sub: string; onSub: (s: string) => void; tick: number }) {
  useHeadRoom();
  const { pages, of: pageOf } = useIndexPages(), ix = pageOf(sub);
  const [period, setPeriod] = useState<ChartPeriod>("12M");
  const [sigmaWindow, setSigmaWindow] = useState<SigmaWindow>("m12");
  const [drawer, setDrawer] = useState<string | null>(null);
  const table = useApi<{ rows: TableRow[]; asOf: string }>("table", undefined, tick);
  const st = useApi<IndexStats>("index_stats", { idx: ix.stats }, Math.floor(tick / 5));   // statistics are daily, quotes and flow every ten minutes in session: a megabyte a minute for TOPIX was waste
  const bh = useApi<{ rows: BreadthRow[] }>("breadth_history", { idx: ix.stats, days: 1100 }, Math.floor(tick / 30));   // daily data: refetch every half hour
  const rows = table.data?.rows ?? [];
  const main = rows.find((r) => r.symbol === ix.symbol);
  const support = ix.support.map((s) => rows.find((r) => r.symbol === s)).filter((r): r is TableRow => !!r).slice(0, 4);
  const s = st.data && st.data.rows.length ? st.data : null;
  // the statistics on hand are of `sx`, the list `s.idx` names: until the newly picked index's answer lands, the last
  // one's, still drawn (STALE-1). Everything that names them goes by it, `sp` the page of that list (its label, its
  // STAND-IN note), and what only the page's own list may draw waits for it (`own`): until STALE-2 and its review the
  // count, the currency, the members' credit, SECTOR PERFORMANCE's tooltip, the STAND-IN badge, a sector's drawer and
  // MOVERS' contribution named the new index over the last one's figures
  const sx = s?.idx ?? ix.stats, own = sx === ix.stats, sp = own ? ix : INDICES.find((p) => p.stats === sx && !p.statsNote) ?? INDICES.find((p) => p.stats === sx) ?? ix;
  const ccy = CCY[sx] ?? "";
  // MARKET BREADTH's history (breadth_history, asked for the page's list on its own) is drawn only where it is of the list
  // the statistics on hand are of: the new index's history stood beside the last index's figures, under their labels,
  // while the other read was on its way (STALE-2's third check)
  const hist = bh.data && bh.for === keepKey(null, "breadth_history", { idx: sx, days: 1100 }) ? bh.data.rows : [];
  const jp = ix.stats === "NK225" || ix.stats === "TOPIX", us = ix.stats === "SP500" || ix.stats === "NDX";
  const toggle = (
    <div className="chips">
      <Pick label="Index" value={ix.id} options={pages.map((i) => ({ value: i.id, label: i.label }))} onChange={onSub} />
    </div>
  );
  const standIn = sp.statsNote ? <span className="badge proxy" title={sp.statsNote}>STAND-IN</span> : null;
  // the whole line of the statistics' heads, and FLOW BY SECTOR's below, keep live's words, the list's id ("NDX
  // constituents", "NDX · USD"), while the owner decides (L-B1 of the check of IDX-1a-2): a name there made the head one
  // line taller in the scrolling layout on some pages, and a whole table row left the first view; in the one-screen
  // layout a longer whole line can only fall to a shorter form sooner. Every tooltip and SCREENER's members line name
  // the list. TWSE's list, which no page of live draws, is named here too ("TWSE listed companies": no "constituents"
  // beside TAIEX)
  const listWords = s ? (s.idx === "TWSE" ? indexName(s.idx) : `${s.idx} constituents`) : "";
  const statsAux = s ? (s.live
    ? <><span className="badge live lead" id="eq-live" title={`The market is open: the 1D figures (movers, breadth, sectors, heat map) are today's moves so far, from quotes pulled every ten to twenty minutes. Changes over longer periods are measured to the close of ${fmtDate(s.asOf)}.`}>INTRADAY</span><span className="nb">{listWords}</span> · <span className="nb">1D at {fmtStamp(s.live.asOf)}</span> · <span className="nb">longer periods at the close of {fmtDate(s.asOf)}</span>{standIn}</>
    : <>{listWords} · closes of {fmtDate(s.asOf)}{standIn}</>) : "";
  // the source lines' short forms for the one-screen layout (the designer's B.0.3): the state (INTRADAY, STAND-IN) and
  // every as-of of the figures stay; what the rows are and how they are weighted go
  const statsShort: ReactNode[] = s ? (s.live
    ? [<><span className="badge live lead" title={`The market is open: the 1D figures are today's moves so far. Changes over longer periods are measured to the close of ${fmtDate(s.asOf)}.`}>INTRADAY</span>1D at {fmtStamp(s.live.asOf)}</>, <>longer periods at the close of {fmtDate(s.asOf)}{standIn}</>]
    : [<>closes of {fmtDate(s.asOf)}{standIn}</>]) : [];
  // the same parts written shorter, for a head whose room the short form overflows (R2 of the check of fix part 3, 23 Nov
  // 2026): with the market open the short forms took one or two lines under their titles, and that height came out of
  // the tables (DP-1) or the charts beside them. A date as a cell writes it ("24 Nov"; the year is in the tooltip,
  // which holds the whole line) and a time of today alone with its zone ("1D 10:12 SGT"); the state, every as-of and the
  // unit stay; SECTOR PERFORMANCE's "GICS" goes, as what the rows are (B.0.3's rule; the tooltip keeps it)
  const intraday = s?.live ? <span className="badge live lead" title={`The market is open: the 1D figures are today's moves so far, at ${fmtStamp(s.live.asOf)}. Changes over longer periods are measured to the close of ${fmtDate(s.asOf)}.`}>INTRADAY</span> : null;
  const statsCompact: ReactNode[] = s ? (s.live
    ? [<>{intraday}1D {fmtWhen(s.live.asOf)} SGT</>, <>close {fmtDayMon(s.asOf)}{standIn}</>]
    : [<>closes {fmtDayMon(s.asOf)}{standIn}</>]) : [];
  // the last form before a second line (R2 of the check of fix part 4): where even the compact form is wider than its
  // room (an index whose names are a STAND-IN, at the narrowest windows: the badge tipped it), the state's badges and the
  // times of the figures alone, each part true alone. It keeps what every short form keeps (the designer's B.0.3; N5-3
  // of the check of fix part 5): a panel that draws the longer periods' columns (1W to 12M) keeps their close,
  // "INTRADAY 10:12 SGT · close 24 Nov STAND-IN" (the badge says the 1D figures are today's, as of 10:12 SGT; the "1D"
  // of the compact form goes, the one thing the badge already says), and HEAT MAP, which draws the 1D move alone,
  // "INTRADAY 1D 10:12 SGT STAND-IN"; with the market closed, "closes 24 Nov STAND-IN". A head takes a second line only
  // where even this does not fit
  const statsMin = (longer: boolean): ReactNode[] => (s ? (s.live ? (longer ? [<>{intraday}{fmtWhen(s.live.asOf)} SGT</>, <>close {fmtDayMon(s.asOf)}{standIn}</>] : [<>{intraday}1D {fmtWhen(s.live.asOf)} SGT{standIn}</>]) : [<>closes {fmtDayMon(s.asOf)}{standIn}</>]) : []);
  // FLOW BY SECTOR's: its unit (the cells are bare, "212bn") and the turnover's time; the net flow is read from the same
  // quotes in the same pull (the server writes mf_at = quote_at), so the turnover's time dates it too and its session's
  // day goes to the tooltip, as the designer ruled; where the turnover's time does not date it (no time, or another
  // pull), its date stays
  const flowDated = !!s?.quoteAt && s.mfAt === s.quoteAt;
  // SCREENER's line on every list (D-I1, the designer's §2.4): who published the members, and when, where the server
  // says (a server of before gives no date, and the line claims none); "personal use" only where the owner gave it
  // (TOPIX, NIKKEI 225, NASDAQ COMP); the unit of its turnover and net flow columns, as FLOW's line gives it (D-R10), in
  // every form where those columns are drawn. Mkt cap has none: its head's tooltip says why (W-12).
  const mSrc = MEMBERS_SOURCE[sx], mDate = membersDate(s);
  const scrUnit = s && s.rows.some((r) => r.turnover != null || r.mf_net != null) ? ccy : "";
  const scrTail = (dm: string | null): ReactNode[] => [...(scrUnit ? [scrUnit] : []), ...(mSrc ? [membersShort(sx, dm)] : []), ...(mSrc?.personal ? [<PersonalUse key="pu" />] : [])];
  const noStats = <ReadEmpty read={st} title="Statistics not computed yet">{st.error ?? "The daily statistics job runs after each close."}</ReadEmpty>;
  const hasMcap = !!s?.rows.some((r) => r.mcap != null);
  const merged = useMemo(() => (s ? mergeClasses(s.rows) : []), [s]);
  // SECTOR PERFORMANCE's words name a company of two share classes counted once only where the answer's sectors are the
  // one rule's (C1-FIX R10: a server of before added each line, and its words stay as they were)
  const here = useMemo(() => (s ? onceHere(s.idx, s.rows, s.sectors) : null), [s]);
  const movers = useMemo(() => { const xs = merged.filter((r) => r.pct1d != null).sort((a, b) => b.pct1d! - a.pct1d!); return { top: xs.slice(0, 15), bottom: xs.slice(-15).reverse() }; }, [merged]);
  const drawerRows = s && drawer ? merged.filter((r) => (r.sector ?? "Other") === drawer) : [];
  const limOn = useRowLimits();
  const sigOn = useMemberSigma(s?.rows ?? []);
  // NASDAQ 100's contribution (IDX-3c, the designer's W-10): keyed on the page (`ix.id`), never on its list (NASDAQ COMP
  // reads the same list as a STAND-IN), on a computer only, where the rows carry the shares (rule S; lib/contrib.ts). The
  // column's cells read each line by symbol (a row MOVERS merges is its company once, C1-FIX); MOVERS' head adds the
  // five largest companies against the Nasdaq 100's own 1D (`main`, the market table's row panel 01 draws) only where
  // every condition of W-10's Ruling 2 holds, and TAIEX's says why it has none (Ruling 3); each the last part of the
  // whole line, the first thing the head leaves out (`.src-opt`, components/Panel.tsx useSourceFit), never in a short form
  const phone = usePhone();
  const cbOn = own && drawsContrib(ix.id, phone, s?.rows ?? []);
  const bySymbol = useMemo(() => new Map<string, ContribRow>((s?.rows ?? []).map((r) => [r.symbol, r])), [s]);
  const five = s && own ? fiveOf({ page: ix.id, phone, asOf: s.asOf, live: s.live ?? null, rows: s.rows, members: s.members, index: main }) : null;
  const moversPart = five?.shown ? <span className="src-opt" title={five.tip}> · {five.text}</span> : s && own && drawsTaiexPart(ix.id, phone) ? <span className="src-opt" title={TAIEX_PART_TIP}> · {TAIEX_PART}</span> : null;
  // The panels in the designer's order (plan review §4.3, 19 Nov 2026): the index and its drivers; the two sector
  // tables side by side; movers; breadth with its three-year chart; short interest at natural height; the heat
  // map; the screener. The one-screen layout places them by `k` (tokens.css), never by number.
  return (
    <>
      {/* the strip: the count after the period controls (IDX-1a-3, the designer's §2.4), only where it costs no height */}
      <div className="c12">{toggle}<PeriodBar period={period} onPeriod={setPeriod} sigmaWindow={sigmaWindow} onSigmaWindow={setSigmaWindow} />{s && <PricedCount idx={s.idx} rows={s.rows} members={s.members} />}</div>
      {/* KEY DATA · EVENTS · NEWS after the symbol (IDX-1a-3, C-1): the index's own instrument page, where it costs no height */}
      <Panel no="01" title={ix.label} span={8} k="eq-index" aux={<><KeyDataLink symbol={ix.symbol} name={main && !main.proxyFor ? main.name : ix.symbol} />{main?.proxyFor && <span className="badge proxy" title="1306.T, an ETF, stands in for TOPIX: its prices, intraday and daily, are Yahoo Finance's. No JPX value of the index is read.">PROXY</span>}</>}>
        {main ? <div className="bigwrap"><ChartPanel row={main} period={period} tick={tick} sigmaWindow={sigmaWindow} shape="large" axes /></div> : <ReadEmpty read={table} title="Awaiting the data feed">{table.error ?? "The index chart loads with the market table."}</ReadEmpty>}
      </Panel>
      {/* its count only once the table is read (FOLLOW-3, 24 Dec 2026: "0 of 4" stood over "Loading", and over "Not read"
          where the table's read failed with nothing on hand) */}
      <Panel no="02" title={DRIVERS.toUpperCase()} span={4} k="eq-drivers" aux={table.data ? `${support.length} of 4` : ""}>
        {support.length ? <div className="sqgrid">{support.map((r) => <ChartPanel key={r.symbol} row={r} period={period} tick={tick} sigmaWindow={sigmaWindow} shape="square" />)}</div> : <ReadEmpty read={table} title="Drivers">Four related markets shown beside the index (an index future, other indices, a currency, a yield, the VIX or copper) load with the market table.</ReadEmpty>}
      </Panel>
      <Panel no="03" title="SECTOR PERFORMANCE" span={6} k="eq-sectors" auxShort={s ? <SrcParts parts={[...statsShort, "GICS"]} /> : undefined} auxCompact={s ? <SrcParts parts={statsCompact} /> : undefined} auxMin={s ? <SrcParts parts={statsMin(true)} /> : undefined} aux={<>{statsAux} · <span title={sectorsTip(sx, here)}>GICS sectors · cap-weighted</span></>}>{s ? <Sectors s={s} onSector={setDrawer} here={here} /> : noStats}</Panel>
      <Panel no="04" title="FLOW BY SECTOR · 1D" span={6} k="eq-flow" auxShort={s ? <SrcParts parts={flowShort(ccy, s.quoteAt ? `turnover ${fmtStamp(s.quoteAt)}` : "", s.mfD ? `net flow ${fmtDate(s.mfD)}` : "", standIn)} /> : undefined} auxCompact={s ? <SrcParts parts={flowShort(ccy, s.quoteAt ? `turnover ${fmtWhen(s.quoteAt)} SGT` : "", s.mfD ? `net flow ${fmtDayMon(s.mfD)}` : "", standIn)} /> : undefined} auxMin={s ? <SrcParts parts={flowShort(ccy, s.quoteAt ? `turnover ${fmtWhen(s.quoteAt)} SGT` : "", flowDated ? "" : s.mfD ? `net flow ${fmtDayMon(s.mfD)}` : "", standIn)} /> : undefined} aux={s ? <>{s.idx === "TWSE" ? indexName(s.idx) : s.idx} · {ccy}{s.quoteAt ? ` · turnover ${fmtStamp(s.quoteAt)}` : ""}{s.mfD ? ` · net flow ${fmtDate(s.mfD)}` : ""}{standIn}</> : ""}>{s ? <SectorFlow s={s} onSector={setDrawer} /> : noStats}</Panel>
      <Panel no="05" title="MOVERS" span={12} k="eq-movers" aux={moversPart ? <>{statsAux}{moversPart}</> : statsAux} auxShort={s ? <SrcParts parts={statsShort} /> : undefined} auxCompact={s ? <SrcParts parts={statsCompact} /> : undefined} auxMin={s ? <SrcParts parts={statsMin(true)} /> : undefined}>{s ? <div className="msg2"><Movers rows={movers.top} title="Top 15 by 1D" s={s} limOn={limOn} sigOn={sigOn} cbOn={cbOn} bySymbol={bySymbol} /><Movers rows={movers.bottom} title="Bottom 15 by 1D" s={s} limOn={limOn} sigOn={sigOn} cbOn={cbOn} bySymbol={bySymbol} /></div> : noStats}</Panel>
      <Panel no="06" title="MARKET BREADTH" span={12} k="eq-breadth" aux={statsAux} auxShort={s ? <SrcParts parts={statsShort} /> : undefined} auxCompact={s ? <SrcParts parts={statsCompact} /> : undefined} auxMin={s ? <SrcParts parts={statsMin(true)} /> : undefined}>
        {s ? <div className="brwrap"><div><BreadthTable s={s} hist={hist} /></div><div className="brchart"><div className="minih" id="br-caption" title={breadthTip(s.idx)}>{breadthCaption(s.breadth?.n ?? s.rows.length, s.idx)}</div><BreadthChart rows={hist} height={210} /></div></div> : noStats}
      </Panel>
      <Panel no="07" title="SHORT INTEREST" span={12} k="eq-short" auxShort={jp ? <SrcParts parts={["JPX", <PersonalUse key="pu" />]} /> : s?.shorts ? <SrcParts parts={["FINRA", fmtDate(s.shorts.d)]} /> : undefined} aux={jp ? <span id="eq-short-src">JPX short-selling ratio (空売り集計) · short-position reports (空売り残高報告) · margin balances (信用取引現在高) · <PersonalUse /></span> : s?.shorts ? <>FINRA consolidated short-sale volume · {fmtDate(s.shorts.d)}</> : ""}>
        {jp ? <JpShortPanel idx={ix.stats} /> : s?.shorts ? (
          <div className="msg3" id="eq-short">
            <div>
              <div className="minih">Short-sale share of volume, all names</div>
              <div className="krow"><span><span className="k">Avg short-volume share</span><span className="v">{(s.shorts.avgRatio * 100).toFixed(1)}%</span></span><span><span className="k">Names</span><span className="v">{s.rows.filter((r) => r.shortRatio != null).length}</span></span></div>
              <div className="minih">Average short-volume share, daily · 12 months</div>
              <Bars data={(s.shorts.history ?? []).map((h) => ({ d: h.d, v: h.v == null ? null : h.v * 100 }))} fmt={(v) => `${v.toFixed(1)}%`} height={120} />
            </div>
            <div>
              <div className="minih">Highest short-volume share · <span className="nb">{fmtDate(s.shorts.d)}</span></div>
              <table className="secT"><thead><tr><th className="l">Name</th><th title="Short-sale volume as a share of the day's volume (FINRA)">Short vol %</th></tr></thead><tbody>{s.shorts.top.slice(0, 10).map((x) => <tr key={x.symbol}><td className="l"><Name r={x} /></td><td className="num">{(x.ratio * 100).toFixed(0)}%</td></tr>)}</tbody></table>
            </div>
          </div>
        ) : us ? <ReadEmpty read={st} title="No short-volume data">The FINRA job runs after the US close.</ReadEmpty> : <Empty title={NO_SHORT_TITLE}>{NO_SHORT_TEXT}</Empty>}
      </Panel>
      <Panel no="08" title="HEAT MAP" span={12} k="eq-heat" auxShort={s ? <SrcParts parts={[...statsShort, "colour 1D %"]} /> : undefined} auxCompact={s ? <SrcParts parts={[...statsCompact, "colour 1D %"]} /> : undefined} auxMin={s ? <SrcParts parts={[...statsMin(false), "colour 1D %"]} /> : undefined} aux={s ? <>{statsAux} · GICS sectors · colour = 1D % · size = {hasMcap ? MKT_CAP.toLowerCase() : s.rows.some((r) => r.weight != null) ? (sx === "NDX" ? "cap share in Nasdaq's list" : "index weight") : "equal"}</> : ""}>{s ? <HeatMap s={s} rows={merged} /> : noStats}</Panel>
      <Panel no="09" title="SCREENER" span={12} k="eq-screener" auxShort={s ? <SrcParts parts={[...statsShort, ...scrTail(mDate.dm)]} /> : undefined} auxCompact={s ? <SrcParts parts={[...statsCompact, ...scrTail(mDate.dm)]} /> : undefined} auxMin={s ? <SrcParts parts={[...statsMin(true), ...scrTail(mDate.dm)]} /> : undefined} aux={s ? <>{statsAux}{scrUnit ? ` · ${scrUnit}` : ""}{mSrc && <> · <span id="eq-members-src">{membersLine(sx, mDate.d)}{mSrc.personal && <> · <PersonalUse /></>}</span></>}</> : ""}>{s ? <Screener s={s} limOn={limOn} sigOn={sigOn} /> : noStats}</Panel>
      {drawer && s && <SectorDrawer title={sp.label} sector={drawer} rows={drawerRows} ccy={ccy} jp={sx === "NK225" || sx === "TOPIX"} limOn={limOn} onClose={() => setDrawer(null)} />}
    </>
  );
}
