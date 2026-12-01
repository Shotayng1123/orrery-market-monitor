// The LIMIT UP / LIMIT DOWN chip (slice L-3; lib/limit.ts; the designer's limit-chip-design.md §2): the only filled
// badge, its triangle drawn by the style sheet. Its card: the tooltip on a computer; in the phone layout, which has no
// tooltip, a tap on the stock page's chip opens it in a sheet, as a source line's card is opened (components/PersonalUse.tsx
// SourceLine); WATCHLIST's line there takes the tap itself (RowLimit below). The classic phone layout draws no chip (views/Asset.tsx).
import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Sheet } from "./Sheet";
import { PERSONAL_USE } from "../lib/labels";
import { useApi } from "../lib/useApi";
import type { Series } from "../lib/types";
import { LIM_JA, LIM_WORD, limBaseDay, limCard, limSince, useLimitChip, type Lim, type Limits, type limitsLine } from "../lib/limit";

/** `short`: "LIMIT" with its triangle, only beside a signed move in the same row (D §2). `tap`: the form for a phone's
 *  screen, where there is no tooltip: the phone layout's, in the Home Screen frame too (views/AssetPhone.tsx). */
export function LimitChip({ lim, short = false, tap = false, baseDay, since, delayMin, hidden = false }: { lim: Lim; short?: boolean; tap?: boolean; baseDay?: string | null; since?: string | null; delayMin?: number; hidden?: boolean }) {
  const [open, setOpen] = useState(false);
  const card = limCard(lim, { baseDay, since, delayMin }), cls = `badge lim ${lim.side === "up" ? "up" : "dn"}`, text = short ? "LIMIT" : LIM_WORD[lim.side];
  // `hidden`: drawn but not shown, where a list's row has no room for it (RowLimit below): measured, never read or tapped
  if (hidden) return <span className={cls} data-lim={lim.side} aria-hidden="true">{text}</span>;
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

/** Whether an element's extra parts fit without making it taller: SCREENER's filter chips "at limit up" and "at limit
 *  down" beside "above 200D" on a computer (slice L-4, `.lim-f` inside the line), and the phone SCREENER's pick "Limit"
 *  among its picks (L-4 fix 3; GitHub's test-2 of pull request #85: at 320 px, in the page's own faces, the pick took the
 *  picks onto a third line and every line below moved). Measured with them out of the layout (`lim-no` on the element)
 *  and in it, after the layout, in the faces as loaded; `wide`: in it with each value as wide as its widest choice
 *  (`lim-wide` on the element while it is measured; components/Pick.tsx `widest`), so that no choice can take it onto
 *  another line. Measured again when the element changes size (a ResizeObserver: the text size, the window), when faces
 *  finish loading (`loadingdone`, and once `fonts.ready`) and when `dep` changes (what widens a part without changing the
 *  element's size: another pick's choice), never on a timer. null until measured or while `on` is false. Where they
 *  would take it onto one more line, they are not shown (no box and no space) and the caller has them filter nothing. */
export function useFitsLine(ref: { current: HTMLElement | null }, on: boolean, { wide = false, dep = "" }: { wide?: boolean; dep?: string } = {}): boolean | null {
  const [fit, setFit] = useState<boolean | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!on || !el) { setFit(null); return; }
    const measure = () => {
      const was = el.classList.contains("lim-no");
      el.classList.add("lim-no"); const without = el.getBoundingClientRect().height;
      el.classList.remove("lim-no"); if (wide) el.classList.add("lim-wide");
      const withThem = el.getBoundingClientRect().height; el.classList.remove("lim-wide");
      const ok = withThem <= without + 0.5;
      if (!ok || was) el.classList.toggle("lim-no", !ok);
      setFit(ok);
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    let live = true; const later = () => { if (live) measure(); }, fonts = document.fonts;
    fonts?.addEventListener?.("loadingdone", later); void fonts?.ready.then(later);
    return () => { live = false; ro?.disconnect(); fonts?.removeEventListener?.("loadingdone", later); };
  }, [ref, on, wide, dep]);
  return fit;
}

/** WATCHLIST's chip (slice L-3c of C/limit-chip-plan.md; the owner's answer of 24 Nov 2026, 10:15 UTC), drawn from a
 *  row's `lim` with its card as the stock page's (its base by date: lib/limit.ts limBaseDay; no "since", the list
 *  keeping no one-minute bars). It never moves a figure or makes a row taller (the page verifier's R-2 of L-3: after the
 *  symbol it took a row a line taller at 1,280 x 720, text L and XL): it is laid over the row, outside the table's
 *  layout, so every row and column is as without it, and it is shown only where it fits; where it does not, it is not
 *  shown (the row as on the live site) and the stock page the row opens carries it. Measured when the row's cell
 *  changes size (a ResizeObserver: the text size, the window, the layout) and once the faces have come, never on a timer.
 *  - `after` (a computer's scrolling layout): the full form after the symbol, on the symbol's line, where the cell has
 *    room for it beside the whole name; the name never gives way there (the owner's answer is the one-screen layout's).
 *  - `line` (the one-screen layout): the name, the symbol and the full form on one line over the cell, the name giving
 *    way with an ellipsis (the owner's answer of 24 Nov 2026) and the symbol whole; the whole name in the cell's tooltip and on its page. The
 *    cell's own words stay under it, unseen, so that it keeps its size.
 *    EQUITIES' MOVERS and the sector drawer (slice L-4) draw the same line without a symbol (`symbol` not given): the name
 *    and the full form, shown only where the whole name stands beside the chip (the name gives way there only once the
 *    owner says so: the PM's B-1 of L-4); elsewhere the row is live's.
 *  - `phone` (WATCHLIST's line in the phone layout and the Home Screen frame; since L-4 EQUITIES' movers and screener
 *    lines there, from a mark that hangs 1 px under the price's figures): the short form, ▲ LIMIT or ▼ LIMIT, under
 *    the price, beside the line's signed move, inside the line's own height, where the line under the name leaves it
 *    room. It takes no tap of its own (the page verifier's L3c-B1): under the price the line leaves it 21.3 px, short of
 *    the 44 px a phone's tap needs, and more would take the price's tap or the next line's; so a tap on it, as anywhere
 *    on the line, opens the stock page, whose chip opens its card (A's spec §3.2: "or the opened row").
 *  - `num` (EQUITIES' SCREENER, slice L-4): the full form in the Last cell, just before the price, from a mark of no
 *    width, where the cell has room for it beside the price. */
export function RowLimit({ lim, form, name, symbol, onName }: { lim: Lim; form: "after" | "line" | "phone" | "num"; name?: ReactNode; symbol?: string; onName?: { enter: (e: MouseEvent) => void; leave: () => void; click: () => void } }) {
  const box = useRef<HTMLSpanElement>(null), [fit, setFit] = useState<boolean | null>(null);
  useLayoutEffect(() => {
    const el = box.current, cell = el?.closest(form === "phone" ? ".mp-row" : "td") as HTMLElement | null;
    if (!el || !cell) return;
    const measure = () => {
      const chip = el.querySelector(".badge.lim"); if (!chip) return;
      // the cell's box is on the screen and its paddings and borders in the layout's px: the page's zoom between them
      // (the page verifier's L4-P1: at text size S, 0.849, the inner right edge came out 0.6 px short and a chip flush
      // against it was refused)
      const c = chip.getBoundingClientRect(), q = cell.getBoundingClientRect(), cs = getComputedStyle(cell), z = cell.offsetWidth > 0 ? q.width / cell.offsetWidth : 1;
      const left = q.left + z * (parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)), right = q.right - z * (parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth));
      let ok = c.width > 0 && c.left >= left - 0.5 && c.right <= right + 0.5 && c.top >= q.top - 0.5 && c.bottom <= q.bottom + 0.5;
      if (form === "line" && symbol !== undefined) { const sym = el.querySelector(".mut"); ok = ok && !!sym && sym.getBoundingClientRect().right <= c.left + 0.5 && el.scrollWidth <= el.clientWidth + 0.5; }
      if (form === "line" && symbol === undefined) {
        // no symbol beside it (MOVERS, the drawer): only where the whole name stands beside the chip. The owner allowed the
        // name to give way on one-screen WATCHLIST only (24 Nov 2026); on EQUITIES that waits for the owner's answer (the PM's
        // B-1 of L-4), and until then a name that would need the ellipsis keeps live's row, with no chip
        const nm = el.querySelector<HTMLElement>(".lnk"), rg = document.createRange(); if (nm) rg.selectNodeContents(nm);
        ok = ok && !!nm && rg.getBoundingClientRect().width <= nm.getBoundingClientRect().width + 0.5 && el.scrollWidth <= el.clientWidth + 0.5;
      }
      if (form === "phone") {
        // under the price, clear of it, and clear of the words of the line under the name (its symbol and time)
        // (the price's figures: the text of `.mp-px`, or of its `.mp-pxv` where EQUITIES' lines hang the chip from them)
        const px = cell.querySelector(".mp-px"), st = cell.querySelector(".mp-st"), fig = px?.querySelector(".mp-pxv") ?? px;
        const t = fig ? [...fig.childNodes].find((n) => n.nodeType === 3) : undefined, pr = document.createRange(); if (t) pr.selectNodeContents(t);
        const rg = document.createRange(); if (st) rg.selectNodeContents(st);
        const words = st ? [...rg.getClientRects()].filter((r) => r.width > 0.5) : [];
        ok = ok && !!px && !!t && c.top >= pr.getBoundingClientRect().bottom - 0.5 && words.every((r) => r.right <= c.left - 4 * z || r.bottom <= c.top + 0.5 || r.top >= c.bottom - 0.5);
      }
      setFit(ok);
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(cell);
    let live = true; void document.fonts?.ready.then(() => { if (live) measure(); });
    return () => { live = false; ro?.disconnect(); };
  }, [form, symbol, lim.side, lim.price, lim.at, lim.closed]);
  const chip = <LimitChip lim={lim} baseDay={limBaseDay(lim)} short={form === "phone"} hidden={fit === false} />;
  const state = fit === null ? "" : fit ? "yes" : "no";
  if (form === "line") return (
    <span ref={box} className={`wl1${fit === false ? " no" : ""}`} data-lim-fit={state}>
      <span className="lnk" onMouseEnter={onName?.enter} onMouseLeave={onName?.leave} onClick={onName?.click}>{name}</span>{symbol !== undefined && <span className="mut">{symbol}</span>}{chip}
    </span>
  );
  return <span ref={box} className={`${form === "phone" ? "mp-lim" : form === "num" ? "lim-at" : "wl-at"}${fit === false ? " no" : ""}`} data-lim-fit={state}>{chip}</span>;
}
