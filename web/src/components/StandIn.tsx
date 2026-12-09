import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Sheet } from "./Sheet";
import { MEASURE_AGAIN, useNoHeight } from "./IndexLink";
import { STAND_IN_PHONE, STAND_IN_SHEET } from "../lib/labels";

/** STAND-IN in words (IDX-4b, C/idx-workorder.md §3.5; the designer's §2.3, D-R7, W-6 and W-8), on a page whose members
 *  are another list's: KOSPI, NASDAQ COMP and SHANGHAI COMP for everyone, TAIEX behind its switch. Never under panel
 *  01's head, which draws the index itself (D-R7). While the owner's Q1 is open, each form is shown only where it costs
 *  no height and cuts no word, decided by measuring the room this browser draws (never a table of widths), as the count
 *  and the KEY DATA link are (components/IndexLink.tsx); where none fits, live's form stays: the badge in the panels'
 *  heads on a computer, the badge after the as-of line on a phone. */

/** On a computer, on the strip after the period controls and the count: the badge, then the long form ("On this page
 *  the KOSPI 200's members stand in for the KOSPI's, whose count is not read here.") where it fits whole, else the short
 *  form ("KOSPI 200 members stand in for the index's") with the long one as its tooltip, else nothing: the strip keeps
 *  its height (29, 27, 15 or 13 px). The count comes first (`ix-later`: it is left out while the count is measured).
 *  Measured before the page is painted; again at once whenever the count is measured (components/IndexLink.tsx: drawn
 *  when its answer comes, after these words were measured); and when the strip or the words change size (a
 *  ResizeObserver: the window, the text size, the layout, letters drawn wider) and once the faces have loaded, in the
 *  next frame; never on a timer. */
export function StripStandIn({ long, short }: { long: string; short: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current, strip = el?.parentElement;
    if (!el || !strip) return;
    const cut = () => strip.scrollWidth > strip.clientWidth + 0.5 || el.scrollWidth > el.clientWidth + 0.5;
    const measure = () => {
      el.classList.add("ix-no"); el.classList.remove("sh"); const without = strip.getBoundingClientRect().height;
      el.classList.remove("ix-no"); const hLong = strip.getBoundingClientRect().height, cutLong = cut();
      let form: "long" | "short" | "none" = hLong <= without + 0.5 && !cutLong ? "long" : "short";
      if (form === "short") { el.classList.add("sh"); const hShort = strip.getBoundingClientRect().height; if (!(hShort <= without + 0.5 && !cut())) form = "none"; }
      el.classList.toggle("sh", form === "short"); el.classList.toggle("ix-no", form === "none");
      el.title = form === "short" ? long : "";
      el.dataset.form = form;
    };
    measure();
    // the count measured (drawn when its answer comes, after these words; left out; gone): again at once, in its task
    el.addEventListener(MEASURE_AGAIN, measure);
    let raf = 0, live = true;
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (live) measure(); }); };
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(later);
    ro?.observe(strip); el.querySelectorAll(".si-w").forEach((w) => ro?.observe(w));
    const fonts = document.fonts; fonts?.addEventListener?.("loadingdone", later); void fonts?.ready.then(later);
    return () => { live = false; cancelAnimationFrame(raf); el.removeEventListener(MEASURE_AGAIN, measure); ro?.disconnect(); fonts?.removeEventListener?.("loadingdone", later); };
  }, [long, short]);
  return <span className="ix-si ix-later ix-no" ref={ref} id="eq-standin"><span className="badge proxy">STAND-IN</span><span className="si-w si-long">{long}</span><span className="si-w si-short">{short}</span></span>;
}

/** On a phone, a second line of the sticky head's as-of line (D-R7): one button, the badge and "for the index's members
 *  ›", which opens the sheet "Stand-in" with the sentence and the members line; Back and ✕ close it. Where that line
 *  would make the head taller or cut a word (the owner's Q1: +18 to +21 px on some pages), it is left out and live's
 *  badge stays after the as-of words, its tooltip the sentence. */
export function PhoneStandIn({ note, members }: { note: string; members: string }) {
  const ref = useRef<HTMLSpanElement>(null), [open, setOpen] = useState(false);
  useNoHeight(ref, (el) => el.closest<HTMLElement>(".mp-head"), (el) => [el.closest(".mp-asof"), el.querySelector(".si-line")], `${note}|${STAND_IN_PHONE}`);
  return (
    <span className="si-ph ix-no" ref={ref}>
      <span className="badge proxy si-badge" title={note}>STAND-IN</span>
      <button type="button" className="si-line" id="eq-standin-line" onClick={() => setOpen(true)}><span className="badge proxy">STAND-IN</span><span className="si-t">{STAND_IN_PHONE}</span></button>
      {/* out of the sticky head, whose stacking would put the sheet under the tab bar */}
      {open && createPortal(<Sheet title={STAND_IN_SHEET} onClose={() => setOpen(false)}><p className="psrc-p" id="si-note">{note}</p>{members && <p className="psrc-p" id="si-members">{members}</p>}</Sheet>, document.body)}
    </span>
  );
}
