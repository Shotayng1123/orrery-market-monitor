import { Fragment, useMemo, useRef, useState } from "react";
import { ReadEmpty } from "./Panel";
import { Star } from "./Star";
import { Pick, type PickOption } from "./Pick";
import { hideCard, money, openAsset, showCard } from "./CompanyCard";
import { useApi } from "../lib/useApi";
import { useRowCap } from "../lib/useRowCap";
import { membersByTip, MKT_CAP } from "../lib/labels";
import { byResultsDay, calendarFlag, MARKS_NOTE, RESULTS_NOTE, resultsDay, resultsDayLabel, resultsStatusShort, resultsTip } from "../lib/results";

/** A row of the earnings route. `estimate` is Yahoo's flag; a page reads null (the source does not say) as a dash. */
export interface EarningsRow { symbol: string; name: string; sector: string | null; indices: string[]; mcapUsd: number | null; at: string; estimate: boolean | null }
/** The earnings route's answer. `estimateAsGiven` (since 20 Nov 2026): `estimate` is Yahoo's flag as Yahoo gives it, null
 *  where it gives none; a server from before sent false for a missing flag too (lib/results.ts calendarFlag). */
export interface EarningsAnswer { rows: EarningsRow[]; source: string; estimateAsGiven?: boolean }
/** The rows with the flag a page may show: a false from a server before 20 Nov 2026 is not a confirmation (F4). */
export const earningsRows = (a: EarningsAnswer | null | undefined): EarningsRow[] => (a?.rows ?? []).map((r) => ({ ...r, estimate: calendarFlag(r.estimate, a?.estimateAsGiven) }));
export const REGION = (r: EarningsRow): "US" | "Japan" | "Asia" => (r.indices.some((i) => i === "SP500" || i === "NDX") ? "US" : r.indices.some((i) => i === "NK225" || i === "TOPIX") ? "Japan" : "Asia");
export const REGIONS = ["All", "US", "Japan", "Asia"] as const;
export const SIZES: PickOption<"big" | "all">[] = [{ value: "big", label: "USD 10bn+" }, { value: "all", label: "All" }];
/** The calendar's rows under the day bars of their own markets' days (A-30): a US company's 17 Nov stays 17 Nov,
 *  although its moment is the 18th in Singapore. Each row keeps its `day`. */
export const calendarDays = (rows: readonly EarningsRow[]) => byResultsDay(rows, (r) => r.at, (r) => r.symbol, (r) => r.indices);
/** Whether a company's results day is behind us: a day before today in its own market (greyed, as past events are). */
export const resultsPast = (r: EarningsRow & { day: string }, now = Date.now()): boolean => r.day < (resultsDay(new Date(now).toISOString(), r.symbol, r.indices) ?? "");

/** The results calendar: index constituents reporting over the next three weeks, under a bar for each day, the day in
 *  the company's own market as the quote feed gives it, and no time of day (the source does not state the company's
 *  release time). "est." has not been confirmed by the company. */
export function EarningsCalendar({ tick }: { tick: number }) {
  const e = useApi<EarningsAnswer>("earnings", { days: 21 }, Math.floor(tick / 30));
  const [region, setRegion] = useState<(typeof REGIONS)[number]>("All");
  const [big, setBig] = useState(true);
  const rows = useMemo(() => calendarDays(earningsRows(e.data).filter((r) => (region === "All" || REGION(r) === region) && (!big || (r.mcapUsd ?? 0) >= 1e10))), [e.data, region, big]);
  const box = useRef<HTMLDivElement>(null);
  useRowCap(box, 10, "tr.ecrow", "tr.cls", [rows.length > 0]);   // phone: ten companies at a time, the rest by scrolling inside the panel
  // the note beside the picks gives its count of companies only once the dates are read, a dash in its place until then
  // (FOLLOW-3, 24 Dec 2026: "0 companies" stood beside "Loading results dates", and beside "Not read" over a read that
  // failed with nothing on hand, where no count is known; a read asked again, or refused, with the dates on hand keeps
  // the count of those drawn). The dash is one figure wide, so the note keeps its length for a count of one figure, and
  // is one or two characters longer once read for a count of two or three (FOLLOW-3's review, 24 Dec 2026: it said the
  // dash kept the note's length). Measured at text AUTO with COMPACT off, the picks' row is as tall while the dates are
  // on their way as once read, with 5, 43, 95, 143 and 956 companies, at every 8 px from 760 to 1,920 px on a computer,
  // and with 5, 43 and 95 at every px from 300 to 500 px in the classic phone layout; with 143 or 956 the classic
  // layout's note takes one more line once read at 335 to 340 px wide, and the row grows from 115.4 to 131.4 px, as on
  // main ("0 companies" there). With the count left out (the stand-in's 43 companies, text AUTO, COMPACT off) the
  // classic layout's note was a line shorter until the dates came at 55 of those 201 widths (390 px among them), and a
  // computer's at 54 of the 1,200 from 721 to 1,920 px, every px from 727 to 780 (FOLLOW-3's review and its re-check,
  // 24 Dec 2026), and the list stood 16 px higher there (a phone's note, "Yahoo Finance · …" until then, leaves the
  // count out: it stands under its list; FOLLOW-2's review)
  return (
    <>
      <div className="chips ernchips">
        <Pick label="Region" value={region} options={REGIONS} onChange={setRegion} />
        <Pick label={MKT_CAP} value={big ? "big" : "all"} options={SIZES} onChange={(v) => setBig(v === "big")} />
        <span className="mut" style={{ marginLeft: 4 }} id="ern-note" title="Each company's day in its own market (Tokyo, New York …), as the source gives it. No time of day: the source gives a time with the date but does not say that it is the company's release time.">{e.data ? rows.length : "–"} companies · {RESULTS_NOTE} · {MARKS_NOTE}</span>
      </div>
      {rows.length ? (
        <div className="calwrap" ref={box}><table className="mini calT ernT">
          <colgroup><col className="tm" /><col className="st" /><col /><col className="ix" /><col className="mc" /></colgroup>
          <thead><tr><th className="l" title="conf. = the date is confirmed, est. = estimated, as Yahoo marks it; a Tokyo company's date is est. until the Monitor reads JPX's own results calendar (決算発表予定日)">Date</th><th /><th className="l">Company</th><th className="l">Sector</th><th>{MKT_CAP}</th></tr></thead>
          <tbody>{rows.map((r, i, arr) => (
            <Fragment key={r.symbol}>
              {(i === 0 || r.day !== arr[i - 1].day) && <tr className="cls"><td colSpan={5}>{resultsDayLabel(r.day)}</td></tr>}
              <tr className={`ecrow${resultsPast(r) ? " past" : ""}`} title={resultsTip(r.symbol, r.estimate, r.indices)}>
                <td className="l mut">{resultsStatusShort(r.estimate, r.symbol, r.indices)}</td>
                <td className="l"><Star symbol={r.symbol} name={r.name} /></td>
                <td className="l ev" title={`${r.name} (${r.symbol}) · ${r.indices.join(", ")}${membersByTip(r.indices)}`}><span className="lnk" onMouseEnter={(ev) => showCard(r.symbol, ev)} onMouseLeave={hideCard} onClick={() => openAsset(r.symbol)}>{r.name}</span> <span className="mut">{r.symbol}</span></td>
                <td className="l mut">{r.sector ?? ""}</td>
                <td className="num">{r.mcapUsd == null ? "–" : `$${money(r.mcapUsd)}`}</td>
              </tr>
            </Fragment>
          ))}</tbody>
        </table></div>
      ) : <ReadEmpty read={e} title="No companies match" wait="Loading results dates">{e.error ?? "Widen the region or size filter."}</ReadEmpty>}
    </>
  );
}
