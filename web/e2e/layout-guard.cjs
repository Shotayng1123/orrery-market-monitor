// The layout guard (19 Nov 2026; the designer's D-06/D-09 finding that figures were cut, and "for C" item 1: a check
// before every publish). On all nine screens, at every size the scrolling layout and the phone layout are used at
// (the designer's plan review §3.7: C1 1440x900, C2 1280x720, C6 1920x1080, C7 2560x1440, C8 1440x900 at text size
// S; P1 iPhone SE, P2 iPhone 13), it checks what a reader would call cut or hidden:
//   - no figure is cut: no figure (its digits and the unit written after them: %, bp, pp, σ, ×, x, tn, bn, m, k) sits
//     past the side of a box that hides its overflow, behind an ellipsis, or with more than 30% of its line outside
//     such a box at its top or foot (the text's own position is measured, character by character, so a cut name whose
//     figures all show passes, and a price, or a bp cell cut down to its digits, fails);
//   - no figure is painted over or clipped (the reviewer's R2A-03): with the window moved down the page 60% of its
//     height at a time, every figure inside it is hit-tested near both ends and in the middle. Another element met
//     there paints over it, unless that element is fixed or sticky (the header over scrolled content, a sticky column)
//     or a drop-down's transparent <select> over its own label; the figure's own box missing there, with a clip-path
//     on it or around it, is a clipped figure;
//   - no chart label is cut: no ink at a chart canvas's edge inside its y-axis band (labels are drawn on the canvas);
//   - nothing scrolls sideways: not the page, not a panel (a phone's statements table and wide phone tables scroll
//     by design, with their names fixed, and so does MARKETS' row of σ cards);
//   - on a phone, every tap target is 44 x 44 px or more, measured on the element that takes the tap: a drop-down's
//     <select> (its frame plus 10 px), a toggle's or a chip's ::before (the designer's I-2 note (h)). The targets the
//     designer listed as really under 44 px are printed and pass until the increment named beside them;
//   - a stock's statements, which scroll sideways under their fixed line names on a phone, are walked as a reader
//     moves them, not only where they open (the designer's verdict on D-03, 20 Nov 2026: after a press or a swipe a
//     period was cut at the right edge, "2,9" of 2,971.0): where they rest, after each press of "‹ earlier years" to
//     the start, and after swipes of 40 px each way, on four phones (iPhone SE, iPhone 13, Pixel 7, iPhone 14 Pro Max),
//     both stocks, annual and quarterly, and on a computer where they are wider than their panel today (1100x800 at
//     text XL). No period may be drawn in part beside the names or at the box's right edge.
// Then it proves it can fail: throwaway styles injected into the test page cut figures in each of those ways (also a
// unit cut off whole digits, on a computer and in a phone's pills, a clip-path, a box laid over figures, and the
// statements' periods held at their own widths, as before 20 Nov), the guard must report them, and with the style
// removed it must report nothing again.
// Text L joins at 1440x900 (the designer's D-51, 20 Nov 2026: a Tokyo stock's SHORT INTEREST cut its figures to "1."
// at L, where the right column is about 400 CSS px) on every screen but EQUITIES, and a stock's two pages are guarded
// at the other windows D-51 named: 1366x768 and 1536x864 at L, 1680x1050 at XL. EQUITIES joins at L with I-9: there
// its breadth chart is laid over its table's figures and FLOW BY SECTOR and SCREENER scroll sideways (C/backlog.md).
// The alert list behind the header's line is opened once at each size and measured the same way, with its box inside
// the window (the designer's D-63, 21 Nov 2026).
// XL text and the one-screen (COMPACT) layout join when increment I-9 fixes them (the designer's D-06 and D-21).
// With GUARD_CLOCK set, the same guard runs with the local copy's clock at that moment (layout-guard-closed: a weekend,
// when each closed market's line carries when it opens).
// Two suites run this file, as index-room.cjs's halves do (LAYOUT_GUARD_PART, since OFF-5, 20 Dec 2026): `layout-guard`,
// this file alone, every screen at every size, the alert list, the statements' walks and the proofs that it fails (160
// checks); `layout-guard-2` (e2e/layout-guard-2.cjs) EQUITIES' MOVERS at IDX-2σb's eleven places and IDX-3c's ten (76).
// In one suite it took 259 to 354 s of the runner's 360 (median 300) in the 73 part-1 jobs on GitHub from 11 to 20 Dec
// 2026, since IDX-2σb's and IDX-3c's checks joined it, and in #116's run (20 Dec, `test`) its first try was stopped at
// 360 s and its second took 359 s: it keeps one core busy and its time follows its runner's (README.md, "Tests").
// Run from web/:  node e2e/run.cjs layout-guard   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 1500)}`); };
// an instrument's page (I-4: a pair, a yield read from the market and one from an official curve, an index without an
// EQUITIES page) is guarded the same way by a suite of its own, layout-guard-instruments, which names its screens in
// GUARD_SCREENS and leaves out the statements' walks and the proofs below: the two runs side by side keep each well
// inside the runner's six minutes
const ONLY = process.env.GUARD_SCREENS ? process.env.GUARD_SCREENS.split(",").filter(Boolean) : null;
// GUARD_EXPECT (JSON, screen → selector): a screen's measure counts only where that selector is drawn and no "No such
// paper portfolio", "loading…", unreadable list or failed tab is on screen (layout-guard-portfolio; PC-9, 22 Nov 2026)
const EXPECT = process.env.GUARD_EXPECT ? JSON.parse(process.env.GUARD_EXPECT) : null;
// LAYOUT_GUARD_PART: this file run alone checks every screen at every size, the alert list, the statements' walks and the
// proofs (the suite layout-guard); "2" (e2e/layout-guard-2.cjs) EQUITIES' MOVERS of IDX-2σb and IDX-3c (OFF-5)
const PART = ({ 2: 2 })[process.env.LAYOUT_GUARD_PART] ?? 1;
// (and since IDX-4b SHANGHAI COMP's EQUITIES page, a STAND-IN page: live's badge after the phone's as-of words and in
// a computer's panel heads, and SHORT INTEREST's empty panel with its reason)
const SCREENS = ONLY ?? ["market", "news", "research", "equities", "equities/sse", "rates", "watch", "asset/NVDA", "asset/7203.T"];
const SIZES = [
  { code: "C1", label: "1440x900", ctx: { viewport: { width: 1440, height: 900 } }, prefs: { size: "AUTO", compact: false, v: 2 } },
  { code: "C2", label: "1280x720", ctx: { viewport: { width: 1280, height: 720 } }, prefs: { size: "AUTO", compact: false, v: 2 } },
  { code: "C6", label: "1920x1080", ctx: { viewport: { width: 1920, height: 1080 } }, prefs: { size: "AUTO", compact: false, v: 2 } },
  { code: "C7", label: "2560x1440", ctx: { viewport: { width: 2560, height: 1440 } }, prefs: { size: "AUTO", compact: false, v: 2 } },
  { code: "C8", label: "1440x900, text S", ctx: { viewport: { width: 1440, height: 900 } }, prefs: { size: "S", compact: false, v: 2 } },
  { code: "CL", label: "1440x900, text L", ctx: { viewport: { width: 1440, height: 900 } }, prefs: { size: "L", compact: false, v: 2 }, skip: ["equities", "equities/sse"] },
  { code: "P1", label: "iPhone SE", ctx: { ...devices["iPhone SE (3rd gen)"] }, phone: true },
  { code: "P2", label: "iPhone 13", ctx: { ...devices["iPhone 13"] }, phone: true },
  // D-51's other windows, on a stock's page only: its right column is 380 to 430 CSS px there
  // (and a future's page with a recorded change of contract: the designer's D-64, 21 Nov 2026: gold's KEY DATA scrolled
  // sideways at 1440x900 and 1536x864 at L and cut every figure)
  ...[[1366, 768, "L"], [1536, 864, "L"], [1680, 1050, "XL"]].map(([w, h, size]) => ({ code: `${w}${size}`, label: `${w}x${h}, text ${size}`, ctx: { viewport: { width: w, height: h } }, prefs: { size, compact: false, v: 2 }, screens: ["asset/7203.T", "asset/NVDA", "asset/GC%3DF"] })),
];
// what scrolls sideways by design on a phone: the statements under their fixed line names, the wide phone tables, and
// MARKETS' row of σ cards (the designer's I-6 note: one row that moves sideways with snap, the third card cut at the edge)
const SIDEWAYS_OK = [".finbox", ".mp-xs", ".mp-sgrow"];
// where the statements are walked: the two phones above and the designer's two wider ones (the verdict on D-03), and a
// computer whose statements are wider than their panel today: 1100x800 at text XL, a zoom of 1.35, where a period's
// edge falls between screen pixels unless the widths are worked out in them
// a size by its code (the proofs below and the walks name the phones; the list above grows)
const SIZE = (code) => SIZES.find((s) => s.code === code);
const FIN_WALKS = [...[SIZE("P1"), SIZE("P2"), { code: "PX7", label: "Pixel 7", ctx: { ...devices["Pixel 7"] }, phone: true }, { code: "PM", label: "iPhone 14 Pro Max", ctx: { ...devices["iPhone 14 Pro Max"] }, phone: true }].map((s) => ({ ...s, syms: ["7203.T", "NVDA"] })),
  { code: "CX", label: "1100x800, text XL", ctx: { viewport: { width: 1100, height: 800 } }, prefs: { size: "XL", compact: false, v: 2 }, syms: ["7203.T"] }];
// tap targets the designer measured as really under 44 px (plan review, I-22 "What is really under 44 px"), each with
// the increment that brings it to 44; a target not on this list fails
const KNOWN_TAPS = [
  { sel: ".star", why: "the star, 40 x 40 (44 x 44 in I-22)" },
  { sel: ".nw-tk button", why: "a headline's company buttons, 32 px (I-22 gives them a 44-px reach)" },
  { sel: ".mp-legacy .lnk", why: "a name in the phone's short-interest tables (I-22 makes the row the tap)" },
  { sel: ".tleaf", why: "a heat-map tile (the heat map leaves the phone once the owner agrees, I-22)" },
  { sel: ".mp-moves .s a", why: "a big move's source link, 24 px (I-3)" },
];

/** In the page: what is cut, hidden or too small (see the head of this file). Rects are screen px, client* layout px.
 *  With `opt.occlusion`, only the paint-over probe of the figures now inside the window (see `occlusion` below). */
function MEASURE(opt) {
  // a figure is its digits and the unit written after them: "-4.8bp" cut to "-4.8", "4.859%" to "4.859" is a cut figure
  const RUN = /\d[\d,.:]*(?:%|bp|pp|σ|×|tn|bn|x(?![A-Za-z])|m(?![A-Za-z])|k(?![A-Za-z]))?/g;
  const shown = (el) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && el.getBoundingClientRect().width > 0.5;
  const where = (el) => {
    let s = el.tagName.toLowerCase(); if (el.id) s += "#" + el.id;
    if (typeof el.className === "string" && el.className.trim()) s += "." + el.className.trim().split(/\s+/).slice(0, 3).join(".");
    const pn = el.closest(".panel, .mp-sec, .mtile, #topbar");
    const t = pn ? ((pn.matches(".panel") ? pn.querySelector(":scope > .phead .t") : pn.matches(".mp-sec") ? pn.querySelector(":scope > h2 > span") : pn.matches(".mtile") ? pn.querySelector(".lbtxt") : null) ?? pn).textContent.trim().replace(/\s+/g, " ").slice(0, 32) : "";
    return s + (t ? ` @[${t}]` : "");
  };
  const clips = (v) => v === "hidden" || v === "clip", scrolls = (v) => v === "auto" || v === "scroll";
  if (opt.occlusion) {
    // Each figure fully inside the window is hit-tested near both ends and in the middle. The figure's own element (or
    // what it holds) must be what a pointer meets there. Another element met instead paints over it, unless that
    // element is fixed or sticky (the header, a sticky column over scrolled content, by design) or is a drop-down's
    // transparent <select> over its own label. The figure's own ancestor met instead means its box is not there
    // (clip-path), unless something between does not take the pointer. A figure cut or scrolled away inside a box
    // that hides or scrolls its overflow is the rest of MEASURE's business.
    const pinned = (el) => { for (let a = el; a && a !== document.body; a = a.parentElement) { const p = getComputedStyle(a).position; if (p === "fixed" || p === "sticky") return true; } return false; };
    const covered = []; let probed = 0;
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      RUN.lastIndex = 0; if (!RUN.test(n.data)) continue;
      const pe = n.parentElement; if (!pe) continue;
      const pr = pe.getBoundingClientRect(); if (pr.bottom < 0 || pr.top > innerHeight || pr.right < 0 || pr.left > innerWidth) continue;
      if (!shown(pe) || pinned(pe)) continue;
      const boxes = []; for (let a = pe; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowX !== "visible" || cs.overflowY !== "visible") boxes.push(a.getBoundingClientRect()); }
      RUN.lastIndex = 0; let m, hit = null;
      while (!hit && (m = RUN.exec(n.data))) {
        const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        for (const q of rg.getClientRects()) {
          if (q.width < 2 || q.height < 2 || q.top < 0 || q.bottom > innerHeight || q.left < 0 || q.right > innerWidth) continue;
          if (boxes.some((r) => q.left < r.left - 0.5 || q.right > r.right + 0.5 || q.top < r.top - 0.5 || q.bottom > r.bottom + 0.5)) continue;
          probed++;
          for (const fx of [0.12, 0.5, 0.88]) {
            const h = document.elementFromPoint(q.left + q.width * fx, q.top + q.height / 2);
            if (!h || h === pe || pe.contains(h)) continue;
            if (h.contains(pe)) {
              let free = false; for (let a = pe; a && a !== h; a = a.parentElement) if (getComputedStyle(a).pointerEvents === "none") { free = true; break; }
              if (free) continue;
              let cp = null; for (let a = pe; a && !cp; a = a.parentElement) if (getComputedStyle(a).clipPath !== "none") cp = a;
              if (cp) { hit = { how: "clipped by clip-path", by: where(cp) }; break; }
              continue;
            }
            if (pinned(h) || (h.tagName === "SELECT" && h.closest(".pick")?.contains(pe))) continue;
            hit = { how: "painted over", by: where(h) }; break;
          }
          if (hit) break;
        }
      }
      if (hit) covered.push({ el: where(pe), figure: m[0], ...hit, text: (pe.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60) });
    }
    return { covered, probed };
  }
  const out = { ox: document.documentElement.scrollWidth - document.documentElement.clientWidth, scrollX: [], clipped: [], canvasCut: [], taps: [], figures: 0, hiding: 0, axes: 0, targets: 0 };
  const tw0 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw0.nextNode(); n; n = tw0.nextNode()) { RUN.lastIndex = 0; if (RUN.test(n.data) && n.parentElement && shown(n.parentElement)) out.figures++; }
  const all = [...document.querySelectorAll("body *")], flagged = new Set(), cv = document.createElement("canvas").getContext("2d");
  for (const el of all) {
    if (el instanceof SVGElement) continue;
    const ovx = el.scrollWidth > el.clientWidth + 1, ovy = el.scrollHeight > el.clientHeight + 1;
    if (!ovx && !ovy) continue;
    const cs = getComputedStyle(el);
    if (!shown(el)) continue;
    if (ovx && scrolls(cs.overflowX)) out.scrollX.push({ el: where(el), cw: el.clientWidth, sw: el.scrollWidth, ok: opt.sidewaysOk.some((s) => el.matches(s)) });
    const cx = ovx && clips(cs.overflowX), cy = ovy && clips(cs.overflowY);
    if (!cx && !cy) continue;
    out.hiding++;
    const r = el.getBoundingClientRect(), k = el.offsetWidth ? r.width / el.offsetWidth : 1;
    const box = { l: r.left + el.clientLeft * k, t: r.top + el.clientTop * k, r: r.left + (el.clientLeft + el.clientWidth) * k, b: r.top + (el.clientTop + el.clientHeight) * k };
    let ell = 0; if (cs.textOverflow === "ellipsis" && cx) { cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; ell = cv.measureText("…").width * k; }
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      RUN.lastIndex = 0; if (!RUN.test(n.data)) continue;
      const pe = n.parentElement; if (!pe || flagged.has(pe) || !shown(pe)) continue;
      // the boxes between this one and the text that scroll: a figure outside one of them is scrolled away inside
      // it, so it is reached by scrolling, not cut (a box between that only clips does not excuse anything)
      const scrollers = []; for (let a = pe; a && a !== el; a = a.parentElement) { const s = getComputedStyle(a); if (scrolls(s.overflowX) || scrolls(s.overflowY)) scrollers.push({ r: a.getBoundingClientRect(), x: scrolls(s.overflowX), y: scrolls(s.overflowY) }); }
      RUN.lastIndex = 0; let m, hit = null;
      while (!hit && (m = RUN.exec(n.data))) {
        const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        for (const q of rg.getClientRects()) {
          if (q.width < 0.5 || q.height < 0.5) continue;
          if (scrollers.some((s) => (s.x && (q.right > s.r.right + 0.5 || q.left < s.r.left - 0.5)) || (s.y && (q.bottom > s.r.bottom + 0.5 || q.top < s.r.top - 0.5)))) continue;
          const side = cx && (q.right > box.r - ell + 0.5 || q.left < box.l - 0.5);
          const inY = Math.min(q.bottom, box.b) - Math.max(q.top, box.t), foot = cy && inY < q.height * 0.7;
          if (side || foot) { hit = { run: m[0], how: side ? (ell ? "behind an ellipsis" : "cut at the side") : "cut at the top or foot" }; break; }
        }
      }
      if (hit) { flagged.add(pe); out.clipped.push({ el: where(pe), how: hit.how, figure: hit.run, text: (pe.textContent || n.data).trim().replace(/\s+/g, " ").slice(0, 80) }); }
    }
  }
  for (const u of document.querySelectorAll(".uplot")) {
    if (!shown(u)) continue;
    const c = u.querySelector("canvas"); if (!c || !c.width || !c.clientWidth) continue;
    const k = c.width / c.clientWidth, g = c.getContext("2d", { willReadFrequently: true });
    for (const a of u.querySelectorAll(".u-axis")) {
      const L = parseFloat(a.style.left) || 0, W = parseFloat(a.style.width) || 0;
      if (!(L === 0 && W > 0 && W < c.clientWidth / 2)) continue;   // a y-axis at the chart's left
      out.axes++;
      const ink = (x, y, w, h) => { if (w < 1 || h < 1) return false; const d = g.getImageData(x, y, w, h).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 80 && (d[i] + d[i + 1] + d[i + 2]) / 3 > 90) return true; return false; };
      const band = Math.max(1, Math.round((W - 12) * k)), px = Math.max(1, Math.round(k)), edges = [];
      if (ink(0, 0, px, c.height)) edges.push("left");
      if (ink(0, 0, band, px)) edges.push("top");
      if (ink(0, c.height - px, band, px)) edges.push("foot");
      if (edges.length) out.canvasCut.push({ el: where(u), edges });
    }
  }
  if (opt.phone) {
    const TAP = "a[href], button, select, input:not([type=hidden]), textarea, summary, [role=button], [role=link], [tabindex]:not([tabindex='-1'])";
    const cand = new Set(document.querySelectorAll(TAP));
    for (const el of all) { if (cand.has(el) || el instanceof SVGElement) continue; if (getComputedStyle(el).cursor !== "pointer") continue; const p = el.parentElement; if (p && getComputedStyle(p).cursor === "pointer") continue; cand.add(el); }
    // what takes a tap need not be seen: a drop-down's <select> is transparent over its frame
    const tappable = (el) => el.checkVisibility({ checkVisibilityCSS: true }) && el.getBoundingClientRect().width > 0.5 && getComputedStyle(el).pointerEvents !== "none";
    for (const el of cand) {
      if (!tappable(el) || el.matches("label.pick, .pick *:not(select), option")) continue;   // a drop-down's tap is taken by its <select>
      out.targets++;
      const r = el.getBoundingClientRect(), z = el.offsetWidth ? r.width / el.offsetWidth : 1; let L = r.left, T = r.top, R = r.right, B = r.bottom;
      for (const ps of ["::before", "::after"]) {   // a pseudo-element laid over the element widens what takes the tap
        const s = getComputedStyle(el, ps);
        if (!s.content || s.content === "none" || s.content === "normal" || s.position !== "absolute" || s.pointerEvents === "none" || s.display === "none") continue;
        // it is placed against the element when the element is positioned, otherwise against its nearest positioned
        // ancestor (a statements header's link fills its whole header cell this way: I-3, 20 Nov 2026)
        let cb = el; if (getComputedStyle(el).position === "static") { cb = el.parentElement; while (cb && cb !== document.body && getComputedStyle(cb).position === "static") cb = cb.parentElement; }
        const c = (cb || el).getBoundingClientRect();
        const px = (v) => (v && v !== "auto" ? parseFloat(v) : null), t = px(s.top), b = px(s.bottom), l = px(s.left), rr = px(s.right);
        if (t != null && b != null) { T = Math.min(T, c.top + t * z); B = Math.max(B, c.bottom - b * z); }
        if (l != null && rr != null) { L = Math.min(L, c.left + l * z); R = Math.max(R, c.right - rr * z); }
      }
      const w = R - L, h = B - T;
      if (w >= 43.5 && h >= 43.5) continue;
      const pt = el.parentElement, own = (el.textContent || "").trim(), around = pt ? (pt.textContent || "").trim() : "";
      if (el.matches("a, .lnk") && getComputedStyle(el).display === "inline" && around.length > own.length + 3 && !/flex|grid/.test(pt ? getComputedStyle(pt).display : "")) continue;   // a link inside a sentence (the designer's D-19)
      out.taps.push({ el: where(el), w: Math.round(w), h: Math.round(h), text: own.replace(/\s+/g, " ").slice(0, 40), known: opt.known.findIndex((k) => el.matches(k)) });
    }
  }
  return out;
}

// the screen settled: fonts in, every chart drawn (none still "loading…"), and the page's size unchanged twice running
async function settle(p) {
  await p.waitForFunction(() => document.fonts.status === "loaded" && ![...document.querySelectorAll(".chartbox.empty")].some((e) => /loading/.test(e.textContent || "")), null, { timeout: 15000 }).catch(() => undefined);
  let last = "";
  for (let i = 0; i < 20; i++) {
    const now = await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res(`${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight}|${document.querySelectorAll(".uplot").length}`)))));
    if (now === last) return; last = now; await p.waitForTimeout(150);
  }
}
const measure = (p, phone) => p.evaluate(MEASURE, { phone, sidewaysOk: SIDEWAYS_OK, known: KNOWN_TAPS.map((k) => k.sel) });
/** The paint-over probe over the whole page: the window is moved down 60% of its height at a time, so every figure is
 *  wholly inside it at least once, and each figure is reported once. */
async function occlusion(p) {
  const found = new Map(); let probed = 0;
  for (let y = 0, i = 0; i < 80; i++) {
    const at = await p.evaluate((y) => new Promise((res) => { scrollTo(0, y); requestAnimationFrame(() => requestAnimationFrame(() => res({ y: scrollY, vh: innerHeight, h: document.documentElement.scrollHeight }))); }), y);
    const m = await p.evaluate(MEASURE, { occlusion: true });
    probed += m.probed; for (const c of m.covered) { const k = `${c.el}|${c.figure}|${c.by}`; if (!found.has(k)) found.set(k, c); }
    if (at.y + at.vh >= at.h - 1) break;
    y = at.y + Math.max(200, Math.round(at.vh * 0.6));
  }
  await p.evaluate(() => scrollTo(0, 0));
  return { covered: [...found.values()], probed };
}
const problems = (m, phone, oc) => ({ ox: m.ox > 1 ? m.ox : 0, cut: m.clipped, canvas: m.canvasCut, sideways: m.scrollX.filter((s) => !(phone && s.ok)), covered: oc ? oc.covered : [] });
const clean = (x) => !x.ox && !x.cut.length && !x.canvas.length && !x.sideways.length && !x.covered.length;
const open = async (b, s) => {
  const ctx = await b.newContext(s.ctx);
  // every chart asks for its line at once, as if scrolled into view, so each one is measured drawn
  // GUARD_CLOCK (an ISO time) sets the local copy's clock (om_mock_now, lib/mockclock.ts): layout-guard-closed runs the
  // guard on a weekend, when every line that says CLOSED carries its longest "opens …" (21 Nov 2026)
  await ctx.addInitScript(([pr, at]) => { try { if (pr) localStorage.setItem("om_prefs", JSON.stringify(pr)); if (at) localStorage.setItem("om_mock_now", at); } catch {} try { window.IntersectionObserver = undefined; } catch {} }, [s.prefs || null, process.env.GUARD_CLOCK || null]);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); return { ctx, p, errs };
};

/** In the page: the statements box now. A period drawn in part beside the line names or at the box's right edge
 *  (by more than half a pixel), the periods shown whole, and whether "‹ earlier years" is offered. */
function FINSTATE() {
  const bx = document.querySelector(".finbox"); if (!bx) return null;
  const nr = bx.querySelector("thead th.l").getBoundingClientRect(), br = bx.getBoundingClientRect(), L = nr.right, R = br.right - parseFloat(getComputedStyle(bx).borderRightWidth);
  const cols = [...bx.querySelectorAll("thead th:not(.l)")].map((th) => { const r = th.getBoundingClientRect(); return { t: th.textContent, l: r.left, r: r.right }; });
  const btn = bx.querySelector(".finprev");
  return { left: Math.round(bx.scrollLeft), over: bx.scrollWidth > bx.clientWidth + 1,
    part: cols.filter((c) => (c.l < L - 0.5 && c.r > L + 0.5) || (c.l < R - 0.5 && c.r > R + 0.5)).map((c) => (c.l < L - 0.5 ? `${c.t}: ${Math.round(c.r - L)}px beside the names` : `${c.t}: ${Math.round(R - c.l)}px at the right edge`)),
    shown: cols.filter((c) => c.l >= L - 0.5 && c.r <= R + 0.5).map((c) => c.t), last: cols.length ? cols[cols.length - 1].t : null, back: !!btn && getComputedStyle(btn).visibility !== "hidden" };
}
// the box at rest: the same place for eight drawn frames running (a snap or a smooth scroll takes a moment; each drawn
// frame shows where the scroll is, so nothing here is timed against the machine's speed)
const finRest = (p) => p.evaluate(() => new Promise((res) => { const bx = document.querySelector(".finbox"); let last = NaN, same = 0; const t0 = performance.now();
  const tick = () => { const v = bx.scrollLeft; if (v === last) same++; else { same = 0; last = v; } if ((same >= 8 && performance.now() - t0 >= 200) || performance.now() - t0 > 8000) return res(v); requestAnimationFrame(tick); };
  requestAnimationFrame(tick); }));
/** The statements walked as a reader moves them (the designer's verdict on D-03): where they rest, each press of
 *  "‹ earlier years" to the start, a swipe of 40 px on and back from there, then from the latest periods a swipe of
 *  40 px back and on. A swipe is the scroll a finger leaves (40 px), after which the box snaps where it will. */
async function walkFin(p) {
  const states = [], at = async (what) => { await finRest(p); const s = await p.evaluate(FINSTATE); states.push({ what, ...s }); return s; };
  const swipe = (dx) => p.evaluate((d) => document.querySelector(".finbox").scrollBy({ left: d, behavior: "instant" }), dx);
  await p.evaluate(() => { const t = document.querySelector(".finbox thead").getBoundingClientRect(); window.scrollTo(0, scrollY + t.top - innerHeight / 2); });
  const rest = await at("at rest");
  for (let i = 1; i <= 12 && states[states.length - 1].back; i++) { await p.evaluate(() => document.querySelector(".finprev").click()); await at(`press ${i}`); }
  await swipe(40); await at("swipe on from the start"); await swipe(-40); await at("swipe back");
  await p.evaluate(() => { const bx = document.querySelector(".finbox"); bx.scrollTo({ left: bx.scrollWidth, behavior: "instant" }); }); await at("at the latest again");
  await swipe(-40); await at("swipe back from the latest"); await swipe(40); await at("swipe on");
  return { rest, states, bad: states.filter((s) => s.part.length), presses: states.filter((s) => /^press/.test(s.what)).length, places: new Set(states.map((s) => s.left)).size };
}
const span = (s) => (s.shown.length ? `${s.shown[0]}–${s.shown[s.shown.length - 1]}` : "none");

(async () => { const b = await chromium.launch();
  const knownSeen = new Map();
  if (PART === 1) for (const s of SIZES) {
    // a size kept for some screens (D-51's windows: a stock's page) is left out of a run of other screens
    const screens = (s.screens ? SCREENS.filter((h) => s.screens.includes(h)) : SCREENS).filter((h) => !(s.skip ?? []).includes(h));
    if (!screens.length) continue;
    console.log(`\n[${s.code} ${s.label}${s.phone ? ", the phone layout" : ", the scrolling layout"}]`);
    const { ctx, p, errs } = await open(b, s);
    for (const h of screens) {
      await p.goto(MOCK + "#" + h, { waitUntil: "networkidle" }); await settle(p);
      if (EXPECT?.[h]) { const seen = await p.evaluate((sel) => ({ on: !!document.querySelector(sel), bad: (document.body.innerText.match(/No such paper portfolio|could not be read|COULD NOT BE DRAWN|loading…/i) ?? [null])[0] }), EXPECT[h]);
        ck(`#${h}: the screen measured is the one named (${EXPECT[h]} drawn: ${seen.on}${seen.bad ? `; "${seen.bad}" on screen` : ""})`, seen.on && !seen.bad, seen); }
      const m = await measure(p, !!s.phone), oc = await occlusion(p), x = problems(m, !!s.phone, oc);
      const allowed = m.scrollX.filter((q) => s.phone && q.ok).map((q) => q.el.replace(/ @.*/, ""));
      ck(`#${h}: no figure cut, unit and all (${m.figures} texts with figures, ${m.hiding} boxes that hide what overflows them), none painted over or clipped (${oc.probed} probed in view), no chart label cut (${m.axes} axes), nothing sideways${allowed.length ? ` but ${[...new Set(allowed)].join(", ")}, by design` : ""}`, clean(x), x);
      if (s.phone) {
        const unknown = m.taps.filter((t) => t.known < 0);
        for (const t of m.taps.filter((q) => q.known >= 0)) knownSeen.set(t.known, (knownSeen.get(t.known) ?? 0) + 1);
        ck(`#${h}: every one of ${m.targets} tap targets is 44 x 44 px or more, measured on what takes the tap${m.taps.length - unknown.length ? ` (${m.taps.length - unknown.length} on the designer's list, below)` : ""}`, unknown.length === 0, unknown.slice(0, 12));
      }
    }
    // The alert list behind the header's line, opened once at each size (the designer's D-63, 21 Nov 2026: on a phone
    // every line was cut at the box's edge, on a computer the kind and the figure lay outside the box, and at the
    // larger text sizes the box reached past the window). The guard's own measure with the list open, and the box
    // inside the window. In the guard's own run only: a run of other screens (GUARD_SCREENS) leaves it out.
    if (!ONLY) {
      await p.goto(MOCK + "#market", { waitUntil: "networkidle" }); await settle(p);
      await p.locator("#alerts .alrt").click(); await p.waitForSelector(".aldrop [data-kind]"); await settle(p);
      const m = await measure(p, !!s.phone), x = problems(m, !!s.phone, null);
      const box = await p.evaluate(() => { const d = document.querySelector(".aldrop"), r = d.getBoundingClientRect(), W = document.documentElement.clientWidth; return { n: d.querySelectorAll("[data-kind]").length, sx: d.scrollWidth - d.clientWidth, left: Math.round(r.left), right: Math.round(r.right), W, out: [...d.querySelectorAll(".al-t,.al-msg,.al-kind,.al-fig,.al-note,.alnote")].filter((c) => { const q = c.getBoundingClientRect(); return q.width > 0 && (q.left < r.left - 0.5 || q.right > r.right + 0.5); }).length }; });
      ck(`the alert list, open (${box.n} alerts): no figure cut, nothing sideways, the box inside the window (${box.left}–${box.right} of ${box.W}) and every row's time, message, kind and figure inside the box`, clean(x) && box.n > 0 && box.sx <= 1 && box.left >= 0 && box.right <= box.W + 0.5 && box.out === 0, { ...x, box });
      if (s.phone) { const unknown = m.taps.filter((t) => t.known < 0); ck(`the alert list, open: every tap target is 44 x 44 px or more (${m.targets} measured)`, unknown.length === 0, unknown.slice(0, 12)); }
    }
    ck("no page errors", errs.length === 0, errs); await ctx.close();
  }
  if (PART === 1) { console.log("\n  known, under 44 px until the increment named (the designer's plan review, I-22):");
    for (const [i, n] of [...knownSeen.entries()].sort((a, c) => a[0] - c[0])) console.log(`    · ${KNOWN_TAPS[i].why}: ${n} seen`); }
  if (ONLY) { await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); }

  // IDX-2σb (11 Dec 2026; C/idx-workorder.md §6.3, slice 9): EQUITIES' MOVERS and SCREENER take a sixth column, 1D σ,
  // where the server sends each member's 1D in σ. MOVERS draws it only where a list has room for the widest figures the
  // lists see in both letter placements (the re-check's I2br-W2 and the orchestrator's decision, 11 Dec 2026: tokens.css,
  // `table.mvT.eqmv.sg`, by the list's own width, a container query): there its room comes from LAST, 1D and 1W, never
  // from NAME or SECTOR; below it the list is live's, its widths and no column. Each place says which it expects (its
  // fourth item; sim/logic.test.ts [S9] holds each to the stylesheet's rule by arithmetic). Where it expects the column,
  // the page with the widest figures (`om_mock_wide` = "1", lib/mock.ts: a price of 1,234,567, a 1D of ±29.9%, a 1W of
  // +123.4%, a 1D σ of ±12.3σ on the thirty movers) is measured against the same page, with the same figures, for an
  // answer without it (`om_mock_sigma` = "0", a server from before; I2b-W1): no figure past its own cell's side that was
  // not past it without the column, and no 1D σ past its side at all; NAME and SECTOR at their shares; every name and
  // every sector whole without it whole with it, the sector column where it was; MOVERS' head as tall as before and as
  // many whole rows in view; SCREENER's box scrolling sideways only where it did without the column. Where it expects
  // none, the one page (with the σ fields) must draw no 1D σ, with live's widths, and no figure past its cell's side:
  // it fails if the column is drawn there. The room left in each column is printed (CSS px, the least over the thirty
  // rows; negative where a figure runs into its cell's padding). The places: the scrolling layout at AUTO (1440x900,
  // 1280x720, and 1179x540, a list just above the threshold at zoom 0.9), at text S just above the threshold (1112x800:
  // the size at which GitHub's letters take most room, 7.06 CSS px), at text L at 1440x900, 1366x768 and text M at
  // 1280x720 (lists of 596, 564 and 610 CSS px, under the threshold: no column), at text XL (1440x900, narrow lists, SECTOR
  // left out), and the one-screen layout (COMPACT) at 1440x900, at the least window that draws it (1179x540) and at
  // 2560x1080 (its lists wide, SECTOR shown); the guard says each is drawn as that layout (body.term, I2b-W1). Two places
  // were left out when the threshold came in, so that the block loads no more pages than before (19, from 20): text S at
  // 1440x900 (lists of 817 CSS px, far above it; the text S place above is the tight one) and COMPACT 1920x1080 (the
  // one-screen layout of 1440x900 at zoom 4/3: the same 463-px lists, the same letters in both placements); COMPACT
  // 1280x720 (zoom 0.9, as COMPACT 1179x540, whose lists are narrower) gave its place to 2560x1080.
  if (PART === 2) console.log("\n[IDX-2σb: EQUITIES' MOVERS with the 1D σ column only where a list has room for the widest figures, against the same page without it; live's widths where it has not]");
  if (PART === 2) {
    const ROOM = () => {
      const z = parseFloat(getComputedStyle(document.body).zoom) || 1, R = (e) => e.getBoundingClientRect();
      const ink = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); const rs = [...rg.getClientRects()].filter((q) => q.width > 0.5); return rs.length ? { l: Math.min(...rs.map((q) => q.left)), r: Math.max(...rs.map((q) => q.right)) } : null; };
      const clipOf = (el) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowY !== "visible") return R(a); } return { top: 0, bottom: innerHeight }; };
      const mv = document.querySelector('.panel[data-k="eq-movers"]'), sc = document.querySelector('.panel[data-k="eq-screener"]');
      const out = { term: document.body.classList.contains("term"), spill: [], names: {}, sectors: {}, secShown: false, headH: Math.round((R(mv.querySelector(":scope > .phead")).height / z) * 10) / 10, wholeRows: 0, listW: [], spare: {}, scSide: 0, shares: [], sgW: 0 };
      const note = (col, td, text) => { const pad = parseFloat(getComputedStyle(td).paddingLeft) + parseFloat(getComputedStyle(td).paddingRight), s = Math.round(((R(td).width - pad * z - (text.r - text.l)) / z) * 10) / 10; out.spare[col] = Math.min(out.spare[col] ?? 1e9, s); };
      for (const t of mv.querySelectorAll("table.eqmv")) {
        out.listW.push(Math.round(R(t).width / z));
        // each drawn column's share of its list, in per cent of the table's width (the first list's)
        if (!out.shares.length) out.shares = [...t.querySelectorAll("thead th")].filter((th) => R(th).width > 0).map((th) => [th.innerText.trim(), Math.round((R(th).width / R(t).width) * 10000) / 100]);
        out.sgW = Math.max(out.sgW, ...[...t.querySelectorAll(".c-sg")].map((e) => R(e).width));
        const heads = [...t.querySelectorAll("thead th")].map((th) => th.innerText.trim()), clip = clipOf(t);
        for (const tr of t.querySelectorAll("tbody tr")) {
          const sym = tr.children[0].title.match(/\(([^()]+)\)$/)?.[1] ?? "?", rr = R(tr);
          if (rr.top >= clip.top - 0.5 && rr.bottom <= clip.bottom + 0.5) out.wholeRows++;
          [...tr.children].forEach((td, i) => {
            if (R(td).width < 0.5) return;
            const col = heads[i], text = ink(td);
            if (td.classList.contains("c-nm")) out.names[sym] = td.scrollWidth <= td.clientWidth + 1;
            else if (td.classList.contains("c-sec")) { out.secShown = true; out.sectors[sym] = td.scrollWidth <= td.clientWidth + 1; }
            else if (text) { note(col, td, text); if (text.r > R(td).right + 0.5 || text.l < R(td).left - 0.5) out.spill.push(`MOVERS ${sym} ${col}`); }
          });
        }
      }
      const st = sc.querySelector("table.secT"), box = st.parentElement, sh = [...st.querySelectorAll("thead th")].map((th) => th.innerText.trim().replace(/ [▲▼]$/, ""));
      out.scSide = Math.max(0, box.scrollWidth - box.clientWidth);
      for (const tr of st.querySelectorAll("tbody tr")) { const sym = tr.children[0].querySelector("b.lnk")?.textContent ?? "?";
        [...tr.children].forEach((td, i) => { if (!td.classList.contains("num")) return; const text = ink(td); if (text && (text.r > R(td).right + 0.5 || text.l < R(td).left - 0.5)) out.spill.push(`SCREENER ${sym} ${sh[i]}`); }); }
      return out;
    };
    // [label, [width, height], prefs, whether the 1D σ column is drawn there]
    const PLACES = [
      ["C1 1440x900", [1440, 900], { size: "AUTO", compact: false, v: 2 }, true],
      ["C2 1280x720", [1280, 720], { size: "AUTO", compact: false, v: 2 }, true],
      ["1179x540 at AUTO, a list just above the threshold at zoom 0.9", [1179, 540], { size: "AUTO", compact: false, v: 2 }, true],
      ["1112x800, text S, a list just above the threshold", [1112, 800], { size: "S", compact: false, v: 2 }, true],
      ["1440x900, text L", [1440, 900], { size: "L", compact: false, v: 2 }, false],
      ["1366x768, text L", [1366, 768], { size: "L", compact: false, v: 2 }, false],
      ["1280x720, text M", [1280, 720], { size: "M", compact: false, v: 2 }, false],
      ["1440x900, text XL", [1440, 900], { size: "XL", compact: false, v: 2 }, true],
      ["COMPACT 1440x900", [1440, 900], { size: "AUTO", compact: true, v: 2 }, true],
      ["COMPACT 1179x540, the least one-screen window", [1179, 540], { size: "AUTO", compact: true, v: 2 }, true],
      ["COMPACT 2560x1080, the one-screen layout's wide lists", [2560, 1080], { size: "AUTO", compact: true, v: 2 }, true],
    ];
    const LIVE = [["NAME", 40], ["SECTOR", 26], ["LAST", 13], ["1D", 10.5], ["1W", 10.5]];
    const shareOk = (got, want, w) => got.length === want.length && got.every(([h, s], i) => h === want[i][0] && Math.abs((s - want[i][1]) * w / 100) <= 0.5);
    const room = (x) => Object.entries(x.spare).map(([k, v]) => `${k} ${v}`).join(", ");
    for (const [label, [w, h], prefs, column] of PLACES) {
      const look = async (sigma) => {
        const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        await ctx.addInitScript(([pr, on]) => { try { localStorage.setItem("om_prefs", JSON.stringify(pr)); localStorage.setItem("om_mock_wide", "1"); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); if (on) localStorage.removeItem("om_mock_sigma"); else localStorage.setItem("om_mock_sigma", "0"); } catch {} }, [prefs, sigma]);
        const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
        try {
          await p.goto(MOCK + "#equities/kospi", { waitUntil: "networkidle" }); await p.waitForSelector('.panel[data-k="eq-screener"] table.secT tbody tr', { timeout: 20000 });
          await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p);
          return { ...(await p.evaluate(ROOM)), cols: await p.evaluate(() => [...document.querySelectorAll("table.eqmv")][0] ? [...document.querySelectorAll("table.eqmv")[0].querySelectorAll("thead th")].filter((th) => th.getBoundingClientRect().width > 0).map((th) => th.innerText.trim()) : []), errs };
        } finally { await ctx.close(); }
      };
      const layout = (x) => (x.term ? "the one-screen layout" : "the scrolling layout");
      if (!column) {
        // the list under the threshold: live's list, one page (with the σ fields in the answer)
        const a = await look(true), lw = a.listW[0] ?? 0;
        ck(`${label}: ${layout(a)}; MOVERS ${a.listW.join(" + ")} CSS px a list, under the threshold: no 1D σ column (${a.cols.join(" · ")}; the widest 1D σ cell ${Math.round(a.sgW)} px), live's widths (${a.shares.map(([k, v]) => `${k} ${v}%`).join(" · ")})`,
          a.term === prefs.compact && !a.cols.includes("1D σ") && a.sgW === 0 && shareOk(a.shares, LIVE, lw) && a.errs.length === 0, { term: a.term, cols: a.cols, sgW: a.sgW, shares: a.shares, errs: a.errs });
        ck(`${label}: no figure past its cell's side (${a.spill.length}); room left, CSS px: ${room(a)}`, a.spill.length === 0, a.spill.slice(0, 6));
        continue;
      }
      const a = await look(true), z0 = await look(false), lw = a.listW[0] ?? 0;
      const newSpill = a.spill.filter((x) => !z0.spill.includes(x) || /1D σ$/.test(x));
      const cutNames = Object.keys(z0.names).filter((s) => z0.names[s] && a.names[s] === false), cutSectors = Object.keys(z0.sectors).filter((s) => z0.sectors[s] && a.sectors[s] === false);
      // NAME and SECTOR keep their shares: 40% and 26% beside SECTOR; NAME 54.06% where the list leaves SECTOR out (40 of
      // the 74 its SECTOR leaves, as without the column); the shares sum to the whole list
      const share = (k) => a.shares.find(([x]) => x === k)?.[1] ?? null, sum = a.shares.reduce((s, [, v]) => s + v, 0);
      const keepShares = (a.secShown ? Math.abs(((share("NAME") ?? 0) - 40) * lw / 100) <= 0.5 && Math.abs(((share("SECTOR") ?? 0) - 26) * lw / 100) <= 0.5 : Math.abs(((share("NAME") ?? 0) - 54.06) * lw / 100) <= 0.5) && Math.abs((sum - 100) * lw / 100) <= 1;
      ck(`${label}: ${layout(a)}${prefs.compact ? ` (COMPACT; without the column: ${z0.term ? "one-screen" : "scrolling"})` : ""}; MOVERS ${a.listW.join(" + ")} CSS px a list (${a.cols.join(" · ")}: ${a.shares.map(([, v]) => `${v}%`).join(" · ")}); room left, CSS px: ${room(a)} (without 1D σ: ${room(z0)}); no figure past its cell's side that was not before (${newSpill.length}; ${z0.spill.length} without the column), no 1D σ past its side`, a.term === prefs.compact && z0.term === prefs.compact && a.cols.includes("1D σ") && !z0.cols.includes("1D σ") && keepShares && newSpill.length === 0 && a.errs.length === 0 && z0.errs.length === 0, { term: [a.term, z0.term], shares: a.shares, newSpill: newSpill.slice(0, 6), before: z0.spill.slice(0, 3), errs: [...a.errs, ...z0.errs] });
      ck(`${label}: every name and sector whole without the column whole with it (${Object.values(a.names).filter(Boolean).length} of ${Object.keys(a.names).length} names whole; ${cutNames.length} newly cut, ${cutSectors.length} sectors newly cut); SECTOR ${a.secShown ? "shown" : "left out"} as before`, cutNames.length === 0 && cutSectors.length === 0 && a.secShown === z0.secShown, { cutNames, cutSectors, sec: [a.secShown, z0.secShown] });
      ck(`${label}: MOVERS' head ${a.headH} px as before (${z0.headH}); ${a.wholeRows} whole rows in view (${z0.wholeRows} before); SCREENER's box ${a.scSide ? `scrolls ${a.scSide} px sideways (${z0.scSide} before)` : "does not scroll sideways"}`, Math.abs(a.headH - z0.headH) <= 0.5 && a.wholeRows >= z0.wholeRows && (z0.scSide > 1 || a.scSide <= 1), { a: { headH: a.headH, rows: a.wholeRows, side: a.scSide }, before: { headH: z0.headH, rows: z0.wholeRows, side: z0.scSide } });
    }
  }

  // IDX-3c (11 Dec 2026; C/idx-workorder.md §6.3, slice 10; the designer's W-10 rev 1): NASDAQ 100's MOVERS takes a last
  // column, Contrib. (each member's 1D times its share of the caps in Nasdaq's list, in pp), with its mark and unit in each
  // list's caption ("Top 15 by 1D · Contrib. in pp (E)"), and its head may end in the five largest's part. The column is
  // drawn only where a list has room for its head, "CONTRIB.", and every other column's widest figure in both letter
  // placements (W-10: "the width rule must count the head"; tokens.css `.mvwrap.cb`, a container query on the list's own
  // width, its room from LAST, 1D, 1W and 1D σ, never from NAME or SECTOR), and where the answer carries 1D σ only beside
  // it. Each place says which it expects with 1D σ in the answer and without it (a server of before, `om_mock_sigma` =
  // "0"; its fourth and fifth items; sim/logic.test.ts [S10] holds each to the stylesheet's rule by arithmetic). Where it
  // expects the column, the page with the widest figures (`om_mock_wide` = "1": contributions of ±10.00, and slice 9's
  // figures) and the head's part (`om_mock_ndx_close`, ^NDX booked at -12.34%) is measured against the same page for a
  // list whose rows carry no share (`om_mock_weight` = "none": rule S, the page as before): no figure or head past its
  // cell's side that was not before, none in Contrib. at all; NAME and SECTOR at their shares; every name and sector
  // whole without it whole with it; each caption on its one line; MOVERS' head as tall as before, the part drawn only
  // where the whole line with it stands on one line; as many whole rows in view. Where it expects none, the one page
  // draws no Contrib., no caption suffix, and no figure past its cell's side. The places: the scrolling layout at text S
  // just above the threshold with 1D σ (1386x800, lists of 785.3 CSS px by sim/logic.test.ts's arithmetic, 785.13 and
  // 785.15 as Chrome lays them out at zoom 0.85; at 1384x800 the arithmetic's 784.1 came out 783.95 and 783.97, under
  // the rule's 784, in PR #105's first run), text M at 1920x1080, text S at 1366x768 and AUTO
  // at 1440x900 (lists of 773.5 and 720: none with 1D σ, drawn without it), text XL at 1440x900 (narrow lists: drawn
  // without 1D σ only) and 1100x800 (neither); the one-screen layout (COMPACT) at 1920x1080 text S (736.1: just above), at
  // 1700x1000 text M (narrow lists of 549.8, drawn with 1D σ), at 2560x1080 and 1440x900 at AUTO (615.3 and 463.2: drawn
  // without 1D σ only).
  if (PART === 2) console.log("\n[IDX-3c: NASDAQ 100's MOVERS with Contrib. only where a list has room for its head and the widest figures, against the same page whose rows carry no share; the head's part on one line or not drawn]");
  if (PART === 2) {
    const ROOM = () => {
      const z = parseFloat(getComputedStyle(document.body).zoom) || 1, R = (e) => e.getBoundingClientRect();
      const ink = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); const rs = [...rg.getClientRects()].filter((q) => q.width > 0.5); return rs.length ? { l: Math.min(...rs.map((q) => q.left)), r: Math.max(...rs.map((q) => q.right)) } : null; };
      const clipOf = (el) => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (cs.overflowY !== "visible") return R(a); } return { top: 0, bottom: innerHeight }; };
      const mv = document.querySelector('.panel[data-k="eq-movers"]'), aux = mv.querySelector(":scope > .phead .aux"), long = aux?.querySelector(":scope > .src-long"), opt = mv.querySelector(".src-opt");
      const lineRects = (el) => { if (!el) return []; const rg = document.createRange(); rg.selectNodeContents(el); return [...rg.getClientRects()].filter((q) => q.width > 0 && q.height > 0); };
      const lr = lineRects(long), longShown = !!long && getComputedStyle(long).display !== "none";
      const out = { term: document.body.classList.contains("term"), spill: [], names: {}, sectors: {}, secShown: false, headH: Math.round((R(mv.querySelector(":scope > .phead")).height / z) * 10) / 10, wholeRows: 0, listW: [], spare: {}, shares: [], cols: [], caps: [], capH: [], cbCells: 0, cbCap: 0,
        part: !!opt && opt.getClientRects().length > 0, partIn: !!opt, oneLine: !longShown || !lr.length || Math.max(...lr.map((q) => q.top)) < Math.min(...lr.map((q) => q.bottom)) - 0.5, auxTip: aux?.title ?? "" };
      const note = (col, td, text) => { const pad = parseFloat(getComputedStyle(td).paddingLeft) + parseFloat(getComputedStyle(td).paddingRight), s = Math.round(((R(td).width - pad * z - (text.r - text.l)) / z) * 10) / 10; out.spare[col] = Math.min(out.spare[col] ?? 1e9, s); };
      for (const w of mv.querySelectorAll(".mvwrap")) { const c = w.querySelector(".minih"); out.caps.push(c.innerText.trim()); out.capH.push(Math.round((R(c).height / z) * 10) / 10); out.cbCap = Math.max(out.cbCap, ...[...c.querySelectorAll(".c-cbcap")].map((e) => R(e).width)); }
      for (const t of mv.querySelectorAll("table.eqmv")) {
        out.listW.push(Math.round(R(t).width / z));
        const ths = [...t.querySelectorAll("thead th")];
        if (!out.shares.length) { out.shares = ths.filter((th) => R(th).width > 0).map((th) => [th.innerText.trim(), Math.round((R(th).width / R(t).width) * 10000) / 100]); out.cols = out.shares.map(([h]) => h); }
        // a head past its cell's side: CONTRIB. is wider than its widest figure
        for (const th of ths) { if (R(th).width < 0.5) continue; const text = ink(th); if (text) { note(`${th.innerText.trim()} head`, th, text); if (text.r > R(th).right + 0.5 || text.l < R(th).left - 0.5) out.spill.push(`MOVERS head ${th.innerText.trim()}`); } }
        out.cbCells += [...t.querySelectorAll("td.c-cb")].filter((e) => R(e).width > 0).length;
        const heads = ths.map((th) => th.innerText.trim()), clip = clipOf(t);
        for (const tr of t.querySelectorAll("tbody tr")) {
          const sym = tr.children[0].title.match(/\(([^()]+)\)$/)?.[1] ?? "?", rr = R(tr);
          if (rr.top >= clip.top - 0.5 && rr.bottom <= clip.bottom + 0.5) out.wholeRows++;
          [...tr.children].forEach((td, i) => {
            if (R(td).width < 0.5) return;
            const col = heads[i], text = ink(td);
            if (td.classList.contains("c-nm")) out.names[sym] = td.scrollWidth <= td.clientWidth + 1;
            else if (td.classList.contains("c-sec")) { out.secShown = true; out.sectors[sym] = td.scrollWidth <= td.clientWidth + 1; }
            else if (text) { note(col, td, text); if (text.r > R(td).right + 0.5 || text.l < R(td).left - 0.5) out.spill.push(`MOVERS ${sym} ${col}`); }
          });
        }
      }
      return out;
    };
    // [label, [width, height], prefs, Contrib. drawn with 1D σ in the answer, drawn without it]
    const PLACES = [
      ["1386x800, text S, a list just above the threshold with 1D σ", [1386, 800], { size: "S", compact: false, v: 2 }, true, true],
      ["1920x1080, text M", [1920, 1080], { size: "M", compact: false, v: 2 }, true, true],
      ["1366x768, text S", [1366, 768], { size: "S", compact: false, v: 2 }, false, true],
      ["C1 1440x900", [1440, 900], { size: "AUTO", compact: false, v: 2 }, false, true],
      ["1440x900, text XL", [1440, 900], { size: "XL", compact: false, v: 2 }, false, true],
      ["1100x800, text XL", [1100, 800], { size: "XL", compact: false, v: 2 }, false, false],
      ["COMPACT 1920x1080, text S, a list just above the threshold with 1D σ", [1920, 1080], { size: "S", compact: true, v: 2 }, true, true],
      ["COMPACT 1700x1000, text M, narrow lists", [1700, 1000], { size: "M", compact: true, v: 2 }, true, true],
      ["COMPACT 2560x1080", [2560, 1080], { size: "AUTO", compact: true, v: 2 }, false, true],
      ["COMPACT 1440x900", [1440, 900], { size: "AUTO", compact: true, v: 2 }, false, true],
    ];
    const CAPS = ["TOP 15 BY 1D", "BOTTOM 15 BY 1D"], SUFFIX = " · CONTRIB. IN PP (E)";
    const room = (x) => Object.entries(x.spare).map(([k, v]) => `${k} ${v}`).join(", ");
    for (const [label, [w, h], prefs, withSg, withoutSg] of PLACES) {
      const look = async (sigma, weights) => {
        const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        await ctx.addInitScript(([pr, sg, wt]) => { try { localStorage.setItem("om_prefs", JSON.stringify(pr)); localStorage.setItem("om_idx", "1"); localStorage.setItem("om_mock_wide", "1"); localStorage.setItem("om_mock_ndx_close", JSON.stringify({ pct: -12.34 })); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); if (sg) localStorage.removeItem("om_mock_sigma"); else localStorage.setItem("om_mock_sigma", "0"); if (wt) localStorage.removeItem("om_mock_weight"); else localStorage.setItem("om_mock_weight", "none"); } catch {} }, [prefs, sigma, weights]);
        const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
        try {
          await p.goto(MOCK + "#equities/ndx", { waitUntil: "networkidle" }); await p.waitForSelector('.panel[data-k="eq-screener"] table.secT tbody tr', { timeout: 20000 });
          await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p);
          return { ...(await p.evaluate(ROOM)), page: await p.evaluate(() => document.querySelector(".panel[data-k=\"eq-index\"] .phead .t")?.textContent ?? ""), errs };
        } finally { await ctx.close(); }
      };
      const layout = (x) => (x.term ? "the one-screen layout" : "the scrolling layout");
      const none = (a, sg) => a.page === "NASDAQ 100" && !a.cols.includes("CONTRIB.") && a.cbCells === 0 && a.cbCap === 0 && JSON.stringify(a.caps) === JSON.stringify(CAPS) && (sg || !a.cols.includes("1D σ")) && a.spill.length === 0 && a.errs.length === 0;
      for (const sg of [true, false]) {
        const want = sg ? withSg : withoutSg, kind = sg ? "with 1D σ in the answer" : "without 1D σ (a server of before)";
        if (!want) {
          const a = await look(sg, true);
          ck(`${label}, ${kind}: ${layout(a)}; MOVERS ${a.listW.join(" + ")} CSS px a list: no Contrib. (${a.cols.join(" · ")}), no caption suffix ("${a.caps.join('", "')}"), no figure past its cell's side (${a.spill.length}); the head's part ${a.part ? "drawn, on one line" : "not drawn"} (${a.oneLine})`,
            none(a, sg) && a.term === prefs.compact && a.oneLine, { term: a.term, cols: a.cols, caps: a.caps, cbCells: a.cbCells, cbCap: a.cbCap, spill: a.spill.slice(0, 6), errs: a.errs });
          continue;
        }
        const a = await look(sg, true), z0 = await look(sg, false), lw = a.listW[0] ?? 0;
        const newSpill = a.spill.filter((x) => !z0.spill.includes(x) || /CONTRIB\.$/.test(x));
        const cutNames = Object.keys(z0.names).filter((s) => z0.names[s] && a.names[s] === false), cutSectors = Object.keys(z0.sectors).filter((s) => z0.sectors[s] && a.sectors[s] === false);
        const share = (k) => a.shares.find(([x]) => x === k)?.[1] ?? null, sum = a.shares.reduce((s, [, v]) => s + v, 0);
        const keepShares = (a.secShown ? Math.abs(((share("NAME") ?? 0) - 40) * lw / 100) <= 0.5 && Math.abs(((share("SECTOR") ?? 0) - 26) * lw / 100) <= 0.5 : Math.abs(((share("NAME") ?? 0) - 54.06) * lw / 100) <= 0.5) && Math.abs((sum - 100) * lw / 100) <= 1;
        const order = a.cols.at(-1) === "CONTRIB." && (sg ? a.cols.at(-2) === "1D σ" : a.cols.at(-2) === "1W");
        ck(`${label}, ${kind}: ${layout(a)}; MOVERS ${a.listW.join(" + ")} CSS px a list (${a.cols.join(" · ")}: ${a.shares.map(([, v]) => `${v}%`).join(" · ")}), Contrib. last; room left, CSS px: ${room(a)} (without the shares: ${room(z0)}); no figure or head past its cell's side that was not before (${newSpill.length}; ${z0.spill.length} without), none in Contrib.`,
          a.page === "NASDAQ 100" && a.term === prefs.compact && order && a.cbCells === 30 && !z0.cols.includes("CONTRIB.") && z0.cbCells === 0 && newSpill.length === 0 && keepShares && a.errs.length === 0 && z0.errs.length === 0, { cols: a.cols, shares: a.shares, newSpill, errs: [...a.errs, ...z0.errs] });
        ck(`${label}, ${kind}: every name and sector whole without the column whole with it (${cutNames.length} names, ${cutSectors.length} sectors newly cut); SECTOR ${a.secShown ? "shown" : "left out"} as before; each caption "${a.caps.join('", "')}" on its one line (${a.capH.join(", ")} px; ${z0.capH.join(", ")} before)`,
          cutNames.length === 0 && cutSectors.length === 0 && a.secShown === z0.secShown && JSON.stringify(a.caps) === JSON.stringify(CAPS.map((c) => c + SUFFIX)) && JSON.stringify(z0.caps) === JSON.stringify(CAPS) && a.capH.every((x, i) => Math.abs(x - (z0.capH[i] ?? 0)) <= 0.5), { cutNames, cutSectors, caps: [a.caps, z0.caps], capH: [a.capH, z0.capH] });
        ck(`${label}, ${kind}: MOVERS' head ${a.headH} px as before (${z0.headH}), the five largest's part ${a.part ? "drawn on its one line" : "left out (the whole line with it would take two)"} (one line: ${a.oneLine}; in the head's tooltip: ${/5 largest by cap share in Nasdaq's list together [+-]?\d+\.\d\d pp \(E\) of the Nasdaq 100's -12\.34%$/.test(a.auxTip)}); ${a.wholeRows} whole rows in view (${z0.wholeRows} before)`,
          Math.abs(a.headH - z0.headH) <= 0.5 && a.oneLine && a.partIn && !z0.partIn && /5 largest by cap share in Nasdaq's list together [+-]?\d+\.\d\d pp \(E\) of the Nasdaq 100's -12\.34%$/.test(a.auxTip) && a.wholeRows >= z0.wholeRows, { a: { headH: a.headH, part: a.part, oneLine: a.oneLine, rows: a.wholeRows, tip: a.auxTip }, before: { headH: z0.headH, rows: z0.wholeRows } });
      }
    }
  }

  // layout-guard-2 ends here: the statements' walks and the proofs are layout-guard's (OFF-5)
  if (PART === 2) { await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); }

  console.log("\n[a stock's statements where they are wider than their box, walked: at rest, each press of ‹ earlier years, swipes of 40 px each way; no period drawn in part beside the names or at the right edge]");
  for (const s of FIN_WALKS) {
    const { ctx, p, errs } = await open(b, s);
    for (const sym of s.syms) {
      await p.goto(MOCK + "#asset/" + sym, { waitUntil: "networkidle" }); await settle(p);
      for (const view of ["annual", "quarterly"]) {
        // the Periods picker (a drop-down on a phone, chips on a computer) keeps its choice from one stock to the next:
        // chosen each time, and its periods awaited
        if (await p.locator("#st-view select").count()) await p.locator("#st-view select").selectOption(view);
        else await p.locator("#st-view .chip-sm", { hasText: view.toUpperCase() }).click();
        await p.waitForFunction((v) => { const hs = [...document.querySelectorAll(".finbox thead th:not(.l)")].map((h) => h.textContent); return hs.length > 0 && hs.every((t) => /^FY/.test(t) === (v === "annual")); }, view);
        const w = await walkFin(p);
        ck(`${s.label} · ${sym} · ${view}: whole periods at both edges in all ${w.states.length} places it came to rest, ${w.presses} press(es) back included (${w.states.map(span).join(" · ")})`, w.rest.over && w.rest.shown.includes(w.rest.last) && w.presses >= 1 && w.places >= 2 && w.bad.length === 0 && w.states.every((x) => x.shown.length >= 1), { bad: w.bad.slice(0, 4).map((x) => ({ what: x.what, part: x.part })), rest: w.rest, presses: w.presses, places: w.places });
      }
    }
    ck("no page errors", errs.length === 0, errs); await ctx.close();
  }

  // ---- the guard fails when a figure is cut: throwaway styles injected into the test page ----
  console.log("\n[the guard catches a cut figure: a throwaway style cuts figures on purpose, then is taken away again]");
  const canary = async (p, css, phone) => { await p.evaluate((css) => { const st = document.createElement("style"); st.id = "canary"; st.textContent = css; document.head.appendChild(st); }, css); await settle(p); const m = await measure(p, phone); await p.evaluate(() => document.getElementById("canary")?.remove()); await settle(p); const after = await measure(p, phone); return { m, after }; };
  { const { ctx, p, errs } = await open(b, SIZES[0]);
    await p.goto(MOCK + "#market", { waitUntil: "networkidle" }); await settle(p);
    const tiles = await p.locator(".mtile.cp>.vl>.px").count();
    let r = await canary(p, ".mtile.cp>.vl>.px{display:inline-block!important;width:2.5ch!important;overflow:hidden!important;text-overflow:ellipsis!important}");
    const ellN = r.m.clipped.filter((c) => c.how === "behind an ellipsis").length;
    ck(`MARKETS' ${tiles} chart tiles with their prices narrowed to 2.5 characters: ${ellN} prices reported behind an ellipsis (e.g. "${r.m.clipped[0]?.figure}" in ${r.m.clipped[0]?.el}); without the style, none`, tiles >= 10 && ellN === tiles && clean(problems(r.after)), { tiles, n: r.m.clipped.length, after: problems(r.after) });
    r = await canary(p, "#grid .panel .pbody{overflow:hidden!important} table.mkt{min-width:2600px!important}");
    const sideN = r.m.clipped.filter((c) => c.how === "cut at the side").length;
    ck(`the MARKETS table made wider than its panel, whose body hides what overflows: ${sideN} figures reported cut at the side (e.g. "${r.m.clipped[0]?.figure}" in ${r.m.clipped[0]?.el}); without the style, none`, sideN >= 10 && clean(problems(r.after)), { n: r.m.clipped.length, after: problems(r.after) });
    r = await canary(p, ".mtile.cp{max-height:44px!important}");
    const footN = r.m.clipped.filter((c) => c.how === "cut at the top or foot").length;
    ck(`the chart tiles cut to 44 px tall: ${footN} figures reported cut at the foot (e.g. "${r.m.clipped[0]?.figure}" in ${r.m.clipped[0]?.el}); without the style, none`, footN >= 10 && clean(problems(r.after)), { n: r.m.clipped.length, after: problems(r.after) });
    r = await canary(p, "table.mkt{min-width:2600px!important}");
    ck(`the MARKETS table made wider than its panel: the panel reported scrolling sideways (${r.m.scrollX.map((q) => q.el).join(", ")}); without the style, nothing`, r.m.scrollX.some((q) => /MARKET/.test(q.el)) && clean(problems(r.after)), { m: r.m.scrollX, after: problems(r.after) });
    r = await canary(p, "#grid{min-width:3200px!important}");
    ck(`the page made wider than the window: ${r.m.ox}px reported sideways; without the style, none`, r.m.ox > 100 && clean(problems(r.after)), { ox: r.m.ox, after: problems(r.after) });
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }
  // the cuts the guard let through until the reviewer's R2A-03: a unit cut off whole digits ("-4.8bp" reading "-4.8"),
  // a clip-path over figures, and a box laid over them (nothing overflows in the last two)
  const cutUnits = (p, sel) => p.evaluate((sel) => { let n = 0;
    for (const el of document.querySelectorAll(sel)) {
      const t = el.textContent, m = /^([+−-]?[\d.,]+)(bp|%)$/.exec(t); if (!m || el.children.length || !el.firstChild) continue;
      const rg = document.createRange(); rg.setStart(el.firstChild, 0); rg.setEnd(el.firstChild, m[1].length);
      const k = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1, s = document.createElement("span");
      s.style.cssText = `display:inline-block;overflow:hidden;white-space:nowrap;vertical-align:bottom;width:${rg.getBoundingClientRect().width / k}px`; s.textContent = t; el.replaceChildren(s); n++;
    }
    return n; }, sel);
  const unitsOnly = (m) => m.clipped.filter((c) => /(bp|%)$/.test(c.figure) && c.how === "cut at the side");
  { const { ctx, p, errs } = await open(b, SIZES[0]);
    await p.goto(MOCK + "#watch", { waitUntil: "networkidle" }); await settle(p);
    const n = await cutUnits(p, "table.wlT td.num:not(:has(*)), table.wlT td.num > b"); await settle(p);
    const u = unitsOnly(await measure(p, false));
    await p.reload({ waitUntil: "networkidle" }); await settle(p); const back = problems(await measure(p, false));
    ck(`MY NAMES with the unit cut off ${n} figures, every digit still showing: ${u.length} reported cut at the side (e.g. "${u[0]?.figure}" in ${u[0]?.el}); reloaded, none`, n >= 20 && u.length >= n - 2 && clean(back), { n, u: u.length, first: u.slice(0, 2), back });
    await p.evaluate(() => { const st = document.createElement("style"); st.id = "canary"; st.textContent = "table.wlT td.num{clip-path:inset(0 0 0 70%)}"; document.head.appendChild(st); }); await settle(p);
    let oc = await occlusion(p); const clipped = oc.covered.filter((c) => c.how === "clipped by clip-path");
    await p.evaluate(() => document.getElementById("canary")?.remove()); await settle(p); let after = await occlusion(p);
    ck(`MY NAMES' figure cells cut by a clip-path to their right 30%: ${clipped.length} figures reported clipped (e.g. "${clipped[0]?.figure}" in ${clipped[0]?.el}); without it, none of ${after.probed} probed`, clipped.length >= 10 && after.covered.length === 0, { clipped: clipped.length, first: clipped.slice(0, 2), after: after.covered.slice(0, 3) });
    await p.evaluate(() => { const r = document.querySelector("table.wlT").getBoundingClientRect(), d = document.createElement("div"); d.id = "canary-cover"; d.style.cssText = `position:absolute;left:${r.left + scrollX + r.width * 0.45}px;top:${r.top + scrollY}px;width:${r.width * 0.25}px;height:${r.height}px;background:#222;z-index:5`; document.documentElement.appendChild(d); }); await settle(p);
    oc = await occlusion(p); const over = oc.covered.filter((c) => c.how === "painted over" && /canary-cover/.test(c.by));
    await p.evaluate(() => document.getElementById("canary-cover")?.remove()); await settle(p); after = await occlusion(p);
    ck(`a box laid over a quarter of MY NAMES' columns: ${over.length} figures reported painted over (e.g. "${over[0]?.figure}" under ${over[0]?.by}); without it, none`, over.length >= 10 && after.covered.length === 0, { over: over.length, first: over.slice(0, 2), after: after.covered.slice(0, 3) });
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }
  { const { ctx, p, errs } = await open(b, SIZE("P2"));
    await p.goto(MOCK + "#watch", { waitUntil: "networkidle" }); await settle(p);
    const n = await cutUnits(p, ".mp-chg > .fig"); await settle(p);
    const u = unitsOnly(await measure(p, true));
    await p.reload({ waitUntil: "networkidle" }); await settle(p); const back = problems(await measure(p, true), true);
    ck(`phone: the watchlist's ${n} change pills with their unit cut off ("-4.8bp" reading "-4.8"): ${u.length} reported (e.g. "${u[0]?.figure}"); reloaded, none`, n >= 8 && u.length >= n - 1 && clean(back), { n, u: u.length, first: u.slice(0, 2), back });
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }
  { const { ctx, p, errs } = await open(b, SIZES[0]);
    await p.goto(MOCK + "#equities", { waitUntil: "networkidle" }); await settle(p);
    // a chart as uPlot lays it out, with the breadth chart's old 34-px y-axis and its top label "100%" set right-aligned
    // against the axis, as uPlot draws it: the label runs past the canvas's left edge ("00%" on screen until 19 Nov)
    const drawChart = (axisW) => p.evaluate((axisW) => { document.getElementById("canary-chart")?.remove(); const u = document.createElement("div"); u.id = "canary-chart"; u.className = "uplot"; u.style.cssText = "position:absolute;left:30px;top:300px;width:320px;height:140px;z-index:999;background:#0c0c0c";
      const k = devicePixelRatio || 1, c = document.createElement("canvas"); c.width = 320 * k; c.height = 140 * k; c.style.cssText = "display:block;width:320px;height:140px";
      const a = document.createElement("div"); a.className = "u-axis"; a.style.cssText = `position:absolute;left:0px;width:${axisW}px;top:6px;height:120px`; u.append(c, a); document.body.appendChild(u);
      const g = c.getContext("2d"); g.fillStyle = "#a39f94"; g.font = `${12 * k}px 'IBM Plex Mono', monospace`; g.textAlign = "right"; g.textBaseline = "middle"; for (const [t, y] of [["100%", 12], ["50%", 66], ["0%", 120]]) g.fillText(t, (axisW - 10) * k, y * k); }, axisW);
    await drawChart(34); const m34 = await measure(p, false);
    await drawChart(48); const m48 = await measure(p, false);
    await p.evaluate(() => document.getElementById("canary-chart")?.remove());
    ck(`a chart's "100%" right-aligned on a 34-px y-axis runs past the canvas's left edge and is reported (${m34.canvasCut.map((c) => c.edges.join(", ")).join("; ")}); on a 48-px axis, as the breadth chart now has, it is not`, m34.canvasCut.some((c) => /canary-chart/.test(c.el) && c.edges.includes("left")) && !m48.canvasCut.length, { m34: m34.canvasCut, m48: m48.canvasCut });
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }
  // the statements with their periods held at their own widths, as before 20 Nov: they open whole, but after a press
  // or a swipe the right edge falls inside a period (the designer's verdict on D-03), and the walk must say so
  { const { ctx, p, errs } = await open(b, SIZE("P2"));
    await p.goto(MOCK + "#asset/7203.T", { waitUntil: "networkidle" }); await settle(p);
    await p.addStyleTag({ content: ".finbox{--fin-col:0px!important;--fin-names:128px!important}" });
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const w = await walkFin(p), right = w.bad.filter((x) => x.part.some((q) => /right edge/.test(q)));
    await p.reload({ waitUntil: "networkidle" }); await settle(p); const back = await walkFin(p);
    ck(`iPhone 13 · 7203.T with the periods at their own widths (before 20 Nov): ${right.length} of ${w.states.length} places reported with a period cut at the right edge (e.g. after ${right[0]?.what}, "${right[0]?.part[0]}"); as built, none of ${back.states.length}`, w.rest.part.length === 0 && right.length >= 2 && back.bad.length === 0, { rest: w.rest.part, right: right.slice(0, 3).map((x) => ({ what: x.what, part: x.part })), back: back.bad.slice(0, 3).map((x) => ({ what: x.what, part: x.part })) });
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }
  { const { ctx, p, errs } = await open(b, SIZE("P2"));
    await p.goto(MOCK + "#equities", { waitUntil: "networkidle" }); await settle(p);
    let r = await canary(p, "body.pv2 .pick select{top:0!important;height:100%!important}", true);
    const picks = r.m.taps.filter((t) => t.known < 0 && /^select/.test(t.el));
    ck(`phone: the drop-downs' <select> brought back to the 36-px frame: ${picks.length} taps reported under 44 px (e.g. ${picks[0]?.w}x${picks[0]?.h}); with the select reaching 5 px past the frame, as it does, none`, picks.length >= 3 && r.after.taps.filter((t) => t.known < 0).length === 0, { picks: picks.slice(0, 3), after: r.after.taps.filter((t) => t.known < 0) });
    r = await canary(p, ".mp-tog::before{content:none!important}", true);
    const togs = r.m.taps.filter((t) => t.known < 0 && /mp-tog/.test(t.el));
    ck(`phone: the toggles without their ::before reach: ${togs.length} taps reported under 44 px; with it, none`, togs.length >= 3 && r.after.taps.filter((t) => t.known < 0).length === 0, { togs: togs.slice(0, 3), after: r.after.taps.filter((t) => t.known < 0) });
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
