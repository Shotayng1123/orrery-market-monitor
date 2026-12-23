import { Fragment, useMemo, useRef } from "react";
import { Empty, ReadEmpty } from "../components/Panel";
import { emptyOf } from "../lib/failed";
import { Pick } from "../components/Pick";
import { Star } from "../components/Star";
import { money, openAsset } from "../components/CompanyCard";
import { calendarDays, earningsRows, REGION, REGIONS, resultsPast, SIZES, type EarningsAnswer, type EarningsRow } from "../components/Earnings";
import { MARKS_NOTE, RESULTS_NOTE, resultsDayLabel, resultsStatusShort } from "../lib/results";
import { Screen, Section, usePlaceAtNext } from "../components/PhoneKit";
import { useApi } from "../lib/useApi";
import { useRowCap, useRowCapScrolls } from "../lib/useRowCap";
import { useEntryState } from "../lib/nav";
import type { EconEvent, NewsItem } from "../lib/types";
import { fmtClock, fmtWhen, SGT } from "../lib/time";
import { categoryLabel, CURRENCY, HEADLINES, membersByTip, MKT_CAP, RESULTS_CALENDAR, TAB } from "../lib/labels";
import { fmtStampSafe } from "./shared";
import { CAL_MODES, calendarRows, CATEGORY_OPTIONS, dayLabel, dayOf, decodeEntities, IMPACTS, NEWS_CATEGORIES, SCOPES } from "./News";

/** NEWS for a phone (preview, lib/phone.ts; Shota, 17 Nov 2026): the calendar and the headlines of the desktop tab
 *  as lists at reading size. The calendar is a box of ten lines that scrolls inside itself and opens at the next
 *  event (Shota, 16 Nov), high-impact events only to start with; the headlines come thirty at a time. */
const SHOWN = 10, PAGE = 30;

/** The calendar's box of events and its note under it: `note` as NewsPhone words it, and "scroll inside the box for more"
 *  only where the box scrolls, more events than it shows at once (FOLLOW-2, 23 Dec 2026: said over any list, also one the
 *  box showed whole, as up to ten events on one day on an iPhone 13; FOLLOW-1's review, on main too). */
function MacroList({ events, listKey, note }: { events: EconEvent[]; listKey: string; note: string }) {
  const box = useRef<HTMLDivElement>(null);
  const scrolls = useRowCapScrolls(box, SHOWN, ".ev-row", ".ev-day", [events.length > 0]);
  usePlaceAtNext(box, `${listKey}|${events.length > 0}`);
  const now = Date.now();
  const nextIdx = events.findIndex((e) => Date.parse(e.at) > now);
  return (<>
    <div className="mp-card"><div className="mp-scroll" ref={box}><div>
      {events.map((e, i, arr) => {
        const past = Date.parse(e.at) < now;
        return (
          <Fragment key={e.id}>
            {(i === 0 || dayOf(e.at) !== dayOf(arr[i - 1].at)) && <div className="ev-day">{dayLabel(e.at)}</div>}
            <div className={`ev-row${past ? " past" : ""}${i === nextIdx ? " next" : ""}`} title={fmtStampSafe(e.at)}>
              <span className="ev-t">{fmtClock(new Date(e.at), SGT)}<small>{e.currency ?? e.country}</small></span>
              <span className="ev-m">
                <span className="ev-n"><i className={`imp ${e.impact[0].toLowerCase()}`} title={`${e.impact} impact`} />{e.title}{e.kind === "speech" ? " · speech" : e.kind === "report" ? " · report" : ""}</span>
                <span className="ev-s">Consensus {e.forecast ?? "–"} · Previous {e.previous ?? "–"}</span>
              </span>
              <span className={`ev-a ${e.better === true ? "up" : e.better === false ? "dn" : ""}`}>{e.actual ?? (past ? "–" : "")}</span>
            </div>
          </Fragment>
        );
      })}
    </div></div></div>
    <p className="mp-note">{note}{scrolls ? " · scroll inside the box for more" : ""}</p>
  </>);
}

/** The results calendar's lines: under the bar of each company's own market's day, its date's mark (conf. or est.)
 *  where the time used to be, as the source gives no release time (A-30). */
function EarningsList({ rows }: { rows: EarningsRow[] }) {
  const box = useRef<HTMLDivElement>(null);
  useRowCap(box, SHOWN, ".ev-row", ".ev-day", [rows.length > 0]);
  const days = useMemo(() => calendarDays(rows), [rows]);
  return (
    <div className="mp-scroll" ref={box}><div>
      {days.map((r, i, arr) => (
        <Fragment key={r.symbol}>
          {(i === 0 || r.day !== arr[i - 1].day) && <div className="ev-day">{resultsDayLabel(r.day)}</div>}
          <div className={`ev-row tap${resultsPast(r) ? " past" : ""}`} role="button" tabIndex={0} title={`${r.name} (${r.symbol}) · ${r.indices.join(", ")}${membersByTip(r.indices)}`} onClick={() => openAsset(r.symbol)}>
            <span className="ev-t">{resultsStatusShort(r.estimate, r.symbol, r.indices)}<small>{r.symbol}</small></span>
            <span className="ev-m">
              <span className="ev-n">{r.name}</span>
              <span className="ev-s">{r.sector ?? "–"}</span>
            </span>
            <span className="ev-a sm">{r.mcapUsd == null ? "–" : `$${money(r.mcapUsd)}`}</span>
            <Star symbol={r.symbol} name={r.name} />
          </div>
        </Fragment>
      ))}
    </div></div>
  );
}

export function NewsPhone({ tick }: { tick: number }) {
  // the picks and how many headlines are shown stay with this visit of the tab: Back from a page opened here (a
  // headline's company, a company of the results calendar) finds the lists as they were left (lib/nav.ts; PHONE-1,
  // 22 Dec 2026: the headlines came back thirty and the picks at their first choices); a fresh visit starts anew
  const [calMode, setCalMode] = useEntryState<"macro" | "earnings">("news.type", "macro");
  const [imp, setImp] = useEntryState<"high" | "hm" | "all">("news.impact", "high");
  const [scope, setScope] = useEntryState<"major" | "all">("news.scope", "major");
  const [ccyPick, setCcy] = useEntryState("news.ccy", "All");
  const [region, setRegion] = useEntryState<(typeof REGIONS)[number]>("news.region", "All");
  const [big, setBig] = useEntryState("news.big", true);
  const [cat, setCat] = useEntryState<(typeof NEWS_CATEGORIES)[number]>("news.category", "All");
  const [shown, setShown] = useEntryState("news.shown", PAGE);
  const cal = useApi<{ rows: EconEvent[] }>("calendar", undefined, Math.floor(tick / 5));   // the calendar syncs hourly, the headlines every ten minutes
  const ern = useApi<EarningsAnswer>(calMode === "earnings" ? "earnings" : null, { days: 21 }, Math.floor(tick / 30));
  const news = useApi<{ rows: NewsItem[] }>("news", { category: cat === "All" ? undefined : cat, n: 150 }, Math.floor(tick / 5));
  const { events, ccy, ccys } = useMemo(() => calendarRows(cal.data?.rows ?? [], imp, scope, ccyPick), [cal.data, imp, scope, ccyPick]);
  const companies = useMemo(() => earningsRows(ern.data).filter((r) => (region === "All" || REGION(r) === region) && (!big || (r.mcapUsd ?? 0) >= 1e10)), [ern.data, region, big]);
  // FOLLOW-1 (23 Dec 2026): a calendar read whose events the picks leave none of says "No events match", as EQUITIES'
  // screener and the results calendar say theirs, and the note says "no upcoming events in the feed yet" only of the feed
  // (`upcoming`: an event ahead in it, whatever the picks leave). Both said so of the events the picks left: "No calendar
  // loaded" over "The calendar sync runs every hour.", and no events ahead, over a calendar loaded with some
  const upcoming = (cal.data?.rows ?? []).some((e) => Date.parse(e.at) > Date.now());
  // the note under the calendar: how many events the picks leave, once the calendar is read (FOLLOW-2, 23 Dec 2026: "0
  // events" stood under "Loading", and under "No calendar loaded" over a read that failed with nothing on hand, where
  // no count is known; a computer's says "times in SGT" there, which a phone's head says), the feed's source, whether
  // it has events ahead, and over a list that scrolls, MacroList's scroll words; none of them, no note
  const calNote = [cal.data ? `${events.length} ${events.length === 1 ? "event" : "events"}` : "", cal.data?.rows[0]?.source === "fxstreet" ? "FXStreet" : cal.data?.rows.length ? "ForexFactory" : "", cal.data && !upcoming ? "no upcoming events in the feed yet" : ""].filter(Boolean).join(" · ");
  const heads = news.data?.rows ?? [];
  const macro = calMode === "macro";
  return (
    <Screen title={TAB.news} sub="times in SGT">
      <Section title={macro ? "Economic calendar" : RESULTS_CALENDAR} card={false}>
        <div className="mp-picks">
          <Pick label="Type" value={calMode} options={CAL_MODES} onChange={setCalMode} />
          {macro ? <>
            <Pick label="Impact" value={imp} options={IMPACTS} onChange={setImp} />
            <Pick label="Countries" value={scope} options={SCOPES} onChange={setScope} />
            <Pick label={CURRENCY} id="cal-ccy" value={ccy} options={ccys} onChange={setCcy} title="Only the events of one currency (JPY: Japan's)" />
          </> : <>
            <Pick label="Region" value={region} options={REGIONS} onChange={setRegion} />
            <Pick label={MKT_CAP} value={big ? "big" : "all"} options={SIZES} onChange={(v) => setBig(v === "big")} />
          </>}
        </div>
        {macro && events.length ? <MacroList events={events} listKey={`${imp}|${scope}|${ccy}`} note={calNote} /> : <>
          <div className="mp-card">
            {macro
              ? (cal.data?.rows.length ? <Empty title="No events match">Widen the impact, the countries or the currency.</Empty> : emptyOf(cal) === "loading" ? <Empty title="Loading" /> : <Empty title="No calendar loaded">{cal.error ?? "The calendar sync runs every hour."}</Empty>)
              : (companies.length ? <EarningsList rows={companies} /> : <ReadEmpty read={ern} title="No companies match" wait="Loading results dates">{ern.error ?? "Widen the region or the market cap."}</ReadEmpty>)}
          </div>
          {/* (the results calendar's count, too, only once its dates are read: FOLLOW-2's review, 23 Dec 2026, on main too: "0
              companies over three weeks" stood under "Loading results dates", and under "Not read" over a read that failed
              with nothing on hand) */}
          {macro ? calNote && <p className="mp-note">{calNote}</p> : <p className="mp-note"><span id="ern-note">{ern.data ? `${companies.length} companies over three weeks · ` : ""}{RESULTS_NOTE} · {MARKS_NOTE}</span></p>}
        </>}
      </Section>
      <Section title={HEADLINES} aux={<Pick label="Category" value={cat} options={CATEGORY_OPTIONS} onChange={(c) => { setCat(c); setShown(PAGE); }} />} card={false}>
        {heads.length ? (
          <>
            <div className="mp-card">
              {heads.slice(0, shown).map((it) => (
                <a className="nw-row" key={it.id} href={it.url} target="_blank" rel="noreferrer">
                  <span className="nw-meta"><b>{it.source}</b><span>{fmtWhen(it.publishedAt)}</span>{cat === "All" && <span className="nw-cat">{categoryLabel(it.category)}</span>}</span>
                  <span className="nw-title">{decodeEntities(it.title)}</span>
                  {it.tickers?.length > 0 && (
                    <span className="nw-tk">{it.tickers.slice(0, 3).map((t) => <button type="button" key={t.s} title={`Open ${t.n} (${t.s})`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); openAsset(t.s); }}>{t.n}</button>)}</span>
                  )}
                </a>
              ))}
            </div>
            {heads.length > shown && <button type="button" className="mp-more" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, heads.length - shown)} more of {heads.length}</button>}
          </>
        ) : <div className="mp-card"><ReadEmpty read={news} title="No headlines">{news.error ?? "The news job runs every ten minutes."}</ReadEmpty></div>}
      </Section>
    </Screen>
  );
}
