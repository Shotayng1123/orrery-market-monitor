// The Home Screen app's frame (PNAV-1, 23 Nov 2026; every account's since 30 Nov 2026; web/src/lib/scroller.ts): in the
// app added to a phone's Home Screen the document no longer scrolls; the page scrolls in #pscroll and the tab bar is the
// last item of a column, so it stands at the window's foot whatever the page's scroll. On the owner's iPhone the fixed
// bar and the sticky heads moved with iOS's lagging layout viewport; this Chromium cannot draw that fault, so these
// checks say what the frame does here, not that it mends iOS. An iPhone 15 Pro at its whole screen, 393 x 852, opened
// from the Home Screen (navigator.standalone and display-mode standalone, as an iPhone reports them). The local copy
// stands in for the two kinds of account there are (web/src/lib/paper.ts): `om_paper = "0"` draws the page as published
// for an account outside the paper book's preview list, six items in its bar, and `om_paper = "preview"` as for one in
// it, seven (pf-preview.cjs). The frame is the same for both; the first is every check's account here unless the check
// needs the paper book. Nothing here reads the machine's clock: every page sets `om_mock_now`.
//   [1] when it is on: the Home Screen app, the phone layout and the Monitor's page, all three, whatever the account;
//       Safari's tab, the classic layout and a computer keep the page as it was, and where the phone layout is not
//       drawn the gate follows nothing (no listener on display-mode)
//   [2] everyone's six tabs and a company's page, then MARKETS under the seven-item bar and PORTFOLIO with and without
//       books, at the top, the middle and the end, and through a long scroll and back by the wheel: the bar's foot on
//       the window's foot, the document never scrolled, the sticky head at the frame's top, the footer whole above the
//       bar at the end; a form's sticky foot on the bar (2b), the window turned (2c), and printing, where the frame
//       gives way (2d)
//   [3] a tab from the bar opens at its top; Back returns WATCHLIST and RESEARCH's list to where they stood; Forward
//       then shows the company's page at its top again, and Back from it, scrolled, the list where it stood
//  [3b] tabs left at different places from the bar: Back and Forward through them show each where it was left (the
//       browser's own restoring cannot reach #pscroll: lib/nav.ts keeps every entry's place while the frame is on);
//       after a reload, which forgets the places, a tab returned to shows at its top, not at the place of the tab left
//   [4] every kind of sheet opens, holds the page still, and closes by ✕, by Back and by a tap outside, with the page
//       where it was and scrolling again
//   [5] search and the watchlist's add box; the connection bar and the paper book's notice stand above the bar
//   [6] a signed-in page before the server has said whose it is (the sign-in server, `me` answered late): the frame
//       is on from the first drawing, and the answer, whatever it says of the preview, moves nothing on the screen;
//       signing out gives the window back; an account that must first replace its password gets that screen without
//       the frame
//   [7] the paper book's order ticket (P-2.1), a page of the book on a phone: opened by Buy / Sell at its top with its
//       title and name box in view, a name typed and looked up, sized by shares, the boxes taking the typing in view
//       above the bar, no line of it cut or taller than the frame's room, nothing of it under the bar; at the frame's
//       end the ticket's foot and the footer above the bar, and Send and the START sentence on the screen together;
//       every control brought whole into view; closed by Overview, then Back twice: the ticket's page, then Overview
//       where it stood; on an iPhone SE's screen the size box, below the fold, typed into above the bar; on a 320-px
//       phone with START's longest sentence, the same of its lines, its controls and Send; on the five phones (430x932
//       to 320x568) START and Send, and the ceiling's block and Send, put whole in one view, and live's two blocks whole
//       with Send at the frame's end (the designer's D15 and D16, 30 Nov 2026). The ticket's top is asked
//       for at the frame's end no more (30 Nov 2026): with the START row (P-2.3a) the ticket and what stands under it
//       need 809 px of this phone's 793-px frame on whole-px letters at the suite's clock, Tokyo shut (792 px as
//       installed, 0.8 px to spare; more at Tokyo's 15:25), so the ticket is read by scrolling, as it already was on
//       an iPhone SE. What is asked instead: while the ticket alone is no taller than the room under the row of
//       views, it can be put whole in one view. (On an iPhone the on-screen keyboard then covers the bar: not drawn
//       here.)
//   [8] two sheets open at once and closed in the order they opened (by script: no reader's path to that is known), in
//       Safari's tab and in the frame: the page behind holds still until the last one has gone, and nothing is left
//       written on html, body or #pscroll (SHEET-2)
//   [9] the opening, which the Home Screen app plays at every open: over the whole window, the bar's place included,
//       with the frame on under it from the first drawing
//  [10] a chart drawn just under the frame's foot (a row of MARKETS opened at the screen's lower edge) asks for its
//       history at once, as it does under a window's foot: it is near the box the page scrolls in
//  [11] a 320-px phone (320 x 568), WATCHLIST, in the frame and in a browser's tab: no section head's grey words reach
//       past the head's box (IN RESEARCH's "pieces that mention my names" did, by 6 px as installed and by 24 px on
//       whole px, where its last letter lay beside the screen: out of reach in the frame, and in a tab the whole page
//       was laid out 328 px wide), the heads that fitted are drawn as they were, and nothing of the page lies beside
//       the screen
// Run from web/:  node e2e/run.cjs phone-frame   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { routes } = require("./harness.cjs");
const MOCK = "http://localhost:5179/orrery-market-monitor/", GATE = "http://localhost:5183/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 1800)}`); };
const NOW = "2026-11-23T15:10:00Z", EMPTY = JSON.stringify({ seq: 0, consents: {}, books: [] });
const ID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const near = (a, b, d = 1) => Math.abs(a - b) <= d;
// the two accounts (the header): outside the paper book's preview list, as everyone but the owner is today, and in it
const OUT = { om_paper: "0" }, PREVIEW = { om_paper: "preview" };

/** A page. `home`: opened from the Home Screen; `ls`: storage set before the page loads (the account, OUT or PREVIEW,
 *  and what else a case needs); `phone`: false for a computer; `vp`: a phone's screen other than 393 x 852; `now`: the page's clock where a case needs another than NOW; `person`: not a browser driven by a program, so that
 *  the opening plays (e2e/opening.cjs), and the page is handed over as soon as `sel` is drawn, while it plays. */
async function open(b, { home = true, ls = OUT, phone = true, url = MOCK, hash = "market", sel = ".mp", route, wait = "networkidle", person = false, vp = { width: 393, height: 852 }, now = NOW } = {}) {
  const ctx = await b.newContext(phone ? { ...devices["iPhone 15 Pro"], viewport: vp, deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(([now, ls, home, person]) => {
    try { localStorage.setItem("om_mock_now", now); localStorage.setItem("om_a2hs_hide", "1"); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); } catch {}
    if (person) Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
    if (home) Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
    const mm = window.matchMedia.bind(window);
    // display-mode standalone as the Home Screen app reports it, and not standalone as a browser's tab does; the
    // listeners put on it are counted (only the frame's gate follows it). Its properties are defined, not assigned:
    // `matches` and `media` are getters of the real query, and assigning one throws, which made every read of
    // display-mode here throw until 23 Nov 2026.
    window.__dmFollow = 0;
    window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: home }, media: { value: q }, addEventListener: { value(t) { if (t === "change") window.__dmFollow++; } }, removeEventListener: { value() {} } }) : m; };
  }, [now, ls, home, person]);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  if (route) await route(p);
  await p.goto(url + "#" + hash, { waitUntil: wait });
  if (sel) await p.waitForSelector(sel, { timeout: 20000 });
  await p.addStyleTag({ content: "#mockbar{display:none!important}" });
  if (person) return { ctx, p, errs };
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  return { ctx, p, errs };
}
const frames = (p, n = 2) => p.evaluate((n) => new Promise((res) => { let k = 0; const f = () => (++k >= n ? res() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
const go = async (p, hash, sel) => {
  await p.evaluate((h) => new Promise((res) => { const drawn = () => requestAnimationFrame(() => requestAnimationFrame(() => res())); if (location.hash === `#${h}`) drawn(); else { addEventListener("hashchange", drawn, { once: true }); location.hash = h; } }), hash);
  if (sel) await p.waitForSelector(sel, { timeout: 20000 });
  await p.waitForTimeout(500);
};
/** The frame as drawn: whether it is on, the page's and the window's scroll, the bar and its items, the first sticky
 *  head, the footer. */
const state = (p) => p.evaluate(() => {
  const s = document.getElementById("pscroll"), n = document.getElementById("pnav"), R = (e) => (e ? e.getBoundingClientRect() : null);
  const head = document.querySelector("#grid .mp-head"), foot = document.querySelector("#wrap > footer"), cs = s ? getComputedStyle(s) : null;
  const hr = R(head), nr = R(n), fr = R(foot), sr = R(s);
  return {
    on: document.documentElement.classList.contains("pframe"), box: cs ? cs.display : null, ov: cs ? cs.overflowY : null, tabs: n ? [...n.querySelectorAll("a")].map((a) => a.textContent) : [],
    winY: window.scrollY, docH: document.documentElement.scrollHeight, ih: innerHeight, top: s ? s.scrollTop : null, max: s ? s.scrollHeight - s.clientHeight : null,
    sTop: sr ? sr.top : null, sBottom: sr ? sr.bottom : null, bar: nr ? { top: nr.top, bottom: nr.bottom, pos: getComputedStyle(n).position } : null,
    head: hr ? { top: hr.top, h: hr.height, sticky: getComputedStyle(head).position, natural: head.offsetTop } : null, foot: fr ? { top: fr.top, bottom: fr.bottom } : null,
  };
});
const scrollFrame = (p, y) => p.evaluate((y) => { const s = document.getElementById("pscroll"); s.scrollTop = y === "end" ? s.scrollHeight : y; return s.scrollTop; }, y);

(async () => {
  const b = await chromium.launch();

  console.log("\n[1] when the frame is on");
  {
    // [the case, how it is opened, whether the frame is on, the items in the bar (0: no bar is drawn)]
    const cases = [
      ["the Home Screen app, the phone layout, an account outside the list", {}, true, 6],
      ["the Home Screen app, the phone layout, the preview account", { ls: PREVIEW }, true, 7],
      ["the Home Screen app, the phone layout, the local copy as it starts (the paper book on)", { ls: {} }, true, 7],
      ["Safari's tab (not the Home Screen app), an account outside the list", { home: false }, false, 6],
      ["Safari's tab (not the Home Screen app), the preview account", { home: false, ls: PREVIEW }, false, 7],
      ["the Home Screen app, the classic phone layout, an account outside the list", { ls: { ...OUT, om_phone_v2: "0" }, sel: "#topbar" }, false, 0],
      ["the Home Screen app, the classic phone layout, the preview account", { ls: { ...PREVIEW, om_phone_v2: "0" }, sel: "#topbar" }, false, 0],
      ["the Home Screen app on a computer (1440x900), an account outside the list", { phone: false, sel: "#topbar" }, false, 0],
      ["the Home Screen app on a computer (1440x900), the preview account", { phone: false, ls: PREVIEW, sel: "#topbar" }, false, 0],
    ];
    const follow = [];
    for (const [name, o, want, items] of cases) {
      const { ctx, p, errs } = await open(b, o); const s = await state(p);
      const off = !s.on && s.box === "contents" && (s.bar == null || s.bar.pos === "fixed");
      ck(`${name}: ${want ? "on" : "off"} (pframe ${s.on}, #pscroll ${s.box}, the bar ${s.bar ? `${s.bar.pos}, ${s.tabs.length} items` : "not drawn"})`, (want ? s.on && s.box === "block" && s.bar?.pos === "relative" : off) && s.tabs.length === items && !errs.length, { s, errs });
      follow.push([name, await p.evaluate(() => window.__dmFollow ?? null), o.phone === false ? "computer" : o.ls?.om_phone_v2 === "0" ? "classic" : "phone"]);
      await ctx.close();
    }
    // the gate follows display-mode wherever the phone layout is drawn, each of them a page the frame is for now that
    // it is every account's (in a browser's tab as well: a tab can become the app's window), and reads nothing where
    // it is not drawn: the classic layout and a computer, whose window then does all it did before the frame
    const of = (k) => follow.filter((f) => f[2] === k).map((f) => f[1]);
    ck(`the gate follows display-mode where the phone layout is drawn (listeners: ${of("phone").join(", ")}) and puts no listener on it in the classic layout (${of("classic").join(", ")}) or on a computer (${of("computer").join(", ")})`, of("phone").every((n) => n >= 1) && of("classic").every((n) => n === 0) && of("computer").every((n) => n === 0), follow);
    // the layout changed in the menu, in the Home Screen app: CLASSIC LAYOUT gives the page back to the window, and
    // NEW LAYOUT, in the classic header, takes it into the frame again (the menu is in the header, at the page's top:
    // the page is at its top whenever the layout is changed)
    const { ctx, p, errs } = await open(b, { hash: "news" }), f0 = await state(p);
    const drawn = () => p.evaluate(() => ({ on: document.documentElement.classList.contains("pframe"), pv2: document.body.classList.contains("pv2"), box: getComputedStyle(document.getElementById("pscroll")).display, ov: getComputedStyle(document.documentElement).overflowY, winY: window.scrollY, docH: document.documentElement.scrollHeight, ih: innerHeight, bar: !!document.getElementById("pnav") }));
    await p.locator("#pv2-btns button").last().click(); await p.waitForTimeout(300); await p.locator("#pv2-off").click(); await p.waitForSelector("#pv2-on", { timeout: 8000 }); await p.waitForTimeout(700);
    const c0 = await drawn(); await p.mouse.move(150, 26); await p.mouse.wheel(0, 240); await p.waitForTimeout(350); const c1 = await drawn();
    ck(`CLASSIC LAYOUT chosen in the menu of the page in the frame: the classic layout without the frame (pframe ${c0.on}, #pscroll ${c0.box}, html overflow ${c0.ov}, no bar), and the window scrolls by the wheel (from ${Math.round(c0.winY)} to ${Math.round(c1.winY)}, the page ${c0.docH} px long)`,
      f0.on && !c0.pv2 && !c0.on && c0.box === "contents" && c0.ov === "visible" && !c0.bar && c0.docH > c0.ih && c1.winY > c0.winY, { f0, c0, c1 });
    await p.locator("#pv2-on").click(); await p.waitForSelector("#pnav", { timeout: 8000 }); await p.waitForTimeout(700); const f1 = await state(p);
    ck(`NEW LAYOUT: the phone layout in the frame again (pframe ${f1.on}, the bar ${f1.bar?.pos}, ${Math.round(f1.bar?.top)}-${Math.round(f1.bar?.bottom)} on the window's foot ${f1.ih}, the document at ${f1.winY}); no error on the page`, f1.on && f1.box === "block" && f1.bar?.pos === "relative" && near(f1.bar.bottom, f1.ih, 0.5) && f1.winY === 0 && f1.docH <= f1.ih && !errs.length, { f1, errs });
    await ctx.close();
  }

  console.log("\n[2] the phone's screens at the top, the middle and the end, and through a long scroll and back");
  {
    // everyone's six tabs and a company's page for an account outside the list; MARKETS under the seven-item bar and
    // PORTFOLIO for the preview account
    const SCREENS = [["MARKETS", "market", ".mp", OUT], ["NEWS", "news", ".mp", OUT], ["RESEARCH", "research", ".rs-row", OUT], ["EQUITIES", "equities", ".mp", OUT], ["RATES & FX", "rates", ".mp", OUT],
      ["WATCHLIST", "watch", ".mp-row.tap", OUT], ["a company page (7203.T)", "asset/7203.T", ".mp-hero", OUT],
      ["MARKETS, the preview account", "market", ".mp", PREVIEW], ["PORTFOLIO without books", "portfolio", "#pf-cards", { ...PREVIEW, om_mock_pf: EMPTY }], ["PORTFOLIO with books", "portfolio/all", "#pf-list, .pfp-list, .mp", PREVIEW]];
    for (const [name, hash, sel, ls] of SCREENS) {
      const { ctx, p, errs } = await open(b, { hash, sel, ls }), items = ls.om_paper === "preview" ? 7 : 6;
      for (const where of ["top", "middle", "end"]) {
        const m0 = await state(p), y = where === "top" ? 0 : where === "middle" ? Math.round(m0.max / 2) : "end";
        await scrollFrame(p, y); await frames(p); const s = await state(p);
        const barOk = s.bar && near(s.bar.bottom, s.ih, 0.5) && near(s.bar.bottom - s.bar.top, 59, 0.5) && near(s.sBottom, s.bar.top, 0.5) && s.tabs.length === items;
        const still = s.winY === 0 && s.docH <= s.ih;
        // the head sticks at the frame's top once the page has scrolled past its own place; above that it stands in it
        const headOk = !s.head || s.head.sticky !== "sticky" || (s.top > s.head.natural + 1 ? near(s.head.top, s.sTop, 0.5) : s.head.top >= s.sTop - 0.5);
        const footOk = where !== "end" || (s.foot && s.foot.top >= s.sTop - 0.5 && s.foot.bottom <= s.bar.top + 0.5 && near(s.top, s.max, 1));
        ck(`${name}, ${where} (frame at ${Math.round(s.top)} of ${s.max}): the bar ${Math.round(s.bar?.top)}-${Math.round(s.bar?.bottom)} on the window's foot ${s.ih}, ${s.tabs.length} items, the document at ${s.winY}${s.head ? `, the head at ${Math.round(s.head.top)}` : ""}${where === "end" && s.foot ? `, the footer ${Math.round(s.foot.top)}-${Math.round(s.foot.bottom)} above the bar` : ""}`,
          s.on && barOk && still && headOk && footOk, s);
      }
      // a long scroll and back by the wheel, to the frame's end and to its top again, looked at after every turn: the
      // frame scrolls and never the document, the bar stays on the foot, and the head stays at the frame's top wherever
      // the page has passed the head's own place. (The wheel over the header: a box of the page that scrolls by itself,
      // a calendar or a table, takes a wheel first; once the page has moved, the sticky head is under that point.)
      await scrollFrame(p, 0); await frames(p); const t0 = await state(p), own = t0.head ? t0.head.top - t0.sTop : null, seen = [];
      await p.mouse.move(150, 26);
      for (const dir of [1, -1]) for (let i = 0; i < 60; i++) {
        await p.mouse.wheel(0, dir * 800); await p.waitForTimeout(50); const s = await state(p); seen.push(s);
        if (dir > 0 ? s.top >= s.max - 1 : s.top <= 0) break;
      }
      await p.waitForTimeout(300); const t1 = await state(p), far = Math.max(...seen.map((s) => s.top));
      const sticks = (s) => !!s.head && s.head.sticky === "sticky" && own != null;
      const bad = seen.filter((s) => !(s.on && s.bar && near(s.bar.bottom, s.ih, 0.5) && near(s.sBottom, s.bar.top, 0.5) && s.winY === 0 && s.docH <= s.ih && (!sticks(s) || (s.top > own + 1 ? near(s.head.top, s.sTop, 0.5) : near(s.head.top - s.sTop, own - s.top, 1)))));
      const stuck = seen.filter((s) => sticks(s) && s.top > own + 1).length;
      // and the document has nowhere to go: asked to scroll, it stays
      const asked = await p.evaluate(() => { window.scrollTo(0, 400); document.documentElement.scrollTop = 400; const y = [window.scrollY, document.documentElement.scrollTop, document.body.scrollTop]; window.scrollTo(0, 0); return y; });
      ck(`${name}: a long scroll and back by the wheel (${seen.length} turns: to ${Math.round(far)} of ${t0.max}, then back to ${Math.round(t1.top)}): at every turn the bar on the window's foot and the document at 0${sticks(t0) ? `, the head at the frame's top wherever the page has passed its place (${stuck} turns)` : ""}; the document asked to scroll to 400 stays at ${asked.join(", ")}`,
        t0.on && far >= t0.max - 1 && t1.top === 0 && bad.length === 0 && (t0.max < 100 || far >= 100) && (!sticks(t0) || t0.max <= own + 800 || stuck >= 1) && asked.every((y) => y === 0), { bad: bad.slice(0, 2), far, max: t0.max, back: t1.top, own, stuck, asked });
      ck(`${name}: no error on the page`, !errs.length, errs);
      await ctx.close();
    }
  }

  console.log("\n[2b] a form's foot (sticky to the bottom) stands on the tab bar");
  {
    const { ctx, p, errs } = await open(b, { hash: "portfolio/new/ar-ls-jp", sel: "#pf-review", ls: PREVIEW });
    for (const where of ["top", "middle", "end"]) {
      const m0 = await state(p); await scrollFrame(p, where === "top" ? 0 : where === "middle" ? Math.round(m0.max / 2) : "end"); await frames(p);
      const s = await state(p), f = await p.evaluate(() => { const e = document.querySelector(".pfp-foot"), r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, natural: e.offsetTop + e.offsetHeight }; });
      // the foot stands on the frame's foot (the bar's top) wherever the page is, and comes to its own place at the end
      const ok = f.bottom <= s.bar.top + 0.5 && (where === "end" ? f.top >= s.sTop : near(f.bottom, s.sBottom, 0.5)) && s.winY === 0;
      ck(`the new book's form, ${where} (frame at ${Math.round(s.top)} of ${s.max}): its foot ${Math.round(f.top)}-${Math.round(f.bottom)}, the bar's top ${Math.round(s.bar.top)}`, ok, { f, s });
    }
    ck("no error on the page", !errs.length, errs);
    await ctx.close();
  }

  console.log("\n[2c] the frame follows the window: turned on its side and back");
  {
    const { ctx, p, errs } = await open(b, { hash: "rates", sel: ".mp" });
    await scrollFrame(p, 600); await frames(p);
    for (const [w, h, name] of [[852, 393, "on its side, 852 x 393"], [393, 852, "upright again, 393 x 852"]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500);
      const s = await state(p);
      ck(`${name}: the bar ${Math.round(s.bar.top)}-${Math.round(s.bar.bottom)} on the window's foot ${s.ih}, the frame ${Math.round(s.sBottom)} tall, the document at ${s.winY}`, s.on && near(s.bar.bottom, s.ih, 0.5) && near(s.sBottom, s.bar.top, 0.5) && s.winY === 0 && s.docH <= s.ih, s);
    }
    ck("no error on the page", !errs.length, errs);
    await ctx.close();
  }

  console.log("\n[2d] printing a piece (RESEARCH's PDF): the frame gives way to the whole page");
  {
    const { ctx, p, errs } = await open(b, { hash: "research", sel: ".rs-row" });
    await p.locator(".rs-row").first().click(); await p.waitForSelector(".mp-doc h1"); await p.waitForTimeout(400);
    await p.emulateMedia({ media: "print" }); await p.waitForTimeout(200);
    const pr = await p.evaluate(() => ({ box: getComputedStyle(document.getElementById("pscroll")).display, ov: getComputedStyle(document.documentElement).overflowY, docH: document.documentElement.scrollHeight, ih: innerHeight }));
    await p.emulateMedia({ media: "screen" }); await p.waitForTimeout(200); const back = await state(p);
    ck(`printing: #pscroll ${pr.box}, the page's overflow ${pr.ov}, the piece ${pr.docH} px long over a ${pr.ih}-px window; on the screen again the frame is back (${back.box})`, pr.box === "contents" && pr.ov === "visible" && pr.docH > pr.ih && back.on && back.box === "block", { pr, back });
    ck("no error on the page", !errs.length, errs);
    await ctx.close();
  }

  console.log("\n[3] a tab opens at its top; Back returns a list to where it stood");
  {
    const { ctx, p, errs } = await open(b, { hash: "market" });
    const s0 = await state(p); await scrollFrame(p, Math.round(s0.max / 2)); await frames(p);
    await p.locator('#pnav a[href="#news"]').click(); await p.waitForSelector('#grid[data-view="news"]'); await p.waitForTimeout(500);
    const a = await state(p);
    ck(`MARKETS at ${Math.round(s0.max / 2)} › NEWS from the bar: NEWS opens at its top (${a.top}), the document at ${a.winY}`, a.top === 0 && a.winY === 0, a);
    await scrollFrame(p, 900); await frames(p); await p.locator('#pnav a[href="#news"]').click(); await p.waitForTimeout(400);
    const a2 = await state(p); ck(`NEWS at 900 › NEWS again from the bar: back to its top (${a2.top})`, a2.top === 0, a2);
    // WATCHLIST › a company › Back (the page's own and the browser's): the last company of "My names" (a symbol with no
    // "^" or "=": not an index, a currency or a future), brought to the middle of the frame so that the list stands well
    // down
    await go(p, "watch", ".mp-row.tap");
    for (const how of ["the page's ‹ button", "the browser's Back"]) {
      const sym = await p.evaluate(() => { const s = document.getElementById("pscroll"), rows = [...document.querySelectorAll(".mp-sec")].slice(0, 1).flatMap((x) => [...x.querySelectorAll(".mp-row.tap")]);
        const symOf = (r) => (r.innerText.split("\n").find((l) => / · /.test(l)) ?? "").split(" · ")[0].trim();
        const co = rows.filter((r) => !!symOf(r) && !/[=^]/.test(symOf(r)));
        const r = co[co.length - 1] ?? rows[rows.length - 1]; r.setAttribute("data-pick", "1"); s.scrollTop += r.getBoundingClientRect().top - 400; return symOf(r); });
      await p.waitForTimeout(250);
      const row = p.locator("[data-pick]"), y = (await state(p)).top, name = (await row.locator(".n").textContent())?.trim();
      await row.click(); await p.waitForFunction(() => location.hash !== "#watch", null, { timeout: 15000 }); await p.waitForTimeout(900);
      const c = await state(p), h1 = await p.evaluate(() => ({ text: document.querySelector(".mp-doc h1")?.textContent ?? null, hash: decodeURIComponent(location.hash), hero: !!document.querySelector(".mp-hero") }));
      ck(`WATCHLIST at ${Math.round(y)} › ${name} (${sym}): the company's page opens at its top (${c.top}), "${h1.text}" (${h1.hash})`, y > 100 && c.top === 0 && c.winY === 0 && h1.hash === `#asset/${sym}` && h1.hero && !!h1.text, { y, c, h1, sym });
      const own = how !== "the browser's Back" && (await p.locator(".mp-head .mp-back").count()) > 0;
      if (own) await p.locator(".mp-head .mp-back").click(); else await p.goBack();
      await p.waitForSelector('#grid[data-view="watch"] .mp-row.tap'); await p.waitForTimeout(1200);
      await p.evaluate(() => document.querySelector("[data-pick]")?.removeAttribute("data-pick"));
      const back = await state(p);
      ck(`Back by ${own ? how : "the browser's Back"}: WATCHLIST where it stood (${Math.round(back.top)} against ${Math.round(y)}), the document at ${back.winY}`, near(back.top, y, 2) && back.winY === 0, { back, y });
      // Forward: the company's page again, at its top as it was left (the frame kept the list's place under it until
      // 30 Nov 2026: the name stood off the screen); then, that page scrolled, Back: the list where it stood
      await p.goForward(); await p.waitForFunction((h) => decodeURIComponent(location.hash) === h, `#asset/${sym}`, { timeout: 15000 }); await p.waitForSelector(".mp-hero"); await p.waitForTimeout(1200);
      const fw = await state(p), fh = await p.evaluate(() => document.querySelector(".mp-doc h1")?.textContent ?? null);
      ck(`Forward: ${name}'s page at its top again (${Math.round(fw.top)}; the list stood at ${Math.round(y)}), "${fh}"`, fw.top === 0 && fw.winY === 0 && fh === h1.text, { fw, fh, y });
      const down = await scrollFrame(p, Math.abs(y - 300) > 60 ? 300 : 500); await frames(p);
      await p.goBack(); await p.waitForSelector('#grid[data-view="watch"] .mp-row.tap'); await p.waitForTimeout(1200);
      const again = await state(p);
      ck(`Back from it, left at ${Math.round(down)}: WATCHLIST where it stood (${Math.round(again.top)} against ${Math.round(y)})`, Math.abs(down - y) > 50 && near(again.top, y, 2) && again.winY === 0, { again, y, down });
    }
    // RESEARCH's list › a piece › Back
    await go(p, "research", ".rs-row");
    const piece = p.locator(".rs-row").nth(14); await piece.scrollIntoViewIfNeeded(); await p.waitForTimeout(250);
    const ry = (await state(p)).top; await piece.click(); await p.waitForSelector(".mp-doc h1"); await p.waitForTimeout(500);
    const rd = await state(p);
    ck(`RESEARCH's list at ${Math.round(ry)} › a piece: it opens at its top (${rd.top})`, ry > 100 && rd.top === 0 && rd.winY === 0, { ry, rd });
    await p.goBack(); await p.waitForSelector(".rs-row"); await p.waitForTimeout(900);
    const rb = await state(p);
    ck(`Back: RESEARCH's list where it stood (${Math.round(rb.top)} against ${Math.round(ry)})`, near(rb.top, ry, 2) && rb.winY === 0, { rb, ry });
    ck("no error on the page", !errs.length, errs);
    await ctx.close();
  }

  console.log("\n[3b] tabs left at different places: Back and Forward show each where it was left");
  {
    const { ctx, p, errs } = await open(b, { hash: "market" });
    const NAMES = { market: "MARKETS", news: "NEWS", watch: "WATCHLIST", equities: "EQUITIES" };
    const view = () => p.evaluate(() => document.getElementById("grid")?.getAttribute("data-view") ?? null);
    // each tab is left at a place of its own: scrolled there, then the next one tapped in the bar, which opens at its top
    const left = { market: await scrollFrame(p, 300) }, opened = [];
    for (const [id, y] of [["news", 700], ["watch", 250], ["equities", 400]]) {
      await frames(p); await p.locator(`#pnav a[href="#${id}"]`).click(); await p.waitForSelector(`#grid[data-view="${id}"]`); await p.waitForTimeout(600);
      opened.push((await state(p)).top); left[id] = await scrollFrame(p, y);
    }
    await frames(p);
    const places = Object.values(left);
    ck(`MARKETS, NEWS, WATCHLIST and EQUITIES, each opened from the bar at its top (${opened.join(", ")}) and left at ${places.join(", ")}`, opened.every((t) => t === 0) && places.join() === "300,700,250,400", { opened, left });
    const trip = async (how, id) => {
      if (how === "Back") await p.goBack(); else await p.goForward();
      await p.waitForSelector(`#grid[data-view="${id}"]`, { timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(1200);
      const s = await state(p), v = await view();
      ck(`${how}: ${NAMES[id]} where it was left (${Math.round(s.top)} against ${left[id]}), the document at ${s.winY}`, v === id && near(s.top, left[id], 2) && s.winY === 0, { v, top: s.top, want: left[id], winY: s.winY, max: s.max });
    };
    for (const id of ["watch", "news", "market"]) await trip("Back", id);
    for (const id of ["news", "watch", "equities"]) await trip("Forward", id);
    // a reload forgets the places (they live in the page's memory; each entry keeps its mark): EQUITIES, drawn again
    // and scrolled, then Back: WATCHLIST at its top, not at the place EQUITIES was left at; Forward: EQUITIES there
    await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector('#grid[data-view="equities"] .mp'); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
    const r0 = await state(p), ry = await scrollFrame(p, 520); await frames(p);
    await p.goBack(); await p.waitForSelector('#grid[data-view="watch"]', { timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(1200);
    const r1 = await state(p), v1 = await view();
    ck(`after a reload (the frame on, EQUITIES at ${Math.round(r0.top)}), EQUITIES scrolled to ${Math.round(ry)}, Back: WATCHLIST, whose place is no longer known, at its top (${Math.round(r1.top)})`, r0.on && ry === 520 && v1 === "watch" && r1.top === 0 && r1.winY === 0, { r0: { on: r0.on, top: r0.top }, ry, v1, top: r1.top, winY: r1.winY });
    await p.goForward(); await p.waitForSelector('#grid[data-view="equities"]', { timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(1200);
    const r2 = await state(p), v2 = await view();
    ck(`Forward: EQUITIES where it was left after the reload (${Math.round(r2.top)} against ${Math.round(ry)})`, v2 === "equities" && near(r2.top, ry, 2) && r2.winY === 0, { v2, top: r2.top, ry });
    ck("no error on the page", !errs.length, errs);
    await ctx.close();
  }

  console.log("\n[4] every kind of sheet: it opens, the page holds still, and it closes by ✕, Back and a tap outside");
  {
    const SHEETS = [
      ["Preview (PORTFOLIO's first line)", "portfolio", "#pf-cards", "#pf-preview", EMPTY],
      ["PAPER (a book's mark)", `portfolio/${ID(1)}`, "#pf-switch", "#pf-paper"],
      ["the book switch", `portfolio/${ID(1)}`, "#pf-switch", "#pf-switch"],
      ["Whose it is (a value's tag)", "portfolio/new/ar-ls-jp/edit/targets", "#pf-equiv", '[data-row="band"] .pf-tap.by'],
      ["a setting's change (a sheet with a foot)", `portfolio/${ID(1)}/settings`, "[data-sec]", '[data-sec="limits"] button.pfp-set[data-row="one_long"]'],
      ["Source (a \"personal use\" line), an account outside the list", "equities/topix", ".psrc", ".psrc", null, OUT],
    ];
    for (const [name, hash, ready, trigger, store, account] of SHEETS) {
      const { ctx, p, errs } = await open(b, { hash, sel: ready, ls: { ...(account ?? PREVIEW), ...(store ? { om_mock_pf: store } : {}) } });
      const res = [];
      for (const how of ["✕", "Back", "a tap outside"]) {
        const t = p.locator(trigger).first(); await t.scrollIntoViewIfNeeded();
        // the page a little scrolled, where the frame can: the sheet must leave it there
        await p.evaluate((sel) => { const s = document.getElementById("pscroll"), e = document.querySelector(sel); const r = e.getBoundingClientRect(); s.scrollTop += Math.max(0, r.top - 300); }, trigger); await frames(p);
        const before = await state(p), hashBefore = await p.evaluate(() => location.hash);
        await t.click(); await p.waitForSelector(".sheet", { timeout: 8000 }); await p.waitForTimeout(350);
        const during = await state(p);
        // a wheel over the dimmed page: nothing under it moves
        await p.mouse.move(196, 60); await p.mouse.wheel(0, 400); await p.waitForTimeout(300); const wheeled = await state(p);
        if (how === "✕") await p.locator(".sheet-head .x").click();
        else if (how === "Back") await p.goBack();
        else await p.mouse.click(196, 30);
        await p.waitForFunction(() => !document.querySelector(".sheet"), null, { timeout: 5000 }).catch(() => undefined); await p.waitForTimeout(700);
        const after = await state(p), gone = await p.evaluate(() => !document.querySelector(".sheet")), hashAfter = await p.evaluate(() => location.hash);
        await p.mouse.move(196, 420); await p.mouse.wheel(0, -60); await p.waitForTimeout(300); const moved = await state(p);
        res.push({ how, before: before.top, during: { ov: during.ov, top: during.top, winY: during.winY }, wheeled: wheeled.top, after: { ov: after.ov, top: after.top, winY: after.winY }, gone, hashBefore, hashAfter, moved: moved.top, max: after.max });
        const ok = during.ov === "hidden" && near(during.top, before.top) && near(wheeled.top, before.top) && wheeled.winY === 0 && gone && after.ov === "auto" && near(after.top, before.top) && after.winY === 0 && hashAfter === hashBefore && (before.top < 1 || moved.top < after.top);
        ck(`${name}, closed by ${how}: held still while open (overflow ${during.ov}, ${Math.round(during.top)} → ${Math.round(wheeled.top)} under a wheel), closed with the page at ${Math.round(after.top)} (was ${Math.round(before.top)}) and scrolling again`, ok, res[res.length - 1]);
      }
      ck(`${name}: no error on the page`, !errs.length, errs);
      await ctx.close();
    }
  }

  console.log("\n[5] search, the watchlist's add box, and what stands above the bar");
  {
    const { ctx, p, errs } = await open(b, { hash: "market" });
    await p.locator('#pv2-btns button[aria-label="Search stocks, bonds, currencies"]').click(); await p.waitForSelector("#topbar.open #search input");
    await p.locator("#search input").fill("toyota"); await p.waitForSelector(".sres .sitem:not(.mut)", { timeout: 8000 });
    const res = await p.evaluate(() => { const r = document.querySelector(".sres").getBoundingClientRect(); return { n: document.querySelectorAll(".sres .sitem:not(.mut)").length, top: r.top, bottom: r.bottom }; });
    await p.locator(".sres .sitem:not(.mut)").first().dispatchEvent("mousedown"); await p.waitForSelector(".mp-hero", { timeout: 15000 }); await p.waitForTimeout(500);
    const s = await state(p), hash = await p.evaluate(() => location.hash);
    ck(`search: "toyota" lists ${res.n} names in view (${Math.round(res.top)}-${Math.round(res.bottom)}), and the first opens its page at its top (${hash}, frame at ${s.top})`, res.n > 0 && res.bottom <= s.bar.top && /^#asset\//.test(hash) && s.top === 0 && s.winY === 0, { res, s, hash });
    await go(p, "watch", ".mp-row.tap");
    const box = p.locator("#wl-add"); await box.scrollIntoViewIfNeeded(); await box.click(); await box.fill("toyo");
    await p.waitForSelector("#wl-cands .mp-cand .n", { timeout: 8000 }); await p.waitForTimeout(300);
    const wl = await p.evaluate(() => { const i = document.querySelector("#wl-add").getBoundingClientRect(), c = document.querySelector("#wl-cands").getBoundingClientRect(); return { focus: document.activeElement?.id, input: [i.top, i.bottom], cands: [c.top, c.bottom], n: document.querySelectorAll("#wl-cands .mp-cand").length }; });
    const s2 = await state(p);
    ck(`the watchlist's add box: typed into (focus ${wl.focus}), ${wl.n} candidates under it, the box in view (${Math.round(wl.input[0])}-${Math.round(wl.input[1])}), the document at ${s2.winY}`, wl.focus === "wl-add" && wl.n > 0 && wl.input[0] >= s2.sTop && wl.input[1] <= s2.bar.top && s2.winY === 0, { wl, s2 });
    // the connection bar (#footbars) and the paper book's notice (.pf-flash) stand above the bar, as before
    await ctx.setOffline(true); await p.evaluate(() => window.dispatchEvent(new Event("offline"))); await p.waitForSelector("#footbars #netbar", { timeout: 8000 }); await p.waitForTimeout(300);
    const fb = await p.evaluate(() => { const f = document.querySelector("#footbars > div").getBoundingClientRect(), n = document.querySelector("#pnav").getBoundingClientRect(); return { bottom: f.bottom, top: f.top, bar: n.top }; });
    ck(`the connection bar stands above the tab bar (its foot ${Math.round(fb.bottom)}, the bar's top ${Math.round(fb.bar)})`, fb.bottom <= fb.bar && fb.top > 0, fb);
    await ctx.setOffline(false); await p.evaluate(() => window.dispatchEvent(new Event("online")));
    ck("no error on the page", !errs.length, errs);
    await ctx.close();
  }
  {
    // the paper book's notice, on a page of the preview account
    const { ctx, p, errs } = await open(b, { hash: "portfolio/all", sel: "#pf-list, .mp", ls: PREVIEW });
    // the notice through the page's own module (the address the page loaded it from: a development server that has
    // hot-updated a file serves it with a ?t= stamp, and a bare import would be another copy with no notice on screen)
    await p.evaluate(async () => {
      const u = performance.getEntriesByType("resource").map((e) => e.name).filter((n) => n.includes("/src/components/pf/shared.tsx")).pop() ?? "/orrery-market-monitor/src/components/pf/shared.tsx";
      const m = await import(u); m.flash("A stand-in notice for this check.");
    });
    await p.waitForSelector(".pf-flash", { timeout: 5000 }); await p.waitForTimeout(200);
    const fl = await p.evaluate(() => { const f = document.querySelector(".pf-flash").getBoundingClientRect(), n = document.querySelector("#pnav").getBoundingClientRect(); return { bottom: f.bottom, bar: n.top }; });
    ck(`the paper book's notice stands above the tab bar (its foot ${Math.round(fl.bottom)}, the bar's top ${Math.round(fl.bar)})`, fl.bottom <= fl.bar, fl);
    ck("no error on the page", !errs.length, errs);
    await ctx.close();
  }

  console.log("\n[6] a signed-in page before the server has said whose it is (the sign-in server; `me` answered late)");
  {
    const tokenFor = (id) => Buffer.from(JSON.stringify({ id })).toString("base64") + ".sig";
    // `me` held until it is let go, then answered with `answer` (the page is never idle on the network until then)
    const late = (answer) => {
      let release; const held = new Promise((r) => { release = r; }), told = { done: false };
      const route = async (p) => {
        await routes(p);
        await p.route("**/fakeapi?*", async (r) => {
          if (new URL(r.request().url()).searchParams.get("action") !== "me") return r.fallback();
          if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" } });
          await held;
          await r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ email: "reader@example.com", role: "user", mustChange: false, ...answer }) });
          told.done = true;
        });
      };
      return { route, release, told };
    };
    const said = async (p, told) => { for (let i = 0; i < 80 && !told.done; i++) await p.waitForTimeout(100); await frames(p, 3); await p.waitForTimeout(300); };
    for (const [who, answer] of [["an account outside the list", { paperPreview: false }], ["an account in the list", { paperPreview: true }]]) {
      const { route, release, told } = late(answer);
      const { ctx, p, errs } = await open(b, { url: GATE, hash: "news", sel: ".mp .mp-sec", ls: { ...OUT, om_token: tokenFor("reader@example.com") }, route, wait: "domcontentloaded" });
      await p.waitForTimeout(1200);
      const s0 = await state(p);
      ck(`${who}, before the server's word: the frame is on from the first drawing (pframe ${s0.on}, the bar ${s0.bar?.pos}, its foot ${Math.round(s0.bar?.bottom)} of ${s0.ih}), the document at ${s0.winY}`, !told.done && s0.on && s0.box === "block" && s0.bar?.pos === "relative" && near(s0.bar.bottom, s0.ih, 0.5) && s0.winY === 0 && s0.docH <= s0.ih, s0);
      await scrollFrame(p, 700); await frames(p);
      // what stands at the middle of the screen, and the header, before the word comes
      const mark = await p.evaluate(() => { const e = document.elementFromPoint(196, 420); e.setAttribute("data-mark", "1"); const t = document.querySelector("#topbar").getBoundingClientRect(); return { top: e.getBoundingClientRect().top, tag: e.tagName, head: t.height, y: document.getElementById("pscroll").scrollTop }; });
      release(); await said(p, told);
      const s1 = await state(p), after = await p.evaluate(() => ({ top: document.querySelector("[data-mark]")?.getBoundingClientRect().top ?? null, head: document.querySelector("#topbar").getBoundingClientRect().height }));
      const moved = after.top - mark.top, headChange = after.head - mark.head;
      ck(`${who}: the word comes with the frame at ${Math.round(mark.y)}: the frame stays on and holds the place (at ${Math.round(s1.top)}, the document at ${s1.winY}), the content moved ${moved.toFixed(1)} px on the screen (the header changed ${headChange.toFixed(1)} px), the bar on the foot`,
        told.done && mark.y > 100 && s1.on && s1.winY === 0 && near(s1.top, mark.y, 1) && after.top != null && Math.abs(moved) <= Math.abs(headChange) + 1 && near(s1.bar.bottom, s1.ih, 0.5), { s1, mark, after });
      await p.evaluate(() => window.dispatchEvent(new Event("om:unauth"))); await p.waitForSelector(".gatewrap .modal", { timeout: 8000 }); await p.waitForTimeout(300);
      const out = await p.evaluate(() => ({ on: document.documentElement.classList.contains("pframe"), ov: getComputedStyle(document.documentElement).overflowY, frame: !!document.getElementById("pscroll") }));
      ck(`${who}, signing out: the sign-in screen without the frame (pframe ${out.on}, html overflow ${out.ov})`, !out.on && out.ov === "visible" && !out.frame, out);
      ck("no error on the page", !errs.length, errs);
      await ctx.close();
    }
    // an account whose password was set for it: once the server says so, the page gives way to the screen that asks for
    // a new one, and the frame goes with the page
    {
      const { route, release, told } = late({ mustChange: true });
      const { ctx, p, errs } = await open(b, { url: GATE, hash: "market", sel: "#pnav", ls: { ...OUT, om_token: tokenFor("reader@example.com") }, route, wait: "domcontentloaded" });
      await p.waitForTimeout(800); const s0 = await state(p);
      release(); await p.waitForSelector(".gatewrap .modal", { timeout: 8000 }); await said(p, told);
      const out = await p.evaluate(() => { const m = document.querySelector(".gatewrap .modal").getBoundingClientRect(); return { on: document.documentElement.classList.contains("pframe"), ov: getComputedStyle(document.documentElement).overflowY, frame: !!document.getElementById("pscroll"), bar: !!document.getElementById("pnav"), title: document.querySelector(".gatewrap .modal h3")?.textContent ?? null, modal: [m.top, m.bottom], ih: innerHeight, winY: scrollY }; });
      ck(`an account that must replace its password: the page in the frame until the server says so (pframe ${s0.on}), then "${out.title}" without the frame (pframe ${out.on}, html overflow ${out.ov}, no bar), its box ${Math.round(out.modal[0])}-${Math.round(out.modal[1])} in the window's ${out.ih}`,
        s0.on && !out.on && out.ov === "visible" && !out.frame && !out.bar && /new password/i.test(out.title ?? "") && out.modal[0] >= 0 && out.modal[1] <= out.ih && out.winY === 0 && !errs.length, { s0, out, errs });
      await ctx.close();
    }
  }

  console.log("\n[7] the order ticket, a page of the book: opened, typed into, sized by shares, closed, Back");
  {
    // the bar on the foot, the frame's foot on the bar's top, the document still (as in [2])
    const framed = (s) => s.on && near(s.bar.bottom, s.ih, 0.5) && near(s.bar.bottom - s.bar.top, 59, 0.5) && near(s.sBottom, s.bar.top, 0.5) && s.winY === 0 && s.docH <= s.ih;
    // the ticket's section, the box with the focus, and what is drawn at the bar's place (each point's element inside the bar)
    const tk = (p) => p.evaluate(() => {
      const t = document.getElementById("pf-ticket"), sec = t?.closest(".mp-sec"), r = sec?.getBoundingClientRect(), a = document.activeElement, ar = a && a !== document.body ? a.getBoundingClientRect() : null, n = document.getElementById("pnav").getBoundingClientRect();
      const under = []; for (const x of [8, innerWidth / 4, innerWidth / 2, innerWidth * 3 / 4, innerWidth - 8]) for (const y of [n.top + 2, n.top + 30, n.bottom - 2]) { const e = document.elementFromPoint(x, y); if (!e || !e.closest("#pnav")) under.push(`${x},${Math.round(y)}:${e ? e.tagName + (e.id ? "#" + e.id : "") : "none"}`); }
      return { open: !!t, sec: r ? { top: r.top, bottom: r.bottom } : null, focus: a?.id ?? "", fbox: ar ? { top: ar.top, bottom: ar.bottom } : null, under, hash: location.hash, overview: !!document.getElementById("pf-overview"), qty: document.getElementById("pf-t-qty")?.innerText ?? null };
    });
    // What the frame shows of the page: from V, the foot of the book's row of views (.pfp-views is sticky at the frame's
    // top, so what stands above its foot is covered or scrolled away), to B, the bar's top. An element is WHOLE IN VIEW
    // when its box lies between V and B (0.5 px) and inside the screen's width and the point at its middle is its own
    // (nothing drawn over it). `bring`: each element is first brought to the frame's middle, as a reader scrolls to it;
    // a reader's finger moves the frame up and down only, so an element that scrollIntoView reached by moving a box
    // around it or the window sideways (`side`: a card that clips its content does move so) is not in view, and the
    // boxes are put back before the next is brought.
    const TITLE = ".mp-sec:has(#pf-ticket) > h2", SIDES = [1, 2, 3, 4].map((k) => `#pf-t-sides > button:nth-of-type(${k})`);
    const CONTROLS = ["#pf-t-symbol", "#pf-t-look", ...SIDES, "#pf-t-by", "#pf-t-value", "#pf-t-send"];
    const view = (p, sels, bring = false) => p.evaluate(async ([sels, bring]) => {
      const s = document.getElementById("pscroll"), row = document.querySelector(".pfp-views"), n = document.getElementById("pnav"), out = [];
      for (const sel of sels) {
        const e = document.querySelector(sel);
        if (!e) { out.push({ sel, missing: true, whole: false }); continue; }
        if (bring) { e.scrollIntoView({ block: "center" }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
        const V = Math.max(s.getBoundingClientRect().top, row ? row.getBoundingClientRect().bottom : 0), B = n.getBoundingClientRect().top, r = e.getBoundingClientRect();
        const at = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2), own = !!at && (at === e || e.contains(at));
        const moved = []; for (let a = e.parentElement; a; a = a.parentElement) if (a.scrollLeft) moved.push(a);
        const side = moved.reduce((n, a) => n + Math.abs(a.scrollLeft), Math.abs(window.scrollX));
        out.push({ sel, top: r.top, bottom: r.bottom, left: r.left, right: r.right, V, B, own, side, over: own ? "" : at ? at.tagName + (at.id ? "#" + at.id : "") + (at.className ? "." + at.className : "") : "none", text: (e.innerText ?? "").replace(/\s+/g, " ").trim().slice(0, 60),
          whole: r.top >= V - 0.5 && r.bottom <= B + 0.5 && r.left >= 0 && r.right <= innerWidth && own && side === 0 });
        if (side) { for (const a of moved) a.scrollLeft = 0; window.scrollTo(0, window.scrollY); }
      }
      return out;
    }, [sels, bring]);
    const span = (v) => (v.missing ? "not drawn" : `${Math.round(v.top)}-${Math.round(v.bottom)}`);
    // The ticket's lines of words (the name's, the result's, the START sentence, the note): each one's own width against
    // its box's (cut where its content is more than 1 px wider), its box against the screen's width, and its height
    // against the frame's room, B less the frame's top and the row of views' height: a line taller than that could
    // not be read in one piece. With them the ticket's section, the START sentence's words and its number of lines.
    const lines = (p) => p.evaluate(() => {
      const s = document.getElementById("pscroll").getBoundingClientRect(), row = document.querySelector(".pfp-views").getBoundingClientRect(), B = document.getElementById("pnav").getBoundingClientRect().top, room = B - s.top - row.height;
      const sec = document.getElementById("pf-ticket")?.closest(".mp-sec")?.getBoundingClientRect(), f = document.getElementById("pf-t-fill");
      const rows = (e) => { const g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size; };
      return { room, rowH: row.height, iw: innerWidth, secH: sec ? sec.height : null, fill: f ? { text: f.textContent, lines: rows(f), warn: f.classList.contains("warn") } : null,
        of: ["pf-t-name", "pf-t-result", "pf-t-fill", "pf-t-note"].map((id) => { const e = document.getElementById(id); if (!e) return { id, missing: true, ok: false }; const r = e.getBoundingClientRect();
          return { id, sw: e.scrollWidth, cw: e.clientWidth, left: r.left, right: r.right, h: r.height, ok: e.scrollWidth <= e.clientWidth + 1 && r.left >= 0 && r.right <= innerWidth && r.height > 0 && r.height <= room }; }) };
    });
    const tall = (l) => l.of.map((x) => `${x.id.slice(5)} ${x.missing ? "not drawn" : Math.round(x.h)}`).join(", ");
    // The ticket's section brought to the room's top (its top on V), or as near as the frame scrolls.
    const toTop = (p) => p.evaluate(() => new Promise((res) => {
      const s = document.getElementById("pscroll"), sec = document.getElementById("pf-ticket").closest(".mp-sec"), row = document.querySelector(".pfp-views").getBoundingClientRect();
      s.scrollTop += sec.getBoundingClientRect().top - (s.getBoundingClientRect().top + row.height);
      requestAnimationFrame(() => requestAnimationFrame(() => res(s.scrollTop)));
    }));
    const { ctx, p, errs } = await open(b, { hash: `portfolio/${ID(1)}`, sel: "#pf-overview #pf-book", ls: PREVIEW });
    // Overview a little scrolled, Buy / Sell still in view: Back must find it there
    await scrollFrame(p, 150); await frames(p); const o0 = await state(p);
    await p.locator("#pf-buysell").click(); await p.waitForSelector("#pf-ticket", { timeout: 15000 }); await p.waitForTimeout(400);
    const s1 = await state(p), t1 = await tk(p);
    ck(`Overview at ${Math.round(o0.top)} › Buy / Sell: the ticket opens as a page of the book at the frame's top (${s1.top}; ${t1.hash}), Overview gone, the bar ${Math.round(s1.bar.top)}-${Math.round(s1.bar.bottom)} on the foot`, o0.top === 150 && t1.open && !t1.overview && t1.hash === `#portfolio/${ID(1)}/ticket` && s1.top === 0 && framed(s1), { o0, s1, t1 });
    // as it opens, before any scroll: the ticket's head is on the screen (its title and the box a name is typed into)
    const [h1, n1] = await view(p, [TITLE, "#pf-t-symbol"]);
    ck(`the ticket as it opens, the frame at ${s1.top}: its title "${h1.text}" (${span(h1)}) and the name box (${span(n1)}) are whole in view between the row of views' foot ${Math.round(h1.V)} and the bar's top ${Math.round(h1.B)}, each one's middle its own`, s1.top === 0 && h1.whole && n1.whole, { h1, n1 });
    await p.locator("#pf-t-symbol").click(); await p.keyboard.type("7203.T"); await p.keyboard.press("Enter");
    await p.waitForSelector('.pf-ticket-form[data-asked="7203.T"]', { timeout: 15000 }); await p.waitForTimeout(250);
    const s2 = await state(p), t2 = await tk(p);
    await p.selectOption("#pf-t-by", "shares"); await p.locator("#pf-t-value").click(); await p.keyboard.type("1050"); await p.waitForTimeout(300);
    const s3 = await state(p), t3 = await tk(p);
    ck(`the name typed into its box and looked up (focus ${t2.focus}, the box ${Math.round(t2.fbox?.top)}-${Math.round(t2.fbox?.bottom)}), then sized by shares in the size box (focus ${t3.focus}, ${Math.round(t3.fbox?.top)}-${Math.round(t3.fbox?.bottom)}): "${t3.qty}"; each box in view above the bar, the document at ${s3.winY}`,
      t2.focus === "pf-t-symbol" && t2.fbox.top >= s2.sTop && t2.fbox.bottom <= s2.bar.top && t3.focus === "pf-t-value" && t3.fbox.top >= s3.sTop && t3.fbox.bottom <= s3.bar.top && t3.qty === "→ Buy 1,000 shares (100-share lots)" && framed(s2) && framed(s3), { s2, t2, s3, t3 });
    ck(`with the ticket longer than the frame (its section ${Math.round(t3.sec.top)}-${Math.round(t3.sec.bottom)}): nothing of it is drawn under the bar (${t3.under.length} of 15 points at the bar's place outside it)`, t3.sec.bottom > s3.bar.top && t3.under.length === 0, t3.under);
    // its lines of words, the START sentence among them (the suite's clock is 00:10 in Tokyo: the market is shut, and the
    // sentence says from when an order can start to fill): none cut, none wider than the screen or taller than the room
    const l3 = await lines(p);
    ck(`no line of the ticket is cut, wider than the screen (${l3.iw}) or taller than the frame's room (${Math.round(l3.room)} px under the row of views): heights ${tall(l3)}; START says "${l3.fill?.text}" on ${l3.fill?.lines} lines`,
      l3.of.every((x) => x.ok) && /^Tokyo is closed: from Tue 24 Nov's opening auction, 09:00 JST · /.test(l3.fill?.text ?? "") && l3.fill.warn && l3.fill.lines >= 2, l3);
    await scrollFrame(p, "end"); await frames(p); const s4 = await state(p), t4 = await tk(p), [send4, fill4] = await view(p, ["#pf-t-send", "#pf-t-fill"]);
    // The frame's end. Not asked here since 30 Nov 2026: the ticket's top in view (`t4.sec.top >= s4.sTop - 0.5`, the
    // header says why); the ticket starts where its length and the footer's leave it, and the words say where.
    ck(`the frame at its end (${Math.round(s4.top)} of ${s4.max}): the ticket (from ${Math.round(t4.sec.top)}) ends at ${Math.round(t4.sec.bottom)}, above the bar's top ${Math.round(s4.bar.top)}; the footer ${Math.round(s4.foot.top)}-${Math.round(s4.foot.bottom)} after it, whole above the bar; nothing drawn at the bar's place (${t4.under.length} of 15 points outside it), the bar on the foot`,
      near(s4.top, s4.max, 1) && t4.sec.bottom <= s4.bar.top && s4.foot.top >= t4.sec.bottom - 0.5 && s4.foot.bottom <= s4.bar.top + 0.5 && t4.under.length === 0 && framed(s4), { s4, t4 });
    // what is read last and the button then pressed, on the screen together
    ck(`at the frame's end the START sentence (${span(fill4)}) and Send (${span(send4)}) are whole in view at once, between the row of views' foot ${Math.round(send4.V)} and the bar's top ${Math.round(send4.B)}, each one's middle its own`, near(s4.top, s4.max, 1) && fill4.whole && send4.whole, { fill4, send4 });
    // every control, brought to the frame's middle as a reader scrolls to it, is whole in view above the bar
    const c4 = await view(p, CONTROLS, true), s4c = await state(p);
    ck(`each control brought to the frame's middle is whole in view under the row of views and above the bar (${c4.filter((x) => x.whole).length} of ${c4.length}: the name box ${span(c4[0])}, Look up ${span(c4[1])}, ${c4.slice(2, 6).map((x) => `${x.text} ${span(x)}`).join(", ")}, the size's menu ${span(c4[6])} and box ${span(c4[7])}, Send ${span(c4[8])})`,
      c4.length === 9 && c4.every((x) => x.whole) && framed(s4c), { c4, s4c });
    // the ticket in one view: while its section is no taller than the room, it is whole between V and B with its top
    // brought to the row of views' foot, its title and Send not covered; a longer ticket is read by scrolling
    const one = l3.secH <= l3.room;
    if (one) await toTop(p);
    const t4o = await tk(p), [h4, send4o] = await view(p, [TITLE, "#pf-t-send"]);
    ck(one ? `the ticket (${Math.round(l3.secH)} px) is no taller than the frame's room (${Math.round(l3.room)} px): with its top brought under the row of views it is whole in one view (${Math.round(t4o.sec.top)}-${Math.round(t4o.sec.bottom)} between ${Math.round(h4.V)} and ${Math.round(h4.B)}), its title (${span(h4)}) and Send (${span(send4o)}) with their middles their own, nothing at the bar's place`
      : `the ticket (${Math.round(l3.secH)} px) is taller than the frame's room (${Math.round(l3.room)} px): it is read by scrolling, and its top is not asked for with its foot`,
      !one || (t4o.sec.top >= h4.V - 0.5 && t4o.sec.bottom <= h4.B + 0.5 && h4.whole && send4o.whole && t4o.under.length === 0), { l3, t4o, h4, send4o });
    await scrollFrame(p, "end"); await frames(p);
    // closed: on a phone the ticket takes Overview's place, so Overview in the view row (sticky at the frame's top) closes it
    await p.locator('.pfp-views a[href$="' + ID(1) + '"]').click(); await p.waitForSelector("#pf-overview", { timeout: 15000 }); await p.waitForTimeout(500);
    const s5 = await state(p), t5 = await tk(p);
    ck(`closed by Overview: Overview at its top (${s5.top}; ${t5.hash}), no ticket, the bar on the foot`, !t5.open && t5.overview && t5.hash === `#portfolio/${ID(1)}` && s5.top === 0 && framed(s5), { s5, t5 });
    await p.goBack(); await p.waitForSelector("#pf-ticket", { timeout: 15000 }); await p.waitForTimeout(900);
    await scrollFrame(p, "end"); await frames(p); const s6 = await state(p), t6 = await tk(p);
    ck(`Back: the ticket's page again (${t6.hash}), whole above the bar at the frame's end (${Math.round(t6.sec.top)}-${Math.round(t6.sec.bottom)}, the bar's top ${Math.round(s6.bar.top)})`, t6.open && t6.hash === `#portfolio/${ID(1)}/ticket` && t6.sec.bottom <= s6.bar.top && t6.under.length === 0 && framed(s6), { s6, t6 });
    await p.goBack(); await p.waitForSelector("#pf-overview", { timeout: 15000 }); await p.waitForTimeout(1200);
    const s7 = await state(p), t7 = await tk(p);
    ck(`Back again: Overview where it stood when Buy / Sell was tapped (${Math.round(s7.top)} against ${Math.round(o0.top)}), the bar on the foot`, !t7.open && t7.overview && t7.hash === `#portfolio/${ID(1)}` && near(s7.top, o0.top, 2) && framed(s7), { s7, t7 });
    ck("no error on the page", !errs.length, errs);
    await ctx.close();
    // an iPhone SE's screen (375 x 667): the size box below the fold once the name is looked up; the frame brings it up
    // above the bar to be typed into
    const se = await open(b, { hash: `portfolio/${ID(1)}/ticket?s=7203.T&side=buy`, sel: '.pf-ticket-form[data-asked="7203.T"]', ls: PREVIEW });
    await se.p.setViewportSize({ width: 375, height: 667 }); await se.p.waitForTimeout(400);
    const below = await se.p.evaluate(() => { const v = document.getElementById("pf-t-value").getBoundingClientRect(), n = document.getElementById("pnav").getBoundingClientRect(); return { top: v.top, bar: n.top }; });
    await se.p.selectOption("#pf-t-by", "shares"); await se.p.locator("#pf-t-value").click(); await se.p.keyboard.type("250"); await se.p.waitForTimeout(300);
    const e1 = await state(se.p), f1 = await tk(se.p);
    ck(`an iPhone SE's screen: the size box first below the bar's top (${Math.round(below.top)} against ${Math.round(below.bar)}), then typed into in view above it (${Math.round(f1.fbox?.top)}-${Math.round(f1.fbox?.bottom)}, the bar ${Math.round(e1.bar.top)}-${Math.round(e1.bar.bottom)}): "${f1.qty}"`,
      below.top > below.bar && f1.focus === "pf-t-value" && f1.fbox.top >= e1.sTop && f1.fbox.bottom <= e1.bar.top && f1.qty === "→ Buy 200 shares (100-share lots)" && f1.under.length === 0 && framed(e1) && !se.errs.length, { below, e1, f1, errs: se.errs });
    await se.ctx.close();
    // a 320-px phone (320 x 568) in Tokyo's last minutes (Tue 24 Nov, 15:25 JST), where START says its longest
    // sentence: the lines, the bar's place at the frame's top and at its end, the controls and Send
    const LONG = "After 15:24 JST Tokyo's one-minute bars showed no volume on the days read (Yahoo Finance, unofficial), and the exchange's rule for the minutes before its 15:30 closing auction has not been read: whether an order can start to fill today is not known.";
    const sm = await open(b, { hash: `portfolio/${ID(1)}/ticket?s=7203.T&side=buy`, sel: '.pf-ticket-form[data-asked="7203.T"]', ls: PREVIEW, vp: { width: 320, height: 568 }, now: "2026-11-24T06:25:00Z" });
    await sm.p.selectOption("#pf-t-by", "shares"); await sm.p.locator("#pf-t-value").click(); await sm.p.keyboard.type("1050"); await sm.p.waitForTimeout(300);
    await scrollFrame(sm.p, 0); await frames(sm.p); const m0 = await state(sm.p), u0 = await tk(sm.p), lm = await lines(sm.p);
    await scrollFrame(sm.p, "end"); await frames(sm.p); const m1 = await state(sm.p), u1 = await tk(sm.p), [sendm, fillm] = await view(sm.p, ["#pf-t-send", "#pf-t-fill"]);
    ck(`a 320-px phone at 15:25 in Tokyo, START's longest sentence (${lm.fill?.text.length} letters on ${lm.fill?.lines} lines): no line of the ticket is cut, wider than the screen (${lm.iw}) or taller than the frame's room (${Math.round(lm.room)} px): heights ${tall(lm)}; nothing drawn at the bar's place at the frame's top or at its end (${u0.under.length} and ${u1.under.length} of 15 points outside it)`,
      lm.iw === 320 && lm.fill?.text === LONG && lm.fill.warn && lm.of.every((x) => x.ok) && u0.under.length === 0 && u1.under.length === 0 && m0.top === 0 && near(m1.top, m1.max, 1) && framed(m0) && framed(m1), { lm, u0, u1, m0, m1 });
    const cm = await view(sm.p, CONTROLS, true), m2 = await state(sm.p);
    ck(`there the ticket (${Math.round(lm.secH)} px in a room of ${Math.round(lm.room)}) is read by scrolling: at the frame's end it ends at ${Math.round(u1.sec.bottom)}, the footer ${Math.round(m1.foot.top)}-${Math.round(m1.foot.bottom)} after it, above the bar's top ${Math.round(m1.bar.top)}, with Send (${span(sendm)}) whole in view (the sentence ${span(fillm)}, the row of views' foot ${Math.round(sendm.V)}); each control brought to the frame's middle is whole in view (${cm.filter((x) => x.whole).length} of ${cm.length})`,
      u1.sec.bottom <= m1.bar.top && m1.foot.top >= u1.sec.bottom - 0.5 && m1.foot.bottom <= m1.bar.top + 0.5 && sendm.whole && cm.length === 9 && cm.every((x) => x.whole) && framed(m2) && !sm.errs.length, { u1, m1, sendm, fillm, cm, errs: sm.errs });
    await sm.ctx.close();
    // (P-2.5 F3, PM A's A5; the designer's D9, D15 and D16, D/p25-rulings3.md) THE BLOCK AND SEND IN ONE VIEW, on the five
    // frames, with the clock at Tokyo's 15:25 (START's longest sentence). The frame's end is set by what stands under Send
    // (the ticket's note, its end, the footer: some 240 px at 320x568, a line more where a face sets the note on three),
    // so a block above Send is asked for in one view (D15): with the frame's own scroll bringing its top to the row of
    // views' foot V, from the frame's end, the block and Send each stand whole between V and the bar's top B, inside the
    // screen's width, each one's middle its own, nothing drawn at the bar's place. At the frame's end Send is whole above
    // the bar, nothing scrolls inside the block and no line of it is cut. Each case prints its span (Send's foot less the
    // block's top) against the room B - V, and what is to spare (D16: under one line, 20.25 px, is reported to the
    // designer from GitHub's own log). The cases (D16): C1, 1,050 shares and no block: START and Send in one view, and the
    // ticket's foot and the footer above the bar at the frame's end; C2, 30,000,000 shares at a rate of 20: the ceiling's
    // two sentences (A5); C3, the same at 21: the ceiling's, then the rate's (D9); C4, live's blocks, kept whole with Send
    // at the frame's end as live draws them (rule 16): (a) the rate's sentence alone (21, 1,050 shares), (b) a name with
    // fewer than 20 sessions (9999.T), its one sentence alone.
    const FIVE = [[430, 932], [393, 852], [390, 844], [375, 667], [320, 568]];
    const RATE_S = "The participation rate is from 5% to 20% of avg daily volume (60d) a session.";
    const CEIL_S = "One name, long: limit 10\\.0% of capital \\(USD [\\d,.]+m\\); after this order [\\d,.]+% \\(USD [\\d,.]+m\\)\\. Days to exit a long at 20% of avg daily volume \\(60d\\): limit 5 sessions; after this order 6\\.0 \\(30,000,000 sh against an average of 25\\.0m sh\\)\\.";
    const oneView = async (p, x) => {
      await scrollFrame(p, "end"); await frames(p);
      await p.evaluate((x) => new Promise((res) => {
        const s = document.getElementById("pscroll"), row = document.querySelector(".pfp-views"), V = Math.max(s.getBoundingClientRect().top, row ? row.getBoundingClientRect().bottom : 0);
        s.scrollTop = Math.floor(s.scrollTop + document.querySelector(x).getBoundingClientRect().top - V); requestAnimationFrame(() => requestAnimationFrame(res));
      }), x);
      const [xv, sv] = await view(p, [x, "#pf-t-send"]), u = await tk(p), m = await state(p);
      return { xv, sv, u, m, span: sv.bottom - xv.top, room: sv.B - sv.V, spare: sv.B - sv.V - (sv.bottom - xv.top), ok: xv.whole && sv.whole && u.under.length === 0 && framed(m) };
    };
    const ov = (o) => `${span(o.xv)} and Send ${span(o.sv)}, ${Math.round(o.span)} px of the room's ${Math.round(o.room)} (V ${Math.round(o.sv.V)}, B ${Math.round(o.sv.B)}), ${Math.round(o.spare)} to spare`;
    // the block's own box: no sideways or inner scroll, inside the screen, drawn
    const blk = (p) => p.evaluate(() => {
      const e = document.getElementById("pf-t-block"), s = document.getElementById("pf-t-send");
      if (!e) return { text: null, send: s ? s.disabled : null, ok: false };
      const r = e.getBoundingClientRect();
      return { text: e.innerText.replace(/\s+/g, " ").trim(), send: s ? s.disabled : null, sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight, h: r.height, ok: e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1 && r.left >= 0 && r.right <= innerWidth && r.height > 0 };
    });
    const atEnd = async (p) => { await scrollFrame(p, "end"); await frames(p); const m = await state(p), u = await tk(p), l = await lines(p), [sv, bv] = await view(p, ["#pf-t-send", "#pf-t-block"]); return { m, u, l, sv, bv, ok: near(m.top, m.max, 1) && sv.whole && u.under.length === 0 && l.of.every((x) => x.ok) && framed(m) }; };
    for (const [w, h] of FIVE) {
      const L = `${w}x${h}`;
      const f = await open(b, { hash: `portfolio/${ID(1)}/ticket?s=7203.T&side=buy`, sel: '.pf-ticket-form[data-asked="7203.T"]', ls: PREVIEW, vp: { width: w, height: h }, now: "2026-11-24T06:25:00Z" });
      try {
        await f.p.selectOption("#pf-t-by", "shares"); await f.p.locator("#pf-t-value").click(); await f.p.keyboard.type("1050"); await f.p.waitForTimeout(300);
        const e1 = await atEnd(f.p), b1 = await blk(f.p), o1 = await oneView(f.p, "#pf-t-fill");
        ck(`${L}, C1 (1,050 shares, no block): at the frame's end Send (${span(e1.sv)}) whole, the ticket's foot (${Math.round(e1.u.sec.bottom)}) and the footer (${Math.round(e1.m.foot.top)}-${Math.round(e1.m.foot.bottom)}) above the bar's top ${Math.round(e1.m.bar.top)}, nothing at the bar's place (${e1.u.under.length}); in one view START ${ov(o1)}`,
          b1.text === null && e1.ok && e1.u.sec.bottom <= e1.m.bar.top && e1.m.foot.top >= e1.u.sec.bottom - 0.5 && e1.m.foot.bottom <= e1.m.bar.top + 0.5 && o1.ok, { b1, e1: { sv: e1.sv, u: e1.u, m: e1.m, l: e1.l.of.filter((x) => !x.ok) }, o1 });
        await f.p.locator("#pf-t-value").fill("30000000"); await f.p.waitForTimeout(300);
        const e2 = await atEnd(f.p), b2 = await blk(f.p), o2 = await oneView(f.p, "#pf-t-block");
        ck(`${L}, C2 (30,000,000 shares, rate 20, A5): the ceiling's two sentences alone above Send, which cannot be pressed (${Math.round(b2.h)} px, no inner scroll); at the frame's end Send whole (${span(e2.sv)}), no line cut, nothing at the bar's place; in one view the block ${ov(o2)}`,
          new RegExp(`^${CEIL_S}$`).test(b2.text ?? "") && b2.send === true && b2.ok && e2.ok && o2.ok, { b2, e2: { sv: e2.sv, bv: e2.bv, u: e2.u, l: e2.l.of.filter((x) => !x.ok) }, o2 });
        await f.p.locator("#pf-t-rate").fill("21"); await f.p.waitForTimeout(300);
        const e3 = await atEnd(f.p), b3 = await blk(f.p), o3 = await oneView(f.p, "#pf-t-block");
        ck(`${L}, C3 (the same at a rate of 21, D9): the ceiling's sentences, then the rate's ("…${(b3.text ?? "").slice(-40)}", ${Math.round(b3.h)} px, no inner scroll), Send cannot be pressed; at the frame's end Send whole (${span(e3.sv)}; the block ${span(e3.bv)}), no line cut, nothing at the bar's place; in one view the block ${ov(o3)}`,
          new RegExp(`^${CEIL_S} ${RATE_S.replace(/[.()]/g, "\\$&")}$`).test(b3.text ?? "") && b3.send === true && b3.ok && e3.ok && o3.ok, { b3, e3: { sv: e3.sv, bv: e3.bv, u: e3.u, l: e3.l.of.filter((x) => !x.ok) }, o3 });
        await f.p.locator("#pf-t-value").fill("1050"); await f.p.waitForTimeout(300);
        const e4 = await atEnd(f.p), b4 = await blk(f.p), o4 = await oneView(f.p, "#pf-t-block");
        ck(`${L}, C4a (live's block: the rate at 21, 1,050 shares): the rate's sentence alone, and at the frame's end the block (${span(e4.bv)}) and Send (${span(e4.sv)}) whole together, as live draws them, ${Math.round(e4.sv.bottom - e4.bv.top)} px of the room's ${Math.round(e4.sv.B - e4.sv.V)}, ${Math.round(e4.sv.B - e4.sv.V - (e4.sv.bottom - e4.bv.top))} to spare; in one view ${ov(o4)}`,
          b4.text === RATE_S && b4.send === true && b4.ok && e4.ok && e4.bv.whole && o4.ok, { b4, e4: { sv: e4.sv, bv: e4.bv, u: e4.u, l: e4.l.of.filter((x) => !x.ok) }, o4 });
        await f.p.locator("#pf-t-rate").fill("20"); await f.p.locator("#pf-t-symbol").fill("9999.T"); await f.p.press("#pf-t-symbol", "Enter");
        await f.p.waitForSelector('.pf-ticket-form[data-asked="9999.T"]', { timeout: 15000 }); await f.p.waitForTimeout(300);
        const e5 = await atEnd(f.p), b5 = await blk(f.p), o5 = await oneView(f.p, "#pf-t-block");
        ck(`${L}, C4b (live's block: 9999.T, 12 sessions): its one sentence alone ("${(b5.text ?? "").slice(0, 50)}…"), and at the frame's end the block (${span(e5.bv)}) and Send (${span(e5.sv)}) whole together, as live draws them, ${Math.round(e5.sv.bottom - e5.bv.top)} px of the room's ${Math.round(e5.sv.B - e5.sv.V)}, ${Math.round(e5.sv.B - e5.sv.V - (e5.sv.bottom - e5.bv.top))} to spare; in one view ${ov(o5)}; no error on the page`,
          /: no order can be placed in this name$/.test(b5.text ?? "") && !/One name|participation/.test(b5.text ?? "") && b5.send === true && b5.ok && e5.ok && e5.bv.whole && o5.ok && !f.errs.length, { b5, e5: { sv: e5.sv, bv: e5.bv, u: e5.u, l: e5.l.of.filter((x) => !x.ok) }, o5, errs: f.errs });
      } catch (e) { ck(`${L}: the five cases of D16 ran to their end`, false, String(e).slice(0, 400)); }
      await f.ctx.close();
    }
  }

  console.log("\n[8] two sheets open at once, closed in the order they opened (by script: no reader's path to it is known)");
  for (const [where, home] of [["Safari's tab, where the window scrolls", false], ["the Home Screen app's frame", true]]) {
    // two source lines of one page, each with a sheet of its own; the first, brought to the middle of the screen, is
    // opened by a click of the script's and so is the second, which a finger could not reach under the first's sheet
    const { ctx, p, errs } = await open(b, { home, hash: "equities/topix", sel: ".psrc" });
    const at = () => p.evaluate(() => { const s = document.getElementById("pscroll"), on = document.documentElement.classList.contains("pframe");
      return { on, y: on ? s.scrollTop : window.scrollY, left: [document.documentElement.style.overflow, document.body.style.overflow, s.style.overflow], page: getComputedStyle(document.documentElement).overflowY, frame: getComputedStyle(s).overflowY, sheets: document.querySelectorAll(".sheet").length, hash: location.hash }; });
    const lines = await p.evaluate(() => { const l = document.querySelectorAll(".psrc"); l[0].scrollIntoView({ block: "center" }); return l.length; }); await frames(p);
    const before = await at();
    await p.evaluate(() => document.querySelectorAll(".psrc")[0].click()); await p.waitForSelector(".sheet", { timeout: 8000 });
    await p.evaluate(() => document.querySelectorAll(".psrc")[1].click()); await p.waitForFunction(() => document.querySelectorAll(".sheet").length === 2, null, { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(350);
    const two = await at();
    // the first to open (the first in the page) is closed first; a wheel over the dimmed page then moves nothing
    await p.evaluate(() => document.querySelector(".sheet .sheet-head .x").click()); await p.waitForFunction(() => document.querySelectorAll(".sheet").length === 1, null, { timeout: 5000 }).catch(() => undefined); await p.waitForTimeout(350);
    await p.mouse.move(196, 60); await p.mouse.wheel(0, 400); await p.waitForTimeout(300); const one = await at();
    await p.evaluate(() => document.querySelector(".sheet .sheet-head .x").click()); await p.waitForFunction(() => !document.querySelector(".sheet"), null, { timeout: 5000 }).catch(() => undefined); await p.waitForTimeout(700);
    const none = await at(); await p.mouse.move(196, 420); await p.mouse.wheel(0, 300); await p.waitForTimeout(350); const moved = await at();
    const locked = (x) => (home ? x.frame === "hidden" : x.page === "hidden");
    ck(`${where} (${lines} source lines on the page, at ${Math.round(before.y)}): with two sheets open the page holds still, and still does once the first has been closed (${Math.round(one.y)} under a wheel, ${one.sheets} sheet open)`, before.on === home && lines >= 2 && before.y > 100 && two.sheets === 2 && locked(two) && one.sheets === 1 && locked(one) && near(one.y, before.y), { before, two, one });
    ck(`${where}: the second closed too, nothing is left written on html, body or #pscroll (${JSON.stringify(none.left)}), the page is where it was (${Math.round(none.y)}) at the same address and scrolls again (to ${Math.round(moved.y)})`, none.sheets === 0 && none.left.every((x) => x === "") && none.page === (home ? "hidden" : "visible") && (!home || none.frame === "auto") && near(none.y, before.y) && none.hash === before.hash && moved.y > none.y + 50 && !errs.length, { none, moved, errs });
    await ctx.close();
  }

  console.log("\n[9] the opening, played at every open of the Home Screen app, over the frame");
  {
    const { ctx, p, errs } = await open(b, { person: true, wait: "domcontentloaded", sel: "#opening canvas" });
    const during = await p.evaluate(() => { const o = document.querySelector("#opening"), r = o ? o.getBoundingClientRect() : null, nav = document.getElementById("pnav"), n = nav ? nav.getBoundingClientRect() : null, hit = n ? document.elementFromPoint(innerWidth / 2, (n.top + n.bottom) / 2) : null;
      return { box: r ? [r.left, r.top, r.right, r.bottom] : null, over: !!hit && !!hit.closest("#opening"), on: document.documentElement.classList.contains("pframe"), bar: n ? [n.top, n.bottom] : null, pos: nav ? getComputedStyle(nav).position : null, iw: innerWidth, ih: innerHeight, winY: scrollY, docH: document.documentElement.scrollHeight }; });
    await p.touchscreen.tap(195, 400); await p.waitForFunction(() => !document.querySelector("#opening"), null, { timeout: 5000 }).catch(() => undefined);
    await p.waitForSelector(".mp-row", { timeout: 20000 }); await p.waitForTimeout(600);
    const s1 = await state(p); await p.mouse.move(150, 26); for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 120); await p.waitForTimeout(40); } await p.waitForTimeout(350); const s2 = await state(p);
    ck(`while it plays, the opening lies over the whole window (${during.box?.map(Math.round).join(", ")} of ${during.iw} x ${during.ih}), the tab bar's place included, with the frame on under it (pframe ${during.on}, the bar ${during.bar?.map(Math.round).join("-")}), the document at ${during.winY}`,
      !!during.box && near(during.box[0], 0, 0.5) && near(during.box[1], 0, 0.5) && near(during.box[2], during.iw, 0.5) && near(during.box[3], during.ih, 0.5) && during.over && during.on && during.pos === "relative" && near(during.bar[1], during.ih, 0.5) && during.winY === 0 && during.docH <= during.ih, during);
    ck(`a tap ends it: the page in the frame, the bar ${Math.round(s1.bar?.top)}-${Math.round(s1.bar?.bottom)} on the foot, and a wheel scrolls the frame (to ${Math.round(s2.top)}), the document at ${s2.winY}; no error on the page`, s1.on && near(s1.bar.bottom, s1.ih, 0.5) && s1.top === 0 && s2.top >= Math.min(100, s2.max) - 0.5 && s2.winY === 0 && !errs.length, { s1, s2, errs });
    await ctx.close();
  }

  console.log("\n[10] a chart drawn just under the frame's foot is drawn at once");
  for (const [who, ls] of [["an account outside the list", OUT], ["the preview account", PREVIEW]]) {
    const { ctx, p, errs } = await open(b, { hash: "market", sel: "button.mp-row.inst", ls });
    // a row of MARKETS brought to the frame's lower edge, 40 px of it above the bar, and opened: its chart's tile is
    // then created wholly under the frame's foot, where the reader scrolls to next
    const row = await p.evaluate(() => { const s = document.getElementById("pscroll"), nav = document.getElementById("pnav").getBoundingClientRect(), rows = [...document.querySelectorAll("button.mp-row.inst")], r = rows[Math.min(14, rows.length - 1)];
      r.setAttribute("data-pick", "1"); s.scrollTop += r.getBoundingClientRect().top + 40 - nav.top; const a = r.getBoundingClientRect(); return { top: a.top, bottom: a.bottom, name: (r.innerText || "").split("\n")[0] }; });
    await frames(p); const s0 = await state(p);
    await p.mouse.click(120, row.top + 20); await p.waitForSelector('[data-pick][aria-expanded="true"]', { timeout: 8000 }).catch(() => undefined);
    const tile = () => p.evaluate(() => { const r = document.querySelector("[data-pick]"), d = r.nextElementSibling?.matches(".mp-det") ? r.nextElementSibling : r.parentElement.querySelector(".mp-det"), t = d?.querySelector(".mtile.cp"), c = t?.querySelector(".chartbox"), q = t?.getBoundingClientRect();
      return { open: !!d, top: q ? q.top : null, bottom: q ? q.bottom : null, box: c ? c.className : null, words: c ? c.textContent.slice(0, 24) : null, drawn: !!t?.querySelector("canvas") }; });
    await p.waitForFunction(() => { const r = document.querySelector("[data-pick]"); return !!r?.parentElement.querySelector(".mp-det .mtile.cp canvas"); }, null, { timeout: 4000 }).catch(() => undefined);
    const t = await tile(), s1 = await state(p);
    ck(`${who}: "${row.name}" at ${Math.round(row.top)}-${Math.round(row.bottom)} over the frame's foot ${Math.round(s0.sBottom)}, opened: its chart's tile ${Math.round(t.top)}-${Math.round(t.bottom)}, wholly under the foot, is drawn without being scrolled to (${t.drawn ? "the chart" : `"${t.words}"`}); the frame did not move (${Math.round(s1.top)})`,
      s0.on && row.top < s0.sBottom && t.open && t.top >= s0.sBottom && t.drawn && near(s1.top, s0.top) && s1.winY === 0 && !errs.length, { row, t, s0: { on: s0.on, top: s0.top, sBottom: s0.sBottom }, errs });
    await ctx.close();
  }

  console.log("\n[11] a 320-px phone: no section head wider than its box, nothing of the page beside the screen");
  for (const [where, home] of [["the Home Screen app's frame", true], ["a browser's tab", false]]) {
    const { ctx, p, errs } = await open(b, { hash: "watch", sel: ".mp-row.tap", home, vp: { width: 320, height: 568 } });
    await p.waitForFunction(() => !document.querySelector("[data-nav-wait]"), null, { timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(600);
    // every head of the tab: its box, its title, its grey words (their box, the right edge of their letters, the
    // number of lines they take), and how far anything of it reaches past the head's right edge
    const heads = await p.evaluate(() => [...document.querySelectorAll(".mp-sec > h2")].map((h) => {
      const hr = h.getBoundingClientRect(), t = h.children[0], a = h.querySelector(":scope > .aux"), ink = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g; };
      const rights = [...h.children].flatMap((k) => [k.getBoundingClientRect().right, ink(k).getBoundingClientRect().right]);
      const lines = (e) => new Set([...ink(e).getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size;
      return { t: t?.textContent ?? "", h: hr.height, left: hr.left, right: hr.right, over: Math.max(hr.right, ...rights) - hr.right, tw: t ? t.getBoundingClientRect().width : null, th: t ? t.getBoundingClientRect().height : null, tLines: t ? lines(t) : 0,
        aux: a ? { text: a.textContent, left: a.getBoundingClientRect().left, right: a.getBoundingClientRect().right, lines: lines(a) } : null };
    }));
    const st = await state(p), res = heads.find((h) => /^in research$/i.test(h.t)), others = heads.filter((h) => h !== res && h.aux && h.aux.text);
    const worst = heads.reduce((m, h) => (h.over > m.over ? h : m), heads[0]);
    ck(`${where}, WATCHLIST (frame ${st.on ? "on" : "off"}): none of the ${heads.length} heads has words past its right edge (the furthest: "${worst?.t}" by ${Math.round((worst?.over ?? 0) * 10) / 10} px)`, st.on === home && heads.length >= 5 && !!res && heads.every((h) => h.over <= 0.5) && !errs.length, { on: st.on, heads: heads.filter((h) => h.over > 0.5), n: heads.length, errs });
    // IN RESEARCH's grey words give way only after the title has: the title at its longest word, the words broken
    // inside what is left, right-aligned to the head's edge, and the head no taller than the title's two lines
    ck(`IN RESEARCH: the title on ${res?.tLines} lines (${Math.round((res?.tw ?? 0) * 10) / 10} px wide), "${res?.aux?.text}" on ${res?.aux?.lines} beside it (${Math.round(res?.aux?.left ?? 0)}-${Math.round(res?.aux?.right ?? 0)} of a head ending at ${Math.round(res?.right ?? 0)}), the head ${Math.round((res?.h ?? 0) * 10) / 10} px tall, as tall as its title (${Math.round((res?.th ?? 0) * 10) / 10})`,
      !!res && res.tLines === 2 && res.aux.lines === 2 && near(res.aux.right, res.right, 0.5) && res.aux.left >= res.left + res.tw + 9.5 && res.h <= res.th + 0.5, res);
    // the heads whose words fitted are as they were: the grey words whole on one line
    ck(`the other ${others.length} heads with grey words keep them on one line (${others.map((h) => `"${h.aux.text}" ${h.aux.lines}`).join(", ")})`, others.length >= 3 && others.every((h) => h.aux.lines === 1 && h.over <= 0.5), others);
    // at the page's end, where the head is: nothing of the page beside the screen, and a sideways wheel moves nothing
    if (home) await scrollFrame(p, "end"); else await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await frames(p); await p.mouse.move(160, 300); await p.mouse.wheel(40, 0); await p.waitForTimeout(350);
    const w = await p.evaluate(() => { const s = document.getElementById("pscroll"), on = document.documentElement.classList.contains("pframe"), n = document.getElementById("pnav").getBoundingClientRect();
      return { iw: innerWidth, ih: innerHeight, docW: document.documentElement.scrollWidth, x: window.scrollX, vv: [visualViewport.width, visualViewport.offsetLeft], frame: on ? { cw: s.clientWidth, sw: s.scrollWidth, x: s.scrollLeft } : null, bar: [n.left, n.right, n.bottom] }; });
    ck(`at WATCHLIST's end the page is the screen's width (the window ${w.iw} x ${w.ih}, the document ${w.docW} wide${w.frame ? `, the frame's content ${w.frame.sw} in ${w.frame.cw}` : ""}), a sideways wheel moves nothing (${w.frame ? w.frame.x : w.x}), and the bar is the screen's (${Math.round(w.bar[0])}-${Math.round(w.bar[1])}, foot ${Math.round(w.bar[2])})`,
      w.iw === 320 && w.ih === 568 && w.docW === 320 && w.x === 0 && w.vv[1] === 0 && (!w.frame || (w.frame.sw === w.frame.cw && w.frame.x === 0)) && near(w.bar[0], 0) && near(w.bar[1], 320) && near(w.bar[2], 568), w);
    await ctx.close();
  }

  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
