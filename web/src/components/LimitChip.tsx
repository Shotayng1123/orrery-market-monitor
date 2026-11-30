// The LIMIT UP / LIMIT DOWN chip (slice L-3; lib/limit.ts; the designer's limit-chip-design.md §2): the only filled
// badge, its triangle drawn by the style sheet. Its card: the tooltip on a computer; in the phone layout, which has no
// tooltip, a tap on the chip opens it in a sheet, as a source line's card is opened (components/PersonalUse.tsx
// SourceLine). The classic phone layout draws no chip (views/Asset.tsx).
import { useState } from "react";
import { Sheet } from "./Sheet";
import { useApi } from "../lib/useApi";
import type { Series } from "../lib/types";
import { LIM_JA, LIM_WORD, limCard, limSince, useLimitChip, type Lim, type Limits } from "../lib/limit";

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

/** The stock page's chip (Asset.tsx, AssetPhone.tsx): what the switch lets it draw of the answer's `lim`, with `limits`
 *  for the session of its base's close, and "since" from the page's own one-minute bars of the print's session, asked
 *  for only while the page's print is at its limit (A §2.8; the chart asks for its own bars by its PERIOD). Without an
 *  answer (`d` null: none yet, or a page that draws no chip, as the classic phone layout's) nothing is asked for. */
export function useStockLimit(d: { symbol: string; lim?: Lim; limits?: Limits } | null, tick: number): { lim: Lim | null; limits: Limits | null; since: string | null } {
  const on = useLimitChip(), lim = on ? d?.lim ?? null : null;
  const s = useApi<Series>(lim && d ? "series" : null, { symbol: d?.symbol ?? "", range: "1D" }, Math.floor(tick / 5));
  return { lim, limits: on ? d?.limits ?? null : null, since: lim ? limSince(s.data?.points, lim) : null };
}
