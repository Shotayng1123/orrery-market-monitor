// Where a page opens, and where Back returns (B's B-28, 20 Nov 2026).
//
// The Monitor's pages are addresses after the "#". A name in a list (MARKETS, RATES & FX, WATCHLIST, EQUITIES, a
// headline's company, the alerts, search) sets the address, and the browser keeps the list's scroll position for the
// page it opens: on a phone USD/JPY's page opened 1,288 px down, its name off the screen, and gold's 1,763 px down
// (B's verdict on round 2b). Each history entry the Monitor makes is stamped with a key in history.state, which the
// browser keeps per entry and hands back on Back and Forward. A change of address that lands on an entry without a
// key is a new page; one with a key is a return to a page seen before.
//   - A new page of a name (#asset/…), or of an index on EQUITIES opened from another tab, starts at its top.
//   - Back to the page it was opened from returns to where that page stood when it was left. The browser restores
//     the position as well, but only as far as the page is tall at that moment, and a list drawn from an answer that
//     has not come yet is short (the live site; the local copy answers at once). So the position is held until the
//     page is tall enough, for a few seconds at most, and given up at the reader's first touch, wheel or key. A Back or
//     Forward that leaves that page keeps its place again, so that Back after a Forward to the name's page holds it too
//     (FOLLOW-2, 23 Dec 2026: outside the Home Screen app's frame only the first Back did, below).
//   - Being tall enough is not all (B's B-33, 21 Nov 2026). A phone's WATCHLIST is first drawn without its names: its
//     sections alone are tall enough for the position to be reached at once, the hold ended there, and the names then
//     arrived above what was on screen, which the browser keeps in place by moving the page: the row that was tapped
//     stood 589 px above the screen. So the position is held for as long as the page says a list is still on its way
//     (an element marked `data-nav-wait`, which a view draws until its rows have come) and until the page has kept its
//     height for a moment after that; a move of the page that the reader did not make is put right meanwhile. A view
//     marks itself likewise while an answer of its own that draws above its list is on its way: WATCHLIST's line of
//     the markets that are shut is at its full length once the market table has come (it grew by 42 px above the row),
//     and a phone's MARKETS draws its morning note above the list (44 px). NEWS and EQUITIES do not mark theirs yet.
//   - A list's own state that sets its height or its rows (MARKETS' and RATES & FX's open row on a phone; NEWS's,
//     EQUITIES' and WATCHLIST's picks and how many of their rows are shown, since PHONE-1, 22 Dec 2026) is kept with
//     its entry (useEntryState), so Back finds the row open where it was and the list drawn as it was left. A view
//     that stays drawn while the entry on screen changes under it (another index on EQUITIES, picked, or gone back or
//     forward to) shows what it showed, as before, and the entry now on screen keeps that too: a screener sorted on
//     NIKKEI 225 and carried to TOPIX by the Index pick comes back from a name's page as it was on TOPIX, not in its
//     first order at 12M, and Back to NIKKEI 225 then a name's page and "‹ Back" show NIKKEI 225 as it was on the
//     screen, not as it was first picked there.
//   - A name's page's own "‹ Back" (navBack, PHONE-1): an entry made here from another of the Monitor's entries also
//     names that entry (omNavFrom), the entry before it in the window's history, or before the entries of the same page
//     the address entered again made (omNavSteps counts them) and those a sheet, Help and the tour push over the page,
//     which carry its state; Back goes there, past them (PHONE-1's review: it went to MARKETS from an address entered
//     again, and from the entry of a sheet or Help no longer on the screen it went back to the page itself). Any
//     other entry (the window's first, one after another site's page, one a fresh load of the page starts on) has no
//     Monitor's entry before it that the page knows of, and "‹ Back" opens MARKETS. Until then it went by
//     history.length, which a sheet, Help or a tab visited and left counts too: as its window's first entry, after a
//     sheet had been opened and closed, it called the browser's Back there and nothing happened, and after another
//     site's page it left the Monitor for it.
//   - In the Home Screen app's frame (lib/scroller.ts) the page scrolls in an element of its own, which the browser's
//     restoring does not reach. Back or Forward to a tab showed it at the place of the tab just left, or at the top
//     (0 of 36 returns right), and Forward to a name's page could show it at its list's place, the name off the screen
//     (6 of 19; the checks of 30 Nov 2026: on the owner's own app since the frame's first day). So while the frame is
//     on, the place of every entry is kept as it is left, whatever is opened next (where a hold under way still waits
//     for its list, the place the hold puts it at: PHONE-1's third closing check and FOLLOW-1), and a return goes to
//     it, held as a list's is; a return to an entry whose place is not kept (after a reload) goes to its top. The
//     phone's bar sets the address and takes the page to its top in one go, before the change of address is told
//     here: it says first that it is leaving (navLeaving). In a browser's tab and on a computer nothing of this runs.
//   - On a phone (lib/phone.ts's PHONE: the frame, a browser's tab, the classic layout) a tab other than the one on
//     screen opens at its top whatever set its address (NAV-TOP, 30 Nov 2026). Only the bar took a tab there; after a
//     key 1 to 7, a tapped notification that sets #news or #market (lib/offline.ts), a name's page's own "‹ Back" as
//     its window's first entry or a script, RATES & FX, EQUITIES and WATCHLIST stood at the place of the page left,
//     NEWS too on a 320-px phone, and MARKETS wherever its rows were drawn before the browser's first layout (the
//     check of 30 Nov 2026, Chromium). The bar also ends a hold that a Back has started before it moves the page: a
//     click on it that no touch came before left the tab at the place the hold kept. On a wider window nothing of
//     this runs: no read and no write of the page's place is added there.
// Nothing is stored: the keys' positions live in this page's memory. After a reload the browser's own restoring is
// all there is, as before; in the frame, the page's top.
// Which pages open at their top is the rule in lib/pagetop.ts, a file that imports nothing: the logic checks read it
// on GitHub, where React is not installed and this file, which imports it for useEntryState, cannot be loaded.
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { opensAnotherTab, opensAtTop, type NavRoute } from "./pagetop";
import { PHONE } from "./phone";
import { pageScroll, scroller, scrollToY } from "./scroller";

const KEY = "omNav", FROM = "omNavFrom", STEPS = "omNavSteps", HOLD_MS = 5000, QUIET_MS = 300;
/** A view draws an element with this attribute until the answers that set the height above its list have come
 *  (WATCHLIST's names and the market table; a phone's MARKETS' morning note). */
export const NAV_WAIT = "data-nav-wait";
const INPUT = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
let current: string | null = null;           // the key of the entry on screen
// what the entry on screen names: the Monitor's entry it was made from, and how far back that stands (backBy: the same
// page's entries and the sheet's, Help's and the player's between them), kept as the entry on screen changes (stamp,
// heard, navPushed), for an address entered again over it (navPopped); PHONE-1's review and its re-check
let curFrom: string | null = null, curBy = 0;
let shown: NavRoute | null = null;            // its address, read
let shownHash = "";                           // and as written
let pending: { top: true } | { y: number } | null = null;
const leftAt = new Map<string, number>();     // where an entry stood when a page was opened from it; in the frame, whenever it was left
const opener = new Set<string>();             // the entries a page that opens at its top was opened from (outside the frame: FOLLOW-2, below)
let popped: { key: string | null; y: number } | null = null;   // outside the frame: the entry on screen and its place as a Back or Forward began (navPopped)
let leaving: number | null = null;            // in the frame: where the page stood when the bar set a new address (navLeaving)
const entryUi = new Map<string, Record<string, unknown>>();
let stopHold: (() => void) | null = null;
let holdAt: number | null = null;              // where the hold under way puts the page (a list it awaits not yet drawn)

/** A phone's window (lib/phone.ts), whatever its layout: where another tab opens at its top (navChanged). */
const onPhone = (): boolean => { try { return window.matchMedia(PHONE).matches; } catch { return false; } };
function keyOf(): string | null {
  try { const s = history.state as Record<string, unknown> | null; return s && typeof s === "object" && typeof s[KEY] === "string" ? (s[KEY] as string) : null; } catch { return null; }
}
/** The entry on screen gets its key; `from`: the key of the Monitor's entry it was made from; `steps`: the entries of
 *  the same page between them (0: it is the one before it). */
function stamp(from: string | null = null, steps = 0): string {
  const k = `${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 8)}`;
  try {
    const s = history.state as Record<string, unknown> | null, was: Record<string, unknown> = { ...(s && typeof s === "object" ? s : {}) };
    delete was[FROM]; delete was[STEPS];
    history.replaceState({ ...was, [KEY]: k, ...(from ? { [FROM]: from, ...(steps > 0 ? { [STEPS]: steps } : {}) } : {}) }, "");
  } catch { /* the entry stays unmarked: Back is then the browser's alone */ }
  curFrom = from; curBy = from ? backBy() ?? 0 : 0;
  return k;
}
/** What the entry on screen names, read from its state (Back or Forward to it, or a new load of the page on it). */
function heard(): void {
  try { const s = history.state as Record<string, unknown> | null;
    curFrom = s && typeof s === "object" && typeof s[FROM] === "string" ? (s[FROM] as string) : null;
  } catch { curFrom = null; }
  curBy = curFrom ? backBy() ?? 0 : 0;
}
/** A sheet, Help or the player pushed its entry over the page's (Sheet.tsx, Tour.tsx), carrying its state: it is the
 *  entry on screen now, one more step from the Monitor's entry the page was opened from. */
export function navPushed(): void { heard(); }
/** How far back the Monitor's entry the one on screen was made from stands: null where it names none. Past the entries
 *  of the same page (the same address entered again), and past those a sheet, Help and the tour push over the page,
 *  which carry its state (Sheet.tsx, Tour.tsx): there Back stepped to the page's own entry and nothing changed on the
 *  screen (PHONE-1's review). */
function backBy(): number | null {
  try { const s = history.state as Record<string, unknown> | null;
    if (!s || typeof s !== "object" || typeof s[FROM] !== "string") return null;
    const steps = typeof s[STEPS] === "number" && Number.isInteger(s[STEPS]) && (s[STEPS] as number) > 0 ? (s[STEPS] as number) : 0;
    return 1 + steps + (s.omSheet === true ? 1 : 0) + (s.omTour === true ? 1 : 0);
  } catch { return null; }
}

/** Once, before the first page is drawn: the entry the Monitor opens on gets its key (a reload keeps the one it had). */
export function navStart(route: NavRoute): void { if (!current) { current = keyOf(); if (current) heard(); else current = stamp(); } shown = route; shownHash = location.hash; }

/** For what sets a new address and moves the page in one go (the phone's bar: a tab, and its top): called before
 *  either, with the address it is about to set. In the frame the place the page stands at is kept for navChanged,
 *  which hears of the change only after the page has moved, or where a hold under way puts it (FOLLOW-1, below). The
 *  address already on screen: nothing changes, nothing is kept. A hold that a Back has started ends here, as it does
 *  at the reader's touch: the bar's move to the top came before the change of address was heard, and the hold put the
 *  page back (a click that no touch came before). */
export function navLeaving(hash: string): void { const at = holdAt; stopHold?.(); leaving = hash !== location.hash && scroller() ? at ?? pageScroll() : null; }

/** On every change of address, before the new page is drawn. */
export function navChanged(route: NavRoute): void {
  const at = holdAt;   // (read before the hold ends, which forgets it)
  stopHold?.();
  // In the frame nothing has moved the page yet but the bar, which said where it stood (navLeaving). Outside the frame
  // the page's place is read exactly where it was read before the frame's fix, and nowhere else: a read on every
  // change of address made Back and Forward between tabs land differently in a browser's tab and on a computer (the
  // re-check of 30 Nov 2026, Chromium; Safari not measured), which this fix was not meant to touch.
  // In the frame an entry left while a hold under way still waits for its list keeps the place the hold puts it at, as
  // a jump within the same address does (navPopped, the third closing check of PHONE-1): its list not yet come, the
  // page stood short of its place, and a Back by a change of address, or the bar's tab, kept that (FOLLOW-1, 23 Dec
  // 2026: NEWS left at 1,500 px came back at 487). A browser's tab is as on main there, but for the entries below.
  // Outside the frame the first Back to the page a name was opened from returned it to its place, and only the first:
  // the return used up the place kept, and nothing kept it again, so after a Forward to the name's page a second Back
  // left it where the browser's own restoring put it, cut short by the name's short page (FOLLOW-2, 23 Dec 2026: on an
  // iPhone 13's tab NEWS left at 1,500 px came back at 53, on a computer 211 at 0; FOLLOW-1's review, on main too). Such
  // an entry, one a page that opens at its top was opened from (`opener`), now has its place kept again as a Back or
  // Forward leaves it: where it stood as the move began (`popped`, read on popstate, before the browser restores the
  // place of the entry it lands on, which it has done by the hashchange that brings this call; Chromium, measured; Safari
  // not measured), or where a hold under way puts it. No other entry's place is read or kept on a Back or Forward: a tab
  // left for a tab, by a key, an address or the bar, is the browser's as before
  const k = keyOf(), framed = scroller() != null, left = leaving ?? (framed ? at : null);
  leaving = null;
  const was = popped; popped = null;
  if (k == null) {   // a new entry: a link, a name in a list, search, a tab
    const top = opensAtTop(shown, route);
    if (current) { if (top || framed) leftAt.set(current, left ?? pageScroll()); else leftAt.delete(current); if (top) opener.add(current); else opener.delete(current); }
    current = stamp(current);
    // another tab on a phone opens at its top, whatever set its address; RESEARCH has placed itself by then (its own
    // layout effect runs first), at its top as well
    pending = top || (opensAnotherTab(shown, route) && onPhone()) ? { top: true } : null;
  } else {           // Back or Forward to a page seen before
    if (framed && current && current !== k) leftAt.set(current, left ?? pageScroll());
    else if (!framed && current && current !== k && opener.has(current) && was?.key === current) leftAt.set(current, was.y);
    current = k; heard();
    const y = leftAt.get(k);
    leftAt.delete(k);
    pending = y != null ? { y } : framed ? { top: true } : null;
  }
  shown = route; shownHash = location.hash;
}

/** On popstate. Without a change of address (no hashchange follows) and without a key, it is a new entry of the page
 *  on screen: the same address entered again. It gets its key, and the list's kept state goes with it; and it names
 *  the Monitor's entry the one before it named, one more entry of the same page between them (it named none, and
 *  "‹ Back" opened MARKETS there: PHONE-1's review). */
export function navPopped(): void {
  const key = keyOf();
  // (FOLLOW-2: for navChanged, the hashchange of a Back or Forward, which lands on an entry with its key. The popstate
  // that comes before a new entry's hashchange, a key 1 to 7, a link, the bar or an address, lands on none, and reads
  // nothing of the page's place: FOLLOW-2's review, 23 Dec 2026, where as first written a key that opened a tab from an
  // entry a name was opened from read the window's place on a computer, and threw it away)
  popped = key != null && current && opener.has(current) && !scroller() ? { key: current, y: holdAt ?? pageScroll() } : null;
  // Back or Forward between entries of the page on screen (its own, the same address entered again, a sheet's, Help's or
  // the player's): no hashchange follows, so the entry on screen is heard here (an address entered again after it was
  // counted from the one left: PHONE-1's re-check); and what the view shows goes with it, as at any other change of
  // entry, for no render follows to carry it (useEntryState): a name opened at once came back to the entry's own earlier
  // list (its final check). It is what the entry left kept, in place of the landed one's, not over it: a value the entry
  // left never wrote stands at its first choice on the screen, and merged, the landed entry's older value of it came
  // back beside the other's, a list never on the screen (its closing check, a jump of two entries)
  if (key != null) {
    if (location.hash === shownHash) {
      if (current && current !== key) {
        const ui = entryUi.get(current); if (ui) entryUi.set(key, { ...ui }); else entryUi.delete(key);
        // in the frame the page does not move: the entry left keeps the place on the screen, or where a hold under way
        // puts it (its list not yet come, the page stood short of its place and that was kept, the hold going on to it:
        // the third closing check), and the landed one's older place gives way to it (it was dropped, and the entry left
        // came back at its top; the landed one came back at a place of a list no longer drawn: the second closing check).
        // A browser's tab is as on main
        if (scroller()) { leftAt.set(current, holdAt ?? pageScroll()); leftAt.delete(key); }
      }
      current = key; heard();
    }
    return;
  }
  if (location.hash !== shownHash) return;   // a new address: its hashchange follows
  const was = current;
  current = curFrom ? stamp(curFrom, curBy) : stamp();
  if (was) { leftAt.delete(was); const ui = entryUi.get(was); if (ui) entryUi.set(current, { ...ui }); }
}

/** A name's page's own "‹ Back" (AssetPhone, InstrumentPhone): back to the Monitor's entry the page was opened from,
 *  where the entry on screen names one (backBy); otherwise MARKETS, a new entry. */
export function navBack(): void {
  const n = backBy();
  if (n != null) { try { history.go(-n); return; } catch { /* no history: MARKETS below */ } }
  location.hash = "market";
}

/** Once the new page is drawn (App's layout effect, before it is painted): to its top, or back where it stood. */
export function navDrawn(): void {
  const p = pending;
  pending = null;
  if (!p) return;
  if ("top" in p) scrollToY(0);
  else hold(p.y);
}

/** Keeps the page at `y` while it grows to reach it and while a list above is still on its way; stops once the page
 *  has stood there at an unchanged height for a moment with no list awaited, at the reader's first input, or after a
 *  few seconds. */
function hold(y: number): void {
  let done = false, quiet: ReturnType<typeof setTimeout> | undefined;
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => place()) : null;
  const end = () => {
    if (done) return;
    done = true; ro?.disconnect(); clearTimeout(timer); clearTimeout(quiet);
    for (const e of INPUT) window.removeEventListener(e, end, true);
    window.removeEventListener("scroll", place, true);
    if (stopHold === end) { stopHold = null; holdAt = null; }
  };
  const settled = () => {
    if (done) return;
    if (Math.abs(pageScroll() - y) > 1 || document.querySelector(`[${NAV_WAIT}]`)) { place(); return; }   // moved meanwhile, or a list still awaited
    end();
  };
  // called when the page is first drawn, whenever it changes height, and whenever it moves without the reader's doing
  // (the reader's own first touch, wheel or key has ended the hold before it moves anything)
  const place = () => {
    if (done) return;
    if (Math.abs(pageScroll() - y) > 1) scrollToY(y);
    clearTimeout(quiet);
    quiet = setTimeout(settled, QUIET_MS);
  };
  const timer = setTimeout(end, HOLD_MS);
  for (const e of INPUT) window.addEventListener(e, end, { capture: true, passive: true });
  window.addEventListener("scroll", place, { capture: true, passive: true });
  // the page's height: the body's, or in the Home Screen app's frame that of what scrolls in it (lib/scroller.ts)
  const s = scroller();
  if (s) for (const c of s.children) ro?.observe(c); else ro?.observe(document.body);
  stopHold = end; holdAt = y;
  place();
}

/** A list's state kept with its history entry: Back finds it as it was left (MARKETS' open row and its period); a
 *  fresh visit starts from `initial`. In this page's memory only. */
export function useEntryState<T>(name: string, initial: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => { const m = current ? entryUi.get(current) : undefined; return m && name in m ? (m[name] as T) : initial; });
  // written to the entry on screen when it changes (the reader's own choice, so always on the page in view)
  const set = useCallback((x: T) => { setV(x); if (current) entryUi.set(current, { ...(entryUi.get(current) ?? {}), [name]: x }); }, [name]);
  // and when the entry on screen changes while the view stays drawn (another index on EQUITIES): it keeps what is shown
  // (a view that is drawn anew on the change reads the entry's own instead, above)
  const at = useRef(current);
  useLayoutEffect(() => { if (at.current === current) return; at.current = current; if (current) entryUi.set(current, { ...(entryUi.get(current) ?? {}), [name]: v }); });
  return [v, set];
}
