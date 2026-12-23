import { useAddBox } from "../lib/candidates";
import { Fragment, useEffect, useRef, useState } from "react";
import { ReadEmpty } from "../components/Panel";
import { Pick, type PickOption } from "../components/Pick";
import { Star } from "../components/Star";
import { openAsset } from "../components/CompanyCard";
import { Move, Screen, Section } from "../components/PhoneKit";
import { NotifyNudge } from "../components/Notify";
import { useApi } from "../lib/useApi";
import { useWatch } from "../lib/watch";
import { fmtPct, fmtSigma, signCls } from "../lib/fmt";
import { sigmaNoteLine } from "../lib/alertline";
import { asOfLine, asOfOf, asOfTitle, fmtDate, fmtWhen } from "../lib/time";
import { classLabel, hitLine, PERIOD, RESULTS_AHEAD, TAB } from "../lib/labels";
import { byResultsDay, MARKS_NOTE, RESULTS_NOTE, resultsAhead, resultsDayLabel, resultsStatusShort } from "../lib/results";
import { cellBp } from "./Market";
import { ClosedNow } from "../components/ClosedNow";
import { closedWords, decode, lastCell, sourcesOf, useWatchMarkets, WINDOWS, WL_ALERTS_EMPTY, type Feed, type WatchRow } from "./Watchlist";
import { NAV_WAIT, useEntryState } from "../lib/nav";
import { RowLimit } from "../components/LimitChip";
import { useLimitChip } from "../lib/limit";

/** WATCHLIST for a phone (preview, lib/phone.ts; Shota, 17 Nov 2026): the user's own names as lines with one
 *  change (the period is picked at the top), then their results dates, alerts, headlines and research mentions.
 *  Each line says what it is as of under the name, and its change says its window (19 Nov 2026). */
type Key = (typeof WINDOWS)[number][0];
const KEYS: PickOption<Key>[] = WINDOWS.map(([value, , label]) => ({ value, label }));
/** The change a line shows: a yield's in bp (the change of its level), anything else's in per cent. */
const change = (r: WatchRow, k: Key): { v: number | null; text: string; cls: string } => {
  if (!r.isYield) return { v: r[k], text: fmtPct(r[k], 1), cls: signCls(r[k], 1) };
  const v = r[WINDOWS.find((x) => x[0] === k)![1]] ?? null;
  return { v, text: cellBp(v), cls: signCls(v == null ? null : v * 100, 1) };
};

export function WatchlistPhone({ tick }: { tick: number }) {
  const w = useWatch();
  const list = useApi<{ rows: WatchRow[] }>("watch_list", { v: w.version }, tick);
  const feed = useApi<Feed>("watch_feed", { v: w.version }, Math.floor(tick / 5));
  // the period stays with this visit of the tab: Back from a name's page finds each line's figure of the period
  // picked (lib/nav.ts; PHONE-1, 22 Dec 2026: it came back on 1D)
  const [k, setK] = useEntryState<Key>("watch.period", "pct1d");
  const box = useAddBox(w.has);
  // `away`: the names could not be looked up while the reader was away from the field (failed as it was left, or after):
  // names asked again at the connection's return then wait for the field to be entered again (or Add pressed), not drawn
  // as a card under it while the reader has gone on down the page (NET-5's review, S-5; its re-check: a lookup that
  // failed after the field was left, and Add, which leaves the field, hid the names Add then pointed to). Names already
  // listed are not touched: a tap on one leaves the field first
  // (`pressed`: Add was pressed since the field was last entered: its press, not a leaving, took the reader out of the field,
  // and the names it waits for are shown, whenever its lookup fails; the final check of the re-check)
  const [away, setAway] = useState(false), inField = useRef(false), pressed = useRef(false);
  useEffect(() => { if (box.failed && !inField.current && !pressed.current) setAway(true); }, [box.failed]);   // (a failure that lands with the reader away)
  const rows = list.data?.rows ?? [], src = sourcesOf(rows);
  const market = useWatchMarkets(tick);   // each name's market, for the line of those that are shut and a row's tooltip
  const limOn = useLimitChip();   // the limit chip (slice L-3c; behind its switch, lib/limit.ts): under the price
  const alerts = feed.data?.alerts ?? [], news = feed.data?.news ?? [], research = feed.data?.research ?? [];
  // each name's next results under the day bar of its own market's day, no time of day (A-30)
  const ahead = byResultsDay(rows.filter((r) => resultsAhead(r.earningsAt)), (r) => r.earningsAt, (r) => r.symbol);
  const name = (s: string) => rows.find((r) => r.symbol === s)?.name ?? s;
  return (
    <Screen title={TAB.watch} sub={list.data ? `${rows.length} name${rows.length === 1 ? "" : "s"}${rows.length ? " · times in SGT" : ""}` : list.error ? <span className="warn">{list.error}</span> : "loading…"} right={<Pick label={PERIOD} value={k} options={KEYS} onChange={setK} />}>
      <form className="mp-add" onSubmit={(e) => { e.preventDefault(); pressed.current = true; setAway(false); void box.submit(); }}>
        <input className="mp-find" id="wl-add" type="text" aria-label="Add a name to the watchlist" placeholder="Add: toyota, NVDA, 7203" value={box.text} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} onChange={(e) => { box.setText(e.target.value); pressed.current = false; setAway(false); }} onFocus={() => { inField.current = true; pressed.current = false; setAway(false); }} onBlur={() => { inField.current = false; pressed.current = false; box.drop(); if (box.failed) setAway(true); }}
          onKeyDown={(e) => { if (e.key === "Escape") box.drop(); }} />
        <button type="submit" className="mp-act">Add</button>
      </form>
      {box.msg && <p id="wl-msg" className={`mp-note${box.msg.kind === "err" ? " warn" : ""}`}>{box.msg.text}</p>}
      {!away && (box.hits.length > 0 || box.busy || !!box.failed) && (
        <div className="mp-card mp-cands" id="wl-cands">
          {box.busy && !box.hits.length && <div className="mp-cand none">Searching…</div>}
          {box.failed && <div className="mp-cand none" id="wl-failed">The names could not be looked up: {box.failed}.</div>}
          {box.hits.map((h) => (
            <button type="button" className={`mp-cand${w.has(h.symbol) ? " have" : ""}`} key={h.symbol} onClick={() => void box.addHit(h)}>
              <span className="w"><span className="n">{h.name}</span><span className="k"><b>{h.symbol}</b>{hitLine(h) ? ` · ${hitLine(h)}` : ""}</span></span>
              <span className="a">{w.has(h.symbol) ? "In your list" : "Add"}</span>
            </button>
          ))}
        </div>
      )}
      {/* until the names have come, Back holds the list where it stood (lib/nav.ts; B-33): the sections below are drawn
          first, and the names then arrive above them. The same until the market table has come: the line of the
          markets that are shut, above the names, is at its full length only then */}
      {(!w.ready || (!list.data && !list.error) || !market.ready) && <span {...{ [NAV_WAIT]: "" }} hidden />}
      <Section title="My names" aux="times in SGT" card={false}>
        {/* the markets of my names that are shut, each with when it opens: above the list (the designer's D-62) */}
        {rows.length > 0 && <ClosedNow id="wl-opens" rows={rows.map(market)} phone />}
        <div className="mp-card">
          {rows.length ? rows.map((r) => {
            const a = asOfOf(r.asOf, r.asOfKind), c = change(r, k), lim = limOn ? r.lim ?? null : null;
            return (
              <div className={`mp-row tap starred${lim ? " lim" : ""}`} key={r.symbol} role="button" tabIndex={0} title={`${r.name} (${r.symbol}) · ${asOfTitle(a, r.source)}${closedWords(market(r))}`} onClick={() => openAsset(r.symbol)}>
                <Star symbol={r.symbol} name={r.name} />
                <span className="mp-nm"><span className="n">{r.name}</span><span className="mp-st one">{r.symbol} · <span className="nb">{asOfLine(a)}</span></span></span>
                <span className="mp-px">{lastCell(r)}</span>
                <Move v={c.v} cls={c.cls} w={KEYS.find((x) => x.value === k)?.label}>{c.text}</Move>
                {lim && <RowLimit lim={lim} form="phone" />}
              </div>
            );
          }) : <ReadEmpty read={list} title={w.ready ? "Your watchlist is empty" : "Loading your watchlist"} wait="Loading your watchlist">{list.error ?? (w.ready ? "Press the star beside a name on its page, in the screener or in the results calendar, or type part of a name or of a symbol above and choose from the list." : "")}</ReadEmpty>}
        </div>
        {rows.length > 0 && <p className="mp-note" id="wl-src">{src ? `${/[,;]/.test(src) ? "Sources" : "Source"}: ${src}. ` : ""}A time is a print's, a date a close's or an official yield's day; a yield's changes are in bp.</p>}
      </Section>
      <Section title={RESULTS_AHEAD} aux="Yahoo Finance · dates only" card={false}>
        <div className="mp-card">
          {ahead.length ? ahead.map((r, i, arr) => (
            <Fragment key={r.symbol}>
              {(i === 0 || r.day !== arr[i - 1].day) && <div className="ev-day">{resultsDayLabel(r.day)}</div>}
              <div className="ev-row tap" role="button" tabIndex={0} onClick={() => openAsset(r.symbol)}>
                <span className="ev-t">{resultsStatusShort(r.earningsEst, r.symbol)}</span>
                <span className="ev-m"><span className="ev-n">{r.name}</span><span className="ev-s">{r.symbol} · {r.sector ?? classLabel(r.kind)}</span></span>
              </div>
            </Fragment>
          )) : <ReadEmpty read={list} title="No dates ahead">{rows.length ? "None of your names has a results date in the feed." : "Add names to see their results dates."}</ReadEmpty>}
        </div>
        {ahead.length > 0 && <p className="mp-note" id="wl-results-note">{RESULTS_NOTE} · {MARKS_NOTE}.</p>}
      </Section>
      <Section title="Alerts on my names" aux={feed.data ? `${alerts.length} recent` : ""}>
        {rows.length > 0 && <NotifyNudge />}
        {alerts.length ? alerts.map((a) => {
          // a σ move: its σ beside the time (a yield's has no per cent), what it is and its window and source under it (F3)
          const sg = a.kind === "sigma", v = sg ? a.sigma ?? null : a.pct;
          const body = <><span className="nw-meta"><span>{fmtWhen(a.at)}</span>{v != null && <b className={signCls(v, 1)}>{sg ? fmtSigma(v) : fmtPct(v, 1)}</b>}</span><span className="nw-title">{a.msg}</span>{sg && <span className="nw-note">{sigmaNoteLine(a)}</span>}</>;
          return a.url ? <a className="nw-row" key={a.id} data-kind={a.kind} href={a.url} target="_blank" rel="noreferrer">{body}</a> : <div className="nw-row" key={a.id} data-kind={a.kind} role="button" tabIndex={0} onClick={() => openAsset(a.symbol)}>{body}</div>;
        }) : <ReadEmpty read={feed} title="No alerts">{feed.error ?? WL_ALERTS_EMPTY}</ReadEmpty>}
      </Section>
      <Section title="Headlines on my names" aux={feed.data ? `${news.length} in the feed` : ""}>
        {news.length ? news.slice(0, 30).map((it) => (
          <a className="nw-row" key={it.id} href={it.url} target="_blank" rel="noreferrer">
            <span className="nw-meta"><b>{it.source}</b><span>{fmtWhen(it.publishedAt)}</span></span>
            <span className="nw-title">{decode(it.title)}</span>
            <span className="nw-tk">{it.tickers.filter((t) => w.has(t.s)).map((t) => <button type="button" key={t.s} onClick={(e) => { e.preventDefault(); e.stopPropagation(); openAsset(t.s); }}>{t.n}</button>)}</span>
          </a>
        )) : <ReadEmpty read={feed} title="No headlines">{feed.error ?? "Headlines that name one of your companies appear here."}</ReadEmpty>}
      </Section>
      <Section title="In research" aux="pieces that mention my names">
        {research.length ? research.map((r) => (
          <button type="button" className="rs-row" key={r.key} onClick={() => { location.hash = `research/${encodeURIComponent(r.key)}`; }}>
            <span className="meta"><span>{fmtDate(r.d)}</span><span>{r.symbols.map(name).join(" · ")}</span></span>
            <span className="t">{r.title}</span>
          </button>
        )) : <ReadEmpty read={feed} title="No mentions">{feed.error ?? "Daily notes and weekly reports that mention your names appear here."}</ReadEmpty>}
      </Section>
    </Screen>
  );
}
