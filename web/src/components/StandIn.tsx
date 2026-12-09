import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Sheet } from "./Sheet";
import { useNoHeight } from "./IndexLink";
import { STAND_IN_PHONE, STAND_IN_SHEET } from "../lib/labels";

/** STAND-IN in words (IDX-4b, C/idx-workorder.md §3.5; the designer's §2.3, D-R7, W-6 and W-8), on a page whose members
 *  are another list's: KOSPI, NASDAQ COMP and SHANGHAI COMP for everyone, TAIEX behind its switch. Never under panel
 *  01's head, which draws the index itself (D-R7). While the owner's Q1 is open it is shown only where it costs no
 *  height and cuts no word, decided by measuring the room this browser draws (never a table of widths), as the count
 *  and the KEY DATA link are (components/IndexLink.tsx); where it does not fit, live's form stays: the badge after the
 *  as-of line. On a phone only: on a computer the page keeps live's badge in the panels' heads, with no words on the
 *  strip. Words there, after the count, drew the strip a line taller than live's for a frame or more after each change
 *  that resized its room without drawing them again (the text size, COMPACT, the window, the picks; the layout check
 *  of 9 Dec 2026, I4b2-L1); a second blocking finding on that part, so it went back to live's behaviour (rule 16). */

/** On a phone, a second line of the sticky head's as-of line (D-R7): one button, the badge and "for the index's members
 *  ›", which opens the sheet "Stand-in" with the sentence and the members line; Back and ✕ close it. Where that line
 *  would make the head taller or cut a word (the owner's Q1: +18 to +21 px on some pages), it is left out and live's
 *  badge stays after the as-of words, its tooltip the sentence. */
export function PhoneStandIn({ note, members, at }: { note: string; members: string; at: string }) {
  const ref = useRef<HTMLSpanElement>(null), [open, setOpen] = useState(false);
  // `at`: the as-of words before it (the list, the closes' or the quotes' time, INTRADAY): in the measure's key, so the
  // drawing that brings new as-of words (the statistics' answer, the market opening or closing) decides the line before
  // it is painted, not in the frame after (the line drawn where those words no longer wrap would make the head taller)
  useNoHeight(ref, (el) => el.closest<HTMLElement>(".mp-head"), (el) => [el.closest(".mp-asof"), el.querySelector(".si-line")], `${note}|${STAND_IN_PHONE}|${at}`);
  return (
    <span className="si-ph ix-no" ref={ref}>
      <span className="badge proxy si-badge" title={note}>STAND-IN</span>
      <button type="button" className="si-line" id="eq-standin-line" onClick={() => setOpen(true)}><span className="badge proxy">STAND-IN</span><span className="si-t">{STAND_IN_PHONE}</span></button>
      {/* out of the sticky head, whose stacking would put the sheet under the tab bar */}
      {open && createPortal(<Sheet title={STAND_IN_SHEET} onClose={() => setOpen(false)}><p className="psrc-p" id="si-note">{note}</p>{members && <p className="psrc-p" id="si-members">{members}</p>}</Sheet>, document.body)}
    </span>
  );
}
