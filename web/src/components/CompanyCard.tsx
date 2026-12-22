import { pageHash } from "../lib/indices";
import { zoomNow } from "../lib/prefs";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApi } from "../lib/useApi";
import { fmtNum, fmtPct, signCls, stockDecimals } from "../lib/fmt";
import { fmtDate, fmtStamp } from "../lib/time";
import { MKT_CAP } from "../lib/labels";
import { fyName } from "../lib/stock";
import { LimitChip } from "./LimitChip";
import { limBaseDay, useLimitChip, type Lim } from "../lib/limit";

// Company overview card shown on hover (heat map tiles, names in tables). One card layer lives in the app;
// anything can ask for it with showCard(symbol, event) / hideCard(). The card loads the asset summary once
// per symbol and keeps it for the session.

export interface AssetLite {
  symbol: string; name: string; exchange: string | null; currency: string | null; quoteType: string | null; sector?: string | null; industry?: string | null;
  price: number | null; prevClose: number | null; pct: number | null; mcap: number | null; volume: number | null; adv3m: number | null; asOf: string | null;
  home: { symbol: string; name: string }; rel: Array<{ t: number; v: number }>;
  statements: Statements | null;
  short: { kind: "finra"; d: string; ratio: number } | { kind: "jpx"; d: string; ratio: number; holders: Array<{ holder: string; ratio: number; d: string }> } | null;
  /** A placed Tokyo name while the card's own print (`price` at `asOf`) is at its daily limit (the server's asset route,
   *  since slice L-4: the stock page's rule on the same quote, _shared/rules/limitrow.ts): the chip, behind its switch. */
  lim?: Lim;
}
export interface StatementRow { period: string; label: string; revenue: number | null; op: number | null; ni: number | null; eps: number | null; assets?: number | null; equity?: number | null; cfo?: number | null; cfi?: number | null; cff?: number | null; fcf?: number | null }
export interface Statements { source: "edinetdb" | "yahoo" | null; currency: string | null; unit: string; annual: StatementRow[]; quarterly: StatementRow[]; forecast: { fiscalYearEnd: string | null; disclosed: string | null; revenue: number | null; op: number | null; ni: number | null; eps: number | null; dps: number | null } | null; note: string | null; asOf: string | null }

let pending: number | null = null;
export function showCard(symbol: string, e: { clientX: number; clientY: number }, delay = 220) {
  if (pending) clearTimeout(pending);
  const x = e.clientX, y = e.clientY;
  pending = window.setTimeout(() => { pending = null; window.dispatchEvent(new CustomEvent("om:card", { detail: { symbol, x, y } })); }, delay);
}
export function hideCard() {
  if (pending) { clearTimeout(pending); pending = null; }
  window.dispatchEvent(new CustomEvent("om:card:hide"));
}
/** Opens a symbol's own page: the single-name page, or for an index the EQUITIES tab covers, that index there. */
export const openAsset = (symbol: string) => { hideCard(); location.hash = pageHash(symbol); };

/** Compact money: 1.23tn / 456bn / 7.8m. */
export const money = (v: number | null | undefined, ccy?: string | null) => {
  if (v == null || !Number.isFinite(v)) return "–";
  const a = Math.abs(v), s = a >= 1e12 ? `${(v / 1e12).toFixed(2)}tn` : a >= 1e9 ? `${(v / 1e9).toFixed(a >= 1e11 ? 0 : 1)}bn` : a >= 1e6 ? `${(v / 1e6).toFixed(0)}m` : fmtNum(v, 0);
  return ccy ? `${s} ${ccy}` : s;
};

function RelLine({ pts, width = 250, height = 60 }: { pts: Array<{ t: number; v: number }>; width?: number; height?: number }) {
  if (pts.length < 2) return <div className="mut" style={{ fontSize: 10 }}>relative line unavailable</div>;
  const vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const x = (i: number) => (i / (pts.length - 1)) * width, y = (v: number) => height - ((v - lo) / span) * (height - 6) - 3;
  const last = vs[vs.length - 1];
  const base = y(100);
  return (
    <svg width={width} height={height} className="relline">
      {base >= 0 && base <= height && <line x1={0} x2={width} y1={base} y2={base} stroke="#3a3b40" strokeDasharray="3 3" />}
      <polyline fill="none" stroke={last >= 100 ? "#3fd07e" : "#ff4d42"} strokeWidth={1.2} points={pts.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ")} />
    </svg>
  );
}

export function StatementSummary({ st, ccy }: { st: Statements | null; ccy: string | null }) {
  if (!st || (!st.annual.length && !st.forecast)) return <div className="mut" style={{ fontSize: 10.5 }}>{st?.note ?? "statements not loaded"}</div>;
  const rows = st.annual.slice(-3);
  const f = st.forecast;
  const cell = (v: number | null | undefined) => <td className="num">{money(v)}</td>;
  return (
    <table className="secT stm">
      <thead><tr><th className="l">{ccy ?? ""}</th>{rows.map((r) => <th key={r.period}>{/^\d{4}-\d{2}/.test(r.period) ? fyName(r.period) : r.label.replace(/^FY /, "")}</th>)}{f && <th title={`Company guidance for the year to ${fmtDate(f.fiscalYearEnd)}, disclosed ${fmtDate(f.disclosed)}`}>{f.fiscalYearEnd ? fyName(f.fiscalYearEnd) : "Guidance"}<i>E</i></th>}</tr></thead>
      <tbody>
        <tr><td className="l">Revenue</td>{rows.map((r) => <td key={r.period} className="num">{money(r.revenue)}</td>)}{f && cell(f.revenue)}</tr>
        <tr><td className="l">Operating income</td>{rows.map((r) => <td key={r.period} className="num">{money(r.op)}</td>)}{f && cell(f.op)}</tr>
        <tr><td className="l">Net income</td>{rows.map((r) => <td key={r.period} className="num">{money(r.ni)}</td>)}{f && cell(f.ni)}</tr>
        <tr><td className="l">EPS</td>{rows.map((r) => <td key={r.period} className="num">{r.eps == null ? "–" : fmtNum(r.eps, 2)}</td>)}{f && <td className="num">{f.eps == null ? "–" : fmtNum(f.eps, 2)}</td>}</tr>
      </tbody>
    </table>
  );
}

const cache = new Map<string, AssetLite>();
/** `onGrow`: how much wider (layout px) the card must be for the limit chip to stand on the price's own line. */
function CardBody({ symbol, onGrow }: { symbol: string; onGrow?: (dx: number) => void }) {
  const limOn = useLimitChip();   // the limit chip (slice L-4; behind its switch, lib/limit.ts): after the price line's time
  const pxLine = useRef<HTMLDivElement>(null);
  const have = cache.get(symbol) ?? null;
  const a = useApi<AssetLite>(have ? null : "asset", { symbol, lite: 1 }, 0);
  const d = have ?? a.data;
  // only a fresh answer is held for the visit: a kept copy (lib/keep.ts, drawn after the slow wait or with no answer) was
  // held too and then drawn before the state, so the answer that came moments later never replaced it while the card
  // stayed open, and the card had no part in the bar to say so (the review of STALE-1)
  useEffect(() => { if (a.data && a.keptAt == null) cache.set(symbol, a.data); }, [a.data, a.keptAt, symbol]);
  // the chip stays on the price's line (never a line of its own, so the card is no taller for it: the card layer places it
  // by a height it assumes, H): where the line has no room for it, the card widens by what it needs, before it is painted
  useLayoutEffect(() => {
    const el = pxLine.current, chip = el?.querySelector(".badge.lim");
    if (!el || !chip || !onGrow) return;
    const over = chip.getBoundingClientRect().right - el.getBoundingClientRect().right;
    if (over > 0.5) onGrow(over / zoomNow() + 1);
  });
  if (!d) return <div className="ccard-loading">{a.error ? <span className="dn">{a.error}</span> : `loading ${symbol} …`}</div>;
  return (
    <>
      <div className="ccard-h">
        <div><b>{d.name}</b><span className="mut"> {d.symbol}{d.exchange ? ` · ${d.exchange}` : ""}</span></div>
        {(d.sector || d.industry) && <div className="mut" style={{ fontSize: 10 }}>{[d.sector, d.industry].filter(Boolean).join(" · ")}</div>}
        <div ref={pxLine} className={`ccard-px${limOn && d.lim ? " lim-nw" : ""}`}><b>{fmtNum(d.price, stockDecimals(d.price))}</b> <span className={signCls(d.pct, 2)}>{fmtPct(d.pct, 2)}</span>{d.asOf && <span className="mut"> · {fmtStamp(d.asOf)}</span>}{limOn && d.lim && <> <LimitChip lim={d.lim} baseDay={limBaseDay(d.lim)} /></>}</div>
      </div>
      <div className="krow" style={{ padding: "2px 0 4px" }}>
        <span><span className="k">{MKT_CAP}</span><span className="v" style={{ fontSize: 13 }}>{money(d.mcap, d.currency)}</span></span>
        <span><span className="k" title="Today's volume against the average daily volume of three months">Volume vs avg (3M)</span><span className="v" style={{ fontSize: 13 }}>{d.volume != null && d.adv3m ? `${Math.round((d.volume / d.adv3m) * 100)}%` : "–"}</span></span>
        {d.short && <span><span className="k">{d.short.kind === "finra" ? "Short vol share" : "Short positions"}</span><span className="v" style={{ fontSize: 13 }}>{(d.short.ratio * 100).toFixed(d.short.kind === "finra" ? 0 : 2)}%</span></span>}
      </div>
      <div className="minih">12M vs {d.home.name} (rebased 100)</div>
      <RelLine pts={d.rel} />
      <div className="minih" style={{ marginTop: 6 }}>Statements{d.statements?.source ? ` · ${d.statements.source === "edinetdb" ? "EDINET DB" : "Yahoo"}` : ""}</div>
      <StatementSummary st={d.statements} ccy={d.currency} />
      <div className="mut" style={{ fontSize: 9.5, marginTop: 4 }}>click the name for the full page</div>
    </>
  );
}

/** Mount once. Shows the card near the pointer; hides on leave, scroll or Escape. */
export function CardLayer() {
  const [st, setSt] = useState<{ symbol: string; x: number; y: number } | null>(null);
  const [grow, setGrow] = useState(0);   // the limit chip's room on the price's line (CardBody; 0 without the chip)
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const show = (e: Event) => { setGrow(0); setSt((e as CustomEvent<{ symbol: string; x: number; y: number }>).detail); };
    const hide = () => setSt(null);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setSt(null); };
    window.addEventListener("om:card", show); window.addEventListener("om:card:hide", hide); window.addEventListener("scroll", hide, true); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("om:card", show); window.removeEventListener("om:card:hide", hide); window.removeEventListener("scroll", hide, true); window.removeEventListener("keydown", key); };
  }, []);
  if (!st) return null;
  const W = 300 + grow, H = 330;
  // the pointer and the window are measured in visual pixels; the card is placed in the zoomed layout's pixels
  const z = zoomNow(), px = st.x / z, py = st.y / z, vw = window.innerWidth / z, vh = window.innerHeight / z;
  const left = Math.max(8, Math.min(px + 16, vw - W - 12)), top = py + 16 + H > vh ? Math.max(8, py - H - 10) : py + 16;
  return (
    <div ref={box} className="ccard" style={{ left, top, width: W }} onMouseEnter={() => { /* keep open while over the card */ }} onMouseLeave={hideCard} onClick={() => openAsset(st.symbol)}>
      {/* one body a name (the review of STALE-1): a card moved to another name begins afresh, never drawing or holding the
          last name's answer under the new one's while that one's is on its way */}
      <CardBody key={st.symbol} symbol={st.symbol} onGrow={(dx) => setGrow((g) => Math.min(120, g + dx))} />
    </div>
  );
}
