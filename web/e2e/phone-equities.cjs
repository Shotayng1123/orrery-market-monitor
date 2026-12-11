// The phone layout: EQUITIES. Since IDX-1a-3 (1 Dec 2026) also the index section's link to its instrument page and
// SCREENER's count, each shown only where it costs no height, on every page in a tab, the Home Screen frame and the
// classic layout (e2e/ixroom.cjs), and NASDAQ 100's page behind its switch. Since IDX-3c (11 Dec 2026): neither layout
// draws NASDAQ 100's Contrib. or the head's five largest, nor TAIEX's contribution line, and each keeps its lines. Since
// C1-FIX (11 Dec 2026): a company of two share classes in a list (the local copy's `om_mock_classes`) is one tile of the
// heat map and one line of Movers, and Sector performance counts it once, at the larger of its classes' shares, with the
// move of its line; still no Contrib.
// Run from web/:  node e2e/run.cjs phone-equities   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { IDS, MAIN_LABELS, HOME, DEJAVU, FACE, spaced, state, show, judge, brief } = require("./ixroom.cjs");
const { keepFaces } = require("./faces.cjs");   // the page's faces from Google once per process, not once per fresh context (CI-4)
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const pick = (p, label) => p.locator(".pick", { has: p.locator(`.lbl:text-is("${label}")`) });
const secs = (p) => p.evaluate(() => [...document.querySelectorAll(".mp-sec > h2 > span:first-child")].map((e) => e.textContent));
const sec = (p, startsWith) => p.locator(".mp-sec", { has: p.locator(`h2 > span:first-child:text-matches("^${startsWith}")`) });
(async () => { const b = await chromium.launch();
  for (const dev of ["iPhone 13", "Pixel 7"]) { console.log(`\n[EQUITIES, ${dev}]`);
    const ctx = await b.newContext({ ...devices[dev] }); await keepFaces(ctx); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(MOCK + "?phone=new#equities", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(1200);
    const s0 = await secs(p); ck("nine sections, the index first", s0.length === 9 && s0[0] === "NIKKEI 225" && s0[8] === "Screener", s0);
    const hero = await p.evaluate(() => { const it = document.querySelector(".mp-sec .mp-item.open"); return { fixed: !!it.querySelector(".mp-row.fixed"), chart: it.querySelectorAll("canvas").length, cur: it.querySelector(".mp-grid .cur .k")?.textContent, cells: it.querySelectorAll(".mp-grid > div").length }; });
    ck("index card: level, 12M change, its chart, six periods and four statistics (1D in σ first, I-6)", hero.fixed && hero.chart >= 1 && hero.cur === "12M" && hero.cells === 10, hero);
    { const hts = await p.evaluate(() => ({ head: Math.round(document.querySelector(".mp-sec .mp-item.open .chartbox").getBoundingClientRect().height), vh: innerHeight }));
      ck(`the index's chart is tall enough to read: ${hts.head}px, about a third of the ${hts.vh}px screen (it was 150px)`, hts.head >= 240 && hts.head <= 340 && hts.head >= Math.min(340, Math.round(hts.vh * 0.34)) - 2, hts); }
    await pick(p, "Period").locator("select").selectOption("1M"); await p.waitForTimeout(700);
    const t1 = await secs(p); ck("Period -> 1M: the index card and the sector performance follow", (await p.evaluate(() => document.querySelector(".mp-item.open .mp-grid .cur .k")?.textContent)) === "1M" && t1.includes("Sector performance · 1M"), t1);
    const drive = sec(p, "Drivers"); const n = await drive.locator(".mp-row").count(); await drive.locator(".mp-row").nth(1).tap(); await p.waitForTimeout(900);
    ck(`what drives it: ${n} instruments, a tap opens the chart`, n === 4 && (await drive.locator(".mp-item.open canvas").count()) >= 1);
    const br = await p.evaluate(() => { const s = [...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 span").textContent === "Market breadth"); return { stats: s.querySelectorAll(".mp-grid > div").length, tables: [...s.querySelectorAll("table.mp-t")].map((t) => t.querySelectorAll("tbody tr").length), widest: Math.max(...[...s.querySelectorAll("table.mp-t")].map((t) => t.getBoundingClientRect().width)), card: s.querySelector(".mp-card").getBoundingClientRect().width }; });
    ck("breadth: six statistics and two tables of seven windows that fit the card", br.stats === 6 && br.tables.join() === "7,7" && br.widest <= br.card, br);
    const fl = await sec(p, "Flow by sector").locator(".fl-row").count(), sp = await sec(p, "Sector performance").locator(".mp-row").count();
    ck(`flow by sector: ${fl - 1} sectors and the index total; sector performance: ${sp} sectors, best first`, fl >= 5 && sp === fl - 1 && await p.evaluate(() => { const v = [...[...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 span").textContent.startsWith("Sector performance")).querySelectorAll(".mp-chg .fig")].map((e) => parseFloat(e.textContent)); return v.every((x, i) => i === 0 || x <= v[i - 1]); }));
    const sh = await p.evaluate(() => { const s = [...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 span").textContent === "Short interest"); const tds = [...s.querySelectorAll("table.secT td")].filter((t) => t.getBoundingClientRect().width > 0); return { aux: s.querySelector("h2 .aux")?.textContent, rows: s.querySelectorAll("table.secT tr").length, tallest: Math.max(...[...s.querySelectorAll("table.secT tr")].map((r) => r.getBoundingClientRect().height)), narrowest: Math.min(...tds.map((t) => t.getBoundingClientRect().width)) }; });
    ck(`short interest (JPX, its source line "${sh.aux}"): tables readable, no squeezed column`, sh.aux === "JPX · personal use" && sh.rows > 10 && sh.tallest < 70 && sh.narrowest > 12, sh);
    const mv = sec(p, "Movers"); ck("movers: top ten and bottom ten", (await mv.locator(".mp-row").count()) === 20 && (await mv.locator(".mp-cap").allTextContents()).join() === "Top 10,Bottom 10");
    const hm = await p.evaluate(() => { const t = document.querySelector(".tmap"), c = t.parentElement; return { w: Math.round(t.getBoundingClientRect().width), card: Math.round(c.getBoundingClientRect().width), leaves: t.querySelectorAll(".tleaf").length }; });
    ck(`heat map fills its card (${hm.w}px of ${hm.card}px, ${hm.leaves} names)`, hm.w >= hm.card - 16 && hm.leaves > 100, hm);
    const sc = sec(p, "Screener"); const all = await sc.locator(".mp-note").textContent();
    ck("screener: thirty names to start with, stars on each", (await sc.locator(".mp-row").count()) === 30 && (await sc.locator(".mp-row .star").count()) === 30 && /of 225 names/.test(all), all);
    await sc.locator(".mp-find").fill("sony"); await p.waitForTimeout(300); const sony = await sc.locator(".mp-row .n").allTextContents(); ck(`search "sony": ${sony.length} names, all matching`, sony.length > 0 && sony.every((x) => /sony/i.test(x)), sony.slice(0, 3));
    await sc.locator(".mp-find").fill(""); await pick(p, "Sort by").locator("select").selectOption("mcap"); await p.waitForTimeout(300);
    const mc = await sc.locator(".mp-row .mp-chg .fig").first().textContent(); ck("Sort by -> Market cap: the figure on each line becomes the market cap", /\d(tn|bn|m)$/.test(mc.trim()), mc);
    await pick(p, "Sort by").locator("select").selectOption("pct1d"); await pick(p, "Order").locator("select").selectOption("a"); await p.waitForTimeout(300);
    const asc = (await sc.locator(".mp-row .mp-chg .fig").allTextContents()).map(parseFloat); ck("Order -> Low to high: worst 1D first", asc.every((x, i) => i === 0 || x >= asc[i - 1]) && asc[0] < 0, asc.slice(0, 4));
    await sc.locator(".mp-tog", { hasText: "Above 200D" }).tap(); await p.waitForTimeout(300); const filt = await sc.locator(".mp-note").textContent(); ck("Above 200D narrows the list and lights the switch", parseInt(filt) < 225 && (await sc.locator(".mp-tog.on").count()) === 1, filt);
    await sc.locator(".mp-tog.on").tap(); await sc.locator(".mp-more").tap(); await p.waitForTimeout(300); ck("Show more: sixty names", (await sc.locator(".mp-row").count()) === 60);
    await p.evaluate(() => scrollTo(0, 0)); await pick(p, "Go to").locator("select").selectOption("Movers · 1D"); await p.waitForTimeout(500);
    const j = await p.evaluate(() => { const h = [...document.querySelectorAll(".mp-sec > h2")].find((e) => e.textContent.startsWith("Movers")).getBoundingClientRect().top, head = document.querySelector(".mp-head").getBoundingClientRect().bottom; return { gap: Math.round(h - head), y: Math.round(scrollY), label: document.querySelector(".mp-picks.top .pick:last-child .val").textContent }; });
    ck("Go to -> Movers: that section sits just under the pinned title", j.y > 1000 && j.gap >= 0 && j.gap <= 40 && j.label === "Section", j);
    await p.evaluate(() => { document.querySelector("#mockbar")?.style.setProperty("display", "none"); window.__tapH = (el) => { el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(), x = r.left + r.width / 2; let n = 0; for (let y = Math.floor(r.top) - 8; y <= Math.ceil(r.bottom) + 8; y++) { const hit = document.elementFromPoint(x, y); if (hit && (hit === el || el.contains(hit))) n++; } return n; }; }); 
    const m = await p.evaluate(() => { const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }; const fs = []; const w = document.createTreeWalker(document.querySelector(".mp"), NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const el = n.parentElement; if (n.textContent.trim() && vis(el) && !el.closest(".tmap, .mtile, .badge, svg")) fs.push(parseFloat(getComputedStyle(el).fontSize)); }
      const hs = [...document.querySelectorAll(".mp-row.tap, .mp-row:not(.fixed):not(.plain), .mp-tog, .mp-more, .mp .pick, .mp-find")].filter(vis).map((e) => e.matches(".pick, .mp-tog") ? window.__tapH(e) : e.getBoundingClientRect().height); const seen = [...document.querySelectorAll(".mp .pick, .mp-tog")].filter(vis).map((e) => Math.round(e.getBoundingClientRect().height)); return { seenMin: Math.min(...seen), seenMax: Math.max(...seen), minFont: Math.min(...fs), minTap: Math.round(Math.min(...hs)), overflowX: document.documentElement.scrollWidth - innerWidth }; });
    ck(`text ≥ 11px (smallest ${m.minFont}px, heat-map tiles and chart axes aside), tap targets ≥ 44px (smallest ${m.minTap}px; drop-downs and switches ${m.seenMin}px to the eye), nothing overflows sideways`, m.minFont >= 11 && m.minTap >= 44 && m.seenMin === 36 && m.seenMax === 36 && m.overflowX <= 0, m);
    { const tg = sc.locator(".mp-tog").first(); await tg.scrollIntoViewIfNeeded(); const bx = await tg.boundingBox(); await p.touchscreen.tap(bx.x + bx.width / 2, bx.y - 3); await p.waitForTimeout(300); const on1 = await sc.locator(".mp-tog.on").count(); await p.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height + 3); await p.waitForTimeout(300); const on2 = await sc.locator(".mp-tog.on").count();
      ck("a tap 3px above a switch turns it on, 3px below turns it off again (the 44px tap area)", on1 === 1 && on2 === 0, { on1, on2 }); }
    await p.evaluate(() => scrollTo(0, 0)); await pick(p, "Index").locator("select").selectOption("spx"); await p.waitForTimeout(1500);
    const us = await p.evaluate(() => ({ hash: location.hash, first: document.querySelector(".mp-sec > h2 > span").textContent, sub: document.querySelector(".mp-asof").textContent, shortAux: [...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 span").textContent === "Short interest").querySelector("h2 .aux")?.textContent }));
    ck("Index -> S&P 500: the whole screen follows (address, title, statistics, FINRA short data)", us.hash === "#equities/spx" && us.first === "S&P 500" && /^SP500 names/.test(us.sub) && /^FINRA/.test(us.shortAux ?? ""), us);
    await sec(p, "Movers").locator(".mp-row").first().tap(); await p.waitForTimeout(500); ck("tap a mover: its page opens", p.url().includes("#asset/"), p.url());
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }
  // While a list's market is open the 1D figures are today's (Shota, 19 Nov 2026: the S&P 500 was open and the
  // movers were still the day before's). The mock sends the list that way when om_mock_live is set.
  console.log("\n[EQUITIES with the market open]");
  { const ctx = await b.newContext({ ...devices["iPhone 13"] }); await keepFaces(ctx); await ctx.addInitScript(() => { try { localStorage.setItem("om_mock_live", "1"); } catch {} }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(MOCK + "?phone=new#equities/spx", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-asof"); await p.waitForSelector("#eq-live"); await p.waitForTimeout(600);
    const h = await p.evaluate(() => { const a = document.querySelector(".mp-asof"), b = document.querySelector("#eq-live"); return { text: a.textContent, badge: b.textContent, px: parseFloat(getComputedStyle(b).fontSize), tip: b.title, ox: document.documentElement.scrollWidth - innerWidth }; });
    ck(`phone: the header says the figures are today's and of what time (INTRADAY, ${h.px}px), not "closes of"`, h.badge === "INTRADAY" && /SP500 names · 1D at \d{1,2} [A-Z][a-z]{2} \d\d:\d\d/.test(h.text) && !/closes of/.test(h.text) && /Longer periods are measured to the close of \d{1,2} [A-Z][a-z]{2} \d{4}/.test(h.tip) && h.px >= 11 && h.ox <= 0, h);
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }
  { const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); await keepFaces(ctx); await ctx.addInitScript(() => { try { localStorage.setItem("om_mock_live", "1"); } catch {} }); const p = await ctx.newPage();
    await p.goto(MOCK + "#equities/spx", { waitUntil: "networkidle" }); await p.waitForSelector("#eq-live"); await p.waitForTimeout(500);
    const d = await p.evaluate(() => [...document.querySelectorAll(".panel .aux")].map((e) => e.textContent).filter((t) => /INTRADAY/.test(t)));
    ck("desktop: the panels that rest on the 1D figures say so, with the time of the quotes and the close the longer periods are measured to", d.length >= 2 && d.every((t) => /INTRADAY ?SP500 constituents · 1D at .* · longer periods at the close of \d{1,2} [A-Z][a-z]{2} \d{4}/.test(t)), d);
    await ctx.close(); }
  { const ctx = await b.newContext({ ...devices["iPhone 13"] }); await keepFaces(ctx); const p = await ctx.newPage();
    await p.goto(MOCK + "?phone=new#equities/spx", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-asof"); await p.waitForTimeout(600);
    const t = await p.locator(".mp-asof").textContent();
    ck("with the market closed the header reads \"closes of\" as before, with no INTRADAY mark", /^SP500 names · closes of \d{1,2} [A-Z][a-z]{2} \d{4}/.test(t) && (await p.locator("#eq-live").count()) === 0, t);
    await ctx.close(); }
  // IDX-1a-3 (C/idx-workorder.md §3.3, the designer's §2.4 and §2.5): the index section's head links to the index's own
  // instrument page, "‹symbol› · Key data, events, news ›" (one link, a tap area of 44 px that moves nothing), and
  // SCREENER's count line adds "‹N› of ‹M› ‹list› priced", each only where it costs no height and cuts nothing while
  // the owner's Q1 is open: in a browser's tab, in the Home Screen app's frame and in the classic layout (a computer's
  // panels), closed and INTRADAY, in this machine's letters, in DejaVu Sans and with every letter 0.5 px wider
  // (e2e/ixroom.cjs). NASDAQ 100's page is behind its switch: everyone else's INDEX picker offers main's seven pages.
  console.log("\n[IDX-1a-3: the switch off, an account outside the preview list: the INDEX picker offers main's seven pages]");
  { const ctx = await b.newContext({ ...devices["iPhone 13"] }); await keepFaces(ctx); const p = await ctx.newPage();
    await p.goto(MOCK + "?phone=new#equities/ndx", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-sec > h2"); await p.waitForTimeout(600);
    const v = await p.evaluate(() => ({ first: document.querySelector(".mp-sec > h2 > span").textContent, labels: [...document.querySelector(".mp-head .pick select").options].map((o) => o.textContent) }));
    ck(`#equities/ndx opens the default page (${v.first}) and the picker offers ${v.labels.join(" · ")}`, v.first === "NIKKEI 225" && JSON.stringify(v.labels) === JSON.stringify(MAIN_LABELS), v); await ctx.close(); }
  console.log("\n[IDX-1a-3: the preview account (the local copy's om_idx = \"1\"): NASDAQ 100's own page, on the Nasdaq 100's list, with no STAND-IN; the picker's nine pages, TAIEX last (IDX-4b)]");
  { const ctx = await b.newContext({ ...devices["iPhone 14 Pro Max"] }); await keepFaces(ctx); await ctx.addInitScript(() => { try { localStorage.setItem("om_idx", "1"); } catch {} }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    await p.goto(MOCK + "?phone=new#equities/ndx", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-note.first"); await p.waitForTimeout(600);
    const v = await p.evaluate(() => ({ first: document.querySelector(".mp-sec > h2 > span").textContent, labels: [...document.querySelector(".mp-head .pick select").options].map((o) => o.textContent), standIn: document.querySelectorAll(".mp .badge.proxy").length, drivers: document.querySelectorAll(".mp-sec:nth-of-type(2) .mp-row").length }));
    const s = await state(p, true);
    ck(`#equities/ndx opens ${v.first} (${v.standIn} STAND-IN badges); the picker offers ${v.labels.join(" · ")}; its head "${s.link?.drawn}", its count "${s.count?.text}"`, v.first === "NASDAQ 100" && v.standIn === 0 && JSON.stringify(v.labels) === JSON.stringify([...MAIN_LABELS, "NASDAQ 100", "TAIEX"]) && judge("ndx", s, true, { mustLink: true, mustCount: true }).length === 0 && errs.length === 0, { v, s, errs }); await ctx.close(); }
  console.log("\n[IDX-1a-3 on a phone: the link and the count are shown only where they cost no height and cut nothing (the owner's Q1 open); every page]");
  { const PH = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices["iPhone 13"].userAgent });
    const cases = [["tab 430", PH(430, 932), "tab"], ["tab 390", PH(390, 844), "tab"], ["tab 320", PH(320, 568), "tab"], ["frame 393", PH(393, 852), "frame"], ["frame 320", PH(320, 568), "frame"], ["classic 390", PH(390, 844), "classic"], ["classic 320", PH(320, 568), "classic"]];
    const runs = [...cases.flatMap(([n, o, l]) => [{ n, o, l, live: false }, { n, o, l, live: true }]), ...cases.filter(([n]) => ["tab 390", "tab 320", "frame 393", "classic 320"].includes(n)).flatMap(([n, o, l]) => [{ n, o, l, wide: "dejavu" }, { n, o, l, wide: "spaced" }])];
    // three phones drawn at once (each its own context), so that the suite stays within the runner's six minutes
    const one = async (r) => {
      const phone = r.l !== "classic", ctx = await b.newContext(r.o); await keepFaces(ctx); if (r.l === "frame") await ctx.addInitScript(HOME);
      if (r.wide === "dejavu") await ctx.addInitScript(FACE, DEJAVU);
      await ctx.addInitScript(([live, v2]) => { try { if (live) localStorage.setItem("om_mock_live", "1"); localStorage.setItem("om_phone_v2", v2); } catch {} }, [!!r.live, phone ? "1" : "0"]);
      const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      try {
        await p.goto(MOCK + "#equities/topix", { waitUntil: "networkidle" }); await p.waitForSelector(phone ? ".mp-note.first" : "#grid .panel[data-k='eq-screener'] table", { timeout: 15000 }).catch(() => undefined); await p.addStyleTag({ content: "#mockbar{display:none!important}" + "" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
        const rows = [], bad = [];
        for (const id of IDS) {
          await show(p, id, phone);
          if (r.wide === "spaced") { await spaced(p); await p.waitForTimeout(250); }
          const s = await state(p, phone), plain = r.n === "tab 430" && !r.live && !r.wide && id === "nk225";
          rows.push([id, s]); const why = judge(id, s, phone, { mustLink: plain, mustCount: plain }); if (why.length) bad.push(`${id}: ${why.join("; ")}`);
        }
        return { rows, bad, errs };
      } finally { await ctx.close(); }
    };
    const out = new Array(runs.length); let next = 0;
    await Promise.all([0, 1, 2].map(async () => { for (let i = next++; i < runs.length; i = next++) out[i] = await one(runs[i]).catch((e) => ({ rows: [], bad: [String(e && e.message || e).split("\n")[0]], errs: [] })); }));
    runs.forEach((r, i) => { const where = `${r.n}${r.live ? ", INTRADAY" : r.wide ? "" : ", closed"}${r.wide === "dejavu" ? ", DejaVu Sans" : r.wide === "spaced" ? ", letters 0.5 px wider" : ""}`, x = out[i];
      ck(`${where}: link/count(/STAND-IN badge) by page (+ shown, – left out; the room left in px) ${brief(x.rows)}`, x.bad.length === 0 && x.errs.length === 0 && x.rows.length === IDS.length, { bad: x.bad, errs: x.errs }); });
  }
  { const ctx = await b.newContext({ ...devices["iPhone 13"] }); await keepFaces(ctx); await ctx.addInitScript(() => { try { localStorage.setItem("om_mock_members", "0"); } catch {} }); const p = await ctx.newPage();
    await p.goto(MOCK + "?phone=new#equities/spx", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-note.first"); await p.waitForTimeout(500);
    const s = await state(p, true);
    ck(`a server from before IDX-1a-1 (no \`members\`): SCREENER's count line is live's ("${s.count?.drawn ?? (await p.locator(".mp-note.first").textContent())}")`, !(s.count && s.count.shown) && /^\d+ of \d+ names$/.test((await p.locator(".mp-note.first").innerText()).trim()), s.count); await ctx.close(); }
  // IDX-2σb (11 Dec 2026): the lists' rows carry each member's 1D in σ (z1d) since then; on a phone neither layout draws
  // it (no room on a line beside the name and the move; the designer's call, C/ledger.md), so each keeps its lines as
  // they are for an answer without it (`om_mock_sigma` = "0", a server from before): the new layout's Movers and Screener
  // lines, and the classic layout's MOVERS and SCREENER tables, which take no 1D σ column
  for (const [layout, v2] of [["the phone layout", "1"], ["the classic layout", "0"]]) {
    const look = async (sigma) => {
      const ctx = await b.newContext({ ...devices["iPhone 13"] }); await keepFaces(ctx);
      await ctx.addInitScript(([on, v]) => { try { localStorage.setItem("om_phone_v2", v); if (on) localStorage.removeItem("om_mock_sigma"); else localStorage.setItem("om_mock_sigma", "0"); } catch {} }, [sigma, v2]);
      const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      try {
        await p.goto(MOCK + "#equities/spx", { waitUntil: "networkidle" }); await p.waitForSelector(v2 === "1" ? ".mp-sec .mp-row" : "table.eqmv tbody tr"); await p.waitForTimeout(800);
        return { errs, ...(await p.evaluate((v2) => {
          if (v2 === "1") { const lines = (t) => { const s = [...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 > span:first-child")?.textContent.startsWith(t)); return s ? [...s.querySelectorAll(".mp-row")].map((r) => r.innerText.replace(/\s+/g, " ").trim()) : null; };
            const mv = lines("Movers"), sc = lines("Screener"); return { mv, sc, sigma: [...(mv ?? []), ...(sc ?? [])].filter((x) => /σ/.test(x)).length }; }
          const heads = (k) => [...document.querySelectorAll(`.panel[data-k="${k}"] thead th`)].map((th) => th.innerText.trim()), rows = (k) => [...document.querySelectorAll(`.panel[data-k="${k}"] tbody tr`)].map((r) => r.innerText.replace(/\s+/g, " ").trim());
          const mv = rows("eq-movers"), sc = rows("eq-screener"); return { heads: [...heads("eq-movers"), ...heads("eq-screener")], mv, sc, sigma: [...mv, ...sc].filter((x) => /σ/.test(x)).length };
        }, v2)) };
      } finally { await ctx.close(); }
    };
    const a = await look(true), z = await look(false);
    ck(`iPhone 13, ${layout}, S&P 500 (rows with 1D σ in the answer): no line or column writes a σ (${a.sigma}), ${a.heads ? `no 1D σ header (${a.heads.filter((h) => /σ/.test(h)).length}), ` : ""}Movers' ${a.mv?.length} and Screener's ${a.sc?.length} lines as without it; no page errors`, a.sigma === 0 && (!a.heads || a.heads.every((h) => !/σ/.test(h))) && !!a.mv?.length && !!a.sc?.length && JSON.stringify(a.mv) === JSON.stringify(z.mv) && JSON.stringify(a.sc) === JSON.stringify(z.sc) && a.errs.length === 0 && z.errs.length === 0, { a: { ...a, mv: a.mv?.slice(0, 2), sc: a.sc?.slice(0, 2) }, z: { mv: z.mv?.slice(0, 2), sc: z.sc?.slice(0, 2), errs: z.errs } });
  }
  // IDX-3c (11 Dec 2026; the designer's W-10 rev 1, Ruling 5): on a phone neither layout draws NASDAQ 100's Contrib., its
  // captions or the head's five largest, nor TAIEX's line (no room on a line beside the name and the move), so each keeps
  // its Movers lines as they are for a list whose rows carry no share (`om_mock_weight` = "none", the page as before;
  // SCREENER's weight column, D-R14, does change with it): with every condition of Ruling 2 met on a computer (^NDX
  // booked on the members' day, `om_mock_ndx_close`), the new layout's Movers lines and the classic layout's MOVERS
  // table and head the same, and none of it in the page, drawn or not; on TAIEX's page, nothing of its line
  for (const [layout, v2] of [["the phone layout", "1"], ["the classic layout", "0"]]) {
    const look = async (id, flags) => {
      const ctx = await b.newContext({ ...devices["iPhone 13"] }); await keepFaces(ctx);
      await ctx.addInitScript(([v, fl]) => { try { localStorage.setItem("om_phone_v2", v); localStorage.setItem("om_idx", "1"); for (const [k, x] of Object.entries(fl)) localStorage.setItem(k, x); } catch {} }, [v2, flags]);
      const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      try {
        await p.goto(MOCK + `#equities/${id}`, { waitUntil: "networkidle" }); await p.waitForSelector(v2 === "1" ? ".mp-sec .mp-row" : "table.eqmv tbody tr"); await p.waitForTimeout(800);
        return { errs, ...(await p.evaluate((v2) => {
          const html = document.body.innerHTML, none = { cb: document.querySelectorAll(".c-cb, .c-cbcap, .mvwrap.cb, .src-opt").length, words: (html.match(/Contrib|5 largest by cap share|contribution not shown/g) ?? []).length };
          const title = document.querySelector(".mp-sec > h2 > span")?.textContent ?? document.querySelector('.panel[data-k="eq-index"] .phead .t')?.textContent ?? null;
          if (v2 === "1") { const lines = (t) => { const s = [...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 > span:first-child")?.textContent.startsWith(t)); return s ? [...s.querySelectorAll(".mp-row")].map((r) => r.innerText.replace(/\s+/g, " ").trim()) : null; };
            return { title, mv: lines("Movers"), ...none }; }
          const heads = (k) => [...document.querySelectorAll(`.panel[data-k="${k}"] thead th`)].map((th) => th.innerText.trim()), rows = (k) => [...document.querySelectorAll(`.panel[data-k="${k}"] tbody tr`)].map((r) => r.innerText.replace(/\s+/g, " ").trim());
          return { title, heads: heads("eq-movers"), mv: rows("eq-movers"), head: document.querySelector('.panel[data-k="eq-movers"] > .phead')?.innerText.replace(/\s+/g, " ").trim() ?? null, ...none };
        }, v2)) };
      } finally { await ctx.close(); }
    };
    const close = JSON.stringify({ pct: 1.2 }), a = await look("ndx", { om_mock_ndx_close: close }), z = await look("ndx", { om_mock_ndx_close: close, om_mock_weight: "none" }), t = await look("taiex", {});
    ck(`iPhone 13, ${layout}, NASDAQ 100 ("${a.title}") with every condition of the head's five largest met: no Contrib. or part in the page (${a.cb} elements, ${a.words} words), ${a.heads ? `MOVERS headed ${a.heads.join(" · ")}, ` : ""}Movers' ${a.mv?.length} lines${a.head ? " and MOVERS' head" : ""} as for a list with no shares; no page errors`,
      a.title === "NASDAQ 100" && a.cb === 0 && a.words === 0 && (!a.heads || JSON.stringify(a.heads) === JSON.stringify(z.heads)) && a.mv?.length === (v2 === "1" ? 20 : 30) && JSON.stringify(a.mv) === JSON.stringify(z.mv) && (v2 === "1" || a.head === z.head) && a.errs.length === 0 && z.errs.length === 0,
      { a: { ...a, mv: a.mv?.slice(0, 2) }, z: { heads: z.heads, mv: z.mv?.slice(0, 2), head: z.head, errs: z.errs } });
    ck(`iPhone 13, ${layout}, TAIEX ("${t.title}"): nothing of its contribution line in the page (${t.cb} elements, ${t.words} words); no page errors`, t.title === "TAIEX" && t.cb === 0 && t.words === 0 && t.errs.length === 0, { t: { title: t.title, cb: t.cb, words: t.words, head: t.head }, errs: t.errs });
  }
  // C1-FIX (11 Dec 2026): NASDAQ 100's list with a company of two share classes, each carrying the whole company's cap
  // (lib/mock.ts `om_mock_classes`), on the phone layout: one heat-map tile and one Movers line for it, its sector's move
  // its companies' moves each once (the larger class's share, the move of the more traded class), worked out here from
  // the answer; no Contrib.
  console.log("\n[EQUITIES, iPhone 13: a company of two share classes counted once (C1-FIX)]");
  { const ctx = await b.newContext({ ...devices["iPhone 13"] }); await keepFaces(ctx);
    await ctx.addInitScript(() => { try { localStorage.setItem("om_phone_v2", "1"); localStorage.setItem("om_idx", "1"); localStorage.setItem("om_mock_classes", "1"); } catch {} });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
    try {
      await p.goto(MOCK + "#equities/ndx", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-sec .mp-row"); await p.waitForTimeout(800);
      const r = await p.evaluate(async () => {
        const { mockAction } = await import("/orrery-market-monitor/src/lib/mock.ts"), F = await import("/orrery-market-monitor/src/lib/fmt.ts");
        const st = mockAction("index_stats", { idx: "NDX" }), rows = st.rows;
        const twin = rows.find((x) => rows.some((y) => x.symbol === `${y.symbol}B` && x.name === `${y.name} Class C Capital Stock`)) ?? null, best = twin ? rows.find((y) => twin.symbol === `${y.symbol}B`) : null;
        const head = [...document.querySelectorAll(".mp-sec > h2 > span:first-child")].map((e) => e.textContent).find((t) => t.startsWith("Sector performance")) ?? "", lab = head.split(" · ")[1] ?? "";
        const k = { "1D": "pct1d", "1W": "pct1w", "1M": "pct1m", "3M": "pct3m", "12M": "pct12m" }[lab];
        // each company once: the twin stands for nothing, the best mover's line (the more traded) for the company, at the
        // larger of the two shares
        let s = 0, w = 0; for (const x of rows) { if (x === twin || !best || (x.sector ?? "Other") !== best.sector || x[k] == null) continue; const ww = x === best ? Math.max(best.weight, twin.weight) : x.weight; s += x[k] * ww; w += ww; }
        const sec = [...document.querySelectorAll(".mp-sec")].find((e) => e.querySelector("h2 > span:first-child")?.textContent.startsWith("Sector performance"));
        const row = sec ? [...sec.querySelectorAll(".mp-row")].find((e) => e.querySelector(".n")?.textContent === best?.sector) : null;
        const mv = [...document.querySelectorAll(".mp-sec")].find((e) => e.querySelector("h2 > span:first-child")?.textContent.startsWith("Movers"));
        return { n: rows.length, pair: twin && best ? [best.symbol, twin.symbol] : null, sector: best?.sector ?? null, lab, want: w ? F.fmtPct(s / w, 1) : null, drawn: row ? row.querySelector(".mp-chg .fig")?.textContent.trim() ?? null : null,
          leaves: document.querySelectorAll(".tmap .tleaf").length, mvTwin: mv ? [...mv.querySelectorAll(".mp-row")].filter((e) => twin && e.innerText.includes(twin.symbol)).length : -1,
          cb: document.querySelectorAll(".c-cb, .c-cbcap, .mvwrap.cb, .src-opt").length, words: (document.body.innerHTML.match(/Contrib|5 largest by cap share/g) ?? []).length };
      });
      ck(`iPhone 13, NASDAQ 100 with ${r.pair?.join(" and ") ?? "no pair"} one company: the heat map ${r.leaves} tiles for ${r.n} lines (one per company); no Movers line of ${r.pair?.[1]} (${r.mvTwin}); Sector performance's ${r.sector} ${r.lab} "${r.drawn}", its companies each once as worked out here ("${r.want}"); no Contrib. (${r.cb} elements, ${r.words} words); no page errors`,
        !!r.pair && r.leaves === r.n - 1 && r.mvTwin === 0 && !!r.want && r.drawn === r.want && r.cb === 0 && r.words === 0 && errs.length === 0, { r, errs });
    } finally { await ctx.close(); }
  }

  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
