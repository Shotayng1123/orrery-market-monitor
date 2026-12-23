// A phone's Back and its taps (PHONE-1, 22 Dec 2026; the phone findings PH-BACK-1, PH-BACK-2, PH-TAP-MENU and
// PH-TAP-SRC of the review of 21 Dec 2026), on the local copy's stand-in rows:
//   [1] a name's page's own "‹ Back" (web/src/lib/nav.ts navBack): back to the Monitor's entry the page was opened from,
//       and MARKETS where there is none. It went by history.length, which a sheet, Help or a tab visited and left
//       counts too: 7203.T's page as its window's only entry (a link opened in a new tab, a tapped notification with no
//       window open), after the source sheet closed by ✕, Help closed by CLOSE (USD/JPY's page) or NEWS and the
//       browser's Back, had "‹ Back" call the browser's Back at the window's first entry, and nothing happened; after
//       another site's page it left the Monitor for that page. A page opened from NEWS, reloaded, still goes back to NEWS;
//       the earlier stock page, which a server that does not answer `stock` yet gets (views/AssetPhoneLegacy.tsx), the
//       same, on the stand-in server;
//   [2] NEWS's, EQUITIES' and WATCHLIST's lists as they were left after a name's page and Back (useEntryState, as
//       MARKETS' and RATES & FX's open row): the headlines shown after "Show 30 more" and the headline tapped where it
//       stood, NEWS's picks (Macro's and Results'), the screener's picks, toggles, search and lines shown with the line
//       tapped where it stood, the drivers' open line and the page's PERIOD and σ window, also on an index the Index
//       pick carried them to and on the one Back returns to, and WATCHLIST's PERIOD; a fresh visit from the tab bar
//       starts at the first choices. Until then they came back reset: thirty headlines, the page at its foot and the
//       headline gone, the picks at their first choices, another name where the reader had been, and each WATCHLIST
//       line on 1D. In the Home Screen app's frame a NEWS entry left while Back's hold still waits for its list comes
//       back where it was left, not where the page had got to: left by a jump within the same address (PHONE-1's third
//       closing check), and by a Back to a name's page or the bar's tab clicked with no touch before it (FOLLOW-1, 23 Dec
//       2026; on main too: 487 px, where it was left at 1,500);
//   [3] the README's phone rule, 44 x 44 px to the finger: each chip of the menu (39.6 px tall, "?" 36.3 px wide), Help's
//       CLOSE (42.8 px tall), their letters in their middle, and each source of an opened RESEARCH piece (39 px with a
//       title of two lines, about 19 px with one, which is then in the middle of its 44 px), on an iPhone SE and an
//       iPhone 13; on a computer the header's chips, Help's CLOSE and a piece's sources as they were.
// Each check fails on main's code before its slice and passes with it: PHONE-1's on c215967, FOLLOW-1's on 72bcf88. The two of EQUITIES' Index pick fail too where
// only what is picked on an index itself is kept; the letters in the middle where a chip or CLOSE is made taller below
// its letters; the title of one line where a source is padded but not made 44 px tall.
// Run from web/:  node e2e/run.cjs phone-back   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { routes } = require("./harness.cjs");
const MOCK = "http://localhost:5179/orrery-market-monitor/", STANDIN = "http://localhost:5181/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 1500)}`); };
const PHONES = [["iPhone SE", devices["iPhone SE (3rd gen)"]], ["iPhone 13", devices["iPhone 13"]]];
const NOW = "2026-11-24T01:20:00Z";   // the local copy's clock: Tue 24 Nov 2026 09:20 SGT
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 2;
const settle = (p, ms = 700) => p.waitForTimeout(ms);
async function context(b, dev) {
  const ctx = await b.newContext({ ...dev });
  await ctx.addInitScript((now) => { try { localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_mock_now", now); } catch {} }, NOW);
  return ctx;
}
const watchErrors = (p) => { const errs = []; p.on("pageerror", (e) => errs.push(e.message)); return errs; };
// a page at an address in a fresh context, loaded as the window's first entry after the context's blank page
async function opened(b, dev, hash, sel) {
  const ctx = await context(b, dev), p = await ctx.newPage(), errs = watchErrors(p);
  await p.goto(MOCK + hash, { waitUntil: "networkidle" }); if (sel) await p.waitForSelector(sel);
  await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p, 500);
  return { ctx, p, errs };
}
// a page as its window's only history entry: a link opened in a new tab without an opener, as a tapped notification
// opens one when no window of the Monitor is open (sw.js clients.openWindow)
async function onlyEntry(b, dev, hash, sel, base = MOCK, prep = null) {
  const ctx = await context(b, dev); if (prep) await prep(ctx); const o = await ctx.newPage();
  const [p] = await Promise.all([ctx.waitForEvent("page"), o.evaluate((u) => { window.open(u, "_blank", "noopener"); }, base + hash)]);
  const errs = watchErrors(p);
  await p.waitForLoadState("networkidle"); await o.close(); await p.bringToFront(); await p.waitForSelector(sel); await settle(p, 500);
  return { ctx, p, errs };
}
const where = (p) => p.evaluate(() => ({ origin: location.origin, hash: location.hash, len: history.length, h1: document.querySelector(".mp-doc h1")?.textContent ?? null, list: document.querySelectorAll(".mp-item, .nw-row").length, sheet: !!document.querySelector(".sheet"), help: !!document.querySelector(".helpwrap") }));
const ownBack = async (p) => { await p.evaluate(() => scrollTo(0, 0)); await p.locator(".mp-head .mp-back").tap(); await settle(p, 1200); return where(p); };
const atMarkets = (w, base = MOCK) => w.origin === new URL(base).origin && w.hash === "#market" && (base !== MOCK || w.list > 0) && !w.h1;
const picks = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll(".mp select[aria-label]")].map((s) => [s.getAttribute("aria-label"), s.value])));

(async () => { const b = await chromium.launch();

  console.log("\n[1] a name's page's own \"‹ Back\": back to the Monitor's entry it was opened from, else MARKETS, never nothing and never another site");
  for (const [label, dev] of PHONES) {
    { const { ctx, p, errs } = await onlyEntry(b, dev, "#asset/7203.T", ".mp-doc h1");
      const src = p.locator(".mp-doc button.psrc, .mp-sec button.psrc", { hasText: "JPX" }).first(); await src.scrollIntoViewIfNeeded(); await src.tap(); await p.waitForSelector(".sheet");
      const open = await where(p); await p.locator(".sheet .x").tap(); await settle(p, 600); const shut = await where(p);
      const w = await ownBack(p);
      ck(`${label}, 7203.T's page as its window's only entry (${open.h1}); the source sheet opened (history ${open.len}) and closed by ✕ (${shut.hash}, ${shut.len}): its "‹ Back" opens MARKETS (${w.hash}, ${w.list} lines), where it did nothing`, open.sheet && !shut.sheet && shut.hash === "#asset/7203.T" && atMarkets(w) && !errs.length, { open, shut, w, errs });
      await ctx.close(); }
    { const { ctx, p, errs } = await onlyEntry(b, dev, "#asset/USDJPY%3DX", ".mp-doc h1");
      await p.locator("#pv2-btns button[aria-expanded]").tap(); await settle(p, 250); await p.locator("#help-ctl").tap(); await p.waitForSelector(".helpwrap"); await settle(p, 250);
      const open = await where(p); await p.locator(".helphead .chip-sm").tap(); await settle(p, 600); const shut = await where(p);
      const w = await ownBack(p);
      ck(`${label}, USD/JPY's page (an instrument's) as its window's only entry; Help opened from the menu and closed by CLOSE (${shut.hash}, history ${shut.len}): its "‹ Back" opens MARKETS (${w.hash}), where it did nothing`, open.help && open.h1 === "USD/JPY" && !shut.help && shut.hash === "#asset/USDJPY%3DX" && atMarkets(w) && !errs.length, { open, shut, w, errs });
      await ctx.close(); }
    { const { ctx, p, errs } = await onlyEntry(b, dev, "#asset/7203.T", ".mp-doc h1");
      await p.locator('#pnav a[href="#news"]').tap(); await p.waitForSelector(".nw-row"); await settle(p, 400); await p.goBack(); await p.waitForSelector(".mp-doc h1"); await settle(p, 700);
      const back = await where(p), w = await ownBack(p);
      ck(`${label}, 7203.T's page as its window's only entry; the bar's News and the browser's Back (${back.hash}, history ${back.len}): its "‹ Back" opens MARKETS (${w.hash}), where it did nothing`, back.hash === "#asset/7203.T" && back.h1 === "Mock Motor Corp" && atMarkets(w) && !errs.length, { back, w, errs });
      await ctx.close(); }
  }
  { const ctx = await context(b, devices["iPhone 13"]), p = await ctx.newPage(), errs = watchErrors(p);
    await p.goto("data:text/html,<title>another site</title><p>another site</p>");
    await p.goto(MOCK + "#asset/7203.T", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-doc h1"); await settle(p, 500);
    const w = await ownBack(p);
    // the Monitor's own entries are still gone back to: NEWS › a headline's company, and the page loaded again
    await p.goto(MOCK + "#news", { waitUntil: "networkidle" }); await p.waitForSelector(".nw-row .nw-tk button"); await settle(p, 400);
    await p.locator(".nw-row .nw-tk button").first().tap(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500);
    await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".mp-doc h1"); await settle(p, 500);
    const page = await where(p), w2 = await ownBack(p); await p.waitForSelector(".nw-row", { timeout: 8000 }).catch(() => undefined); const w3 = await where(p);
    ck(`iPhone 13, another site's page before 7203.T's: its "‹ Back" opens MARKETS (${w.origin === new URL(MOCK).origin ? "the Monitor's" : w.origin} ${w.hash}), never that site; and a page opened from NEWS (${page.hash}), loaded again, still goes back to NEWS (${w3.hash})`, atMarkets(w) && page.hash.startsWith("#asset/") && w3.hash === "#news" && w3.origin === new URL(MOCK).origin && !errs.length, { w, page, w2, w3, errs });
    await ctx.close(); }
  // PHONE-1's review: a page opened from NEWS, then (a) its address entered again (the browser's own navigation, a new
  // entry of the same page with no state): "‹ Back" opened MARKETS; (b) Help opened, the browser's Back and Forward
  // (Help's entry, no Help on the screen), (c) Help, PLAY, Back, Back, Forward, Forward (the player's entry above it), and
  // (d) the page loaded again with Help open: "‹ Back" went back to the page itself, once or twice, nothing changing.
  // Each now goes back to NEWS at one tap
  { const ctx = await context(b, devices["iPhone 13"]), p = await ctx.newPage(), errs = watchErrors(p);
    // (MARKETS before NEWS each time: a "‹ Back" past NEWS lands there, not on an earlier NEWS)
    const fromNews = async () => { await p.goto(MOCK + "#market", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row"); await p.goto(MOCK + "#news", { waitUntil: "networkidle" }); await p.waitForSelector(".nw-row .nw-tk button"); await settle(p, 400);
      await p.locator(".nw-row .nw-tk button").first().tap(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); return (await where(p)).hash; };
    const help = async () => { await p.evaluate(() => scrollTo(0, 0)); await p.locator("#pv2-btns button[aria-expanded]").tap(); await settle(p, 250); await p.locator("#help-ctl").tap(); await p.waitForSelector(".helpwrap"); await settle(p, 300); };
    const back1 = async () => { const w = await ownBack(p); await p.waitForSelector(".nw-row", { timeout: 8000 }).catch(() => undefined); return { ...(await where(p)), was: w.hash }; };
    const nav = async (f) => { await f(); await settle(p, 600); };
    const page = await fromNews(); await p.goto(MOCK + page, { waitUntil: "networkidle" }); await p.waitForSelector(".mp-doc h1"); await settle(p, 500);
    const a = await back1();
    await fromNews(); await help(); await nav(() => p.goBack()); await nav(() => p.goForward()); const bShown = await p.evaluate(() => !!document.querySelector(".helpwrap")); const b2 = await back1();
    await fromNews(); await help(); await p.locator("#help-tour button").first().tap(); await p.waitForSelector(".tourbox", { timeout: 8000 }).catch(() => undefined); await settle(p, 500);
    await nav(() => p.goBack()); await nav(() => p.goBack()); await nav(() => p.goForward()); await nav(() => p.goForward());
    const cShown = await p.evaluate(() => !!document.querySelector(".helpwrap") || !!document.querySelector(".tourbox")); const c = await back1();
    await fromNews(); await help(); await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".mp-doc h1"); await settle(p, 600); const d = await back1();
    // (its re-check: the address again, the browser's Back, the address again, counted from the entry left, went back
    // past NEWS, to the entry before it or another site; the address again over Help or the player open fell short)
    const again = async () => { await p.goto(p.url(), { waitUntil: "networkidle" }); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); };
    await fromNews(); await again(); await nav(() => p.goBack()); await again(); const e = await back1();
    await fromNews(); await help(); await again(); const f = await back1();
    await fromNews(); await help(); await p.locator("#help-tour button").first().tap(); await p.waitForSelector(".tourbox", { timeout: 8000 }).catch(() => undefined); await settle(p, 500); await again(); const g = await back1();
    const news = (w) => w.hash === "#news" && w.origin === new URL(MOCK).origin;
    ck(`iPhone 13, a page opened from NEWS (${page}) and its address entered again: its "‹ Back" goes back to NEWS at one tap (${a.hash}), where it opened MARKETS; entered again, the browser's Back, entered again: ${e.origin === new URL(MOCK).origin ? "" : `${e.origin} `}${e.hash}; entered again over Help: ${f.hash}, over Help's player: ${g.hash}`,
      news(a) && news(e) && news(f) && news(g) && errs.length === 0, { a, e, f, g, errs });
    ck(`iPhone 13, a page opened from NEWS with an entry of Help's or the player's on it and neither on the screen: Help, Back and Forward (Help shown ${bShown}): one tap to ${b2.hash}; Help, PLAY, Back, Back, Forward, Forward (shown ${cShown}): ${c.hash}; Help open and the page loaded again: ${d.hash}, where "‹ Back" went to the page itself first`,
      news(b2) && news(c) && news(d) && errs.length === 0, { b2, c, d, bShown, cShown, errs });
    await ctx.close(); }
  // the earlier stock page, for a server that does not answer `stock` yet (stock-page.cjs's stand-in answer): its own
  // "‹ Back" by the same rule (views/AssetPhoneLegacy.tsx; MARKETS has no rows on the stand-in server)
  { const legacy = { symbol: "7203.T", name: "Toyota Motor Corp (stand-in)", exchange: "Tokyo", currency: "JPY", quoteType: "EQUITY", sector: "Consumer Discretionary", price: 3000, prevClose: 2950, pct: 1.69, mcap: 4.2e13, asOf: new Date().toISOString(), statements: null, short: null, series: null };
    const prep = async (ctx) => { await routes(ctx); await ctx.route("**/fakeapi?*", (r) => { const a = new URL(r.request().url()).searchParams.get("action"), send = (status, body) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
      return a === "stock" ? send(400, { error: "unknown action" }) : a === "asset" ? send(200, legacy) : r.fallback(); }); };
    const { ctx, p, errs } = await onlyEntry(b, devices["iPhone 13"], "#asset/7203.T", ".mp-doc.asset h1", STANDIN, prep);
    const first = await where(p); await p.locator('#pnav a[href="#news"]').tap(); await p.waitForSelector(".nw-row"); await settle(p, 400); await p.goBack(); await p.waitForSelector(".mp-doc.asset h1"); await settle(p, 700);
    const back = await where(p), legacyPage = await p.evaluate(() => !document.querySelector("#st-key") && !!document.querySelector(".mp-hero")), w = await ownBack(p);
    ck(`iPhone 13, the earlier stock page (a server that does not answer \`stock\` yet: ${first.h1}) as its window's only entry; the bar's News and the browser's Back (${back.hash}, history ${back.len}): its "‹ Back" opens MARKETS (${w.hash}), where it did nothing`, first.h1 === legacy.name && back.hash === "#asset/7203.T" && back.h1 === legacy.name && legacyPage && atMarkets(w, STANDIN) && !errs.length, { first, back, legacyPage, w, errs });
    await ctx.close(); }

  console.log("\n[2] NEWS, EQUITIES and WATCHLIST as they were left, after a name's page and Back");
  // NEWS (PHONE-1's final check): its address entered again, "Show 30 more", the browser's Back to the entry before (the
  // same address, no change of address, no render), and a headline's company at once: "‹ Back" drew the entry's own 30
  { const { ctx, p, errs } = await opened(b, devices["iPhone 13"], "#news", ".nw-row");
    await p.goto(p.url(), { waitUntil: "networkidle" }); await p.waitForSelector("a.nw-row"); await settle(p, 500);
    await p.locator(".mp-more").tap(); await settle(p, 500); const shown = await p.evaluate(() => document.querySelectorAll("a.nw-row").length);
    await p.goBack(); await settle(p, 400); const onBack = await p.evaluate(() => ({ rows: document.querySelectorAll("a.nw-row").length, hash: location.hash }));
    const i = await p.evaluate(() => { const rows = [...document.querySelectorAll("a.nw-row")]; for (let k = rows.length - 1; k >= 40; k--) if (rows[k].querySelector(".nw-tk button")) return k; return -1; });
    let page = null; if (i >= 0) { const row = p.locator("a.nw-row").nth(i); await row.scrollIntoViewIfNeeded(); await row.locator(".nw-tk button").first().tap(); await p.waitForSelector(".mp-doc h1"); await settle(p, 400); page = (await where(p)).hash; }
    const w = await ownBack(p); await p.waitForSelector("a.nw-row", { timeout: 8000 }).catch(() => undefined); await settle(p, 1000);
    const after = await p.evaluate(() => document.querySelectorAll("a.nw-row").length);
    // (its closing check: a jump of two entries, from a fresh NEWS shown with 30 more back to one left at US Equities,
    // merged the two: US Equities came back under the other's 60)
    await p.locator('select[aria-label="Category"]').selectOption("US Equities"); await p.waitForSelector(".nw-row .nw-tk button"); await settle(p, 500);
    await p.locator(".nw-row .nw-tk button").first().tap(); await p.waitForSelector(".mp-doc h1"); await settle(p, 400);
    await p.locator('#pnav a[href="#news"]').tap(); await p.waitForSelector("a.nw-row"); await settle(p, 500); await p.locator(".mp-more").tap(); await settle(p, 500);
    await p.evaluate(() => history.go(-2)); await settle(p, 800);
    const jumped = await p.evaluate(() => ({ hash: location.hash, rows: document.querySelectorAll("a.nw-row").length, cat: document.querySelector('select[aria-label="Category"]')?.value ?? null }));
    const j = await p.evaluate(() => { const rows = [...document.querySelectorAll("a.nw-row")]; for (let k = rows.length - 1; k >= 40; k--) if (rows[k].querySelector(".nw-tk button")) return k; return -1; });
    let page2 = null; if (j >= 0) { const row = p.locator("a.nw-row").nth(j); await row.scrollIntoViewIfNeeded(); await row.locator(".nw-tk button").first().tap(); await p.waitForSelector(".mp-doc h1"); await settle(p, 400); page2 = (await where(p)).hash; }
    await ownBack(p); await p.waitForSelector("a.nw-row", { timeout: 8000 }).catch(() => undefined); await settle(p, 1000);
    const after2 = await p.evaluate(() => ({ rows: document.querySelectorAll("a.nw-row").length, cat: document.querySelector('select[aria-label="Category"]')?.value ?? null }));
    ck(`iPhone 13, NEWS's address entered again, "Show 30 more" (${shown} headlines) and the browser's Back (${onBack.hash}, ${onBack.rows} drawn): headline ${i + 1}'s company at once (${page}) and its "‹ Back" (${w.hash}): ${after} headlines, as the screen showed them; NEWS at US Equities, a company, the bar's NEWS with 30 more and back two entries (${jumped.hash}: ${jumped.cat}, ${jumped.rows}): a company at once (${page2}) and "‹ Back": ${after2.cat}, ${after2.rows}`,
      shown === 60 && onBack.rows === 60 && onBack.hash === "#news" && i >= 40 && !!page && page.startsWith("#asset/") && w.hash === "#news" && after === 60
      && jumped.hash === "#news" && jumped.cat === "All" && jumped.rows === 60 && !!page2 && after2.cat === "All" && after2.rows === 60 && !errs.length, { shown, onBack, i, page, after, jumped, page2, after2, errs });
    await ctx.close(); }
  // NEWS: thirty more headlines, a headline's company far down, and the page's own Back
  { const { ctx, p, errs } = await opened(b, devices["iPhone SE (3rd gen)"], "#news", ".nw-row");
    await p.locator(".mp-more").tap(); await settle(p, 500);
    const i = await p.evaluate(() => { const rows = [...document.querySelectorAll("a.nw-row")]; for (let k = 40; k < rows.length; k++) if (rows[k].querySelector(".nw-tk button")) return k; return -1; });
    const row = p.locator("a.nw-row").nth(i); await row.scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -150)); await settle(p, 300);
    // the headline by its place in the list (the stand-in's titles repeat), and its title
    const state = () => p.evaluate((i) => { const r = document.querySelectorAll("a.nw-row")[i]; return { rows: document.querySelectorAll("a.nw-row").length, more: document.querySelector(".mp-more")?.textContent ?? null, title: r?.querySelector(".nw-title")?.textContent ?? null, top: r ? Math.round(r.getBoundingClientRect().top) : null, y: Math.round(scrollY) }; }, i);
    const before = await state();
    await row.locator(".nw-tk button").first().tap(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); const page = await where(p);
    await p.locator(".mp-head .mp-back").tap(); await p.waitForSelector("a.nw-row", { timeout: 8000 }).catch(() => undefined); await settle(p, 1500); const after = await state(), hash = await p.evaluate(() => location.hash);
    ck(`iPhone SE, NEWS after "Show 30 more": headline ${i + 1}'s company (${page.hash}) and its "‹ Back": ${after.rows} headlines drawn (${before.rows} before), "${after.more}", the headline at ${after.top} px (${before.top} before)`, i >= 40 && page.hash.startsWith("#asset/") && hash === "#news" && after.rows === before.rows && before.rows === 60 && after.more === before.more && after.title === before.title && near(after.top, before.top) && before.top > 0 && before.top < 667 && !errs.length, { i, before, after, page, hash, errs });
    await ctx.close(); }
  // NEWS's picks: Macro's with the page's own Back, then a fresh visit from the bar; Results' with the browser's Back
  { const { ctx, p, errs } = await opened(b, devices["iPhone 13"], "#news", ".nw-row");
    await p.locator('select[aria-label="Impact"]').selectOption("all"); await settle(p, 200);
    await p.locator('select[aria-label="Countries"]').selectOption("all"); await settle(p, 200);
    const ccy = await p.locator('select[aria-label="Currency"]').evaluate((s) => [...s.options].map((o) => o.value).find((v) => v !== "All"));
    await p.locator('select[aria-label="Currency"]').selectOption(ccy); await settle(p, 200);
    await p.locator('select[aria-label="Category"]').selectOption("US Equities"); await p.waitForSelector(".nw-row .nw-tk button"); await settle(p, 500);
    const before = await picks(p);
    await p.locator(".nw-row .nw-tk button").first().tap(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); const page = await where(p);
    await p.locator(".mp-head .mp-back").tap(); await p.waitForSelector(".nw-row", { timeout: 8000 }).catch(() => undefined); await settle(p, 900); const after = await picks(p);
    await p.locator('#pnav a[href="#market"]').tap(); await settle(p, 500); await p.locator('#pnav a[href="#news"]').tap(); await p.waitForSelector(".nw-row"); await settle(p, 600);
    const anew = await picks(p), rows = await p.locator("a.nw-row").count();
    ck(`iPhone 13, NEWS's Macro picks and Category (${Object.values(before).join(", ")}), a headline's company (${page.hash}) and its "‹ Back": the same picks (${Object.values(after).join(", ")}); NEWS opened again from the bar starts anew (${Object.values(anew).join(", ")}, ${rows} headlines)`,
      page.hash.startsWith("#asset/") && JSON.stringify(after) === JSON.stringify(before) && before.Impact === "all" && before.Countries === "all" && before.Currency === ccy && before.Category === "US Equities"
      && anew.Type === "macro" && anew.Impact === "high" && anew.Countries === "major" && anew.Currency === "All" && anew.Category === "All" && rows === 30 && !errs.length, { before, after, anew, rows, page, errs });
    await p.locator('select[aria-label="Type"]').selectOption("earnings"); await p.waitForSelector(".ev-row.tap"); await settle(p, 300);
    await p.locator('select[aria-label="Region"]').selectOption("US"); await settle(p, 200);
    await p.locator('select[aria-label="Mkt cap"]').selectOption("all"); await settle(p, 200);
    await p.locator('select[aria-label="Category"]').selectOption("Commodities"); await settle(p, 500);
    const before2 = await picks(p), co = p.locator(".ev-row.tap").first(), name = await co.locator(".ev-n").textContent();
    await co.click({ position: { x: 60, y: 12 } }); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); const page2 = await where(p);
    await p.goBack(); await p.waitForSelector(".mp-picks", { timeout: 8000 }).catch(() => undefined); await settle(p, 900); const after2 = await picks(p), hash2 = await p.evaluate(() => location.hash);
    ck(`iPhone 13, NEWS's Results calendar with Region, Mkt cap and Category picked (${Object.values(before2).join(", ")}), a company of it (${name}, ${page2.hash}) and the browser's Back: the same picks (${Object.values(after2).join(", ")})`,
      page2.hash.startsWith("#asset/") && hash2 === "#news" && JSON.stringify(after2) === JSON.stringify(before2) && before2.Type === "earnings" && before2.Region === "US" && before2["Mkt cap"] === "all" && before2.Category === "Commodities" && !errs.length, { before2, after2, page2, hash2, errs });
    await ctx.close(); }
  // EQUITIES: the page's PERIOD and σ window, a driver opened, the screener sorted and thirty more lines, a line far down
  { const { ctx, p, errs } = await opened(b, devices["iPhone 13"], "#equities/nk225", ".mp-row.tap");
    const scr = p.locator(".mp-sec", { has: p.locator("h2 > span", { hasText: /^Screener$/ }) }), drv = p.locator(".mp-sec", { has: p.locator("h2 > span", { hasText: /^Drivers$/ }) });
    await p.locator('select[aria-label="Period"]').first().selectOption("1M"); await settle(p, 300);
    await p.locator('select[aria-label="σ window"]').first().selectOption("m36"); await settle(p, 300);
    await drv.locator("button.mp-row.inst").nth(1).tap(); await settle(p, 500);
    await scr.locator('select[aria-label="Sort by"]').selectOption("pct1m"); await settle(p, 200);
    await scr.locator('select[aria-label="Order"]').selectOption("a"); await settle(p, 300);
    await scr.locator(".mp-more").tap(); await settle(p, 500);
    const state = (t) => p.evaluate(([t]) => { const sec = [...document.querySelectorAll(".mp-sec")].find((s) => s.querySelector("h2 > span")?.textContent === "Screener"), dr = [...document.querySelectorAll(".mp-sec")].find((s) => s.querySelector("h2 > span")?.textContent === "Drivers");
      const r = sec ? [...sec.querySelectorAll(".mp-row.tap")].find((e) => e.title === t) : null;
      return { rows: sec ? sec.querySelectorAll(".mp-row.tap").length : 0, more: sec?.querySelector(".mp-more")?.textContent ?? null, top: r ? Math.round(r.getBoundingClientRect().top) : null, open: dr?.querySelector(".mp-item.open .mp-nm .n")?.textContent ?? null, y: Math.round(scrollY) }; }, [t]);
    const row = scr.locator(".mp-row.tap").nth(44), title = await row.getAttribute("title");
    await row.scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -200)); await settle(p, 300);
    const before = { ...(await state(title)), picks: await picks(p) };
    await row.click(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); const page = await where(p);
    await p.locator(".mp-head .mp-back").tap(); await p.waitForSelector(".mp-row.tap", { timeout: 8000 }).catch(() => undefined); await settle(p, 1500);
    const after = { ...(await state(title)), picks: await picks(p) }, hash = await p.evaluate(() => location.hash);
    ck(`iPhone 13, EQUITIES (NIKKEI 225) at PERIOD 1M and σ window 36M, the driver ${before.open} open, the screener by 1M % low to high with 30 more lines: line 45 (${title}, ${page.hash}) and its "‹ Back": ${after.rows} lines (${before.rows} before), the line at ${after.top} px (${before.top} before), ${after.open} open, the picks ${Object.values(after.picks).join(", ")}`,
      hash === "#equities/nk225" && page.hash.startsWith("#asset/") && before.rows === 60 && after.rows === before.rows && after.more === before.more && near(after.top, before.top) && !!before.open && after.open === before.open && JSON.stringify(after.picks) === JSON.stringify(before.picks) && before.picks["Sort by"] === "pct1m" && before.picks.Order === "a" && !errs.length, { before, after, page, hash, errs });
    // the screener's search, sector and a toggle, and the browser's Back
    await p.evaluate(() => scrollTo(0, 0)); await p.locator('#pnav a[href="#market"]').tap(); await settle(p, 400); await p.locator('#pnav a[href="#equities"]').tap(); await p.waitForSelector(".mp-row.tap"); await settle(p, 600);
    const anew = { ...(await picks(p)), rows: await scr.locator(".mp-row.tap").count() };
    const sectors = await scr.locator('select[aria-label="Sector"]').evaluate((s) => [...s.options].map((o) => o.value));
    await scr.locator('select[aria-label="Sector"]').selectOption(sectors[1]); await settle(p, 200);
    await scr.locator("button.mp-tog", { hasText: "Above 200D" }).tap(); await settle(p, 400);
    const word = ((await scr.locator(".mp-row.tap").first().getAttribute("title")) ?? "").split(" ")[0];   // a word of a name the list holds
    await scr.locator("input.mp-find").fill(word); await settle(p, 300);
    const filt = () => p.evaluate(() => { const sec = [...document.querySelectorAll(".mp-sec")].find((s) => s.querySelector("h2 > span")?.textContent === "Screener"); return { q: sec?.querySelector("input.mp-find")?.value ?? null, on: [...(sec?.querySelectorAll("button.mp-tog[aria-pressed=true]") ?? [])].map((x) => x.textContent), rows: sec ? sec.querySelectorAll(".mp-row.tap").length : 0, note: sec?.querySelector(".mp-note")?.textContent ?? null }; });
    const f0 = { ...(await filt()), picks: await picks(p) };
    await scr.locator(".mp-row.tap").first().click(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); const page2 = await where(p);
    await p.goBack(); await p.waitForSelector(".mp-picks", { timeout: 8000 }).catch(() => undefined); await settle(p, 1000); const f1 = { ...(await filt()), picks: await picks(p) };
    ck(`iPhone 13, EQUITIES opened again from the bar starts anew (${anew["Sort by"]}, ${anew.Order}, ${anew.rows} lines); the screener's search "${word}", Sector ${sectors[1]} and Above 200D (${f0.note}), a line (${page2.hash}) and the browser's Back: the same search, picks and toggle (${f1.note})`,
      anew["Sort by"] === "pct1d" && anew.Order === "d" && anew.Period === "12M" && anew.rows === 30 && f0.q === word && !!word && f0.on.join() === "Above 200D" && f0.rows > 0 && page2.hash.startsWith("#asset/") && JSON.stringify(f1) === JSON.stringify(f0) && !errs.length, { anew, f0, f1, page2, errs });
    await ctx.close(); }
  // EQUITIES: what the Index pick carries to another index (the picks stay as they were, the view stays drawn) is that
  // index's to keep, and so is what Back to the first index shows (where only what is picked on an index itself is
  // kept, TOPIX comes back from a name's page at 12M in its first order, and NIKKEI 225 in the order picked there
  // before, not the one on the screen)
  { const { ctx, p, errs } = await opened(b, devices["iPhone 13"], "#equities/nk225", ".mp-row.tap");
    const scr = p.locator(".mp-sec", { has: p.locator("h2 > span", { hasText: /^Screener$/ }) });
    const line = async (k) => { const r = scr.locator(".mp-row.tap").nth(k); await r.scrollIntoViewIfNeeded(); await r.click(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); const w = await where(p); await p.locator(".mp-head .mp-back").tap(); await p.waitForSelector(".mp-row.tap", { timeout: 8000 }).catch(() => undefined); await settle(p, 1200); return w; };
    await p.locator('select[aria-label="Period"]').first().selectOption("1M"); await settle(p, 300);
    await scr.locator('select[aria-label="Sort by"]').selectOption("pct1m"); await settle(p, 200);
    await scr.locator('select[aria-label="Order"]').selectOption("a"); await settle(p, 300);
    await p.locator('select[aria-label="Index"]').selectOption("topix"); await p.waitForFunction(() => location.hash === "#equities/topix"); await p.waitForSelector(".mp-row.tap"); await settle(p, 700);
    const carried = await picks(p), page = await line(3), back = await picks(p), hash = await p.evaluate(() => location.hash);
    ck(`iPhone 13, EQUITIES: PERIOD 1M and the screener by 1M % low to high on NIKKEI 225, carried to TOPIX by the Index pick (${carried.Index}: ${carried.Period}, ${carried["Sort by"]}, ${carried.Order}); a line (${page.hash}) and its "‹ Back": TOPIX as it was left (${back.Index}: ${back.Period}, ${back["Sort by"]}, ${back.Order})`,
      carried.Index === "topix" && carried.Period === "1M" && carried["Sort by"] === "pct1m" && carried.Order === "a" && page.hash.startsWith("#asset/") && hash === "#equities/topix" && JSON.stringify(back) === JSON.stringify(carried) && !errs.length, { carried, back, page, hash, errs });
    await scr.locator('select[aria-label="Sort by"]').selectOption("pct3m"); await settle(p, 300);
    await p.goBack(); await p.waitForFunction(() => location.hash === "#equities/nk225"); await p.waitForSelector(".mp-row.tap"); await settle(p, 900);
    const shown = await picks(p), page2 = await line(5), back2 = await picks(p), hash2 = await p.evaluate(() => location.hash);
    ck(`iPhone 13, EQUITIES: TOPIX sorted by 3M %, then the browser's Back to NIKKEI 225, which shows the picks as they stood (${shown.Index}: ${shown.Period}, ${shown["Sort by"]}, ${shown.Order}); a line (${page2.hash}) and its "‹ Back": the same (${back2.Index}: ${back2.Period}, ${back2["Sort by"]}, ${back2.Order})`,
      shown.Index === "nk225" && shown["Sort by"] === "pct3m" && page2.hash.startsWith("#asset/") && hash2 === "#equities/nk225" && JSON.stringify(back2) === JSON.stringify(shown) && !errs.length, { shown, back2, page2, hash2, errs });
    await ctx.close(); }
  // EQUITIES (PHONE-1's review): a screener Sector NIKKEI 225 has and TOPIX has not, carried to TOPIX by the Index pick,
  // filtered out every row under a pick reading that sector, which All could not clear, and kept with TOPIX's entry it
  // stayed so after a line and "‹ Back"; the pick now reads All there, and the rows are TOPIX's
  { const { ctx, p, errs } = await opened(b, devices["iPhone 13"], "#equities/nk225", ".mp-row.tap");
    const scr = p.locator(".mp-sec", { has: p.locator("h2 > span", { hasText: /^Screener$/ }) });
    const sel = scr.locator('select[aria-label="Sector"]'), opts = () => sel.evaluate((e) => [...e.options].map((o) => o.value));
    const to = async (ix) => { await p.locator('select[aria-label="Index"]').selectOption(ix); await p.waitForFunction((ix) => location.hash === `#equities/${ix}`, ix); await p.waitForSelector(".mp-row.tap"); await settle(p, 700); };
    const look = () => scr.evaluate((sc) => { const l = [...sc.querySelectorAll("label.pick")].find((x) => x.querySelector('select[aria-label="Sector"]')); return { shown: l?.querySelector(".val")?.textContent ?? null, rows: sc.querySelectorAll(".mp-row.tap").length, note: sc.querySelector(".mp-note.first")?.textContent.replace(/\s+/g, " ").trim() ?? null }; });
    const nk = await opts(); await to("topix"); const tp = await opts(); await to("nk225");
    const only = nk.find((x) => x !== "All" && !tp.includes(x)) ?? null;
    if (only) await sel.selectOption(only); await settle(p, 300); const onNk = await look();
    await to("topix"); const carried = await look();
    const r = scr.locator(".mp-row.tap").first(); let page = null;
    if (carried.rows) { await r.scrollIntoViewIfNeeded(); await r.click(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); page = (await where(p)).hash; await p.locator(".mp-head .mp-back").tap(); await p.waitForSelector(".mp-row.tap", { timeout: 8000 }).catch(() => undefined); await settle(p, 900); }
    const back = await look();
    // (its re-check: kept under the pick's All, the sector came back on NIKKEI 225 by the Index pick)
    await to("nk225"); const home = await look();
    ck(`iPhone 13, EQUITIES: the screener's Sector ${only ?? "(none of NIKKEI 225's alone)"} on NIKKEI 225 (${onNk.note}), carried to TOPIX, which has none: the pick reads ${carried.shown}, ${carried.note}; a line (${page}) and its "‹ Back": ${back.shown}, ${back.note}; the Index pick back to NIKKEI 225: ${home.shown}, ${home.note}`,
      !!only && onNk.shown === only && carried.shown === "All" && carried.rows > 0 && !!page && back.shown === "All" && back.rows > 0 && home.shown === "All" && /^225 of 225 names/.test(home.note ?? "") && !errs.length, { only, onNk, carried, back, home, page, errs });
    await ctx.close(); }
  // NEWS in the Home Screen app's frame (PHONE-1's second closing check): a jump back of two entries within the same
  // address dropped the place of the entry left (it came back at its top) and kept the landed one's older place (it came
  // back where a list no longer drawn had stood); each now comes back where it was left
  { const ctx = await b.newContext({ ...devices["iPhone 13"] });
    await ctx.addInitScript((now) => { try { localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_mock_now", now); } catch {}
      Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
      const mm = window.matchMedia.bind(window); window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; }; }, NOW);   // (as phone-frame.cjs's: a real query's own methods throw on another object)
    const p = await ctx.newPage(), errs = watchErrors(p);
    await p.goto(MOCK + "#news", { waitUntil: "networkidle" }); await p.waitForSelector("a.nw-row"); await settle(p, 500);
    const framed = await p.evaluate(() => document.documentElement.classList.contains("pframe") && !!document.getElementById("pscroll"));
    const y = () => p.evaluate(() => Math.round(document.getElementById("pscroll")?.scrollTop ?? -1));
    const to = (v) => p.evaluate((v) => { const s = document.getElementById("pscroll"); if (s) s.scrollTop = v; }, v);
    const go = async (n) => { await p.evaluate((n) => history.go(n), n); await settle(p, 1800); };
    await p.locator('select[aria-label="Category"]').selectOption("US Equities"); await p.waitForSelector(".nw-row .nw-tk button"); await settle(p, 500);
    const r = p.locator(".nw-row .nw-tk button").last(); await r.scrollIntoViewIfNeeded(); await settle(p, 300); await r.tap(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500);
    await p.locator('#pnav a[href="#news"]').tap(); await p.waitForSelector("a.nw-row"); await settle(p, 500); await p.locator(".mp-more").tap(); await settle(p, 600);
    await to(2600); await settle(p, 400); const leftE3 = await y();
    // (a) back two entries to the first NEWS (the frame stays: the same address), then forward through the company's
    // page to the second: it comes back where it was left
    await go(-2); const onE1 = { y: await y(), hash: await p.evaluate(() => location.hash) };
    await go(1); await go(1); const backE3 = await y();
    // (b) back two again, the first NEWS scrolled and left by a jump of two entries forward, then back through the
    // company's page to it: where it was left, not where it stood before
    await go(-2); await to(1200); await settle(p, 400); const leftE1 = await y();
    await go(2); await go(-1); await go(-1); const backE1 = await y();
    const near2 = (a, b) => a != null && b != null && Math.abs(a - b) <= 4;
    ck(`iPhone 13 in the Home Screen app's frame (${framed}): NEWS at US Equities, a company, the bar's NEWS with 30 more left at ${leftE3} px, back two entries (${onE1.hash}, the frame at ${onE1.y}), then forward by the company's page: ${backE3} px; the first NEWS left at ${leftE1} px by a jump of two entries, then back by the company's page: ${backE1} px`,
      framed && leftE3 > 1000 && onE1.hash === "#news" && near2(backE3, leftE3) && near2(backE1, leftE1) && !errs.length, { framed, leftE3, onE1, backE3, leftE1, backE1, errs });
    await ctx.close(); }
  // the same in the frame on the stand-in server, the jump made while a hold still waits for NEWS's list (answered 3 s
  // late): the entry left kept where the page had got to, short of its place (PHONE-1's third closing check)
  { const ctx = await b.newContext({ ...devices["iPhone 13"] });
    await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); } catch {}
      Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
      const mm = window.matchMedia.bind(window); window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; }; });
    const p = await ctx.newPage(), errs = watchErrors(p); await routes(p);
    let late = 0; await p.route(/fakeapi\?.*action=news/, async (r) => { if (late) await new Promise((ok) => setTimeout(ok, late)); await r.fallback(); });
    await p.goto(STANDIN + "#news", { waitUntil: "networkidle" }); await p.waitForSelector("a.nw-row"); await settle(p, 600);
    const framed = await p.evaluate(() => document.documentElement.classList.contains("pframe"));
    const y = () => p.evaluate(() => Math.round(document.getElementById("pscroll")?.scrollTop ?? -1));
    const go = async (n, ms = 1800) => { await p.evaluate((n) => history.go(n), n); await settle(p, ms); };
    const btn = p.locator(".nw-row .nw-tk button").first(); await btn.scrollIntoViewIfNeeded(); await settle(p, 300); await btn.tap(); await settle(p, 800);
    await p.locator('#pnav a[href="#news"]').tap(); await p.waitForSelector("a.nw-row"); await settle(p, 600); await p.locator(".mp-more").tap(); await settle(p, 600);
    await p.evaluate(() => { document.getElementById("pscroll").scrollTop = 1500; }); await settle(p, 400); const leftE3 = await y();
    await go(-2); await go(1);
    late = 3000;
    await p.evaluate(() => { addEventListener("hashchange", () => setTimeout(() => history.go(-2), 300), { once: true }); history.go(1); });
    await settle(p, 500); const mid = await y(); await settle(p, 5000); late = 0;
    await go(1); await go(1); const backE3 = await y();
    ck(`iPhone 13 in the frame (${framed}), the stand-in server: the second NEWS left at ${leftE3} px; back to it by the company's page while NEWS's answer came 3 s late (its list drawn from the device's copy after 1.5 s), and back two entries before the list came (the page at ${mid} px); forward again by the company's page: ${backE3} px`,
      framed && leftE3 > 1000 && mid < leftE3 - 100 && Math.abs(backE3 - leftE3) <= 4 && !errs.length, { framed, leftE3, mid, backE3, errs });
    await ctx.close(); }
  // the same hold left by a change of address (FOLLOW-1, 23 Dec 2026; the related case of PHONE-1's third closing check,
  // on main too): a Back to the company's page, or the bar's MARKETS clicked with no touch before it (as a screen reader
  // or a script clicks; a touch ends the hold first), stored the place the page had got to, short of the hold's, and NEWS
  // came back there; now the hold's place. And a new entry made in the hold (a name's address set, as a script or a
  // screen reader opens one), then Back: nothing checked it (FOLLOW-1's review)
  for (const how of ["back", "bar", "new"]) {
    const ctx = await b.newContext({ ...devices["iPhone 13"] });
    await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); } catch {}
      Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
      const mm = window.matchMedia.bind(window); window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; }; });
    const p = await ctx.newPage(), errs = watchErrors(p); await routes(p);
    let late = 0; await p.route(/fakeapi\?.*action=news/, async (r) => { if (late) await new Promise((ok) => setTimeout(ok, late)); await r.fallback(); });
    await p.goto(STANDIN + "#news", { waitUntil: "networkidle" }); await p.waitForSelector("a.nw-row"); await settle(p, 600);
    const framed = await p.evaluate(() => document.documentElement.classList.contains("pframe"));
    const y = () => p.evaluate(() => Math.round(document.getElementById("pscroll")?.scrollTop ?? -1));
    const go = async (n, ms = 1800) => { await p.evaluate((n) => history.go(n), n); await settle(p, ms); };
    const btn = p.locator(".nw-row .nw-tk button").first(); await btn.scrollIntoViewIfNeeded(); await settle(p, 300); await btn.tap(); await settle(p, 800);
    await p.locator('#pnav a[href="#news"]').tap(); await p.waitForSelector("a.nw-row"); await settle(p, 600); await p.locator(".mp-more").tap(); await settle(p, 600);
    await p.evaluate(() => { document.getElementById("pscroll").scrollTop = 1500; }); await settle(p, 400); const leftE3 = await y();
    await go(-2); await go(1); const page = await p.evaluate(() => location.hash);
    late = 3000;
    // forward to the second NEWS, its answer 3 s late, and 300 ms on, the list not yet come, left by the way checked
    await p.evaluate((how) => { addEventListener("hashchange", () => setTimeout(() => { window.__mid = Math.round(document.getElementById("pscroll").scrollTop);
      if (how === "back") history.go(-1); else if (how === "bar") document.querySelector('#pnav a[href="#market"]').click(); else location.hash = "#asset/7203.T"; }, 300), { once: true }); history.go(1); }, how);
    await settle(p, 500); const away = await p.evaluate(() => location.hash), mid = await p.evaluate(() => window.__mid); await settle(p, 5000); late = 0;
    await go(how === "back" ? 1 : -1); const back = await y(), hash = await p.evaluate(() => location.hash);
    const left = how === "back" ? page : how === "bar" ? "#market" : "#asset/7203.T";
    ck(`iPhone 13 in the frame (${framed}), the stand-in server: the second NEWS left at ${leftE3} px, forward to it while NEWS's answer came 3 s late, and ${how === "back" ? "Back to the company's page" : how === "bar" ? "the bar's MARKETS clicked with no touch" : "a name's address set (a new entry)"} before the list came (the page at ${mid} px; ${away}); ${how === "back" ? "forward" : "Back"} to NEWS again (${hash}): ${back} px`,
      framed && leftE3 > 1000 && mid < leftE3 - 100 && /^#asset\//.test(page) && away === left && hash === "#news" && Math.abs(back - leftE3) <= 4 && !errs.length, { framed, leftE3, mid, away, hash, back, errs });
    await ctx.close(); }
  // WATCHLIST: PERIOD 3M, a name and the page's own Back
  { const { ctx, p, errs } = await opened(b, devices["iPhone SE (3rd gen)"], "#watch", ".mp-row.tap");
    await p.locator('select[aria-label="Period"]').selectOption("pct3m"); await settle(p, 500);
    const lines = () => p.evaluate(() => [...document.querySelectorAll(".mp-sec .mp-row.tap")].slice(0, 4).map((r) => (r.querySelector(".mp-chg")?.textContent ?? "").trim()));
    const before = { k: (await picks(p)).Period, lines: await lines() };
    await p.locator(".mp-sec .mp-row.tap").nth(2).click(); await p.waitForSelector(".mp-doc h1"); await settle(p, 500); const page = await where(p);
    await p.locator(".mp-head .mp-back").tap(); await p.waitForSelector(".mp-sec .mp-row.tap", { timeout: 8000 }).catch(() => undefined); await settle(p, 1200);
    const after = { k: (await picks(p)).Period, lines: await lines() };
    await p.evaluate(() => scrollTo(0, 0)); await p.locator('#pnav a[href="#market"]').tap(); await settle(p, 400); await p.locator('#pnav a[href="#watch"]').tap(); await p.waitForSelector(".mp-sec .mp-row.tap"); await settle(p, 600);
    const anew = (await picks(p)).Period;
    ck(`iPhone SE, WATCHLIST at PERIOD 3M (${before.lines.join(" | ")}), a name (${page.hash}) and its "‹ Back": PERIOD ${after.k}, each line's 3M (${after.lines.join(" | ")}); WATCHLIST opened again from the bar starts anew (${anew})`, before.k === "pct3m" && page.hash.startsWith("#asset/") && after.k === "pct3m" && JSON.stringify(after.lines) === JSON.stringify(before.lines) && before.lines.every((l) => /3M/.test(l)) && anew === "pct1d" && !errs.length, { before, after, anew, page, errs });
    await ctx.close(); }

  console.log("\n[3] 44 x 44 px to the finger on a phone: the menu's chips, Help's CLOSE, a RESEARCH piece's sources; a computer's as they were");
  // `mid`: how far the middle of the letters stands from the middle of the box, in px (a box made taller below its
  // letters, not around them, puts them off its middle)
  const size = (p, sels) => p.evaluate((sels) => sels.map((s) => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return { s, none: true }; const r = e.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(e); const q = t.getBoundingClientRect(); return { s, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, mid: Math.round(((q.top + q.bottom) / 2 - (r.top + r.bottom) / 2) * 10) / 10 }; }), sels);
  const midOk = (x) => Math.abs(x.mid) <= 1.3;
  // (and each one's width as its letters, padding and border make it, or its min-width: a width declared outside the
  // phone's scope passed the rules alone: PHONE-1's final check)
  // (the rules' px are the box's own, unzoomed; its width is drawn under the zoom of it and every box it is in, 0.96 on a
  // computer's header: they are compared at that zoom: its closing check)
  const rules = (p, sels) => p.evaluate((sels) => sels.map((s) => { const e = document.querySelector(s); if (!e) return null; let z = 1; for (let n = e; n; n = n.parentElement) z *= parseFloat(getComputedStyle(n).zoom) || 1;
    const c = getComputedStyle(e), px = (v) => (parseFloat(v) || 0) * z;
    const t = document.createRange(); t.selectNodeContents(e); const tw = t.getBoundingClientRect().width, w = e.getBoundingClientRect().width;
    const edges = px(c.paddingLeft) + px(c.paddingRight) + px(c.borderLeftWidth) + px(c.borderRightWidth), nat = c.boxSizing === "border-box" ? Math.max(px(c.minWidth), tw + edges) : Math.max(px(c.minWidth), tw) + edges;
    return { minW: c.minWidth, minH: c.minHeight, pad: c.padding, lh: c.lineHeight, fs: c.fontSize, ls: c.letterSpacing, fw: c.fontWeight, bw: `${c.borderLeftWidth} ${c.borderRightWidth}`, byLetters: Math.abs(w - nat) <= 0.6, gap: Math.round((w - nat) * 100) / 100, w: Math.round(w * 10) / 10, nat: Math.round(nat * 10) / 10 }; }), sels);
  const CHIPS = ["#nxt", "#hlth", "#help-ctl", "#ntf-ctl", "#a2hs", "#pv2-off", "#userchip"];
  const srcLinks = (p) => p.evaluate(() => [...document.querySelectorAll(".mp-doc div.src li a, #grid div.src li a")].map((a) => { const r = a.getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; }));
  const big = (x) => !x.none && x.w >= 43.9 && x.h >= 43.9;
  // a computer at 1440 x 900: the header's chips, Help's CLOSE and a piece's sources, small as they were (none 30 px tall)
  const pc = {};
  { const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); await ctx.addInitScript((now) => { try { localStorage.setItem("om_mock_now", now); } catch {} }, NOW);
    const p = await ctx.newPage(); await p.goto(MOCK + "#market", { waitUntil: "networkidle" }); await p.waitForSelector("table.mkt");
    pc.chips = await size(p, ["#nxt", "#hlth", "#help-ctl", "#userchip"]); pc.chipRules = await rules(p, ["#nxt", "#hlth", "#help-ctl", "#userchip"]);
    await p.click("#help-ctl"); await p.waitForSelector(".helpwrap"); pc.close = (await size(p, [".helphead .chip-sm"]))[0]; pc.closeRule = (await rules(p, [".helphead .chip-sm"]))[0];
    await p.goto(MOCK + "#research/report:1", { waitUntil: "networkidle" }); await p.waitForSelector("div.src li a"); pc.src = await srcLinks(p); pc.srcRule = (await rules(p, ["div.src li a"]))[0];
    await ctx.close(); }
  // (a computer's boxes as main draws them: each one's height and the rules that size it, which no machine's letters
  // change, and each one's width as its letters, padding, border and min-width make it (rules, above): the letters'
  // widths differ between the two placements, a px or more either way, so no width is pinned. A rule widened outside the phone's scope moved the
  // header's chips and passed "none 30 px tall": PHONE-1's review and its final check)
  const PC_WAS = {
    chips: [[19.3, "46px", "auto", "1px 8px", "16px", "10px", "0.5px", "400", "1.04167px 1.04167px"], [19.3, "auto", "auto", "1px 8px", "16px", "10px", "0.5px", "600", "1.04167px 1.04167px"],
      [19.3, "18px", "auto", "1px 8px", "16px", "10px", "0.5px", "700", "1.04167px 1.04167px"], [24.4, "auto", "auto", "3px 10px", "17.4px", "12px", "normal", "400", "1.04167px 1.04167px"]],
    close: [19.3, "auto", "auto", "1px 8px", "16px", "10px", "0.5px", "400", "1.04167px 1.04167px"], src: [13, "0px", "0px", "0px", "16.8px", "10.5px", "normal", "400", "0px 0px"] };
  const was = (x, r, [h, ...want]) => !!x && !x.none && !!r && Math.abs(x.h - h) <= 0.6 && r.byLetters && JSON.stringify([r.minW, r.minH, r.pad, r.lh, r.fs, r.ls, r.fw, r.bw]) === JSON.stringify(want);
  const pcSmall = pc.chips.length === 4 && pc.chips.every((x, i) => was(x, pc.chipRules[i], PC_WAS.chips[i])) && was(pc.close, pc.closeRule, PC_WAS.close) && pc.src.length > 0 && pc.src.every((x) => was(x, pc.srcRule, PC_WAS.src));
  console.log(`  (a computer's: ${pc.chips.map((x, i) => `${x.s} ${x.w} x ${x.h} ${JSON.stringify(pc.chipRules[i])}`).join(", ")}; CLOSE ${pc.close.w} x ${pc.close.h} ${JSON.stringify(pc.closeRule)}; sources ${[...new Set(pc.src.map((x) => x.h))].join(", ")} px tall ${JSON.stringify(pc.srcRule)})`);
  for (const [label, dev] of PHONES) {
    const { ctx, p, errs } = await opened(b, dev, "#market", ".mp-row");
    await p.locator("#pv2-btns button[aria-expanded]").tap(); await settle(p, 400);
    const chips = await size(p, CHIPS);
    ck(`${label}, the menu: each chip 44 x 44 px or more, its letters in its middle (${chips.map((x) => `${x.s} ${x.none ? "none" : `${x.w} x ${x.h}, ${x.mid}`}`).join(", ")}); a computer's header chips as they were (${pc.chips.map((x) => x.h).join(", ")} px tall)`, chips.every(big) && chips.every(midOk) && pcSmall && !errs.length, { chips, pc, errs });
    await p.locator("#help-ctl").tap(); await p.waitForSelector(".helpwrap"); await settle(p, 300);
    const close = (await size(p, [".helphead .chip-sm"]))[0];
    ck(`${label}, Help's CLOSE ${close.w} x ${close.h} px, its letters ${close.mid} px from its middle; a computer's ${pc.close.w} x ${pc.close.h}, as it was`, big(close) && midOk(close) && pcSmall && !errs.length, { close, pc, errs });
    await p.goto(MOCK + "#research/report:1", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-doc div.src li a"); await settle(p, 400);
    const links = await srcLinks(p);
    // a title of one line (the stand-in's are all of two at a phone's width): the first one cut short, measured at once
    const one = await p.evaluate(() => { const a = document.querySelector(".mp-doc div.src li a"); a.textContent = "Source 1"; const r = a.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(a); const q = t.getBoundingClientRect(); return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, lines: Math.round(q.height / 18), mid: Math.round(((q.top + q.bottom) / 2 - (r.top + r.bottom) / 2) * 10) / 10 }; });
    ck(`${label}, RESEARCH › a piece's ${links.length} sources: each 44 px or more to the finger (${[...new Set(links.map((x) => `${x.w} x ${x.h}`))].join(", ")}), one with a title of one line too (${one.w} x ${one.h}, its letters ${one.mid} px from its middle); a computer's as they were (${[...new Set(pc.src.map((x) => x.h))].join(", ")} px tall)`, links.length > 0 && links.every(big) && big(one) && one.lines === 1 && midOk(one) && pcSmall && !errs.length, { links: links.slice(0, 4), one, pc, errs });
    await ctx.close();
  }

  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})();
