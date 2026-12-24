// The LIMIT UP / LIMIT DOWN chip in a stock page's head (slice L-3 of C/limit-chip-plan.md, 24 Nov 2026; the owner's
// cards of 24 Nov: "Yes, that", and English on the chip with ストップ高 / ストップ安 in its card). On the local copy
// (5179), behind the chip's switch (lib/limit.ts: the local copy draws it with `om_limit` = "1"), at a set clock
// (`om_mock_now`), where the stand-in 7203.T trades at its upper limit 3,487 (base 2,987 ± 500) from 10:12 to 10:39 JST,
// off it from 10:40 and at it again from 15:00 to the close (lib/mock.ts). Lengths are CSS px of the page's own layout.
// KEY DATA's "Daily limits" line and WATCHLIST's chip went back to the live site's form after a second B each (BRIEF
// rule 16; check/L3/reverify.md, R-1 and R-2) and returned as slices of their own (L-3b: [1b], [1c], [1d]; L-3c: [6]).
// So did the chip in the classic phone layout
// (check/L3/verify-ship.md S-2, verify-ship2.md S2-1 and S2-2): there the switch changes nothing of the stock page ([3b]).
//   [1] the stock page on a computer, scrolling and one-screen at 1440x900 and scrolling at 1280x720, at Tue 24 Nov
//       10:50 JST (the print of 10:30): the chip first among the head's tags, its card with every part of the plan's §1
//       (ストップ高, the print in SGT and JST, "since" from the page's one-minute bars, the limits and their base with its
//       close's date, JPX's credit, the delay, no bid shown), its height a badge's within 0.1 px, the head no taller,
//       its figures unmoved and the chart as tall
//   [1b] KEY DATA's "Daily limits" line on a computer (slice L-3b; the page verifier's B-1 of L-3, check/L3/reverify.md):
//       for 7203.T (at its limit), 6758.T (a five-digit base) and 7182.T (not known today), at 1440x900 and 1280x720,
//       scrolling and one-screen, at S, M and XL and in the one-screen layout's smallest window (1179x540): the line's
//       words (the page's own words for the answer's limits; the base's close and JPX's credit in the row's tooltip);
//       against the same page with the line hidden, no other label on more lines, every value cell where it is and as
//       wide (within 0.05 px), no row of live's taller, the line two lines at most; no row of KEY DATA leaves the first
//       view and as many whole rows in it; NEWS's first headline as whole as without it at 1440x900. Where NEWS's
//       panel head stands with and without the line is printed (R-3: at 1280x720 it leaves the first view, the
//       owner's card)
//   [1d] the session the line's limits are for (the page verifier's L3b-B1 of L-3b): the server's `limits` are those of
//       the print's session; at Tue 24 Nov 08:50 JST (20 Nov's), Sat 28 Nov 12:00 JST (27 Nov's, not known) and Tue 24
//       Nov 10:50 JST (today's), on a computer, in the phone layout and in the classic layout, the label names the
//       session's day where it is not today and "today" is written of today's alone, in the line, the tooltip and the
//       sheet, for 8035.T, traded outside its limits on 20 Nov, too; every reason's words, known limits' and the chip's
//       card closed at its limit, read for 20 Nov's and 27 Nov's sessions, hold no "today" and no "the day" (the
//       re-check's R-a and N of L-3b); at 08:50 JST the label naming the day widens nothing at 1179x540 one-screen,
//       1280x720 and 320 px
//   [1c] KEY DATA's "Daily limits" line on a phone's screen (e2e/limit-chip-3.cjs): the phone layout at 320, 375, 390
//       and 430 px wide, the Home Screen frame at 390x844 and 320x568, and the classic layout at 390 and 320 px, for the
//       same three names: the line's words with JPX's credit on the line itself (a phone has no tooltip); nothing of
//       the table outside its card or the screen, and every other row's value cell where it is and as wide as with the
//       line hidden (R-1: at 320 px a five-digit base widened the table past the screen and cut every value); a tap on
//       the line opens it whole, the reason's whole sentence and the source with it (R-4), its reach 44 px or more
//   [2b] the stock page's card before Tokyo opens (Tue 08:50 JST): Friday's close at the limit, on the base of
//       Thursday's close, by date
//   [3] the stock page on a phone (iPhone 13, 320 px): the chip first among the tags, the head at most 19 px taller,
//       nothing cut or sideways, a tap on it opens its card; its reach 44 px and over no figure
//   [3b] the classic phone layout (the computer's pages on a phone's screen): no chip and nothing of it. At 320x568,
//       360x640, 375x667 and 390x664, at the limit (10:50 JST) and closed at it (08:50 JST), 7203.T's page with the
//       switch on, KEY DATA's Daily limits line hidden ([1c] checks it), is its page with the switch off on the same
//       answers: no chip, no tile grown for one, nothing that opens its card; every word and every element's box the
//       same, the page as high; and the same rows, panels and
//       tiles whole in the first view, with the foot of the chart's panel where it was (check/L3/verify-ship2.md S2-1
//       and S2-2: there the chip took the head one line more, two at 360 px closed at the limit, and the chart's panel
//       or a KEY DATA row left the first view)
//   [3c] the stock page's chart as tall as with the switch off on the same answers (the live site's page), within 2 px,
//       wherever the chip shows on a phone's screen: the Home Screen frame at 430x932, 393x852, 390x844, 375x667 and
//       320x568 and the phone layout on iPhone 13 and at 320 px, at the limit (10:50 JST) and closed at it (08:50 JST);
//       the head a line taller only where the chip takes it to another line, nothing outside the tile or sideways, and
//       the same rows, cards and tiles whole in the first view (check/L3/verify-ship.md S-1: the chart gave the frame
//       19 px, where the screen sets the tile's height)
//   The switch off "on the same answers" ([3b], [3c]): the server sends every account the same fields, and the switch
//   only decides what the page draws of them; the local copy puts its stand-in limit day in only with `om_limit` = "1",
//   so with the switch plainly off 7203.T's figures are other figures (57,000, not 3,487) and its head wraps otherwise.
//   For these comparisons `om_limit` therefore reads "1" to the stand-in feed alone (lib/mock.ts) and "0" to the page
//   (lib/limit.ts): the page of an account outside the preview list on a limit day. Each side is checked for it.
//   First views ([3b], [3c]) are read with the local copy's MOCK PREVIEW bar hidden, as the live site has none: its 93
//   to 110 px in the classic layout put what S2-1 found below the fold on both sides.
//   [4] the next print off the limit removes it (the page opened again at the print of 10:40 JST); NVDA and the ETF
//       1306.T never show one, nor KEY DATA's Daily limits line (not placed); a session closed at its limit reads
//       "closed at LIMIT UP · 24 Nov"; 7182.T, whose limits are not known (its session before ended before the closing
//       auction), none; KEY DATA's line on each of these pages
//   [6] WATCHLIST (slice L-3c, e2e/limit-chip-4.cjs; the owner's answer of 24 Nov 2026, 10:15 UTC): on a computer at
//       1440x900 and 1280x720 at AUTO, S, M, L and XL, at 1179x540 and in the one-screen layout (1440x900, 1280x720,
//       1179x540; at XL it is the scrolling layout), every row's box, every cell's and every figure's place as with the
//       switch off on the same answers within 0.05 px and every word the same (R-2 of L-3: the chip after the symbol took
//       7203.T's row a line taller at 1280x720, L and XL); 7203.T's chip after its symbol, inside its cell, in the
//       scrolling layout where the row has room for it beside the whole name, the name never shortened there; on the
//       name's line in the one-screen layout, the name cut with an ellipsis and the symbol whole; where it does not fit,
//       nothing of it seen or read; its card the stock page's but "since", the base by date, the whole name in the cell's
//       tooltip. In the phone layout and the Home Screen frame at 390 and 320 px the short form under the price inside
//       the line's own height, clear of the words under the name, every line as with the switch off, no tap of its own
//       (L3c-B1: the line leaves it 21 px, short of 44): a tap on it, as on the price, opens the stock page, whose head
//       has the chip and its card; the classic layout as with the switch off.
//       [6c] the card by date before Tokyo opens; [6d] the next print off the limit removes it; NVDA and 1306.T never
//   [5] the switch off (as on the live site for everyone outside the preview list): no chip, no Help paragraph, and no
//       stand-in day in the local copy's figures; on, Help's paragraph with ストップ高 and ストップ安, the chip in the stock
//       page's head on a computer and in the layout made for phones, that the classic layout on a phone shows none, and
//       KEY DATA's Daily limits line in one sentence
// It must pass as installed and GitHub's way (letters on whole px).
// LIMIT_CHIP_PART: this file run alone checks [1], [1b], [2b], [3], [4] and [5] (the stock page's head and KEY DATA on
// a computer, the head in the phone layout, the card, the next print, the switch); e2e/limit-chip-2.cjs runs [3b] and
// [3c] (the classic phone layout, the chart's height wherever the chip shows on a phone's screen), e2e/limit-chip-3.cjs
// [1c] (KEY DATA's line on a phone's screen, slice L-3b) and e2e/limit-chip-4.cjs [6] (WATCHLIST, slice L-3c). One suite of the first two's checks took
// 299 to 302 s on the engineer's machine and 248 to 264 s on GitHub's runners of the runner's six minutes (the ledger's
// L3-T, 30 Nov 2026): split so that each stays well inside them, as e2e/header-sizes.cjs is. e2e/limit-chip-5.cjs runs
// [7], [7b] and [7c] (EQUITIES on a computer, slice L-4) and, since CI-2 (23 Dec 2026), e2e/limit-chip-8.cjs [7d],
// [7f], [7g] and [7e] (EQUITIES on a phone's screen, a long name at the limit, the phone SCREENER's pick, the next
// print). As one suite, limit-chip-5, those took 207 to 334 s of the runner's six minutes in GitHub's part-2 jobs of
// 23 Dec 2026 (334 s in CI-1's test-2, ba988e2), where a first try stopped at six minutes is tried again at once; split
// by whole sections, with no check added or left out, the two took 80.7 to 102.4 s and 85.1 to 98.2 s on a four-core
// machine on 23 Dec, where the whole took 166.0 to 194.4 s, their check lines the whole's line for line in both letter
// placements (README.md, "Tests").
// Run from web/:  node e2e/run.cjs limit-chip limit-chip-2 limit-chip-3 limit-chip-4 limit-chip-5 limit-chip-8   (the runner starts the server this needs)
const { chromium, devices } = require("playwright");
const { keepFaces } = require("./faces.cjs");   // the page's faces from Google once per process, not once per fresh context (CI-4)
const PART = ({ 2: 2, 3: 3, 4: 4, 5: 5, 8: 8 })[process.env.LIMIT_CHIP_PART] ?? 1;
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2400)}`); };
const AT = "2026-11-24T01:50:00Z";   // Tue 24 Nov 09:50 SGT, 10:50 JST: the print of 10:30 JST is at the limit since 10:12
const HIDE = ".badge.lim{display:none!important}";
const NOBAR = "#mockbar{display:none!important}";   // the local copy's MOCK PREVIEW bar, which the live site does not have
const r1 = (x) => Math.round(x * 10) / 10;
const j = (x) => JSON.stringify(x);
// `home`: opened from the Home Screen (navigator.standalone and display-mode standalone, as e2e/phone-frame.cjs stands
// them in) by an account in the preview list (om_paper = "preview": on the live site the chip is such an account's
// alone), which draws the page in the frame, as every account's is drawn there since 30 Nov 2026.
// `feed`, with the switch off: the stand-in limit day's answers all the same, as the server sends them to an account
// outside the preview list: `om_limit` reads "1" to the stand-in feed alone (lib/mock.ts, found by its place in the
// call's stack) and what is stored, "0", to the page (lib/limit.ts)
// `names`: names put in by symbol (`om_mock_names`, lib/mockStock.ts), which the stand-in limit day's row on EQUITIES'
// lists takes too ([7f]: a long name at the limit)
async function open(b, opts, { at = AT, on = true, prefs = null, hash = "#asset/7203.T", home = false, feed = false, names = null } = {}) {
  const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
  await keepFaces(ctx);
  await ctx.addInitScript(([at, on, prefs, home, feed, names]) => {
    try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", home ? "preview" : "0"); localStorage.setItem("om_limit", on ? "1" : "0"); if (prefs) localStorage.setItem("om_prefs", JSON.stringify(prefs)); if (names) localStorage.setItem("om_mock_names", JSON.stringify(names)); } catch {}
    if (feed) { const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === "om_limit" && /\/src\/lib\/mock\.ts/.test(new Error().stack || "") ? "1" : get.call(this, k); }; }
    if (home) {
      Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
      const mm = window.matchMedia.bind(window);
      window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; };
    }
  }, [at, on, prefs, home, feed, names]);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(MOCK + hash, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
  return { ctx, p, errs };
}
// the head of the page's chart: its tags, the chip, the badges' heights, the head's box and its figures' places
const HEAD = () => {
  const tile = document.querySelector(".mtile.cp.large"), tags = tile?.querySelector(".tags"), chip = tags?.querySelector(".badge.lim");
  const R = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height, r: q.right, b: q.bottom }; };
  // whole: its words inside its own box (the phone's form has a reach drawn outside it, which scrollWidth counts)
  const inBox = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); const t = rg.getBoundingClientRect(), q = e.getBoundingClientRect(); return t.left >= q.left - 0.5 && t.right <= q.right + 0.5; };
  const vl = tile?.querySelector(".vl"), px = tile?.querySelector(".px"), ch = tile?.querySelector(".ch .chv");
  return { first: tags?.firstElementChild?.className ?? null, chip: chip ? { text: chip.textContent, title: chip.getAttribute("title"), cls: chip.className, ...R(chip), whole: inBox(chip) } : null,
    badge: R(tags?.querySelector(".badge.delay")), vl: R(vl), px: R(px), pxText: px?.textContent ?? null, ch: R(ch), chart: R(tile?.querySelector(".chartbox, .uplot")), canvas: R(tile?.querySelector(".uplot canvas")), tags: R(tags), tile: R(tile) };
};
// the stock page's chart and its head: the chart's own height (uPlot's canvas), the head's, how many lines the head's
// price and tags take (a part starts a line when it stands below every part of the line before it), any of them outside
// the tile, the page's width; and the rows, cards and tiles whole in the first view (in the Home Screen frame the page's
// own scroller, else the window above a fixed tab bar), and the height the MOCK PREVIEW bar takes (0 once hidden)
const CHART = () => {
  const tile = document.querySelector(".mtile.cp.large"), vl = tile?.querySelector(".vl"), tags = tile?.querySelector(".tags"), canvas = tile?.querySelector(".uplot canvas");
  const parts = vl ? [vl.querySelector(".px"), ...(tags ? tags.children : [])].filter((e) => e && e.getBoundingClientRect().height > 0) : [];
  let lines = 0, bottom = -Infinity;
  for (const r of parts.map((e) => e.getBoundingClientRect()).sort((a, c) => a.top - c.top)) { if (r.top >= bottom - 0.5) { lines++; bottom = r.bottom; } else bottom = Math.max(bottom, r.bottom); }
  const t = tile?.getBoundingClientRect(), out = t ? parts.filter((e) => { const q = e.getBoundingClientRect(); return q.left < t.left - 0.5 || q.right > t.right + 0.5; }).map((e) => e.textContent) : ["no tile"];
  const frame = document.documentElement.classList.contains("pframe"), sc = document.getElementById("pscroll"), nav = document.getElementById("pnav");
  const top = frame ? sc.getBoundingClientRect().top : 0, foot = frame ? sc.getBoundingClientRect().bottom : nav && getComputedStyle(nav).position === "fixed" && nav.getBoundingClientRect().height > 0 ? Math.min(innerHeight, nav.getBoundingClientRect().top) : innerHeight;
  const whole = [...document.querySelectorAll("tr, .mp-card, .mp-note, .panel, .mtile, .mp-row")].filter((e) => { const q = e.getBoundingClientRect(); return q.height > 0 && q.top >= top - 0.5 && q.bottom <= foot + 0.5; }).map((e) => `${e.tagName.toLowerCase()}.${e.classList[0] ?? ""}${e.dataset.k ? `[${e.dataset.k}]` : ""}`);
  return { chip: !!tags?.querySelector(".badge.lim"), first: tags?.firstElementChild?.className ?? null, canvas: canvas ? canvas.getBoundingClientRect().height : null, head: vl ? vl.getBoundingClientRect().height : null, lines, out, docW: document.documentElement.scrollWidth, frame, whole, bar: document.getElementById("mockbar")?.getBoundingClientRect().height ?? null };
};
// which side a page is: the switch as the page reads it (lib/limit.ts), and whether the answer the stand-in feed gives
// for 7203.T's page carries its print at the limit (lib/mock.ts), as the server's does for every account
const SIDE = async () => { const L = await import("/orrery-market-monitor/src/lib/limit.ts"), M = await import("/orrery-market-monitor/src/lib/mock.ts"); return { sw: L.devLimitOn(), sent: M.mockAction("stock", { symbol: "7203.T" })?.lim?.side ?? null }; };
// the classic phone layout's page as a whole (the MOCK PREVIEW bar hidden and left out, and KEY DATA's Daily limits line
// where it is drawn, hidden for the measure: [1c] checks it): anything of the chip (a chip,
// a tile grown for one and what it grew by, a card); every word (a clock's seconds left out) and every element's box,
// with its name for a report; the head's price, the head's, the tile's and the chart's heights; the page's height and
// width; and the rows, panels and tiles whole in the first view, a row by its words, with the foot of the chart's panel
const PAGE = () => {
  const tile = document.querySelector(".mtile.cp.large"), vl = tile?.querySelector(".vl"), panel = document.querySelector('.panel[data-k="st-chart"]');
  const r2 = (v) => Math.round(v * 100) / 100, h = (e) => (e ? r2(e.getBoundingClientRect().height) : null);
  const els = [...document.body.querySelectorAll("*")].filter((e) => !e.closest("#mockbar") && !e.closest("tr:has(#st-limits)"));
  const whole = [...document.querySelectorAll("tr, .panel, .mtile")].filter((e) => { const q = e.getBoundingClientRect(); return q.height > 0 && q.top >= -0.5 && q.bottom <= innerHeight + 0.5; })
    .map((e) => (e.tagName === "TR" ? `row "${e.textContent.replace(/\s+/g, " ").trim().slice(0, 40)}"` : `${e.classList[0]}${e.dataset.k ? `[${e.dataset.k}]` : ""}`));
  return { chips: document.querySelectorAll(".badge.lim, [data-lim]").length, lead: document.querySelectorAll(".mtile.lead").length, leadX: tile?.style.getPropertyValue("--lead-x") ?? "", card: !!document.getElementById("lim-card"),
    words: document.body.innerText.replace(/\b(\d\d:\d\d):\d\d\b/g, "$1").split("\n"), boxes: els.map((e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((v) => Math.round(v * 10) / 10).join(" "); }),
    names: els.map((e) => e.tagName.toLowerCase() + (e.id ? `#${e.id}` : "") + (typeof e.className === "string" && e.className.trim() ? `.${e.className.trim().split(/\s+/).join(".")}` : "")),
    px: tile?.querySelector(".px")?.textContent ?? null, tags: [...(tile?.querySelectorAll(".tags > *") ?? [])].map((e) => e.textContent), head: h(vl), tile: h(tile), canvas: h(tile?.querySelector(".uplot canvas")),
    foot: panel ? r2(panel.getBoundingClientRect().bottom) : null, vh: innerHeight, docH: document.documentElement.scrollHeight, docW: document.documentElement.scrollWidth, whole, bar: document.getElementById("mockbar")?.getBoundingClientRect().height ?? null };
};
// KEY DATA's "Daily limits" line (slice L-3b): its value, the line under its label, the row's tooltip, whether its label
// takes a tap (a phone's screen); no-break spaces read as spaces. With it, what the local copy's answer carries
// (lib/mock.ts: the server's fields at the stand-in day), the words the page's own code gives for its `limits`
// (lib/limit.ts limitsLine) and the line of the day's limits in its chip's card (limCard), where it has one
const KEY = async (sym) => {
  const t = (e) => (e ? e.textContent.replace(/ /g, " ") : null), v = document.getElementById("st-limits"), tr = v?.closest("tr") ?? null;
  const L = await import("/orrery-market-monitor/src/lib/limit.ts"), M = await import("/orrery-market-monitor/src/lib/mock.ts"), ans = M.mockAction("stock", { symbol: sym });
  const want = ans?.limits && typeof L.limitsLine === "function" ? L.limitsLine(ans.limits, ans.asOf) : null, nb = (x) => x.replace(/ /g, " ");
  const card = ans?.lim ? L.limCard(ans.lim, { baseDay: ans.limits?.baseDay }).find((x) => x.startsWith("daily limits")) ?? null : null;
  const lab = tr ? tr.children[0].cloneNode(true) : null; lab?.querySelectorAll("small").forEach((x) => x.remove());
  return { label: lab ? lab.textContent.replace(/ /g, " ").trim() : null, v: t(v), src: t(document.getElementById("st-limits-src")), tip: tr?.getAttribute("title") ?? null, tap: !!tr?.querySelector('.klim[role="button"]'), row: !!tr,
    sent: !!ans?.limits, want: want ? { label: want.label === undefined ? null : nb(want.label), v: nb(want.value), src: nb(want.sub), tip: want.tip, card: want.card.map(nb) } : null, chipCard: card, why: ans?.limits?.why ?? null, whole: L.WHY_WORDS?.[ans?.limits?.why] ?? null };
};
// KEY DATA's line hidden: the page as it is without it (the live site's), for the measures against it
const HIDE_KEY = "#st-key tr:has(#st-limits){display:none!important}";
const UNHIDE_KEY = () => document.querySelectorAll("style").forEach((x) => { if (x.textContent.includes("tr:has(#st-limits)")) x.remove(); });
// KEY DATA's table (a computer's, the classic layout's, or the phone's in its card): each row but the line's, by its
// label: how many lines its label cell takes, its value cell's left and width, its height, whether it is whole in the
// first view (inside the window, above a fixed tab bar, or the Home Screen frame's scroller, and inside every box that
// clips it); the line's row (its label cell's lines, its value's, its height, whether whole); the page's rows whole in
// that view; NEWS's first headline and its panel's head; the table's right edge, its card's inner one, the screen's
// width and the page's, and any words of the table outside the card or the screen
const KD = () => {
  const k = document.getElementById("st-key"); if (!k) return null;
  const t = k.tagName === "TABLE" ? k : k.querySelector("table"), card = k.tagName === "TABLE" ? k.closest(".panel") ?? k : k;
  const frame = document.documentElement.classList.contains("pframe"), sc = document.getElementById("pscroll"), nav = document.getElementById("pnav");
  const top = frame ? sc.getBoundingClientRect().top : 0, foot = frame ? sc.getBoundingClientRect().bottom : nav && getComputedStyle(nav).position === "fixed" && nav.getBoundingClientRect().height > 0 ? Math.min(innerHeight, nav.getBoundingClientRect().top) : innerHeight;
  const lines = (e) => { if (!e) return 0; const rg = document.createRange(); rg.selectNodeContents(e); const tops = [...rg.getClientRects()].filter((q) => q.width > 0.5 && q.height > 0.5).map((q) => q.top).sort((a, c) => a - c); let n = 0, last = -1e9; for (const y of tops) { if (y - last > 4) n++; last = y; } return n; };
  const whole = (e) => { const r = e.getBoundingClientRect(); if (r.height <= 0 || r.top < top - 0.5 || r.bottom > foot + 0.5) return false; for (let a = e.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (/hidden|auto|scroll|clip/.test(cs.overflowX + cs.overflowY)) { const q = a.getBoundingClientRect(); if (r.top < q.top - 0.5 || r.bottom > q.bottom + 0.5) return false; } } return true; };
  const label = (td) => { const c = td.cloneNode(true); c.querySelectorAll("small").forEach((x) => x.remove()); return c.textContent.trim(); };
  const lim = document.getElementById("st-limits")?.closest("tr") ?? null;
  const rows = [...t.querySelectorAll("tr")].filter((tr) => tr !== lim && tr.getBoundingClientRect().height > 0).map((tr) => { const v = tr.children[1].getBoundingClientRect(); return { k: label(tr.children[0]), kl: lines(tr.children[0]), vx: v.left, vw: v.width, h: tr.getBoundingClientRect().height, whole: whole(tr) }; });
  const cs = getComputedStyle(card), cq = card.getBoundingClientRect(), inR = Math.min(cq.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth), innerWidth), inL = Math.max(cq.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), 0);
  const outside = [];
  for (const td of t.querySelectorAll("td")) { if (td.getBoundingClientRect().height <= 0) continue; const rg = document.createRange(); rg.selectNodeContents(td); for (const q of rg.getClientRects()) if (q.width > 0.5 && (q.right > inR + 0.5 || q.left < inL - 0.5)) { outside.push(td.textContent.trim().slice(0, 40)); break; } }
  const n1 = document.querySelector('.panel[data-k="st-news"] .snrow'), nh = document.querySelector('.panel[data-k="st-news"] .phead');
  const r1 = (v) => Math.round(v * 100) / 100;
  return { rows, inView: [...document.querySelectorAll("tr")].filter((tr) => whole(tr)).length, news1: n1 ? whole(n1) : null, newsHead: nh ? { top: r1(nh.getBoundingClientRect().top), bottom: r1(nh.getBoundingClientRect().bottom), whole: whole(nh) } : null, vh: r1(foot),
    lim: lim && lim.getBoundingClientRect().height > 0 ? { kl: lines(lim.children[0]), vl: lines(lim.children[1]), whole: whole(lim), h: r1(lim.getBoundingClientRect().height) } : null,
    tableR: r1(t.getBoundingClientRect().right), cardR: r1(inR), vw: innerWidth, docW: document.documentElement.scrollWidth, outside };
};
// what changed for the line (on) against the same page with it hidden (off): labels on more lines, value cells moved or
// resized by more than 0.05 px, rows taller by more than 0.05 px, and rows of KEY DATA whole in the first view without
// it and not with it
const B1 = (on, off) => {
  const same = !!on && !!off && on.rows.length === off.rows.length && on.rows.every((r, i) => r.k === off.rows[i].k);
  const each = (f) => (same ? on.rows.filter((r, i) => f(r, off.rows[i])).map((r) => r.k) : ["the rows differ"]);
  return { same, wrapped: each((r, o) => r.kl > o.kl), moved: each((r, o) => Math.abs(r.vx - o.vx) > 0.05 || Math.abs(r.vw - o.vw) > 0.05), grown: each((r, o) => r.h > o.h + 0.05), lost: each((r, o) => o.whole && !r.whole) };
};
// the line's words for each stand-in name (lib/mock.ts: 7203.T's base 2,987 on the close of Fri 20 Nov, Mon 23 Nov a
// TSE holiday; 6758.T's stand-in base 57,217, the band of ± 10,000; 7182.T's session before ended before the closing
// auction: base in doubt)
const LINE = { "7203.T": ["2,487–3,487 JPY", "20 Nov close 2,987 ± 500"], "6758.T": ["47,217–67,217 JPY", "20 Nov close 57,217 ± 10,000"], "7182.T": ["not known today", "base in doubt"] };
const SYMS = ["7203.T", "6758.T", "7182.T"];
const CREDIT = " · JPX · personal use";
// WATCHLIST's rows with the chip of slice L-3c (a computer's table, the classic layout's, or the phone's lines): each
// row's symbol, last, words (the chip's and the one-screen line's left out: the row's own), box, cells' boxes, where each
// figure's words stand; the chip where drawn: shown or only drawn for the measure (data-lim-fit), its words, card, box,
// whether it is inside its cell and its row; the symbol's right edge, the name's whole text, whether it is cut, the
// cell's tooltip; in the one-screen layout the line laid over the cell (its name, cut, the symbol whole, one line); on a
// phone the price's foot and whether the chip is clear of the words under the name. With them the switch as the page
// reads it, whether the answer gives 7203.T's row `lim`, the chips on the page and its width
const WL4 = async () => {
  const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((v) => Math.round(v * 100) / 100); };
  const at = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); const q = rg.getBoundingClientRect(); return [Math.round(q.left * 100) / 100, Math.round(q.top * 100) / 100]; };
  const own = (e) => { const c = e.cloneNode(true); c.querySelectorAll(".badge.lim, .wl1, .wl-at, .mp-lim").forEach((x) => x.remove()); return c.textContent; };
  const L = await import("/orrery-market-monitor/src/lib/limit.ts"), M = await import("/orrery-market-monitor/src/lib/mock.ts");
  const sent = M.mockAction("watch_list", {}).rows.find((x) => x.symbol === "7203.T")?.lim?.side ?? null;
  const chipOf = (r, cell) => { const c = r.querySelector(".badge.lim"); if (!c) return null; const q = c.getBoundingClientRect(), k = cell.getBoundingClientRect(), b = r.getBoundingClientRect(), fit = c.parentElement?.dataset.limFit;
    return { shown: fit === "yes" && getComputedStyle(c).visibility === "visible", fit, vis: getComputedStyle(c).visibility, aria: c.getAttribute("aria-hidden"), text: c.textContent, title: c.getAttribute("title"), x: q.left, y: q.top, w: q.width, h: q.height,
      inCell: q.left >= k.left - 0.5 && q.right <= k.right + 0.5 && q.top >= Math.max(k.top, b.top) - 0.5 && q.bottom <= Math.min(k.bottom, b.bottom) + 0.5 }; };
  const tr = [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')];
  const base = { sw: L.devLimitOn(), sent, chips: [...document.querySelectorAll(".badge.lim")].filter((c) => c.parentElement?.dataset.limFit === "yes").length, docW: document.documentElement.scrollWidth };
  if (tr.length) return { ...base, form: "table", rows: tr.map((r) => {
    const nm = r.querySelector("td.nm"), lnk = nm.querySelector(":scope > .lnk"), sym = nm.querySelector(":scope > .mut"), line = nm.querySelector(".wl1");
    const l = line ? { name: line.querySelector(".lnk").textContent, cut: line.querySelector(".lnk").scrollWidth > line.querySelector(".lnk").clientWidth, sym: line.querySelector(".mut").textContent, symWhole: line.querySelector(".mut").getBoundingClientRect().right <= nm.getBoundingClientRect().right + 0.5 && line.querySelector(".mut").scrollWidth <= line.querySelector(".mut").clientWidth + 0.5,
      oneLine: (() => { const ys = [line.querySelector(".lnk"), line.querySelector(".mut"), line.querySelector(".badge.lim")].map((e) => { const q = e.getBoundingClientRect(); return q.top + q.height / 2; }); return Math.max(...ys) - Math.min(...ys) <= 1.5; })() } : null;
    const symE = line ? line.querySelector(".mut") : sym;
    return { sym: sym.textContent, last: r.children[3]?.textContent ?? null, words: [...r.children].map(own), box: R(r), cells: [...r.children].map(R), figs: [...r.children].slice(2).map(at), chip: chipOf(r, nm), symR: symE.getBoundingClientRect().right, full: lnk.textContent, nameCut: lnk.scrollWidth > lnk.clientWidth + 0.5, tip: nm.getAttribute("title"), line: l }; }) };
  return { ...base, form: "phone", rows: [...document.querySelectorAll(".mp-row.starred")].map((r) => {
    const st = r.querySelector(".mp-st"), px = r.querySelector(".mp-px"), kids = [...r.children].filter((c) => !c.classList.contains("mp-lim")), chip = chipOf(r, r);
    if (chip) { const rg = document.createRange(); rg.selectNodeContents(st); chip.clear = [...rg.getClientRects()].filter((q) => q.width > 0.5).every((q) => q.right <= chip.x - 4 || q.bottom <= chip.y + 0.5 || q.top >= chip.y + chip.h - 0.5); }
    return { sym: st ? st.textContent.split(" · ")[0] : null, last: px?.textContent ?? null, words: kids.map(own), box: R(r), cells: kids.map(R), figs: [px, r.querySelector(".mp-chg")].filter(Boolean).map(at), chip, pxB: px ? px.getBoundingClientRect().bottom : null }; }) };
};
// EQUITIES' rows with the chip of slice L-4 (a computer's MOVERS and SCREENER, or the phone's lines): each row's words
// (the chip's and the line laid over the name left out: the row's own), box, cells' boxes, where each figure's words end
// (their right edge and top); the chip where drawn (shown or only drawn for the measure), its words, card, box, whether
// it is inside its cell and its row; MOVERS' line over the name (the name cut, its width against its whole text's (`w7`),
// one line); SCREENER's Last cell (its room beside the price) and the filter line (its height, the limit chips shown, the
// count); on a phone the price figures' foot, the chip's gap under it and whether it is clear of the words under the
// name. With them the switch as the page reads it, whether the answer gives 7203.T's row `lim`, the panels' boxes, the
// chips shown on the page and its width
const EQ5 = async () => {
  const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((v) => Math.round(v * 100) / 100); };
  const txt = (e) => { const host = e.querySelector(".mp-pxv") ?? e, t = [...host.childNodes].find((n) => n.nodeType === 3); const rg = document.createRange(); if (t) rg.selectNodeContents(t); else rg.selectNodeContents(e); return rg.getBoundingClientRect(); };
  const at = (e) => { const q = txt(e); return [Math.round(q.right * 100) / 100, Math.round(q.top * 100) / 100]; };
  const own = (e) => { const c = e.cloneNode(true); c.querySelectorAll(".badge.lim, .wl1, .lim-at, .mp-lim").forEach((x) => x.remove()); return c.textContent; };
  const L = await import("/orrery-market-monitor/src/lib/limit.ts"), M = await import("/orrery-market-monitor/src/lib/mock.ts");
  const sent = M.mockAction("index_stats", { idx: "NK225" }).rows.find((x) => x.symbol === "7203.T")?.lim?.side ?? null;
  const chipOf = (r, cell) => { const c = r.querySelector(".badge.lim"); if (!c) return null; const q = c.getBoundingClientRect(), k = cell.getBoundingClientRect(), b = r.getBoundingClientRect(), fit = c.parentElement?.dataset.limFit;
    return { shown: fit === "yes" && getComputedStyle(c).visibility === "visible", fit, vis: getComputedStyle(c).visibility, aria: c.getAttribute("aria-hidden"), text: c.textContent, title: c.getAttribute("title"), x: q.left, y: q.top, w: q.width, h: q.height,
      inCell: q.left >= k.left - 0.5 && q.right <= k.right + 0.5 && q.top >= Math.max(k.top, b.top) - 0.5 && q.bottom <= Math.min(k.bottom, b.bottom) + 0.5 }; };
  const base = { sw: L.devLimitOn(), sent, chips: [...document.querySelectorAll(".badge.lim")].filter((c) => c.parentElement?.dataset.limFit === "yes").length, docW: document.documentElement.scrollWidth,
    panels: [...document.querySelectorAll("#grid > .panel")].map((p) => [p.dataset.k, ...R(p)]) };
  const mvT = [...document.querySelectorAll("table.eqmv tbody tr")];
  if (mvT.length) {
    const mv = mvT.map((r) => { const nm = r.querySelector("td.c-nm"), line = nm.querySelector(".wl1"), lnk = line?.querySelector(".lnk");
      let l = null;
      if (line) { const t = lnk.firstChild, rg = document.createRange(); rg.setStart(t, 0); rg.setEnd(t, t.textContent.length);
        const ys = [lnk, line.querySelector(".badge.lim")].map((e) => { const q = e.getBoundingClientRect(); return q.top + q.height / 2; });
        l = { cut: lnk.scrollWidth > lnk.clientWidth + 0.5, nameW: lnk.getBoundingClientRect().width, w7: rg.getBoundingClientRect().width, oneLine: Math.max(...ys) - Math.min(...ys) <= 1.5 }; }
      return { name: own(nm).trim(), words: [...r.children].map(own), box: R(r), cells: [...r.children].map(R), figs: [...r.children].slice(2).map(at), chip: chipOf(r, nm), line: l, tip: nm.getAttribute("title") }; });
    const sp = document.querySelector('.panel[data-k="eq-screener"]'), sr = sp.querySelector(".searchrow"), up = document.getElementById("sc-lim-up"), dn = document.getElementById("sc-lim-dn");
    const sc = [...sp.querySelectorAll("tbody tr")].map((r) => { const last = r.children[3]; const cs = getComputedStyle(last), q = last.getBoundingClientRect();
      return { sym: r.children[0].textContent.replace(/^\W+/, "").trim(), words: [...r.children].map(own), box: R(r), cells: [...r.children].map(R), figs: [...r.children].slice(3).map(at), chip: chipOf(r, last), room: Math.round((q.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - txt(last).width) * 100) / 100 }; });
    return { ...base, form: "table", mv, sc, bar: { h: Math.round(sr.getBoundingClientRect().height * 100) / 100, up: up ? getComputedStyle(up).display : null, dn: dn ? getComputedStyle(dn).display : null, cnt: sr.querySelector(".cnt")?.textContent ?? null } };
  }
  return { ...base, form: "phone", rows: [...document.querySelectorAll(".mp-row")].map((r) => {
    const st = r.querySelector(".mp-st"), px = r.querySelector(".mp-px"), chip = chipOf(r, r), fig = px ? txt(px) : null;
    if (chip && st) { const rg = document.createRange(); rg.selectNodeContents(st); chip.clear = [...rg.getClientRects()].filter((q) => q.width > 0.5).every((q) => q.right <= chip.x - 4 || q.bottom <= chip.y + 0.5 || q.top >= chip.y + chip.h - 0.5); }
    if (chip && fig) chip.gap = Math.round((chip.y - fig.bottom) * 100) / 100;
    return { sym: st ? st.textContent.split(" · ")[0] : null, star: r.classList.contains("starred"), words: [...r.children].map(own), box: R(r), cells: [...r.children].map(R), figs: [px, r.querySelector(".mp-chg")].filter(Boolean).map(at), chip, pxR: px ? Math.round(fig.right * 100) / 100 : null }; }) };
};
// rows (or lines) of two sides that differ: another symbol, another box, a cell or a figure moved by more than 0.05 px,
// or other words
const MOVED = (a, b) => a.map((r, i) => { const o = b[i]; return !o || j(r.box) !== j(o.box) || r.cells.length !== o.cells.length || r.cells.some((q, k) => q.some((v, n) => Math.abs(v - o.cells[k][n]) > 0.05)) || r.figs.some((f, k) => Math.abs(f[0] - o.figs[k][0]) > 0.05 || Math.abs(f[1] - o.figs[k][1]) > 0.05) || j(r.words) !== j(o.words) ? (r.sym ?? r.name ?? String(i)) : null; }).filter((x) => x !== null);
const PANELS = (a, b) => a.panels.filter((p, i) => { const o = b.panels[i]; return !o || p[0] !== o[0] || p.slice(1).some((v, k) => Math.abs(v - o[k + 1]) > 0.05); }).map((p) => p[0]);
const CARD = ["LIMIT UP (ストップ高)", "last 3,487 JPY at 09:30 SGT (10:30 JST) is its session's upper limit", "since 09:12 SGT (10:12 JST)", "daily limits 2,487–3,487: base 2,987 (close of 20 Nov) ± 500", "JPX daily price limits, read 21 Nov 2026 · personal use", "Yahoo Finance, about 20 min late: it may have left the limit since", "a bid at the limit with no trade is not shown"];
const PHONE = { ...devices["iPhone 13"] }, P320 = { ...devices["iPhone SE"], viewport: { width: 320, height: 640 } };
const C1440 = { viewport: { width: 1440, height: 900 } }, C1280 = { viewport: { width: 1280, height: 720 } }, C1179 = { viewport: { width: 1179, height: 540 } }, ONE = { size: "AUTO", compact: true, v: 2 };

(async () => {
  const b = await chromium.launch();
  try {
    if (PART === 1) {
      console.log("\n[1] the stock page on a computer at Tue 24 Nov 10:50 JST: the chip first among the head's tags, its card, its box a badge's, the head and the chart as without it");
      for (const [what, opts, prefs] of [["1440x900, scrolling", C1440, null], ["1440x900, one-screen", C1440, ONE], ["1280x720, scrolling", C1280, null]]) {
        const { ctx, p, errs } = await open(b, opts, { prefs });
        await p.waitForSelector(".mtile.cp.large .badge.lim", { timeout: 8000 }).catch(() => undefined);
        await p.waitForSelector(".mtile.cp.large .uplot canvas", { timeout: 8000 }).catch(() => undefined);
        const h = await p.evaluate(HEAD);
        await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(150);
        const h0 = await p.evaluate(HEAD);
        const parts = h.chip ? CARD.filter((x) => !h.chip.title?.includes(x)) : CARD;
        ck(`${what}: the chip "${h.chip?.text}" is first among the head's tags (${h.first}), filled, up; its card holds every part (${parts.length} missing): "${h.chip?.title}"`, !!h.chip && h.chip.text === "LIMIT UP" && /\bbadge lim up\b/.test(h.first ?? "") && parts.length === 0, { chip: h.chip, first: h.first, parts });
        ck(`${what}: the chip is ${r1(h.chip?.h ?? 0)} px tall, the DELAYED badge beside it ${r1(h.badge?.h ?? 0)} px (within 0.1 px), and whole`, !!h.chip && !!h.badge && Math.abs(h.chip.h - h.badge.h) <= 0.1 && h.chip.whole, { chip: h.chip, badge: h.badge });
        const dy = (a, b0) => (a && b0 ? Math.abs(a.y - b0.y) + Math.abs(a.x - b0.x) : 99);
        ck(`${what}: the head is no taller with the chip (${r1(h.vl?.h ?? 0)} px against ${r1(h0.vl?.h ?? 0)}), the price and the change where they stand without it (moved ${r1(dy(h.px, h0.px))} and ${r1(dy(h.ch, h0.ch))} px), the chart at the same top (${r1(h.chart?.y ?? 0)} against ${r1(h0.chart?.y ?? 0)}) and as tall (${r1(h.canvas?.h ?? 0)} against ${r1(h0.canvas?.h ?? 0)})`,
          !!h.vl && Math.abs(h.vl.h - h0.vl.h) <= 0.5 && dy(h.px, h0.px) <= 0.5 && dy(h.ch, h0.ch) <= 0.5 && Math.abs(h.chart.y - h0.chart.y) <= 0.5 && !!h.canvas && !!h0.canvas && Math.abs(h.canvas.h - h0.canvas.h) <= 0.5, { vl: [h.vl, h0.vl], px: [h.px, h0.px], ch: [h.ch, h0.ch], chart: [h.chart?.y, h0.chart?.y], canvas: [h.canvas, h0.canvas] });
        const k = await p.evaluate(KEY, "7203.T"), m = /^daily limits ([\d,]+–[\d,]+): base ([\d,]+) \(close of (\d+ \w+)\) ± ([\d,]+)$/.exec(k.chipCard ?? "");
        ck(`${what}: KEY DATA's Daily limits line has the chip card's figures, base and day, from the same answer ("${k.v}" · "${k.src}"; the card: "${k.chipCard}")`, !!m && k.v === `${m[1]} JPY` && k.src === `${m[3]} close ${m[2]} ± ${m[4]}`, { k, m });
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }

      console.log("\n[1b] KEY DATA's Daily limits line on a computer: its words; against the page without it no other label on more lines, every value cell where it is and as wide, no row of live's taller, the line two lines at most; no row of KEY DATA leaves the first view");
      for (const [what, opts, prefs] of [["1440x900", C1440, null], ["1280x720", C1280, null], ["1440x900 one-screen", C1440, ONE], ["1280x720 one-screen", C1280, ONE], ["1440x900 S", C1440, { size: "S", compact: false, v: 2 }], ["1280x720 M", C1280, { size: "M", compact: false, v: 2 }], ["1440x900 XL", C1440, { size: "XL", compact: false, v: 2 }], ["1179x540 one-screen", { viewport: { width: 1179, height: 540 } }, ONE]]) {
        const { ctx, p, errs } = await open(b, opts, { prefs });
        for (const sym of SYMS) {
          if (sym !== "7203.T") { await p.goto("about:blank"); await p.goto(`${MOCK}#asset/${sym}`, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700); }
          await p.waitForSelector("#st-key tr", { timeout: 8000 }).catch(() => undefined); await p.waitForSelector("#st-limits", { timeout: 4000 }).catch(() => undefined); await p.waitForTimeout(300);
          const k = await p.evaluate(KEY, sym), on = await p.evaluate(KD);
          await p.addStyleTag({ content: HIDE_KEY }); await p.waitForTimeout(200);
          const off = await p.evaluate(KD); await p.evaluate(UNHIDE_KEY);
          const [v, src] = LINE[sym], c = B1(on, off);
          ck(`${what} ${sym}: KEY DATA's Daily limits line reads "${k.v}" · "${k.src}" (the page's own words for the answer's limits: "${k.want?.v}" · "${k.want?.src}"), its tooltip the base's close or the whole reason with JPX's credit and personal use ("${k.tip}")`,
            !!k.want && k.v === v && k.src === src && k.v === k.want.v && k.src === k.want.src && k.tip === k.want.tip && /JPX daily price limits/.test(k.tip ?? "") && /personal use/.test(k.tip ?? "") && (sym === "7182.T" ? !!k.whole && (k.tip ?? "").includes(k.whole) : (k.tip ?? "").includes("(close of 20 Nov)")) && k.label === "Daily limits" && (k.tip ?? "").startsWith("Daily limits of 24 Nov (today)"), k);
          ck(`${what} ${sym}: the line widens nothing (B-1): against the page without it no other label on more lines (${c.wrapped.length}: ${c.wrapped.join("; ") || "none"}), every value cell where it is and as wide within 0.05 px (${c.moved.length} moved), no row of live's taller (${c.grown.length}), the line two lines at most (its label and base or reason ${on?.lim?.kl}, its value ${on?.lim?.vl}; ${on?.lim?.h} px)`,
            !!on?.lim && c.same && c.wrapped.length === 0 && c.moved.length === 0 && c.grown.length === 0 && on.lim.kl <= 2 && on.lim.vl <= 1, { c, lim: on?.lim });
          const allWhole = off?.rows.every((r) => r.whole);   // a one-screen panel whose every row of live is in view shows the line whole too
          ck(`${what} ${sym}: no row of KEY DATA leaves the first view (${c.lost.length}: ${c.lost.join("; ") || "none"}), ${on?.inView} whole rows in it against ${off?.inView} without the line${prefs?.compact ? `, the line ${on?.lim?.whole ? "whole" : "not whole"} in its panel` : ""}${what === "1440x900" ? `, NEWS's first headline whole as without it (${on?.news1} against ${off?.news1})` : ""}; NEWS's panel head at ${on?.newsHead?.top ?? "–"} to ${on?.newsHead?.bottom ?? "–"} px against ${off?.newsHead?.top ?? "–"} to ${off?.newsHead?.bottom ?? "–"} in a first view of ${on?.vh} px`,
            !!on?.lim && c.same && c.lost.length === 0 && on.inView >= off.inView && (!prefs?.compact || on.lim.whole || !allWhole) && (what !== "1440x900" || !off.news1 || on.news1), { c, on: [on?.inView, on?.news1, on?.newsHead], off: [off?.inView, off?.news1, off?.newsHead] });
        }
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
      // [1d] the session the line's limits are for (the page verifier's L3b-B1 and PM A's B of L-3b, 30 Nov 2026): the
      // server's `limits` are those of the print's session (limitrow.ts), which before Tokyo's first trade of a day, on
      // a weekend and on a holiday is the last session, not today. By hand (lib/mock.ts): at Tue 24 Nov 08:50 JST the
      // print is Fri 20 Nov's close (Mon 23 Nov a TSE holiday), so the limits are 20 Nov's, on Thu 19 Nov's close 2,987
      // ± 500 (Tuesday's would rest on Friday's 3,487 ± 700: 2,787–4,187); at Sat 28 Nov 12:00 JST the print is Fri 27
      // Nov's, the month's second-to-last session, so not known for 27 Nov; at 10:50 JST on 24 Nov they are today's.
      // 8035.T traded outside the limits worked out on 20 Nov ('beyond': the re-check's R-a of L-3b, whose words read
      // "not those today" under "Daily limits of 20 Nov").
      console.log("\n[1d] KEY DATA's Daily limits line names the session its limits are for: 'today' only on that day in Tokyo (Tue 24 Nov 08:50 JST, Sat 28 Nov 12:00 JST, Tue 24 Nov 10:50 JST)");
      const SAT = "2026-11-28T03:00:00Z", PRE = "2026-11-23T23:50:00Z";
      const D1 = [
        [PRE, "7203.T", { label: "Daily limits of 20 Nov", v: "2,487–3,487 JPY", src: "19 Nov close 2,987 ± 500", head: "Daily limits of 20 Nov: 2,487–3,487 JPY, base 2,987 (close of 19 Nov) ± 500" }],
        [PRE, "7182.T", { label: "Daily limits of 20 Nov", v: "not known", src: "base in doubt", head: "Daily limits of 20 Nov not known: the base may not be JPX's" }],
        [SAT, "7203.T", { label: "Daily limits of 27 Nov", v: "not known", src: "month's ex-date", head: "Daily limits of 27 Nov not known: the month's second-to-last session" }],
        [PRE, "8035.T", { label: "Daily limits of 20 Nov", v: "not known", src: "traded outside them", head: "Daily limits of 20 Nov not known: a trade was outside the limits worked out, so JPX's are not those" }],
        [AT, "7203.T", { label: "Daily limits", v: "2,487–3,487 JPY", src: "20 Nov close 2,987 ± 500", head: "Daily limits of 24 Nov (today): 2,487–3,487 JPY, base 2,987 (close of 20 Nov) ± 500" }],
        [AT, "7182.T", { label: "Daily limits", v: "not known today", src: "base in doubt", head: "Daily limits of 24 Nov (today) not known: the base may not be JPX's" }],
      ];
      for (const [at, sym, w] of D1) {
        const when = at === PRE ? "Tue 24 Nov 08:50 JST" : at === SAT ? "Sat 28 Nov 12:00 JST" : "Tue 24 Nov 10:50 JST";
        // a computer: the label, the value, the line under the label and the row's tooltip
        {
          const { ctx, p, errs } = await open(b, C1440, { at, hash: `#asset/${sym}` });
          await p.waitForSelector("#st-limits", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(300);
          const k = await p.evaluate(KEY, sym), today = at === AT;
          ck(`${when}, a computer, ${sym}: the line reads "${k.label}" · "${k.v}" · "${k.src}", its tooltip "${(k.tip ?? "").slice(0, 120)}…" (want "${w.label}" · "${w.v}" · "${w.src}", the tooltip from "${w.head}"); "today" ${today ? "only for today's session" : "nowhere"}`,
            k.label === w.label && k.v === w.v && k.src === w.src && (k.tip ?? "").replace(/ /g, " ").startsWith(w.head) && /JPX daily price limits/.test(k.tip ?? "") && (today || !/today/i.test(`${k.label} ${k.v} ${k.src} ${k.tip}`)), k);
          ck(`${when}, a computer, ${sym}: no page errors`, errs.length === 0, errs); await ctx.close();
        }
        // a phone's screen (the phone layout on iPhone 13, and the classic layout at 320 px): the line, and the sheet a tap opens
        for (const [form, opts, q] of [["the phone layout, iPhone 13", PHONE, ""], ["the classic layout, 320x640", P320, "?phone=old"]]) {
          const { ctx, p, errs } = await open(b, opts, { at, hash: `${q}#asset/${sym}` });
          await p.waitForSelector("#st-limits", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(300);
          const k = await p.evaluate(KEY, sym), today = at === AT;
          await p.locator('#st-key tr:has(#st-limits) .klim[role="button"]').click({ timeout: 3000 }).catch(() => undefined); await p.waitForSelector("#limits-card", { timeout: 3000 }).catch(() => undefined);
          const sheet = await p.evaluate(() => { const x = document.getElementById("limits-card"); return x ? [...x.querySelectorAll("p")].map((e) => e.textContent.replace(/ /g, " ")) : null; });
          ck(`${when}, ${form}, ${sym}: the line reads "${k.label}" · "${k.v}" · "${k.src}", the sheet "${sheet?.[0]}" (want "${w.label}" · "${w.v}" · "${w.src}${CREDIT}", the sheet from "${w.head}"); "today" ${today ? "only for today's session" : "nowhere"}`,
            k.label === w.label && k.v === w.v && k.src === w.src + CREDIT && !!sheet && sheet[0].startsWith(w.head) && (today || !/today/i.test(`${k.label} ${k.v} ${k.src} ${sheet.join(" ")}`)), { k, sheet });
          ck(`${when}, ${form}, ${sym}: no page errors`, errs.length === 0, errs); await ctx.close();
        }
      }
      // every sentence the line and the chip's card can give, for every reason, read for a session that is not today
      // (the re-check's R-a and N of L-3b): before Tokyo opens (Tue 24 Nov 08:50 JST, 20 Nov's print) and on a Saturday
      // (28 Nov, 27 Nov's), the line's label, value, the words under its label, its tooltip and its sheet, for each reason
      // and for known limits, and the chip's card of a session closed at its limit: no "today" and no "the day" in any
      {
        const { ctx, p, errs } = await open(b, C1440, { at: PRE, hash: "#asset/7203.T" });
        const sc = await p.evaluate(async () => {
          const L = await import("/orrery-market-monitor/src/lib/limit.ts"), out = {};
          const clocks = [["2026-11-23T23:50:00Z", "2026-11-20T06:00:00Z", "2026-11-19"], ["2026-11-28T03:00:00Z", "2026-11-27T06:00:00Z", "2026-11-26"]];
          for (const why of [...Object.keys(L.WHY_WORDS), "known"]) for (const [now, at, bd] of clocks) {
            const l = why === "known" ? { upper: 3487, lower: 2487, base: 2987, baseDay: bd, width: 500, why: null } : { upper: null, lower: null, base: null, baseDay: null, width: null, why };
            const x = L.limitsLine(l, at, new Date(now));
            (out[why] ??= []).push([x.label, x.value, x.sub, x.tip, ...x.card].join(" | ").replace(/\u00a0/g, " "));
          }
          out["the chip's card, closed"] = clocks.map(([, at, bd]) => L.limCard({ side: "up", price: 3487, base: 2987, width: 500, at, closed: true }, { baseDay: bd }).join(" | "));
          return out;
        });
        for (const [why, words] of Object.entries(sc)) {
          const bad = words.filter((w) => /\btoday\b|\bthe day\b/i.test(w));
          ck(`${why === "known" ? "known limits" : why.startsWith("the chip") ? why : `the reason '${why}'`}, for 20 Nov's session before Tokyo opens and 27 Nov's on a Saturday: no "today" or "the day" in "${words[0].slice(0, 160)}…"`, words.length === 2 && bad.length === 0, bad);
        }
        ck("every reason's words read for another session: no page errors", errs.length === 0, errs); await ctx.close();
      }
      // the label naming another session's day widens nothing: against the page without the line, at the narrowest
      // computers' label column (1179x540 one-screen, 1280x720) and on the narrowest phones (320 px, the classic layout
      // at 320 px), for the five-digit base too
      for (const [what, opts, prefs, q] of [["1179x540 one-screen", { viewport: { width: 1179, height: 540 } }, ONE, ""], ["1280x720", C1280, null, ""], ["the phone layout, 320x640", P320, null, ""], ["the classic layout, 320x640", P320, null, "?phone=old"]]) {
        const { ctx, p, errs } = await open(b, opts, { at: PRE, prefs, hash: `${q}#asset/7203.T` });
        for (const sym of ["7203.T", "6758.T"]) {
          if (sym !== "7203.T") { await p.goto("about:blank"); await p.goto(`${MOCK}${q}#asset/${sym}`, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700); }
          await p.waitForSelector("#st-limits", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(300);
          const k = await p.evaluate(KEY, sym), on = await p.evaluate(KD);
          await p.addStyleTag({ content: HIDE_KEY }); await p.waitForTimeout(200);
          const off = await p.evaluate(KD); await p.evaluate(UNHIDE_KEY); await p.waitForTimeout(150);
          const c = B1(on, off), phone = !!q || what.startsWith("the phone");
          ck(`Tue 24 Nov 08:50 JST, ${what}, ${sym} ("${k.label}" · "${k.v}"): against the page without the line no other label on more lines (${c.wrapped.length}), every value cell where it is and as wide within 0.05 px (${c.moved.length} moved${c.moved.length ? `: ${c.moved.join("; ")}` : ""}), no row of live's taller (${c.grown.length}), nothing of the table outside its card or the screen (${on?.outside?.length}), no row of KEY DATA out of the first view (${c.lost.length})${phone ? "" : `, the line two lines at most (${on?.lim?.kl})`}`,
            k.label === "Daily limits of 20 Nov" && !!on?.lim && c.same && c.wrapped.length === 0 && c.moved.length === 0 && c.grown.length === 0 && c.lost.length === 0 && on.outside.length === 0 && on.docW <= on.vw && (phone || (on.lim.kl <= 2 && on.lim.vl <= 1)), { c, lim: on?.lim, outside: on?.outside, label: k.label });
        }
        ck(`Tue 24 Nov 08:50 JST, ${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
    }

    if (PART === 3) {
      console.log("\n[1c] KEY DATA's Daily limits line on a phone's screen: its words with JPX's credit on the line; nothing of the table outside its card or the screen, every other row's value cell where it is; a tap opens it whole");
      const PH = (w, h) => ({ ...devices["iPhone 13"], viewport: { width: w, height: h } });
      for (const [what, opts, q, home] of [["the phone layout, 320x640", P320, "", false], ["the phone layout, 375x667", PH(375, 667), "", false], ["the phone layout, iPhone 13 (390x664)", PHONE, "", false], ["the phone layout, 430x932", PH(430, 932), "", false],
        ["the Home Screen frame, 390x844", PH(390, 844), "", true], ["the Home Screen frame, 320x568", { ...devices["iPhone SE"], viewport: { width: 320, height: 568 } }, "", true], ["the classic layout, iPhone 13 (390x664)", PHONE, "?phone=old", false], ["the classic layout, 320x640", P320, "?phone=old", false]]) {
        const { ctx, p, errs } = await open(b, opts, { home, hash: `${q}#asset/7203.T` });
        for (const sym of SYMS) {
          if (sym !== "7203.T") { await p.goto("about:blank"); await p.goto(`${MOCK}${q}#asset/${sym}`, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700); }
          await p.waitForSelector("#st-key tr", { timeout: 8000 }).catch(() => undefined); await p.waitForSelector("#st-limits", { timeout: 4000 }).catch(() => undefined); await p.waitForTimeout(300);
          const k = await p.evaluate(KEY, sym), on = await p.evaluate(KD);
          await p.addStyleTag({ content: HIDE_KEY }); await p.waitForTimeout(200);
          const off = await p.evaluate(KD); await p.evaluate(UNHIDE_KEY); await p.waitForTimeout(150);
          const [v, src] = LINE[sym], c = B1(on, off);
          ck(`${what} ${sym}: KEY DATA's Daily limits line reads "${k.v}" · "${k.src}", JPX's credit and personal use on the line itself (the page's own words for the answer's limits: "${k.want?.v}" · "${k.want?.src}")`,
            !!k.want && k.v === v && k.src === src + CREDIT && k.v === k.want.v && k.src === k.want.src + CREDIT, k);
          ck(`${what} ${sym}: nothing of the table outside its card or the screen (${on?.outside?.length}${on?.outside?.length ? `: ${on.outside.join("; ")}` : ""}; the table ends at ${on?.tableR} px, its card inside at ${on?.cardR}, the screen ${on?.vw} px and the page ${on?.docW} wide), and against the page without the line every other row's value cell where it is and as wide within 0.05 px (${c.moved.length} moved${c.moved.length ? `: ${c.moved.join("; ")}` : ""}), no other label on more lines (${c.wrapped.length}), no row of live's taller (${c.grown.length})`,
            !!on?.lim && c.same && on.outside.length === 0 && on.tableR <= on.cardR + 0.5 && on.docW <= on.vw && c.moved.length === 0 && c.wrapped.length === 0 && c.grown.length === 0, { c, on: on && { tableR: on.tableR, cardR: on.cardR, vw: on.vw, docW: on.docW, outside: on.outside, lim: on.lim }, off: off && { tableR: off.tableR, docW: off.docW } });
          // a tap on the line (its label's cell takes it): the sheet with the whole line, the reason's whole sentence where
          // the limits are not known, and the source; the reach of the tap
          const reach = await p.evaluate(() => { const e = document.querySelector('#st-key tr:has(#st-limits) .klim[role="button"]'); if (!e) return null; const s = getComputedStyle(e, "::before"); let a = e.parentElement; while (a && getComputedStyle(a).position === "static") a = a.parentElement; const q = a?.getBoundingClientRect(); return { w: q?.width ?? 0, h: q?.height ?? 0, by: a?.tagName.toLowerCase() ?? null, cover: s.position === "absolute" && s.content !== "none" && !!a && (a.tagName === "TD" || a.tagName === "TR") && !!a.querySelector("#st-limits-src") }; });
          if (reach) { await p.locator('#st-key tr:has(#st-limits) .klim[role="button"]').click({ timeout: 3000 }).catch(() => undefined); await p.waitForSelector("#limits-card", { timeout: 3000 }).catch(() => undefined); }
          const sheet = await p.evaluate(() => { const x = document.getElementById("limits-card"); return x ? { text: x.textContent.replace(/ /g, " "), ox: x.scrollWidth - x.clientWidth } : null; });
          const missing = k.want ? k.want.card.filter((x) => !sheet?.text.includes(x)) : ["no words"];
          ck(`${what} ${sym}: a tap on the line opens it whole (${missing.length} of its parts missing${sym === "7182.T" ? `; the reason whole: ${!!k.whole && !!sheet?.text.includes(k.whole)}` : ""}; JPX's source and personal use: ${/JPX daily price limits/.test(sheet?.text ?? "") && /personal use/.test(sheet?.text ?? "")}), nothing in it sideways (${sheet?.ox}); the tap's reach ${Math.round((reach?.w ?? 0) * 10) / 10} x ${Math.round((reach?.h ?? 0) * 10) / 10} px (44 x 44 or more), the line's whole cell or row (${reach?.by})`,
            !!sheet && missing.length === 0 && (sym !== "7182.T" || (!!k.whole && sheet.text.includes(k.whole))) && /JPX daily price limits/.test(sheet.text) && /personal use/.test(sheet.text) && sheet.ox <= 0 && !!reach && reach.w >= 43.5 && reach.h >= 43.5 && reach.cover, { sheet, missing, reach });
          await p.keyboard.press("Escape"); await p.waitForTimeout(250);
        }
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
    }
    if (PART === 1) {
      console.log("\n[2b] the stock page's card before Tokyo opens: Friday's close at the limit, its base Thursday's close, by date");
      {
        const { ctx, p, errs } = await open(b, C1440, { at: "2026-11-23T23:50:00Z" });
        await p.waitForSelector(".mtile.cp.large .badge.lim", { timeout: 8000 }).catch(() => undefined);
        const h = await p.evaluate(HEAD);
        ck(`Tue 24 Nov 08:50 JST: 7203.T's chip reads Friday's close at the limit on the base of Thursday's close, by date (${h.chip ? `"${h.chip.title}"` : "no chip"})`, !!h.chip && h.chip.title.startsWith("closed at LIMIT UP (ストップ高) · 20 Nov · last 3,487 JPY at 20 Nov 14:30 SGT (15:30 JST)") && h.chip.title.includes("base 2,987 (close of 19 Nov) ± 500"), h.chip);
        ck("no page errors", errs.length === 0, errs); await ctx.close();
      }

      console.log("\n[3] the stock page on a phone: the chip first among the tags, the head at most 19 px taller, nothing cut, its card a tap away");
      for (const [what, opts] of [["iPhone 13", PHONE], ["320x640", P320]]) {
        const { ctx, p, errs } = await open(b, opts);
        await p.waitForSelector(".mp-hero .badge.lim", { timeout: 8000 }).catch(() => undefined);
        const h = await p.evaluate(HEAD);
        // what takes a tap on the chip, as e2e/layout-guard.cjs measures it (its ::after reach), and whether that reach lies
        // over any figure of the head (hit-tested in the middle of each figure's line, as the guard's occlusion probe does)
        const reach = await p.evaluate(() => {
          const c = document.querySelector(".mp-hero .badge.lim"); if (!c) return null;
          const q = c.getBoundingClientRect(), s = getComputedStyle(c, "::after"), px = (v) => parseFloat(v);
          const L = q.left + px(s.left), R = q.right - px(s.right), T = q.top + px(s.top), B = q.bottom - px(s.bottom);
          const over = [];
          const tw = document.createTreeWalker(document.querySelector(".mp-hero"), NodeFilter.SHOW_TEXT);
          for (let n = tw.nextNode(); n; n = tw.nextNode()) { if (!/\d/.test(n.data) || c.contains(n)) continue; const rg = document.createRange(); rg.selectNodeContents(n);
            for (const r of rg.getClientRects()) for (const fx of [0.12, 0.5, 0.88]) { const x = r.left + r.width * fx, y = r.top + r.height / 2; if (x >= L && x <= R && y >= T && y <= B) over.push(n.data.trim()); } }
          // and what is above the chip (the drop-downs over the card): the reach must not lie over them
          const picks = [...document.querySelectorAll(".mp-picks .pick, .mp-picks select")].map((e) => e.getBoundingClientRect()).filter((r) => r.bottom > T && r.top < B && r.right > L && r.left < R).length;
          return { w: R - L, h: B - T, over: [...new Set(over)], picks };
        });
        await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(150);
        const h0 = await p.evaluate(HEAD);
        await p.evaluate(() => { const s = document.querySelector("style:last-of-type"); if (s && /badge\.lim/.test(s.textContent)) s.remove(); }); await p.waitForTimeout(150);
        const grew = (h.chart?.y ?? 0) - (h0.chart?.y ?? 0);
        ck(`${what}: the chip "${h.chip?.text}" first among the tags (${h.first}), ${r1(h.chip?.h ?? 0)} px tall against the DELAYED badge's ${r1(h.badge?.h ?? 0)} (within 0.1 px), whole and inside the card (${r1(h.chip?.r ?? 0)} <= ${r1(h.tile?.r ?? 0)})`, !!h.chip && /\bbadge lim up\b/.test(h.first ?? "") && Math.abs(h.chip.h - h.badge.h) <= 0.1 && h.chip.whole && h.chip.r <= h.tile.r + 0.5 && h.chip.x >= h.tile.x - 0.5, { chip: h.chip, badge: h.badge, tile: h.tile });
        const tagsIn = await p.evaluate(() => { const t = document.querySelector(".mp-hero .mtile.cp"), q = t.getBoundingClientRect(); return [...t.querySelectorAll(".tags > *")].every((e) => { const r = e.getBoundingClientRect(); return r.left >= q.left - 0.5 && r.right <= q.right + 0.5; }); });
        ck(`${what}: every badge and the stamp of the head inside the card (${tagsIn})`, tagsIn, h.tags);
        ck(`${what}: the head grows ${r1(grew)} px with the chip (at most 19: the price and the chart move down by it), nothing sideways (${await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)})`, grew >= 0 && grew <= 19 && (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, { grew, vl: [h.vl, h0.vl] });
        ck(`${what}: what takes a tap on the chip is ${r1(reach?.w ?? 0)} x ${r1(reach?.h ?? 0)} px (44 x 44 or more), over no figure (${reach?.over.join(", ") || "none"}) and no drop-down (${reach?.picks})`, !!reach && reach.w >= 43.5 && reach.h >= 43.5 && reach.over.length === 0 && reach.picks === 0, reach);
        if (h.chip) { await p.locator(".mp-hero .badge.lim").click(); await p.waitForSelector("#lim-card", { timeout: 5000 }).catch(() => undefined); }
        const card = await p.evaluate(() => { const s = document.getElementById("lim-card"); return s ? { text: s.textContent, ox: s.scrollWidth - s.clientWidth } : null; });
        const missing = card ? CARD.filter((x) => !card.text.includes(x)) : CARD;
        ck(`${what}: a tap on the chip opens its card with every part (${missing.length} missing), ストップ高 in it`, !!card && missing.length === 0 && card.text.includes("ストップ高"), { card, missing });
        await p.keyboard.press("Escape"); await p.waitForTimeout(200);
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
    }

    if (PART === 2) {
      console.log("\n[3b] the classic phone layout (the computer's pages on a phone's screen): no chip and nothing of it; with the switch on the page is the page with the switch off on the same answers, word for word and box for box, and so is its first view (the MOCK PREVIEW bar hidden, as the live site has none)");
      const CLOCKS = [["at the limit, 10:50 JST", AT], ["closed at it, 08:50 JST", "2026-11-23T23:50:00Z"]];
      for (const [w, tall] of [[320, 568], [360, 640], [375, 667], [390, 664]]) for (const [when, at] of CLOCKS) {
        const what = `${w}x${tall}, ${when}`, got = {};
        for (const sw of [true, false]) {
          const { ctx, p, errs } = await open(b, { ...devices["iPhone 13"], viewport: { width: w, height: tall } }, { at, on: sw, feed: !sw, hash: "?phone=old#asset/7203.T" });
          await p.waitForSelector(".mtile.cp.large .uplot canvas", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(300);
          await p.addStyleTag({ content: NOBAR + HIDE_KEY }); await p.waitForTimeout(300);
          const side = await p.evaluate(SIDE).catch((e) => ({ error: String(e) })), m = await p.evaluate(PAGE).catch((e) => ({ error: String(e) }));
          // a tap where the chip stood, on the first of the head's tags: nothing of the chip opens
          await p.locator(".mtile.cp.large .tags > *").first().tap({ timeout: 3000 }).catch(() => undefined); await p.waitForTimeout(250);
          const tapCard = await p.evaluate(() => !!document.getElementById("lim-card")).catch(() => null);
          got[sw] = { words: [], boxes: [], names: [], tags: [], whole: [], ...m, side, tapCard, errs }; await ctx.close();
        }
        const on = got[true], off = got[false];
        ck(`${what}: with the switch on (the page reads it on: ${on.side.sw}; its answer carries the print at its limit: ${on.side.sent}; the head's price ${on.px}) no chip and nothing of it: ${on.chips} chips, ${on.lead} tiles grown for one (--lead-x "${on.leadX}"), and a tap on the first of the head's tags ("${on.tags[0]}") opens no card (${on.card || on.tapCard})`,
          on.side.sw === true && on.side.sent === "up" && on.px === "3,487" && on.chips === 0 && on.lead === 0 && on.leadX === "" && on.card === false && on.tapCard === false, { side: on.side, px: on.px, chips: on.chips, lead: on.lead, leadX: on.leadX, card: [on.card, on.tapCard], tags: on.tags, error: on.error });
        const words = on.words.map((x, i) => [x, off.words[i]]).filter(([x, y]) => x !== y), boxes = on.boxes.map((x, i) => [on.names[i], x, off.boxes[i]]).filter(([, x, y]) => x !== y);
        ck(`${what}: KEY DATA's Daily limits line hidden, every word and every box as with the switch off on the same answers (that page reads the switch off: ${off.side.sw === false}; its answer carries the same print at its limit: ${off.side.sent}, the head's price ${off.px}): ${words.length} of ${on.words.length} lines of words differ and ${boxes.length} of ${on.boxes.length} elements' boxes (${off.boxes.length} elements with it off); the head ${on.head} px against ${off.head}, the chart's tile ${on.tile} against ${off.tile}, the chart ${on.canvas} against ${off.canvas}, the page ${on.docH} px high against ${off.docH} and ${on.docW} wide against ${off.docW}`,
          off.side.sw === false && off.side.sent === "up" && off.px === "3,487" && off.chips === 0 && on.words.length > 50 && on.words.length === off.words.length && words.length === 0 && on.boxes.length > 500 && on.boxes.length === off.boxes.length && boxes.length === 0
            && on.head > 0 && on.head === off.head && on.tile === off.tile && on.canvas > 0 && on.canvas === off.canvas && on.docH === off.docH && on.docW === off.docW, { side: off.side, words: words.slice(0, 6), boxes: boxes.slice(0, 8), n: [on.boxes.length, off.boxes.length], tags: [on.tags, off.tags], head: [on.head, off.head], tile: [on.tile, off.tile], canvas: [on.canvas, off.canvas], docH: [on.docH, off.docH], error: on.error ?? off.error });
        const lost = off.whole.filter((x) => !on.whole.includes(x)), gained = on.whole.filter((x) => !off.whole.includes(x));
        ck(`${what}: the first view as with the switch off, the MOCK PREVIEW bar hidden as the live site has none (its height ${on.bar}/${off.bar} px): the same ${off.whole.length} rows, panels and tiles whole in its ${on.vh} px (${on.whole.length}; lost ${lost.length}${lost.length ? `: ${lost.join("; ")}` : ""}; more ${gained.length}), the foot of the chart's panel at ${on.foot} px against ${off.foot} (${on.foot <= on.vh + 0.5 ? "whole" : "cut"}, ${off.foot <= off.vh + 0.5 ? "whole" : "cut"} with it off)`,
          on.bar === 0 && off.bar === 0 && on.vh === tall && off.vh === tall && j(on.whole) === j(off.whole) && on.foot > 0 && on.foot === off.foot, { bar: [on.bar, off.bar], lost, gained, foot: [on.foot, off.foot], vh: [on.vh, off.vh], whole: [on.whole, off.whole] });
        ck(`${what}: no page errors`, on.errs.length === 0 && off.errs.length === 0, [on.errs, off.errs]);
      }

      console.log("\n[3c] the stock page's chart as tall as with the switch off on the same answers (the live site's page) wherever the chip shows on a phone's screen, at the limit and closed at it; the head a line taller only where the chip takes it to another line; first views with the MOCK PREVIEW bar hidden");
      const FRAME = (w, h, dev = devices["iPhone 13"]) => [`the Home Screen frame, ${w}x${h}`, { ...dev, viewport: { width: w, height: h } }, "", true];
      for (const [what, opts, q, home] of [FRAME(430, 932), FRAME(393, 852, devices["iPhone 15 Pro"]), FRAME(390, 844), FRAME(375, 667), FRAME(320, 568), ["the phone layout, iPhone 13", PHONE, "", false], ["the phone layout, 320x640", P320, "", false]]) {
        // the switch on and off side by side, at the same size, at both clocks, the off side on the same answers
        const got = await Promise.all(CLOCKS.flatMap(([, at]) => [true, false].map(async (sw) => {
          const { ctx, p, errs } = await open(b, opts, { at, on: sw, feed: !sw, home, hash: `${q}#asset/7203.T` });
          await p.waitForSelector(".mtile.cp.large .uplot canvas", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(300);
          await p.addStyleTag({ content: NOBAR }); await p.waitForTimeout(300);
          const side = await p.evaluate(SIDE).catch((e) => ({ error: String(e) })), m = await p.evaluate(CHART).catch((e) => ({ error: String(e) })); await ctx.close(); return { ...m, side, errs };
        })));
        for (const [k, [when]] of CLOCKS.entries()) {
          const on = got[2 * k], off = got[2 * k + 1], grew = (on.head ?? 0) - (off.head ?? 0), more = on.lines - off.lines;
          ck(`${what}, ${when}: with the chip (${on.first}) the chart is ${r1(on.canvas ?? 0)} px tall, ${r1(off.canvas ?? 0)} with the switch off on the same answers (the page reads it off: ${off.side.sw === false}; its answer carries the print at its limit: ${off.side.sent}) (within 2 px: ${r1((on.canvas ?? 0) - (off.canvas ?? 0))})`,
            on.side.sw === true && on.side.sent === "up" && off.side.sw === false && off.side.sent === "up" && on.chip && /\bbadge lim\b/.test(on.first ?? "") && !off.chip && on.canvas > 0 && off.canvas > 0 && Math.abs(on.canvas - off.canvas) <= 2, { on, off });
          ck(`${what}, ${when}: the head ${r1(grew)} px taller (${off.lines} lines of price and tags, ${on.lines} with the chip: at most one line more, 19 px, and none where the lines stay), nothing outside the tile (${on.out?.length}) or sideways (${on.docW} against ${off.docW}), the same ${off.whole?.length} rows, cards and tiles whole in the first view (${on.whole?.length}), the MOCK PREVIEW bar hidden (${on.bar}/${off.bar} px), ${home ? "in the frame" : "the window scrolling"} (${on.frame}/${off.frame}), no page errors`,
            grew >= -0.5 && grew <= 19.05 && more >= 0 && more <= 1 && (more > 0 || Math.abs(grew) <= 0.5) && on.out?.length === 0 && on.docW <= off.docW && j(on.whole) === j(off.whole) && on.bar === 0 && off.bar === 0 && on.frame === home && off.frame === home && on.errs.length === 0 && off.errs.length === 0, { grew, lines: [off.lines, on.lines], out: on.out, docW: [on.docW, off.docW], whole: [on.whole, off.whole], bar: [on.bar, off.bar], frame: [on.frame, off.frame], errs: [on.errs, off.errs], error: on.error ?? off.error });
        }
      }
    }

    if (PART === 1) {
      console.log("\n[4] the next print off the limit; names that never show one; a close at the limit; limits not known today");
      {
        // 10:59:57 JST: the print of 10:39:57 is at the limit; past 11:00 the next print (10:40) is off it
        const { ctx, p, errs } = await open(b, C1440, { at: "2026-11-24T01:59:57Z" });
        await p.waitForSelector(".mtile.cp.large .badge.lim", { timeout: 8000 }).catch(() => undefined);
        const before = await p.evaluate(HEAD);
        await p.waitForFunction(() => Date.now() >= Date.parse("2026-11-24T02:00:01Z"), null, { timeout: 15000 });
        // the next answer (the local copy's page is asked again when it is opened again): the next print
        await p.evaluate(() => { location.hash = "#market"; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = "#asset/7203.T"; });
        await p.waitForFunction(() => { const x = document.querySelector(".mtile.cp.large .px")?.textContent; return !!x && x !== "3,487"; }, null, { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(400);
        const after = await p.evaluate(HEAD);
        ck(`the stock page: at the print of 10:39 JST 7203.T is at its limit (${before.pxText}, chip ${!!before.chip}); the next print, 10:40 JST, read when the page is opened again, is off it and the chip goes (${after.pxText}, chip ${!!after.chip})`, !!before.chip && before.pxText === "3,487" && !after.chip && !!after.pxText && after.pxText !== "3,487", { before: [before.pxText, before.chip?.title], after: [after.pxText, after.chip?.title] });
        ck("no page errors", errs.length === 0, errs); await ctx.close();
      }
      for (const [what, at, sym, want] of [["the page's next print, 10:40 JST", "2026-11-24T02:00:30Z", "7203.T", "none"], ["NVDA", AT, "NVDA", "none"], ["the ETF 1306.T", AT, "1306.T", "none"], ["a session closed at its limit, read at 16:10 JST", "2026-11-24T07:10:00Z", "7203.T", "closed"], ["7182.T (its session before ended at 14:52 JST: its limits not known)", AT, "7182.T", "none"]]) {
        const { ctx, p, errs } = await open(b, C1440, { at, hash: `#asset/${sym}` });
        await p.waitForFunction(() => document.querySelector(".asof .st")?.textContent, null, { timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(300);
        const h = await p.evaluate(HEAD);
        const ok = want === "none" ? !h.chip : !!h.chip && h.chip.title.startsWith("closed at LIMIT UP (ストップ高) · 24 Nov · last 3,487 JPY at 14:30 SGT (15:30 JST)");
        ck(`${what}: ${want === "none" ? "no chip" : "the chip, its card \"closed at LIMIT UP · 24 Nov\""} (chip ${h.chip ? `"${h.chip.title?.slice(0, 90)}…"` : "none"})`, ok, { chip: h.chip });
        await p.waitForSelector("#st-limits", { timeout: LINE[sym] ? 4000 : 500 }).catch(() => undefined);
        const k = await p.evaluate(KEY, sym);
        ck(`${what}: KEY DATA's Daily limits line ${LINE[sym] ? `"${LINE[sym].join("\" · \"")}"` : "not drawn (not placed: the answer carries no limits)"} (${k.row ? `"${k.v}" · "${k.src}"` : "none"}; the answer's limits: ${k.sent})`, LINE[sym] ? k.sent && k.v === LINE[sym][0] && k.src === LINE[sym][1] : !k.sent && !k.row, k);
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }

      console.log("\n[5] the switch: off (as on the live site outside the preview list) nothing of it is drawn and the local copy's figures are its own; on, Help's paragraph");
      for (const on of [false, true]) {
        const { ctx, p, errs } = await open(b, C1440, { on });
        await p.waitForFunction(() => document.querySelector(".asof .st")?.textContent, null, { timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(300);
        const page = await p.evaluate(() => ({ chips: document.querySelectorAll(".badge.lim").length, px: document.querySelector(".mtile.cp.large .px")?.textContent }));
        await p.goto(MOCK + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector('.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(300);
        const wl = await p.evaluate(() => { const tr = [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].find((x) => x.querySelector("td.nm .mut")?.textContent === "7203.T"); return { chips: document.querySelectorAll(".badge.lim").length, last: tr?.children[3].textContent }; });
        await p.locator("#help-ctl").click(); await p.waitForSelector(".helpbox");
        const help = await p.evaluate(() => { const dt = [...document.querySelectorAll(".helpbox dt")].find((x) => x.textContent === "LIMIT UP · LIMIT DOWN"); return dt ? dt.nextElementSibling.textContent : null; });
        if (!on) ck(`off: no chip, no Help paragraph (${page.chips + wl.chips} chips, Help ${!!help}); the stand-in figures are the local copy's own (7203.T's page ${page.px}, its WATCHLIST row ${wl.last})`, page.chips + wl.chips === 0 && !help && wl.last === "3,121" && page.px !== "3,487", { page, wl, help });
        else ck(`on: Help's paragraph after LIVE · CLOSED says what the chip is and that it is in a stock page's head, on a computer and in the layout made for phones, and that the classic layout on a phone shows none; its source, its delay, that it shows trades only, the days it does not show and that it is Tokyo's only; KEY DATA's Daily limits line in one sentence, of the latest session and naming its day when that is not today, and nothing of WATCHLIST (${help?.length} characters)`, !!help && ["ストップ高", "ストップ安", "in its page's head", "on a computer and, on a phone, in the layout made for phones", "The classic layout on a phone shows no chip", "JPX", "personal use", "20 minutes", "a bid at the limit with no trade shows none", "second-to-last session", "broadened", "does not hold", "not known to the Monitor", "no chip on a US name", "On WATCHLIST it stands after the name's symbol on a computer, in the scrolling layout where the row has room for it beside the whole name, and in the one-screen layout on the name's line, the name shortened with an ellipsis to make room (the whole name in the row's tooltip and on its page); in the layout made for phones it stands under the price as ▲ LIMIT or ▼ LIMIT, with no tap of its own: a tap on it, as anywhere on the row, opens the stock page, whose chip has the card. No row is taller for it and no figure moves: where a row has no room for it, it is not shown there, and the stock page has it.", "Its card (hover over it, or on a phone tap it in its page's head)", "WATCHLIST keeps no such bars"].every((x) => help.includes(x)) && !help.includes("tap it on a phone)") && (help.match(/[^.]*KEY DATA's Daily limits line[^.]*\./g) ?? []).length === 1 && /KEY DATA's Daily limits line gives the limits of the latest Tokyo session[^.]*before that day's first trade, on a weekend or a holiday they are the last session's, and the line names its day[^.]*\./.test(help) && !/the day's limits|limits for the day/.test(help) && (help.match(/WATCHLIST/g) ?? []).length === 2, help);
        ck(`${on ? "on" : "off"}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
    }

    if (PART === 4) {
      console.log("\n[6] WATCHLIST on a computer (slice L-3c): 7203.T's chip after its symbol in the scrolling layout where the row has room for it beside the whole name, on the name's line in the one-screen layout with the name giving way; with the switch on every row's box, every cell's and every figure's place as with it off on the same answers (within 0.05 px), every word the same but the chip's, its card the stock page's");
      const wantCard = CARD.filter((x) => !x.startsWith("since"));
      const shownAt = new Set(["1440x900", "1280x720", "1179x540", "one-screen 1440x900", "one-screen 1280x720", "one-screen 1179x540"]);
      const SZ = (z) => ({ size: z, compact: false, v: 2 });
      for (const [what, opts, prefs] of [["1440x900", C1440, null], ["1440x900 S", C1440, SZ("S")], ["1440x900 M", C1440, SZ("M")], ["1440x900 L", C1440, SZ("L")], ["1440x900 XL", C1440, SZ("XL")], ["1280x720", C1280, null], ["1280x720 S", C1280, SZ("S")], ["1280x720 M", C1280, SZ("M")], ["1280x720 L", C1280, SZ("L")], ["1280x720 XL", C1280, SZ("XL")], ["1179x540", C1179, null], ["one-screen 1440x900", C1440, ONE], ["one-screen 1280x720", C1280, ONE], ["one-screen 1179x540", C1179, ONE], ["one-screen 1280x720 XL (scrolling)", C1280, { size: "XL", compact: true, v: 2 }]]) {
        const got = await Promise.all([true, false].map(async (sw) => {
          const { ctx, p, errs } = await open(b, opts, { prefs, on: sw, feed: !sw, hash: "#watch" });
          await p.waitForSelector('.panel[data-k="wl"] tbody tr', { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(500);
          const m = await p.evaluate(WL4).catch((e) => ({ error: String(e), rows: [] })); await ctx.close(); return { ...m, errs };
        }));
        const [on, off] = got, t = on.rows.find((r) => r.sym === "7203.T"), c = t?.chip;
        const moved = on.rows.filter((r, i) => { const o = off.rows[i]; return !o || r.sym !== o.sym || j(r.box) !== j(o.box) || r.cells.some((q, k) => q.some((v, n) => Math.abs(v - o.cells[k][n]) > 0.05)) || r.figs.some((f, k) => Math.abs(f[0] - o.figs[k][0]) > 0.05 || Math.abs(f[1] - o.figs[k][1]) > 0.05) || j(r.words) !== j(o.words); }).map((r) => r.sym);
        ck(`${what}: with the switch on (the page reads it: ${on.sw}; 7203.T's row carries \`lim\`: ${on.sent}) every row as with it off on the same answers (${off.sw === false ? "read off" : "read on!"}): ${on.rows.length} rows, ${moved.length} with a box, a cell or a figure moved by more than 0.05 px or other words (${moved.join(", ") || "none"}); 7203.T's row ${t?.box?.[3]} px, the page ${on.docW} px wide (${off.docW} off)`,
          on.sw === true && off.sw === false && on.sent === "up" && on.rows.length >= 6 && on.rows.length === off.rows.length && moved.length === 0 && on.docW <= off.docW && off.chips === 0, { moved, on: on.rows.map((r) => [r.sym, r.box, r.figs]), off: off.rows.map((r) => [r.sym, r.box, r.figs]), err: on.error ?? off.error });
        const shown = on.rows.filter((r) => r.chip?.shown).map((r) => r.sym), one = what.startsWith("one-screen") && !what.includes("XL");
        if (c?.shown) {
          const missing = wantCard.filter((x) => !(c.title ?? "").includes(x));
          ck(`${what}: one chip, on 7203.T (${shown.join(", ")}): "${c.text}", whole in its cell and its row (${c.inCell}), after the symbol (${r1(c.x)} >= ${r1(t.symR)}), ${r1(c.h)} px high in a row of ${r1(t.box[3])}; its card the stock page's but "since", the base by date (${missing.length} missing${missing.length ? `: ${missing.join(" | ")}` : ""}); the whole name "${t.full}" in the cell's tooltip ("${t.tip}")`,
            shown.join() === "7203.T" && c.text === "LIMIT UP" && c.inCell && c.x >= t.symR - 0.5 && missing.length === 0 && !/ · since /.test(c.title) && t.tip === "Toyota Motor Corp (7203.T)", { c, t });
          if (one) ck(`${what}: the one-screen line: the name gives way ("${t.line?.name}", cut ${t.line?.cut}), the symbol whole ("${t.line?.sym}", ${t.line?.symWhole}), on one line with the chip (${t.line?.oneLine})`, !!t.line && t.line.cut && t.line.sym === "7203.T" && t.line.symWhole && t.line.oneLine, t.line);
          else ck(`${what}: the scrolling layout: the name whole, never shortened for the chip ("${t.full}", cut ${t.nameCut})`, !t.nameCut && !t.line, { t });
        }
        ck(`${what}: the chip ${c?.shown ? "shown" : `not shown (${c ? `drawn for the measure, unseen: ${c.vis}, beyond its cell: ${!c.inCell}` : "not drawn"})`}${shownAt.has(what) ? ", as it must be here" : ""}; where it is not shown nothing of it is seen or read (the row as on the live site)`,
          shownAt.has(what) ? !!c?.shown : !c || c.shown || (c.vis === "hidden" && c.aria === "true" && !c.title), { c });
        ck(`${what}: no page errors`, on.errs.length === 0 && off.errs.length === 0, [on.errs, off.errs]);
      }

      console.log("\n[6b] WATCHLIST in the phone layout and the Home Screen frame: the short form under the price, inside the line's own height, every line as with the switch off on the same answers, no tap of its own: a tap on it, as on the price, opens the stock page; the classic layout as with the switch off");
      for (const [what, opts, home, q] of [["the phone layout, 390x664", { ...devices["iPhone 13"], viewport: { width: 390, height: 664 } }, false, ""], ["the phone layout, 320x640", P320, false, ""], ["the Home Screen frame, 390x844", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } }, true, ""], ["the Home Screen frame, 320x568", { ...devices["iPhone 13"], viewport: { width: 320, height: 568 } }, true, ""], ["the classic layout, 390x664", { ...devices["iPhone 13"], viewport: { width: 390, height: 664 } }, false, "?phone=old"], ["the classic layout, 320x640", P320, false, "?phone=old"]]) {
        const classic = q !== "";
        const got = await Promise.all([true, false].map(async (sw) => {
          const { ctx, p, errs } = await open(b, opts, { on: sw, feed: !sw, home, hash: `${q}#watch` });
          await p.waitForSelector('.mp-row.starred, .panel[data-k="wl"] tbody tr', { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(500);
          const m = await p.evaluate(WL4).catch((e) => ({ error: String(e), rows: [] }));
          let card = null, price = null, own = null;
          if (sw && !classic && m.rows.find((r) => r.sym === "7203.T")?.chip?.shown) {
            // the chip takes no tap of its own (L3c-B1: under the price the line leaves it 21 px, short of the 44 a tap
            // needs): no tap's class, role, focus or reach; the line it stands on takes the tap, as tall as a tap needs
            own = await p.evaluate(() => { const c = document.querySelector(".mp-row.starred.lim .badge.lim"), r = c?.closest(".mp-row"); if (!c || !r) return null; const a = getComputedStyle(c, "::after");
              return { tap: c.classList.contains("tap"), role: c.getAttribute("role"), tab: c.getAttribute("tabindex"), reach: a.content !== "none" && a.position === "absolute", rowH: r.getBoundingClientRect().height, rowTap: r.getAttribute("role") === "button" }; });
            // a tap on the chip opens the stock page, as a tap anywhere on the line does, and its head has the chip and its card
            await p.evaluate(() => document.querySelector(".mp-row.starred.lim")?.scrollIntoView({ block: "center" }));
            await p.locator(".mp-row.starred.lim .badge.lim").tap({ timeout: 3000 }).catch(() => undefined); await p.waitForTimeout(600);
            await p.waitForSelector(".mp-hero .badge.lim", { timeout: 5000 }).catch(() => undefined);
            card = await p.evaluate(() => ({ hash: location.hash, sheet: !!document.getElementById("lim-card"), head: document.querySelector(".mp-hero .badge.lim")?.textContent ?? null }));
            await p.evaluate(() => { location.hash = "#watch"; }); await p.waitForSelector(".mp-row.starred.lim .mp-px", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(500);
            await p.evaluate(() => document.querySelector(".mp-row.starred.lim")?.scrollIntoView({ block: "center" }));
            await p.locator(".mp-row.starred.lim .mp-px").tap({ timeout: 3000 }).catch(() => undefined); await p.waitForTimeout(600);
            price = await p.evaluate(() => location.hash);
          }
          await ctx.close(); return { ...m, card, price, own, errs };
        }));
        const [on, off] = got, t = on.rows.find((r) => r.sym === "7203.T"), c = t?.chip;
        const moved = on.rows.filter((r, i) => { const o = off.rows[i]; return !o || r.sym !== o.sym || j(r.box) !== j(o.box) || r.cells.some((x, k) => x.some((v, n) => Math.abs(v - o.cells[k][n]) > 0.05)) || r.figs.some((f, k) => Math.abs(f[0] - o.figs[k][0]) > 0.05 || Math.abs(f[1] - o.figs[k][1]) > 0.05) || j(r.words) !== j(o.words); }).map((r) => r.sym);
        ck(`${what}: every line as with the switch off on the same answers (${moved.length} moved or other words${moved.length ? `: ${moved.join(", ")}` : ""}), the page ${on.docW} px wide (${off.docW} off)`, on.sw === true && off.sw === false && on.sent === "up" && on.rows.length >= 6 && on.rows.length === off.rows.length && moved.length === 0 && on.docW <= off.docW, { moved, err: on.error ?? off.error });
        if (classic) ck(`${what}: no chip (${on.chips}), as the classic layout's stock page has none`, on.chips === 0 && !c, { c });
        else {
          const missing = c?.title ? CARD.filter((x) => !x.startsWith("since") && !c.title.includes(x)) : ["no card"];
          ck(`${what}: the short form "${c?.text}" under the price (${c ? `${r1(c.y)} >= ${r1(t.pxB)}` : "–"}), inside the line's own height (${c ? `${r1(c.y + c.h)} <= ${r1(t.box[1] + t.box[3])}` : "–"}) and its card (${c?.inCell}), clear of the words under the name (${c?.clear}), the line ${t?.box?.[3]} px as without it`, !!c?.shown && c.text === "LIMIT" && c.y >= t.pxB - 0.5 && c.y + c.h <= t.box[1] + t.box[3] + 0.5 && c.inCell && c.clear, { c, t });
          ck(`${what}: the chip takes no tap of its own (tap ${on.own?.tap}, role ${on.own?.role}, focus ${on.own?.tab}, reach ${on.own?.reach}): its line takes it, ${r1(on.own?.rowH ?? 0)} px tall (44 or more); its card (its tooltip) the stock page's but "since" (${missing.length} missing), ストップ高 in it`, !!on.own && !on.own.tap && on.own.role === null && on.own.tab === null && !on.own.reach && on.own.rowTap && on.own.rowH >= 43.5 && missing.length === 0 && c.title.includes("ストップ高"), { own: on.own, missing });
          ck(`${what}: a tap on the chip opens the stock page (${on.card?.hash}), no card on WATCHLIST (${on.card?.sheet}), the page's head with its chip ("${on.card?.head}"); a tap on the price opens the stock page (${on.price})`, on.card?.hash === "#asset/7203.T" && on.card.sheet === false && on.card.head === "LIMIT UP" && on.price === "#asset/7203.T", { card: on.card, price: on.price });
        }
        ck(`${what}: no page errors`, on.errs.length === 0 && off.errs.length === 0, [on.errs, off.errs]);
      }

      console.log("\n[6c] WATCHLIST's card before Tokyo opens (Tue 08:50 JST): Friday's close at the limit, on the base of Thursday's close, by date");
      for (const [what, opts, prefs] of [["scrolling 1440x900", C1440, null], ["one-screen 1440x900", C1440, ONE]]) {
        const { ctx, p, errs } = await open(b, opts, { at: "2026-11-23T23:50:00Z", prefs, hash: "#watch" });
        await p.waitForSelector('.panel[data-k="wl"] tbody tr', { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(500);
        const c = (await p.evaluate(WL4)).rows.find((r) => r.sym === "7203.T")?.chip;
        ck(`${what}: "${c?.title?.slice(0, 120)}…"`, !!c?.shown && c.title.startsWith("closed at LIMIT UP (ストップ高) · 20 Nov · last 3,487 JPY at 20 Nov 14:30 SGT (15:30 JST)") && c.title.includes("base 2,987 (close of 19 Nov) ± 500"), c);
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }

      console.log("\n[6d] the next print off the limit removes it from WATCHLIST; NVDA and the ETF 1306.T never show one");
      for (const [what, opts, prefs] of [["scrolling 1440x900", C1440, null], ["one-screen 1280x720", C1280, ONE], ["the phone layout, 390x664", { ...devices["iPhone 13"], viewport: { width: 390, height: 664 } }, null]]) {
        const { ctx, p, errs } = await open(b, opts, { at: "2026-11-24T01:59:57Z", prefs, hash: "#watch" });
        await p.waitForSelector('.panel[data-k="wl"] tbody tr, .mp-row.starred', { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(500);
        const before = (await p.evaluate(WL4)).rows.find((r) => r.sym === "7203.T");
        await p.waitForFunction(() => Date.now() >= Date.parse("2026-11-24T02:00:01Z"), null, { timeout: 15000 });
        await p.evaluate(() => { location.hash = "#market"; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = "#watch"; });
        await p.waitForFunction(() => { const r = [...document.querySelectorAll('.panel[data-k="wl"] tbody tr, .mp-row.starred')].find((x) => /7203\.T/.test(x.textContent)); return !!r && !/3,487/.test(r.textContent); }, null, { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(400);
        const after = (await p.evaluate(WL4)).rows.find((r) => r.sym === "7203.T");
        ck(`${what}: at the print of 10:39 JST 7203.T is at its limit (${before?.last}, chip ${!!before?.chip?.shown}); at the next, 10:40 JST, read when the page is opened again, it is off it and the chip goes (${after?.last}, chip ${!!after?.chip})`, !!before?.chip?.shown && before.last === "3,487" && !after?.chip && !!after?.last && after.last !== "3,487", { before, after });
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
      for (const [what, opts] of [["a computer", C1440], ["the phone layout", { ...devices["iPhone 13"], viewport: { width: 390, height: 664 } }]]) {
        const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
        await keepFaces(ctx);
        await ctx.addInitScript((at) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); localStorage.setItem("om_limit", "1"); localStorage.setItem("om_mock_watch", JSON.stringify(["7203.T", "NVDA", "1306.T", "6758.T"].map((symbol) => ({ symbol, name: null })))); } catch {} }, AT);
        const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
        await p.goto(MOCK + "#watch", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
        const m = await p.evaluate(WL4);
        const syms = m.rows.map((r) => r.sym), chips = m.rows.filter((r) => r.chip).map((r) => r.sym);
        ck(`${what}: NVDA and 1306.T in the list (${syms.join(", ")}) and neither has a chip (chips on: ${chips.join(", ") || "none"})`, syms.includes("NVDA") && syms.includes("1306.T") && chips.join() === "7203.T", { syms, chips });
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
    }

    if (PART === 5) {
      console.log("\n[7] EQUITIES on a computer (slice L-4), the Nikkei 225 at 10:50 JST: MOVERS' Top 15 with 7203.T's chip at the end of NAME, beside the whole name (the name gives way on EQUITIES only once the owner says so: the PM's B-1 of L-4); SCREENER's Last cell where it has room beside the price, its filter chips \"at limit up\" and \"at limit down\" where the filter line keeps its height; with the switch on every row's box, every cell's and every figure's place and every panel's box as with it off on the same answers (within 0.05 px), every word the same but the chip's");
      const SZ = (z) => ({ size: z, compact: false, v: 2 });
      const mvShownAt = new Set(["1440x900", "1440x900 S", "1440x900 M", "1440x900 L", "1440x900 XL", "1280x720", "1280x720 S", "1280x720 M", "1280x720 L", "1280x720 XL", "1179x540", "one-screen 1440x900", "one-screen 1280x720", "one-screen 1179x540", "one-screen 1280x720 XL (scrolling)"]);
      const room = [];
      for (const [what, opts, prefs] of [["1440x900", C1440, null], ["1440x900 S", C1440, SZ("S")], ["1440x900 M", C1440, SZ("M")], ["1440x900 L", C1440, SZ("L")], ["1440x900 XL", C1440, SZ("XL")], ["1280x720", C1280, null], ["1280x720 S", C1280, SZ("S")], ["1280x720 M", C1280, SZ("M")], ["1280x720 L", C1280, SZ("L")], ["1280x720 XL", C1280, SZ("XL")], ["1179x540", C1179, null], ["one-screen 1440x900", C1440, ONE], ["one-screen 1280x720", C1280, ONE], ["one-screen 1179x540", C1179, ONE], ["one-screen 1280x720 XL (scrolling)", C1280, { size: "XL", compact: true, v: 2 }]]) {
        const got = await Promise.all([true, false].map(async (sw) => {
          const { ctx, p, errs } = await open(b, opts, { prefs, on: sw, feed: !sw, hash: "#equities/nk225" });
          await p.waitForSelector("table.eqmv tbody tr", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(500);
          const m = await p.evaluate(EQ5).catch((e) => ({ error: String(e), mv: [], sc: [], panels: [] })); await ctx.close(); return { ...m, errs };
        }));
        const [on, off] = got, t = on.mv.find((r) => r.name === "Toyota Motor Corp"), c = t?.chip, s7 = on.sc.find((r) => r.sym === "7203.T");
        const mvMoved = MOVED(on.mv, off.mv), scMoved = MOVED(on.sc, off.sc), pMoved = PANELS(on, off);
        ck(`${what}: with the switch on (the page reads it: ${on.sw}; the list's 7203.T carries \`lim\`: ${on.sent}) every MOVERS row (${on.mv.length}) and SCREENER row (${on.sc.length}) as with it off on the same answers (${off.sw === false ? "read off" : "read on!"}): ${mvMoved.length + scMoved.length} with a box, a cell or a figure moved by more than 0.05 px or other words (${[...mvMoved, ...scMoved].join(", ") || "none"}); every panel's box the same (${pMoved.join(", ") || "all"}${pMoved.length ? " moved" : ""}); the page ${on.docW} px wide (${off.docW} off)`,
          on.sw === true && off.sw === false && on.sent === "up" && on.mv.length === 30 && on.mv.length === off.mv.length && on.sc.length >= 200 && on.sc.length === off.sc.length && mvMoved.length === 0 && scMoved.length === 0 && pMoved.length === 0 && on.panels.length === off.panels.length && on.docW <= off.docW && off.chips === 0, { mvMoved, scMoved, pMoved, err: on.error ?? off.error });
        const shown = on.mv.filter((r) => r.chip?.shown).map((r) => r.name);
        if (c?.shown) {
          const missing = CARD.filter((x) => !x.startsWith("since") && !(c.title ?? "").includes(x));
          ck(`${what}: MOVERS: one chip, on 7203.T (${shown.join(", ")}): "${c.text}", whole in its cell and its row (${c.inCell}), ${r1(c.h)} px high in a row of ${r1(t.box[3])}, on one line with the name (${t.line?.oneLine}); the name ${t.line?.cut ? "cut" : "whole"} at ${r1(t.line?.nameW ?? 0)} px of its whole ${r1(t.line?.w7 ?? 0)}; its card the stock page's but "since" (${missing.length} missing${missing.length ? `: ${missing.join(" | ")}` : ""}); the whole name in the cell's tooltip ("${t.tip}")`,
            shown.join() === "Toyota Motor Corp" && c.text === "LIMIT UP" && c.inCell && !!t.line && t.line.oneLine && t.line.nameW >= t.line.w7 - 0.5 && missing.length === 0 && !/ · since /.test(c.title) && t.tip === "Toyota Motor Corp (7203.T)", { c, t });
        }
        ck(`${what}: MOVERS' chip ${c?.shown ? "shown" : `not shown (${c ? `drawn for the measure, unseen: ${c.vis}` : "not drawn"})`}${mvShownAt.has(what) ? ", as it must be here" : ""}; where it is not shown nothing of it is seen or read`,
          mvShownAt.has(what) ? !!c?.shown : !c || c.shown || (c.vis === "hidden" && c.aria === "true" && !c.title), { c });
        // SCREENER's Last cell: shown only where the cell has room beside the price; nothing of it seen or read elsewhere
        const sc = s7?.chip; room.push(`${what} ${s7?.room ?? "–"}`);
        ck(`${what}: SCREENER's Last cell: 7203.T's chip ${sc?.shown ? `shown, whole in the cell (${sc.inCell})` : `not shown: the cell leaves ${s7?.room ?? "–"} px beside the price for a chip of ${sc ? r1(sc.w) : "–"} (drawn for the measure, unseen: ${sc?.vis})`}; where it is not shown nothing of it is seen or read`,
          !!s7 && !!sc && (sc.shown ? sc.inCell && sc.text === "LIMIT UP" : sc.vis === "hidden" && sc.aria === "true" && !sc.title), { sc, room: s7?.room });
        // the filter line: as tall as with the switch off; the limit chips shown where that holds, and nowhere on it otherwise
        const fShown = on.bar.up !== null && on.bar.up !== "none" && on.bar.dn !== null && on.bar.dn !== "none";
        ck(`${what}: SCREENER's filter line ${on.bar.h} px tall (${off.bar.h} off): the "at limit up" and "at limit down" chips ${fShown ? "shown" : `not shown (they would take it onto one more line): ${on.bar.up}, ${on.bar.dn}`}; the count "${on.bar.cnt}"`,
          Math.abs(on.bar.h - off.bar.h) <= 0.05 && (fShown || (on.bar.up === "none" && on.bar.dn === "none")) && off.bar.up === null && on.bar.cnt === off.bar.cnt && (what !== "1440x900" && !what.startsWith("one-screen 1") || fShown || what.includes("XL")), { on: on.bar, off: off.bar });
        ck(`${what}: no page errors`, on.errs.length === 0 && off.errs.length === 0, [on.errs, off.errs]);
      }
      console.log(`  (SCREENER's Last cell, the room beside 7203.T's price, px: ${room.join("; ")})`);

      console.log("\n[7b] SCREENER's filter chips: \"at limit up\" filters to the name at its upper limit (\"1 of N\"), \"at limit down\" to none (\"0 of N\"), and off again to every name; a US list has neither");
      for (const [what, opts, prefs] of [["1440x900", C1440, null], ["one-screen 1280x720", C1280, ONE]]) {
        const { ctx, p, errs } = await open(b, opts, { prefs, hash: "#equities/nk225" });
        await p.waitForSelector("#sc-lim-up", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(400);
        const read = () => p.evaluate(() => { const sp = document.querySelector('.panel[data-k="eq-screener"]'); return { cnt: sp.querySelector(".searchrow .cnt")?.textContent, syms: [...sp.querySelectorAll("tbody tr")].map((r) => r.children[0].textContent.replace(/^\W+/, "").trim()), up: document.getElementById("sc-lim-up")?.className, dn: document.getElementById("sc-lim-dn")?.className }; });
        const all = await read();
        await p.click("#sc-lim-up"); await p.waitForTimeout(300); const up = await read();
        await p.click("#sc-lim-dn"); await p.waitForTimeout(300); const dn = await read();
        await p.click("#sc-lim-dn"); await p.waitForTimeout(300); const back = await read();
        const n = all.syms.length;
        ck(`${what}: ${all.cnt}; "at limit up": "${up.cnt}" (${up.syms.join(", ")}), lit (${/\bon\b/.test(up.up ?? "")}); "at limit down": "${dn.cnt}", lit alone (${/\bon\b/.test(dn.dn ?? "") && !/\bon\b/.test(dn.up ?? "")}); off again: "${back.cnt}"`,
          n >= 200 && all.cnt === `${n} of ${n}` && up.cnt === `1 of ${n}` && j(up.syms) === j(["7203.T"]) && /\bon\b/.test(up.up ?? "") && dn.cnt === `0 of ${n}` && dn.syms.length === 0 && /\bon\b/.test(dn.dn ?? "") && !/\bon\b/.test(dn.up ?? "") && back.cnt === `${n} of ${n}`, { all: all.cnt, up, dn, back: back.cnt });
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
      {
        const { ctx, p, errs } = await open(b, C1440, { hash: "#equities/spx" });
        await p.waitForSelector('.panel[data-k="eq-screener"] tbody tr', { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(400);
        const us = await p.evaluate(() => ({ up: !!document.getElementById("sc-lim-up"), dn: !!document.getElementById("sc-lim-dn"), chips: document.querySelectorAll(".badge.lim").length, rows: document.querySelectorAll('.panel[data-k="eq-screener"] tbody tr').length }));
        ck(`the S&P 500 with the switch on: no limit filter chips (${us.up}, ${us.dn}) and no chip (${us.chips}) over ${us.rows} rows`, !us.up && !us.dn && us.chips === 0 && us.rows > 0, us);
        ck("the S&P 500: no page errors", errs.length === 0, errs); await ctx.close();
      }

      console.log("\n[7c] the sector drawer and the hover card: 7203.T's chip at the end of its name in the drawer, beside the whole name, every drawer row as with the switch off; the hover card's chip after its print's time, on the price's own line, the card no taller for it, with the stock page's card but \"since\"");
      for (const [what, opts, prefs] of [["1440x900", C1440, null], ["1280x720 XL", C1280, SZ("XL")], ["one-screen 1280x720", C1280, ONE]]) {
        const got = await Promise.all([true, false].map(async (sw) => {
          const { ctx, p, errs } = await open(b, opts, { prefs, on: sw, feed: !sw, hash: "#equities/nk225" });
          await p.waitForSelector("table.eqmv tbody tr", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(400);
          await p.evaluate(() => { const l = [...document.querySelectorAll('.panel[data-k="eq-sectors"] .lnk')].find((e) => e.textContent === "Technology"); l?.click(); });
          await p.waitForSelector(".drawer tbody tr", { timeout: 5000 }).catch(() => undefined); await p.waitForTimeout(400);
          const d = await p.evaluate(() => {
            const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((v) => Math.round(v * 100) / 100); };
            const own = (e) => { const c = e.cloneNode(true); c.querySelectorAll(".badge.lim, .wl1").forEach((x) => x.remove()); return c.textContent; };
            return [...document.querySelectorAll(".drawer tbody tr")].map((r) => { const nm = r.children[0], c = r.querySelector(".badge.lim"), line = nm.querySelector(".wl1"), lnk = line?.querySelector(".lnk");
              let w7 = null; if (lnk) { const rg = document.createRange(), t = lnk.firstChild; rg.setStart(t, 0); rg.setEnd(t, t.textContent.length); w7 = rg.getBoundingClientRect().width; }
              const q = c?.getBoundingClientRect(), k = nm.getBoundingClientRect();
              return { name: own(nm), words: [...r.children].map(own), box: R(r), cells: [...r.children].map(R), figs: [], tip: nm.getAttribute("title"), chip: c ? { shown: c.parentElement?.dataset.limFit === "yes" && getComputedStyle(c).visibility === "visible", text: c.textContent, title: c.getAttribute("title"), inCell: q.left >= k.left - 0.5 && q.right <= k.right + 0.5 && q.top >= k.top - 0.5 && q.bottom <= k.bottom + 0.5 } : null, nameW: lnk ? lnk.getBoundingClientRect().width : null, w7 }; });
          });
          await p.keyboard.press("Escape"); await p.waitForTimeout(300);
          // the hover card, from MOVERS' 7203.T and from another name of the list
          const hover = async (name) => { const row = p.locator("table.eqmv tbody tr", { hasText: name }).first(); const l = sw && name === "Toyota Motor Corp" ? row.locator(".wl1 .lnk") : row.locator("td.c-nm > .lnk"); await p.mouse.move(5, 5); await p.waitForTimeout(200);
            await l.hover({ timeout: 3000 }).catch(() => undefined); await p.waitForSelector(".ccard .ccard-px", { timeout: 6000 }).catch(() => undefined); await p.waitForTimeout(300);
            // and its box: the chip on the price's own line (its middle within the price figures' line box), the card no
            // taller than with the switch off and whole in the window (the card widens instead, by what the chip needs)
            return p.evaluate(() => { const c = document.querySelector(".ccard"), px = c?.querySelector(".ccard-px"), chip = px?.querySelector(".badge.lim"), fig = px?.querySelector(":scope > b"); if (!c) return null;
              const q = c.getBoundingClientRect(), f = fig?.getBoundingClientRect(), k = chip?.getBoundingClientRect(), mid = k ? (k.top + k.bottom) / 2 : null;
              return { px: px?.textContent ?? null, h: Math.round(q.height * 100) / 100, w: Math.round(q.width * 100) / 100, pxH: px ? Math.round(px.getBoundingClientRect().height * 100) / 100 : null, inWin: q.left >= -0.5 && q.right <= innerWidth + 0.5, chip: chip ? { text: chip.textContent, title: chip.getAttribute("title"), onLine: !!f && mid >= f.top - 0.5 && mid <= f.bottom + 0.5, inCard: k.left >= q.left - 0.5 && k.right <= q.right + 0.5 } : null }; }); };
          const card = await hover("Toyota Motor Corp"), other = await hover(await p.evaluate(() => [...document.querySelectorAll("table.eqmv tbody tr")].map((r) => r.children[0].textContent).find((n) => n && !/Toyota Motor Corp/.test(n)) ?? ""));
          await ctx.close(); return { d, card, other, errs };
        }));
        const [on, off] = got, t = on.d.find((r) => /^Toyota Motor Corp/.test(r.name)), moved = MOVED(on.d, off.d);
        ck(`${what}: the drawer: every row (${on.d.length}) as with the switch off on the same answers (${moved.length} moved or other words${moved.length ? `: ${moved.join(", ")}` : ""})`, on.d.length > 3 && on.d.length === off.d.length && moved.length === 0, { moved });
        const missing = !t?.chip?.shown ? [] : t.chip.title ? CARD.filter((x) => !x.startsWith("since") && !t.chip.title.includes(x)) : ["no card"];
        // shown only beside the whole name (the PM's B-1 of L-4); where the whole name and the chip do not fit, the row is
        // the live site's (the row check above; limit-chip-8's [7f] holds which of the two each size must be)
        ck(`${what}: the drawer: 7203.T's chip "${t?.chip?.text}" ${t?.chip?.shown ? `shown, whole in its cell (${t?.chip?.inCell}), beside the whole name (${r1(t?.nameW ?? 0)} px of its ${r1(t?.w7 ?? 0)})` : `not shown: the whole name (${r1(t?.w7 ?? 0)} px) has no room beside it`}; its card the stock page's but "since" (${missing.length} missing); the whole name in the cell's tooltip ("${t?.tip}"); no other chip (${on.d.filter((r) => r.chip).length - 1})`,
          !!t?.chip && t.chip.text === "LIMIT UP" && (t.chip.shown ? t.chip.inCell && t.nameW >= t.w7 - 0.5 : true) && missing.length === 0 && t.tip === "Toyota Motor Corp (7203.T)" && on.d.filter((r) => r.chip).length === 1 && off.d.every((r) => !r.chip), { t, missing });
        const cm = on.card?.chip?.title ? CARD.filter((x) => !x.startsWith("since") && !on.card.chip.title.includes(x)) : ["no card"];
        ck(`${what}: the hover card of 7203.T: "${on.card?.px}", the chip "${on.card?.chip?.text}" after its print's time, its card the stock page's but "since" (${cm.length} missing); with the switch off "${off.card?.px}", no chip (${!off.card?.chip}); another name's card without one (${!on.other?.chip})`,
          on.card?.chip?.text === "LIMIT UP" && /^3,487 \+16\.74% · 24 Nov 09:30 SGT/.test(on.card.px ?? "") && cm.length === 0 && !!off.card && !off.card.chip && (off.card.px ?? "") === (on.card.px ?? "").replace(/ ?LIMIT UP$/, "") && !!on.other && !on.other.chip, { on: on.card, off: off.card, other: on.other, cm });
        ck(`${what}: the hover card of 7203.T no taller for the chip: ${on.card?.h} px (${off.card?.h} with the switch off), its price line ${on.card?.pxH} px (${off.card?.pxH} off), the chip on the price's own line (${on.card?.chip?.onLine}) and inside the card (${on.card?.chip?.inCard}), the card ${on.card?.w} px wide (${off.card?.w} off) and whole in the window (${on.card?.inWin})`,
          !!on.card?.chip?.onLine && on.card.chip.inCard && on.card.h <= off.card.h + 0.5 && on.card.pxH <= off.card.pxH + 0.5 && on.card.inWin && off.card.inWin && on.card.w >= off.card.w - 0.5, { on: on.card, off: off.card });
        ck(`${what}: no page errors`, on.errs.length === 0 && off.errs.length === 0, [on.errs, off.errs]);
      }
    }

    // limit-chip-8 (CI-2, 23 Dec 2026): the rest of L-4's checks of EQUITIES, [7d], [7f], [7g] and [7e], moved whole out
    // of limit-chip-5 (LIMIT_CHIP_PART above says why)
    if (PART === 8) {
      const SZ = (z) => ({ size: z, compact: false, v: 2 });
      console.log("\n[7d] EQUITIES in the phone layout and the Home Screen frame (430, 390 and 320 px): the short form 1 px under the price's figures on the movers' line, inside the line's own height, the price's right edge where it is, every line as with the switch off; no tap of its own (a tap on it opens the stock page); the screener's line where the words under the name leave it room; the classic layout as with the switch off");
      for (const [what, opts, home, q] of [["the phone layout, 430x800", { ...devices["iPhone 13"], viewport: { width: 430, height: 800 } }, false, ""], ["the phone layout, 390x664", { ...devices["iPhone 13"], viewport: { width: 390, height: 664 } }, false, ""], ["the phone layout, 320x640", P320, false, ""], ["the Home Screen frame, 390x844", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } }, true, ""], ["the Home Screen frame, 320x568", { ...devices["iPhone 13"], viewport: { width: 320, height: 568 } }, true, ""], ["the classic layout, 390x664", { ...devices["iPhone 13"], viewport: { width: 390, height: 664 } }, false, "?phone=old"], ["the classic layout, 320x640", P320, false, "?phone=old"]]) {
        const classic = q !== "";
        const got = await Promise.all([true, false].map(async (sw) => {
          const { ctx, p, errs } = await open(b, opts, { on: sw, feed: !sw, home, hash: `${q}#equities/nk225` });
          await p.waitForSelector(".mp-row, table.eqmv tbody tr", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(600);
          const m = await p.evaluate(EQ5).catch((e) => ({ error: String(e), rows: [], mv: [], sc: [], panels: [] }));
          let own = null, tap = null;
          if (sw && !classic && m.rows?.find((r) => r.sym === "7203.T" && !r.star)?.chip?.shown) {
            own = await p.evaluate(() => { const c = [...document.querySelectorAll(".mp-row:not(.starred) .badge.lim")][0], r = c?.closest(".mp-row"); if (!c || !r) return null; const a = getComputedStyle(c, "::after");
              return { tap: c.classList.contains("tap"), role: c.getAttribute("role"), tab: c.getAttribute("tabindex"), reach: a.content !== "none" && a.position === "absolute", rowH: r.getBoundingClientRect().height, rowTap: r.getAttribute("role") === "button" }; });
            await p.evaluate(() => document.querySelector(".mp-row:not(.starred) .badge.lim")?.closest(".mp-row")?.scrollIntoView({ block: "center" }));
            await p.locator(".mp-row:not(.starred) .badge.lim").first().tap({ timeout: 3000 }).catch(() => undefined); await p.waitForTimeout(600);
            tap = await p.evaluate(() => ({ hash: location.hash, sheet: !!document.getElementById("lim-card") }));
          }
          await ctx.close(); return { ...m, own, tap, errs };
        }));
        const [on, off] = got;
        if (classic) {
          const a = [...(on.mv ?? []), ...(on.sc ?? [])], o = [...(off.mv ?? []), ...(off.sc ?? [])], moved = MOVED(a, o);
          ck(`${what}: no chip (${on.chips}) and no limit filter chip (${on.bar?.up}), every row as with the switch off (${moved.length} moved${moved.length ? `: ${moved.slice(0, 5).join(", ")}` : ""}), as the classic layout's stock page has none`, on.chips === 0 && !on.mv?.some((r) => r.chip) && !on.sc?.some((r) => r.chip) && on.bar?.up === null && a.length > 0 && a.length === o.length && moved.length === 0, { moved, err: on.error ?? off.error });
        } else {
          const moved = MOVED(on.rows, off.rows), t = on.rows.find((r) => r.sym === "7203.T" && !r.star), s = on.rows.find((r) => r.sym === "7203.T" && r.star), c = t?.chip, o = off.rows.find((r) => r.sym === "7203.T" && !r.star);
          ck(`${what}: every line (${on.rows.length}) as with the switch off on the same answers (${moved.length} moved or other words${moved.length ? `: ${moved.join(", ")}` : ""}), the price's right edge on 7203.T's movers line at ${t?.pxR} (${o?.pxR} off), the page ${on.docW} px wide (${off.docW} off)`,
            on.sw === true && off.sw === false && on.sent === "up" && on.rows.length > 20 && on.rows.length === off.rows.length && moved.length === 0 && on.docW <= off.docW && !!t && t.pxR === o?.pxR, { moved, err: on.error ?? off.error });
          const missing = c?.title ? CARD.filter((x) => !x.startsWith("since") && !c.title.includes(x)) : ["no card"];
          ck(`${what}: the movers' line: the short form "${c?.text}" shown (${c?.shown}) ${c?.gap ?? "–"} px under the price's figures, inside the line's own height and its box (${c?.inCell}), clear of the words under the name (${c?.clear}), the line ${t?.box?.[3]} px as without it; its card (its tooltip) the stock page's but "since" (${missing.length} missing), ストップ高 in it`,
            !!c?.shown && c.text === "LIMIT" && c.gap >= 0.5 && c.gap <= 1.5 && c.inCell && c.clear && missing.length === 0 && c.title.includes("ストップ高"), { c, t });
          ck(`${what}: the chip takes no tap of its own (tap ${on.own?.tap}, role ${on.own?.role}, focus ${on.own?.tab}, reach ${on.own?.reach}): its line takes it, ${r1(on.own?.rowH ?? 0)} px tall; a tap on it opens the stock page (${on.tap?.hash}), no card here (${on.tap?.sheet})`,
            !!on.own && !on.own.tap && on.own.role === null && on.own.tab === null && !on.own.reach && on.own.rowTap && on.own.rowH >= 43.5 && on.tap?.hash === "#asset/7203.T" && on.tap.sheet === false, { own: on.own, tap: on.tap });
          const sc = s?.chip;
          ck(`${what}: the screener's line of 7203.T: the short form ${sc?.shown ? `shown ${sc.gap} px under the price's figures, inside the line (${sc.inCell}), clear of the words under the name (${sc.clear})` : `not shown: the words under the name ("${s ? s.words.join("|").slice(0, 60) : "–"}") reach under the price (drawn for the measure, unseen: ${sc?.vis})`}`,
            !!s && !!sc && (sc.shown ? sc.text === "LIMIT" && sc.inCell && sc.clear && sc.gap >= 0.5 && sc.gap <= 1.5 : sc.vis === "hidden" && sc.aria === "true" && !sc.title), { sc });
        }
        ck(`${what}: no page errors`, on.errs.length === 0 && off.errs.length === 0, [on.errs, off.errs]);
      }

      console.log("\n[7f] a long name at the limit (the PM's B-1 of L-4: 37 letters, the length of a real Nikkei 225 member's English name): in MOVERS and the sector drawer the chip only beside the whole name, never shortening a name the live site shows whole; where the whole name and the chip fit the cell (measured in the layout's px, outside a 1 px band) it is shown, at text size S too (the page verifier's L4-P1: the measure took the page's zoom for the paddings), and where they do not the row is the live site's, the whole name in view");
      const LONG = "Sumitomo Mitsui Financial Group, Inc.", NAMES = { "7203.T": [LONG, "Consumer Discretionary", "Auto Manufacturers"] };
      // a row's line over the name: the chip's fit as the page decided it; the name's whole width and its box; the room in
      // the cell's content box in the layout's px against the whole name, the chip's margin and the chip; which name is seen
      const LINES = () => [...document.querySelectorAll("td.lim1")].map((cell) => { const l = cell.querySelector(":scope > .wl1"), nm = l?.querySelector(".lnk"), chip = l?.querySelector(".badge.lim"), own = cell.querySelector(":scope > .lnk"); if (!l || !nm || !chip) return null;
        const q = cell.getBoundingClientRect(), z = q.width / cell.offsetWidth, cs = getComputedStyle(cell), rg = document.createRange(); rg.selectNodeContents(nm);
        const inner = (q.width / z) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth);
        const need = rg.getBoundingClientRect().width / z + parseFloat(getComputedStyle(chip).marginLeft) + chip.getBoundingClientRect().width / z;
        return { fit: l.dataset.limFit, z: Math.round(z * 1000) / 1000, slack: Math.round((inner - need) * 100) / 100, whole: rg.getBoundingClientRect().width <= nm.getBoundingClientRect().width + 0.5,
          lineSeen: getComputedStyle(l).visibility === "visible" && getComputedStyle(chip).visibility === "visible", ownSeen: !!own && getComputedStyle(own).visibility === "visible", ownWhole: !!own && own.scrollWidth <= own.clientWidth + 1, text: nm.textContent }; }).filter(Boolean);
      const longSeen = [];
      for (const [what, opts, prefs] of [["1440x900", C1440, null], ["1440x900 S", C1440, SZ("S")], ["1440x900 XL", C1440, SZ("XL")], ["1280x720", C1280, null], ["1280x720 S", C1280, SZ("S")], ["1366x768 S", { viewport: { width: 1366, height: 768 } }, SZ("S")], ["one-screen 1280x720", C1280, ONE]]) {
        const { ctx, p, errs } = await open(b, opts, { prefs, hash: "#equities/nk225", names: NAMES });
        await p.waitForSelector("table.eqmv tbody tr", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(500);
        const mv = await p.evaluate(LINES);
        await p.evaluate(() => { const l = [...document.querySelectorAll('.panel[data-k="eq-sectors"] .lnk')].find((e) => e.textContent === "Technology"); l?.click(); });
        await p.waitForSelector(".drawer tbody tr", { timeout: 5000 }).catch(() => undefined); await p.waitForTimeout(400);
        const dr = await p.evaluate(LINES); await ctx.close();
        for (const [where, xs] of [["MOVERS", mv], ["the drawer", dr]]) {
          const x = xs.find((r) => r.text === LONG);
          const right = !!x && (x.fit === "yes" ? x.whole && x.lineSeen && !x.ownSeen && x.slack >= -1 : x.fit === "no" && !x.lineSeen && x.ownSeen && x.slack <= 1) && (x.slack > 1 ? x.fit === "yes" : x.slack < -1 ? x.fit === "no" : true);
          if (x?.fit === "yes") longSeen.push(`${what} ${where}`);
          ck(`${what}: ${where}: the long name's chip ${x?.fit === "yes" ? "shown, beside the whole name" : x?.fit === "no" ? "not shown: the live site's row, its own whole name in view" : `undecided (${x?.fit})`} (the cell leaves ${x?.slack} layout px beyond the whole name and the chip; zoom ${x?.z})`, right && errs.length === 0, { x, errs });
        }
      }
      console.log(`  (the long name's chip shown at: ${longSeen.join("; ") || "none"})`);

      console.log("\n[7g] the phone layout's SCREENER: the filter \"Limit\" (Any, Up, Down; the PM's F1-1 of L-4, A's spec §1.7) only where it adds no line to the picks, whichever of its choices is chosen (430x800, 390x664 and 320x640, the Home Screen frame at 320x568; GitHub's test-2 of PR #85: at 320 px, in the page's own faces, it took the picks onto a third line with Any chosen, and every line below moved). Where it shows: inside the picks' box, the picks as tall as with the switch off with Any, Up and Down chosen; Up lists the name at its upper limit (\"1 of N names\"), Down none (\"0 of N names\"), Any every name again. Where it does not: no box and nothing of it read, the picks as tall as with the switch off, every name listed. Which of the two is measured here as well, in the faces as loaded: the room Order's line leaves beyond Order against the pick with its widest choice (a copy of it out of the layout; more than 1 px either way decides). Opened at 390 px, narrowed to 320 px and widened again, the same rule at each. None with the switch off, and none on a US list");
      // the phone's picks: whether the pick "Limit" is shown (a box in the layout), the picks' height, the list's count and
      // names; the room on Order's line beyond Order (the picks' inner right edge, less Order's right margin edge and the
      // gap) against the pick with its widest choice and its margins (a copy of it out of the layout, each choice's word
      // in turn): the slack, in px, the room left over
      const PICKS = () => {
        const row = [...document.querySelectorAll(".mp-picks")].find((e) => e.querySelector('select[aria-label="Order"]')), pk = document.getElementById("mp-lim-pick"), order = row?.querySelector('select[aria-label="Order"]')?.closest(".pick");
        const r2 = (v) => (v == null ? null : Math.round(v * 100) / 100), r = row?.getBoundingClientRect(), q = pk?.getBoundingClientRect();
        const shown = !!pk && getComputedStyle(pk).display !== "none" && q.width > 0;
        let wide = null, room = null, need = null;
        if (pk && row && order) {
          const c = pk.cloneNode(true); c.removeAttribute("id"); c.style.cssText = "display:inline-flex;position:absolute;visibility:hidden;left:0;top:0"; row.appendChild(c);
          wide = 0; for (const t of ["Any", "Up", "Down"]) { c.querySelector(".val").textContent = t; wide = Math.max(wide, c.getBoundingClientRect().width); } c.remove();
          const rs = getComputedStyle(row), os = getComputedStyle(order), ps = getComputedStyle(pk);
          room = r.right - parseFloat(rs.paddingRight) - parseFloat(rs.borderRightWidth) - (order.getBoundingClientRect().right + parseFloat(os.marginRight)) - (parseFloat(rs.columnGap) || 0);
          need = wide + parseFloat(ps.marginLeft) + parseFloat(ps.marginRight);
        }
        // SCREENER's "‹shown› of ‹N› names", read without IDX-1a-3's count of the list's members priced that the line
        // carries after it (components/IndexLink.tsx PricedCount, `.ix-cnt`, in the line's text whether drawn or not)
        const named = (e) => [...e.childNodes].filter((c) => !(c.nodeType === 1 && c.classList.contains("ix-cnt"))).map((c) => c.textContent).join("");
        const note = [...document.querySelectorAll(".mp-note.first")].map(named).find((t) => / names$/.test(t)) ?? null, card = document.querySelector(".mp-note.first + .mp-card");
        return { pick: !!pk, shown, val: pk?.querySelector(".val")?.textContent ?? null, rowH: r ? r2(r.height) : null, inRow: shown && !!r && q.left >= r.left - 0.5 && q.right <= r.right + 0.5 && q.bottom <= r.bottom + 0.5,
          wide: r2(wide), room: r2(room), slack: room == null ? null : r2(room - need), note, syms: card ? [...card.querySelectorAll(".mp-st")].map((e) => e.textContent.split(" · ")[0]) : [] };
      };
      // the rule for one read with the switch on against the same read with it off: shown only where the widest choice has
      // room (more than 1 px short: never shown; more than 1 px over: shown), and either way the picks as tall as with it off
      const RULE = (x, o, n) => !!x && !!o && x.pick && x.slack != null && !o.pick && x.rowH === o.rowH && (x.shown ? x.inRow && x.slack >= -1 : x.slack <= 1 && x.note === `${n} of ${n} names`);
      const SAY = (x) => (x ? `${x.shown ? `shown ("${x.val}")` : "not shown"}, the picks ${x.rowH} px, the room ${x.room} px for a pick of ${x.wide} px with Down (slack ${x.slack}), "${x.note}"` : "–");
      // [7g2]: the picks' letters forced wide, the rule injected once the page is drawn (as a face that comes late would)
      const WIDE = ".mp-picks .pick,.mp-picks .pick *{letter-spacing:.6em!important}";
      const shownAt = [], slacks = [];
      for (const [what, opts, home, turn] of [["430x800", { ...devices["iPhone 13"], viewport: { width: 430, height: 800 } }, false, false], ["390x664", { ...devices["iPhone 13"], viewport: { width: 390, height: 664 } }, false, true], ["320x640", P320, false, false], ["the Home Screen frame, 320x568", { ...devices["iPhone 13"], viewport: { width: 320, height: 568 } }, true, false]]) {
        const got = await Promise.all([true, false].map(async (sw) => {
          const { ctx, p, errs } = await open(b, opts, { on: sw, feed: !sw, home, hash: "#equities/nk225" });
          await p.waitForSelector(".mp-note.first", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(400);
          const read = () => p.evaluate(PICKS);
          const all = await read(); let up = null, dn = null, any = null, narrow = null, back = null, chose = null;
          if (all.shown) { await p.selectOption("#mp-lim-pick select", "up"); await p.waitForTimeout(300); up = await read(); await p.selectOption("#mp-lim-pick select", "down"); await p.waitForTimeout(300); dn = await read(); await p.selectOption("#mp-lim-pick select", ""); await p.waitForTimeout(300); any = await read(); }
          if (turn) { await p.setViewportSize({ width: 320, height: 640 }); await p.waitForTimeout(500); narrow = await read(); await p.setViewportSize(opts.viewport); await p.waitForTimeout(500); back = await read(); }
          if (sw && (back ?? all).shown) { await p.selectOption("#mp-lim-pick select", "down"); await p.waitForTimeout(300); chose = await read(); }
          await p.addStyleTag({ content: WIDE }); await p.waitForTimeout(600); const wide = await read();
          await ctx.close(); return { all, up, dn, any, narrow, back, chose, wide, errs };
        }));
        const [on, off] = got, n = /^(\d+) of (\d+) names$/.exec(off.all.note ?? "")?.[2];
        if (on.all.shown) shownAt.push(what); slacks.push(`${what} ${on.all.slack}`);
        ck(`${what}: the pick "Limit" with the switch on ${SAY(on.all)}; with it off the picks ${off.all.rowH} px, no pick (${!off.all.pick})`, !!n && RULE(on.all, off.all, n) && (!on.all.shown || on.all.val === "Any"), { on: on.all, off: off.all });
        if (on.all.shown) ck(`${what}: Up: "${on.up?.note}" (${on.up?.syms.join(", ")}), the picks ${on.up?.rowH} px; Down: "${on.dn?.note}", the picks ${on.dn?.rowH} px; Any: "${on.any?.note}", the picks ${on.any?.rowH} px (${off.all.rowH} with the switch off)`,
          on.up?.note === `1 of ${n} names` && j(on.up.syms) === j(["7203.T"]) && on.up.shown && on.up.rowH === off.all.rowH && on.dn?.note === `0 of ${n} names` && on.dn.shown && on.dn.inRow && on.dn.rowH === off.all.rowH && on.any?.note === `${n} of ${n} names` && on.any.shown && on.any.rowH === off.all.rowH, { up: on.up, dn: on.dn, any: on.any, off: off.all });
        if (on.narrow) ck(`${what}: narrowed to 320x640: ${SAY(on.narrow)} (${off.narrow?.rowH} with the switch off); widened again: ${SAY(on.back)} (${off.back?.rowH} off), as when opened (${on.all.shown ? "shown" : "not shown"})`,
          RULE(on.narrow, off.narrow, n) && RULE(on.back, off.back, n) && on.back.shown === on.all.shown, { narrow: on.narrow, back: on.back, off: [off.narrow, off.back] });
        ck(`${what}: [7g2] the picks' letters forced wide once the page is drawn${on.chose ? ` (Down chosen first: "${on.chose.note}")` : ""}: the pick ${SAY(on.wide)}; with the switch off the picks ${off.wide.rowH} px in the same letters: it is not shown, no taller, and filters nothing`,
          !!on.wide && !on.wide.shown && on.wide.pick && on.wide.slack != null && on.wide.slack < -1 && on.wide.rowH === off.wide.rowH && on.wide.note === `${n} of ${n} names` && (!on.chose || on.chose.note === `0 of ${n} names`), { wide: on.wide, chose: on.chose, off: off.wide });
        ck(`${what}: no page errors`, on.errs.length === 0 && off.errs.length === 0, [on.errs, off.errs]);
      }
      console.log(`  (the pick "Limit" shown at: ${shownAt.join("; ") || "none"}; the slack with Down, px: ${slacks.join("; ")})`);
      {
        const { ctx, p, errs } = await open(b, { ...devices["iPhone 13"], viewport: { width: 390, height: 664 } }, { hash: "#equities/spx" });
        await p.waitForSelector(".mp-note.first", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(400);
        const us = await p.evaluate(() => !!document.getElementById("mp-lim-pick")); await ctx.close();
        ck(`the S&P 500 in the phone layout: no "Limit" pick (${us}); no page errors`, !us && errs.length === 0, { us, errs });
      }

      console.log("\n[7e] the next print off the limit removes it from EQUITIES (MOVERS, SCREENER, the filter, the phone's lines)");
      for (const [what, opts, prefs] of [["scrolling 1440x900", C1440, null], ["one-screen 1280x720", C1280, ONE], ["the phone layout, 390x664", { ...devices["iPhone 13"], viewport: { width: 390, height: 664 } }, null]]) {
        const { ctx, p, errs } = await open(b, opts, { at: "2026-11-24T01:59:57Z", prefs, hash: "#equities/nk225" });
        await p.waitForSelector("table.eqmv tbody tr, .mp-row", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(500);
        const pick = (m) => m.form === "table" ? { mv: m.mv.find((r) => r.name === "Toyota Motor Corp"), sc: m.sc.find((r) => r.sym === "7203.T") } : { mv: m.rows.find((r) => r.sym === "7203.T" && !r.star), sc: m.rows.find((r) => r.sym === "7203.T" && r.star) };
        const before = pick(await p.evaluate(EQ5));
        await p.waitForFunction(() => Date.now() >= Date.parse("2026-11-24T02:00:01Z"), null, { timeout: 15000 });
        await p.evaluate(() => { location.hash = "#market"; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = "#equities/nk225"; });
        await p.waitForFunction(() => { const r = [...document.querySelectorAll("table.eqmv tbody tr, .mp-row")].find((x) => /Toyota Motor Corp|7203\.T/.test(x.textContent)); return !!r && !/3,487/.test(r.textContent); }, null, { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(500);
        const m = await p.evaluate(EQ5), after = pick(m);
        ck(`${what}: at the print of 10:39 JST 7203.T is at its limit (chip on its movers line: ${!!before.mv?.chip}); at the next, 10:40 JST, read when the page is opened again, it is off it and every chip goes (${m.chips} chips; its line: ${!!after.mv?.chip}, its screener line: ${!!after.sc?.chip})`, !!before.mv?.chip && !!after.mv && !after.mv.chip && !after.sc?.chip && m.chips === 0, { before: before.mv?.chip, after });
        if (m.form === "table") {
          await p.click("#sc-lim-up").catch(() => undefined); await p.waitForTimeout(300);
          const cnt = await p.evaluate(() => document.querySelector('.panel[data-k="eq-screener"] .searchrow .cnt')?.textContent);
          ck(`${what}: "at limit up" then finds none: "${cnt}"`, /^0 of \d+$/.test(cnt ?? ""), cnt);
        }
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
    }
  } finally { await b.close(); }
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
