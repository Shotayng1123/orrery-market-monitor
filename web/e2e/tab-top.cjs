// A tab opens at its top, whatever set its address (NAV-TOP, 30 Nov 2026; web/src/lib/nav.ts, lib/pagetop.ts).
//
// Until then only a tap on the phone's bar took a tab to its top. A tab's address set by anything else (the keys 1 to
// 7, a tapped notification that sets #news or #market, a name's page's own "‹ Back" as the window's first entry, a
// script) was given no place: RATES & FX, EQUITIES and WATCHLIST opened at the place of the page just left, NEWS too
// on a 320-px phone, and MARKETS wherever its rows were drawn before the browser's first layout. Nothing here leaves
// that order to the machine's speed; it is set both ways:
//   answers that wait   the page's own lib/hold.ts holds every answer from just before the action until the check
//                       lets go, after its second reading: the tab's first drawing stands through real frames, as
//                       during a real server's answer
//   the answer first    the page's scheduler runs its work in microtasks, so the first drawing, the stand-in answer
//                       and the drawing with its rows end inside one task: no layout can fall between them
// The rule holds on a phone (lib/phone.ts's PHONE): the Home Screen app's frame, a browser's tab, the classic layout.
//   [1] from 7203.T's page left at 700, each key 1 to 7 (1 to 6 without the paper book) and each tab's address set by
//       location.hash open the tab at 0 in four readings: at the first frame after the change of address, 350 ms
//       later (the answers still waiting), once the page has kept its height for 5 frames with its rows, and 6 s
//       later. In the frame at 320 x 568 and 390 x 844, for an account outside the paper book's preview list and one
//       in it; in a browser's tab at both sizes; in the classic layout at 390 x 844 by key. In the frame, after each:
//       Back returns the name's page to 700, Forward the tab to where the wheel left it, Back again 700
//   [2] the answer first: a real tap on the name's page's own "‹ Back", the page being its window's only history
//       entry (as a tapped notification opens the closed app), and the key 1 each open MARKETS at 0
//   [3] the same tab entered again, as before: the bar's item of the tab on screen goes to its top, also from an
//       index's page; a key of the tab on screen moves nothing, also from an index's page (the same tab)
//   [4] another index on EQUITIES keeps the place, by its picker or by its address: the page's code writes none, and
//       what is on screen stays (the browser keeps it in place when a line above it is taller or shorter for the other
//       index: the Nikkei 225 at 700 shows the S&P 500 at 683 at this suite's clock, before this rule as after it);
//       an index's page opened from another tab opens at its top
//   [5] RESEARCH: a piece opened from another tab at its top; inside RESEARCH the view alone places the page (a piece
//       at its top, "‹ All titles" and the key 3 and the bar's item from a piece show the list where it stood, the
//       bar's item on the list goes to its top); in the frame Forward to a piece returns it to where it was left (in a
//       browser's tab that return is the browser's own and is not asked here)
//   [6] a computer's window (1440 x 900): the page's code neither reads nor writes the page's place when a key opens
//       a tab, as before, also from MARKETS after a name's page opened from it and Back (FOLLOW-2's review, 23 Dec 2026:
//       as FOLLOW-2 was first written, 2cf5b4d, one read)
//   [7] the bar inside the hold that a Back starts (lib/nav.ts): the hold ends at the reader's first touch, so a tap on
//       the bar never meets it; a click that no touch comes before does (a script's, an assistive activation's). The
//       order is set here: the click is made in the microtask after the page Back returned to is drawn again, when
//       the hold has started, and the scroll event of the bar's move to the top is delivered at once, before the
//       change of address is heard, which is the order in which the hold put the page back. In the frame, 7203.T's
//       page at 700, the bar's Markets tapped, Back, a click on the bar's News: NEWS at 0 in the four readings, 20 of
//       20 at 320 x 568 and 6 of 6 at 390 x 844; the same click made once the hold has put the page back at 700 (in
//       its scroll event), at both sizes, and then Back, Forward, Back again; the bar's item of the tab on screen
//       clicked after a Back to it: its top; a tab's address set by a script inside the hold: its top. In a browser's
//       tab, WATCHLIST at 700, a row tapped, Back (the list held at 700, B-28), a click on the bar's News: NEWS at 0
//   Outside the frame nothing keeps a tab's place: after each opening of [1] in a browser's tab and in the classic
//   layout, Back, Forward and Back again bring no write of the page's place by lib/nav.ts, as before (RESEARCH's list
//   places itself when it is drawn, as before).
// TAB_TOP_RUNS sets the runs of [2] in the frame and of [7]'s first walk at 320 x 568 (default 20, the ruling's count;
// a browser's tab in [2] and the frame at 390 x 844 in [7] run 6 of 20 of them, at least 2).
// Nothing here reads the machine's clock: every page sets `om_mock_now`.
// Run from web/:  node e2e/run.cjs tab-top   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 1800)}`); };
const NOW = "2026-11-23T15:10:00Z", STOCK = "asset/7203.T";
const OUT = { om_paper: "0" }, PREVIEW = { om_paper: "preview" };
const TABS = ["market", "news", "research", "equities", "rates", "watch", "portfolio"];
const NAMES = { market: "MARKETS", news: "NEWS", research: "RESEARCH", equities: "EQUITIES", rates: "RATES & FX", watch: "WATCHLIST", portfolio: "PORTFOLIO" };
const WHERE = { frame: "the frame", tab: "a browser's tab", classic: "the classic layout", computer: "a computer" };
const near = (a, b, d = 1) => a != null && Math.abs(a - b) <= d;
const RUNS = Math.max(1, Number(process.env.TAB_TOP_RUNS) || 20), SOME = Math.max(2, Math.round((RUNS * 6) / 20));

// What every page is given before its own code runs: the place it stands at (the frame's scroll, or the window's),
// its height, and the readings of an opening.
const TOOLS = () => {
  const el = () => document.getElementById("pscroll"), on = () => document.documentElement.classList.contains("pframe") && !!el();
  const y = () => Math.round(on() ? el().scrollTop : window.scrollY), height = () => (on() ? el().scrollHeight : document.documentElement.scrollHeight);
  const raf = () => new Promise((r) => requestAnimationFrame(r));
  // the page's own module, at the address the page loaded it from
  const hold = () => import(performance.getEntriesByType("resource").map((e) => e.name).filter((n) => /\/src\/lib\/hold\.ts/.test(n)).pop() ?? "/orrery-market-monitor/src/lib/hold.ts");
  window.__nt = {
    y, height, on, max: () => (on() ? el().scrollHeight - el().clientHeight : document.documentElement.scrollHeight - innerHeight),
    set: (v) => { if (on()) el().scrollTop = v; else window.scrollTo(0, v); return y(); },
    // the page's height unchanged over 5 frames: its place then
    stood: async () => { let last = -1, same = 0; while (same < 5) { await raf(); const h = height(); if (h === last) same++; else { same = 0; last = h; } } return y(); },
    // the page's place unchanged over n frames
    still: async (n = 5) => { let last = y(), same = 0; while (same < n) { await raf(); const v = y(); if (v === last) same++; else { same = 0; last = v; } } return last; },
    // the first two readings of the next change of address: at the first frame after it, and 350 ms after it
    watch: () => { const r = (window.__ntR = { done: false }); addEventListener("hashchange", () => { requestAnimationFrame(() => { r.first = y(); }); setTimeout(() => { r.at350 = y(); r.h350 = height(); r.done = true; }, 350); }, { once: true }); },
    // every answer waits from now until letGo (ten minutes at most: no walk here is that long)
    holdAnswers: async () => { (await hold()).holdAnswers(600000); }, letGo: async () => { (await hold()).letGo(); },
    // every write of the page's place from now on (window.scrollTo, scroll, scrollBy; scrollTop of the document, the
    // body or the frame's #pscroll), and those of them made by lib/nav.ts (its module on the call's stack: the dev
    // server serves it at its own path): counted, then read by counted()
    count: () => {
      const w = window.__ntW ?? (window.__ntW = { n: 0, nav: 0 });
      const one = () => { w.n++; if (/\/src\/lib\/nav\.ts/.test(new Error().stack ?? "")) w.nav++; };
      if (!w.on) {
        w.on = true;
        for (const k of ["scrollTo", "scroll", "scrollBy"]) { const f = window[k].bind(window); window[k] = (...a) => { one(); return f(...a); }; }
        const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
        Object.defineProperty(Element.prototype, "scrollTop", { configurable: true, get() { return d.get.call(this); }, set(v) { if (this === document.documentElement || this === document.body || this.id === "pscroll") one(); d.set.call(this, v); } });
      }
      w.n = 0; w.nav = 0;
    },
    counted: () => (window.__ntW ? { all: window.__ntW.n, nav: window.__ntW.nav } : null),
  };
  const hide = () => { if (!document.head) return setTimeout(hide, 0); const s = document.createElement("style"); s.textContent = "#mockbar{display:none!important}"; document.head.appendChild(s); }; hide();
};

/** A page. `kind`: frame (opened from the Home Screen), tab (the phone layout in a browser's tab), classic (a phone's
 *  classic layout) or computer; `micro`: the answer first (the header); `only`: the page is its window's only history
 *  entry, opened by window.open from a blank page (a page.goto leaves about:blank behind it). */
async function open(b, { kind = "frame", vp = { width: 390, height: 844 }, ls = PREVIEW, hash = STOCK, sel = null, micro = false, only = false } = {}) {
  const phone = kind !== "computer", home = kind === "frame";
  const ctx = await b.newContext(phone ? { ...devices["iPhone 13"], viewport: vp, deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(([now, ls, home, classic]) => {
    try { localStorage.setItem("om_mock_now", now); localStorage.setItem("om_a2hs_hide", "1"); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); if (classic) localStorage.setItem("om_phone_v2", "0"); } catch {}
    if (home) Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: home }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; };
  }, [NOW, ls, home, kind === "classic"]);
  await ctx.addInitScript(TOOLS);
  ctx.setDefaultNavigationTimeout(60000);   // the walks open their pages side by side: a page's first load may wait behind the others'
  if (micro) await ctx.addInitScript(() => { window.MessageChannel = class { constructor() { const self = this; this.port1 = { onmessage: null }; this.port2 = { postMessage(d) { queueMicrotask(() => { const f = self.port1.onmessage; if (f) f({ data: d }); }); } }; } }; });
  let p;
  if (only) { const o = await ctx.newPage(); [p] = await Promise.all([ctx.waitForEvent("page"), o.evaluate((u) => { window.open(u, "_blank", "noopener"); }, MOCK + "#" + hash)]); await p.waitForLoadState("networkidle"); await o.close(); await p.bringToFront(); }
  else { p = await ctx.newPage(); await p.goto(MOCK + "#" + hash, { waitUntil: "networkidle" }); }
  const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.waitForSelector(sel ?? (kind === "frame" || kind === "tab" ? "#pnav" : "#topbar"), { timeout: 20000 });
  await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__nt.stood());
  return { ctx, p, errs, kind, vp, name: `${WHERE[kind]}${phone ? ` ${vp.width} x ${vp.height}` : ""}` };
}
const at = (p) => p.evaluate(() => ({ y: window.__nt.y(), hash: decodeURIComponent(location.hash), view: document.getElementById("grid")?.getAttribute("data-view") ?? null, frame: window.__nt.on(), max: window.__nt.max() }));
const addr = (p, hash, ms = 15000) => p.waitForFunction((h) => decodeURIComponent(location.hash) === h, hash, { timeout: ms }).then(() => true, () => false);
/** The page left at `y` by a script, once it has kept its height. */
const leave = async (p, y) => { await p.evaluate(() => window.__nt.stood()); await p.evaluate((y) => window.__nt.set(y), y); return p.evaluate(() => window.__nt.stood()); };
/** The reader's own scroll, by the wheel over the header (a box of the page that scrolls by itself takes a wheel
 *  first), until the page stands at `y` or at its end. */
async function wheelTo(p, y) {
  await p.mouse.move(150, 26);
  for (let i = 0; i < 12; i++) { const s = await at(p), d = Math.min(y, s.max) - s.y; if (Math.abs(d) < 1) break; await p.mouse.wheel(0, d); await p.evaluate(() => window.__nt.still(4)); }
  return (await at(p)).y;
}
/** The page stands at `y` (within 1 px) and has kept its height: waited for as a state, then read. */
const comesTo = async (p, y) => { await p.waitForFunction((y) => Math.abs(window.__nt.y() - y) <= 1, y, { timeout: 8000 }).catch(() => undefined); await p.evaluate(() => window.__nt.stood()); return p.evaluate(() => window.__nt.still(5)); };
/** One opening with the answers waiting: `act` is made on the page as it stands, and the four readings are taken. */
async function opening(p, act) {
  const from = await p.evaluate(async () => { const y = window.__nt.y(); window.__nt.watch(); await window.__nt.holdAnswers(); return y; });
  await act();
  const two = await p.waitForFunction(() => window.__ntR.done && window.__ntR, null, { timeout: 15000 }).then((h) => h.jsonValue(), () => null);
  await p.evaluate(() => window.__nt.letGo());
  const stood = await p.evaluate(async () => { await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return window.__nt.stood(); }), s = await at(p), height = await p.evaluate(() => window.__nt.height());
  await p.waitForTimeout(6000);
  const late = (await at(p)).y;
  return { from, first: two?.first ?? null, at350: two?.at350 ?? null, h350: two?.h350 ?? null, stood, late, height, hash: s.hash, view: s.view, frame: s.frame };
}
const four = (r) => `${r.first}, ${r.at350}, ${r.stood}, ${r.late}`;
const all = (r, y) => [r.first, r.at350, r.stood, r.late].every((v) => v === y);

(async () => {
  const b = await chromium.launch();

  console.log("\n[1] from a name's page left at 700, a tab's address set by a key or by location.hash opens the tab at its top");
  {
    // one page per walk: [where, the screen, the account, the actions]
    const keys = (n) => TABS.slice(0, n).map((t, i) => ({ how: `the key ${i + 1}`, key: String(i + 1), to: t }));
    const hashes = (paper) => TABS.map((t) => ({ how: `location.hash = "#${t}"`, hash: t, to: t === "portfolio" && !paper ? "market" : t, note: t === "portfolio" && !paper ? " (no paper book: its address opens MARKETS)" : "" }));
    const S = { width: 320, height: 568 }, L = { width: 390, height: 844 }, walks = [];
    for (const vp of [S, L]) for (const [who, ls, paper] of [["an account outside the list", OUT, false], ["the preview account", PREVIEW, true]]) { walks.push({ kind: "frame", vp, ls, who, acts: keys(paper ? 7 : 6) }); walks.push({ kind: "frame", vp, ls, who, acts: hashes(paper) }); }
    for (const vp of [S, L]) { walks.push({ kind: "tab", vp, ls: PREVIEW, who: "the preview account", acts: keys(7) }); walks.push({ kind: "tab", vp, ls: PREVIEW, who: "the preview account", acts: hashes(true) }); }
    walks.push({ kind: "classic", vp: L, ls: PREVIEW, who: "the preview account", acts: keys(7) });
    // the walks run side by side, each in a page of its own; their lines are printed together at the end, in order
    const lines = await Promise.all(walks.map(async (w, i) => {
      await new Promise((r) => setTimeout(r, i * 400));
      const out = [], say = (...a) => out.push(a);
      const { ctx, p, errs, name } = await open(b, { kind: w.kind, vp: w.vp, ls: w.ls, sel: w.kind === "classic" ? "#topbar" : ".mp-hero" }), label = `${name}, ${w.who}`;
      try {
        for (const a of w.acts) {
          if (!(await addr(p, `#${STOCK}`, 100))) { await p.evaluate((h) => { location.hash = h; }, STOCK); await addr(p, `#${STOCK}`); }
          await p.keyboard.press("Shift");   // a reader's key: whatever still holds the place of the page returned to gives it up (lib/nav.ts)
          const y0 = await leave(p, 700);
          const r = await opening(p, () => (a.key ? p.keyboard.press(a.key) : p.evaluate((h) => { location.hash = h; }, a.hash)));
          say(`${label}: ${a.how} from 7203.T's page at ${y0} opens ${NAMES[a.to]}${a.note ?? ""} at ${four(r)} (the first frame, 350 ms later with the answers waiting and the page ${r.h350} px long, with its rows and ${r.height} px, 6 s later)`,
            y0 === 700 && r.from === 700 && r.view === a.to && r.frame === (w.kind === "frame") && all(r, 0), { y0, r, a });
          if (w.kind === "frame") {
            // Back and Forward keep returning to the place left: the tab wheeled to 300 (or its end), Back, Forward, Back
            const left = await wheelTo(p, 300), max = (await at(p)).max;
            await p.goBack(); await addr(p, `#${STOCK}`); const b1 = await comesTo(p, 700);
            await p.goForward(); await addr(p, r.hash); const f1 = await comesTo(p, left), v1 = (await at(p)).view;
            await p.goBack(); await addr(p, `#${STOCK}`); const b2 = await comesTo(p, 700);
            say(`${label}: after ${a.how}, ${NAMES[a.to]} wheeled to ${left}: Back shows 7203.T's page at ${b1}, Forward ${NAMES[a.to]} at ${f1}, Back again ${b2}`, left === Math.min(300, max) && (left > 0 || max < 1) && near(b1, 700) && near(f1, left) && v1 === a.to && near(b2, 700), { left, max, b1, f1, v1, b2 });
          } else {
            // outside the frame nothing keeps a tab's place: Back, Forward and Back again bring no write of it by lib/nav.ts
            // (RESEARCH's list places itself when it is drawn, as before)
            await p.evaluate(() => window.__nt.count());
            await p.goBack(); await addr(p, `#${STOCK}`); await p.evaluate(() => window.__nt.stood());
            await p.goForward(); await addr(p, r.hash); await p.evaluate(() => window.__nt.stood());
            await p.goBack(); await addr(p, `#${STOCK}`); await p.evaluate(() => window.__nt.stood());
            const n = await p.evaluate(() => window.__nt.counted());
            say(`${label}: after ${a.how}, Back, Forward and Back again: no write of the page's place by lib/nav.ts (${n?.nav}; by the page's code in all: ${n?.all})`, n?.nav === 0, { n });
          }
        }
      } catch (e) { say(`${label}: the walk stopped`, false, String(e).slice(0, 400)); }
      say(`${label} (${w.acts[0].key ? "keys" : "addresses"}): no error on the page`, !errs.length, errs);
      await ctx.close(); return out;
    }));
    for (const out of lines) for (const a of out) ck(...a);
  }

  console.log("\n[2] the answer first (the tab's rows drawn before the browser's first layout): MARKETS still opens at its top");
  {
    const run = async (kind, how) => {
      const { ctx, p, errs } = await open(b, { kind, vp: { width: 320, height: 568 }, ls: OUT, sel: ".mp-hero", micro: true, only: how === "back" });
      const len = await p.evaluate(() => history.length), y0 = await leave(p, 700);
      await p.evaluate(() => window.__nt.watch());
      if (how === "back") await p.locator(".mp-head .mp-back").tap(); else await p.keyboard.press("1");
      const two = await p.waitForFunction(() => window.__ntR.done && window.__ntR, null, { timeout: 15000 }).then((h) => h.jsonValue(), () => null);
      const stood = await p.evaluate(() => window.__nt.stood()), s = await at(p);
      await ctx.close(); return { len, y0, first: two?.first ?? null, at350: two?.at350 ?? null, stood, view: s.view, hash: s.hash, errs };
    };
    for (const [kind, n] of [["frame", RUNS], ["tab", SOME]]) for (const [how, what] of [["back", "a tap on its own \"‹ Back\", the page being its window's only history entry"], ["key", "the key 1"]]) {
      const rs = []; for (let i = 0; i < n; i += 4) rs.push(...(await Promise.all(Array.from({ length: Math.min(4, n - i) }, () => run(kind, how)))));
      const ok = (r) => r.y0 === 700 && r.view === "market" && r.hash === "#market" && r.first === 0 && r.at350 === 0 && r.stood === 0 && !r.errs.length && (how !== "back" || r.len === 1);
      ck(`${WHERE[kind]} 320 x 568, 7203.T's page at 700, ${what}: MARKETS at its top in ${rs.filter(ok).length} of ${n} (the first frame, 350 ms later, with its height kept: ${[...new Set(rs.map((r) => `${r.first}, ${r.at350}, ${r.stood}`))].join(" | ")})`, rs.length === n && rs.every(ok), rs.filter((r) => !ok(r)).slice(0, 3));
    }
  }

  // [3] to [7] run side by side, each in pages of its own; their lines are printed afterwards, in order
  const later = [];
  later.push(["\n[3] the same tab entered again, as before", async (ck) => {
  for (const kind of ["frame", "tab"]) {
    const { ctx, p, errs, name } = await open(b, { kind, hash: "market", sel: ".mp-item" });
    const go = async (hash, sel) => { await p.evaluate((h) => { location.hash = h; }, hash); await addr(p, `#${hash}`); await p.waitForSelector(sel, { timeout: 20000 }); return leave(p, 700); };
    const read = async () => { const a = await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(window.__nt.y()))))); await p.waitForTimeout(350); const c = await p.evaluate(() => window.__nt.stood()), s = await at(p); return { a, c, hash: s.hash, view: s.view }; };
    let y0 = await leave(p, 700); await p.locator('#pnav a[href="#market"]').tap(); let r = await read();
    ck(`${name}: MARKETS at ${y0}, its own item in the bar tapped: its top (${r.a}, ${r.c}), the address unchanged (${r.hash})`, y0 === 700 && r.a === 0 && r.c === 0 && r.hash === "#market", { y0, r });
    y0 = await go("equities/nk225", ".mp"); await p.locator('#pnav a[href="#equities"]').tap(); await addr(p, "#equities"); r = await read();
    ck(`${name}: an index's page (#equities/nk225) at ${y0}, the bar's Equities tapped: EQUITIES at its top (${r.a}, ${r.c}; ${r.hash})`, y0 === 700 && r.a === 0 && r.c === 0 && r.hash === "#equities" && r.view === "equities", { y0, r });
    y0 = await go("market", ".mp-item"); await p.keyboard.press("1"); r = await read();
    ck(`${name}: MARKETS at ${y0}, the key 1 (the tab on screen, the address unchanged): nothing moves (${r.a}, ${r.c})`, y0 === 700 && r.a === 700 && r.c === 700 && r.hash === "#market", { y0, r });
    y0 = await go("equities/nk225", ".mp"); await p.keyboard.press("4"); await addr(p, "#equities"); r = await read();
    ck(`${name}: an index's page (#equities/nk225) at ${y0}, the key 4 (the same tab): EQUITIES keeps the place (${r.a}, ${r.c}; ${r.hash})`, y0 === 700 && r.a === 700 && r.c === 700 && r.hash === "#equities", { y0, r });
    ck(`${name}: no error on the page`, !errs.length, errs);
    await ctx.close();
  }
  }]);

  later.push(["\n[4] another index on EQUITIES keeps the place; an index's page from another tab opens at its top", async (ck) => {
  {
    const lines = await Promise.all(["frame", "tab", "classic"].map(async (kind) => {
      const out = [], say = (...a) => out.push(a);
      const { ctx, p, errs, name } = await open(b, { kind, hash: "equities", sel: kind === "classic" ? "#topbar" : ".mp" });
      try {
        await p.waitForSelector('#grid select[aria-label="Index"]', { timeout: 20000 });
        const pick = (v) => p.locator('#grid select[aria-label="Index"]').first().selectOption(v);
        for (const [from, y, how, act, to] of [["equities", 700, "its Index picker set to the Nikkei 225", () => pick("nk225"), "#equities/nk225"], ["equities/nk225", 700, "its Index picker set to the S&P 500", () => pick("spx"), "#equities/spx"],
          ["equities/spx", 0, "its Index picker set to the Nikkei 225", () => pick("nk225"), "#equities/nk225"], ["equities/nk225", 700, 'location.hash = "#equities/topix"', () => p.evaluate(() => { location.hash = "equities/topix"; }), "#equities/topix"]]) {
          if (!(await addr(p, `#${from}`, 100))) { await p.evaluate((h) => { location.hash = h; }, from); await addr(p, `#${from}`); }
          const y0 = await leave(p, y), r = await opening(p, act);
          // kept: all four readings one place, the place left or within 20 px of it where the browser has kept what is on screen in place
          say(`${name}: EQUITIES (#${from}) at ${y0}, ${how}: ${r.hash} at ${four(r)} (the place is kept)`, y0 === y && r.hash === to && r.view === "equities" && all(r, r.first) && near(r.first, y, y ? 20 : 0), { y0, r });
        }
        if (kind !== "classic") {
          await p.evaluate(() => { location.hash = "watch"; }); await addr(p, "#watch"); await p.waitForSelector(".mp-row.tap", { timeout: 20000 });
          const y0 = await leave(p, 520), r = await opening(p, () => p.evaluate(() => { location.hash = "equities/nk225"; }));
          say(`${name}: WATCHLIST at ${y0}, location.hash = "#equities/nk225" (an index's page from another tab): at ${four(r)}`, y0 === 520 && r.hash === "#equities/nk225" && all(r, 0), { y0, r });
        }
      } catch (e) { say(`${name}: the walk stopped`, false, String(e).slice(0, 400)); }
      say(`${name}: no error on the page`, !errs.length, errs);
      await ctx.close(); return out;
    }));
    for (const out of lines) for (const a of out) ck(...a);
  }
  }]);

  later.push(["\n[5] RESEARCH: from another tab at its top; inside it the view alone places the page", async (ck) => {
  {
    const lines = await Promise.all(["frame", "tab"].map(async (kind) => {
      const out = [], say = (...a) => out.push(a);
      const { ctx, p, errs, name } = await open(b, { kind, hash: "research", sel: ".rs-row" });
      try {
        const two = async () => { const a = await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(window.__nt.y()))))); await p.waitForTimeout(350); return [a, await p.evaluate(() => window.__nt.stood())]; };
        const listAt = async () => { await p.waitForSelector(".rs-row", { timeout: 20000 }); return two(); };
        // a row of the list well down, tapped where it stands; the list is left at 700 each time
        const tapRow = async () => { const y0 = await leave(p, 700); const key = await p.evaluate(() => { const r = [...document.querySelectorAll(".rs-row")].find((e) => { const q = e.getBoundingClientRect(); return q.top > 160 && q.bottom < innerHeight - 140; }); r.setAttribute("data-pick", "1"); return true; }); await p.locator("[data-pick]").tap(); await p.waitForSelector(".mp-doc h1", { timeout: 20000 }); return { y0, key, hash: (await at(p)).hash, at: await two() }; };
        const o1 = await tapRow();
        say(`${name}: RESEARCH's list at ${o1.y0}, a piece tapped (${o1.hash}): at its top (${o1.at.join(", ")})`, o1.y0 === 700 && /^#research\/.+/.test(o1.hash) && o1.at.every((v) => v === 0), o1);
        await p.locator(".mp-head .mp-back").tap(); await addr(p, "#research"); const l1 = await listAt();
        say(`${name}: "‹ All titles": the list where it stood (${l1.join(", ")})`, l1.every((v) => near(v, 700)), l1);
        const o2 = await tapRow(); await p.keyboard.press("3"); await addr(p, "#research"); const l2 = await listAt();
        say(`${name}: from the piece (at ${o2.at.join(", ")}), the key 3: the list where it stood (${l2.join(", ")}), not its top`, o2.at.every((v) => v === 0) && l2.every((v) => near(v, 700)), { o2, l2 });
        const o3 = await tapRow(); await p.locator('#pnav a[href="#research"]').tap(); await addr(p, "#research"); const l3 = await listAt();
        say(`${name}: from the piece, the bar's Research: the list where it stood (${l3.join(", ")})`, o3.at.every((v) => v === 0) && l3.every((v) => near(v, 700)), { o3, l3 });
        await p.locator('#pnav a[href="#research"]').tap(); const l4 = await two();
        say(`${name}: the bar's Research on the list at 700: its top (${l4.join(", ")})`, l4.every((v) => v === 0), l4);
        // Forward to a piece returns it to where it was left
        const o4 = await tapRow(), left = await wheelTo(p, 400);
        await p.goBack(); await addr(p, "#research"); await p.waitForSelector(".rs-row"); const lb = await comesTo(p, 700);
        await p.goForward(); await addr(p, o4.hash); await p.waitForSelector(".mp-doc h1"); const fw = await comesTo(p, left);
        // asked in the frame, where lib/nav.ts keeps every entry's place; in a browser's tab the return is the browser's own, before
        // this rule as after it (the piece came back at 400 in most runs and at 0 in one, at a one-minute load of 11 to 16)
        if (kind === "frame") say(`${name}: the piece wheeled to ${left}, Back (the list at ${lb}), Forward: the piece at ${fw}`, left === 400 && near(lb, 700, 2) && near(fw, left, 2), { left, lb, fw });
        // a piece opened from another tab, the address set by a script: at its top
        await p.evaluate(() => { location.hash = "rates"; }); await addr(p, "#rates"); await p.waitForSelector(".mp-item", { timeout: 20000 });
        const y0 = await leave(p, 700), r = await opening(p, () => p.evaluate((h) => { location.hash = h.slice(1); }, o4.hash));
        say(`${name}: RATES & FX at ${y0}, location.hash = "${o4.hash}" (a piece from another tab): at ${four(r)}`, y0 === 700 && r.hash === o4.hash && r.view === "research" && all(r, 0), { y0, r });
      } catch (e) { say(`${name}: the walk stopped`, false, String(e).slice(0, 400)); }
      say(`${name}: no error on the page`, !errs.length, errs);
      await ctx.close(); return out;
    }));
    for (const out of lines) for (const a of out) ck(...a);
  }
  }]);

  later.push(["\n[6] a computer's window: the page's code neither reads nor writes the page's place when a key opens a tab", async (ck) => {
  {
    const { ctx, p, errs, name } = await open(b, { kind: "computer", hash: "rates", sel: "#topbar" });
    const y0 = await leave(p, 700), max = (await at(p)).max;
    // every read of the window's scroll and every write of it by the page's code, counted from here
    await p.evaluate(() => {
      const c = (window.__place = { reads: 0, writes: 0 }), to = window.scrollTo.bind(window), by = window.scrollBy.bind(window);
      window.scrollTo = (...a) => { c.writes++; return to(...a); }; window.scroll = window.scrollTo; window.scrollBy = (...a) => { c.writes++; return by(...a); };
      for (const k of ["scrollY", "pageYOffset"]) { const d = Object.getOwnPropertyDescriptor(window, k) ?? Object.getOwnPropertyDescriptor(Window.prototype, k); Object.defineProperty(window, k, { configurable: true, get() { c.reads++; return d.get.call(window); } }); }
      const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
      Object.defineProperty(Element.prototype, "scrollTop", { configurable: true, get() { if (this === document.documentElement || this === document.body) c.reads++; return d.get.call(this); }, set(v) { if (this === document.documentElement || this === document.body) c.writes++; d.set.call(this, v); } });
    });
    const seen = [];
    for (const [key, to] of [["4", "equities"], ["1", "market"], ["6", "watch"]]) {
      await p.keyboard.press(key); await addr(p, `#${to}`); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await p.waitForTimeout(400);
      seen.push({ key, to, view: await p.evaluate(() => document.getElementById("grid")?.getAttribute("data-view")), ...(await p.evaluate(() => ({ ...window.__place }))) });
    }
    ck(`${name} 1440 x 900, RATES & FX at ${y0} of ${max}, the keys 4, 1 and 6: each tab is drawn (${seen.map((s) => s.view).join(", ")}) with no read and no write of the page's place by the page's code (reads ${seen.map((s) => s.reads).join(", ")}; writes ${seen.map((s) => s.writes).join(", ")})`,
      y0 > 0 && seen.every((s) => s.view === s.to && s.reads === 0 && s.writes === 0) && !errs.length, { y0, max, seen, errs });
    await ctx.close();
  }
  {
    // the same from an entry a name's page was opened from (FOLLOW-2's review, 23 Dec 2026): MARKETS, Gold's page opened
    // from it, and Back, MARKETS held where it stood; then the keys. Such an entry keeps its place as a Back or Forward
    // leaves it (FOLLOW-2), read as the move begins, and as FOLLOW-2 was first written (2cf5b4d) the read was made at the
    // popstate that comes before a key's new entry too: one read of the window's place, thrown away
    const { ctx, p, errs, name } = await open(b, { kind: "computer", hash: "market", sel: "table.mkt tbody tr:not(.cls)" });
    const link = p.locator(".mtile .lb a", { hasText: "Gold" }).first(); await link.scrollIntoViewIfNeeded(); await p.evaluate(() => window.__nt.still(5));
    const y0 = (await at(p)).y; await link.click(); await p.waitForFunction(() => location.hash.startsWith("#asset/"), null, { timeout: 15000 }); await p.evaluate(() => window.__nt.stood());
    await p.goBack(); await addr(p, "#market"); const y1 = await comesTo(p, y0); await p.waitForTimeout(600);
    await p.evaluate(() => {
      const c = (window.__place = { reads: 0, writes: 0 }), to = window.scrollTo.bind(window), by = window.scrollBy.bind(window);
      window.scrollTo = (...a) => { c.writes++; return to(...a); }; window.scroll = window.scrollTo; window.scrollBy = (...a) => { c.writes++; return by(...a); };
      for (const k of ["scrollY", "pageYOffset"]) { const d = Object.getOwnPropertyDescriptor(window, k) ?? Object.getOwnPropertyDescriptor(Window.prototype, k); Object.defineProperty(window, k, { configurable: true, get() { c.reads++; return d.get.call(window); } }); }
      const d = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
      Object.defineProperty(Element.prototype, "scrollTop", { configurable: true, get() { if (this === document.documentElement || this === document.body) c.reads++; return d.get.call(this); }, set(v) { if (this === document.documentElement || this === document.body) c.writes++; d.set.call(this, v); } });
    });
    const seen = [];
    for (const [key, to] of [["4", "equities"], ["1", "market"], ["6", "watch"]]) {
      await p.keyboard.press(key); await addr(p, `#${to}`); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await p.waitForTimeout(400);
      seen.push({ key, to, view: await p.evaluate(() => document.getElementById("grid")?.getAttribute("data-view")), ...(await p.evaluate(() => ({ ...window.__place }))) });
    }
    ck(`${name} 1440 x 900, MARKETS at ${y0}, Gold's page opened from it and Back (MARKETS at ${y1}), the keys 4, 1 and 6: each tab is drawn (${seen.map((s) => s.view).join(", ")}) with no read and no write of the page's place by the page's code (reads ${seen.map((s) => s.reads).join(", ")}; writes ${seen.map((s) => s.writes).join(", ")})`,
      y0 > 0 && near(y1, y0, 2) && seen.every((s) => s.view === s.to && s.reads === 0 && s.writes === 0) && !errs.length, { y0, y1, seen, errs });
    await ctx.close();
  }
  }]);

  later.push(["\n[7] the bar inside the hold that a Back starts: a click that no touch comes before opens the tab at its top", async (ck) => {
  {
    // armed before Back: in the microtask after the page Back returns to is drawn again (its view on #grid, its
    // address), lib/nav.ts having started the hold in that drawing, the bar's item `click` is clicked with no touch
    // before it and the scroll event of the bar's move to the top is delivered at once; or the address is set to
    // `set`. The first two readings follow the change of address (the tab on screen: the click)
    //   when "drawn": in the microtask after the page is drawn again (the ruling's moment; the hold has started, and the
    //                 page may still be short of its place while its rows are on their way)
    //   when "placed": in the scroll event by which the hold has put the page back at 700, the hold still running
    const arm = (p, o) => p.evaluate(({ view, hash, click, set, when }) => {
      const r = (window.__ntR = { done: false }), g = document.getElementById("grid");
      const read = () => { requestAnimationFrame(() => { r.first = window.__nt.y(); }); setTimeout(() => { r.at350 = window.__nt.y(); r.done = true; }, 350); };
      const here = () => decodeURIComponent(location.hash) === hash && g.getAttribute("data-view") === view;
      const act = () => {
        r.acted = window.__nt.y();
        if (click) {
          if (click === hash) read(); else addEventListener("hashchange", read, { once: true });
          document.querySelector(`#pnav a[href="${click}"]`).click();
          (window.__nt.on() ? document.getElementById("pscroll") : document).dispatchEvent(new Event("scroll"));
        } else { addEventListener("hashchange", read, { once: true }); location.hash = set; }
      };
      if (when === "placed") { const f = () => { if (!here() || Math.abs(window.__nt.y() - 700) > 1) return; removeEventListener("scroll", f, true); act(); }; addEventListener("scroll", f, true); return; }
      const mo = new MutationObserver(() => { if (!here()) return; mo.disconnect(); act(); });
      mo.observe(g, { childList: true, subtree: true, attributes: true });
    }, o);
    const tapBar = async (p, h) => { await p.locator(`#pnav a[href="${h}"]`).tap(); await addr(p, h); return p.evaluate(() => window.__nt.stood()); };
    // a row of WATCHLIST whole in view and not under the head or the bar (what stands at its middle is the row), tapped
    // where it stands: the name's page
    const tapRow = async (p) => { await p.evaluate(() => { const r = [...document.querySelectorAll("#grid .mp-row.tap")].find((e) => { const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; return q.top >= 0 && q.bottom <= innerHeight && e.contains(document.elementFromPoint(x, q.top + 2)) && e.contains(document.elementFromPoint(x, q.bottom - 2)) && e.contains(document.elementFromPoint(x, y)); }); r.setAttribute("data-pick", "1"); }); await p.locator("[data-pick]").tap(); await p.waitForFunction(() => location.hash.startsWith("#asset/"), null, { timeout: 15000 }); await p.waitForSelector(".mp-hero", { timeout: 20000 }); return p.evaluate(() => window.__nt.stood()); };
    // one walk: `from` left at 700, `away` (the bar's item tapped, or a row of WATCHLIST), Back armed as `o`
    const walk = async ({ kind = "frame", vp, from, sel, away, o, bfb = false }) => {
      const { ctx, p, errs } = await open(b, { kind, vp, hash: from.slice(1), sel });
      const res = { errs };
      try {
        res.y0 = await leave(p, 700);
        res.t = away === "row" ? await tapRow(p) : await tapBar(p, away);
        await arm(p, o); await p.goBack();
        res.r = await p.waitForFunction(() => window.__ntR.done && window.__ntR, null, { timeout: 15000 }).then((h) => h.jsonValue(), () => null);
        res.stood = await p.evaluate(async () => { await new Promise((q) => requestAnimationFrame(() => requestAnimationFrame(q))); return window.__nt.stood(); });
        await p.waitForTimeout(6000);
        const s = await at(p); res.late = s.y; res.hash = s.hash; res.view = s.view;
        if (bfb) {   // Back and Forward keep returning to the place left
          const left = await wheelTo(p, 300); await p.goBack(); await addr(p, from); const b1 = await comesTo(p, 700); await p.goForward(); await addr(p, res.hash); const f1 = await comesTo(p, left); await p.goBack(); await addr(p, from); const b2 = await comesTo(p, 700);
          res.bfb = { left, b1, f1, b2 };
        }
      } catch (e) { res.stopped = String(e).slice(0, 400); }
      await ctx.close();
      return res;
    };
    const fourOf = (w) => [w.r?.first ?? null, w.r?.at350 ?? null, w.stood ?? null, w.late ?? null];
    const atTop = (w, to) => !w.stopped && !w.errs.length && w.y0 === 700 && w.r?.acted != null && w.hash === to && fourOf(w).every((v) => v === 0);
    const many = async (n, spec) => { const out = []; for (let i = 0; i < n; i += 4) out.push(...(await Promise.all(Array.from({ length: Math.min(4, n - i) }, () => walk(spec))))); return out; };
    const S = { width: 320, height: 568 }, L = { width: 390, height: 844 };
    const stock = (when) => ({ from: `#${STOCK}`, sel: ".mp-hero", away: "#market", o: { view: "asset", hash: `#${STOCK}`, click: "#news", when } });
    // at most four pages at a time
    const ws = await many(RUNS, { ...stock("drawn"), vp: S }), wl = await many(SOME, { ...stock("drawn"), vp: L });
    const [placed, same, set, tab] = await Promise.all([
      Promise.all([S, L].map((vp) => walk({ ...stock("placed"), vp, bfb: true }))),
      Promise.all([S, L].map((vp) => walk({ vp, from: "#market", sel: ".mp-item", away: "#news", o: { view: "market", hash: "#market", click: "#market", when: "drawn" } }))),
      walk({ vp: L, from: "#market", sel: ".mp-item", away: "#news", o: { view: "market", hash: "#market", set: "watch", when: "placed" } }),
      walk({ kind: "tab", vp: S, from: "#watch", sel: "#grid .mp-row.tap", away: "row", o: { view: "watch", hash: "#watch", click: "#news", when: "drawn" } }),
    ]);
    for (const [vp, w, n] of [[S, ws, RUNS], [L, wl, SOME]]) {
      const bad = w.filter((x) => !atTop(x, "#news"));
      ck(`the frame ${vp.width} x ${vp.height}: 7203.T's page at 700, the bar's Markets tapped, Back, a click on the bar's News in the microtask after 7203.T's page is drawn again (it stood at ${[...new Set(w.map((x) => x.r?.acted))].join(" | ")}): NEWS at its top in ${n - bad.length} of ${n} (the first frame, 350 ms later, with its height kept, 6 s later: ${[...new Set(w.map((x) => fourOf(x).join(", ")))].join(" | ")})`,
        w.length === n && !bad.length, bad.slice(0, 3));
    }
    for (const [vp, w] of [[S, placed[0]], [L, placed[1]]]) {
      ck(`the frame ${vp.width} x ${vp.height}: the same, the click made once the hold has put 7203.T's page back at ${w.r?.acted}: NEWS at ${fourOf(w).join(", ")}`, atTop(w, "#news") && near(w.r?.acted, 700), w);
      const f = w.bfb;
      ck(`the frame ${vp.width} x ${vp.height}: then NEWS wheeled to ${f?.left}: Back shows 7203.T's page at ${f?.b1}, Forward NEWS at ${f?.f1}, Back again ${f?.b2}`, !!f && f.left === 300 && near(f.b1, 700) && near(f.f1, f.left) && near(f.b2, 700), f ?? w);
    }
    for (const [vp, w] of [[S, same[0]], [L, same[1]]])
      ck(`the frame ${vp.width} x ${vp.height}: MARKETS at ${w.y0}, the bar's News tapped, Back, a click on the bar's Markets, the tab on screen, in the microtask after MARKETS is drawn again (it stood at ${w.r?.acted}): its top (${fourOf(w).join(", ")}), the address unchanged (${w.hash})`, atTop(w, "#market"), w);
    ck(`the frame 390 x 844: MARKETS at ${set.y0}, the bar's News tapped, Back, location.hash = "#watch" once the hold has put MARKETS back at ${set.r?.acted}: WATCHLIST at ${fourOf(set).join(", ")}`, atTop(set, "#watch") && set.view === "watch" && near(set.r?.acted, 700), set);
    ck(`a browser's tab 320 x 568: WATCHLIST at ${tab.y0}, a row tapped (its name's page at ${tab.t}), Back, a click on the bar's News in the microtask after the list is drawn again (it stood at ${tab.r?.acted}): NEWS at ${fourOf(tab).join(", ")}`, atTop(tab, "#news") && tab.view === "news", tab);
  }
  }]);

  for (const [title, got] of await Promise.all(later.map(async ([title, f]) => { const got = []; await f((...a) => got.push(a)); return [title, got]; }))) { console.log(title); for (const a of got) ck(...a); }

  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
