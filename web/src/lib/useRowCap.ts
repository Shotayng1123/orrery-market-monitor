import { useLayoutEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { zoomNow } from "./prefs";
import { PHONE } from "./phone";

/** On a phone, sizes a scrolling table box to `n` rows under its column heads (Shota, 16 Nov): a long table shows a
 *  handful of rows and scrolls inside its panel instead of running down the page. Wider windows keep the height the
 *  stylesheet gives the box. The heights are measured, so they follow the text size. `labelSelector` names the rows
 *  that divide the list (a date line): room for one is added, so a date in view does not cost one of the `n` rows;
 *  a second date in view does. `deps` should change when the rows first appear. `fit`, where given, is told whether
 *  the box scrolls each time it is sized (useRowCapScrolls). */
export function useRowCap(box: RefObject<HTMLElement | null>, n: number, rowSelector: string, labelSelector: string | null, deps: readonly unknown[], fit?: (scrolls: boolean) => void): void {
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const mq = window.matchMedia(PHONE);
    const size = (): boolean => {
      const row = el.querySelector<HTMLElement>(rowSelector), head = el.querySelector<HTMLElement>("thead"), label = labelSelector ? el.querySelector<HTMLElement>(labelSelector) : null;
      if (!mq.matches || !row) el.style.maxHeight = "";
      else {
        const z = zoomNow(), h = (x: HTMLElement | null) => x?.getBoundingClientRect().height ?? 0;   // rectangles are in visual pixels, style lengths in the zoomed layout's pixels
        el.style.maxHeight = `${Math.ceil((h(head) + h(label) + n * h(row)) / z)}px`;
      }
      return el.scrollHeight > el.clientHeight + 4;   // (read once the height is set: more rows than it shows, as the views tell a box that scrolls)
    };
    fit?.(size());   // (in the layout effect: drawn before the browser paints)
    // measured again from the observer, a resize or the media query: `fit` is drawn at once, in the frame the box is
    // sized in, not in a task after that frame's paint (FOLLOW-2's review, 23 Dec 2026: as first written, a pick that
    // changed the list drew its new count beside the last list's scroll words for one frame, the box resized under them)
    const apply = () => { const s = size(); if (fit) flushSync(() => fit(s)); };
    mq.addEventListener("change", apply);
    window.addEventListener("resize", apply);
    // the rows change height when the web font lands or the text size changes, and the list when it changes: measure again (the cap does not resize the table, so this cannot loop)
    const table = el.querySelector("table") ?? el.firstElementChild;   // a table, or the wrapper of a plain list
    const ro = table && typeof ResizeObserver !== "undefined" ? new ResizeObserver(apply) : null;
    if (ro && table) ro.observe(table);
    return () => { ro?.disconnect(); mq.removeEventListener("change", apply); window.removeEventListener("resize", apply); el.style.maxHeight = ""; fit?.(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** As useRowCap, and whether the box scrolls now, its rows more than it shows at once: false while it is not drawn. For
 *  a note that speaks of scrolling inside the box only where there is something to scroll to (FOLLOW-2, 23 Dec 2026: a
 *  phone's economic calendar said "scroll inside the box for more" over a list the box showed whole, as ten events on
 *  one day). It follows the box's sizing, drawn in the frame the box is sized in: the list as it changes, the rows'
 *  height as the web font lands or the text size changes, and the window's width. */
export function useRowCapScrolls(box: RefObject<HTMLElement | null>, n: number, rowSelector: string, labelSelector: string | null, deps: readonly unknown[]): boolean {
  const [scrolls, setScrolls] = useState(false);
  useRowCap(box, n, rowSelector, labelSelector, deps, setScrolls);
  return scrolls;
}
