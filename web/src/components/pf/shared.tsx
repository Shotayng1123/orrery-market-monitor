// Small pieces every screen of the paper portfolio shares (P-1): going to an address, the BY tag with its card, the
// PAPER mark, the line that says a thing was done, and one field as the form, the change form and the targets' re-set
// draw it.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { zoomNow } from "../../lib/prefs";
import { Panel } from "../Panel";
import { Sheet, sheetsSettled } from "../Sheet";
import { ONLY_YOU, ONLY_YOU_TIP, PAPER_TIP, PAPER_WORD } from "../../lib/labels";
import type { Field } from "../../lib/pf/types.ts";
import "../../styles/pf.css";

/** Opens an address of the tab: "", "all", "new/ar-macro", "<id>", "<id>/settings/limits". */
// A page opened by what a sheet has just confirmed (a phone's statement, then the new book) waits until the sheet's
// own step back in the browser's history is done: set a moment earlier, the address would be the one stepped out of.
export const go = (sub = ""): void => { void sheetsSettled().then(() => { location.hash = sub ? `portfolio/${sub}` : "portfolio"; }); };
export const href = (sub = ""): string => (sub ? `#portfolio/${sub}` : "#portfolio");
const LAST = "om_pf_last";
/** The book last opened on this device: what the tab opens on. Its id only, never its name. */
export const lastBook = (): string | null => { try { return localStorage.getItem(LAST); } catch { return null; } };
export const setLastBook = (id: string | null): void => { try { if (id) localStorage.setItem(LAST, id); else localStorage.removeItem(LAST); } catch { /* not kept */ } };

// ---- a book just created (the designer's B.2 lead 6): its Overview lights the BOOK card's "created" line for six
// seconds and says it in a status the eye does not see; nothing is drawn over the page ----
let made: { id: string; name: string; at: number } | null = null;
export const markCreated = (id: string, name: string): void => { made = { id, name, at: Date.now() }; };
/** Whether a book was created in this page less than six seconds ago, and its name. */
export const justCreated = (id: string): { name: string; left: number } | null => (made && made.id === id && Date.now() - made.at < 6000 ? { name: made.name, left: 6000 - (Date.now() - made.at) } : null);

// ---- the line at the foot that says a thing was done ("Paper portfolio deleted · …"), for six seconds ----
let flashText: string | null = null, flashTimer: ReturnType<typeof setTimeout> | undefined;
const flashSubs = new Set<() => void>();
export function flash(text: string): void {
  flashText = text; flashSubs.forEach((f) => f());
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { flashText = null; flashSubs.forEach((f) => f()); }, 6000);
}
export function Flash() {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set((n) => n + 1); flashSubs.add(f); return () => { flashSubs.delete(f); }; }, []);
  return flashText ? <div className="pf-flash" role="status">{flashText}</div> : null;
}

/** Where a card that stays in view while its page scrolls may stand: under the header when the header stays at the
 *  top of the window (the scrolling layout), at the top of the scrolling page otherwise (the one-screen layout, where
 *  the header is not part of what scrolls). Written to `--pf-top` on the element, in the page's own px (the text size
 *  works by zoom: the screen's px ÷ the zoom), and kept right when the header changes height. */
export function useHeaderTop(el: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const box = el.current, bar = document.getElementById("topbar");
    if (!box || !bar) return;
    const set = () => { const stuck = getComputedStyle(bar).position === "sticky"; box.style.setProperty("--pf-top", `${stuck ? Math.ceil(bar.getBoundingClientRect().height / zoomNow()) + 8 : 0}px`); };
    set();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(set) : null;
    ro?.observe(bar);
    window.addEventListener("resize", set);
    return () => { ro?.disconnect(); window.removeEventListener("resize", set); };
  }, [el]);
}

/** A panel at the right of a book's page, 460 px wide, that stays in view as the page scrolls (the designer's PF-5: a
 *  drawer): the order ticket, and one order, read-only (no teal line at its top). It stands under the header where the
 *  header stays at the top of the window, as the book's other cards that stay in view do (L2-1 of the night review of 23
 *  Nov 2026), and is never taller than the room it has there (--pf-room, in the page's own px): the window's room under
 *  the header (in a small window at a large text size its foot would otherwise stay below the window while the book
 *  scrolls), less, at the page's end, what the end of the book's page and the footer under it take of the window (a
 *  panel taller than that room was lifted there by the page's own end, its head back under the header). Held to its
 *  room, it scrolls inside. Esc and ✕ go to `close`. */
export function Drawer({ id, label, title, close, closeId, closeLabel, readOnly = false, children }: { id: string; label: string; title: string; close: string; closeId: string; closeLabel: string; readOnly?: boolean; children: ReactNode }) {
  const panel = useRef<HTMLElement>(null);
  useHeaderTop(panel);
  useLayoutEffect(() => {
    const box = panel.current, bar = document.getElementById("topbar");
    if (!box) return;
    const set = () => {
      const top = parseFloat(box.style.getPropertyValue("--pf-top")) || 0, s = document.scrollingElement, wrap = box.parentElement;
      // what stands under the book's page in the document (the footer), and how much of it the scroll has brought into
      // the window: from the document's own measures, which the panel's height does not move
      const below = s && wrap ? Math.max(0, s.scrollHeight - (wrap.getBoundingClientRect().bottom + s.scrollTop)) : 0;
      const end = s ? Math.max(0, below - (s.scrollHeight - s.scrollTop - innerHeight)) : 0;
      const room = `${Math.max(240, Math.floor((innerHeight - end) / zoomNow() - top - 8))}px`;
      if (box.style.getPropertyValue("--pf-room") !== room) box.style.setProperty("--pf-room", room);
    };
    set();
    const ro = typeof ResizeObserver !== "undefined" && bar ? new ResizeObserver(set) : null;
    if (bar) ro?.observe(bar);
    window.addEventListener("resize", set); window.addEventListener("scroll", set, { passive: true });
    return () => { ro?.disconnect(); window.removeEventListener("resize", set); window.removeEventListener("scroll", set); };
  }, []);
  return (
    <aside ref={panel} className={`pf-ticket${readOnly ? " ro" : ""}`} id={id} aria-label={label} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); location.hash = close; } }}>
      <Panel no="" title={title} k={id} csv={false} aux={<a className="pf-link" id={closeId} href={close} aria-label={closeLabel}>&#10005;</a>}>{children}</Panel>
    </aside>
  );
}

/** PAPER and "only you", beside every portfolio's name. On a phone a tap opens the same words in a sheet. */
export function PaperMark({ phone = false, only = true }: { phone?: boolean; only?: boolean }) {
  const [open, setOpen] = useState(false);
  if (phone) return (
    <>
      <button type="button" className="pf-tap" id="pf-paper" onClick={() => setOpen(true)} aria-label={`${PAPER_WORD}: what it means`}><span className="pf-paper">{PAPER_WORD}</span></button>
      {open && <Sheet title={PAPER_WORD} onClose={() => setOpen(false)}><p className="pf-sheet-p">{PAPER_TIP}</p><p className="pf-sheet-p">{ONLY_YOU}: {ONLY_YOU_TIP.charAt(0).toLowerCase()}{ONLY_YOU_TIP.slice(1)}.</p></Sheet>}
    </>
  );
  return <><span className="pf-paper" title={PAPER_TIP}>{PAPER_WORD}</span>{only && <> · <span title={ONLY_YOU_TIP}>{ONLY_YOU}</span></>}</>;
}

/** Whose a value is: a small tag ("PM A", "Owner", "C · R-32", "you"); its card holds the basis. On a computer the
 *  card is the tag's tooltip and a click pins it under the tag; on a phone a tap opens it in a sheet. */
export function ByTag({ tag, card, phone = false }: { tag: string; card: string; phone?: boolean }) {
  const [open, setOpen] = useState(false);
  if (phone) return (
    <>
      <button type="button" className="pf-tap by" onClick={() => setOpen(true)} aria-label={`By ${tag}: the basis`}><span className="pf-by">{tag}</span></button>
      {open && <Sheet title="Whose it is" onClose={() => setOpen(false)}><p className="pf-sheet-p">{card}</p></Sheet>}
    </>
  );
  return (
    <span className="pf-bywrap">
      <button type="button" className="pf-by" title={card} aria-expanded={open} onClick={() => setOpen((o) => !o)}>{tag}</button>
      {open && <span className="pf-bycard" role="note">{card}</span>}
    </span>
  );
}

/** The amber A of an assumption (never a PM's letter). */
export const Assumed = () => <sup className="pf-a" title="An assumption: a value this portfolio sets because no free source gives it">A</sup>;

/** One typed setting: what stands before the input, the input, its unit, and under it its refusal. */
export function NumInput({ field, value, onChange, onBlur, refusal, phone = false, id, wide = false, autoFocus = false }: { field: Field; value: string; onChange: (v: string) => void; onBlur?: () => void; refusal?: string | null; phone?: boolean; id?: string; wide?: boolean; autoFocus?: boolean }) {
  const own = useId(), key = id ?? `pf-${field.key}-${own}`, n = field.num;
  return (
    <span className={`pf-num${refusal ? " bad" : ""}${phone ? " ph" : ""}`}>
      <span className="pf-in">
        {n?.pre && <span className="pre">{n.pre}</span>}
        <input id={key} data-key={field.key} className={wide ? "wide" : undefined} type="text" inputMode={n ? (n.signed ? "text" : "decimal") : "text"} autoComplete="off" spellCheck={false} value={value} aria-label={field.label} aria-invalid={refusal ? true : undefined} aria-describedby={refusal ? `${key}-no` : undefined}
          onChange={(e) => onChange(e.target.value)} onBlur={onBlur} autoFocus={autoFocus} />
        {n?.unit && <span className="unit">{n.unit}</span>}
      </span>
      {n?.note && <span className="pf-unitnote">{n.note}</span>}
      {refusal && <span className="pf-no" id={`${key}-no`} role="alert">{refusal}</span>}
    </span>
  );
}

/** A choice as chips (the base currency, a yes or no). */
export function Chips({ field, value, onChange, phone = false }: { field: Field; value: string; onChange: (v: string) => void; phone?: boolean }) {
  return (
    <span className={`pf-chips${phone ? " ph" : ""}`} role="radiogroup" aria-label={field.label}>
      {(field.choices?.options ?? []).filter((o) => !o.off).map((o) => <button key={o.value} type="button" role="radio" aria-checked={o.value === value} data-value={o.value} className={`pf-chip${o.value === value ? " on" : ""}`} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </span>
  );
}

/** A muted line that wraps and is never cut. */
export const Muted = ({ children, id, cls = "" }: { children: ReactNode; id?: string; cls?: string }) => <p className={`pf-mut ${cls}`.trim()} id={id}>{children}</p>;
