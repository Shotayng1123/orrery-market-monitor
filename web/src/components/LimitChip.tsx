// The LIMIT UP / LIMIT DOWN chip (slice L-3; lib/limit.ts; the designer's limit-chip-design.md §2): the only filled
// badge, its triangle drawn by the style sheet. Its card: the tooltip on a computer; in the phone layout, which has no
// tooltip, a tap on the chip opens it in a sheet, as a source line's card is opened (components/PersonalUse.tsx
// SourceLine). The classic phone layout draws no chip (views/Asset.tsx).
import { useState, type ReactNode } from "react";
import { Sheet } from "./Sheet";
import { PERSONAL_USE } from "../lib/labels";
import { useApi } from "../lib/useApi";
import type { Series } from "../lib/types";
import { LIM_JA, LIM_WORD, limCard, limSince, useLimitChip, type Lim, type Limits, type limitsLine } from "../lib/limit";

/** `short`: "LIMIT" with its triangle, only beside a signed move in the same row (D §2). `tap`: the form for a phone's
 *  screen, where there is no tooltip: the phone layout's, in the Home Screen frame too (views/AssetPhone.tsx). */
export function LimitChip({ lim, short = false, tap = false, baseDay, since, delayMin }: { lim: Lim; short?: boolean; tap?: boolean; baseDay?: string | null; since?: string | null; delayMin?: number }) {
  const [open, setOpen] = useState(false);
  const card = limCard(lim, { baseDay, since, delayMin }), cls = `badge lim ${lim.side === "up" ? "up" : "dn"}`, text = short ? "LIMIT" : LIM_WORD[lim.side];
  if (!tap) return <span className={cls} data-lim={lim.side} title={card.join(" · ")}>{text}</span>;
  return (
    <>
      {/* a span that takes the tap, not a <button>, so that its box is the badges' beside it */}
      <span role="button" tabIndex={0} className={`${cls} tap`} data-lim={lim.side} aria-label={`${LIM_WORD[lim.side]} (${LIM_JA[lim.side]}): what it means`}
        onClick={(e) => { e.stopPropagation(); setOpen(true); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); setOpen(true); } }}>{text}</span>
      {open && <Sheet title={`${LIM_WORD[lim.side]} · ${LIM_JA[lim.side]}`} id="lim-card" onClose={() => setOpen(false)}>{card.map((x) => <p key={x} className="psrc-p">{x}</p>)}</Sheet>}
    </>
  );
}

/** The stock page's chip and KEY DATA's line (Asset.tsx, AssetPhone.tsx): what the switch lets it draw of the answer's
 *  `lim` (`chip` false: a page that draws no chip, as the classic phone layout's) and `limits` (the line's, and the
 *  session of the chip's base's close), and "since" from the page's own one-minute bars of the print's session, asked
 *  for only while the page's print is at its limit and its chip drawn (A §2.8; the chart asks for its own bars by its
 *  PERIOD). Without an answer (`d` null: none yet) nothing is asked for; with the switch off nothing at all. */
export function useStockLimit(d: { symbol: string; lim?: Lim; limits?: Limits } | null, tick: number, chip = true): { lim: Lim | null; limits: Limits | null; since: string | null } {
  const on = useLimitChip(), lim = on && chip ? d?.lim ?? null : null;
  const s = useApi<Series>(lim && d ? "series" : null, { symbol: d?.symbol ?? "", range: "1D" }, Math.floor(tick / 5));
  return { lim, limits: on ? d?.limits ?? null : null, since: lim ? limSince(s.data?.points, lim) : null };
}

/** KEY DATA's "Daily limits" line, its label's cell (slice L-3b; lib/limit.ts limitsLine): the label, and under it the
 *  base and its close's day, or in a few words why the limits are not known (`.ks`, a line that takes no width of its
 *  own in the table's layout: it never widens the table or moves a value). On a computer the row's tooltip has the
 *  rest. On a phone's screen (`tap`: the phone layout, the Home Screen frame, the classic layout), which has no tooltip,
 *  JPX's credit is on the line itself and the label's whole cell takes a tap: it opens the line whole in a sheet, the
 *  reason's whole sentence and the source with it (the page verifier's R-4 of L-3). Nothing is listened for until it
 *  is tapped. */
export function LimitsLabel({ x, tap, children }: { x: ReturnType<typeof limitsLine>; tap: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const sub = <small className="ks" id="st-limits-src">{x.sub}{tap && <> · JPX · <span className="pu">{PERSONAL_USE}</span></>}</small>;
  if (!tap) return <>{children}{sub}</>;
  return (
    <>
      <span role="button" tabIndex={0} className="klim" aria-label={`${typeof children === "string" ? children.replace(/\u00a0/g, " ") : "Daily limits"}: the whole line and its source`}
        onClick={(e) => { e.stopPropagation(); setOpen(true); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); setOpen(true); } }}>{children}{sub}</span>
      {open && <Sheet title="Daily limits" id="limits-card" onClose={() => setOpen(false)}>{x.card.map((p) => <p key={p} className="psrc-p">{p}</p>)}</Sheet>}
    </>
  );
}
