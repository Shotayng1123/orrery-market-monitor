import { useEffect, useMemo, useRef } from "react";
import { Empty, ReadEmpty } from "../components/Panel";
import { CHART_PERIODS, type ChartPeriod } from "../components/ChartPanel";
import type { SigmaWindow } from "../components/SigmaChart";
import { Pick, type PickOption } from "../components/Pick";
import { Star } from "../components/Star";
import { Bars } from "../components/Bars";
import { money, openAsset } from "../components/CompanyCard";
import { JumpPick, Move, Screen, Section, Stat } from "../components/PhoneKit";
import { useApi } from "../lib/useApi";
import { keepKey } from "../lib/keep";
import { INDICES } from "../lib/indices";
import { emptyOf } from "../lib/failed";
import { useEntryState } from "../lib/nav";
import type { TableRow } from "../lib/types";
import { fmtNum, fmtPct, signCls, stockDecimals } from "../lib/fmt";
import { mergeClasses } from "../lib/classes";
import { fmtDate, fmtStamp } from "../lib/time";
import { DRIVERS, JPX_SHORT_FILES, membersCard, MEMBERS_SOURCE, MKT_CAP, NO_SHORT_TEXT, NO_SHORT_TITLE, pastMembers, PERIOD, SIGMA_WINDOW, TAB, VS_200D } from "../lib/labels";
import { SourceLine } from "../components/PersonalUse";
import { InstrumentRow } from "./MarketPhone";
import { CCY, HeatMap, JpShortPanel, useIndexPages, membersDate, PERIODS, pos52, shortName, signed, vs, type BreadthRow, type IndexStats, type SectorRow, type StatRow } from "./Equities";
import { RANGE_52W } from "./Market";
import { RowLimit, useFitsLine } from "../components/LimitChip";
import { useLimitChip } from "../lib/limit";
import { KeyDataLink, PricedCount } from "../components/IndexLink";

/** EQUITIES for a phone (preview, lib/phone.ts; Shota, 17 Nov 2026). The same index statistics as the desktop tab,
 *  laid out as cards down one column: the index with its chart, the related markets beside it, breadth, the day's
 *  flow and the performance by sector, short interest, the movers, the heat map and a screener of the names. */
const WINDOWS: PickOption<SigmaWindow>[] = [{ value: "m1", label: "1M" }, { value: "m12", label: "12M" }, { value: "m36", label: "36M" }];
// sectors carry no figure beyond 12M: 12M stands in, and the pill says 12M (the tab offers no 5Y or 10Y: a stock's page only)
const SECTOR_KEY: Record<ChartPeriod, keyof SectorRow> = { "1D": "pct1d", "1W": "pct1w", "1M": "pct1m", "3M": "pct3m", "12M": "pct12m", "36M": "pct12m", "5Y": "pct12m", "10Y": "pct12m" };
const pc = (num: number, den: number) => (den ? `${Math.round((num / den) * 100)}%` : "–");
const PAGE = 30;

function Breadth({ s, hist }: { s: IndexStats; hist: BreadthRow[] }) {
  const b = s.breadth!;
  const rows = PERIODS.map(([label, key, days]) => {
    const vals = s.rows.map((r) => r[key] ?? null).filter((v): v is number => v != null).sort((a, c) => a - c);
    const target = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
    return { label, n: vals.length, up: vals.filter((v) => v > 0).length, down: vals.filter((v) => v < 0).length, median: vals.length ? vals[Math.floor(vals.length / 2)] : null,
      mean: vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : null, then: label === "1D" ? hist[hist.length - 1] ?? null : [...hist].reverse().find((h) => h.d <= target) ?? null };
  });
  return (
    <>
      <div className="mp-grid in">
        <Stat k="Advancers today">{b.adv}<small> / {b.dec} down</small></Stat>
        <Stat k="Above 50D">{pc(b.above50, b.n)}</Stat>
        <Stat k="Above 200D">{pc(b.above200, b.n)}</Stat>
        <Stat k="52W highs / lows">{b.newHi} / {b.newLo}</Stat>
        <Stat k="Up ≥ 2%">{b.over2}</Stat>
        <Stat k="Down ≥ 2%">{b.under2}</Stat>
      </div>
      <div className="mp-sub">Moves of the names over each window</div>
      <table className="mp-t">
        <thead><tr><th>{PERIOD}</th><th>Up</th><th>Down</th><th>Median</th><th>Average</th></tr></thead>
        <tbody>{rows.map((c) => <tr key={c.label}><td>{c.label}</td><td className="up">{pc(c.up, c.n)}</td><td className="dn">{pc(c.down, c.n)}</td><td className={signCls(c.median, 1)}>{fmtPct(c.median, 1)}</td><td className={signCls(c.mean, 1)}>{fmtPct(c.mean, 1)}</td></tr>)}</tbody>
      </table>
      <div className="mp-sub">Where breadth stood at the start of each window</div>
      <table className="mp-t">
        <thead><tr><th>{PERIOD}</th><th>Above 50D</th><th>Above 200D</th><th>Highs / lows</th></tr></thead>
        <tbody>{rows.map((c) => <tr key={c.label} title={c.then ? `session ${fmtDate(c.then.d)}` : undefined}><td>{c.label}</td><td>{c.then ? pc(c.then.above50, c.then.n) : "–"}</td><td>{c.then ? pc(c.then.above200, c.then.n) : "–"}</td><td>{c.then ? `${c.then.new_hi} / ${c.then.new_lo}` : "–"}</td></tr>)}</tbody>
      </table>
      <p className="mp-note in" id="br-members">{pastMembers(b.n, false, s.idx)}</p>
    </>
  );
}

function Flow({ s }: { s: IndexStats }) {
  const xs = s.sectors.filter((x) => x.turnover != null && x.turnover > 0);
  if (!xs.length) return <Empty title="Turnover not loaded yet">The flow job refreshes volume and market cap every ten minutes during the session.</Empty>;
  const total = xs.reduce((a, x) => a + (x.turnover ?? 0), 0);
  const avgOf = (x: SectorRow) => (x.flow && x.turnover ? x.turnover / x.flow : null);
  const totalAvg = xs.reduce((a, x) => a + (avgOf(x) ?? 0), 0);
  const rows = xs.map((x) => { const avg = avgOf(x), share = (x.turnover! / total) * 100; return { ...x, share, avgShare: avg != null && totalAvg ? (avg / totalAvg) * 100 : null }; }).sort((a, b) => b.turnover! - a.turnover!);
  const maxShare = Math.max(...rows.map((r) => r.share));
  const hasMf = rows.some((r) => r.mfNet != null), totMf = rows.reduce((a, r) => a + (r.mfNet ?? 0), 0);
  return (
    <>
      {rows.map((r) => (
        <div className="fl-row" key={r.sector}>
          <span className="a"><span className="n">{r.sector}</span><span className="s">{money(r.turnover)} · {r.share.toFixed(1)}% of turnover{r.avgShare != null ? ` (avg ${r.avgShare.toFixed(1)}%)` : ""}{r.flow != null ? ` · ${r.flow.toFixed(2)}× avg` : ""}</span><span className="bar"><i style={{ width: `${(r.share / maxShare) * 100}%` }} /></span></span>
          <span className="b">{hasMf && <span className={`v ${signCls(r.mfNet, 0)}`} title="Net money flow: the day's turnover signed by the move from the previous close and scaled by the day's range"><small>net flow</small> {signed(r.mfNet)}</span>}<span className={`p ${signCls(r.pct1d, 1)}`}><small>1D</small> {fmtPct(r.pct1d, 1)}</span></span>
        </div>
      ))}
      <div className="fl-row tot"><span className="a"><span className="n">Index</span><span className="s">{money(total)}{totalAvg ? ` · ${(total / totalAvg).toFixed(2)}× the three-month average` : ""}</span></span><span className="b">{hasMf && <span className={`v ${signCls(totMf, 0)}`}><small>net flow</small> {signed(totMf)}</span>}</span></div>
    </>
  );
}

/** A name's line. `limOn`: the limit chip's switch (slice L-4; lib/limit.ts): a name whose print is at its daily limit gets
 *  the short form, ▲ LIMIT or ▼ LIMIT, 1 px under the price's figures, inside the line's own height, where the line leaves it room
 *  (components/LimitChip.tsx RowLimit, "phone"), with no tap of its own: a tap on it opens the stock page, as on the line. */
function NameRow({ r, value, tag, w, star = false, cls, limOn = false }: { r: StatRow; value: number | null; tag: string; w: string; star?: boolean; cls?: string; limOn?: boolean }) {
  const lim = limOn ? r.lim ?? null : null;
  return (
    <div className={`mp-row tap${star ? " starred" : ""}`} role="button" tabIndex={0} title={`${r.name} (${r.symbol})`} onClick={() => openAsset(r.symbol)}>
      {star && <Star symbol={r.symbol} name={r.name} />}
      <span className="mp-nm"><span className="n">{shortName(r.name)}</span><span className="mp-st one">{r.symbol} · {r.sector ?? "–"}</span></span>
      <span className="mp-px">{lim ? <span className="mp-pxv">{fmtNum(r.close, stockDecimals(r.close))}<RowLimit lim={lim} form="phone" /></span> : fmtNum(r.close, stockDecimals(r.close))}</span>
      <Move v={value} cls={cls} w={w}>{tag}</Move>
    </div>
  );
}

type SortKey = "pct1d" | "pct1w" | "pct1m" | "pct3m" | "pct12m" | "vs200" | "pos52" | "mcap" | "turnover" | "mf_net";
const SORTS: PickOption<SortKey>[] = [{ value: "pct1d", label: "1D %" }, { value: "pct1w", label: "1W %" }, { value: "pct1m", label: "1M %" }, { value: "pct3m", label: "3M %" }, { value: "pct12m", label: "12M %" }, { value: "vs200", label: VS_200D }, { value: "pos52", label: RANGE_52W }, { value: "mcap", label: MKT_CAP }, { value: "turnover", label: "Turnover" }, { value: "mf_net", label: "Net flow" }];
/** What the figure on a screener line is: its window for a change, else the measure the list is sorted by. */
const SORT_W: Record<SortKey, string> = { pct1d: "1D", pct1w: "1W", pct1m: "1M", pct3m: "3M", pct12m: "12M", vs200: "VS 200D", pos52: "52W RANGE", mcap: "MKT CAP", turnover: "TURNOVER", mf_net: "NET FLOW" };
const LIM_PICKS: PickOption<"" | "up" | "down">[] = [{ value: "", label: "Any" }, { value: "up", label: "Up" }, { value: "down", label: "Down" }];
function Screener({ s, limOn }: { s: IndexStats; limOn: boolean }) {
  // the search, the picks, the toggles and how many lines are shown stay with this visit of the page: Back from a name
  // opened here finds the list as it was left, the line tapped where it stood (lib/nav.ts; PHONE-1, 22 Dec 2026: the
  // list came back with its first thirty lines in its first order, another name where the reader had been)
  const [q, setQ] = useEntryState("scr.q", "");
  const [sector, setSector] = useEntryState("scr.sector", "All");
  const [above200, setAbove200] = useEntryState("scr.above200", false);
  const [nearHi, setNearHi] = useEntryState("scr.nearHi", false);
  const [nearLo, setNearLo] = useEntryState("scr.nearLo", false);
  const [sort, setSort] = useEntryState<SortKey>("scr.sort", "pct1d");
  const [desc, setDesc] = useEntryState("scr.desc", true);
  const [shown, setShown] = useEntryState("scr.shown", PAGE);
  // the filters "at limit up" and "at limit down" (slice L-4; A's spec §1.7, the owner's card 1 of 24 Nov 2026), on a
  // Tokyo list with the chip's switch on: one more pick, "Limit", the rows whose print is at that limit, as the server
  // marks them (`lim`). Shown only where it adds no line to the picks, whichever choice is made: beside Order, where
  // that line has room for it as wide as with Down (L-4 fix 3: at 320 px GitHub's faces took it onto a third line with
  // Any chosen). Where it has none it is not shown, and filters nothing (useFitsLine)
  const [limSide, setLimSide] = useEntryState<"" | "up" | "down">("scr.limit", "");
  const picks = useRef<HTMLDivElement>(null), jpLim = limOn && (s.idx === "NK225" || s.idx === "TOPIX");
  const sectors = useMemo(() => ["All", ...[...new Set(s.rows.map((r) => r.sector ?? "Other"))].sort()], [s.rows]);
  // (a sector kept with the entry, or carried to another index, that this list has not: All, as the pick then shows;
  // it filtered every row out under a pick reading the old sector, which All could not clear: PHONE-1's review)
  const sec = sectors.includes(sector) ? sector : "All";
  // (and the kept value goes too, once the list on hand has not that sector: kept, it came back on the first index by the
  // Index pick, which the screen had not shown; the list stays the old index's until the new one lands: PHONE-1's re-check)
  useEffect(() => { if (!sectors.includes(sector)) setSector("All"); }, [sectors]);   // eslint-disable-line react-hooks/exhaustive-deps
  const fits = useFitsLine(picks, jpLim, { wide: true, dep: `${sec}|${sort}|${desc}` }), side = jpLim && fits !== false ? limSide : "";
  const val = (r: StatRow): number | null => (sort === "vs200" ? vs(r.close, r.dma200) : sort === "pos52" ? pos52(r) : (r[sort] ?? null));
  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return s.rows.filter((r) => (sec === "All" || (r.sector ?? "Other") === sec) && (!qq || r.symbol.toLowerCase().includes(qq) || r.name.toLowerCase().includes(qq)) && (!above200 || (r.dma200 != null && r.close > r.dma200)) && (!nearHi || (r.hi52 != null && r.close >= r.hi52 * 0.97)) && (!nearLo || (r.lo52 != null && r.close <= r.lo52 * 1.03)) && (!side || r.lim?.side === side))
      .sort((a, b) => { const x = val(a), y = val(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x - y) * (desc ? -1 : 1); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.rows, q, sec, above200, nearHi, nearLo, side, sort, desc]);
  const tag = (r: StatRow) => { const v = val(r); return v == null ? "–" : sort === "mcap" || sort === "turnover" ? money(v) : sort === "mf_net" ? signed(v) : sort === "pos52" ? `${Math.round(v)}%` : fmtPct(v, 1); };
  const tone = (r: StatRow) => (sort === "mcap" || sort === "turnover" || sort === "pos52" ? null : val(r));
  const toneCls = (r: StatRow) => { const v = tone(r); return sort === "mf_net" ? signCls(v, 0) : signCls(v, 1); };
  const tog = (on: boolean, set: (b: boolean) => void, label: string) => <button type="button" className={`mp-tog${on ? " on" : ""}`} aria-pressed={on} onClick={() => { set(!on); setShown(PAGE); }}>{label}</button>;
  return (
    <>
      <input className="mp-find" type="text" placeholder="Symbol or name" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} />
      <div className="mp-picks" ref={picks}>
        <Pick label="Sector" value={sec} options={sectors} onChange={(v) => { setSector(v); setShown(PAGE); }} />
        <Pick label="Sort by" value={sort} options={SORTS} onChange={setSort} />
        <Pick label="Order" value={desc ? "d" : "a"} options={[{ value: "d", label: "High to low" }, { value: "a", label: "Low to high" }]} onChange={(v) => setDesc(v === "d")} />
        {jpLim && <Pick id="mp-lim-pick" label="Limit" value={side} options={LIM_PICKS} widest onChange={(v) => { setLimSide(v); setShown(PAGE); }} />}
      </div>
      <div className="mp-picks">{tog(above200, setAbove200, "Above 200D")}{tog(nearHi, setNearHi, "Near 52W high")}{tog(nearLo, setNearLo, "Near 52W low")}</div>
      <p className="mp-note first">{rows.length} of {s.rows.length} names<PricedCount idx={s.idx} rows={s.rows} members={s.members} phone /></p>
      <div className="mp-card">
        {rows.length ? rows.slice(0, shown).map((r) => <NameRow key={r.symbol} r={r} value={tone(r)} cls={toneCls(r)} tag={tag(r)} w={SORT_W[sort]} star limOn={limOn} />) : <Empty title="No names match">Loosen the filters.</Empty>}
      </div>
      {rows.length > shown && <button type="button" className="mp-more" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, rows.length - shown)} more of {rows.length}</button>}
    </>
  );
}

export function EquitiesPhone({ sub, onSub, tick }: { sub: string; onSub: (s: string) => void; tick: number }) {
  const { pages, of: pageOf } = useIndexPages(), ix = pageOf(sub);
  // kept with this visit of the page as MARKETS' are (B-28): the open driver above the lists sets their place
  const [period, setPeriod] = useEntryState<ChartPeriod>("eq.period", "12M");
  const [sigmaWindow, setSigmaWindow] = useEntryState<SigmaWindow>("eq.window", "m12");
  const [open, setOpen] = useEntryState<string | null>("eq.open", null);
  const table = useApi<{ rows: TableRow[]; asOf: string }>("table", undefined, tick);
  const st = useApi<IndexStats>("index_stats", { idx: ix.stats }, Math.floor(tick / 5));
  const bh = useApi<{ rows: BreadthRow[] }>("breadth_history", { idx: ix.stats, days: 1100 }, Math.floor(tick / 30));
  const rows = table.data?.rows ?? [];
  const main = rows.find((r) => r.symbol === ix.symbol);
  const support = ix.support.map((x) => rows.find((r) => r.symbol === x)).filter((r): r is TableRow => !!r).slice(0, 4);
  const s = st.data && st.data.rows.length ? st.data : null;
  // the statistics on hand are of `sx`, the list `s.idx` names (the last index's until the new one's land, STALE-1): the
  // currency, the members' credit and the STAND-IN badge go by it, `sp` the page of that list (STALE-2 and its review)
  const sx = s?.idx ?? ix.stats, sp = sx === ix.stats ? ix : INDICES.find((p) => p.stats === sx && !p.statsNote) ?? INDICES.find((p) => p.stats === sx) ?? ix;
  const ccy = CCY[sx] ?? "";
  // MARKET BREADTH's history (breadth_history, asked for the page's list on its own) is drawn only where it is of the list
  // the statistics on hand are of: the new index's history stood beside the last index's figures, under their labels,
  // while the other read was on its way (STALE-2's third check)
  const hist = bh.data && bh.for === keepKey(null, "breadth_history", { idx: sx, days: 1100 }) ? bh.data.rows : [];
  const jp = ix.stats === "NK225" || ix.stats === "TOPIX", us = ix.stats === "SP500" || ix.stats === "NDX";
  const merged = useMemo(() => (s ? mergeClasses(s.rows) : []), [s]);
  const movers = useMemo(() => { const xs = merged.filter((r) => r.pct1d != null).sort((a, b) => b.pct1d! - a.pct1d!); return { top: xs.slice(0, 10), bottom: xs.slice(-10).reverse() }; }, [merged]);
  const limOn = useLimitChip();   // the limit chip (slice L-4; behind its switch, lib/limit.ts): under the price
  const noStats = <div className="mp-card"><ReadEmpty read={st} title="Statistics not computed yet">{st.error ?? "The daily statistics job runs after each close."}</ReadEmpty></div>;
  const sk = SECTOR_KEY[period], sLabel = sk === "pct12m" ? "12M" : period;
  // while the market is open the 1D figures are today's moves so far (Shota, 19 Nov 2026: the S&P 500 was open and
  // the movers were still the day before's)
  // the sticky head keeps the list's id ("SP500 names") while the owner's Q1 is open (the designer's ruling of 1 Dec
  // 2026: names there make the head one line taller on some pages); every other head, line and tooltip names the list
  // TWSE's list (TAIEX's page, behind its switch) keeps its id there too, "TWSE", with no "names" after it (C/idx-workorder.md
  // §3.5, A-10): its name, "TWSE listed companies", drew TAIEX's head one line taller than any page of live's at most
  // phone widths (the layout check of 9 Dec 2026, I4b4-L1)
  const listWords = s ? (s.idx === "TWSE" ? s.idx : `${s.idx} names`) : "";
  const of = s ? (s.live ? <><span className="badge live" id="eq-live" title={`Today's moves so far. Longer periods are measured to the close of ${fmtDate(s.asOf)}.`}>INTRADAY</span>{listWords} · 1D at {fmtStamp(s.live.asOf)}</> : `${listWords} · closes of ${fmtDate(s.asOf)}`) : "";
  return (
    <Screen title={TAB.equities} subBelow sub={<>{of || (emptyOf(st) === "answered" ? "" : emptyOf(st) === "failed" ? <span className="warn">{st.error}</span> : "loading…")}{sp.statsNote && <span className="badge proxy" title={sp.statsNote}>STAND-IN</span>}</>}
      right={<Pick label="Index" value={ix.id} options={pages.map((i) => ({ value: i.id, label: i.label }))} onChange={(v) => { setOpen(null); onSub(v); }} />}>
      <div className="mp-picks top">
        <Pick label={PERIOD} value={period} options={CHART_PERIODS} onChange={setPeriod} />
        <Pick label={SIGMA_WINDOW} value={sigmaWindow} options={WINDOWS} onChange={setSigmaWindow} title="Rolling window for the mean and σ bands on the daily charts, in trading days: 1M = 21, 12M = 252, 36M = 756" />
        <JumpPick dep={`${ix.id}|${!!s}`} />
      </div>
      {/* its head links to the index's own instrument page (IDX-1a-3, C-1; D-R16: no row of its own), where it costs no height */}
      <Section title={ix.label} aux={<KeyDataLink symbol={ix.symbol} name={main && !main.proxyFor ? main.name : ix.symbol} phone />}>
        {main ? <InstrumentRow r={main} period={period} tick={tick} open fixed sigmaWindow={sigmaWindow} /> : <ReadEmpty read={table} title="Awaiting the data feed">{table.error ?? "The index chart loads with the market table."}</ReadEmpty>}
      </Section>
      {/* its count only once the table is read (FOLLOW-3, 24 Dec 2026: "0 of 4" stood over "Loading" and "Not read") */}
      <Section title={DRIVERS} aux={table.data ? `${support.length} of 4` : ""}>
        {support.length ? support.map((r) => <InstrumentRow key={r.symbol} r={r} period={period} tick={tick} sigmaWindow={sigmaWindow} open={open === r.symbol} onToggle={() => setOpen(open === r.symbol ? null : r.symbol)} />) : <ReadEmpty read={table} title="Drivers">Four related markets shown beside the index (an index future, other indices, a currency, a yield, the VIX or copper) load with the market table.</ReadEmpty>}
      </Section>
      <Section title="Market breadth" card={false}>{s ? <div className="mp-card pad">{s.breadth ? <Breadth s={s} hist={hist} /> : <Empty title="No breadth yet" />}</div> : noStats}</Section>
      <Section title="Flow by sector · 1D" aux={s ? ccy : ""} card={false}>{s ? <div className="mp-card"><Flow s={s} /></div> : noStats}</Section>
      <Section title={`Sector performance · ${sLabel}`} aux="cap-weighted" card={false}>
        {s ? <div className="mp-card">{[...s.sectors].sort((a, b) => ((b[sk] as number | null) ?? -Infinity) - ((a[sk] as number | null) ?? -Infinity)).map((x) => (
          <div className="mp-row plain" key={x.sector}>
            <span className="mp-nm"><span className="n">{x.sector}</span><span className="mp-st one">{x.n} names · {x.n ? `${Math.round((x.above200 / x.n) * 100)}%` : "–"} above 200D</span></span>
            <span />
            <Move v={x[sk] as number | null} cls={signCls(x[sk] as number | null, 1)} w={sLabel}>{fmtPct(x[sk] as number | null, 1)}</Move>
          </div>
        ))}</div> : noStats}
      </Section>
      <Section title="Short interest" aux={jp ? <SourceLine short="JPX" full={JPX_SHORT_FILES} /> : s?.shorts ? `FINRA · ${fmtDate(s.shorts.d)}` : ""} card={false}>
        <div className="mp-card pad mp-legacy">
          {jp ? <JpShortPanel idx={ix.stats} /> : s?.shorts ? (
            <>
              <div className="mp-grid in two"><Stat k="Average short-volume share">{(s.shorts.avgRatio * 100).toFixed(1)}%</Stat><Stat k="Names">{s.rows.filter((r) => r.shortRatio != null).length}</Stat></div>
              <div className="mp-sub">Average short-volume share, daily · 12 months</div>
              <Bars data={(s.shorts.history ?? []).map((h) => ({ d: h.d, v: h.v == null ? null : h.v * 100 }))} fmt={(v) => `${v.toFixed(1)}%`} height={120} />
              <div className="mp-sub">Highest short-volume share</div>
              <table className="mp-t left"><thead><tr><th>Name</th><th>Short vol %</th></tr></thead><tbody>{s.shorts.top.slice(0, 10).map((x) => <tr key={x.symbol} onClick={() => openAsset(x.symbol)}><td>{x.name}</td><td>{(x.ratio * 100).toFixed(0)}%</td></tr>)}</tbody></table>
            </>
          ) : us ? <ReadEmpty read={st} title="No short-volume data">The FINRA job runs after the US close.</ReadEmpty> : <Empty title={NO_SHORT_TITLE}>{NO_SHORT_TEXT}</Empty>}
        </div>
      </Section>
      <Section title="Movers · 1D" card={false}>
        {s ? <>
          <div className="mp-card"><div className="mp-cap">Top 10</div>{movers.top.map((r) => <NameRow key={r.symbol} r={r} value={r.pct1d} cls={signCls(r.pct1d, 1)} tag={fmtPct(r.pct1d, 1)} w="1D" limOn={limOn} />)}</div>
          <div className="mp-card gap"><div className="mp-cap">Bottom 10</div>{movers.bottom.map((r) => <NameRow key={r.symbol} r={r} value={r.pct1d} cls={signCls(r.pct1d, 1)} tag={fmtPct(r.pct1d, 1)} w="1D" limOn={limOn} />)}</div>
        </> : noStats}
      </Section>
      <Section title="Heat map" aux="colour = 1D %" card={false}>{s ? <div className="mp-card hmap"><HeatMap s={s} rows={merged} height={470} /></div> : noStats}</Section>
      {/* who published the members, on every list (D-I1): "members: ‹publisher›" with no date, the card with the list and
          its date; "· personal use" and the owner's paragraph only where the owner gave them (D-R3, D-R19) */}
      <Section title="Screener" aux={s && MEMBERS_SOURCE[sx] ? <SourceLine short={MEMBERS_SOURCE[sx].short} full={membersCard(sx, membersDate(s).d)} personal={MEMBERS_SOURCE[sx].personal} /> : undefined} card={false}>{s ? <Screener s={s} limOn={limOn} /> : noStats}</Section>
    </Screen>
  );
}
