import { useState } from "react";
import { Empty, Panel, ReadEmpty, SrcParts } from "../components/Panel";
import { ChartPanel, type ChartPeriod } from "../components/ChartPanel";
import { PeriodBar } from "../components/PeriodBar";
import { TileGrid } from "../components/TileGrid";
import type { SigmaWindow } from "../components/SigmaChart";
import { CurveChart, shortTenor, spread } from "../components/CurveChart";
import { PolicyChart, type PolicyStep } from "../components/PolicyChart";
import { useApi } from "../lib/useApi";
import { emptyOf } from "../lib/failed";
import type { Curve, TableRow } from "../lib/types";
import { fmtChg, fmtLevel, fmtPct, fmtStampSafe, signCls } from "./shared";
import { datesIn, fmtDate, rowAsOfTitle } from "../lib/time";
import { panelRowOf, rowStateWords } from "../lib/opens";
import { ClosedNow } from "../components/ClosedNow";
import { bankName, dottedLine, FX, FX_CHARTS, YIELD_CHARTS } from "../lib/labels";
import { levelOf } from "./Market";
import { PERIODS } from "../lib/types";
import { filterCurve, type TenorSet } from "../lib/curveTenors";
import { pageHash } from "../lib/indices";
import { openAsset } from "../components/CompanyCard";


export interface PolicyRow { bank: string; name: string; rateLabel: string; rate: number | null; asOf: string | null; lastChange: string | null; nextMeeting: string | null; sourceUrl: string | null; sourceNote: string | null }

/** Every pair opens its own page (the designer's D-15, B-23): the name a teal link, the whole row a pointer. Its
 *  tooltip gives its as-of and source, as a MARKETS row's does, and when the FX week opens while it is shut. */
function FxTable({ rows }: { rows: TableRow[] }) {
  return (
    <table className="mini">
      <thead><tr><th className="l">Pair</th><th>Last</th>{PERIODS.map((p) => <th key={p.key}>{p.label} %</th>)}</tr></thead>
      <tbody>{rows.map((r) => <tr key={r.symbol} className="click" title={`${r.name} (${r.symbol}) · ${rowAsOfTitle(r)}${rowStateWords(r)} · open its page`} onClick={(e) => { if (!(e.target as HTMLElement).closest("a")) openAsset(r.symbol); }}><td className="l"><a className="lnk" href={`#${pageHash(r.symbol)}`}>{r.name}</a></td><td className="num"><b>{levelOf(r, r.last)}</b></td>{PERIODS.map((p) => <td key={p.key} className={`num ${signCls(r.pct[p.key], 2)}`}>{fmtPct(r.pct[p.key])}</td>)}</tr>)}</tbody>
    </table>
  );
}

export const CURVE_ORDER = ["US", "JP", "DE", "EA", "EB", "GB", "CA"];
export const CURVE_TITLES: Record<string, string> = { USB: "US T-BILLS (1Y AND UNDER)", US: "US TREASURY CURVE", JP: "JGB CURVE", DE: "GERMANY BUND CURVE", EA: "EURO AREA AAA CURVE", EB: "EURO AREA ALL-RATINGS CURVE", GB: "UK GILT CURVE", CA: "CANADA CURVE" };

/** Column spans for n curve panels in the one-screen layout: at most four to a row, every row filled edge to edge. */
function termSpans(n: number): number[] {
  const rows = Math.ceil(n / 4), out: number[] = [];
  for (let r = 0, left = n; r < rows; r++) { const k = Math.ceil(left / (rows - r)); for (let i = 0; i < k; i++) out.push(12 / k); left -= k; }
  return out;
}

function CurvesGrid({ ago, tick }: { ago: ChartPeriod; tick: number }) {
  const list = useApi<{ rows: Array<{ country: string; label: string; latest: string; tenors: number }> }>("curves", undefined, Math.floor(tick / 30));   // curves and policy rates are daily: refetched every half hour
  const have = new Set((list.data?.rows ?? []).map((r) => r.country));
  const codes = CURVE_ORDER.filter((c) => have.has(c) || c === "US" || c === "JP");
  const spans = termSpans(codes.length + 1);
  return (
    <>
      {codes.map((c, i) => <CurveBlock key={c} country={c} label={CURVE_TITLES[c] ?? c} ago={ago} tick={tick} no={String(i + 3).padStart(2, "0")} span={i < 2 ? 6 : 4} ts={spans[i]} />)}
      <CurveBlock key="USB" country="US" set="bills" label={CURVE_TITLES.USB} ago={ago} tick={tick} no={String(codes.length + 3).padStart(2, "0")} span={4} ts={spans[codes.length]} />
    </>
  );
}

function CurveBlock({ country, label, ago, tick, no, span, ts, set = "std" }: { country: string; label: string; ago: ChartPeriod; tick: number; no: string; span: 4 | 6; ts: number; set?: TenorSet }) {
  const a = ago === "1D" || ago === "1W" ? "1M" : ago;
  const d = useApi<{ current: Curve | null; ghost: Curve | null }>("curve", { country, ago: a }, Math.floor(tick / 30));
  const c = filterCurve(d.data?.current ?? null, set), g = filterCurve(d.data?.ghost ?? null, set);
  // a yield's level ends in "%" (the designer's D-05), its change is in bp
  const row = (t: string, v: number | null, gv: number | null) => <tr key={t}><td className="l" title={t}>{shortTenor(t)}</td><td className="num">{fmtLevel(v, 3, true)}</td><td className="num mut">{fmtLevel(gv, 3, true)}</td><td className={`num ${signCls(v != null && gv != null ? (v - gv) * 100 : null, 1)}`}>{v != null && gv != null ? fmtChg(v - gv, 1, true) : "–"}</td></tr>;
  return (
    <Panel no={no} title={label} span={span} k="curve" ts={ts} aux={c ? <>{fmtDate(c.date)} · {dottedLine(fmtDate(g?.date), a)} · {c.source}</> : d.error ? <span className="warn">{d.error}</span> : ""} auxShort={c ? <SrcParts parts={[c.source, fmtDate(c.date), ...(g?.date ? [`dotted: ${fmtDate(g.date)}`] : [])]} /> : undefined}>
      {c ? (
        <div className="curvebody">
          <div className="curvechart">
          <CurveChart current={c} ghost={g} height={230} />
          {set === "std" && <div className="krow" style={{ marginTop: 6 }}>
            <span><span className="k">2s10s</span><span className={`v ${signCls(spread(c, 2, 10), 0)}`}>{fmtChg(spread(c, 2, 10), 0)}bp</span></span>
            <span><span className="k">10s30s</span><span className={`v ${signCls(spread(c, 10, 30), 0)}`}>{fmtChg(spread(c, 10, 30), 0)}bp</span></span>
            {g && <span><span className="k">2s10s vs {a} ago</span><span className="v">{fmtChg((spread(c, 2, 10) ?? 0) - (spread(g, 2, 10) ?? 0), 0)}bp</span></span>}
          </div>}
          </div>
          <div className="curvetab"><table className="mini"><thead><tr><th className="l">Tenor</th><th>Today</th><th>{a} ago</th><th>Change</th></tr></thead>
            <tbody>{c.points.map((p) => row(p.tenor, p.yield, g?.points.find((q) => q.tenor === p.tenor)?.yield ?? null))}</tbody></table></div>
        </div>
      ) : <ReadEmpty read={d} title="No curve yet">{d.error ?? "Loads once the curves job has run."}</ReadEmpty>}
    </Panel>
  );
}

function PolicyTable({ tick }: { tick: number }) {
  const p = useApi<{ rows: PolicyRow[] }>("policy", undefined, Math.floor(tick / 30));
  const h = useApi<{ rows: PolicyStep[]; sources: Record<string, string> }>("policy_history", undefined, Math.floor(tick / 30));
  const rows = p.data?.rows ?? [];
  const steps = h.data?.rows ?? [];
  const anyNext = rows.some((r) => r.nextMeeting);   // the column appears once a meeting calendar is loaded
  return (
    <Panel no="11" title="POLICY RATES" span={12} k="policy" aux={h.data && Object.keys(h.data.sources).length > 0 ? <span title={Object.entries(h.data.sources).map(([b, src]) => `${b}: ${src}`).join("\n")}>sources on hover</span> : ""}>
      {steps.length ? <PolicyChart steps={steps} /> : <ReadEmpty read={h} title="No rate history yet">{h.error ?? "Loads once the policy jobs have run."}</ReadEmpty>}
      {/* "Loading" while the read is on its way with nothing to show (ERR-2); a failed read keeps this title over its words,
          which says nothing false, until the owner rules on it */}
      {rows.length ? (
        <table className="mini">
          <thead><tr><th className="l">Central bank</th><th className="l">Rate</th><th>Level</th><th className="l">As of</th><th className="l">Last change</th>{anyNext && <th className="l">Next meeting</th>}<th className="l src">Source</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.bank}><td className="l" title={r.name}><b>{bankName(r.bank)}</b> <span className="mut bnm">{r.name}</span></td><td className="l">{r.rateLabel}</td><td className="num">{r.rate == null ? "–" : r.bank === "FED" ? `${(r.rate - 0.25).toFixed(2)}–${r.rate.toFixed(2)}%` : `${r.rate.toFixed(2)}%`}</td><td className="l">{fmtDate(r.asOf)}</td><td className="l">{r.lastChange ? datesIn(r.lastChange) : "–"}</td>{anyNext && <td className="l">{r.nextMeeting ? datesIn(r.nextMeeting) : "–"}</td>}<td className="l">{r.sourceUrl ? <a href={r.sourceUrl} target="_blank" rel="noreferrer">{new URL(r.sourceUrl).hostname}</a> : "–"}{r.sourceNote && <span className="mut"> · {r.sourceNote}</span>}</td></tr>)}</tbody>
        </table>
      ) : emptyOf(p) === "loading" ? <Empty title="Loading" /> : <Empty title="No policy rates loaded">{p.error ?? "Fed from FRED; the others follow."}</Empty>}
    </Panel>
  );
}

export function RatesFxView({ tick }: { sub: string; onSub: (s: string) => void; tick: number }) {
  const [period, setPeriod] = useState<ChartPeriod>("12M");
  const [sigmaWindow, setSigmaWindow] = useState<SigmaWindow>("m12");
  const table = useApi<{ rows: TableRow[]; asOf: string }>("table", undefined, tick);
  const fx = (table.data?.rows ?? []).filter((r) => r.group === "fx").sort((a, b) => a.order - b.order);
  const rates = (table.data?.rows ?? []).filter((r) => r.group === "rates").sort((a, b) => a.order - b.order);
  return (
    <>
      <div className="c12"><PeriodBar period={period} onPeriod={setPeriod} sigmaWindow={sigmaWindow} onSigmaWindow={setSigmaWindow} /></div>
      <Panel no="01" title={FX.toUpperCase()} span={12} k="fx" aux={table.data ? <>as of {fmtStampSafe(table.data.asOf)} · Yahoo Finance</> : ""}>
        {/* the FX week and the rows read in New York's hours: shut now, and when each opens or is next read (D-62) */}
        {fx.length > 0 && <ClosedNow id="fx-opens" rows={fx.map(panelRowOf)} />}
        {fx.length ? <FxTable rows={fx} /> : <ReadEmpty read={table} title="Awaiting the data feed">{table.error ?? "Pairs load with the market table."}</ReadEmpty>}
      </Panel>
      {/* the chart heads count their charts only once the table is read; the period stays (FOLLOW-3, 24 Dec 2026: "0
          panels · 12M" stood over "Loading", and over "Not read" where the table's read failed with nothing on hand) */}
      <Panel no="02" title={FX_CHARTS.toUpperCase()} span={12} k="pairs" aux={table.data ? `${fx.length} panels · ${period}` : period}>
        {fx.length ? <TileGrid n={fx.length}>{fx.map((r) => <ChartPanel key={r.symbol} row={r} period={period} tick={tick} sigmaWindow={sigmaWindow} link />)}</TileGrid> : <ReadEmpty read={table} title="No pairs yet" />}
      </Panel>
      <CurvesGrid ago={period} tick={tick} />
      <PolicyTable tick={tick} />
      <Panel no="12" title={YIELD_CHARTS.toUpperCase()} span={12} k="yields" aux={table.data ? `${rates.length} panels · ${period}` : period}>
        {rates.length ? <TileGrid n={rates.length}>{rates.map((r) => <ChartPanel key={r.symbol} row={r} period={period} tick={tick} sigmaWindow={sigmaWindow} link />)}</TileGrid> : <ReadEmpty read={table} title="No yields yet" />}
      </Panel>
    </>
  );
}
