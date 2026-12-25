import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { refuseTerm, retryTerm, termMode, zoomNow } from "../lib/prefs";
import { useApi } from "../lib/useApi";
import type { Alert } from "../lib/types";
import { fmtStamp, fmtWhen } from "../lib/time";
import type { ReactNode } from "react";
import { fmtPct, fmtSigma, signCls } from "../lib/fmt";
import { openAsset } from "./CompanyCard";
import { openNotify } from "../lib/push";
import { alertFigWord, alertHeadline, sigmaNoteLine } from "../lib/alertline";
import { Sig } from "./Sig";
import { alertLimCard, LIM_WORD, useLimitChip } from "../lib/limit";
import { usePhone } from "../lib/phone";
import { ReadEmpty } from "./Panel";

const SEEN_KEY = "om_alert_seen";
const NEW_FOR_MS = 30 * 60e3;   // an alert nobody has opened stays lit for half an hour after it was raised
const readSeen = (): number => { try { return Number(localStorage.getItem(SEEN_KEY) ?? 0) || 0; } catch { return 0; } };

const KIND_LABEL: Record<Alert["kind"], string> = { stock: "move", index: "index", buyback: "buyback", revision: "guidance", mna: "M&A", sigma: "σ move" };
const isNews = (r: Alert) => r.kind === "buyback" || r.kind === "revision" || r.kind === "mna";
/** A σ move (I-6): a currency, yield, commodity, volatility index, future or coin beyond 2.5σ of its daily changes. */
const isSigma = (r: Alert) => r.kind === "sigma";
const hasPage = (r: Alert) => !!r.symbol && !r.symbol.startsWith("news:");

// ---- the line's fit (the designer's notes of 22 Nov 2026, A.2 point 5 and A.6.4, revision 2; SF-2 of the checks) ----
// The line promises whole parts: the label, the kind, the figure with its word, the time, and the name at its promise:
// in the one-screen header its first 8 characters and "…", or the whole name where that is narrower (so a name of 8
// characters or fewer is never cut: revision 1 promised nothing for one, and "Nintendo" could lose a letter unseen);
// on a phone its first character and "…". It measures what this browser draws, in
// its own letters, with no allowance in the wrong direction. Where a drawing wider than the one the layout was measured
// for cannot hold the promise, whole parts leave in a fixed order, never a cut figure:
//   the one-screen header: (1) the label (a lit line still says "new" by its colour and pulse); (2) all but the label
//     and the time ("NEW ALERT 07:07"); (3) if even that cannot stand whole, or the row's fixed items alone pass the row,
//     or "no excessive moves" cannot stand whole, the one-screen layout is refused for this window size and text size
//     (lib/prefs.ts refuseTerm), only once the page's fonts have loaded, and never while the header is not drawn (FULL);
//   a phone: the label's "NEW", then the time's day ("23 Nov"); only then is the name cut below one letter.
// The whole message is the line's tooltip and the list a click or a tap opens. Classes on #alerts (tokens.css).
let fontsReady = false;
const drawn = (e: Element | null | undefined): e is Element => !!e && e.getClientRects().length > 0 && getComputedStyle(e).display !== "none";
/** The width of a text drawn by a hidden span inside the name (so in its own font, size and spacing). */
function drawnWidth(nm: HTMLElement, text: string): number {
  const s = document.createElement("span");
  s.textContent = text;
  s.style.cssText = "position:absolute;visibility:hidden;white-space:pre;left:0;top:0";
  nm.appendChild(s);
  const w = s.getBoundingClientRect().width;
  s.remove();
  return w;
}
/** The width of the name's first `n` characters and "…"; null when the name has `n` characters or fewer. */
function keepWidth(nm: HTMLElement, n: number): number | null {
  const ch = [...(nm.textContent ?? "")];
  return ch.length <= n ? null : drawnWidth(nm, `${ch.slice(0, n).join("")}…`);
}
/** The name's promise in the one-screen header: its first 8 characters and "…", or the whole name where that is
 *  narrower; a name of 8 characters or fewer: the whole name. */
function promiseWidth(nm: HTMLElement): number {
  const t = nm.textContent ?? "", whole = drawnWidth(nm, t), eight = keepWidth(nm, 8);
  return eight == null ? whole : Math.min(whole, eight);
}
function fitDesk(holder: HTMLElement): void {
  const tb = document.querySelector("#topbar"), al = holder.querySelector<HTMLElement>(".alrt");
  if (!al || !drawn(tb)) return;   // FULL: the header is not drawn; nothing is measured or changed
  holder.classList.remove("a-nolabel", "a-min", "a-refuse");
  if (!termMode()) { holder.dataset.fit = ""; holder.dataset.fitName = ""; holder.dataset.fitCut = ""; return; }
  const z = zoomNow(), R = (e: Element) => e.getBoundingClientRect();
  // a part is whole only when its box lies inside the line's box (less its border), `.one` and `.core`, on their line
  const inside = (e: Element | null): boolean => {
    if (!drawn(e)) return true;
    const r = R(e);
    for (const box of [al, e.closest(".one"), e.closest(".core")]) {
      if (!box || box === e || !drawn(box)) continue;
      const o = R(box), bw = box === al ? parseFloat(getComputedStyle(al).borderRightWidth) * z : 0;
      if (r.right > o.right - bw + 0.01 || r.left < o.left + bw - 0.01 || r.top >= o.bottom - 1) return false;
    }
    return true;
  };
  const nm = al.querySelector<HTMLElement>(".nm");
  // the name is short when its box is narrower than its promise, whatever its length: the steps are then taken as for
  // any other part
  const nameShort = () => !!nm && drawn(nm) && R(nm).width + 0.01 < promiseWidth(nm);
  const cut = (sels: string[]) => sels.some((q) => !inside(al.querySelector(q)));
  const bmq = tb!.querySelector(".bmq");
  const row = () => { const t = R(tb!), pr = parseFloat(getComputedStyle(tb!).paddingRight) * z; return drawn(bmq) && R(bmq).right > t.right - pr + 0.5; };
  // step 3 refuses only once the page's faces have loaded (document.fonts.status "loaded" at this run): a drawing in a
  // fallback face is no reason to give up the layout (break-3 §5.1)
  const refuse = (): string => { if (fontsReady && document.fonts?.status === "loaded") refuseTerm(); holder.classList.add("a-refuse"); return "refuse"; };
  // its trace, for a check that fails to print: what was decided, and at the run's FIRST measure, before any step hides
  // a part, the parts found cut ("fig,q,nm": the name when its box is under its promise) and the name's box over its
  // promise in CSS px (the orchestrator's settlement of break-3 §5.2)
  const first = { name: nm && drawn(nm) ? `${(R(nm).width / z).toFixed(2)}/${(promiseWidth(nm) / z).toFixed(2)}` : "",
    cut: [...[":scope > .k", ".kd", ".fig", ".q", ":scope > .t"].filter((q) => al.querySelector(q) && !inside(al.querySelector(q))).map((q) => q.replace(":scope > ", "").replace(/^\./, "")), ...(nameShort() ? ["nm"] : [])].join(",") };
  const trace = (step: string): void => { holder.dataset.fit = step; holder.dataset.fitName = first.name; holder.dataset.fitCut = first.cut; };
  if (row()) return trace(refuse());
  if (al.classList.contains("none")) return trace(cut([":scope > .k", ":scope > .mut"]) ? refuse() : "");
  if (!cut([":scope > .k", ".kd", ".fig", ".q", ":scope > .t"]) && !nameShort()) return trace("");
  holder.classList.add("a-nolabel");
  if (!cut([".kd", ".fig", ".q", ":scope > .t"]) && !nameShort()) return trace("nolabel");
  holder.classList.remove("a-nolabel"); holder.classList.add("a-min");
  if (!cut([":scope > .k", ":scope > .t"])) return trace("min");
  trace(refuse());
}
/** Whether a part stands past the right edge of the box that hides it (its content box: the line's padding included). */
function past(box: Element, parts: Array<Element | null>): boolean {
  const r = box.getBoundingClientRect(), cs = getComputedStyle(box), z = zoomNow();
  const edge = r.right - (parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight)) * z + 0.01;
  return parts.some((e) => { if (!e) return false; const q = e.getBoundingClientRect(); return q.width > 0 && q.right > edge; });
}
function fitPhone(holder: HTMLElement): void {
  holder.classList.remove("a-nonew", "a-noday");
  const al = holder.querySelector<HTMLElement>(".alrt"), one = al?.querySelector(".one");
  if (!al || !one || al.classList.contains("none")) { holder.dataset.fit = ""; holder.dataset.fitName = ""; holder.dataset.fitCut = ""; return; }
  const nm = one.querySelector<HTMLElement>(".nm"), k = al.querySelector(":scope > .k"), t = al.querySelector(":scope > .t"), z = zoomNow();
  // the name's floor: its first letter and "…", a hidden span inside the name (its own face, size and spacing); the
  // phone's check measures it the same way (e2e/phone-first.cjs)
  const floor = () => (nm ? keepWidth(nm, 1) : null);
  const nameShort = () => { const need = floor(); return !!nm && need != null && nm.getBoundingClientRect().width + 0.01 < need; };
  const cut = () => past(one, [...one.querySelectorAll(".kd,.nm,.fig")]) || past(al, [k, t]) || nameShort();
  // its trace, as the one-screen header's (PR #50's run on GitHub, 22 Nov 2026: a line left unfitted said nothing of
  // why): at the first measure the name's box over its floor (CSS px) and the parts found cut; then the steps taken
  const need = floor();
  holder.dataset.fitName = nm ? `${(nm.getBoundingClientRect().width / z).toFixed(2)}/${need == null ? "whole" : (need / z).toFixed(2)}` : "";
  holder.dataset.fitCut = [past(one, [one.querySelector(".kd")]) ? "kd" : "", past(one, [one.querySelector(".fig")]) ? "fig" : "", past(al, [k]) ? "k" : "", past(al, [t]) ? "t" : "", nameShort() ? "nm" : ""].filter(Boolean).join(",");
  const steps: string[] = [];
  const done = () => { holder.dataset.fit = steps.join(" "); };
  if (!cut()) return done();
  if (al.querySelector(".k .kn")) { holder.classList.add("a-nonew"); steps.push("nonew"); if (!cut()) return done(); }
  if (al.querySelector(".t .td")) { holder.classList.add("a-noday"); steps.push("noday"); }
  done();
}
/** Runs the fit after a render that changes what the line draws (`lineKey`: its alert, lit or not, its time's words, the
 *  layout), when its width changes (a ResizeObserver on #alerts), when its words or their drawing change between
 *  renders (a MutationObserver: a style, a class), and once the page's faces are in: on these triggers only, never on a
 *  timer. The header renders every second for its clock, and a fit after every render (a layout effect with no list,
 *  as revision 2 of the designer's A.6.4 read "every render of the line") measured the line twice a second on a page
 *  left alone: 18 forced layouts a second in the one-screen layout, and a long task twice a second on EQUITIES' index
 *  pages (DP-2 and PP-3 of the final review of pull request #50). The watchers follow the line's box: a phone draws
 *  none while there is no alert, and one once there is. */
function useFit(box: RefObject<HTMLDivElement | null>, phone: boolean, lineKey: string): void {
  const onPhone = useRef(phone);
  onPhone.current = phone;
  const st = useRef<{ el: HTMLDivElement | null; run: () => void; off: () => void }>({ el: null, run: () => undefined, off: () => undefined });
  useLayoutEffect(() => {
    const el = box.current;
    if (st.current.el !== el) {
      st.current.off();
      st.current = { el, run: () => undefined, off: () => undefined };
      if (el) {
        const mo = typeof MutationObserver === "undefined" ? null : new MutationObserver(() => run());
        const run = () => {
          mo?.disconnect();   // the fit's own probe of the name's width is not a change of the line
          if (onPhone.current) { el.classList.remove("a-nolabel", "a-min", "a-refuse"); fitPhone(el); } else { el.classList.remove("a-nonew", "a-noday"); fitDesk(el); }
          mo?.takeRecords(); mo?.observe(el, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
        };
        // and once more on the next animation frame after each of these (one frame, not a loop: the run in that frame
        // schedules none): a layout that settles a frame late is measured as drawn (A.6.4, revision 2)
        let inFrame = false, live = true;
        const again = () => { if (!live) return; run(); if (!inFrame) { inFrame = true; requestAnimationFrame(() => { try { if (live) run(); } finally { inFrame = false; } }); } };
        const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => again());
        ro?.observe(el);
        void document.fonts?.ready.then(() => { fontsReady = true; again(); });
        // every font load that ends later; and a refusal made while a face was loading is taken back once (prefs)
        const loaded = () => { if (!onPhone.current) retryTerm(); again(); };
        document.fonts?.addEventListener?.("loadingdone", loaded);
        st.current = { el, run: again, off: () => { live = false; ro?.disconnect(); mo?.disconnect(); document.fonts?.removeEventListener?.("loadingdone", loaded); } };
      }
    }
    st.current.run();
  }, [lineKey]);
  // on unmount the watchers stop, and the next mount sets them up again (React's StrictMode, in development, unmounts
  // and mounts once more at once: a watcher left stopped would leave the line unfitted)
  useEffect(() => () => { st.current.off(); st.current = { el: null, run: () => undefined, off: () => undefined }; }, []);
}

/** The list's LIMIT UP / LIMIT DOWN chips (slice L-5), each drawn only where it adds no line to its row, as every other
 *  limit chip (components/LimitChip.tsx useFitsLine and RowLimit): beside a long name the full form at the message's end
 *  took a line of its own, its row one line taller and every row under it moved (the page verifier's L5c-P1). Measured
 *  after the layout, in the faces as loaded, with every chip of the list out of the layout and then with each in turn:
 *  one is kept only where every row of the list keeps its height and its place, the list and its table their boxes and
 *  every column its width, and the chip stands inside its cell's width (on a phone, its line: nothing passes the row's
 *  edge). Elsewhere it is not drawn (`data-lim-fit="no"`: no box, tokens.css) and the row is as with the switch off.
 *  Measured again when faces finish loading (`loadingdone`, and once `fonts.ready`), when what the list draws changes
 *  (`listKey`), and in the frame after the list, a row or, on a phone, a part of a chip's line changes size (a
 *  ResizeObserver: the window, the text size, letters drawn wider or narrower); never on a timer, and nothing at all
 *  while the list is closed or no row of it has a chip. */
function useListChips(drop: RefObject<HTMLDivElement | null>, listKey: string): void {
  useLayoutEffect(() => {
    const d = drop.current;
    if (!d || !listKey) return;
    const rowsOf = () => [...d.querySelectorAll<HTMLElement>("table.secT tr, .nw-row")];
    const measure = () => {
      const chips = [...d.querySelectorAll<HTMLElement>(".badge.lim")];
      if (!chips.length) return;
      const rows = rowsOf(), tb = d.querySelector<HTMLTableElement>("table.secT"), cols = tb?.rows[0] ? [...tb.rows[0].cells] : [];
      // the list's layout: its box and its table's, each column's width, each row's place under the first and its height
      const sig = (): number[] => {
        const b = d.getBoundingClientRect(), t = tb?.getBoundingClientRect(), top = rows[0]?.getBoundingClientRect().top ?? 0;
        return [b.width, b.height, t?.width ?? 0, t?.height ?? 0, ...cols.map((c) => c.getBoundingClientRect().width), ...rows.flatMap((r) => { const q = r.getBoundingClientRect(); return [q.top - top, q.height]; })];
      };
      // inside its cell's content box, side to side (the message's cell; on a phone, the line of the time and the figure;
      // a badge's box may stand a little over a tight row's top and bottom, as the row's letters do, without making it
      // taller): the cell's box is on the screen and its paddings in the layout's px, the page's zoom between them (as RowLimit)
      const inside = (c: HTMLElement): boolean => {
        const cell = c.closest<HTMLElement>("td, .nw-meta");
        if (!cell) return false;
        const q = c.getBoundingClientRect(), r = cell.getBoundingClientRect(), cs = getComputedStyle(cell), z = cell.offsetWidth > 0 ? r.width / cell.offsetWidth : 1;
        const left = r.left + z * (parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)), right = r.right - z * (parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth));
        return q.width > 0 && q.left >= left - 0.5 && q.right <= right + 0.5;
      };
      const same = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= 0.5);
      for (const c of chips) c.dataset.limFit = "no";
      const base = sig();
      for (const c of chips) { delete c.dataset.limFit; c.dataset.limFit = inside(c) && same(sig(), base) ? "yes" : "no"; }
    };
    measure();
    // a change of size is measured in the next frame, not inside the observer's own call: where a chip no longer fits the
    // measure gives its row back its height, and inside that call the browser reports that as a loop ("ResizeObserver
    // loop completed with undelivered notifications"). A phone's chip stands in a line that never wraps, so the line's
    // parts are watched too (a computer's chip that no longer fits takes its row onto one more line, which is watched)
    let live = true, frame = 0;
    const soon = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (live) measure(); }); };
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(soon);
    if (ro) { ro.observe(d); for (const r of rowsOf()) ro.observe(r); for (const e of d.querySelectorAll<HTMLElement>(".nw-meta > *")) if (e.parentElement?.querySelector(".badge.lim")) ro.observe(e); }
    const later = () => { if (live) measure(); }, fonts = document.fonts;
    fonts?.addEventListener?.("loadingdone", later); void fonts?.ready.then(later);
    return () => { live = false; if (frame) cancelAnimationFrame(frame); ro?.disconnect(); fonts?.removeEventListener?.("loadingdone", later); };
  }, [drop, listKey]);
}

/** What the list says where the alerts are read with none. */
const NONE_YET = "No excessive moves recorded yet.";
/** Alerts: the latest one as a single line next to the tabs, refreshed with every load; click for the last
 *  twenty. Excessive moves (a single stock beyond ±5% intraday if it is a large company, ±7% otherwise; an index beyond ±3%) and news alerts: buybacks
 *  and guidance revisions at companies worth USD 5bn or more, M&A with a stated size of USD 1bn or more.
 *  A new alert lights the line up (bright, pulsing) until it is opened or half an hour has passed (Shota, 15 Nov). */
/** `phone`: the phone layout is on. Its list is rows, not a table (the designer's D-63, 21 Nov 2026). */
export function Alerts({ tick, phone = false }: { tick: number; phone?: boolean }) {
  const a = useApi<{ rows: Alert[] }>("alerts", { n: 20 }, tick);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState<number>(readSeen);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const rows = a.data?.rows ?? [];
  // On a computer the list hangs from the alert line's left edge. Where the line stands near the window's right edge
  // (text size XL or L, a narrow window) the list is moved left until it is inside the window: it reached past the
  // edge there, with its figures out of sight (the designer's D-63). Layout is in zoomed CSS px, the window in
  // visual px (lib/prefs.ts), as for WATCHLIST's candidates.
  const drop = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = drop.current;
    if (!open || !el || phone) return;
    const place = () => { el.style.left = "0px"; const r = el.getBoundingClientRect(), over = r.right - (document.documentElement.clientWidth - 8); if (over > 0) el.style.left = `${-Math.max(0, Math.min(over, r.left - 8)) / zoomNow()}px`; };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open, phone, rows.length]);
  const latest = rows[0];
  const newest = rows.reduce((m, r) => Math.max(m, r.id), 0);
  const fresh = latest ? Date.now() - Date.parse(latest.upd ?? latest.at) < 15 * 60e3 : false;   // shown time = when the alert was first raised; freshness = last confirmation
  const isNew = (r: Alert) => r.id > seen && Date.now() - Date.parse(r.at) < NEW_FOR_MS;
  const lit = !!latest && isNew(latest);
  const toggle = () => {
    if (!open && newest > seen) { setSeen(newest); try { localStorage.setItem(SEEN_KEY, String(newest)); } catch { /* ignore */ } }
    setOpen(!open);
  };
  const RULES = "Excessive moves (stock beyond ±5% intraday for a large company, ±7% for the rest; index beyond ±3%), σ moves (a currency, yield, commodity, volatility index, future or coin beyond 2.5σ of its own daily changes over 63 sessions) and news: buybacks and guidance revisions at companies of USD 5bn+, M&A of USD 1bn+. Click for the last twenty";
  // On a computer the line is the label, the name, the figure and the time, and only the name is ever cut (the
  // designer's I-9 note; the layout guard found the time cut off on every screen, 19 Nov 2026). The figure says what
  // it is ("intraday", "at close", "1D": lib/alertline.ts), from the server's own words. A news alert shows its kind
  // and its company; one that names no company with a page here shows the first words of its headline in the name's
  // place and the publisher it came from, so a publisher never reads as a party to the news (R2A-05). The sentence is
  // in the tooltip and the list (`.msg` is kept in the page for both layouts and shown by neither).
  const word = latest ? alertFigWord(latest) : null, orphan = !!latest && isNews(latest) && !hasPage(latest);
  // The LIMIT UP / LIMIT DOWN chip of a stock alert whose session's extreme reached a daily limit (slice L-5; the
  // server's `lim`; behind the chip's switch, lib/limit.ts), in the list only, never on the alert line, which is the
  // live site's on every layout (a chip on the line left a long name less room than the live site's: the page
  // verifiers' L5-W1 and L5r-P1): on a computer at the end of the row's message, never beside its figure (measured:
  // there it widened the figures' column, and two rows of the list at 1,440 x 900 and one in the one-screen layout took
  // one more line each); in the phone layout as the short form beside the row's signed figure; never in the classic
  // phone layout, which draws no chip anywhere (as WATCHLIST, L-3c). Either form is drawn only where it adds no line to
  // its row and moves no row (useListChips above; L5c-P1: at the end of a long name's message it took a line of its own)
  const limOn = useLimitChip(), phoneScreen = usePhone(), deskLim = limOn && !phone && !phoneScreen;
  const limOf = (r: Alert) => (r.kind === "stock" && (r.lim?.side === "up" || r.lim?.side === "down") && r.lim.price > 0 ? r.lim : null);
  const chip = (r: Alert, short = false) => { const l = limOf(r); return l ? <span className={`badge lim ${l.side === "up" ? "up" : "dn"}`} data-lim={l.side} title={alertLimCard(l).join(" · ")}>{short ? "LIMIT" : LIM_WORD[l.side]}</span> : null; };
  // A phone's line is one line of 40 px (the designer's D-14 and note (b) of 21 Nov 2026): the same parts, without the
  // word after the figure and without a publisher (the stylesheet's: tokens.css, body.pv2), and with no line at all
  // when there is no alert (a new server, or none raised yet): "no excessive moves" took the height of a list row.
  // While the answer is on its way the line says so, and "unavailable" when it does not come.
  const when = latest ? fmtWhen(latest.at) : "", cut = when.lastIndexOf(" "), day = cut > 0 ? when.slice(0, cut + 1) : "";
  // what the line draws: the fit runs after a render only when this changes (above)
  const drawnKey = [phone ? 1 : 0, termMode() ? 1 : 0, latest?.id ?? "", lit ? 1 : 0, fresh ? 1 : 0, latest?.kind ?? "", latest?.msg ?? "", latest?.name ?? "", latest?.pct ?? "", latest?.sigma ?? "", latest?.market ?? "", when, word ?? "", orphan ? 1 : 0, a.error ? 1 : 0, a.data ? 1 : 0, rows.length].join("|");
  useFit(box, phone, drawnKey);
  // what the open list draws, for its chips' measure: its layout and every row's words (a row's time reads "Mon 10:50"
  // once its day is not today), and nothing while it is closed or none of its rows has a chip
  const listKey = open && (phone ? limOn : deskLim) && rows.some((r) => limOf(r) && r.pct != null)
    ? [phone ? 1 : 0, ...rows.map((r) => [r.id, r.kind, r.msg, r.pct ?? "", r.sigma ?? "", r.note ?? "", r.market ?? "", r.lim?.side ?? "", fmtWhen(r.at)].join("~"))].join("|") : "";
  useListChips(drop, listKey);
  if (phone && a.data && !rows.length) return null;
  return (
    <div id="alerts" ref={box}>
      <span className={`alrt${latest ? (lit ? " new" : fresh ? " fresh" : "") : " none"}`} onClick={toggle} title={latest ? `${latest.msg}${isNews(latest) && latest.market ? ` (${latest.market})` : ""}${isSigma(latest) && latest.note ? ` · ${latest.note}` : ""} · ${fmtStamp(latest.at)}\n\n${RULES}` : RULES}>
        <span className="k">{lit ? <><span className="kn">NEW </span>ALERT</> : "ALERT"}</span>
        {latest ? <>
          <span className={`msg ${signCls(isSigma(latest) ? latest.sigma : latest.pct, 1)}`}>{latest.msg}</span>
          <span className="one">
            {/* the kind, the name, the figure and its word in one box, so that in the one-screen header the name is
                what gives way and "via <publisher>" stands only beside a whole name (outside it the box is not drawn) */}
            <span className="core">
              {(isNews(latest) || isSigma(latest)) && <span className="kd"><Sig>{KIND_LABEL[latest.kind]}</Sig></span>}
              <span className="nm">{orphan ? alertHeadline(latest.msg) : latest.name}</span>
              {isSigma(latest) && latest.sigma != null && <span className={`fig ${signCls(latest.sigma, 1)}`}>{fmtSigma(latest.sigma)}</span>}
              {!isNews(latest) && !isSigma(latest) && latest.pct != null && <span className={`fig ${signCls(latest.pct, 1)}`}>{fmtPct(latest.pct, 1)}</span>}
              {!isNews(latest) && !isSigma(latest) && latest.pct != null && word && <span className="q">{word}</span>}
            </span>
            {orphan && latest.market && <span className="src">via {latest.market}</span>}
          </span>
          <span className="t">{day && <span className="td">{day}</span>}{when.slice(day.length)}</span>
        </> : <span className="mut">{phone ? (a.error ? "· unavailable" : "· loading…") : a.error ? "unavailable" : a.data ? "no excessive moves" : "loading…"}</span>}
      </span>
      {/* The list (the designer's D-63, 21 Nov 2026; B-34). It was a table whose cells did not wrap in a box that scrolled
          sideways: on a phone every message was cut at the box's edge and a σ move's source was off the screen; on a
          computer the kind and the figure lay outside the box once the messages had the feed's length.
          A phone: the rows of WATCHLIST's "Alerts on my names": the time and, at the right, the figure in its sign's
          colour; the message, wrapping; for a σ move its kind, window and source under it. A tap opens the page (the
          article for a news alert, whose company keeps its own button). The rules are a note under the list.
          A computer: the message wraps; the time, the kind and the figure never leave the box.
          The head says once that the times are in SGT.
          FOLLOW-3 (24 Dec 2026): the head counts the alerts, and the list says there are none, only once the alerts are
          read; while the read is on its way the list says "Loading", and where it failed with nothing on hand "Not read"
          over its words (ERR-2's ReadEmpty). It said "Last 0 alerts" over "No excessive moves recorded yet." there.
          Until then a dash stands for the count, "Last – alerts", as RESEARCH's "– of –", so that the head keeps its
          height when the alerts are read, at each size README.md gives; there, at some widths, a count of two figures
          still takes the head's "Notifications…" a line down, under its words, and the table of the alerts with it, as
          on main, and README.md names them (the fourth re-check of FOLLOW-3's review, 24 Dec 2026: as FOLLOW-3 was
          first written the count was left out with no dash, and the head was shorter at some widths, so the list moved
          when they came, at text AUTO with COMPACT off, as installed, 12.1 px in the classic phone layout, which draws
          a computer's head over a list 79% of the window wide, where its words took a line fewer, at 184 of the 481
          widths from 240 to 720 px, and 22.0 or 5.5 px in a phone's new layout from 240 to 284 px, where they took two
          lines fewer). */}
      {open && (phone ? (
        <div className="aldrop ph" ref={drop}>
          <div className="minih"><Sig>{`Last ${a.data ? rows.length : "–"} alerts · times in SGT`}</Sig><span className="lnk alntf" title="Get these alerts as notifications on this device" onClick={() => { setOpen(false); openNotify(); }}>Notifications…</span></div>
          {rows.length ? rows.map((r) => {
            const sg = isSigma(r), v = sg ? r.sigma ?? null : isNews(r) ? null : r.pct;
            const body: ReactNode = <>
              <span className="nw-meta"><span className="al-t">{fmtWhen(r.at)}</span>{v != null && <b className={`al-fig ${signCls(v, 1)}`}>{sg ? fmtSigma(v) : fmtPct(v, 1)}</b>}{limOn && v != null && chip(r, true)}</span>
              <span className="nw-title al-msg">{r.msg}</span>
              {sg && <span className="nw-note al-note">{sigmaNoteLine(r)}</span>}
            </>;
            const go = () => { setOpen(false); openAsset(r.symbol); };
            if (isNews(r) && r.url) return <a className="nw-row" key={r.id} data-kind={r.kind} href={r.url} target="_blank" rel="noreferrer" title="Open the article">{body}{hasPage(r) && <span className="nw-tk"><button type="button" title={`Open ${r.name}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); go(); }}>{r.name}</button></span>}</a>;
            return hasPage(r) ? <div className="nw-row" key={r.id} data-kind={r.kind} role="button" tabIndex={0} title={`Open ${r.name}`} onClick={go}>{body}</div> : <div className="nw-row plain" key={r.id} data-kind={r.kind}>{body}</div>;
          }) : a.data ? <div className="empty">{NONE_YET}</div> : <ReadEmpty read={a} title={NONE_YET} />}
          <p className="mp-note alrules">Stock moves beyond ±5% intraday (large companies) or ±7%, index moves beyond ±3%, σ moves from 2.5σ (a currency, yield, commodity, volatility index, future or coin against its own daily changes over 63 sessions), buybacks and guidance changes (USD 5bn+ companies), M&A (USD 1bn+).</p>
        </div>
      ) : (
        <div className="aldrop" ref={drop}>
          {/* the head is upper-cased (.minih): every σ in it stays σ, never the sum sign Σ (the designer's D-11) */}
          <div className="minih"><Sig>{`Last ${a.data ? rows.length : "–"} alerts · times in SGT · stock ±5% intraday (large companies) or ±7% · index ±3% · σ moves from 2.5σ · buybacks and guidance (USD 5bn+ companies) · M&A (USD 1bn+)`}</Sig><span className="lnk alntf" title="Get these alerts as notifications on this device" onClick={() => { setOpen(false); openNotify(); }}>Notifications…</span></div>
          {rows.length ? (
            <table className="secT"><tbody>{rows.map((r) => <tr key={r.id} data-kind={r.kind} title={fmtStamp(r.at)}><td className="l mut num al-t">{fmtWhen(r.at)}</td><td className="l al-msg">{isNews(r) && r.url ? <><a href={r.url} target="_blank" rel="noreferrer" title="Open the article">{r.msg}</a>{hasPage(r) && <span className="lnk alpg" title={`Open ${r.name}`} onClick={() => { setOpen(false); openAsset(r.symbol); }}> ›</span>}</> : hasPage(r) ? <span className="lnk" title={`Open ${r.name}`} onClick={() => { setOpen(false); openAsset(r.symbol); }}>{r.msg}</span> : r.msg}{isSigma(r) && r.note && <small className="alnote">{r.note}</small>}{deskLim && r.pct != null && chip(r)}</td><td className="l mut al-kind">{isNews(r) || isSigma(r) ? KIND_LABEL[r.kind] : r.kind === "index" ? "index" : r.market}</td><td className={`num al-fig ${signCls(isSigma(r) ? r.sigma : r.pct, 1)}`}>{isNews(r) ? "" : isSigma(r) ? fmtSigma(r.sigma) : r.pct == null ? "" : fmtPct(r.pct, 1)}</td></tr>)}</tbody></table>
          ) : a.data ? <div className="empty">{NONE_YET}</div> : <ReadEmpty read={a} title={NONE_YET} />}
        </div>
      ))}
    </div>
  );
}
