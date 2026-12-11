// Units and labels (19 Nov 2026; the designer's D-01, D-02, D-04, D-11, D-24 and D-30, and B-04's watchlist line):
// a yield on the watchlist moves in bp, the same figures as MARKETS; every phone change pill says its window; MOVERS
// has headed columns; σ is never a capital Σ and the 52-week column is a range in %, under one name everywhere; every
// watchlist row says what it is as of (an index member at today's print while its market trades, at a set clock: W-1,
// 24 Nov 2026); the phone's EQUITIES figures carry labels. Also: the page still reads a server
// older than these changes (it never shows a yield's change in per cent). And σ is never a capital Σ where a σ move is
// the newest alert: the header's line and its list, as painted (innerText), on a computer, in the one-screen layout and
// on a phone (the reviewer's F2, 20 Nov 2026). And on the seven EQUITIES pages (IDX-1a-2, 1 Dec 2026): no list's id as a
// word and no unsourced count in a head, a tooltip, a line or a card opened from them, on both layouts, with the market
// closed and open (D-I2, D-I3, D-R5; the designer's ruling of 1 Dec 2026, which keeps the phone's sticky line "SP500
// names" while the owner's Q1 is open, named; and, named too, the whole lines of the statistics' heads and FLOW BY
// SECTOR's, which keep live's words, "NDX constituents" and "NDX · USD", while the owner decides: L-B1 of the slice's
// check, where a name made a head taller and a table row left the first view); each weight column says what it is,
// with no date, "Wt %" kept on NASDAQ COMP while Q2 is open, and SCREENER's "Mkt cap" says why it has no unit (F-1,
// W-12; B-1 of the slice's check: the list's date is not the weights').
// Run from web/:  node e2e/run.cjs units-labels   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { routes } = require("./harness.cjs");
const MOCK = "http://localhost:5179/orrery-market-monitor/", FAKE = "http://localhost:5181/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const pick = (p, label) => p.locator(".pick", { has: p.locator(`.lbl:text-is("${label}")`) });
const sec = (p, startsWith) => p.locator(".mp-sec", { has: p.locator(`h2 > span:first-child:text-matches("^${startsWith}")`) });
const XL = { size: "XL", compact: false, v: 2 };
const AS_DATE = /^\d{1,2} [A-Z][a-z]{2}$/, AS_PRINT = /^(\d\d:\d\d|\d{1,2} [A-Z][a-z]{2} \d\d:\d\d)$/;
const STOCKS = ["7203.T", "NVDA", "6758.T", "7182.T", "AVGO"], INSTRUMENTS = ["^N225", "^SOX", "USDJPY=X", "^TNX", "GC=F"];
const utcDay = () => new Date().toISOString().slice(0, 10);
async function page(b, opts, prefs) {
  const ctx = await b.newContext(opts);
  if (prefs) await ctx.addInitScript((x) => { try { localStorage.setItem("om_prefs", JSON.stringify(x)); } catch {} }, prefs);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); return { ctx, p, errs };
}
// every change pill on a phone screen (or in one section): the figure, the window under it, whether either is cut
const pills = (scope) => scope.evaluateAll((els) => els.map((e) => { const f = e.querySelector(":scope > .fig"), w = e.querySelector(":scope > .w"); return { fig: f?.textContent ?? null, w: w?.textContent ?? null, cut: [f, w].some((x) => x && x.scrollWidth > x.clientWidth + 1), px: w ? parseFloat(getComputedStyle(w).fontSize) : 0 }; }));
// the cells of MARKETS' UST 10Y row and of the watchlist's ^TNX row, read in one page (both come from the same table)
async function tnxBoth(p) {
  await p.evaluate(() => { location.hash = "market"; }); await p.waitForSelector("table.mkt tbody tr:not(.cls)");
  const m = await p.evaluate(() => { const tr = [...document.querySelectorAll("table.mkt tbody tr:not(.cls)")].find((r) => r.children[0].textContent.startsWith("UST 10Y")); const c = [...tr.children].map((x) => x.textContent); return { last: c[1], d1: c[2], w1: c[4], m1: c[5], m3: c[6], m12: c[7], vs200: c[11] }; });   // 1D IN σ follows 1D (I-6)
  await p.evaluate(() => { location.hash = "watch"; }); await p.waitForSelector('.panel[data-k="wl"] tbody tr');
  const w = await p.evaluate(() => { const heads = [...document.querySelectorAll('.panel[data-k="wl"] thead th')].map((x) => x.textContent); const tr = [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].find((r) => r.querySelector("td.nm .mut").textContent === "^TNX"); const c = [...tr.children].map((x) => x.textContent), at = (h) => c[heads.indexOf(h)]; return { last: at("Last"), d1: at("1D"), w1: at("1W"), m1: at("1M"), m3: at("3M"), m12: at("12M"), vs200: at("vs 200D"), vs50: at("vs 50D") }; });
  return { m, w };
}

(async () => { const b = await chromium.launch();
  console.log("\n[MARKETS, computer 1440x900: σ and the 52-week range]");
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } });
    await p.goto(MOCK + "#market", { waitUntil: "networkidle" }); await p.waitForSelector("table.mkt tbody tr:not(.cls)");
    const h = await p.evaluate(() => { const ths = [...document.querySelectorAll("table.mkt thead th")], sig = ths.find((t) => t.querySelector(".sig")); const lbl = [...document.querySelectorAll(".pick .lbl")].find((l) => l.querySelector(".sig"));
      return { heads: ths.map((t) => t.innerText.replace(/\s+/g, " ")), sigCase: sig ? getComputedStyle(sig.querySelector(".sig")).textTransform : null, thCase: sig ? getComputedStyle(sig).textTransform : null, pick: lbl?.innerText.replace(/\s+/g, " ") ?? null, titles: ths.map((t) => t.title).join(" | "), cells: [...document.querySelectorAll("table.mkt tbody tr:not(.cls)")].map((tr) => tr.children[ths.findIndex((t) => /52W/.test(t.innerText))].textContent) }; });
    ck(`the σ column reads "σ VS 1M AVG" with a lower-case σ (computed text-transform ${h.sigCase} inside a ${h.thCase} header), and the drop-down "${h.pick}"`, h.heads.includes("σ VS 1M AVG") && !h.heads.some((x) => /Σ/.test(x)) && h.sigCase === "none" && h.thCase === "uppercase" && h.pick === "σ WINDOW", h.heads);
    ck(`the 52-week column is "52W RANGE" and every one of its ${h.cells.length} cells ends in "%"`, h.heads.includes("52W RANGE") && h.cells.length >= 10 && h.cells.every((c) => /^\d{1,3}%$/.test(c) || c === "–"), h.cells);
    ck("the headers' tooltips say bp for yields, nowhere percentage points", /bp for yields/.test(h.titles) && !/percentage point/i.test(h.titles), h.titles);
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  console.log("\n[WATCHLIST, computer 1440x900: a yield in bp, the same figures as MARKETS; every row's as-of]");
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } });
    await p.goto(MOCK + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector('.panel[data-k="wl"] tbody tr');
    let day = utcDay(), r = await tnxBoth(p); if (utcDay() !== day) r = await tnxBoth(p);   // the mock's history is drawn per UTC day: read both again if the day turned in between
    const keys = ["d1", "w1", "m1", "m3", "m12", "vs200"];
    ck(`^TNX's 1D to 12M and vs 200D end in "bp" and equal MARKETS' UST 10Y row (${keys.map((k) => r.w[k]).join(" ")})`, keys.every((k) => /bp$/.test(r.w[k]) && r.w[k] === r.m[k]) && r.w.vs50 === "–", r);
    ck(`its LAST is a yield level in % (${r.w.last}), the same as MARKETS' (${r.m.last}): one precision, the unit on both`, r.w.last === r.m.last && /^\d\.\d{3}%$/.test(r.w.last), r);
    const w = await p.evaluate(() => { const pn = document.querySelector('.panel[data-k="wl"]'), body = pn.querySelector(".pbody"), br = body.getBoundingClientRect(), heads = [...pn.querySelectorAll("thead th")].map((x) => x.innerText);
      const rows = [...pn.querySelectorAll("tbody tr")].map((tr) => { const c = tr.querySelector("td.asof"), cr = c.getBoundingClientRect(); return { sym: tr.querySelector("td.nm .mut").textContent, asof: c.textContent, tip: c.title, whole: c.scrollWidth <= c.clientWidth && cr.left >= br.left - 1 && cr.right <= br.right + 1, r52: tr.children[heads.indexOf("52W RANGE")].textContent }; });
      return { heads, rows, aux: pn.querySelector(".aux").textContent, over: body.scrollWidth - body.clientWidth, span: getComputedStyle(pn).gridColumnEnd }; });
    ck(`the AS OF column follows LAST (${w.heads.slice(3, 6).join(" · ")}); the 52-week column is "52W RANGE" in %, as on MARKETS and in the screener`, w.heads[3] === "LAST" && w.heads[4] === "AS OF" && w.heads.includes("52W RANGE") && !w.heads.includes("52W") && w.rows.every((x) => /^\d{1,3}%$|^–$/.test(x.r52)), w.heads);
    const bad = w.rows.filter((x) => !(STOCKS.includes(x.sym) ? AS_DATE.test(x.asof) && /close of/.test(x.tip) : INSTRUMENTS.includes(x.sym) ? AS_PRINT.test(x.asof) && /last print/.test(x.tip) : false) || !/^Yahoo Finance · /.test(x.tip) || !x.whole);
    ck(`every one of the ${w.rows.length} rows shows its as-of whole: a stock its close's date ("${w.rows[0].asof}"), a market instrument its last print ("${w.rows.find((x) => x.sym === "^TNX")?.asof}"), each with its source`, w.rows.length === 10 && bad.length === 0, bad);
    ck(`the panel names the source and the time zone ("${w.aux}"); MY NAMES spans the page and its table fits (${w.over}px over)`, /Yahoo Finance/.test(w.aux) && /times in SGT/.test(w.aux) && w.over <= 0, w);
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  console.log("\n[WATCHLIST, computer 1440x900 at text size XL: the as-of stays whole; ^TNX in bp]");
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, XL);
    await p.goto(MOCK + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector('.panel[data-k="wl"] tbody tr');
    const x = await p.evaluate(() => { const body = document.querySelector('.panel[data-k="wl"] .pbody'), br = body.getBoundingClientRect(); return [...body.querySelectorAll("td.asof")].map((c) => { const r = c.getBoundingClientRect(); return { t: c.textContent, whole: c.scrollWidth <= c.clientWidth && r.left >= br.left - 1 && r.right <= br.right + 1 }; }); });
    ck(`all ${x.length} as-of cells whole and in view`, x.length === 10 && x.every((c) => c.whole && (AS_DATE.test(c.t) || AS_PRINT.test(c.t))), x);
    const t = await p.evaluate(() => { const heads = [...document.querySelectorAll('.panel[data-k="wl"] thead th')].map((h) => h.textContent), tr = [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].find((r) => r.querySelector("td.nm .mut").textContent === "^TNX"), c = [...tr.children].map((x) => x.textContent); return { last: c[heads.indexOf("Last")], cells: ["1D", "1W", "1M", "3M", "12M", "vs 200D"].map((h) => c[heads.indexOf(h)]) }; });
    ck(`^TNX's changes end in "bp" (${t.cells.join(" ")}) and its LAST in "%" (${t.last})`, t.cells.every((c) => /bp$/.test(c)) && /%$/.test(t.last), t);
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  // W-1 (PM A's finding 1.3a, 24 Nov 2026): a Nikkei 225 or S&P 500 member on the watchlist is at today's quote while
  // its market trades, by that quote's time, as its own page is (and EQUITIES, whose rule it shares: supabase/functions/
  // _shared/intraday.ts freshQuote); otherwise at its booked close, by that session's date. Until then a member's row was
  // its booked close at every hour: Toyota read "close 23 Nov" (a holiday in Tokyo) while Tokyo traded and its page read
  // LIVE 09:30 SGT. The local copy at a set clock (om_mock_now), as the server reads its rows (_shared/watchrow.ts
  // watchRowFromStat); on a computer, on a phone and in the Home Screen app's frame (opened as phone-frame.cjs opens it).
  // The words beside a row are its market's session's (lib/opens.ts, as the R1 rule draws a row): "market closed" only
  // where that market is shut, a midday break included, with a print of today then by its time.
  console.log("\n[WATCHLIST at a set clock: an index member at today's quote while its market trades, as its own page (W-1)]");
  {
    // [what, om_mock_now, the names at a print of today, the names at a booked close with that session's date, the print's market shut]
    const CLOCKS = [
      ["Tue 24 Nov 10:50 JST, Tokyo open, New York shut", "2026-11-24T01:50:00Z", ["7203.T", "6758.T", "7182.T"], { NVDA: "23 Nov", AVGO: "23 Nov" }, false],
      ["Tue 24 Nov 11:50 JST, Tokyo's midday break", "2026-11-24T02:50:00Z", ["7203.T", "6758.T"], { NVDA: "23 Nov" }, true],
      ["Mon 23 Nov 10:40 ET, New York open, Tokyo shut (a holiday there)", "2026-11-23T15:40:00Z", ["NVDA", "AVGO"], { "7203.T": "20 Nov", "6758.T": "20 Nov", "7182.T": "20 Nov" }, false],
    ];
    const LAYOUTS = [["computer 1440x900", { viewport: { width: 1440, height: 900 } }, false], ["iPhone 13", { ...devices["iPhone 13"] }, false], ["the Home Screen app's frame, iPhone 15 Pro", { ...devices["iPhone 15 Pro"], viewport: { width: 393, height: 852 } }, true]];
    // the clock's day in Singapore as a tooltip writes it ("24 Nov 2026"), and the minutes of a time "09:30"
    const dm = (iso) => { const d = new Date(Date.parse(iso) + 8 * 3600e3); return `${d.getUTCDate()} ${d.toUTCString().slice(8, 11)} ${d.getUTCFullYear()}`; };
    const mins = (t) => { const m = /(\d\d):(\d\d)/.exec(t ?? ""); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
    for (const [lname, opts, home] of LAYOUTS) for (const [what, at, printed, closed, shut] of home ? CLOCKS.slice(0, 1) : CLOCKS) {
      const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
      await ctx.addInitScript(([at, home]) => {
        try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); if (home) localStorage.setItem("om_paper", "0"); } catch {}
        if (home) {   // the Home Screen app, as an iPhone reports it, for an account outside the paper book's preview list: the frame is every account's (phone-frame.cjs)
          Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
          const mm = window.matchMedia.bind(window);
          window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; };
        }
      }, [at, home]);
      const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
      const phone = lname !== "computer 1440x900";
      await p.goto(MOCK + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector(phone ? ".mp-row.starred" : '.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(500);
      // each row: its as-of as drawn (the AS OF cell, or the phone line's words after the symbol), the tooltip, whether it is whole
      const rows = await p.evaluate((phone) => Object.fromEntries(phone
        ? [...document.querySelectorAll(".mp-row.starred")].map((r) => { const st = r.querySelector(".mp-st"), [sym, ...rest] = st.textContent.split(" · "); return [sym, { as: rest.join(" · "), tip: r.title.replace(/^.*? \([^)]*\) · /, ""), whole: st.scrollWidth <= st.clientWidth + 1 }]; })
        : [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].map((tr) => { const c = tr.querySelector("td.asof"); return [tr.querySelector("td.nm .mut").textContent, { as: c.textContent, tip: c.title, whole: c.scrollWidth <= c.clientWidth + 1 }]; })), phone);
      const frame = home ? await p.evaluate(() => ({ on: document.documentElement.classList.contains("pframe"), box: document.getElementById("pscroll") ? getComputedStyle(document.getElementById("pscroll")).display : null })) : null;
      // the stock page of the first of each kind, each loaded afresh, so that its clock starts at the same moment again
      const page = {};
      for (const s of [printed[0], Object.keys(closed)[0]]) {
        await p.goto(MOCK + "#asset/" + s); await p.reload({ waitUntil: "networkidle" });
        await p.waitForFunction(() => document.querySelector(".asof .st")?.textContent, null, { timeout: 15000 }); await p.waitForTimeout(400);
        page[s] = await p.evaluate(() => { const e = document.querySelector(".asof .st").parentElement; return { label: e.querySelector(".st").textContent, text: e.textContent, tip: e.title }; });
      }
      const day = dm(at), pg = page[printed[0]];
      const asPrint = (r) => !!r && /^\d\d:\d\d$/.test(r.as) && r.whole && (shut ? new RegExp(`^Yahoo Finance · last print ${day} ${r.as} SGT · market closed · opens \\d\\d:\\d\\d SGT$`).test(r.tip) : r.tip === `Yahoo Finance · last print ${day} ${r.as} SGT`);
      const badP = printed.filter((s) => !asPrint(rows[s])), t0 = mins(rows[printed[0]]?.as), t1 = mins(pg.text);
      ck(`${lname}, ${what}: ${printed.join(", ")} at today's print by its time ("${printed.map((s) => rows[s]?.as).join('", "')}"; "${rows[printed[0]]?.tip}"), as ${printed[0]}'s page reads it ("${pg.text}")`,
        badP.length === 0 && pg.label === (shut ? "CLOSED" : "LIVE") && pg.tip.startsWith(`Yahoo Finance · last print ${day} `) && t1 - t0 >= 0 && t1 - t0 <= 1, { badP: badP.map((s) => [s, rows[s]]), page: pg });
      const badC = Object.entries(closed).filter(([s, d]) => { const r = rows[s]; return !r || r.as !== (phone ? `close ${d}` : d) || !r.whole || !new RegExp(`^Yahoo Finance · close of ${d} \\d{4} · market closed · opens `).test(r.tip); });
      const pc = page[Object.keys(closed)[0]];
      ck(`${lname}, ${what}: ${Object.keys(closed).join(", ")} at their booked close by its session's date, their market shut ("${Object.keys(closed).map((s) => rows[s]?.as).join('", "')}"; "${rows[Object.keys(closed)[0]]?.tip}"), as ${Object.keys(closed)[0]}'s page ("${pc.text}")`,
        badC.length === 0 && pc.label === "CLOSED", { badC: badC.map(([s]) => [s, rows[s]]), page: pc });
      ck(`${lname}, ${what}: ${home ? `the frame is on (pframe ${frame?.on}, #pscroll ${frame?.box}); ` : ""}no page errors`, (!home || (frame.on && frame.box === "block")) && errs.length === 0, { frame, errs });
      await ctx.close();
    }
  }

  console.log("\n[EQUITIES, computer: MOVERS headed; the screener's 52-week column]");
  for (const [name, prefs] of [["1440x900", null], ["1440x900 XL", XL]]) {
    const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, prefs);
    await p.goto(MOCK + "#equities", { waitUntil: "networkidle" }); await p.waitForSelector("table.eqmv tbody tr");
    const m = await p.evaluate(() => { const pn = [...document.querySelectorAll(".panel")].find((x) => x.querySelector(".t")?.textContent === "MOVERS");
      return { titles: [...pn.querySelectorAll(".minih")].map((x) => x.innerText), lists: [...pn.querySelectorAll("table.eqmv")].map((t) => ({ heads: [...t.querySelectorAll("thead th")].filter((th) => th.getBoundingClientRect().width > 0).map((th) => th.innerText), rows: t.querySelectorAll("tbody tr").length, cut: [...t.querySelectorAll("td.num")].filter((c) => c.scrollWidth > c.clientWidth + 1).length, cssW: Math.round(t.closest(".mvwrap").getBoundingClientRect().width / (parseFloat(getComputedStyle(document.body).zoom) || 1)) })),
        screener: [...document.querySelectorAll(".panel")].find((x) => x.querySelector(".t")?.textContent === "SCREENER").querySelector("thead").innerText }; });
    // the sixth header, 1D σ, since IDX-2σb (11 Dec 2026): the local copy's lists carry each member's 1D in σ, as the server's
    // do since then (e2e/sigma-moves.cjs holds the column's figures, its tooltips and a server from before)
    if (!prefs) ck(`MOVERS: ${m.lists.length} lists "${m.titles.join('", "')}", each with six headers, the fifth 1W, the sixth 1D σ (${m.lists[0].heads.join(" · ")})`, m.titles.join() === "TOP 15 BY 1D,BOTTOM 15 BY 1D" && m.lists.length === 2 && m.lists.every((l) => l.heads.join() === "NAME,SECTOR,LAST,1D,1W,1D σ" && l.rows === 15 && l.cut === 0), m);
    else ck(`MOVERS at XL: a list ${m.lists[0].cssW} CSS px wide drops its SECTOR column first (${m.lists[0].heads.join(" · ")}); no figure cut`, m.lists.every((l) => l.heads.join() === "NAME,LAST,1D,1W,1D σ" && l.cut === 0), m);
    if (!prefs) ck("the screener's 52-week column is \"52W RANGE\"", /\b52W RANGE\b/.test(m.screener) && !/52W POS/.test(m.screener), m.screener);
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  for (const dev of ["iPhone SE (3rd gen)", "iPhone 13"]) {
    console.log(`\n[phone, ${dev}: every change pill says its window; one name for σ and the 52-week range]`);
    const { ctx, p, errs } = await page(b, { ...devices[dev] });
    await p.goto(MOCK + "#market", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row"); await p.evaluate(() => document.querySelector("#mockbar")?.style.setProperty("display", "none"));
    let ps = await pills(p.locator(".mp-chg"));
    // Since 21 Nov 2026 (B-32) a line whose figure is not of today in Singapore names its day there in place of "1D"
    // ("20 Nov": a yield published a day late, a market shut since an earlier day); a live line is today's and says
    // "1D". Which lines carry a day turns on the machine's day here, so the rule is checked, not a count.
    const live = await p.evaluate(() => [...document.querySelectorAll(".mp-row.inst")].filter((r) => r.querySelector(".mp-st .live, .mp-st .delay")).map((r) => ({ n: r.querySelector(".n").textContent, w: r.querySelector(".mp-chg .w").textContent })));
    const DAY = /^\d{1,2} [A-Z][a-z]{2}$/, days = ps.filter((x) => x.w !== "1D");
    ck(`MARKETS: all ${ps.length} pills say their window or their day under the figure ("1D" on ${ps.length - days.length}, the day of a figure that is not today's on ${days.length}${days[0] ? `: "${days[0].w}"` : ""}), every live line "1D" (${live.length}), at ${Math.min(...ps.map((x) => x.px))}px or more, nothing cut`, ps.length >= 15 && ps.every((x) => (x.w === "1D" || DAY.test(x.w ?? "")) && !x.cut && x.px >= 11) && live.length >= 5 && live.every((x) => x.w === "1D"), { odd: ps.filter((x) => !(x.w === "1D" || DAY.test(x.w ?? "")) || x.cut).slice(0, 3), live: live.filter((x) => x.w !== "1D") });
    await p.locator(".mp-head .pick select").selectOption("1W"); await p.waitForTimeout(300); ps = await pills(p.locator(".mp-chg"));
    const ust = await p.locator(".mp-row", { hasText: "UST 10Y" }).first().locator(".mp-chg .fig").textContent();
    ck(`Period -> 1W: every pill now says "1W"; UST 10Y's in bp (${ust})`, ps.every((x) => x.w === "1W") && /bp$/.test(ust), ps.filter((x) => x.w !== "1W").slice(0, 3));
    await p.locator(".mp-row", { hasText: "UST 10Y" }).first().tap(); await p.waitForSelector(".mp-item.open .mp-grid");
    const tiles = await p.evaluate(() => [...document.querySelectorAll(".mp-item.open .mp-grid")].pop().innerText.split("\n").filter(Boolean));
    // under the 1D in σ, the last session's with its date (B-32: a phone has no tooltip, so every line's is read here)
    ck(`the opened line's statistics, 1D in σ first (I-6) with the last session's under it (B-32): ${tiles.join(" · ")}`, tiles[0] === "1D in σ" && /^[+-]?\d+\.\dσ$|^–$/.test(tiles[1]) && /^last session ([+-]?\d+\.\dσ|–) · \d{1,2} [A-Z][a-z]{2}$/.test(tiles[2]) && tiles[3] === "σ vs 1M avg" && /^[+-]?\d+\.\dσ$|^–$/.test(tiles[4]) && tiles[5] === "52W range" && /^\d{1,3}%$/.test(tiles[6]) && tiles[7] === "vs 200D" && /bp$/.test(tiles[8]), tiles);
    await p.evaluate(() => { location.hash = "rates"; }); await p.waitForSelector(".mp-sec .mp-row"); await p.waitForTimeout(300);
    await p.locator(".mp-head .pick select").selectOption("3M"); await p.waitForTimeout(300); ps = await pills(p.locator(".mp-chg"));
    ck(`RATES & FX: Period -> 3M, all ${ps.length} pills say "3M"`, ps.length >= 6 && ps.every((x) => x.w === "3M" && !x.cut), ps.filter((x) => x.w !== "3M").slice(0, 3));

    await p.evaluate(() => { location.hash = "equities"; }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(500);
    const eq = async () => ({ index: await pills(sec(p, "NIKKEI 225").locator(".mp-chg")), drivers: await pills(sec(p, "Drivers").locator(".mp-chg")), sectors: await pills(sec(p, "Sector performance").locator(".mp-chg")), movers: await pills(sec(p, "Movers").locator(".mp-chg")), screener: await pills(sec(p, "Screener").locator(".mp-chg")) });
    let e = await eq(); const all = Object.values(e).flat();
    ck(`EQUITIES: ${all.length} pills, every one with its window: the index, its drivers and the sectors 12M (the Period), the movers 1D, the screener's 1D`, e.index.length === 1 && e.drivers.length === 4 && [...e.index, ...e.drivers, ...e.sectors].every((x) => x.w === "12M") && e.movers.length === 20 && e.movers.every((x) => x.w === "1D") && e.screener.length === 30 && e.screener.every((x) => x.w === "1D") && all.every((x) => !x.cut && x.px >= 11), Object.fromEntries(Object.entries(e).map(([k, v]) => [k, [...new Set(v.map((x) => x.w))]])));
    await pick(p, "Period").locator("select").selectOption("1M"); await p.waitForTimeout(500); e = await eq();
    ck("Period -> 1M: the index, its drivers and the sectors now say 1M; the movers still 1D", [...e.index, ...e.drivers, ...e.sectors].every((x) => x.w === "1M") && e.movers.every((x) => x.w === "1D"), Object.fromEntries(Object.entries(e).map(([k, v]) => [k, [...new Set(v.map((x) => x.w))]])));
    const sc = sec(p, "Screener"), sort = sc.locator(".pick", { has: p.locator('.lbl:text-is("Sort by")') }).locator("select");
    const opts = await sort.locator("option").allTextContents();
    await sort.selectOption("pos52"); await p.waitForTimeout(300); const r52 = await pills(sc.locator(".mp-chg"));
    await sort.selectOption("mcap"); await p.waitForTimeout(300); const rmc = await pills(sc.locator(".mp-chg"));
    await sort.selectOption("mf_net"); await p.waitForTimeout(300); const rmf = await pills(sc.locator(".mp-chg"));
    ck(`the screener sorted by something other than a change names it under the figure: "${r52[0].w}" (${r52[0].fig}), "${rmc[0].w}" (${rmc[0].fig}), "${rmf[0].w}"; its sort option reads "52W range"`, opts.includes("52W range") && !opts.some((o) => /52w position/i.test(o)) && r52.every((x) => x.w === "52W RANGE" && /^\d{1,3}%$|^–$/.test(x.fig) && !x.cut) && rmc.every((x) => x.w === "MKT CAP" && !x.cut) && rmf.every((x) => x.w === "NET FLOW" && !x.cut), { opts, r52: r52.slice(0, 2), rmc: rmc.slice(0, 2) });
    const fl = await sec(p, "Flow by sector").locator(".fl-row:not(.tot) .b").evaluateAll((es) => es.map((b) => [...b.querySelectorAll("small")].map((s) => s.textContent + ":" + parseFloat(getComputedStyle(s).fontSize)).join(",")));
    ck(`flow by sector: every figure labelled ("${fl[0]}")`, fl.length >= 5 && fl.every((x) => x === "net flow:11,1D:11"), fl.slice(0, 3));
    const sh = await sec(p, "Short interest").evaluate((s) => ({ heads: [...s.querySelectorAll("table.secT thead")].map((t) => [...t.querySelectorAll("th")].filter((th) => th.getBoundingClientRect().width > 0).map((th) => th.textContent).join(" · ")), px: Math.min(...[...s.querySelectorAll("table.secT th")].filter((th) => th.getBoundingClientRect().width > 0).map((th) => parseFloat(getComputedStyle(th).fontSize))), dates: [...s.querySelectorAll(".nb")].map((n) => ({ t: n.textContent, lines: n.getClientRects().length })) }));
    ck(`short interest: headed tables (${sh.heads.join(" | ")}, at ${sh.px}px), and each of its ${sh.dates.length} dates on one line`, sh.heads.join(" | ") === "Name · Holders · % of shares | Sector · Turnover · Short %" && sh.px >= 11 && sh.dates.length >= 3 && sh.dates.every((d) => /^\d{1,2} [A-Z][a-z]{2} \d{4}$/.test(d.t) && d.lines === 1), sh);

    await p.evaluate(() => { location.hash = "market"; }); await p.waitForSelector(".mp-row"); await p.locator(".mp-head .pick select").selectOption("12M"); await p.waitForTimeout(300);
    const mk12 = await p.locator(".mp-row", { hasText: "UST 10Y" }).first().locator(".mp-chg .fig").textContent();
    await p.locator(".mp-head .pick select").selectOption("1D"); await p.waitForTimeout(300);
    const mk1 = await p.locator(".mp-row", { hasText: "UST 10Y" }).first().locator(".mp-chg .fig").textContent();
    await p.evaluate(() => { location.hash = "watch"; }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(300);
    const lines = await p.evaluate(() => [...document.querySelectorAll(".mp-row.starred")].map((r) => ({ st: r.querySelector(".mp-st").textContent, px: r.querySelector(".mp-px").textContent, fig: r.querySelector(".mp-chg .fig").textContent, w: r.querySelector(".mp-chg .w").textContent, cut: r.querySelector(".mp-st").scrollWidth > r.querySelector(".mp-st").clientWidth + 1 })));
    const tnx = lines.find((x) => x.st.startsWith("^TNX · ")), badLine = lines.filter((x) => { const [sym, ...rest] = x.st.split(" · "), as = rest.join(" · "); return STOCKS.includes(sym) ? !/^close \d{1,2} [A-Z][a-z]{2}$/.test(as) : !AS_PRINT.test(as); });
    ck(`WATCHLIST: every line says what it is as of ("${lines[0].st}", "${tnx?.st}"), whole`, lines.length === 10 && badLine.length === 0 && lines.every((x) => !x.cut), badLine);
    ck(`its pills say "1D"; ^TNX's level ends in % (${tnx?.px}) and its change is MARKETS' own in bp (${tnx?.fig})`, lines.every((x) => x.w === "1D") && /%$/.test(tnx?.px ?? "") && tnx?.fig === mk1, { tnx, mk1 });
    await pick(p, "Period").locator("select").selectOption("pct12m"); await p.waitForTimeout(300);
    const l12 = await p.evaluate(() => [...document.querySelectorAll(".mp-row.starred")].map((r) => ({ st: r.querySelector(".mp-st").textContent, fig: r.querySelector(".mp-chg .fig").textContent, w: r.querySelector(".mp-chg .w").textContent })));
    ck(`Period -> 12M: every pill says "12M"; ^TNX ${l12.find((x) => x.st.startsWith("^TNX"))?.fig}, as MARKETS' 12M`, l12.every((x) => x.w === "12M") && l12.find((x) => x.st.startsWith("^TNX"))?.fig === mk12, { l12: l12.slice(8), mk12 });
    ck(`the sources under the list ("${await p.locator("#wl-src").textContent()}")`, /^Source: Yahoo Finance\./.test(await p.locator("#wl-src").textContent()));
    if (dev === "iPhone 13") {   // no pill anywhere without its window: every tab and both kinds of stock page
      const seen = [];
      for (const h of ["market", "news", "research", "equities", "rates", "watch", "asset/7203.T", "asset/NVDA"]) {
        await p.evaluate((h) => { location.hash = h; }, h); await p.waitForTimeout(900);
        const ps2 = await pills(p.locator(".mp-chg")); seen.push({ h, n: ps2.length, bare: ps2.filter((x) => !x.w).length });
      }
      ck(`on every tab and stock page, every pill carries its window (${seen.map((s) => `${s.h} ${s.n}`).join(", ")})`, seen.every((s) => s.bare === 0) && seen.filter((s) => s.n > 0).length >= 4, seen);
    }
    ck("no page errors", errs.length === 0, errs); await ctx.close();
  }

  console.log("\n[an older server's answer (before 19 Nov 2026): a yield shows dashes, never a per cent; the as-of is read from its form]");
  const OLD = [
    { symbol: "7203.T", name: "Toyota Motor Corp", kind: "Stock", sector: "Transportation", ccy: "JPY", last: 3120.5, asOf: "2026-11-18", pct1d: 1.84, pct1w: 3.1, pct1m: -4.2, pct3m: 7.5, pct12m: 17.7, vs50: 2.2, vs200: 5.5, pos52: 68.4, mcap: 4e12, earningsAt: null, earningsEst: null, isYield: false },
    { symbol: "^N225", name: "Nikkei 225", kind: "Equities", sector: null, ccy: "JPY", last: 57434.77, asOf: "2026-11-18T00:00:00Z", pct1d: -1.1, pct1w: -1.9, pct1m: 2.5, pct3m: -4.5, pct12m: -10.6, vs50: null, vs200: -3.3, pos52: 39, mcap: null, earningsAt: null, earningsEst: null, isYield: false },
    { symbol: "^TNX", name: "UST 10Y yield", kind: "Fixed income", sector: null, ccy: "USD", last: 4.859, asOf: new Date(Date.now() - 60e3).toISOString(), pct1d: 0.4, pct1w: 0.68, pct1m: -0.92, pct3m: 1.64, pct12m: 3.84, vs50: null, vs200: null, pos52: 54, mcap: null, earningsAt: null, earningsEst: null, isYield: true },
  ];
  const oldRoutes = async (p) => { await routes(p); await p.route("**/fakeapi?*", (r) => { const a = new URL(r.request().url()).searchParams.get("action"); const ok = (body) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
    if (a === "watch_syms") return ok({ symbols: OLD.map((x) => x.symbol) }); if (a === "watch_list") return ok({ rows: OLD }); if (a === "watch_feed") return ok({ alerts: [], news: [], research: [] }); return r.fallback(); }); };
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }); await oldRoutes(p);
    await p.goto(FAKE + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector('.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(300);
    const o = await p.evaluate(() => { const heads = [...document.querySelectorAll('.panel[data-k="wl"] thead th')].map((x) => x.textContent); return Object.fromEntries([...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].map((tr) => { const c = [...tr.children].map((x) => x.textContent), at = (h) => c[heads.indexOf(h)]; return [tr.querySelector("td.nm .mut").textContent, { asof: at("As of"), cells: ["1D", "1W", "1M", "3M", "12M", "vs 200D"].map(at), last: at("Last") }]; })); });
    ck(`computer: ^TNX's changes are dashes, none a per cent (${o["^TNX"].cells.join(" ")}); its level ${o["^TNX"].last}`, o["^TNX"].cells.every((c) => c === "–") && o["^TNX"].last === "4.859%", o["^TNX"]);
    ck(`a stock's date and a close stamped at midnight UTC read as closes ("${o["7203.T"].asof}", "${o["^N225"].asof}"); a print by its time ("${o["^TNX"].asof}"); prices keep their per cent`, o["7203.T"].asof === "18 Nov" && o["^N225"].asof === "18 Nov" && AS_PRINT.test(o["^TNX"].asof) && o["7203.T"].cells[0] === "+1.8%", o);
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }
  { const { ctx, p, errs } = await page(b, { ...devices["iPhone 13"] }); await oldRoutes(p);
    await p.goto(FAKE + "?phone=new#watch", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(300);
    const o = await p.evaluate(() => [...document.querySelectorAll(".mp-row.starred")].map((r) => ({ st: r.querySelector(".mp-st").textContent, fig: r.querySelector(".mp-chg .fig").textContent, w: r.querySelector(".mp-chg .w").textContent })));
    ck(`phone: ^TNX's pill is a dash with its window, the Nikkei 225's line reads its close (${o.map((x) => `${x.st}: ${x.fig} ${x.w}`).join("; ")})`, o.length === 3 && o[2].fig === "–" && o[2].w === "1D" && o[1].st === "^N225 · close 18 Nov" && o[0].st === "7203.T · close 18 Nov", o);
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  console.log("\n[a σ move as the newest alert: the header's line and its list keep σ lower case (the reviewer's F2)]");
  { const now = Date.now(), at = (min) => new Date(now - min * 60e3).toISOString();
    const rows = [{ id: 902, at: at(5), d: at(5).slice(0, 10), symbol: "USDJPY=X", name: "USD/JPY", kind: "sigma", pct: 1.57, price: 158.4, market: "FX", msg: "USD/JPY +1.6% · 2.7σ · 158.400", url: null, sigma: 2.7, note: "σ of 63 daily changes to 19 Nov 2026 · Yahoo Finance (stand-in)" },
      { id: 901, at: at(65), d: at(65).slice(0, 10), symbol: "^N225", name: "Nikkei 225", kind: "index", pct: -3.4, price: 57434.77, market: "TSE", msg: "Nikkei 225 down 3.4%", url: null }];
    for (const [name, opts, prefs, hash] of [["computer 1440x900", { viewport: { width: 1440, height: 900 } }, null, "#news"], ["computer 1280x720, one screen", { viewport: { width: 1280, height: 720 } }, { size: "AUTO", compact: true, v: 2 }, "#news"], ["iPhone 13", { ...devices["iPhone 13"] }, null, "?phone=new#news"]]) {
      const { ctx, p, errs } = await page(b, opts, prefs); await routes(p);
      await p.route("**/fakeapi?*", (r) => (new URL(r.request().url()).searchParams.get("action") === "alerts" ? r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ rows }) }) : r.fallback()));
      await p.goto(FAKE + hash, { waitUntil: "networkidle" }); await p.waitForSelector("#alerts .alrt"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
      const line = (await p.locator("#alerts .alrt").innerText()).replace(/\s+/g, " ").trim();
      await p.locator("#alerts .alrt").click(); await p.waitForSelector(".aldrop .minih");
      // a phone's list has a short head and its rules as a note under the rows (the designer's D-63): the σ is read there
      const head = (await p.locator(".aldrop .minih").innerText()).replace(/\s+/g, " ").trim(), list = await p.locator(".aldrop").innerText(), rules = name.startsWith("iPhone") ? await p.locator(".aldrop .alrules").innerText() : head;
      ck(`${name}: the line, a σ move newest, reads "${line}"; the list's head "${head.slice(0, 100)}…"; no capital Σ in either`, !/Σ/.test(line) && /2\.7σ/.test(line) && (name.startsWith("iPhone") || /σ MOVE/.test(line)) && !/Σ/.test(list) && /σ moves from 2\.5σ/i.test(rules) && /TIMES IN SGT/.test(head), { line, head, rules });
      ck(`${name}: no page errors`, errs.length === 0, errs); await ctx.close();
    } }

  console.log("\n[the legend]");
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } });
    await p.goto(MOCK + "#market", { waitUntil: "networkidle" }); await p.locator("#help-ctl").click(); await p.waitForSelector(".helpbox");
    const t = await p.locator(".helpbox").innerText();
    ck("it names σ vs 1M avg and the 52W range, says bp for yields, and never percentage points or a capital Σ", /σ vs 1M avg/.test(t) && /52W range/.test(t) && /0% is the low, 100% the high/.test(t) && /bp for yields/.test(t) && /window \(1D, 1W/.test(t) && !/percentage point/i.test(t) && !/Σ/.test(t), t.slice(0, 400));
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  // IDX-1a-2 (1 Dec 2026): names, not ids (D-I3, D-R5), and no count no source gives (D-I2), on every EQUITIES page. The
  // lookbehind keeps the Yahoo symbol "^HSI", which HANG SENG's head and SHANGHAI COMP's drivers draw (the designer's
  // ruling of 1 Dec 2026). The phone's sticky line (.mp-head .mp-asof) keeps live's "SP500 names" until the owner answers
  // Q1: its own text is the one exception there; the tooltips inside it are read all the same. On a computer the whole
  // lines of SECTOR PERFORMANCE, FLOW BY SECTOR, MOVERS, MARKET BREADTH, HEAT MAP and SCREENER keep live's words, the
  // list's id, while the owner decides (L-B1 of the slice's check: in the scrolling layout a name made FLOW's or
  // SECTOR PERFORMANCE's head one line taller on some pages and pushed a whole table row out of the first view): those
  // words are checked to be live's, and taken out of what is scanned, there and in the head's tooltip (the whole line).
  console.log("\n[EQUITIES, both layouts, market closed and open: names, not ids; no unsourced count; the weights named]");
  { const ID = /(?<![\^\w])(SP500|NK225|NDX|KOSPI200|HSI|SSE180)\b/, COUNT = /~\d,\d{3}/;
    const PAGES = ["topix", "nk225", "spx", "ixic", "kospi", "hsi", "sse"], NOW = "2026-11-23T23:10:00Z";
    const LIST = { topix: ["TOPIX", "JPY"], nk225: ["NK225", "JPY"], spx: ["SP500", "USD"], ixic: ["NDX", "USD"], kospi: ["KOSPI200", "KRW"], hsi: ["HSI", "HKD"], sse: ["SSE180", "CNY"] };
    const hits = (texts) => texts.filter((t) => ID.test(t) || COUNT.test(t)).map((t) => t.slice(0, 160));
    for (const live of [false, true]) {
      const desk = [], phone = [], weights = {}, keptBad = [], keptSeen = [];
      { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, { size: "AUTO", compact: false, v: 2 });
        await ctx.addInitScript(([at, live]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_paper", "0"); if (live) localStorage.setItem("om_mock_live", "1"); } catch {} }, [NOW, live]);
        for (const id of PAGES) {
          await p.goto(MOCK + `#equities/${id}`, { waitUntil: "networkidle" }); await p.waitForSelector(".panel[data-k='eq-screener'] table"); await p.waitForTimeout(300);
          const r = await p.evaluate(([list, ccy]) => { const g = document.querySelector("#grid") ?? document.body;
            const stats = `${list} constituents`, KEPT = { "eq-sectors": stats, "eq-movers": stats, "eq-breadth": stats, "eq-heat": stats, "eq-screener": stats, "eq-flow": `${list} · ${ccy}` };
            const flat = (e) => { const c = e.cloneNode(true); c.querySelectorAll(".badge").forEach((x) => x.replaceWith(` ${x.textContent} `)); return c.textContent.replace(/\s+/g, " ").trim(); };
            const kOf = (e) => e.closest(".panel")?.dataset.k, kept = {};
            const heads = [...g.querySelectorAll(".phead")].map((e) => { const k = kOf(e); if (!KEPT[k]) return e.textContent; const long = e.querySelector(":scope > .aux > .src-long"); kept[k] = long ? flat(long) : null; return e.textContent.replace(KEPT[k], ""); });
            const titles = [...g.querySelectorAll("[title]")].map((e) => { const t = e.getAttribute("title"), k = kOf(e); return KEPT[k] && e.matches(".phead > .aux") ? t.replace(KEPT[k], "") : t; });
            const th = (pk, re) => [...document.querySelectorAll(`.panel[data-k='${pk}'] thead th`)].filter((e) => re.test(e.textContent)).map((e) => [e.textContent, e.title]);
            return { texts: [...heads, ...titles], w: th("eq-sectors", /%/), cap: th("eq-screener", /^Mkt cap/), sectors: [...document.querySelectorAll(".panel[data-k='eq-sectors'] .phead .aux [title]")].map((e) => e.title).find((t) => /^GICS /.test(t)) ?? null, capPct: /Cap %/.test(document.body.textContent), kept }; }, LIST[id]);
          desk.push(...hits(r.texts).map((t) => `${id}: ${t}`)); weights[id] = r;
          // L-B1: live's words at the start of each of the six whole lines
          const [list, ccy] = LIST[id], want = (k) => (k === "eq-flow" ? `${list} · ${ccy} · ` : live ? `INTRADAY ${list} constituents · 1D at ` : `${list} constituents · closes of `);
          for (const k of ["eq-sectors", "eq-flow", "eq-movers", "eq-breadth", "eq-heat", "eq-screener"]) if (!(r.kept[k] ?? "").startsWith(want(k))) keptBad.push(`${id} ${k}: "${(r.kept[k] ?? "none").slice(0, 90)}"`);
          keptSeen.push(`${id} "${(r.kept["eq-flow"] ?? "").split(" · ").slice(0, 2).join(" · ")}"`);
        }
        ck(`a computer, market ${live ? "open" : "closed"}: no list's id as a word and no "~3,000"-like count in the seven pages' heads, lines and tooltips (${desk.length} found), live's words kept in six whole lines apart`, desk.length === 0 && errs.length === 0, { desk: desk.slice(0, 12), errs });
        ck(`L-B1: the whole lines of SECTOR PERFORMANCE, FLOW BY SECTOR, MOVERS, MARKET BREADTH, HEAT MAP and SCREENER keep live's words on the seven pages, market ${live ? "open" : "closed"} (${keptSeen.join(", ")}): no head is wider than live's while the owner decides`, keptBad.length === 0, keptBad);
        await ctx.close(); }
      { const ctx = await b.newContext({ ...devices["iPhone 13"] }); await ctx.addInitScript(([at, live]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_paper", "0"); localStorage.setItem("om_a2hs_hide", "1"); if (live) localStorage.setItem("om_mock_live", "1"); } catch {} }, [NOW, live]);
        const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); const kept = [];
        for (const id of PAGES) {
          await p.goto(MOCK + `?phone=new#equities/${id}`, { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(300);
          const r = await p.evaluate(() => { const head = document.querySelector(".mp-head").cloneNode(true); const asof = head.querySelector(".mp-asof"); const keep = asof ? [...asof.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join("") : ""; asof?.querySelectorAll(":scope > *:not([title])").forEach((x) => x.remove()); asof?.childNodes.forEach((n) => { if (n.nodeType === 3) n.nodeValue = ""; });
            return { keep, texts: [head.textContent, ...[...document.querySelectorAll(".mp-sec > h2")].map((e) => e.textContent), ...[...document.querySelectorAll(".mp [title], .mp-head [title]")].map((e) => e.getAttribute("title"))] }; });
          kept.push(`${id} "${r.keep.trim()}"`);
          // the cards that open from the sections' source lines
          const cards = [];
          for (let i = 0; i < await p.locator(".mp-sec h2 .psrc").count(); i++) { const l = p.locator(".mp-sec h2 .psrc").nth(i); await l.scrollIntoViewIfNeeded(); await l.tap(); await p.waitForSelector(".sheet", { timeout: 4000 }).catch(() => {}); cards.push(await p.evaluate(() => document.querySelector(".sheet")?.textContent ?? "")); if (await p.locator(".sheet-head .x").count()) { await p.locator(".sheet-head .x").tap(); await p.waitForTimeout(250); } }
          phone.push(...hits([...r.texts, ...cards]).map((t) => `${id}: ${t}`));
        }
        ck(`a phone, market ${live ? "open" : "closed"}: no list's id as a word and no unsourced count in the seven pages' heads, section heads, lines, tooltips and source cards (${phone.length} found); the sticky line keeps live's words while the owner's Q1 is open (${kept.join(", ")})`, phone.length === 0 && errs.length === 0, { phone: phone.slice(0, 12), errs });
        await ctx.close(); }
      if (!live) {
        const ndx = weights.ixic, nk = weights.nk225, cap = PAGES.map((id) => weights[id].cap[0]?.[1]);
        ck(`the weight columns say what they are: NASDAQ COMP's "${ndx.w.map((x) => x[0]).join(", ")}" ("${ndx.w[0]?.[1]}"), NIKKEI 225's "${nk.w[0]?.[0]}" ("${nk.w[0]?.[1]}"); no "Cap %" yet (the owner's Q2); SECTOR PERFORMANCE's tooltip by list; SCREENER's Mkt cap: "${cap[0]}"`,
          ndx.w.some((x) => x[0] === "Wt %" && x[1] === "Each sector's share of the market caps in Nasdaq's list; worked out by the Monitor. Sector moves are weighted by it. Not the Nasdaq 100's own weights, which are not read.") && nk.w.some((x) => x[0] === "Wt %" && x[1] === "Nikkei's published weights, Nikkei 225 weights file")
            && PAGES.every((id) => weights[id].w.filter((x) => /^Mkt cap %/i.test(x[0])).every((x) => /^Each sector's share of the members' market caps from Yahoo Finance's quotes of \d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT$/.test(x[1])) && !weights[id].capPct)
            && cap.every((t) => t === "Yahoo Finance's market cap. Its currency is not known here, so this column shows no unit.")
            && weights.spx.sectors === "GICS sectors as Wikipedia's S&P 500 list gives them. Sector moves are weighted by market cap (Yahoo Finance)." && weights.nk225.sectors === "GICS sector names from Yahoo Finance's classification. Sector moves are weighted by Nikkei's published weights." && weights.ixic.sectors === "GICS sector names: from Wikipedia's S&P 500 list where the name is in it, else Yahoo Finance's classification mapped to GICS names. Sector moves are weighted by each sector's share of the market caps in Nasdaq's list." && ["topix", "kospi", "hsi", "sse"].every((id) => weights[id].sectors === "GICS sector names from Yahoo Finance's classification. Sector moves are weighted by market cap (Yahoo Finance)."),
          Object.fromEntries(PAGES.map((id) => [id, { w: weights[id].w, cap: weights[id].cap, sectors: weights[id].sectors, capPct: weights[id].capPct }])));
      }
    } }

  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
