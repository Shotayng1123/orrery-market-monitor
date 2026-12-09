import { useLayoutEffect, useRef, type RefObject } from "react";
import { dataHash } from "../lib/indices";
import { KEY_DATA_LINK, KEY_DATA_PHONE, keyDataTip, pricedLine, pricedOf, pricedTip } from "../lib/labels";

/** The event `useNoHeight` sends a part of lower rank (`ix-later`) whenever a part before it on its line has been
 *  measured (when it is drawn, and again on each change): the later part measures again in the same task, so no frame
 *  is drawn with its decision taken beside the other part's old state (I4b-strip: STAND-IN's long form, measured
 *  before the count's answer came, drawn for a frame or more beside the count, the strip 48.6 px where main's is 30). */
export const MEASURE_AGAIN = "ix-measure";

/** IDX-1a-3 (C/idx-workorder.md §3.3; the designer's §2.4 and §2.5): two parts every EQUITIES page gains, each shown
 *  only where it costs its line no height and cuts no word, while the owner's Q1 is open (rule 17: "The KEY DATA link
 *  adds 8 px to one section head at 320 px"). Where it would, it is left out and the line is live's, exactly: the part
 *  carries `ix-no` (tokens.css). Decided by measuring the room this browser draws, as L-4's fix 3 did for the phone
 *  SCREENER's Limit pick (components/LimitChip.tsx useFitsLine), never by a table of widths: the line's box is measured
 *  with the part left out and with it shown, in the same drawing, before the page is painted; measured again when the
 *  box or the part changes size (a ResizeObserver: the window, the text size, the layout, letters drawn wider) and once
 *  the faces have loaded, in the next frame (never inside the observer's own call), never on a timer.
 *  `box`: the line the part sits on; `cuts`: the boxes a word could be cut in (a head's grey words, its title). */
export function useNoHeight(part: RefObject<HTMLElement | null>, box: (el: HTMLElement) => HTMLElement | null, cuts: (el: HTMLElement) => Array<Element | null | undefined>, dep: string): void {
  useLayoutEffect(() => {
    const el = part.current, b = el ? box(el) : null;
    if (!el || !b) return;
    const cut = () => cuts(el).some((e) => !!e && e.scrollWidth > e.clientWidth + 0.5);
    // each part of lower rank on the line, drawn or left out, decides again beside this one's state, there and then
    const tell = () => b.querySelectorAll(".ix-later").forEach((x) => { if (x !== el) x.dispatchEvent(new Event(MEASURE_AGAIN)); });
    const first = !el.classList.contains("ix-later");
    const measure = () => {
      // a part of lower rank on the same line (the strip's STAND-IN words, IDX-4b: `ix-later`) is left out while this
      // one is measured, so that it never takes this one's room; it measures again after (components/StandIn.tsx)
      const later = [...b.querySelectorAll<HTMLElement>(".ix-later:not(.ix-no)")].filter((x) => x !== el);
      later.forEach((x) => x.classList.add("ix-no"));
      el.classList.add("ix-no"); const without = b.getBoundingClientRect().height;
      el.classList.remove("ix-no"); const withIt = b.getBoundingClientRect().height;
      el.classList.toggle("ix-no", !(withIt <= without + 0.5 && !cut()));
      later.forEach((x) => x.classList.remove("ix-no"));
      if (first) tell();
    };
    measure();
    let raf = 0, live = true;
    const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (live) measure(); }); };
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(later);
    // the part's own words too (the link, or the phone's STAND-IN line's `.si-t`, a flex item that grows with them):
    // letters drawn wider can cut them without the box changing height, and a part drawn `display: contents` has no box
    ro?.observe(b); const a = el.querySelector<HTMLElement>(".ix-a, .si-t") ?? el; if (a !== b) ro?.observe(a);
    const fonts = document.fonts; fonts?.addEventListener?.("loadingdone", later); void fonts?.ready.then(later);
    return () => {
      live = false; cancelAnimationFrame(raf); ro?.disconnect(); fonts?.removeEventListener?.("loadingdone", later);
      // going (the count of an answer with no rows) or about to be measured again: the parts after it decide without it
      if (first && b.querySelector(".ix-later")) { el.classList.add("ix-no"); tell(); }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep]);
}

/** KEY DATA · EVENTS · NEWS one tap from an index's EQUITIES page (C-1): the index's own instrument page at
 *  #asset/<symbol>/data, which is never sent on to EQUITIES. On a computer after the symbol in panel 01's head,
 *  "^N225 · KEY DATA · EVENTS · NEWS ↗", with its tooltip; on a phone the index section's head, "^N225 · Key data,
 *  events, news ›", one link whose tap area is 44 px tall without moving anything (::after, tokens.css), no row of its
 *  own (D-R16). Where it is left out, the symbol as live draws it. `name`: what the link opens, for its tooltip. */
export function KeyDataLink({ symbol, name, phone = false }: { symbol: string; name: string; phone?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), words = `${symbol} · ${phone ? KEY_DATA_PHONE : KEY_DATA_LINK}`;
  const head = (el: HTMLElement) => el.closest<HTMLElement>(phone ? ".mp-sec > h2" : ".phead");
  useNoHeight(ref, head, (el) => { const h = head(el); return [el.closest(".aux"), phone ? h?.firstElementChild : h?.querySelector(":scope > .t")]; }, `${words}|${name}`);
  return <span className="ix-kd" ref={ref}><span className="ix-plain">{symbol}</span><a className="lnk ix-a" href={`#${dataHash(symbol)}`} title={keyDataTip(name)}>{words}</a></span>;
}

/** "‹N› of ‹M› ‹list› priced" (the designer's §2.4, D-R6): on a computer on the strip after the period controls, with
 *  its tooltip; on a phone after SCREENER's "‹shown› of ‹N› names". None without `members` (a server from before
 *  IDX-1a-1): lib/labels.ts pricedOf. */
export function PricedCount({ idx, rows, members, phone = false }: { idx: string; rows: ReadonlyArray<{ close: number | null }>; members: { n: number } | null | undefined; phone?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null), c = pricedOf(rows, members), text = c ? pricedLine(idx, c.n, c.m) : "";
  useNoHeight(ref, (el) => el.parentElement, (el) => [el.parentElement], text);
  return c ? <span className="ix-cnt" ref={ref} title={pricedTip(c.m, idx)}>{phone ? ` · ${text}` : text}</span> : null;
}
