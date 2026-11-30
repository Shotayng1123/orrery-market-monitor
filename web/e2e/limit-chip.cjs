// The LIMIT UP / LIMIT DOWN chip in a stock page's head (slice L-3 of C/limit-chip-plan.md, 24 Nov 2026; the owner's
// cards of 24 Nov: "Yes, that", and English on the chip with ストップ高 / ストップ安 in its card). On the local copy
// (5179), behind the chip's switch (lib/limit.ts: the local copy draws it with `om_limit` = "1"), at a set clock
// (`om_mock_now`), where the stand-in 7203.T trades at its upper limit 3,487 (base 2,987 ± 500) from 10:12 to 10:39 JST,
// off it from 10:40 and at it again from 15:00 to the close (lib/mock.ts). Lengths are CSS px of the page's own layout.
// KEY DATA's "Daily limits" line and WATCHLIST's chip went back to the live site's form after a second B each (BRIEF
// rule 16; check/L3/reverify.md, R-1 and R-2) and return as slices of their own: until then the switch changes neither,
// though the answers carry what they would draw ([1b], [2]). So did the chip in the classic phone layout
// (check/L3/verify-ship.md S-2, verify-ship2.md S2-1 and S2-2): there the switch changes nothing of the stock page ([3b]).
//   [1] the stock page on a computer, scrolling and one-screen at 1440x900 and scrolling at 1280x720, at Tue 24 Nov
//       10:50 JST (the print of 10:30): the chip first among the head's tags, its card with every part of the plan's §1
//       (ストップ高, the print in SGT and JST, "since" from the page's one-minute bars, the limits and their base with its
//       close's date, JPX's credit, the delay, no bid shown), its height a badge's within 0.1 px, the head no taller,
//       its figures unmoved and the chart as tall
//   [1b] KEY DATA with the switch on as with it off (the live site's), though the stock answers carry the day's limits
//       (`limits`) and 7203.T's `lim`: no "Daily limits" row; for 6758.T (limits known) and 7182.T (not known) every
//       row's words and box, the panel's, the page's height and NEWS's place the same; for 7203.T, whose figures are
//       the stand-in day's, the same rows; at 1440x900 and 1280x720, scrolling and one-screen, on two phones and in the
//       classic phone layout at both widths
//   [2] WATCHLIST with the switch on as with it off, though 7203.T's row carries `lim`: no chip; every row as tall and
//       every figure on its line, every other row's words and boxes the same; scrolling at 1440x900 (AUTO, S, XL) and
//       1280x720 (AUTO, L, XL, where the chip took 7203.T's row a line more: R-2), one-screen at both, on two phones and
//       in the classic layout at both widths
//   [2b] the stock page's card before Tokyo opens (Tue 08:50 JST): Friday's close at the limit, on the base of
//       Thursday's close, by date
//   [3] the stock page on a phone (iPhone 13, 320 px): the chip first among the tags, the head at most 19 px taller,
//       nothing cut or sideways, a tap on it opens its card; its reach 44 px and over no figure
//   [3b] the classic phone layout (the computer's pages on a phone's screen): no chip and nothing of it. At 320x568,
//       360x640, 375x667 and 390x664, at the limit (10:50 JST) and closed at it (08:50 JST), 7203.T's page with the
//       switch on is its page with the switch off on the same answers: no chip, no tile grown for one, nothing that
//       opens its card; every word and every element's box the same, the page as high; and the same rows, panels and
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
//       1306.T never show one; a session closed at its limit reads "closed at LIMIT UP · 24 Nov"; 7182.T, whose limits
//       are not known (its session before ended before the closing auction), none
//   [5] the switch off (as on the live site for everyone outside the preview list): no chip, no Help paragraph, and no
//       stand-in day in the local copy's figures; on, Help's paragraph with ストップ高 and ストップ安, of the stock page's
//       head alone, on a computer and in the layout made for phones, and that the classic layout on a phone shows none
// It must pass as installed and GitHub's way (letters on whole px).
// LIMIT_CHIP_PART: this file run alone checks [1], [1b], [2b], [3], [4] and [5] (the stock page's head and KEY DATA on
// a computer and in the phone layout, the card, the next print, the switch); e2e/limit-chip-2.cjs runs [2], [3b] and [3c]
// (WATCHLIST, the classic phone layout, the chart's height wherever the chip shows on a phone's screen). One suite of
// all of them took 299 to 302 s on the engineer's machine and 248 to 264 s on GitHub's runners of the runner's six
// minutes (the ledger's L3-T, 30 Nov 2026): split so that each stays well inside them, as e2e/header-sizes.cjs is.
// Run from web/:  node e2e/run.cjs limit-chip limit-chip-2   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const PART = process.env.LIMIT_CHIP_PART === "2" ? 2 : 1;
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
async function open(b, opts, { at = AT, on = true, prefs = null, hash = "#asset/7203.T", home = false, feed = false } = {}) {
  const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
  await ctx.addInitScript(([at, on, prefs, home, feed]) => {
    try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", home ? "preview" : "0"); localStorage.setItem("om_limit", on ? "1" : "0"); if (prefs) localStorage.setItem("om_prefs", JSON.stringify(prefs)); } catch {}
    if (feed) { const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === "om_limit" && /\/src\/lib\/mock\.ts/.test(new Error().stack || "") ? "1" : get.call(this, k); }; }
    if (home) {
      Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
      const mm = window.matchMedia.bind(window);
      window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; };
    }
  }, [at, on, prefs, home, feed]);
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
// the classic phone layout's page as a whole (the MOCK PREVIEW bar hidden and left out): anything of the chip (a chip,
// a tile grown for one and what it grew by, a card); every word (a clock's seconds left out) and every element's box,
// with its name for a report; the head's price, the head's, the tile's and the chart's heights; the page's height and
// width; and the rows, panels and tiles whole in the first view, a row by its words, with the foot of the chart's panel
const PAGE = () => {
  const tile = document.querySelector(".mtile.cp.large"), vl = tile?.querySelector(".vl"), panel = document.querySelector('.panel[data-k="st-chart"]');
  const r2 = (v) => Math.round(v * 100) / 100, h = (e) => (e ? r2(e.getBoundingClientRect().height) : null);
  const els = [...document.body.querySelectorAll("*")].filter((e) => !e.closest("#mockbar"));
  const whole = [...document.querySelectorAll("tr, .panel, .mtile")].filter((e) => { const q = e.getBoundingClientRect(); return q.height > 0 && q.top >= -0.5 && q.bottom <= innerHeight + 0.5; })
    .map((e) => (e.tagName === "TR" ? `row "${e.textContent.replace(/\s+/g, " ").trim().slice(0, 40)}"` : `${e.classList[0]}${e.dataset.k ? `[${e.dataset.k}]` : ""}`));
  return { chips: document.querySelectorAll(".badge.lim, [data-lim]").length, lead: document.querySelectorAll(".mtile.lead").length, leadX: tile?.style.getPropertyValue("--lead-x") ?? "", card: !!document.getElementById("lim-card"),
    words: document.body.innerText.replace(/\b(\d\d:\d\d):\d\d\b/g, "$1").split("\n"), boxes: els.map((e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((v) => Math.round(v * 10) / 10).join(" "); }),
    names: els.map((e) => e.tagName.toLowerCase() + (e.id ? `#${e.id}` : "") + (typeof e.className === "string" && e.className.trim() ? `.${e.className.trim().split(/\s+/).join(".")}` : "")),
    px: tile?.querySelector(".px")?.textContent ?? null, tags: [...(tile?.querySelectorAll(".tags > *") ?? [])].map((e) => e.textContent), head: h(vl), tile: h(tile), canvas: h(tile?.querySelector(".uplot canvas")),
    foot: panel ? r2(panel.getBoundingClientRect().bottom) : null, vh: innerHeight, docH: document.documentElement.scrollHeight, docW: document.documentElement.scrollWidth, whole, bar: document.getElementById("mockbar")?.getBoundingClientRect().height ?? null };
};
// KEY DATA (#st-key: the computer's table and the classic layout's, or the phone's card): each row's label (its words
// above any line under it), its words, its box and its cells'; whether any part of a "Daily limits" line is drawn; the
// panel's box and words; the page's height; NEWS's panel (a computer's); and what this page's stock answer carries
const KEYDATA = async (sym) => {
  const k = document.getElementById("st-key"); if (!k) return null;
  const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((v) => Math.round(v * 10) / 10); };
  const label = (td) => { const c = td.cloneNode(true); c.querySelectorAll("small").forEach((s) => s.remove()); return c.textContent.trim(); };
  const rows = [...k.querySelectorAll("tr")].map((tr) => ({ k: label(tr.children[0]), text: tr.textContent, box: R(tr), cells: [...tr.children].map(R) }));
  const box = k.closest(".panel") ?? k, news = document.querySelector('.panel[data-k="st-news"]');
  // the local copy's answer, as the page was given it (lib/mock.ts: the server's fields at the stand-in day)
  const M = await import("/orrery-market-monitor/src/lib/mock.ts"), ans = M.mockAction("stock", { symbol: sym });
  return { rows, line: !!document.getElementById("st-limits") || !!document.getElementById("st-limits-src") || rows.some((r) => /daily limits/i.test(r.k)), panel: R(box), words: box.textContent,
    docH: document.documentElement.scrollHeight, news: news ? R(news) : null, sent: { limits: !!ans?.limits, lim: !!ans?.lim } };
};
// WATCHLIST's rows (the table of a computer and of the classic layout, or the phone's lines): each row's symbol, its
// last, its words, its box, its cells', where each figure's words stand and its name; the chips on the page; and the
// local copy's answer for 7203.T's row
const WL = async () => {
  const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map((v) => Math.round(v * 10) / 10); };
  const at = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); const q = rg.getBoundingClientRect(); return [Math.round(q.left * 10) / 10, Math.round(q.top * 10) / 10]; };
  const M = await import("/orrery-market-monitor/src/lib/mock.ts"), sent = M.mockAction("watch_list", {}).rows.find((x) => x.symbol === "7203.T")?.lim ?? null;
  const chips = document.querySelectorAll(".badge.lim").length, tr = [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')];
  if (tr.length) return { chips, sent, form: "table", rows: tr.map((r) => { const nm = r.querySelector("td.nm"), lnk = nm?.querySelector(".lnk"); return { sym: nm?.querySelector(".mut")?.textContent ?? null, last: r.children[3]?.textContent ?? null, words: [...r.children].map((td) => td.textContent), box: R(r), cells: [...r.children].map(R), figs: [...r.children].slice(3).map(at), name: lnk ? { text: lnk.textContent, box: R(lnk), cut: lnk.scrollWidth > lnk.clientWidth + 0.5 } : null }; }) };
  return { chips, sent, form: "phone", rows: [...document.querySelectorAll(".mp-row.starred")].map((r) => { const st = r.querySelector(".mp-st"), nm = r.querySelector(".mp-nm"), px = r.querySelector(".mp-px"); return { sym: st ? st.textContent.split(" · ")[0] : null, last: px?.textContent ?? null, words: [...r.children].map((c) => c.textContent), box: R(r), cells: [...r.children].map(R), figs: [px, r.lastElementChild].filter(Boolean).map(at), name: nm ? { text: nm.textContent, box: R(nm), cut: st ? st.scrollWidth > st.clientWidth + 1 : null } : null }; }) };
};
const CARD = ["LIMIT UP (ストップ高)", "last 3,487 JPY at 09:30 SGT (10:30 JST) is the day's upper limit", "since 09:12 SGT (10:12 JST)", "daily limits 2,487–3,487: base 2,987 (close of 20 Nov) ± 500", "JPX daily price limits, read 21 Nov 2026 · personal use", "Yahoo Finance, about 20 min late: it may have left the limit since", "a bid at the limit with no trade is not shown"];
const PHONE = { ...devices["iPhone 13"] }, P320 = { ...devices["iPhone SE"], viewport: { width: 320, height: 640 } };
const C1440 = { viewport: { width: 1440, height: 900 } }, C1280 = { viewport: { width: 1280, height: 720 } }, ONE = { size: "AUTO", compact: true, v: 2 };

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
        ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
      }

      console.log("\n[1b] KEY DATA with the switch on as with it off, though the answers carry the day's limits: no \"Daily limits\" row, every row, box and the page's height the same");
      for (const [what, opts, prefs, q] of [["1440x900", C1440, null, ""], ["1280x720", C1280, null, ""], ["1440x900 one-screen", C1440, ONE, ""], ["1280x720 one-screen", C1280, ONE, ""], ["iPhone 13", PHONE, null, ""], ["320x640", P320, null, ""], ["classic layout, iPhone 13", PHONE, null, "?phone=old"], ["classic layout, 320x640", P320, null, "?phone=old"]]) {
        const got = { true: {}, false: {} };
        for (const sw of [true, false]) {
          const { ctx, p, errs } = await open(b, opts, { prefs, on: sw, hash: `${q}#asset/7203.T` });
          for (const sym of ["7203.T", "6758.T", "7182.T"]) {
            if (sym !== "7203.T") { await p.goto("about:blank"); await p.goto(`${MOCK}${q}#asset/${sym}`, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700); }
            await p.waitForSelector("#st-key tr", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(300);
            got[sw][sym] = await p.evaluate(KEYDATA, sym).catch((e) => ({ error: String(e) }));
          }
          ck(`${what}, switch ${sw ? "on" : "off"}: no page errors`, errs.length === 0, errs); await ctx.close();
        }
        for (const sym of ["7203.T", "6758.T", "7182.T"]) {
          const on = got.true[sym], off = got.false[sym], ks = (x) => (x?.rows ?? []).map((r) => r.k);
          // 7203.T's figures are the stand-in day's with the switch on (lib/mock.ts) and its own without: of it the rows are
          // compared; of the two others everything
          const diff = !on?.rows || !off?.rows ? ["no KEY DATA"] : sym === "7203.T" ? (j(ks(on)) === j(ks(off)) ? [] : ["its rows"])
            : [...on.rows.filter((r, i) => j(r) !== j(off.rows[i])).map((r) => r.k), ...["panel", "words", "docH", "news"].filter((x) => j(on[x]) !== j(off[x])), ...(on.rows.length !== off.rows.length ? ["row count"] : [])];
          const sent = sym === "7203.T" ? on?.sent?.limits && on?.sent?.lim : on?.sent?.limits;
          ck(`${what} ${sym}: with the switch on, though the answer carries ${sym === "7203.T" ? "`limits` and `lim`" : "`limits`"} (${sent}), no "Daily limits" row (${on?.line ? "drawn" : "none"}) and ${sym === "7203.T" ? `the ${ks(on).length} rows of the switch off (its figures the stand-in day's)` : `every row's words and box, the panel (${on?.panel?.[3]} px), the page's height (${on?.docH} px) and NEWS's place as with it off`} (${diff.length} differ${diff.length ? `: ${diff.join("; ")}` : ""})`,
            !!sent && !!on?.rows && on.rows.length >= 10 && !on.line && !off.line && diff.length === 0, { diff, on: on?.rows?.map((r) => [r.k, r.box]), off: off?.rows?.map((r) => [r.k, r.box]), panel: [on?.panel, off?.panel], docH: [on?.docH, off?.docH], err: on?.error ?? off?.error });
        }
      }
    }

    if (PART === 2) {
      console.log("\n[2] WATCHLIST with the switch on as with it off, though 7203.T's row carries `lim`: no chip, every row as tall and every figure on its line");
      for (const [what, opts, prefs, q] of [["1440x900", C1440, null, ""], ["1440x900 S", C1440, { size: "S", compact: false, v: 2 }, ""], ["1440x900 XL", C1440, { size: "XL", compact: false, v: 2 }, ""], ["1280x720", C1280, null, ""], ["1280x720 L", C1280, { size: "L", compact: false, v: 2 }, ""], ["1280x720 XL", C1280, { size: "XL", compact: false, v: 2 }, ""], ["one-screen 1440x900", C1440, ONE, ""], ["one-screen 1280x720", C1280, ONE, ""], ["iPhone 13", PHONE, null, ""], ["320x640", P320, null, ""], ["classic layout, iPhone 13", PHONE, null, "?phone=old"], ["classic layout, 320x640", P320, null, "?phone=old"]]) {
        const got = {};
        for (const sw of [true, false]) {
          const { ctx, p, errs } = await open(b, opts, { prefs, on: sw, hash: `${q}#watch` });
          await p.waitForSelector('.panel[data-k="wl"] tbody tr, .mp-row.starred', { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(400);
          got[sw] = await p.evaluate(WL).catch((e) => ({ error: String(e), rows: [] }));
          ck(`${what}, switch ${sw ? "on" : "off"}: no page errors`, errs.length === 0, errs); await ctx.close();
        }
        // 7203.T's last and 1D are the stand-in day's with the switch on (lib/mock.ts) and its own without: of its row the
        // box, the name and each figure's line are compared; of every other row everything
        const on = got[true], off = got[false], t = on.rows.find((r) => r.sym === "7203.T");
        const diff = on.rows.filter((r, i) => { const o = off.rows[i]; if (!o || r.sym !== o.sym) return true; if (r.sym !== "7203.T") return j(r) !== j(o); return j(r.box) !== j(o.box) || j(r.name) !== j(o.name) || r.figs.length !== o.figs.length || r.figs.some((f, k) => Math.abs(f[1] - o.figs[k][1]) > 0.05); }).map((r) => r.sym);
        ck(`${what} (${on.form}): no chip with the switch on (${on.chips}), though 7203.T's row carries \`lim\` (${on.sent?.side ?? "none"}; its last ${t?.last}); every row as tall and every figure on its line as with the switch off, every other row's words and boxes the same (${diff.length} differ${diff.length ? `: ${diff.join(", ")}` : ""}; 7203.T's row ${t?.box?.[3]} px)`,
          on.chips === 0 && on.sent?.side === "up" && t?.last === "3,487" && on.rows.length === off.rows.length && on.rows.length >= 6 && diff.length === 0, { diff, err: on.error ?? off.error, on: on.rows.map((r) => [r.sym, r.box, r.figs]), off: off.rows.map((r) => [r.sym, r.box, r.figs]) });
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
          await p.addStyleTag({ content: NOBAR }); await p.waitForTimeout(300);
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
        ck(`${what}: every word and every box as with the switch off on the same answers (that page reads the switch off: ${off.side.sw === false}; its answer carries the same print at its limit: ${off.side.sent}, the head's price ${off.px}): ${words.length} of ${on.words.length} lines of words differ and ${boxes.length} of ${on.boxes.length} elements' boxes (${off.boxes.length} elements with it off); the head ${on.head} px against ${off.head}, the chart's tile ${on.tile} against ${off.tile}, the chart ${on.canvas} against ${off.canvas}, the page ${on.docH} px high against ${off.docH} and ${on.docW} wide against ${off.docW}`,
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
        else ck(`on: Help's paragraph after LIVE · CLOSED says what the chip is and that it is in a stock page's head, on a computer and in the layout made for phones, and that the classic layout on a phone shows none; its source, its delay, that it shows trades only, the days it does not show and that it is Tokyo's only, and nothing of KEY DATA or WATCHLIST (${help?.length} characters)`, !!help && ["ストップ高", "ストップ安", "in its page's head", "on a computer and, on a phone, in the layout made for phones", "The classic layout on a phone shows no chip", "JPX", "personal use", "20 minutes", "a bid at the limit with no trade shows none", "second-to-last session", "broadened", "does not hold", "not known to the Monitor", "no chip on a US name"].every((x) => help.includes(x)) && !/KEY DATA|WATCHLIST|daily limits of/i.test(help), help);
        ck(`${on ? "on" : "off"}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
    }
  } finally { await b.close(); }
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
