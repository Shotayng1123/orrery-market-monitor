// The phone layout: RATES & FX, WATCHLIST and the stock page.
// Run from web/:  node e2e/run.cjs phone-rates-watchlist-stock   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { routes } = require("./harness.cjs"); const { watchRoutes, state } = require("./watchdata.cjs");
const MOCK = "http://localhost:5179/orrery-market-monitor/", FAKE = "http://localhost:5181/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const pick = (p, label) => p.locator(".pick", { has: p.locator(`.lbl:text-is("${label}")`) });
const sec = (p, startsWith) => p.locator(".mp-sec", { has: p.locator(`h2 > span:first-child:text-matches("^${startsWith}")`) });
const secs = (p) => p.evaluate(() => [...document.querySelectorAll(".mp-sec > h2 > span:first-child")].map((e) => e.textContent));
// smallest text, smallest tap target and sideways overflow of the phone screen
const measure = async (p, taps) => { await p.evaluate(() => { document.querySelector("#mockbar")?.style.setProperty("display", "none"); window.__tapH = (el) => { el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(), x = r.left + r.width / 2; let n = 0; for (let y = Math.floor(r.top) - 8; y <= Math.ceil(r.bottom) + 8; y++) { const hit = document.elementFromPoint(x, y); if (hit && (hit === el || el.contains(hit))) n++; } return n; }; }); return p.evaluate((sel) => { const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }; const fs = []; const small = [];
  const w = document.createTreeWalker(document.querySelector(".mp"), NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const el = n.parentElement; if (!n.textContent.trim() || !vis(el) || el.closest(".uplot, select, canvas")) continue; const f = parseFloat(getComputedStyle(el).fontSize); fs.push(f); if (f < 11) small.push(`${el.className}:${n.textContent.trim().slice(0, 20)}:${f}`); }
  const hs = [...document.querySelectorAll(sel)].filter(vis).map((e) => ({ h: e.matches(".pick, .mp-tog, .chip-sm") ? window.__tapH(e) : e.getBoundingClientRect().height, c: e.className }));
  const low = hs.filter((x) => x.h < 44).map((x) => `${x.c}:${Math.round(x.h)}`);
  return { minFont: Math.min(...fs), minTap: Math.round(Math.min(...hs.map((x) => x.h))), taps: hs.length, seen: [...new Set([...document.querySelectorAll(".mp .pick, .mp-legacy .chips .chip-sm")].filter(vis).map((e) => Math.round(e.getBoundingClientRect().height)))], overflowX: document.documentElement.scrollWidth - innerWidth, small: small.slice(0, 5), low: low.slice(0, 5) }; }, taps); };
(async () => { const b = await chromium.launch();
  for (const dev of ["iPhone 13", "Pixel 7"]) {
    console.log(`\n[RATES & FX, ${dev}]`);
    { const ctx = await b.newContext({ ...devices[dev] }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      await p.goto(MOCK + "?phone=new#rates", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-sec .mp-row"); await p.waitForTimeout(1500);
      const s0 = await secs(p); ck("four sections in the glossary's words: FX, Rates, Yield curve, Policy rates", s0.join() === "FX,Rates,Yield curve,Policy rates", s0);
      const head = await p.evaluate(() => ({ h1: document.querySelector(".mp-head h1").textContent, lines: Math.round(document.querySelector(".mp-head h1").getBoundingClientRect().height / parseFloat(getComputedStyle(document.querySelector(".mp-head h1")).lineHeight)), nav: document.querySelector("#pnav a.on span")?.textContent }));
      ck("title on one line, the Rates tab lit in the bottom bar", head.lines === 1 && head.nav === "Rates", head);
      const fx = sec(p, "FX"), yl = sec(p, "Rates"); const nfx = await fx.locator(".mp-row").count(), nyl = await yl.locator(".mp-row").count();
      const u0 = await p.evaluate(() => ({ fx: [...document.querySelectorAll(".mp-sec")][0].querySelector(".mp-chg .fig").textContent, y: [...document.querySelectorAll(".mp-sec")][1].querySelector(".mp-chg .fig").textContent, lvl: [...document.querySelectorAll(".mp-sec")][1].querySelector(".mp-px").textContent }));
      ck(`${nfx} pairs with a % change, ${nyl} yields with a change in bp and a level in %`, nfx >= 3 && nyl >= 3 && /%$/.test(u0.fx) && /bp$/.test(u0.y) && /%$/.test(u0.lvl), u0);
      await fx.locator(".mp-row").first().tap(); await p.waitForTimeout(1000);
      const det = await p.evaluate(() => { const it = document.querySelector(".mp-item.open"); return { chart: it.querySelectorAll("canvas").length, cells: it.querySelectorAll(".mp-grid > div").length, cur: it.querySelector(".mp-grid .cur .k")?.textContent, more: it.querySelector(".mp-more")?.textContent }; });
      ck("tap a pair: its chart, six periods, four statistics (1D in σ first, I-6) and the way to its page", det.chart >= 1 && det.cells === 10 && det.cur === "1D" && /page/.test(det.more ?? ""), det);
      await pick(p, "Period").locator("select").selectOption("3M"); await p.waitForTimeout(900);
      const c3 = await p.evaluate(() => ({ cur: document.querySelector(".mp-item.open .mp-grid .cur .k")?.textContent, th: [...document.querySelectorAll(".mp-sec table.mp-t th")].map((t) => t.textContent), stat: [...document.querySelectorAll(".mp-sec .mp-grid.in .k")].map((k) => k.textContent) }));
      ck("Period -> 3M: the lines, the open chart and the curve comparison follow", c3.cur === "3M" && c3.th.join() === "Tenor,Today,3M ago,Change" && c3.stat.includes("2s10s vs 3M ago"), c3);
      await pick(p, "Period").locator("select").selectOption("1D"); await p.waitForTimeout(700);
      const c1 = await p.evaluate(() => [...document.querySelectorAll(".mp-sec table.mp-t th")].map((t) => t.textContent)); ck("Period -> 1D: the curve is compared with one month ago (as on the desktop)", c1[2] === "1M ago", c1);
      const cv = sec(p, "Yield curve"); const opts = await cv.locator(".pick select option").allTextContents();
      ck(`Curve list: ${opts.length} curves, US Treasury first, US T-bills last`, opts.length >= 3 && opts[0] === "US Treasury" && opts[opts.length - 1] === "US T-bills", opts);
      const before = await cv.locator("table.mp-t tbody tr").count(), spreads = await cv.locator(".mp-grid.in > div").count();
      const fit = await p.evaluate(() => { const s = [...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 span").textContent === "Yield curve"); const c = s.querySelector(".mp-card").getBoundingClientRect(), t = s.querySelector("table.mp-t").getBoundingClientRect(), u = s.querySelector(".uplot").getBoundingClientRect(); return { card: Math.round(c.width), table: Math.round(t.width), chart: Math.round(u.width), chartH: Math.round(u.height) }; });
      ck(`curve card: chart ${fit.chart}×${fit.chartH}px, ${spreads} spread figures, ${before} tenors; all inside the card (${fit.card}px)`, before >= 6 && spreads === 3 && fit.table <= fit.card && fit.chart <= fit.card && fit.chartH >= 180, fit);
      await cv.locator(".pick select").selectOption("JP"); await p.waitForTimeout(900);
      ck("Curve -> JGB: the card is redrawn for Japan", (await cv.locator(".pick .val").textContent()) === "JGB" && (await cv.locator("canvas").count()) >= 1 && (await cv.locator("table.mp-t tbody tr").count()) >= 5);
      await cv.locator(".pick select").selectOption("USB"); await p.waitForTimeout(900);
      const bills = await p.evaluate(() => { const s = [...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 span").textContent === "Yield curve"); return { rows: [...s.querySelectorAll("table.mp-t tbody td:first-child")].map((t) => t.textContent), spreads: s.querySelectorAll(".mp-grid.in > div").length }; });
      ck("Curve -> US T-bills: bill tenors only, no 2s10s", bills.rows.length >= 2 && bills.rows.every((t) => /M|W|1Y/.test(t)) && bills.spreads === 0, bills);
      const pol = sec(p, "Policy rates"); const chips = await pol.locator(".chips .chip-sm").count(), banks = await pol.locator(".pl-row").count();
      const fed = await pol.locator(".pl-row").first().evaluate((e) => ({ tag: e.tagName, v: e.querySelector(".v").textContent, n: e.querySelector(".n").textContent, lines: [...e.querySelectorAll(".s")].map((s) => s.textContent), wraps: [...e.querySelectorAll(".s:not(.src)")].map((s) => Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight))) }));
      ck(`policy rates: chart with ${chips} banks to switch, ${banks} banks listed; the Fed as a range that links to its source`, chips >= 3 && banks >= 3 && fed.tag === "A" && /^\d\.\d\d–\d\.\d\d%$/.test(fed.v) && /^Fed Federal Reserve/.test(fed.n) && fed.lines.some((l) => /^Source: www\.federalreserve\.gov/.test(l)) && fed.wraps.every((w) => w === 1), fed);
      await pol.locator(".chips .chip-sm").first().tap(); await p.waitForTimeout(500);
      ck("tap a bank chip: its line is hidden (chip no longer lit)", (await pol.locator(".chips .chip-sm.on").count()) === chips - 1);
      await p.evaluate(() => scrollTo(0, 0)); await pick(p, "Go to").locator("select").selectOption("Policy rates"); await p.waitForTimeout(500);
      const j = await p.evaluate(() => { const h = [...document.querySelectorAll(".mp-sec > h2")].find((e) => e.textContent.startsWith("Policy")).getBoundingClientRect().top, hd = document.querySelector(".mp-head").getBoundingClientRect().bottom; return { gap: Math.round(h - hd), y: Math.round(scrollY) }; });
      ck("Go to -> Policy rates: that section sits just under the pinned title", j.y > 600 && j.gap >= 0 && j.gap <= 40, j);
      const m = await measure(p, ".mp-row:not(.fixed):not(.plain), .mp-more, .mp .pick, a.pl-row, .mp-legacy .chip-sm");
      ck(`text ≥ 11px (smallest ${m.minFont}px, chart axes aside), ${m.taps} tap targets ≥ 44px (smallest ${m.minTap}px; drop-downs and bank switches ${m.seen.join("/")}px to the eye), nothing overflows sideways`, m.minFont >= 11 && m.minTap >= 44 && m.seen.join() === "36" && m.overflowX <= 0, m);
      { const chip = pol.locator(".chips .chip-sm").nth(1); await chip.scrollIntoViewIfNeeded(); const bx = await chip.boundingBox(); const n0 = await pol.locator(".chips .chip-sm.on").count(); await p.touchscreen.tap(bx.x + bx.width / 2, bx.y - 3); await p.waitForTimeout(400); const n1 = await pol.locator(".chips .chip-sm.on").count();
        ck("a tap 3px above a bank switch still switches it (the 44px tap area)", n1 === n0 - 1, { n0, n1 }); }
      await p.evaluate(() => scrollTo(0, 0)); await fx.locator(".mp-item.open .mp-more").tap(); await p.waitForTimeout(600); ck("\"Open …'s page\": the stock page opens", p.url().includes("#asset/"), p.url());
      ck("no page errors", errs.length === 0, errs); await ctx.close(); }

    console.log(`\n[STOCK PAGE, ${dev}] (the page itself is checked in e2e/stock-page.cjs)`);
    { const ctx = await b.newContext({ ...devices[dev] }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      await p.goto(MOCK + "#asset/7203.T", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-hero canvas"); await p.waitForTimeout(900);
      const top = await p.evaluate(() => ({ h1: document.querySelector(".mp-doc.asset h1").textContent, meta: [...document.querySelectorAll(".mp-doc.asset .meta span")].map((s) => s.textContent), secs: [...document.querySelectorAll(".mp-sec > h2 > span:first-child")].map((e) => e.textContent), star: !!document.querySelector(".mp-head .star"), panels: document.querySelectorAll("#grid .panel").length, ox: document.documentElement.scrollWidth - innerWidth }));
      ck("a stock opens as the phone page, not the desktop panels: name, symbol · exchange · sector · currency, and its six sections (News since 20 Nov 2026)", top.panels === 0 && top.h1 === "Mock Motor Corp" && top.meta.join("|") === "7203.T|Tokyo|Consumer Discretionary|JPY" && top.secs.join() === "Key data,Performance,News,Big moves,Short interest,Financials" && top.star && top.ox <= 0, top);
      await p.locator(".mp-back").tap(); await p.waitForTimeout(500);
      ck("Back leaves the stock page; no page errors", !p.url().includes("#asset/") && errs.length === 0, { url: p.url(), errs }); await ctx.close(); }
    console.log(`\n[WATCHLIST, ${dev}]`);
    { const ctx = await b.newContext({ ...devices[dev] }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      state.syms = ["7203.T", "NVDA", "6758.T", "^N225", "USDJPY=X", "^TNX"]; await routes(p); await watchRoutes(p);
      await p.goto(FAKE + "?phone=new#watch", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(1000);
      const s0 = await secs(p); ck("five sections: My names, Results ahead, Alerts, Headlines, In research", s0.join("|") === "My names|Results ahead|Alerts on my names|Headlines on my names|In research", s0);
      const my = sec(p, "My names"); const rows = await my.locator(".mp-row").count();
      const r0 = await my.locator(".mp-row").first().evaluate((e) => ({ n: e.querySelector(".n").textContent, st: e.querySelector(".mp-st").textContent, px: e.querySelector(".mp-px").textContent, chg: e.querySelector(".mp-chg .fig").textContent, star: e.querySelector(".star").className, h: Math.round(e.getBoundingClientRect().height) }));
      ck(`my names: ${rows} lines, each with a lit star, the name, symbol · the close it is as of, the last level and the 1D change`, rows === 6 && (await p.locator(".mp-asof").textContent()) === "6 names · times in SGT" && r0.n === "Toyota Motor Corp" && /^7203\.T · close \d{1,2} [A-Z][a-z]{2}$/.test(r0.st) && r0.px === "3,121" && r0.chg === "+1.8%" && /on/.test(r0.star), r0);
      await pick(p, "Period").locator("select").selectOption("pct12m"); await p.waitForTimeout(300);
      ck("Period -> 12M: every line shows the 12-month change", (await my.locator(".mp-row .mp-chg .fig").first().textContent()) === "+17.7%", await my.locator(".mp-row .mp-chg .fig").first().textContent());
      const ea = await p.evaluate(() => { const s = [...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 span").textContent === "Results ahead"); return { days: [...s.querySelectorAll(".ev-day")].map((d) => d.textContent), rows: [...s.querySelectorAll(".ev-row")].map((r) => [r.querySelector(".ev-t").textContent, r.querySelector(".ev-n").textContent].join("|")), text: s.textContent }; });
      // A-30: a results date under the bar of the company's own market's day, its mark where a time was (no time of day)
      // Toyota's date is est. though Yahoo marks it confirmed: a Tokyo company's until JPX's own calendar is read (A-30, S5)
      ck("results ahead: two dates under their day, earliest first, each marked (Toyota's est. until JPX's calendar is read, NVIDIA's as Yahoo marks it), no time of day", ea.rows.length === 2 && ea.days.length === 2 && ea.rows[0] === "est.|Toyota Motor Corp" && ea.rows[1] === "est.|NVIDIA Corporation" && !/\d:\d\d/.test(ea.text), ea);
      const al = sec(p, "Alerts"); const a0 = await al.locator(".nw-row").evaluateAll((es) => es.map((e) => ({ tag: e.tagName, pct: e.querySelector(".nw-meta b")?.textContent ?? null, col: e.querySelector(".nw-meta b") ? getComputedStyle(e.querySelector(".nw-meta b")).color : null })));
      // the stand-in feed carries the server's lengths (40 alerts, 60 headlines: the designer's D-48); the phone shows every alert on these names, and 30 headlines
      const feedS = require("./standin.cjs").S.watch.feed, nA = feedS.alerts.filter((a) => state.syms.includes(a.symbol)).length, nN = feedS.news.filter((n) => n.tickers.some((t) => state.syms.includes(t.s))).length;
      ck(`alerts: all ${nA} on these names, the newest first; the move in red beside the time; an alert with a source is a link`, a0.length === nA && nA > 2 && a0[0].tag === "DIV" && a0[0].pct === "-7.4%" && a0[0].col === "rgb(255, 77, 66)" && a0[1].tag === "A", a0);
      const hl = sec(p, "Headlines"); const h0 = await hl.locator(".nw-row").evaluateAll((es) => ({ n: es.length, t: es[0].querySelector(".nw-title").textContent, tk: es.map((e) => [...e.querySelectorAll(".nw-tk button")].map((b) => b.textContent).join("+")) }));
      ck(`headlines: thirty of the ${nN} on these names, entities decoded, only my own companies as buttons (AMD is not on my list)`, nN > 30 && h0.n === 30 && /tariffs & costs/.test(h0.t) && h0.tk.every((t) => !/AMD/.test(t)) && h0.tk[1] === "NVIDIA", h0);
      const m = await measure(p, ".mp-row.tap, .ev-row.tap, .nw-row, .rs-row, .mp-add .mp-find, .mp-add .mp-act, .mp .pick");
      ck(`text ≥ 11px (smallest ${m.minFont}px), ${m.taps} tap targets ≥ 44px (smallest ${m.minTap}px), nothing overflows sideways`, m.minFont >= 11 && m.minTap >= 44 && m.overflowX <= 0, m);
      await p.evaluate(() => scrollTo(0, 0)); await p.locator(".mp-add .mp-find").fill("zzzz"); await p.locator(".mp-add .mp-act").tap(); await p.waitForTimeout(500);
      ck("add an unknown symbol: the server's refusal is shown, the list is unchanged", /Unknown symbol ZZZZ/.test(await p.locator(".mp-note.warn").textContent().catch(() => "")) && (await my.locator(".mp-row").count()) === 6 && (await p.locator(".mp-add .mp-find").inputValue()) === "zzzz");
      await p.locator(".mp-add .mp-find").fill("aapl"); await p.locator(".mp-add .mp-find").press("Enter"); await p.waitForTimeout(900);
      ck("add \"aapl\" with the keyboard's Enter: sent as AAPL, the line appears, the box clears", p.__sets.at(-1).symbol === "AAPL" && p.__sets.at(-1).on === true && (await my.locator(".mp-row").count()) === 7 && (await p.locator(".mp-add .mp-find").inputValue()) === "" && (await p.locator(".mp-asof").textContent()) === "7 names · times in SGT" && (await p.locator(".mp-note.warn").count()) === 0, p.__sets);
      // adding by part of a name or of a ticker: candidates under the box, one is chosen (Shota, 19 Nov 2026)
      { const find = p.locator(".mp-add .mp-find"), cands = () => p.evaluate(() => [...document.querySelectorAll("#wl-cands .mp-cand")].map((e) => ({ name: e.querySelector(".n")?.textContent ?? "", k: e.querySelector(".k")?.textContent ?? "", a: e.querySelector(".a")?.textContent ?? "", h: Math.round(e.getBoundingClientRect().height), have: e.classList.contains("have"), px: Math.min(...[...e.querySelectorAll(".n, .k, .a")].map((x) => parseFloat(getComputedStyle(x).fontSize))), right: e.getBoundingClientRect().right })));
        const sets0 = p.__sets.length;
        await find.fill("toyo"); await p.waitForSelector("#wl-cands .mp-cand .n"); await p.waitForTimeout(300); let c = await cands();
        const vw = await p.evaluate(() => innerWidth);
        ck("typing part of a name (\"toyo\") lists the names that contain it, each with its symbol and where it is from; one already in the list is marked so", c.map((x) => x.name).join("|") === "Toyota Motor Corp|Toyota Industries Corp|Toyota Tsusho Corp|Toyota Motor Corporation ADR" && /^7203\.T · Tokyo stock · Nikkei 225 · Transportation$/.test(c[0].k) && c[0].have && c[0].a === "In your list" && !c[1].have && c[1].a === "Add" && p.__searches.at(-1) === "toyo", c);
        ck(`each candidate is a full line for the finger (${Math.min(...c.map((x) => x.h))}px, text ${Math.min(...c.map((x) => x.px))}px) and stays inside the screen`, c.every((x) => x.h >= 44 && x.px >= 12 && x.right <= vw + 1) && (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, { vw, c });
        await p.screenshot({ path: `watch-phone-add-${vw}.png` });
        await p.locator(".mp-add .mp-act").tap(); await p.waitForTimeout(400);
        ck("Add with several candidates and none chosen adds nothing: it says to choose one (a name is never added by a guess)", p.__sets.length === sets0 && /Choose one of the names/.test(await p.locator("#wl-msg").textContent()) && (await p.locator("#wl-msg.warn").count()) === 0 && (await find.inputValue()) === "toyo");
        await p.locator("#wl-cands .mp-cand", { hasText: "Toyota Industries" }).tap(); await p.waitForTimeout(900);
        ck("tapping a candidate adds it under its symbol and with its name; the line appears, the box clears, the candidates go, and it says what was added", p.__sets.length === sets0 + 1 && p.__sets.at(-1).symbol === "6201.T" && p.__sets.at(-1).on === true && p.__sets.at(-1).name === "Toyota Industries Corp" && (await my.locator(".mp-row").count()) === 8 && (await find.inputValue()) === "" && (await p.locator("#wl-cands").count()) === 0 && /Added Toyota Industries Corp \(6201\.T\)/.test(await p.locator("#wl-msg").textContent()), p.__sets.at(-1));
        await find.fill("7203"); await p.waitForSelector("#wl-cands .mp-cand .n"); await p.waitForTimeout(300); c = await cands(); const sets1 = p.__sets.length;
        await p.locator("#wl-cands .mp-cand").first().tap(); await p.waitForTimeout(500);
        ck("part of a ticker (\"7203\") finds the name too; tapping one that is already in the list changes nothing and says so", c.length === 1 && c[0].name === "Toyota Motor Corp" && c[0].have && p.__sets.length === sets1 && /already in your list/.test(await p.locator("#wl-msg").textContent()));
        await find.fill("tm"); await p.waitForSelector("#wl-cands .mp-cand .n"); await p.waitForTimeout(300); await find.press("Enter"); await p.waitForTimeout(900);
        ck("a symbol typed in full (\"tm\", any case) is added by Enter even with other candidates showing", p.__sets.at(-1).symbol === "TM" && p.__sets.at(-1).name === "Toyota Motor Corporation ADR" && (await my.locator(".mp-row").count()) === 9 && (await find.inputValue()) === "");
        for (const name of ["Toyota Industries", "Toyota Motor Corporation ADR"]) { await my.locator(".mp-row", { hasText: name }).locator(".star").tap(); await p.waitForTimeout(700); }
        await find.fill(""); await p.waitForTimeout(300); }
      await my.locator(".mp-row", { hasText: "Apple" }).locator(".star").tap(); await p.waitForTimeout(900);
      ck("tap a star: the name leaves the list and the page stays on WATCHLIST", (await my.locator(".mp-row").count()) === 6 && /#watch/.test(p.url()) && p.__sets.at(-1).on === false, p.url());
      await sec(p, "In research").locator(".rs-row").first().tap(); await p.waitForTimeout(900);
      ck("tap a research piece: RESEARCH opens on it", /#research\/note/.test(decodeURIComponent(p.url())) && (await p.locator(".mp-doc h1").count()) === 1, p.url());
      await p.goBack(); await p.waitForSelector(".mp-row.starred"); await my.locator(".mp-row").first().locator(".n").tap(); await p.waitForTimeout(600);
      ck("tap a name: its page opens", /#asset\/7203\.T/.test(p.url()), p.url());
      ck("no page errors", errs.length === 0, errs); await ctx.close(); }
    { const ctx = await b.newContext({ ...devices[dev] }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      await routes(p); await watchRoutes(p, { empty: true }); await p.goto(FAKE + "?phone=new#watch", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-sec"); await p.waitForTimeout(900);
      const e = await p.evaluate(() => ({ sub: document.querySelector(".mp-asof").textContent, empties: [...document.querySelectorAll(".mp-sec .empty b")].map((x) => x.textContent) }));
      ck("an empty watchlist: every section says so and how to add names, nothing breaks", e.sub === "0 names" && e.empties.length === 5 && e.empties[0] === "Your watchlist is empty" && errs.length === 0, { e, errs }); await ctx.close(); }
    // WS-1 (20 Dec 2026): a star's change the server does not save, and a list it cannot read. Until then the star went
    // back without a word, and a list that could not be read drew every star unlit, as if no name were on it. The checks
    // of its review: the line taken down when a later change of the name is saved, a 500 after the change was written,
    // a 500 in the database driver's words, two changes at once, the same refusal said again, an unread list's re-read
    // that fails, and the add box with an unread list
    console.log(`\n[WATCHLIST: a change not saved, a list not read, ${dev}]`);
    { const ctx = await b.newContext({ ...devices[dev] }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      state.syms = ["7203.T", "NVDA"]; state.extra = ["AVGO"]; state.fail = {}; await routes(p); await watchRoutes(p);
      await p.goto(FAKE + "?phone=new#watch", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(800);
      const my = sec(p, "My names"), star = (n) => my.locator(".mp-row", { hasText: n }).locator(".star"), lit = (n) => star(n).evaluate((e) => e.classList.contains("on"));
      const foot = () => p.evaluate(() => { const w = document.querySelector("#watchbar"); if (!w) return null; const r = w.getBoundingClientRect(), n = document.querySelector("#pnav").getBoundingClientRect(), ref = document.createElement("span"); ref.style.color = "var(--warn)"; document.body.appendChild(ref); const warn = getComputedStyle(ref).color; ref.remove();
        return { text: w.textContent, role: w.getAttribute("role"), inside: r.left >= 0 && r.right <= innerWidth && r.bottom <= n.top - 4, warn: getComputedStyle(w).borderTopColor === warn }; });
      const again = async (syms) => { state.syms = syms; state.fail = {}; await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(800); };
      // whether a name is on the page's own list, as the add box's candidates say it ("In your list" or "Add")
      const inList = async (typed, name) => { const box = p.locator("#wl-add"); await box.fill(typed); await p.waitForSelector("#wl-cands .mp-cand .n"); await p.waitForTimeout(300);
        const a = await p.locator("#wl-cands .mp-cand", { hasText: name }).first().locator(".a").textContent(); await box.fill(""); await p.waitForTimeout(300); return a; };
      const sets0 = (p.__sets ?? []).length, before = await lit("Toyota Motor");
      state.fail.watch_set = "db"; await star("Toyota Motor").tap(); await p.waitForSelector("#watchbar", { timeout: 5000 }).catch(() => null); const up = Date.now(); await p.waitForTimeout(300);
      const f1 = await foot(), lit1 = await lit("Toyota Motor"), rows1 = await my.locator(".mp-row").count();
      ck("a removal the server does not save (its database could not be read): the star is lit again, the name stays, and a line at the foot says what was not saved and why, above the tab bar", before && (p.__sets ?? []).length === sets0 + 1 && lit1 && rows1 === 3 && f1?.text === "Not saved: Toyota Motor Corp (7203.T) is still on your watchlist. The Monitor's database could not be read." && f1.role === "alert" && f1.inside && f1.warn, { before, lit1, rows1, f1 });
      const gone = await p.waitForSelector("#watchbar", { state: "detached", timeout: 9000 }).then(() => Date.now() - up, () => null);
      ck(`the line goes after six seconds (${gone} ms after it came)`, gone != null && gone >= 5500 && gone <= 6900, { gone });
      state.fail.watch_set = "down"; await star("Toyota Motor").tap(); await p.waitForSelector("#watchbar", { timeout: 5000 }).catch(() => null); await p.waitForTimeout(300);
      const f2 = await foot(), lit2 = await lit("Toyota Motor");
      ck("with no connection: the star is lit again and the line says so", lit2 && f2?.text === "Not saved: Toyota Motor Corp (7203.T) is still on your watchlist. No connection to the Monitor's server." && f2.inside, { lit2, f2 });
      await p.evaluate(() => { window.__wb = document.querySelector("#watchbar"); }); await star("Toyota Motor").tap(); await p.waitForTimeout(700);
      const re = await p.evaluate(() => { const w = document.querySelector("#watchbar"); return { now: !!w, fresh: !!w && w !== window.__wb, text: w?.textContent ?? null }; });
      ck("the same refusal again while the line is up: a new line with the same words, so that it is announced again", re.now && re.fresh && re.text === f2?.text, re);
      state.fail.watch_set = "raw"; await star("Toyota Motor").tap(); await p.waitForTimeout(700); const f2r = await foot();
      ck("a 500 in the database driver's own words: the line gives the page's words for a server fault, never the driver's", f2r?.text === "Not saved: Toyota Motor Corp (7203.T) is still on your watchlist. The Monitor's server answered with an error." && (await lit("Toyota Motor")), f2r);
      // DB-W1 (20 Dec 2026): a write the server's database did not take is answered with its own fixed words, which the line keeps
      state.fail.watch_set = "unwritten"; await star("Toyota Motor").tap(); await p.waitForTimeout(700); const f2w = await foot();
      ck("a removal whose write the database did not take (DB-W1): the line gives the server's fixed words for it", f2w?.text === "Not saved: Toyota Motor Corp (7203.T) is still on your watchlist. The Monitor's database could not be written to." && f2w.inside && (await lit("Toyota Motor")), f2w);
      state.fail = {}; await star("Toyota Motor").tap(); await p.waitForTimeout(400); const f2s = await foot();
      ck("the same removal then saved: the line that said the name was still on the list goes at once", f2s === null && !state.syms.includes("7203.T"), { f2s, syms: state.syms });
      // a name MY NAMES shows that the stars' list does not hold: its star is unlit, and adding it is refused
      await again(["7203.T", "NVDA"]); state.fail.watch_set = "db"; const lit3a = await lit("Broadcom"); await star("Broadcom").tap(); await p.waitForTimeout(700);
      const f3 = await foot(), lit3 = await lit("Broadcom");
      ck("an addition the server does not save: the star is unlit again and the line says the name is still not on the list", !lit3a && !lit3 && f3?.text === "Not saved: Broadcom Inc. (AVGO) is still not on your watchlist. The Monitor's database could not be read." && (p.__sets ?? []).at(-1)?.symbol === "AVGO" && (p.__sets ?? []).at(-1)?.on === true, { lit3a, lit3, f3 });
      // two changes at once: Toyota's removal refused after NVDA's is saved. Until the review the refusal put back the
      // whole list as it was before Toyota's tap, NVDA with it
      await again(["7203.T", "NVDA"]); state.fail.watch_set = (bd) => (bd.symbol === "7203.T" ? { mode: "db", ms: 900 } : null);
      await star("Toyota Motor").tap(); await p.waitForTimeout(100); await star("NVIDIA").tap(); await p.waitForTimeout(1800);
      const lit4 = await lit("Toyota Motor"), f4 = await foot(), nv = await inList("nvid", "NVIDIA");
      ck("two changes at once, the first refused after the second was saved: each star shows the server's list (Toyota lit, NVIDIA off it), and the line speaks of Toyota", lit4 && nv === "Add" && f4?.text === "Not saved: Toyota Motor Corp (7203.T) is still on your watchlist. The Monitor's database could not be read." && !state.syms.includes("NVDA"), { lit4, nv, f4, syms: state.syms });
      // a 500 after the change was written (the server's read of the list after writing it failed): the page asks for the
      // list, finds the change made, and says nothing was refused
      await again(["7203.T", "NVDA"]); state.fail.watch_set = "dbAfter"; await star("Toyota Motor").tap(); await p.waitForTimeout(1200);
      const f5 = await foot(), toy = await inList("7203", "Toyota Motor");
      ck("a 500 after the change was written: the list is asked for again, the star shows the change made, and no line says it was not", f5 === null && toy === "Add" && !state.syms.includes("7203.T") && p.__asked.filter((x) => x === "watch_syms").length >= 2, { f5, toy, syms: state.syms });
      ck("no page errors", errs.length === 0, errs); state.fail = {}; state.extra = []; await ctx.close(); }
    { const ctx = await b.newContext({ ...devices[dev] }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      state.syms = ["7203.T", "NVDA"]; state.fail = { watch_syms: "db" }; await routes(p); await watchRoutes(p);
      await p.goto(FAKE + "?phone=new#watch", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(800);
      const stars = () => p.evaluate(() => { const ref = document.createElement("span"); ref.style.color = "var(--warn)"; document.body.appendChild(ref); const warn = getComputedStyle(ref).color; ref.remove();
        return [...document.querySelectorAll(".mp-row.starred .star")].map((e) => ({ cls: e.className, text: e.textContent, title: e.getAttribute("title"), warn: getComputedStyle(e).color === warn })); });
      const toyota = () => sec(p, "My names").locator(".mp-row", { hasText: "Toyota Motor" }).locator(".star"), syms = () => p.__asked.filter((a) => a === "watch_syms").length;
      const s1 = await stars();
      ck("a list the server cannot read: no star says a name is off the list; each is a ? in the warning's colour and says the list could not be read", s1.length === 2 && s1.every((x) => /\bunk\b/.test(x.cls) && !/\bon\b/.test(x.cls) && x.text === "?" && x.warn && x.title === "Your watchlist could not be read (the Monitor's database could not be read). Press to read it again."), s1);
      const asked1 = syms(); await toyota().tap(); await p.waitForSelector("#watchbar", { timeout: 5000 }).catch(() => null); await p.waitForTimeout(200);
      const w1 = await p.evaluate(() => document.querySelector("#watchbar")?.textContent ?? null), s1b = await stars();
      ck("pressing one while it still cannot be read: the list is asked for again, and the line at the foot says it still could not be read (a phone shows no title)", syms() === asked1 + 1 && w1 === "Your watchlist could not be read. The Monitor's database could not be read. Its stars show no state until it is." && s1b.every((x) => x.text === "?"), { w1, asked: syms() - asked1 });
      state.fail = {}; const asked0 = syms(), sets0 = (p.__sets ?? []).length;
      await toyota().tap(); await p.waitForTimeout(900);
      const s2 = await stars();
      ck("pressing one asks for the list again and changes nothing on it: once read, both stars are lit", syms() === asked0 + 1 && (p.__sets ?? []).length === sets0 && s2.length === 2 && s2.every((x) => /\bon\b/.test(x.cls) && !/\bunk\b/.test(x.cls)), { s2, asked: syms() - asked0 });
      // the add box while the list cannot be read: a name that was on it is not said to be "Added"
      state.fail = { watch_syms: "db" }; await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(800);
      await p.locator("#wl-add").fill("7203"); await p.waitForSelector("#wl-cands .mp-cand .n"); await p.waitForTimeout(300); await p.locator("#wl-cands .mp-cand", { hasText: "Toyota Motor" }).first().tap(); await p.waitForTimeout(900);
      const m = await p.locator("#wl-msg").textContent().catch(() => null), s3 = await stars();
      ck("the add box with an unread list: adding a name that was on it says it is on the list, not that it was added, and the stars then show the list", m === "Toyota Motor Corp (7203.T) is on your watchlist" && s3.length === 2 && s3.every((x) => /\bon\b/.test(x.cls)) && errs.length === 0, { m, s3, errs });
      state.fail = {}; await ctx.close(); }
  }
  // The note under MY NAMES (W-1's check, 24 Nov 2026): when an index member came to show today's print, the note was
  // made true at four lines (five at 375 px on whole px) where live's took two (three), and with one name RESULTS
  // AHEAD's first day bar left an iPhone 13's first view. It says what a line's time and date are, its source and a
  // yield's unit in no more lines than live's note: two at 390 and 375 px, three at 320 px, as installed and on whole
  // px. The local copy at a set clock (Tue 24 Nov 10:50 JST, Tokyo open), one name; at 390 x 664 the day bar has 2 px
  // to spare, as on live.
  console.log("\n[WATCHLIST: the note under MY NAMES, one name]");
  for (const [w, h, most] of [[390, 664, 2], [375, 667, 2], [320, 568, 3]]) {
    const ctx = await b.newContext({ ...devices["iPhone 13"], viewport: { width: w, height: h } }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await ctx.addInitScript(() => { try { localStorage.setItem("om_mock_now", "2026-11-24T01:50:00Z"); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_mock_watch", JSON.stringify([{ symbol: "7203.T", name: null }])); } catch { /* the page's own default */ } });
    await p.goto(MOCK + "?phone=new#watch", { waitUntil: "networkidle" }); await p.waitForSelector("#wl-src"); await p.waitForTimeout(800);
    const m = await p.evaluate(() => { const n = document.getElementById("wl-src"), nav = document.getElementById("pnav").getBoundingClientRect().top;
      const whole = (e) => { const r = e?.getBoundingClientRect(); return !!r && r.height > 0 && r.top >= 0 && r.bottom <= nav; };
      return { text: n.textContent, lines: Math.round(n.getBoundingClientRect().height / parseFloat(getComputedStyle(n).lineHeight)), names: document.querySelectorAll(".mp-row.starred").length, row: whole(document.querySelector(".mp-row.starred")), day: whole(document.querySelector(".ev-day")) }; });
    ck(`${w} px: the note names the source, what a time and a date are and a yield's unit, in ${m.lines} line(s) (at most ${most}, as live's)`, m.names === 1 && m.lines <= most && /^Source: Yahoo Finance\. A time is a print's, a date a close's or an official yield's day; a yield's changes are in bp\.$/.test(m.text) && errs.length === 0, { m, errs });
    if (w === 390) ck("390 x 664: MY NAMES' line and RESULTS AHEAD's first day bar stand whole above the tab bar, as on live", m.row && m.day, m);
    await ctx.close();
  }
  // classic layout untouched: a phone without the preview and a desktop still get the desktop views
  console.log("\n[unchanged elsewhere]");
  { const ctx = await b.newContext({ ...devices["iPhone 13"] }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(MOCK + "?phone=old#rates", { waitUntil: "networkidle" }); await p.waitForSelector("#grid .panel"); await p.waitForTimeout(600);
    ck("classic phone: RATES & FX keeps its panels", (await p.locator(".mp").count()) === 0 && (await p.locator('.panel[data-k="policy"]').count()) === 1);
    await p.goto(MOCK + "#asset/7203.T"); await p.waitForTimeout(900); ck("classic phone: the stock page keeps its panels", (await p.locator(".mp").count()) === 0 && (await p.locator("#grid .panel").count()) >= 3 && errs.length === 0, errs); await ctx.close(); }
  { const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(MOCK + "?phone=new#rates", { waitUntil: "networkidle" }); await p.waitForSelector("#grid .panel"); await p.waitForTimeout(600);
    ck("desktop with the preview switched on: still the desktop RATES & FX", (await p.locator(".mp").count()) === 0 && (await p.locator("#pnav").count()) === 0 && (await p.locator('.panel[data-k="fx"]').count()) === 1 && errs.length === 0, errs); await ctx.close(); }
  // IDX-1c (1 Dec 2026): a Nasdaq 100 member's stock page on a phone is as live. The stock page made for phones names no
  // index membership, so it draws no credit, in a browser's tab and in the Home Screen app's frame (navigator.standalone
  // and display-mode standalone, as e2e/phone-frame.cjs opens it); the classic layout names NVDA's memberships with no
  // credit of Nasdaq's list, which waits on the owner's card (rule 17: where the line wraps it makes the head a line taller)
  console.log("\n[a Nasdaq 100 member's stock page on a phone, as live: no membership line on the new page; the classic layout's memberships with no Nasdaq credit]");
  for (const [w, h] of [[430, 932], [390, 844], [320, 568]]) {
    const seen = [];
    for (const home of [false, true]) {
      const ctx = await b.newContext({ ...devices["iPhone 13"], viewport: { width: w, height: h } });
      await ctx.addInitScript((home) => { try { localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); } catch {} if (!home) return; Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true }); const mm = window.matchMedia.bind(window); window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; }; }, home);
      const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      await p.goto(MOCK + "#asset/NVDA", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-doc.asset h1"); await p.waitForTimeout(700);
      const r = await p.evaluate(() => ({ frame: document.documentElement.classList.contains("pframe"), members: document.querySelectorAll("#st-members, #st-members-by").length, credit: /Nasdaq · personal use/.test(document.body.textContent ?? ""), puse: document.querySelectorAll(".mp-doc.asset .puse, .mp-doc.asset .pu").length, overflowX: document.documentElement.scrollWidth - innerWidth }));
      seen.push({ home, ...r, errs: errs.length });
      await ctx.close();
    }
    ck(`${w} px, in a tab and in the frame (${seen.map((x) => `${x.home ? "frame" : "tab"}: frame ${x.frame}, membership line ${x.members}, credit ${x.credit}`).join("; ")}): NVDA's page made for phones draws no membership line and no credit, no "personal use", no sideways scroll`, seen.length === 2 && !seen[0].frame && seen[1].frame && seen.every((x) => x.members === 0 && !x.credit && x.puse === 0 && x.overflowX <= 0 && x.errs === 0), seen);
  }
  { const ctx = await b.newContext({ ...devices["iPhone 13"] }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(MOCK + "?phone=old#asset/NVDA", { waitUntil: "networkidle" }); await p.waitForSelector(".panel[data-k='st-chart'] .phead .aux", { state: "attached" }); await p.waitForTimeout(700);
    const r = await p.evaluate(() => ({ by: document.querySelector("#st-members-by")?.textContent.replace(/\s+/g, " ").trim() ?? null, members: document.querySelector("#st-members")?.textContent ?? null, puse: document.querySelectorAll(".panel[data-k='st-chart'] .phead .puse").length }));
    ck(`classic phone: NVDA's line names its memberships "${r.members}" with no credit (${JSON.stringify(r.by)}) and no "personal use", as live`, r.members === "SP500, NDX" && r.by === null && r.puse === 0 && errs.length === 0, { r, errs }); await ctx.close(); }

  console.log("\n[desktop WATCHLIST: adding by part of a name or of a ticker]");
  { const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    state.syms = ["7203.T", "NVDA"]; await routes(p); await watchRoutes(p);
    await p.goto(FAKE + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector("#wl-add"); await p.waitForTimeout(800);
    const list = () => p.evaluate(() => { const box = document.querySelector("#wl-cands"); if (!box) return null; const r = box.getBoundingClientRect(), i = document.querySelector("#wl-add").getBoundingClientRect();
      // every row must be reachable: the point at its middle belongs to the row itself, not to a panel that cut the list off
      const whole = [...box.querySelectorAll(".sitem")].every((e) => { const x = e.getBoundingClientRect(); const hit = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); return !!hit && e.contains(hit); });
      const cut = [...box.querySelectorAll(".sitem .nm")].filter((e) => e.scrollWidth > e.clientWidth + 1).length;
      return { under: r.top >= i.bottom - 1 && Math.abs(r.left - i.left) <= 2, whole, cut, rows: [...box.querySelectorAll(".sitem")].map((e) => ({ sym: e.querySelector("b")?.textContent ?? "", name: e.querySelector(".nm")?.textContent ?? "", act: e.querySelector(".act")?.textContent ?? "", on: e.classList.contains("on"), have: e.classList.contains("have") })) }; });
    const names = () => p.evaluate(() => [...document.querySelectorAll('.panel[data-k="wl"] tbody tr td.nm')].map((td) => td.textContent.trim()));
    const n0 = (await names()).length;
    await p.locator("#wl-add").fill("toyo"); await p.waitForSelector("#wl-cands .sitem b"); await p.waitForTimeout(300); let l = await list();
    ck("every candidate can be seen and clicked (the panel does not cut the list off) and no name is shortened", l && l.whole && l.cut === 0, l && { whole: l.whole, cut: l.cut });
    ck("typing part of a name lists the candidates under the box: symbol, name, where it is from, and whether it is in the list already", l && l.under && l.rows.map((r) => r.sym).join() === "7203.T,6201.T,8015.T,TM" && l.rows[0].have && l.rows[0].act === "in your list" && l.rows[1].act === "+ add" && l.rows.every((r) => !r.on), l);
    await p.locator("#wl-add").press("Enter"); await p.waitForTimeout(400);
    ck("Enter with candidates showing and none chosen adds nothing and says to choose one", !(p.__sets || []).length && /Choose one of the names/.test(await p.locator("#wl-msg").textContent()) && (await names()).length === n0);
    await p.locator("#wl-add").press("ArrowDown"); await p.locator("#wl-add").press("ArrowDown"); await p.locator("#wl-add").press("ArrowDown"); l = await list();
    const marked = l.rows.findIndex((r) => r.on);
    await p.screenshot({ path: "watch-desktop-add.png", clip: { x: 0, y: 0, width: 1000, height: 420 } });
    await p.locator("#wl-add").press("Enter"); await p.waitForTimeout(900);
    ck("the arrow keys walk the candidates and Enter adds the one they have reached, under its symbol and with its name", marked === 2 && p.__sets.at(-1).symbol === "8015.T" && p.__sets.at(-1).name === "Toyota Tsusho Corp" && (await names()).length === n0 + 1 && (await p.locator("#wl-add").inputValue()) === "" && /Added Toyota Tsusho Corp \(8015\.T\)/.test(await p.locator("#wl-msg").textContent()), { marked, set: p.__sets.at(-1) });
    await p.locator("#wl-add").fill("6201"); await p.waitForSelector("#wl-cands .sitem b"); await p.waitForTimeout(300);
    await p.locator("#wl-cands .sitem", { hasText: "Toyota Industries" }).click(); await p.waitForTimeout(900);
    ck("part of a ticker finds a name too, and a click on a candidate adds it", p.__sets.at(-1).symbol === "6201.T" && (await names()).length === n0 + 2 && (await p.locator("#wl-cands").count()) === 0);
    // an idle second draws nothing: the countdown is the top bar's own business (until 19 Nov 2026 it drew the whole Monitor every second)
    { await p.locator("#wl-add").fill(""); await p.locator("#wl-add").blur(); await p.waitForTimeout(2600);
      const a = await p.evaluate(() => ({ n: window.__appRenders, nxt: document.querySelector("#nxt").textContent.trim() })); await p.waitForTimeout(3200);
      const z = await p.evaluate(() => ({ n: window.__appRenders, nxt: document.querySelector("#nxt").textContent.trim() }));
      const secs = (t) => { const m = /(\d+):(\d\d)/.exec(t); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
      ck(`an idle Monitor is not drawn again every second: ${z.n - a.n} draw(s) of the whole page in 3.2 s (it was one a second), while the countdown still runs (${a.nxt} to ${z.nxt})`, typeof a.n === "number" && z.n - a.n <= 2 && secs(a.nxt) != null && secs(z.nxt) != null && (secs(a.nxt) - secs(z.nxt) >= 2 || secs(z.nxt) > secs(a.nxt)), { a, z }); }
    await p.locator("#wl-add").fill("zzzz"); await p.waitForTimeout(700); const none = await list();
    await p.locator("#wl-add").press("Enter"); await p.waitForTimeout(600);
    ck("text that matches nothing shows no list and is tried as a symbol, as before: the server's refusal is shown; no errors on the page", (none === null || none.rows.length === 0) && /Unknown symbol ZZZZ/.test(await p.locator("#wl-msg.warn").textContent().catch(() => "")) && errs.length === 0, { none, errs });
    await ctx.close(); }
  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
