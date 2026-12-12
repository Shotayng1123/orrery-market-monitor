// Moves in σ and alerts on them (I-6, 20 Nov 2026; B-06 (a), B-03 (1)) with B-27 (a future names its contract, and its
// roll day is kept out of moves, volatility, σ and the σ alerts), on the local copy's stand-in rows:
//   - MARKETS on a computer: MOVERS IN σ (ten cells, largest |σ| first, each a link, the alert line marked) and the
//     1D IN σ column right after 1D, sorted by |σ| within each class bar and back; the official yield's day "measured on
//     its close (published a day late)"; gold's stand-in roll day: its 1D within the new contract, marked ROLL, no jump in σ;
//   - the one-screen layout (the strip is the first row, names and σ on one line) and text size XL (two rows of five);
//   - MARKETS on a phone: Movers in σ first, a row of 144 x 76 cards that moves sideways, the third cut at the edge, the
//     as-of in its head, the morning note and the install line under it; an opened row's 1D in σ;
//   - the header's alert list: the stand-in 2.7σ USD/JPY move with its σ, its window and its source; WATCHLIST's alerts on
//     my names, both layouts: a σ move with its kind, window and source under its line and its σ as its figure (a yield's
//     too), and one under 2.5σ not listed (the server's rule; the reviewer's F3, 20 Nov 2026);
//   - the strip's head names its as-of (S1); a future's tooltip says its changes of contract are left out from when the
//     Monitor records them (S4); in the one-screen layout a roll day's mark is an R after its 1D in σ, so the name cell
//     keeps its DELAYED badge whole (S3); gold's contract says Yahoo Finance (unofficial) on screen on a computer (S2);
//   - gold's page, both layouts: its contract, its last roll, the line saying what the series is and that the rolls are
//     left out, the roll marked on its chart; its realised vol and largest fall those of the series with the step taken out;
//   - a server from before 20 Nov 2026 (rows without σ, contract or roll): MARKETS says so in the strip's place, the
//     column holds dashes, the phone has no σ section and keeps its as-of in the screen's head.
// Since 21 Nov 2026 the strip has two readings and names the day of a move that is not today's (B-32): e2e/morning.cjs
// checks those at a set clock; here the stand-in rows keep their fixed states, and the strip is read under TODAY.
// Since IDX-3c (11 Dec 2026) also NASDAQ 100's MOVERS on a computer: its Contrib. column, captions and tooltips,
// each cell against its company's share, counted once, and its row's 1D, a dash, a merged row as one company, the head's
// five largest companies drawn and held back by each condition, rule S, and none of it on any other page or with the
// switch off; and since C1-FIX (11 Dec 2026), where the list holds a company of two share classes, SECTOR PERFORMANCE's
// words naming its lines and its Wt % counting it once.
// Run from web/:  node e2e/run.cjs sigma-moves   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { S } = require("./standin.cjs");
const { routes } = require("./harness.cjs");
const MOCK = "http://localhost:5179/orrery-market-monitor/", STANDIN = "http://localhost:5181/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const AUTO = { size: "AUTO", compact: false, v: 2 }, XL = { size: "XL", compact: false, v: 2 }, CMP = { size: "AUTO", compact: true, v: 2 };
async function page(b, opts, prefs) {
  const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
  await ctx.addInitScript((pr) => { try { if (pr) localStorage.setItem("om_prefs", JSON.stringify(pr)); localStorage.removeItem("om_a2hs_hide"); } catch {} }, prefs || null);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); return { ctx, p, errs };
}
const go = async (p, hash, sel) => { await p.goto(MOCK + hash, { waitUntil: "networkidle" }); if (sel) await p.waitForSelector(sel); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await p.waitForTimeout(500); };
// the stand-in table as the page receives it (lib/mock.ts), and what the page's rules make of it
const table = (p) => p.evaluate(async () => { const { mockAction } = await import("/orrery-market-monitor/src/lib/mock.ts"); return mockAction("table").rows; });
const fmtS = (z) => { if (z == null) return "–"; const s = Math.abs(z).toFixed(1); return /[1-9]/.test(s) ? `${z > 0 ? "+" : "-"}${s}σ` : `${s}σ`; };
const tableView = (p) => p.evaluate(() => {
  const heads = [...document.querySelectorAll("table.mkt thead th")].map((t) => t.innerText.trim());
  const zi = heads.findIndex((h) => h.startsWith("1D IN σ")), di = heads.indexOf("1D");
  const rows = []; let cls = null;
  for (const tr of document.querySelectorAll("table.mkt tbody tr")) { if (tr.classList.contains("cls")) { cls = tr.textContent.trim(); continue; } rows.push({ cls, name: tr.children[0].querySelector("a").textContent, z: tr.children[zi].textContent, ztip: tr.children[zi].title, d1: tr.children[di].textContent, d1tip: tr.children[di].title, badges: [...tr.children[0].querySelectorAll(".badge")].map((x) => x.textContent), rollTip: tr.children[0].querySelector(".badge.roll")?.title ?? null }); }
  const th = document.querySelector("#mk-zsort");
  return { heads, zi, di, rows, sortTxt: th?.textContent ?? null, sortCase: th ? getComputedStyle(th.querySelector(".sig")).textTransform : null, ox: document.documentElement.scrollWidth - innerWidth };
});
const stripView = (p) => p.evaluate(() => {
  const pn = document.querySelector('.panel[data-k="sigma"]'); if (!pn) return null;
  const r = pn.getBoundingClientRect();
  return { no: pn.dataset.no, title: pn.querySelector(".phead .t").textContent, aux: pn.querySelector(".phead .aux").textContent, top: Math.round(r.top), h: Math.round(r.height),
    cells: [...pn.querySelectorAll(".sgcell")].map((c) => { const b = c.getBoundingClientRect(); return { nm: c.querySelector(".nm").textContent, z: c.querySelector(".z").textContent, mv: c.querySelector(".mv").innerText.replace(/\s+/g, " ").trim(), href: c.getAttribute("href"), hot: c.classList.contains("hot"), quiet: c.classList.contains("quiet"), border: getComputedStyle(c).borderTopColor, zCls: c.querySelector(".z").className, top: Math.round(b.top), left: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height), whole: [...c.querySelectorAll(".z,.mv")].every((x) => x.scrollWidth <= x.clientWidth + 1 || getComputedStyle(x).display === "none"), mvShown: getComputedStyle(c.querySelector(".mv")).display !== "none" }; }),
    note: pn.querySelector("#mk-sigma-note")?.textContent ?? null };
});
const AMBER = "rgb(255, 111, 97)", D = "\\d{1,2} [A-Z][a-z]{2} \\d{4}";

(async () => { const b = await chromium.launch();
  console.log("\n[MARKETS, computer 1440x900: MOVERS IN σ and the 1D IN σ column]");
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, AUTO);
    await go(p, "#market", "table.mkt tbody tr:not(.cls)");
    const rows = (await table(p)).filter((r) => r.marketTab !== false), s = await stripView(p), t = await tableView(p);
    const want = rows.filter((r) => r.z1d != null).sort((a, b2) => Math.abs(b2.z1d) - Math.abs(a.z1d) || a.order - b2.order).slice(0, 10);
    ck(`panel 01 is "${s?.title}" (the σ lower case), above MARKETS: "${s?.aux}", its as-of named as on the phone (S1)`, !!s && s.no === "01" && s.title === "MOVERS IN σ" && /^the day's change ÷ σ of its daily changes, 63 sessions · as of \d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT/.test(s.aux) && (await p.locator('.panel[data-k="mkt"]').getAttribute("data-no")) === "02", s);
    ck(`ten cells in one row, the largest |σ| first (${s?.cells.map((c) => `${c.nm} ${c.z}`).join(", ")})`, s.cells.length === 10 && new Set(s.cells.map((c) => c.top)).size === 1 && s.cells.every((c, i) => c.z === fmtS(want[i].z1d)) && s.cells.every((c) => /^[+-]?\d+\.\dσ$/.test(c.z)), { got: s.cells.map((c) => c.z), want: want.map((r) => fmtS(r.z1d)) });
    ck("each cell: a name, its σ in its sign's colour, the day's change and the level under it, whole; a link to the instrument's page", s.cells.every((c, i) => /^#(asset|equities)\//.test(c.href) && c.whole && /^[+-]?\d[\d,.]*(%|bp) · [\d,.]+%?$/.test(c.mv) && (want[i].z1d > 0.05 ? /\bup\b/.test(c.zCls) : want[i].z1d < -0.05 ? /\bdn\b/.test(c.zCls) : true)), s.cells);
    const usd = s.cells.find((c) => c.nm === "USD/JPY");
    ck(`USD/JPY's 2.7σ day leads, at the alert line: an amber border ("${usd?.z}", ${usd?.border}); under 1.5σ a cell is muted (${s.cells.filter((c) => c.quiet).length} of 10)`, s.cells[0].nm === "USD/JPY" && usd.z === "+2.7σ" && usd.hot && usd.border === AMBER && s.cells.filter((c) => !c.hot).every((c) => c.border !== AMBER) && s.cells.every((c) => c.quiet === (Math.abs(parseFloat(c.z)) < 1.5)), s.cells.map((c) => [c.nm, c.z, c.hot, c.quiet]));
    // one line since 21 Nov 2026 (the designer's D-69): what a future's changes of contract do is on each future's tooltip, its page and in Help
    ck(`the line under it, one line: "${s.note}"`, new RegExp(`^† worked out here from the Monitor's daily closes, mostly \\d{1,2} [A-Z][a-z]{2}( \\d{4})? – ${D} · each cell's own window on its tooltip$`).test(s.note ?? "") && (await p.evaluate(() => { const n = document.querySelector("#mk-sigma-note"); return n.getBoundingClientRect().height <= parseFloat(getComputedStyle(n).lineHeight) * 1.6; })), s.note);
    ck(`1D IN σ right after 1D, the σ kept lower case under the upper-cased header (${t.heads.slice(1, 5).join(" · ")})`, t.heads[2] === "1D" && t.heads[3] === "1D IN σ" && t.sortCase === "none" && t.heads.length === 12, t.heads);
    // the table's rows in its own order: by `order`, grouped by class in the order the classes first come
    const ordered = [...rows].sort((a, b2) => a.order - b2.order), clsOrder = [...new Set(ordered.map((r) => r.cls))], inTable = clsOrder.flatMap((c) => ordered.filter((r) => r.cls === c));
    const bad = t.rows.filter((x, i) => x.z !== fmtS(inTable[i]?.z1d));
    ck(`every row's 1D IN σ is the table's own figure (${t.rows.length} rows; "${t.rows[0].z}" for ${t.rows[0].name})`, t.rows.length === rows.length && bad.length === 0, bad.slice(0, 3));
    const usdRow = t.rows.find((x) => x.name === "USD/JPY");
    ck(`its tooltip says what it is worked out from ("${usdRow.ztip.slice(0, 90)}…")`, new RegExp(`^The day's change over the σ of the 63 daily changes before it \\([\\d.]+% a day\\), worked out † from the daily closes of ${D} – ${D} \\(Yahoo Finance\\) · last session \\(${D}\\): [+-]\\d\\.\\dσ, between the closes of ${D} and ${D}$`).test(usdRow.ztip), usdRow.ztip);
    const jgb = t.rows.find((x) => /^JGB/.test(x.name));
    ck(`an official-curve yield's day is measured on its booked close ("…${jgb?.ztip.split(" · ")[1]}")`, !!jgb && new RegExp(`\\(Japan MOF\\) · measured on ${D}'s close \\(published a day late\\) · last session `).test(jgb.ztip) && /^[+-]?\d+\.\dσ$/.test(jgb.z), jgb);
    // D-67: the US Treasury publishes its curve on the day itself; only the others are a day late (Help, "Curves")
    const ust = t.rows.find((x) => x.name === "UST 2Y");
    ck(`a US Treasury yield's tooltip does not say "a day late" ("…${ust?.ztip.split(" · ")[1]}")`, !!ust && new RegExp(`\\(US Treasury\\) · measured on ${D}'s close, its newest published day · last session `).test(ust.ztip) && !/a day late/.test(ust.ztip), ust);
    // B-27: gold's stand-in roll day
    const gold = t.rows.find((x) => x.name === "Gold"), gr = rows.find((r) => r.symbol === "GC=F");
    const naive = (gr.last / (gr.closes.d1 / (1 + gr.roll.step / 100)) - 1) * 100, within = gr.pct.d1, naiveZ = naive / gr.sd1d;
    ck(`gold's stand-in roll (${gr.roll.from} to ${gr.roll.to}, +${gr.roll.step.toFixed(2)}%): its name carries ROLL, its 1D is the change within the new contract (${gold.d1}), its σ ${gold.z}; across the change of contract it would read ${naive.toFixed(2)}% and ${naiveZ.toFixed(1)}σ`, gold.badges.includes("ROLL") && /left out of the 1D, its σ and the alerts/.test(gold.rollTip) && gold.d1 === `${within >= 0 ? "+" : "-"}${Math.abs(within).toFixed(2)}%` && Math.abs(naiveZ) >= 2.5 && Math.abs(gr.z1d) < 1.5 && gold.z === fmtS(gr.z1d) && /new contract|own close/.test(gold.d1tip), { gold, naive, naiveZ });
    ck(`a future's 1D in σ says its changes of contract are left out from when the Monitor records them (S4): "…${gold.ztip.split(" · ").find((x) => /records them/.test(x)) ?? ""}"`, /its changes of contract are left out from when the Monitor records them; any before stay in \(its page says from when\)/.test(gold.ztip) && !/records them/.test(usdRow.ztip), { gold: gold.ztip, usd: usdRow.ztip });
    const mark = await p.evaluate(() => { const tr = [...document.querySelectorAll("table.mkt tbody tr:not(.cls)")].find((t) => t.children[0].querySelector("a")?.textContent === "Gold"), z = tr?.querySelector("td.z"); return z ? { after: getComputedStyle(z, "::after").content, cls: z.className } : null; });
    ck(`the scrolling layout marks the roll beside the name only: no R after its 1D in σ (${mark?.after})`, !!mark && /\brolled\b/.test(mark.cls) && (mark.after === "none" || mark.after === "normal"), mark);
    const sg = s.cells.find((c) => c.nm === "Gold");
    ck(`its jump is not among the movers in σ (${sg ? `gold there at its own ${sg.z}` : "gold not there"}), and no stand-in alert names gold`, (!sg || (sg.z === fmtS(gr.z1d) && !sg.hot)) && !S.alerts.some((a) => a.symbol === "GC=F") && !S.watch.feed.alerts.some((a) => a.symbol === "GC=F" && a.kind === "sigma"), sg);
    // sorting by |σ| within each class bar, and back
    await p.locator("#mk-zsort").click(); await p.waitForTimeout(250);
    const t2 = await tableView(p);
    const bars = (x) => [...new Set(x.rows.map((r) => r.cls))].join("|"), members = (x, c) => x.rows.filter((r) => r.cls === c).map((r) => r.name).sort().join();
    const sortedOk = [...new Set(t2.rows.map((r) => r.cls))].every((c) => { const zs = t2.rows.filter((r) => r.cls === c).map((r) => (r.z === "–" ? -1 : Math.abs(parseFloat(r.z)))); return zs.every((z, i) => i === 0 || z <= zs[i - 1] + 1e-9); });
    ck(`a click on 1D IN σ sorts by its size within each bar ("${t2.sortTxt}"): the bars and their members unchanged (${bars(t2)})`, t2.sortTxt === "1D in σ ▼" && sortedOk && bars(t2) === bars(t) && [...new Set(t.rows.map((r) => r.cls))].every((c) => members(t, c) === members(t2, c)), { sortTxt: t2.sortTxt, first: t2.rows.slice(0, 4) });
    await p.locator("#mk-zsort").click(); await p.waitForTimeout(250);
    const t3 = await tableView(p);
    ck("a second click puts the table's own order back", t3.rows.map((r) => r.name).join() === t.rows.map((r) => r.name).join() && t3.sortTxt === "1D in σ", t3.sortTxt);
    ck("nothing runs off the page sideways; no page errors", t.ox <= 0 && errs.length === 0, { ox: t.ox, errs });
    await p.locator(".sgcell").first().click(); await p.waitForTimeout(500);
    ck(`a cell opens its page (${await p.evaluate(() => location.hash)})`, (await p.evaluate(() => location.hash)) === "#asset/USDJPY%3DX");
    await ctx.close(); }

  console.log("\n[MARKETS, the one-screen layout 1440x900 and text size XL]");
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, CMP);
    await go(p, "#market", ".sgcell");
    const s = await stripView(p);
    const g = await p.evaluate(() => { const pos = (k) => { const e = document.querySelector(`.panel[data-k="${k}"]`); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; }; return { sel: (() => { const r = document.querySelector("#grid > .c12:not(.panel)").getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; })(), strip: pos("sigma"), mkt: pos("mkt"), eq: pos("mk-eq"), vh: innerHeight, sy: document.documentElement.scrollHeight - innerHeight }; });
    // S3: a roll day's mark leaves the narrow name cell for an R after its 1D in σ, so the badge beside the name (DELAYED
    // while gold's market is open) stays whole; whether it is open does not matter to the check
    const gc = await p.evaluate(() => { const tr = [...document.querySelectorAll("table.mkt tbody tr:not(.cls)")].find((t) => t.children[0].querySelector("a")?.textContent === "Gold"); if (!tr) return null;
      const name = tr.children[0], z = tr.querySelector("td.z"), roll = name.querySelector(".badge.roll");
      return { badges: [...name.querySelectorAll(".badge")].filter((x) => getComputedStyle(x).display !== "none").map((x) => x.textContent), rollShown: !!roll && getComputedStyle(roll).display !== "none", nameWhole: name.scrollWidth <= name.clientWidth + 1, mark: getComputedStyle(z, "::after").content, zText: z.innerText, zWhole: z.scrollWidth <= z.clientWidth + 1, zTip: z.title }; });
    ck(`compact: gold's roll day is an R after its 1D in σ ("${gc?.zText}" ${gc?.mark}), whole, with the change of contract on its tooltip; its name cell keeps ${JSON.stringify(gc?.badges)}, whole (S3)`, !!gc && !gc.rollShown && gc.mark === '"R"' && gc.zWhole && gc.nameWhole && !gc.badges.includes("ROLL") && /^[+-]?\d+\.\dσ$/.test(gc.zText) && /a change of contract today/.test(gc.zTip), gc);
    // two lines a cell since 21 Nov 2026 (B-32: the name and the σ, then the day and the change; e2e/morning.cjs holds the panel to 54 CSS px)
    ck(`compact: the strip is the first row under the picks (${g.strip.top}–${g.strip.bottom} px, ${s.h} px tall), the ten names and σ on one line each with the change under them, the table and the charts under it`, g.strip.top >= g.sel.bottom - 1 && s.h <= 64 && s.cells.length === 10 && s.cells.every((c) => c.mvShown && c.h <= 32 && /^(\d{1,2} [A-Z][a-z]{2} · )?[+-]?\d[\d,.]*(%|bp)$/.test(c.mv)) && g.mkt.top >= g.strip.bottom - 1 && g.eq.top >= g.strip.bottom - 1 && g.mkt.left < g.eq.left, { g, h: s.h, cells: s.cells.map((c) => [c.h, c.mv]) });
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, XL);
    await go(p, "#market", ".sgcell");
    const s = await stripView(p), rowsOf = [...new Set(s.cells.map((c) => c.top))];
    ck(`text size XL: two rows of five (${rowsOf.length} rows), every figure whole`, rowsOf.length === 2 && s.cells.filter((c) => c.top === rowsOf[0]).length === 5 && s.cells.every((c) => c.whole), s.cells.map((c) => [c.nm, c.top, c.whole]));
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  for (const dev of ["iPhone SE (3rd gen)", "iPhone 13"]) {
    console.log(`\n[MARKETS on a phone, ${dev}]`);
    const { ctx, p, errs } = await page(b, devices[dev]);
    await go(p, "#market", ".mp-sgcard");
    const m = await p.evaluate(() => { const r = (e) => { if (!e) return null; const x = e.getBoundingClientRect(); return { top: Math.round(x.top), bottom: Math.round(x.bottom), left: Math.round(x.left), right: Math.round(x.right), w: Math.round(x.width), h: Math.round(x.height) }; };
      const sec = document.querySelector(".mp > .mp-sec"), row = document.querySelector(".mp-sgrow"), cards = [...document.querySelectorAll(".mp-sgcard")];
      const navTop = document.querySelector("#pnav").getBoundingClientRect().top;
      return { first: sec?.id ?? null, h2: sec?.querySelector("h2 > span").textContent, sgNote: document.querySelector("#mk-sigma-note")?.textContent ?? null, sgNoteIn: !!sec?.querySelector("#mk-sigma-note"), sgNoteUnder: (() => { const n = document.querySelector("#mk-sigma-note"), items = [...document.querySelectorAll(".mp-item")]; return !!n && items.length > 0 && n.getBoundingClientRect().top >= items[items.length - 1].getBoundingClientRect().bottom - 0.5; })(), sigCase: sec ? getComputedStyle(sec.querySelector("h2 .sig")).textTransform : null, aux: sec?.querySelector("h2 .aux")?.textContent ?? null, screenSub: document.querySelector(".mp-head .mp-asof")?.textContent ?? "",
        cards: cards.map((c) => ({ ...r(c), nm: c.querySelector(".nm").textContent, z: c.querySelector(".z").textContent, mv: c.querySelector(".mv").textContent, cut: [...c.querySelectorAll(".z,.mv")].some((x) => x.scrollWidth > x.clientWidth + 1), href: c.getAttribute("href"), snap: getComputedStyle(c).scrollSnapAlign })),
        row: { ...r(row), scrollW: row.scrollWidth, clientW: row.clientWidth, snap: getComputedStyle(row).scrollSnapType, bar: getComputedStyle(row).scrollbarWidth },
        strip: r(sec), note: r(document.querySelector("#mk-note")), hint: r(document.querySelector("#mk-install")), rows: [...document.querySelectorAll(".mp-row")].filter((e) => e.getBoundingClientRect().bottom <= navTop).length, vw: innerWidth, ox: document.documentElement.scrollWidth - innerWidth }; });
    ck(`the first section is "${m.h2}" (σ lower case), with the screen's as-of in its head ("${m.aux}")`, m.first === "mk-sigma" && m.h2 === "Movers in σ" && m.sigCase === "none" && /^as of \d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT$/.test(m.aux ?? "") && !/as of/.test(m.screenSub), m);
    ck(`ten cards of ${m.cards[0]?.w} x ${m.cards[0]?.h} px in one row that moves sideways and stops on a card, no scrollbar; the third is cut at the screen's edge (${m.cards[2]?.left}–${m.cards[2]?.right} of ${m.vw})`, m.cards.length === 10 && m.cards.every((c) => c.w === 144 && c.h === 76 && c.snap === "start" && !c.cut && /^#(asset|equities)\//.test(c.href)) && new Set(m.cards.map((c) => c.top)).size === 1 && m.row.scrollW > m.row.clientW && /x mandatory/.test(m.row.snap) && m.row.bar === "none" && m.cards[2].left < m.vw && m.cards[2].right > m.vw, { cards: m.cards.slice(0, 3), row: m.row });
    // under the lists since 21 Nov 2026 (the designer's verdict on D-14: above them it kept every list row off the first screen)
    ck(`what the cards measure is a note under the lists, not between the cards and them: "${m.sgNote}"`, new RegExp(`^Movers in σ: the day's change ÷ σ of its daily changes, 63 sessions\. Last session: each instrument's newest completed day, between its last two booked closes\. † Worked out by the Monitor from the daily closes, mostly ${D} – ${D}\.$`).test(m.sgNote ?? "") && !m.sgNoteIn && m.sgNoteUnder, { note: m.sgNote, in: m.sgNoteIn, under: m.sgNoteUnder });
    ck(`each card: the name, "${m.cards[0].z}" and the day's change ("${m.cards[0].mv}")`, m.cards[0].nm === "USD/JPY" && m.cards[0].z === "+2.7σ" && m.cards.every((c) => /^[+-]?\d+\.\dσ$/.test(c.z) && /^[+-]?\d[\d,.]*(%|bp)$/.test(c.mv)), m.cards.slice(0, 3));
    // since 21 Nov 2026 the note and the install line are two 44-px rows of one block, and the list follows on the first screen (e2e/phone-first.cjs)
    ck(`no card or hint above the data: the strip comes first (${m.strip.top} px), the morning note (${m.note?.top}) and the install line (${m.hint?.top}) under it, one row each; ${m.rows} list rows on the first screen`, !!m.note && !!m.hint && m.note.top >= m.strip.bottom && m.hint.top >= m.note.bottom - 1 && m.note.h === 44 && m.hint.h === 45 && m.strip.top < 300 && m.rows >= 3, m);
    ck("nothing runs off the page sideways", m.ox <= 0, m.ox);
    await p.locator(".mp-row").nth(1).tap(); await p.waitForSelector(".mp-det"); await p.waitForTimeout(500);
    const det = await p.evaluate(() => [...document.querySelectorAll(".mp-det .mp-grid")].map((g) => ({ two: g.classList.contains("two"), cells: [...g.children].map((c) => c.querySelector(".k").textContent) })));
    ck(`an opened row: the six periods, then 1D in σ beside σ vs 1M avg, the 52W range and vs 200D (${det[1]?.cells.join(" · ")})`, det.length === 2 && det[0].cells.length === 6 && det[1].two && det[1].cells.join() === "1D in σ,σ vs 1M avg,52W range,vs 200D", det);
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  console.log("\n[the header's alert list: the stand-in 2.7σ USD/JPY move]");
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, AUTO);
    await go(p, "#market", "#alerts .alrt");
    await p.locator("#alerts .alrt").click(); await p.waitForSelector(".aldrop tbody tr");
    const row = await p.evaluate(() => { const tr = document.querySelector('.aldrop tbody tr[data-kind="sigma"]'); return tr ? { msg: tr.children[1].querySelector(".lnk")?.textContent ?? null, note: tr.querySelector(".alnote")?.textContent ?? null, kind: tr.children[2].textContent, fig: tr.children[3].textContent, cls: tr.children[3].className } : null; });
    const sa = S.alerts.find((a) => a.kind === "sigma");
    ck(`on the list: "${row?.msg}", its kind "${row?.kind}", its σ "${row?.fig}" in its sign's colour, and its window and source under it ("${row?.note}")`, !!row && row.msg === sa.msg && row.kind === "σ move" && row.fig === "+2.7σ" && /\bup\b/.test(row.cls) && row.note === sa.note && /Yahoo Finance/.test(row.note) && /63 daily changes/.test(row.note), row);
    await p.locator('.aldrop tbody tr[data-kind="sigma"] .lnk').first().click(); await p.waitForTimeout(500);
    ck("a tap on it opens USD/JPY's page", (await p.evaluate(() => location.hash)) === "#asset/USDJPY%3DX");
    ck("no page errors", errs.length === 0, errs); await ctx.close(); }

  console.log("\n[WATCHLIST's alerts on my names: a σ move with its kind, window, source and σ; from 2.5σ (the reviewer's F3)]");
  for (const [name, opts] of [["computer 1440x900", { viewport: { width: 1440, height: 900 } }], ["iPhone 13", devices["iPhone 13"]]]) {
    const desk = name.startsWith("computer"), { ctx, p, errs } = await page(b, opts, desk ? AUTO : null);
    await go(p, "#watch", desk ? '.panel[data-k="wl-alerts"] tbody tr' : ".nw-row[data-kind]");
    const feed = await p.evaluate(async () => { const { mockAction } = await import("/orrery-market-monitor/src/lib/mock.ts"); return mockAction("watch_feed").alerts; });
    const rows = await p.evaluate((dk) => (dk
      ? [...document.querySelectorAll('.panel[data-k="wl-alerts"] tbody tr')].map((tr) => ({ kind: tr.dataset.kind, msg: tr.children[1].querySelector(".lnk, a")?.textContent ?? null, note: tr.querySelector(".alnote")?.innerText ?? null, fig: tr.children[2].textContent, cls: tr.children[2].className }))
      : [...document.querySelectorAll(".mp-sec .nw-row[data-kind]")].map((r) => ({ kind: r.dataset.kind, msg: r.querySelector(".nw-title")?.textContent ?? null, note: r.querySelector(".nw-note")?.innerText ?? null, fig: r.querySelector(".nw-meta b")?.textContent ?? null, cls: r.querySelector(".nw-meta b")?.className ?? "" }))), desk);
    const sgs = S.alerts.filter((a) => a.kind === "sigma"), usd = sgs.find((a) => a.symbol === "USDJPY=X" && Math.abs(a.sigma) >= 2.5), tnx = sgs.find((a) => a.symbol === "^TNX"), low = sgs.find((a) => Math.abs(a.sigma) < 2.5);
    const ru = rows.find((r) => r.msg === usd.msg), rt = rows.find((r) => r.msg === tnx.msg);
    ck(`${name}: USD/JPY's σ move "${ru?.msg}" says "${ru?.note}" under it, and its figure is its σ "${ru?.fig}"`, !!ru && ru.kind === "sigma" && ru.note === `σ move · ${usd.note}` && /Yahoo Finance/.test(ru.note) && /63 daily changes/.test(ru.note) && ru.fig === "+2.7σ" && /\bup\b/.test(ru.cls), ru);
    ck(`${name}: a yield's σ move, which has no per cent ("${rt?.msg}"), shows its σ "${rt?.fig}" and the same line under it`, !!rt && rt.kind === "sigma" && rt.fig === "-2.6σ" && /\bdn\b/.test(rt.cls) && rt.note === `σ move · ${tnx.note}`, rt);
    ck(`${name}: a σ move under 2.5σ ("${low.msg}") is not listed, as the server lists them: the feed holds ${feed.length}, newest first, none under the line; other alerts carry no σ line`, !rows.some((r) => r.msg === low.msg) && feed.length === 40 && !feed.some((a) => a.kind === "sigma" && Math.abs(a.sigma) < 2.5) && feed.every((a, i) => i === 0 || Date.parse(a.at) <= Date.parse(feed[i - 1].at)) && feed.some((a) => a.msg === usd.msg) && feed.some((a) => a.msg === tnx.msg) && rows.filter((r) => r.kind !== "sigma").every((r) => r.note === null), { n: feed.length, low: low.msg });
    ck(`${name}: no page errors`, errs.length === 0, errs); await ctx.close();
  }

  console.log("\n[gold's page: its contract, its roll, the rolls left out]");
  for (const [name, opts] of [["computer 1440x900", { viewport: { width: 1440, height: 900 } }], ["iPhone 13", devices["iPhone 13"]]]) {
    const { ctx, p, errs } = await page(b, opts, name.startsWith("computer") ? AUTO : null);
    await go(p, "#asset/GC%3DF", "#in-key");
    const d = await p.evaluate(async () => { const { mockAction } = await import("/orrery-market-monitor/src/lib/mock.ts"); const a = mockAction("stock", { symbol: "GC=F" }), s = mockAction("series", { symbol: "GC=F", range: "10Y" });
      const ctr = document.querySelector("#in-contract")?.closest("tr");
      return { contract: document.querySelector("#in-contract")?.textContent ?? null, contractSrc: ctr ? `${ctr.title} ${ctr.querySelector("small")?.textContent ?? ""}` : null, contractShown: ctr ? ctr.innerText : null, roll: document.querySelector("#in-roll")?.textContent ?? null, rollRow: (document.querySelector("#in-roll")?.closest("tr")?.innerText ?? "").replace(/\s+/g, " ").trim(), rolls: document.querySelector("#in-rolls")?.textContent ?? null, volTxt: [...document.querySelectorAll("#in-key tr")].find((tr) => /Realised vol/.test(tr.cells[0].textContent))?.cells[1].innerText ?? null, fallTxt: [...document.querySelectorAll("#in-key tr")].find((tr) => /Largest fall/.test(tr.cells[0].textContent))?.cells[1].innerText ?? null,
        fut: a.instrument.futures, vol: a.instrument.vol, fall: a.instrument.fall, pts: s.points.map((x) => ({ t: x.t, v: x.v })).slice(-1300) }; });
    // the same series with the step taken out by hand: every close before the roll day on the new contract's level
    const rollT = Date.parse(d.fut.lastRoll.d + "T00:00:00Z") / 1000, clean = d.pts.map((x) => ({ t: x.t, v: x.t < rollT ? x.v * 1.03 : x.v }));
    const lr = (xs) => xs.slice(1).map((x, i) => Math.log(x.v / xs[i].v)), sdv = (xs) => { const m = xs.reduce((a, x) => a + x, 0) / xs.length; return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)); };
    const ann = (xs, n) => sdv(lr(xs).slice(-n)) * Math.sqrt(252) * 100;
    const v3 = ann(clean, 63), v3step = ann(d.pts, 63);
    ck(`${name}: the contract's source is labelled unofficial on screen, under it, as the owner asked for Yahoo's named contracts (S2: "${(d.contractShown ?? "").replace(/\s+/g, " ").trim().slice(0, 110)}")`, /Yahoo Finance \(unofficial\)/.test(d.contractSrc ?? "") && /Yahoo Finance \(unofficial\) · read \d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT/.test(d.contractShown ?? ""), d.contractShown);
    ck(`${name}: the contract the last price is from ("${d.contract}") and the last change of contract ("${d.roll}")`, new RegExp(`^Feb 2027 \\(GCG27\\) · expires ${D}$`).test(d.contract ?? "") && d.fut.expires > new Date().toISOString().slice(0, 10) && new RegExp(`^${D} · Dec 2026 \u2192 Feb 2027$`).test(d.roll ?? "") && /step \+3\.00%, left out/.test(d.rollRow) && !/change of contract.*change of contract/.test(d.rollRow), d);   // on two lines since 21 Nov 2026 (the designer's D-64)
    ck(`${name}: the line says what the series is and that its rolls are left out ("${(d.rolls ?? "").slice(0, 120)}…")`, /^A front-month series \(Yahoo's =F\): on a roll day it moves to the next contract, and that step is not a move\. Rolls left out of realised vol and its percentile, σ vs 1M avg, the largest rise and fall and the 1D in σ: 1 since /.test(d.rolls ?? "") && /Changes of contract before .* are not known to the Monitor/.test(d.rolls ?? ""), d.rolls);
    ck(`${name}: its realised vol over 3M (${d.vol.m3.ann.toFixed(3)}% ann.) is that of the series with the step taken out (${v3.toFixed(3)}%), not the stepped series' (${v3step.toFixed(3)}%); KEY DATA writes it ("${d.volTxt?.split("\n")[0]}")`, Math.abs(d.vol.m3.ann - v3) < 1e-6 && Math.abs(v3step - v3) > 0.2 && (d.volTxt ?? "").includes(d.vol.m3.ann.toFixed(1)), { page: d.vol.m3.ann, v3, v3step });
    ck(`${name}: its largest fall (${d.fall?.chg.toFixed(2)}%, ${d.fall?.from} to ${d.fall?.to}) is measured on the same series`, !!d.fall && !!d.fallTxt && d.fallTxt.includes(`${Math.abs(d.fall.chg).toFixed(1)}%`), { fall: d.fall, txt: d.fallTxt });
    // the roll on the chart: its mark, and what it says when pointed at or tapped
    await p.evaluate(() => document.querySelector(".bigwrap, .mp-hero")?.scrollIntoView({ block: "center" })); await p.waitForTimeout(300);
    const box = await p.locator(".bigwrap .u-over, .mp-hero .u-over").first().boundingBox();
    const at = await p.evaluate(() => { const o = document.querySelector(".bigwrap .u-over, .mp-hero .u-over"); const r = o.getBoundingClientRect(); return { w: r.width, h: r.height }; });
    let card = null;
    for (let dx = 1; dx <= 14 && !card; dx++) for (let dy = 0; dy <= 1 && !card; dy++) {
      const x = box.x + box.width - dx, ys = []; for (let y = box.y + 4; y < box.y + box.height - 4; y += 6) ys.push(y);
      for (const y of ys) { if (name === "iPhone 13") await p.touchscreen.tap(x, y); else await p.mouse.move(x, y); await p.waitForTimeout(40); card = await p.evaluate(() => { const c = [...document.querySelectorAll(".mvtip")].find((e) => e.style.display !== "none"); return c ? { title: c.querySelector(".t").textContent, dot: c.querySelector(".t .dot").className, text: [...c.querySelectorAll(".l")].map((l) => l.textContent).join(" "), why: [...c.querySelectorAll(".w")].map((l) => l.textContent).join(" ") } : null; }); if (card) break; }
    }
    ck(`${name}: the roll is marked on the chart: "${card?.title}", "${card?.text}"`, !!card && /change of contract$/.test(card.title) && /\broll\b/.test(card.dot) && card.text === "roll from Dec to Feb: +3.00% is a change of contract" && /not a move/.test(card.why), { card, at });
    ck(`${name}: no page errors`, errs.length === 0, errs); await ctx.close(); }

  console.log("\n[a future without a roll in the record: its contract and since when the record runs]");
  { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, AUTO);
    await go(p, "#asset/NKD%3DF", "#in-key");
    const n = await p.evaluate(() => ({ contract: document.querySelector("#in-contract")?.textContent, roll: document.querySelector("#in-roll")?.textContent, rolls: document.querySelector("#in-rolls")?.textContent }));
    ck(`NKD=F: "${n.contract}", last change of contract "${n.roll}"`, new RegExp(`^Dec 2026 \\(NKDZ26\\) · expires ${D}$`).test(n.contract ?? "") && new RegExp(`^none recorded since ${D}$`).test(n.roll ?? "") && /: 0 since /.test(n.rolls ?? ""), n);
    await go(p, "#asset/USDJPY%3DX", "#in-key");
    ck("a currency's page has no contract lines", (await p.locator("#in-contract, #in-roll, #in-rolls").count()) === 0 && errs.length === 0, errs); await ctx.close(); }

  console.log("\n[a server from before 20 Nov 2026: the same rows without σ, contract or roll]");
  { // the local copy's table answer, without the fields I-6 added to a row; the page is the stand-in server's (5181)
    const { ctx: c0, p: p0 } = await page(b, { viewport: { width: 1440, height: 900 } }, AUTO);
    await go(p0, "#market", "table.mkt tbody tr:not(.cls)");
    const ans = await p0.evaluate(async () => { const { mockAction } = await import("/orrery-market-monitor/src/lib/mock.ts"); return mockAction("table"); });
    await c0.close();
    const old = { ...ans, rows: ans.rows.map(({ z1d, sd1d, zFrom, zTo, zN, contract, roll, ls, ...r }) => r) }, shown = old.rows.filter((r) => r.marketTab !== false).length;
    for (const [name, opts] of [["computer 1440x900", { viewport: { width: 1440, height: 900 } }], ["iPhone 13", devices["iPhone 13"]]]) {
      const desk = name.startsWith("computer"), { ctx, p, errs } = await page(b, opts, desk ? AUTO : null);
      await routes(p);
      await p.route("**/fakeapi?*", (r) => (new URL(r.request().url()).searchParams.get("action") === "table" ? r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(old) }) : r.fallback()));
      await p.goto(STANDIN + "#market", { waitUntil: "networkidle" }); await p.waitForSelector(desk ? "table.mkt tbody tr:not(.cls)" : ".mp-row"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
      if (desk) {
        const o = await p.evaluate(() => { const pn = document.querySelector('.panel[data-k="sigma"]'), heads = [...document.querySelectorAll("table.mkt thead th")].map((t) => t.innerText.trim()), zi = heads.findIndex((h) => h.startsWith("1D IN σ"));
          return { title: pn?.querySelector(".phead .t").textContent ?? null, cells: pn ? pn.querySelectorAll(".sgcell").length : -1, empty: pn?.querySelector(".empty")?.innerText.replace(/\s+/g, " ").trim() ?? null, rows: [...document.querySelectorAll("table.mkt tbody tr:not(.cls)")].map((tr) => tr.children[zi].textContent), tips: [...new Set([...document.querySelectorAll("table.mkt tbody tr:not(.cls)")].map((tr) => tr.children[zi].title))], roll: document.querySelectorAll("table.mkt .badge.roll").length }; });
        ck(`${name}: MOVERS IN σ says why it is empty ("${o.empty}"); the table's ${o.rows.length} rows are there, each 1D IN σ a dash saying "${o.tips[0]}", no ROLL`, o.title === "MOVERS IN σ" && o.cells === 0 && /^No moves in σ yet ?The server sends each instrument's σ of daily changes with the table once its update is deployed\.$/.test(o.empty ?? "") && o.rows.length === shown && o.rows.every((z) => z === "–") && o.tips.length === 1 && o.tips[0] === "No σ yet: the server sends it with the table once its update is deployed" && o.roll === 0, o);
      } else {
        const o = await p.evaluate(() => ({ sigma: !!document.querySelector("#mk-sigma"), cards: document.querySelectorAll(".mp-sgcard").length, sub: document.querySelector(".mp-head .mp-asof")?.textContent ?? "", rows: document.querySelectorAll(".mp-row").length }));
        await p.locator(".mp-row").nth(1).tap(); await p.waitForSelector(".mp-det"); await p.waitForTimeout(400);
        const det = await p.evaluate(() => { const g = document.querySelector(".mp-det .mp-grid.two"); return g ? [...g.children].map((c) => [c.querySelector(".k").textContent, c.querySelector(".v")?.textContent ?? c.lastElementChild?.textContent ?? null]) : null; });
        ck(`${name}: no σ section; the screen's as-of in its head ("${o.sub}"); an opened row's 1D in σ a dash (${JSON.stringify(det?.[0])})`, !o.sigma && o.cards === 0 && /as of/.test(o.sub) && o.rows > 10 && !!det && det[0][0] === "1D in σ" && det[0][1] === "–", { o, det });
      }
      ck(`${name}: no page errors`, errs.length === 0, errs); await ctx.close();
    }
  }

  // After the verdicts of round 3a (21 Nov 2026).
  console.log("\n[D-63, B-34: the alert list behind the header's line shows every alert whole, on a phone and on a computer]");
  { // the list as a reader sees it: the box inside the window, nothing sideways, every row's parts inside the box
    const list = (p) => p.evaluate(() => { const d = document.querySelector(".aldrop"), br = d.getBoundingClientRect(), W = document.documentElement.clientWidth;
      const rows = [...d.querySelectorAll("[data-kind]")].map((x) => { const cells = [...x.querySelectorAll(".al-t,.al-msg,.al-kind,.al-fig,.al-note,.alnote")].filter((c) => c.getBoundingClientRect().width > 0); const rg = document.createRange(); rg.selectNodeContents(x);
        const boxes = [...cells.map((c) => c.getBoundingClientRect()), ...[...rg.getClientRects()].filter((q) => q.width > 0)];
        return { kind: x.dataset.kind, h: x.getBoundingClientRect().height, inside: boxes.every((q) => q.left >= br.left - 0.5 && q.right <= br.right + 0.5), cut: cells.some((c) => c.scrollWidth > c.clientWidth + 1), t: x.querySelector(".al-t")?.textContent ?? "", msg: x.querySelector(".al-msg")?.textContent ?? "", fig: x.querySelector(".al-fig")?.textContent ?? "", figCls: x.querySelector(".al-fig")?.className ?? "", kd: x.querySelector(".al-kind")?.textContent ?? null, note: x.querySelector(".al-note,.alnote")?.textContent ?? null }; });
      return { head: d.querySelector(".minih").innerText.replace(/\s+/g, " ").trim(), rules: d.querySelector(".alrules")?.textContent ?? null, inWin: br.left >= 0 && br.right <= W + 0.5, sx: d.scrollWidth - d.clientWidth, rows, ox: document.documentElement.scrollWidth - innerWidth }; });
    const sa = (await (async () => { const { ctx, p } = await page(b, { viewport: { width: 1440, height: 900 } }, AUTO); await go(p, "#market", "#alerts .alrt"); const a = await p.evaluate(async () => { const { mockAction } = await import("/orrery-market-monitor/src/lib/mock.ts"); return mockAction("alerts", { n: 20 }).rows; }); await ctx.close(); return a; })());
    const sig = sa.find((a) => a.kind === "sigma");
    for (const [name, dev] of [["P1, iPhone SE", "iPhone SE (3rd gen)"], ["P2, iPhone 13", "iPhone 13"]]) {
      const { ctx, p, errs } = await page(b, devices[dev]);
      await go(p, "#market", "#alerts .alrt");
      await p.locator("#alerts .alrt").tap(); await p.waitForSelector(".aldrop [data-kind]"); await p.waitForTimeout(250);
      const l = await list(p), row = l.rows.find((r) => r.kind === "sigma");
      ck(`${name}: the list is no wider inside than its box (${l.sx} px over) and stands inside the screen; none of its ${l.rows.length} rows has a part outside the box or cut`, l.sx <= 1 && l.inWin && l.ox <= 0 && l.rows.length === sa.length && l.rows.every((r) => r.inside && !r.cut), { sx: l.sx, bad: l.rows.filter((r) => !r.inside || r.cut) });
      ck(`${name}: the stand-in σ move whole: "${row?.msg}", "${row?.fig}" in its sign's colour, and under it "${row?.note}"`, !!row && row.msg === sig.msg && row.fig === "+2.7σ" && /\bup\b/.test(row.figCls) && row.note === `σ move · ${sig.note}` && /Yahoo Finance/.test(row.note), row);
      ck(`${name}: no row under 44 px (the shortest ${Math.round(Math.min(...l.rows.map((r) => r.h)))} px); the head is "${l.head}" and the rules are a note under the list`, l.rows.every((r) => r.h >= 44) && /^LAST \d+ ALERTS · TIMES IN SGT Notifications…$/.test(l.head) && /σ moves from 2\.5σ/.test(l.rules ?? "") && !/Σ/.test(l.head + l.rules) && l.rows.every((r) => !/SGT/.test(r.t)), { head: l.head, t: l.rows.map((r) => r.t) });
      await p.locator('.aldrop [data-kind="sigma"]').first().tap(); await p.waitForTimeout(500);
      ck(`${name}: a tap on it opens USD/JPY's page and closes the list`, (await p.evaluate(() => location.hash)) === "#asset/USDJPY%3DX" && (await p.locator(".aldrop").count()) === 0);
      await p.goBack(); await p.waitForSelector("#alerts .alrt"); await p.locator("#alerts .alrt").tap(); await p.waitForSelector(".aldrop [data-kind]");
      const news = await p.evaluate(() => { const r = document.querySelector('.aldrop a.nw-row[data-kind="buyback"]'); return r ? { href: r.getAttribute("href"), co: r.querySelector(".nw-tk button")?.textContent ?? null } : null; });
      ck(`${name}: a news alert is a link to its article and keeps a button to its company's page ("${news?.co}")`, !!news && /^https?:/.test(news.href ?? "") && !!news.co, news);
      ck(`${name}: no page errors`, errs.length === 0, errs); await ctx.close();
    }
    for (const [name, vp, prefs] of [["C1 1440x900", [1440, 900], AUTO], ["C2 1280x720", [1280, 720], AUTO], ["C3 1440x900 XL", [1440, 900], XL], ["C6 1920x1080", [1920, 1080], AUTO], ["1440x900 L", [1440, 900], { size: "L", compact: false, v: 2 }], ["C4 1440x900, one screen", [1440, 900], CMP]]) {
      const { ctx, p, errs } = await page(b, { viewport: { width: vp[0], height: vp[1] } }, prefs);
      await go(p, "#market", "#alerts .alrt");
      await p.locator("#alerts .alrt").click(); await p.waitForSelector(".aldrop [data-kind]"); await p.waitForTimeout(250);
      const l = await list(p), row = l.rows.find((r) => r.kind === "sigma");
      ck(`${name}: every row's kind and figure lie inside the box, the box inside the window, nothing sideways (${l.rows.length} rows; the σ move: "${row?.kd}", "${row?.fig}")`, l.sx <= 1 && l.inWin && l.ox <= 0 && l.rows.length === sa.length && l.rows.every((r) => r.inside && !r.cut && r.kd !== null) && row?.kd === "σ move" && row.fig === "+2.7σ" && row.note === sig.note, { sx: l.sx, inWin: l.inWin, bad: l.rows.filter((r) => !r.inside || r.cut) });
      if (name.startsWith("C1")) ck(`${name}: "times in SGT" once in the head, not on every row ("${l.rows[0]?.t}"): "${l.head.slice(0, 60)}…"`, /^LAST \d+ ALERTS · TIMES IN SGT · /.test(l.head) && /σ MOVES FROM 2\.5σ/.test(l.head) && l.rows.every((r) => !/SGT/.test(r.t)) && /^(\d{1,2} [A-Z][a-z]{2} )?\d\d:\d\d$/.test(l.rows[0].t), l.head);
      ck(`${name}: no page errors`, errs.length === 0, errs); await ctx.close();
    }
  }

  console.log("\n[D-64: a future with a recorded change of contract: KEY DATA whole at text L, no label over two lines]");
  for (const [name, vp, size] of [["1440x900 L", [1440, 900], "L"], ["1536x864 L", [1536, 864], "L"], ["1366x768 L", [1366, 768], "L"], ["1680x1050 XL", [1680, 1050], "XL"], ["C1 1440x900", [1440, 900], "AUTO"], ["C2 1280x720", [1280, 720], "AUTO"]]) {
    const { ctx, p, errs } = await page(b, { viewport: { width: vp[0], height: vp[1] } }, { size, compact: false, v: 2 });
    await go(p, "#asset/GC%3DF", "table#in-key");
    const k = await p.evaluate(() => { const key = document.querySelector(".panel[data-k='in-key'] .pbody").getBoundingClientRect();
      const rows = [...document.querySelectorAll("table#in-key tr")].map((tr) => { const l = tr.querySelector("td.l"), v = tr.querySelector("td.num"), rg = document.createRange(); rg.selectNodeContents(l);
        const lines = new Set([...rg.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size, vr = v.getBoundingClientRect(), inner = [...v.querySelectorAll("*")].map((e) => e.getBoundingClientRect()).filter((q) => q.width > 0);
        return { k: l.textContent, lines, em: l.getBoundingClientRect().width / parseFloat(getComputedStyle(l).fontSize), stacked: getComputedStyle(tr).display === "flex", cut: vr.right > key.right + 0.5 || vr.left < key.left - 0.5 || inner.some((q) => q.right > key.right + 0.5 || q.left < key.left - 0.5) || v.scrollWidth > v.clientWidth + 1, v: v.innerText.replace(/\s+/g, " ").trim() }; });
      return { sideways: [...document.querySelectorAll(".panel .pbody")].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.closest(".panel").dataset.k), rows, ox: document.documentElement.scrollWidth - innerWidth }; });
    const roll = k.rows.find((r) => r.k === "Last change of contract");
    ck(`${name}: no panel body of gold's page scrolls sideways, every KEY DATA value is whole inside the panel, and no label takes more than two lines (${k.rows.filter((r) => r.lines === 2).length} take two); the label column at least 9.5em where it stands beside the values`, k.sideways.length === 0 && k.ox <= 0 && k.rows.length === 12 && k.rows.every((r) => !r.cut && r.lines <= 2 && (r.stacked || r.em >= 9.4)), { sideways: k.sideways, bad: k.rows.filter((r) => r.cut || r.lines > 2 || !(r.stacked || r.em >= 9.4)) });
    if (name.startsWith("1440x900 L")) ck(`${name}: the last change of contract on two lines: "${roll?.v}"`, new RegExp(`^${D} · Dec 2026 \u2192 Feb 2027 step \\+3\\.00%, left out$`).test(roll?.v ?? ""), roll);
    ck(`${name}: no page errors`, errs.length === 0, errs); await ctx.close();
  }

  // IDX-2σb (11 Dec 2026; C/idx-workorder.md §6.3, slice 9): each member's 1D in σ in EQUITIES' MOVERS and SCREENER, as
  // the server works it out (supabase/functions/_shared/sigma.ts memberDay) and the local copy's stand-in lists carry it
  // (lib/mock.ts: in the S&P 500's list a row with 59 changes stored, a dash, and one whose window's first close is not
  // stored, the tooltip's fallback). With `om_mock_sigma` = "0" the answer is a server's from before (no z1d on a row):
  // no column at all, never a column of dashes (rule S); with "unbooked" the new server before the statistics job has
  // booked the list's σ (z1d and zN null on every row, C/ledger.md I2b-SIG-B1): no column either. The phone layouts keep
  // their lines (e2e/phone-equities.cjs).
  console.log("\n[EQUITIES, computer: 1D σ in MOVERS and SCREENER (IDX-2σb)]");
  { const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], dt = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return `${d} ${MON[m - 1]} ${y}`; };
    const stats = (p) => p.evaluate(async () => { const { mockAction } = await import("/orrery-market-monitor/src/lib/mock.ts"); return mockAction("index_stats", { idx: "SP500" }).rows; });
    const eqView = (p) => p.evaluate(() => {
      const mv = document.querySelector('.panel[data-k="eq-movers"]'), sc = document.querySelector('.panel[data-k="eq-screener"]'), vis = (e) => e.getBoundingClientRect().width > 0;
      const lists = [...mv.querySelectorAll("table.eqmv")].map((t) => {
        const all = [...t.querySelectorAll("thead th")], si = all.findIndex((th) => th.innerText.trim() === "1D σ"), sig = t.querySelector("thead th .sig");
        return { heads: all.filter(vis).map((th) => th.innerText.trim()), headTip: si >= 0 ? all[si].title : null, sigCase: sig ? getComputedStyle(sig).textTransform : null,
          rows: [...t.querySelectorAll("tbody tr")].map((tr) => { const c = si >= 0 ? tr.children[si] : null; return { sym: tr.children[0].title.match(/\(([^()]+)\)$/)?.[1] ?? null, z: c?.textContent ?? null, tip: c?.title ?? null, up: !!c?.classList.contains("up"), dn: !!c?.classList.contains("dn"), whole: c ? c.scrollWidth <= c.clientWidth + 1 : null }; }) };
      });
      const sh = [...sc.querySelectorAll("thead th")].map((th) => th.innerText.trim()), zi = sh.findIndex((h) => /^1D σ( [▲▼])?$/.test(h));
      const srows = [...sc.querySelectorAll("tbody tr")].map((tr) => ({ sym: tr.children[0].querySelector("b.lnk")?.textContent ?? null, z: zi >= 0 ? tr.children[zi].textContent : null, tip: zi >= 0 ? tr.children[zi].title : null }));
      const sigmaText = [...mv.querySelectorAll("td"), ...sc.querySelectorAll("td")].filter((td) => /σ$/.test(td.textContent.trim())).length;
      return { lists, sh, zi, srows, sigmaText, ox: document.documentElement.scrollWidth - innerWidth };
    });
    const D1 = "\\d{1,2} [A-Z][a-z]{2} \\d{4}";
    for (const [name, prefs, mode] of [["1440x900", AUTO, null], ["1440x900 XL", XL, null], ["1440x900, the answer of a server from before (om_mock_sigma \"0\")", AUTO, "0"], ["1440x900, the new server before the list's σ is booked (om_mock_sigma \"unbooked\")", AUTO, "unbooked"]]) {
      const sigma = mode === null;
      const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, prefs);
      await p.addInitScript((m) => { try { if (m === null) localStorage.removeItem("om_mock_sigma"); else localStorage.setItem("om_mock_sigma", m); } catch {} }, mode);
      await go(p, "#equities/spx", "table.eqmv tbody tr");
      const rows = await stats(p), by = new Map(rows.map((r) => [r.symbol, r])), v = await eqView(p);
      if (!sigma) {
        const carried = mode === "0" ? rows.every((r) => !("z1d" in r)) : rows.length > 0 && rows.every((r) => r.z1d === null && r.zN === null && "z1d" in r);
        ck(`${name}: MOVERS headed as before (${v.lists.map((l) => l.heads.join(" · ")).join(" | ")}), SCREENER has no 1D σ, no cell writes a σ; ${mode === "0" ? "no row of the answer carries z1d" : "every row of the answer carries z1d and zN, null"}`, v.lists.length === 2 && v.lists.every((l) => l.heads.join() === "NAME,SECTOR,LAST,1D,1W") && v.zi === -1 && v.sigmaText === 0 && carried, v);
        ck(`${name}: nothing runs off the page sideways; no page errors`, v.ox <= 0 && errs.length === 0, { ox: v.ox, errs }); await ctx.close(); continue;
      }
      const want = prefs === XL ? "NAME,LAST,1D,1W,1D σ" : "NAME,SECTOR,LAST,1D,1W,1D σ";
      ck(`${name}: both MOVERS lists end in 1D σ, after 1W, the σ kept lower case under the upper-cased header (${v.lists.map((l) => l.heads.join(" · ")).join(" | ")}); its tooltip says what it is ("${(v.lists[0]?.headTip ?? "").slice(0, 80)}…")`, v.lists.length === 2 && v.lists.every((l) => l.heads.join() === want && l.sigCase === "none" && /63 daily changes/.test(l.headTip ?? "")), v.lists.map((l) => ({ heads: l.heads, sigCase: l.sigCase, tip: l.headTip })));
      const mrows = v.lists.flatMap((l) => l.rows), bad = mrows.filter((x) => { const r = by.get(x.sym); return !r || x.z !== fmtS(r.z1d) || (r.z1d != null && Math.abs(r.z1d) >= 0.05 && (r.z1d > 0 ? !x.up : !x.dn)) || !x.whole; });
      ck(`${name}: each of the ${mrows.length} rows' 1D σ is its row's z1d written as MARKETS writes 1D in σ, in its sign's colour, whole ("${mrows[0]?.z}" for ${mrows[0]?.sym})`, mrows.length === 30 && bad.length === 0, bad.slice(0, 3));
      const val = mrows.find((x) => by.get(x.sym)?.z1d != null && by.get(x.sym)?.zFrom), r0 = val && by.get(val.sym);
      ck(`${name}: a value's tooltip "${val?.tip}" ("‹n› changes, ‹from›–‹to›", the plan's)`, !!val && val.tip === `${r0.zN} changes, ${dt(r0.zFrom)}–${dt(r0.zTo)}` && new RegExp(`^\\d+ changes, ${D1}–${D1}$`).test(val.tip), { val, r0 });
      const dash = mrows.find((x) => by.get(x.sym)?.z1d == null), rd = dash && by.get(dash.sym);
      ck(`${name}: a row with ${rd?.zN} changes stored has a dash, its tooltip "${dash?.tip}"`, !!dash && dash.z === "–" && rd.zN === 59 && dash.tip === "No σ: 59 daily changes stored, 60 needed", { dash, rd });
      const fb = mrows.find((x) => { const r = by.get(x.sym); return r?.z1d != null && r.zFrom == null; }), rf = fb && by.get(fb.sym);
      ck(`${name}: a row whose window's first close is not stored (${rf?.zN} changes) says up to when: "${fb?.tip}" (I2s-S9b)`, !!fb && fb.tip === `${rf.zN} changes to ${dt(rf.zTo)}` && /^\d+ changes to \d{1,2} [A-Z][a-z]{2} \d{4}$/.test(fb.tip), { fb, rf });
      if (prefs === AUTO) {
        ck(`${name}: SCREENER's 1D σ right after 1D (${v.sh.slice(3, 7).join(" · ")}); every row's cell its row's z1d (${v.srows.length} rows)`, v.zi > 0 && v.sh[v.zi - 1].startsWith("1D") && !/σ/.test(v.sh[v.zi - 1]) && v.srows.length > 0 && v.srows.every((x) => x.z === fmtS(by.get(x.sym)?.z1d) && (by.get(x.sym)?.z1d == null ? /^No σ/.test(x.tip) : /^\d+ changes(, | to )/.test(x.tip))), { sh: v.sh, odd: v.srows.filter((x) => x.z !== fmtS(by.get(x.sym)?.z1d)).slice(0, 3) });
        const order = async () => (await eqView(p)).srows.map((x) => x.z), num = (z) => (z === "–" ? null : parseFloat(z));
        const sortedBy = (zs, dir) => { const n = zs.map(num), firstDash = n.indexOf(null); return (firstDash < 0 || n.slice(firstDash).every((x) => x == null)) && n.filter((x) => x != null).every((x, i, a) => i === 0 || (dir < 0 ? x <= a[i - 1] : x >= a[i - 1])); };
        const th = p.locator('.panel[data-k="eq-screener"] thead th', { hasText: /^1D σ/ });
        await th.click(); await p.waitForTimeout(250); const down = await order(), tDown = (await eqView(p)).sh[v.zi];
        await th.click(); await p.waitForTimeout(250); const up = await order(), tUp = (await eqView(p)).sh[v.zi];
        ck(`${name}: a click on SCREENER's 1D σ sorts by it, largest first ("${tDown}": ${down.slice(0, 3).join(", ")} …), a second smallest first ("${tUp}"); the dashes last both ways`, tDown === "1D σ ▼" && tUp === "1D σ ▲" && sortedBy(down, -1) && sortedBy(up, 1) && down.includes("–"), { tDown, tUp, down: down.slice(0, 5), up: up.slice(0, 5) });
      }
      ck(`${name}: nothing runs off the page sideways; no page errors`, v.ox <= 0 && errs.length === 0, { ox: v.ox, errs }); await ctx.close();
    }
    // I2br-W2 (the re-check of 11 Dec 2026, and the orchestrator's decision): MOVERS draws 1D σ only where a list has room
    // for the widest figures in both letter placements (tokens.css, a container query on the list's own width); below it
    // the list is live's, its widths (NAME 40% · SECTOR 26% · LAST 13% · 1D 10.5% · 1W 10.5%) and no column. The rule
    // follows the window and the text size as they change, with no reload: 1440x900 at AUTO (lists of 720 CSS px), the
    // window made 1100x800 (581: none) and 1440x900 again, then text L (596: none) and AUTO again
    { const { ctx, p, errs } = await page(b, { viewport: { width: 1440, height: 900 } }, AUTO);
      await go(p, "#equities/spx", "table.eqmv tbody tr"); await p.evaluate(() => { window.__sgMark = 1; });
      const seen = async () => { await p.waitForTimeout(450); return p.evaluate(() => {
        const z = parseFloat(getComputedStyle(document.body).zoom) || 1, ts = [...document.querySelectorAll("table.eqmv")], R = (e) => e.getBoundingClientRect();
        return { mark: window.__sgMark === 1, lists: ts.map((t) => { const ths = [...t.querySelectorAll("thead th")].filter((th) => R(th).width > 0), tw = R(t).width;
          return { w: Math.round(tw / z), heads: ths.map((th) => th.innerText.trim()).join(","), shares: ths.map((th) => Math.round((R(th).width / tw) * 10000) / 100), sg: [...t.querySelectorAll(".c-sg")].filter((e) => R(e).width > 0).length }; }) }; }); };
      const pickSize = async (k) => { await p.locator(".pick", { has: p.locator('select[aria-label="Text size"]') }).locator("select").selectOption(k); };
      const WITH = "NAME,SECTOR,LAST,1D,1W,1D σ", LIVE = "NAME,SECTOR,LAST,1D,1W", liveShares = (l) => l.shares.length === 5 && [40, 26, 13, 10.5, 10.5].every((v, i) => Math.abs((l.shares[i] - v) * l.w / 100) <= 0.5);
      const drawn = (x) => x.lists.length === 2 && x.lists.every((l) => l.heads === WITH && l.sg === 16), none = (x) => x.lists.length === 2 && x.lists.every((l) => l.heads === LIVE && l.sg === 0 && liveShares(l));
      const say = (x) => x.lists.map((l) => `${l.w} px: ${l.heads.replace(/,/g, " · ")}`)[0];
      const s0 = await seen(); await p.setViewportSize({ width: 1100, height: 800 }); const s1 = await seen(); await p.setViewportSize({ width: 1440, height: 900 }); const s2 = await seen();
      ck(`1440x900 → 1100x800 → 1440x900 at AUTO, no reload: MOVERS with 1D σ (${say(s0)}), without it and with live's widths (${say(s1)}; ${s1.lists[0]?.shares.join("/")}%), with it again (${say(s2)})`,
        drawn(s0) && none(s1) && drawn(s2) && s2.mark, { s0, s1, s2 });
      await pickSize("L"); const s3 = await seen(); await pickSize("AUTO"); const s4 = await seen();
      ck(`1440x900, text AUTO → L → AUTO, no reload: without 1D σ at L, live's widths (${say(s3)}; ${s3.lists[0]?.shares.join("/")}%), with it again at AUTO (${say(s4)}); no page errors`,
        none(s3) && drawn(s4) && s4.mark && errs.length === 0, { s3, s4, errs });
      await ctx.close(); }
  }

  // IDX-3c (11 Dec 2026; C/idx-workorder.md §6.3, slice 10; the designer's W-10 rev 1): NASDAQ 100's MOVERS (the preview
  // account's page, here the local copy's om_idx = "1") ends in Contrib., each member's 1D times its share of the caps in
  // Nasdaq's list (the answer's `weight`), in pp, its mark and unit in each list's caption, where a list has room for it
  // (tokens.css `.mvwrap.cb`; e2e/layout-guard.cjs measures the places): at 1920x1080 text M (lists of 930 CSS px) beside
  // 1D σ, at 1440x900 AUTO (720) only without it. Each cell is worked out here from the answer (lib/mock.ts) and written
  // as the page writes figures (lib/fmt.ts); since C1-FIX (11 Dec 2026) each company counts once: a row MOVERS merges
  // (`om_mock_classes`: two share classes, each carrying the whole company's cap, as on live) is its company's share,
  // the larger of its classes', over the caps with the other class taken out, times the row's 1D, and every other row's
  // share is over those caps too; a line with no share is a dash (`om_mock_weight` = "dash"). The head's part, the five
  // largest companies by share against the Nasdaq 100's own
  // 1D, is drawn only where all of W-10's Ruling 2 holds: with the market table's ^NDX at its booked close of the
  // members' day (`om_mock_ndx_close`), and not with that row a print (the local copy's own), a close of the day before,
  // a 1D under 0.10%, the members' figures INTRADAY, a server with no `members`, or a row with no share. With no share
  // on any row (`om_mock_weight` = "none", rule S) nothing of it is in the page; and on no other page, nor with the switch
  // off. The phone layouts: e2e/phone-equities.cjs; TAIEX's line: e2e/standin-words.cjs.
  console.log("\n[EQUITIES, computer: NASDAQ 100's MOVERS with Contrib. and the head's five largest (IDX-3c); none of it on any other page]");
  { const M_ = { size: "M", compact: false, v: 2 };
    const CAPS = ["TOP 15 BY 1D", "BOTTOM 15 BY 1D"], SUFFIX = " · CONTRIB. IN PP (E)", WITH = "NAME,SECTOR,LAST,1D,1W,1D σ", WITHOUT = "NAME,SECTOR,LAST,1D,1W";
    const PART = /^ · 5 largest by cap share in Nasdaq's list together [+-]?\d+\.\d\d pp \(E\) of the Nasdaq 100's [+-]?\d+\.\d\d%$/;
    const open = async (flags, size, prefs, hash = "#equities/ndx") => {
      const { ctx, p, errs } = await page(b, { viewport: size }, prefs);
      await p.addInitScript((fl) => { try { localStorage.setItem("om_idx", "1"); for (const [k, v] of Object.entries(fl)) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } } catch {} }, flags);
      await go(p, hash, "table.eqmv tbody tr"); return { ctx, p, errs };
    };
    // the answer the page draws (lib/mock.ts, under the same switches) and what the page's words and figures make of it:
    // each row's contribution, the merged rows' lines, the five largest and their sum, the Nasdaq 100's 1D as MARKETS
    // writes it, worked out here; the words of the tooltips from lib/contrib.ts (none on a server of before: the module
    // is not there, and the checks fail)
    const want = (p) => p.evaluate(async () => {
      const { mockAction } = await import("/orrery-market-monitor/src/lib/mock.ts"), F = await import("/orrery-market-monitor/src/lib/fmt.ts"), T = await import("/orrery-market-monitor/src/lib/time.ts");
      let W = null; try { W = await import("/orrery-market-monitor/src/lib/contrib.ts"); } catch {}
      const st = mockAction("index_stats", { idx: "NDX" }), ndx = mockAction("table").rows.find((r) => r.symbol === "^NDX") ?? null, by = new Map(st.rows.map((r) => [r.symbol, r]));
      const pos = (w) => typeof w === "number" && Number.isFinite(w) && w > 0, num = (v) => typeof v === "number" && Number.isFinite(v);
      // a company of two share classes (lib/mock.ts): its symbol with "B" after it, Nasdaq's name for the class ("Class C
      // Capital Stock" after the company's name); the row's line the more traded, then the larger by cap
      const twinOf = (r) => st.rows.find((x) => x !== r && (x.symbol === `${r.symbol}B` && x.name === `${r.name} Class C Capital Stock` || r.symbol === `${x.symbol}B` && r.name === `${x.name} Class C Capital Stock`)) ?? null;
      const linesOf = (r) => { const tw = twinOf(r); return tw ? [r, tw].sort((a, b) => (b.turnover ?? 0) - (a.turnover ?? 0) || (b.mcap ?? 0) - (a.mcap ?? 0)) : [r]; };
      // each company once: its share the larger of its classes' (each carries the whole company's cap), over the caps with
      // the other classes' shares taken out (D); as stored where no company has two classes with a share
      const cos = []; for (const r of st.rows) { const ls = linesOf(r); if (ls[0] === r) cos.push(ls); }
      const wOf = (ls) => Math.max(0, ...ls.map((l) => (pos(l.weight) ? l.weight : 0))), D = cos.reduce((a, ls) => a + ls.reduce((b, l) => b + (pos(l.weight) ? l.weight : 0), 0) - wOf(ls), 0);
      const once = (w) => (D === 0 ? w : (w * 100) / (100 - D));
      const cells = {};
      for (const ls of cos) {
        const r = ls[0], two = ls.length > 1, ok = ls.every((l) => pos(l.weight)) && num(r.pct1d), w = wOf(ls), sc = once(w), v = ok ? (sc * r.pct1d) / 100 : null;
        const big = ls.find((l) => l.weight === w)?.symbol;
        cells[r.symbol] = { v, text: v == null ? "–" : F.fmtSigned(v, 2), cls: v == null ? "" : F.signCls(v, 2), lines: ls.map((l) => l.symbol),
          tip: v == null ? (two ? `${ls[0].symbol} and ${ls[1].symbol}: one of these lines has no market cap in Nasdaq's list the Monitor can read, or no 1D` : pos(r.weight) ? "" : W?.CONTRIB_DASH_TIP ?? "?")
            : two ? `${ls[0].symbol} and ${ls[1].symbol}, one company: ${F.fmtNum(sc, 2)}% of the market caps in Nasdaq's list (each company once, at the larger of its classes' caps, ${big}'s) × ${r.symbol}'s 1D ${F.fmtPct(r.pct1d, 2)} (${ls[1].symbol}'s ${num(ls[1].pct1d) ? F.fmtPct(ls[1].pct1d, 2) : "–"})`
            : D === 0 ? `${F.fmtNum(r.weight, 2)}% of the market caps in Nasdaq's list × 1D ${F.fmtPct(r.pct1d, 2)}` : `${F.fmtNum(sc, 2)}% of the market caps in Nasdaq's list (each company once) × 1D ${F.fmtPct(r.pct1d, 2)}` };
      }
      const five = cos.filter((ls) => wOf(ls) > 0).sort((a, b) => wOf(b) - wOf(a) || (a[0].symbol < b[0].symbol ? -1 : a[0].symbol > b[0].symbol ? 1 : 0)).slice(0, 5);
      const x = five.reduce((a, ls) => a + (once(wOf(ls)) * ls[0].pct1d) / 100, 0), z = ndx?.pct?.d1 ?? null, names = five.map((ls) => (ls.length > 1 ? `${ls[0].symbol} (with ${ls[1].symbol})` : ls[0].symbol));
      // SECTOR PERFORMANCE where the list holds a company of two classes: its words name the lines, and each sector's Wt %
      // is its companies' shares (each once) over the caps with the other classes taken out
      const pair = cos.find((ls) => ls.length > 1) ?? null, here = pair ? `${pair[0].symbol} and ${pair[1].symbol}` : null, wt = {};
      for (const ls of cos) { const k = ls[0].sector ?? "Other"; wt[k] = (wt[k] ?? 0) + wOf(ls); }
      for (const k of Object.keys(wt)) wt[k] = D === 0 ? wt[k] : (wt[k] * 100) / (100 - D);
      return { cells, asOf: st.asOf, ndx: ndx ? { lastAt: ndx.lastAt, live: ndx.live, d1: z } : null, tip: W?.CONTRIB_TIP ?? null, D, here, wt, pairSector: pair ? pair[0].sector : null,
        part: num(z) ? ` · 5 largest by cap share in Nasdaq's list together ${F.fmtSigned(x, 2)} pp (E) of the Nasdaq 100's ${F.fmtPct(z, 2)}` : null,
        partTip: `${D === 0 ? "The 5 largest by share of the market caps in Nasdaq's list: " : "The 5 largest companies by share of the market caps in Nasdaq's list, each company once: "}${names.slice(0, -1).join(", ")} and ${names.at(-1)}. Their contributions added together, an estimate (E). The Nasdaq 100's 1D is its row's on MARKETS, at its booked close of ${T.fmtDate(st.asOf)}, the day of these members' closes.` };
    });
    // SECTOR PERFORMANCE as drawn: its whole line's tooltip, its heads' tooltips and each row's Wt % (the heads' text as
    // written, not as drawn: tokens.css draws them in capitals)
    const sectors = (p) => p.evaluate(() => { const sp = document.querySelector('.panel[data-k="eq-sectors"]'), ths = [...sp.querySelectorAll("table.secT thead th")].map((th) => [th.textContent.trim(), th.title]), wi = ths.findIndex(([t]) => t === "Wt %");
      return { tip: [...sp.querySelectorAll(".phead [title]")].map((e) => e.title).find((t) => t.startsWith("GICS")) ?? null, ths, wt: Object.fromEntries([...sp.querySelectorAll("table.secT tbody tr")].map((tr) => [tr.children[0].textContent.trim(), wi >= 0 ? tr.children[wi].textContent.trim() : null])) }; });
    // the page: MOVERS' lists, their captions, heads, the Contrib. cells (drawn or not), the head's part and its line
    const view = (p) => p.evaluate(() => {
      const mv = document.querySelector('.panel[data-k="eq-movers"]'), R = (e) => e.getBoundingClientRect(), vis = (e) => R(e).width > 0 && R(e).height > 0;
      const aux = mv.querySelector(":scope > .phead .aux"), opt = mv.querySelector(".src-opt"), head = mv.querySelector(":scope > .phead");
      const lists = [...mv.querySelectorAll(".mvwrap")].map((w) => { const t = w.querySelector("table.eqmv"), all = [...t.querySelectorAll("thead th")], ci = all.findIndex((th) => th.classList.contains("c-cb"));
        return { cap: w.querySelector(".minih").innerText.trim(), capLines: (() => { const c = w.querySelector(".minih"); return Math.round(R(c).height / (parseFloat(getComputedStyle(c).lineHeight) || R(c).height)); })(), heads: all.filter(vis).map((th) => th.innerText.trim()).join(","), headTip: ci >= 0 ? all[ci].title : null,
          rows: [...t.querySelectorAll("tbody tr")].map((tr) => { const c = ci >= 0 ? tr.children[ci] : null; return { sym: tr.children[0].title.match(/\(([^()]+)\)$/)?.[1] ?? null, text: c?.textContent ?? null, tip: c?.title ?? null, up: !!c?.classList.contains("up"), dn: !!c?.classList.contains("dn"), shown: c ? vis(c) : false, whole: c ? c.scrollWidth <= c.clientWidth + 1 : null }; }) }; });
      // MOVERS' head as tall with the part as with it left out, measured in one task (the page's own nodes put back)
      const h1 = R(head).height; let h0 = h1; if (opt) { const was = opt.style.display; opt.style.setProperty("display", "none", "important"); h0 = R(head).height; opt.style.display = was; }
      return { lists, cb: mv.querySelectorAll(".c-cb").length, cbShown: [...mv.querySelectorAll(".c-cb")].filter(vis).length, cbcap: mv.querySelectorAll(".c-cbcap").length, cbcapShown: [...mv.querySelectorAll(".c-cbcap")].filter(vis).length,
        opt: opt ? { text: opt.textContent, tip: opt.title, shown: opt.getClientRects().length > 0 } : null, noOpt: !!aux?.classList.contains("no-opt"), auxTip: aux?.title ?? "", headH: Math.round(h1 * 10) / 10, headH0: Math.round(h0 * 10) / 10,
        // the whole line's boxes on one band of the head (as Panel.tsx's oneLine reads them), and the line's and the head's widths
        optLine: (() => { const long = aux?.querySelector(":scope > .src-long"); if (!long) return null; const rg = document.createRange(); rg.selectNodeContents(long); const rs = [...rg.getClientRects()].filter((q) => q.width > 0 && q.height > 0); return !rs.length || Math.max(...rs.map((q) => q.top)) < Math.min(...rs.map((q) => q.bottom)) - 0.5; })(),
        auxW: aux ? Math.round(R(aux).width * 10) / 10 : null, headW: Math.round(R(head).width * 10) / 10,
        page: document.querySelector('.panel[data-k="eq-index"] .phead .t')?.textContent ?? "", ox: document.documentElement.scrollWidth - innerWidth };
    });
    const at = (v, k) => v.lists.flatMap((l) => l.rows).filter((x) => x.sym === k)[0];
    const close12 = JSON.stringify({ pct: 1.2 });

    // (1) 1920x1080 text M, the answer with 1D σ: the column after 1D σ, every cell its row's figure; ^NDX a print: no part
    { const { ctx, p, errs } = await open({}, { width: 1920, height: 1080 }, M_); const w = await want(p), v = await view(p);
      ck(`1920x1080 text M (lists ${v.lists.length}): both MOVERS lists end in Contrib., after 1D σ (${v.lists.map((l) => l.heads.replace(/,/g, " · ")).join(" | ")}); captions "${v.lists.map((l) => l.cap).join('", "')}", each on one line; the head's tooltip from W-10 ("${(v.lists[0]?.headTip ?? "").slice(0, 70)}…")`,
        v.page === "NASDAQ 100" && v.lists.length === 2 && v.lists.every((l, i) => l.heads === `${WITH},CONTRIB.` && l.cap === CAPS[i] + SUFFIX && l.capLines === 1 && !!w.tip && l.headTip === w.tip), { page: v.page, lists: v.lists.map((l) => ({ heads: l.heads, cap: l.cap, capLines: l.capLines, tip: l.headTip })), tip: w.tip });
      const rows = v.lists.flatMap((l) => l.rows), bad = rows.filter((x) => { const c = w.cells[x.sym]; return !c || x.text !== c.text || x.tip !== c.tip || x.up !== (c.cls === "up") || x.dn !== (c.cls === "dn") || !x.shown || !x.whole; });
      ck(`1920x1080 text M: each of the ${rows.length} rows' Contrib. is its share of the caps times its 1D, over 100, written to two decimals with its sign and in its sign's colour, whole ("${rows[0]?.text}" for ${rows[0]?.sym}: "${rows[0]?.tip}")`, rows.length === 30 && bad.length === 0, bad.slice(0, 3).map((x) => ({ ...x, want: w.cells[x.sym] })));
      ck(`1920x1080 text M, the Nasdaq 100's row a print ("${w.ndx?.lastAt}"): no head part in the page (${v.opt ? `"${v.opt.text}"` : "none"}); nothing runs off the page sideways; no page errors`, !v.opt && !/5 largest/.test(v.auxTip) && v.ox <= 0 && errs.length === 0, { opt: v.opt, ox: v.ox, errs });
      await ctx.close(); }

    // (2) the part where all of Ruling 2 holds: ^NDX at its booked close of the members' day, 1D +1.20%. Here it must be
    // DRAWN, on the head's one line (the re-check of slice 10, G1b: elsewhere every check also accepts it left out). Worked
    // out from tokens.css and the letters' widths (IBM Plex Mono 0.6 em a letter; on GitHub's placement each letter a whole
    // px; slice 9's I2br-W2 model): in the scrolling layout at text M (zoom 1) the head's content box is 1920 - 24 (#wrap)
    // - 2 (the panel's border) - 20 (.phead's padding) = 1874 CSS px, and "05" (10 px, 12), "MOVERS" (11 px bold, .14em:
    // 48.84 as installed, 51.24 on GitHub), CSV (9 px, .08em, its padding, border and margin: 38.36 and 38.00) and the
    // head's three gaps of 10 px leave the line 1744.80 CSS px as installed and 1742.76 on GitHub. The whole line with the
    // part, "NDX constituents · closes of 10 Dec 2026" and the part at its longest ("· 5 largest by cap share in Nasdaq's
    // list together -10.00 pp (E) of the Nasdaq 100's +1.20%") at 10.5 px with the line's 6-px gap between them, takes
    // 831.30 as installed and 792.00 on GitHub: 913.50 and 950.76 px to spare
    { const { ctx, p, errs } = await open({ om_mock_ndx_close: close12 }, { width: 1920, height: 1080 }, M_); const w = await want(p), v = await view(p);
      ck(`1920x1080 text M, ^NDX booked (${JSON.stringify(w.ndx)}) on the members' day (${w.asOf}): the head's part "${v.opt?.text}", the five's contributions added together as worked out here ("${w.part}"); its tooltip "${v.opt?.tip}"`,
        !!v.opt && PART.test(v.opt.text) && v.opt.text === w.part && / \+1\.20%$/.test(v.opt.text) && v.opt.tip === w.partTip, { opt: v.opt, want: [w.part, w.partTip] });
      ck(`1920x1080 text M: the part ${v.opt?.shown && !v.noOpt ? "drawn" : "NOT drawn"}${v.optLine ? ", the whole line on one line" : ", the whole line on more than one line"} (the line ${v.auxW} px wide in a head of ${v.headW}; about 913 px to spare as worked out); the head ${v.headH} px, ${v.headH0} px without the part; the head's tooltip ends in it`,
        !!v.opt && v.opt.shown && !v.noOpt && v.optLine === true && Math.abs(v.headH - v.headH0) <= 0.5 && v.auxTip.endsWith(`· ${w.part?.slice(3)}`) && errs.length === 0, { opt: v.opt, noOpt: v.noOpt, optLine: v.optLine, w: [v.auxW, v.headW], h: [v.headH, v.headH0], auxTip: v.auxTip, errs });
      await ctx.close(); }

    // (3) each condition that fails: no part, and the column as it is
    for (const [name, flags, test] of [
      ["^NDX's booked close a day before the members' (om_mock_ndx_close day 1)", { om_mock_ndx_close: JSON.stringify({ pct: 1.2, day: 1 }) }, null],
      ["the Nasdaq 100's 1D +0.09%, under 0.10% as shown", { om_mock_ndx_close: JSON.stringify({ pct: 0.09 }) }, null],
      ["the members' figures INTRADAY (om_mock_live)", { om_mock_ndx_close: close12, om_mock_live: "1" }, null],
      ["a server with no `members` (om_mock_members \"0\")", { om_mock_ndx_close: close12, om_mock_members: "0" }, null],
      ["the second best mover with no share (om_mock_weight \"dash\")", { om_mock_ndx_close: close12, om_mock_weight: "dash" }, "dash"],
    ]) {
      const { ctx, p, errs } = await open(flags, { width: 1920, height: 1080 }, M_); const w = await want(p), v = await view(p);
      const extra = test === "dash" ? (() => { const sym = v.lists[0]?.rows[1]?.sym, x = sym ? at(v, sym) : null; return { ok: !!x && x.text === "–" && x.tip === w.cells[sym]?.tip && !!w.cells[sym] && w.cells[sym].tip.length > 0 && !x.up && !x.dn, x, sym }; })() : { ok: true };
      ck(`1920x1080 text M, ${name}: no head part (${v.opt ? `"${v.opt.text}"` : "none"}), the column drawn (${v.cbShown} cells)${test === "dash" ? `; that row's cell "${extra.x?.text}", its tooltip "${extra.x?.tip}"` : ""}; no page errors`,
        !v.opt && !/5 largest/.test(v.auxTip) && v.cbShown === 32 && extra.ok && errs.length === 0, { opt: v.opt, cbShown: v.cbShown, extra, errs });
      await ctx.close();
    }

    // (4) a company's two share classes merged into one row (lib/classes.ts; C1-FIX): its cell its company's share once
    // times the row's 1D, and every other cell's share over the caps with the other class taken out; "big" the class with
    // the larger cap the less traded, so the row's line is not the one whose cap counts; a dash where one class has no
    // share. With ^NDX booked the head's five largest are companies, each once; SECTOR PERFORMANCE names the classes
    for (const cls of ["1", "big", "dash"]) {
      const { ctx, p, errs } = await open({ om_mock_classes: cls, om_mock_ndx_close: close12 }, { width: 1920, height: 1080 }, M_); const w = await want(p), v = await view(p), sp = await sectors(p);
      const merged = Object.entries(w.cells).find(([, c]) => c.lines.length > 1), sym = merged?.[0], x = sym ? at(v, sym) : null, c = merged?.[1];
      const rows = v.lists.flatMap((l) => l.rows), bad = rows.filter((r) => { const k = w.cells[r.sym]; return !k || r.text !== k.text || r.tip !== k.tip; });
      ck(`1920x1080 text M, om_mock_classes "${cls}" (D ${w.D.toFixed(4)}): the merged row ${sym} (${c?.lines.join(" + ")}) "${x?.text}", "${x?.tip}"; each of the ${rows.length} rows' cell its company's share once times its 1D (${bad.length} not)`,
        !!x && !!c && c.lines.length === 2 && x.text === c.text && x.tip === c.tip && bad.length === 0 && (cls === "dash" ? x.text === "–" && / and \S+: one of these lines has no market cap/.test(x.tip) && w.D === 0
          : /^[+-]\d+\.\d\d$/.test(x.text) && x.tip.includes(", one company: ") && x.tip.includes(`at the larger of its classes' caps, ${cls === "big" ? c.lines[1] : c.lines[0]}'s) × ${c.lines[0]}'s 1D`) && w.D > 0) && errs.length === 0, { x, c, bad: bad.slice(0, 3).map((r) => ({ ...r, want: w.cells[r.sym] })), errs });
      ck(cls === "dash" ? `1920x1080 text M, om_mock_classes "dash", ^NDX booked: a class with no share holds the head's part back (${v.opt ? `"${v.opt.text}"` : "none"})`
        : `1920x1080 text M, om_mock_classes "${cls}", ^NDX booked: the head's part "${v.opt?.text}" ("${v.opt?.tip}"), the five largest companies, each once, as worked out here`,
        cls === "dash" ? !v.opt : !!v.opt && v.opt.text === w.part && v.opt.tip === w.partTip && w.partTip.includes(", each company once: "), { opt: v.opt, want: [w.part, w.partTip] });
      const once = ", a company with two share classes in the list (here " + w.here + ") counted once", wtOff = Object.entries(w.wt).filter(([k, v1]) => sp.wt[k] !== v1.toFixed(1));
      const wTh = sp.ths.find(([t]) => t === "Wt %")?.[1] ?? "", mTh = sp.ths.find(([t]) => /^Mkt cap %/i.test(t))?.[1] ?? "";
      // (with "dash" too: the company is one, and its cap counts once in Mkt cap %)
      ck(`1920x1080 text M, om_mock_classes "${cls}": SECTOR PERFORMANCE's words name ${w.here} ("${sp.tip}"; Wt %: "${wTh}"; Mkt cap %: "${mTh}"); each sector's Wt % its companies' shares once (${Object.keys(w.wt).length - wtOff.length} of ${Object.keys(w.wt).length}; ${w.pairSector} ${sp.wt[w.pairSector]})`,
        wtOff.length === 0 && !!w.here && sp.tip === `GICS sector names: from Wikipedia's S&P 500 list where the name is in it, else Yahoo Finance's classification mapped to GICS names. Sector moves weight each member by its share of the market caps in Nasdaq's list${once}.` && wTh === `Each sector's share of the market caps in Nasdaq's list${once}; worked out by the Monitor. Sector moves are weighted by it. Not the Nasdaq 100's own weights, which are not read.` && mTh.endsWith(once),
        { tip: sp.tip, wTh, mTh, wtOff, here: w.here });
      await ctx.close();
    }

    // (5) rule S: no share on any row (a list read with no total, or a server of before): nothing of it in the page
    { const { ctx, p, errs } = await open({ om_mock_weight: "none", om_mock_ndx_close: close12 }, { width: 1920, height: 1080 }, M_); const v = await view(p);
      ck(`1920x1080 text M, no row with a share (om_mock_weight "none"): MOVERS as before (${v.lists.map((l) => l.heads.replace(/,/g, " · ")).join(" | ")}; "${v.lists.map((l) => l.cap).join('", "')}"); no Contrib. cell, caption or part in the page (${v.cb}, ${v.cbcap}, ${v.opt ? 1 : 0}); no page errors`,
        v.lists.length === 2 && v.lists.every((l, i) => l.heads === WITH && l.cap === CAPS[i]) && v.cb === 0 && v.cbcap === 0 && !v.opt && !/5 largest|Contrib/.test(v.auxTip) && errs.length === 0, { lists: v.lists.map((l) => [l.heads, l.cap]), cb: v.cb, cbcap: v.cbcap, opt: v.opt, errs });
      await ctx.close(); }

    // (6) 1440x900 AUTO (lists of 720 CSS px): no room beside 1D σ, so the list is slice 9's; without 1D σ in the answer
    // (a server of before) the column is drawn after 1W
    for (const sigma of [true, false]) {
      const { ctx, p, errs } = await open(sigma ? { om_mock_sigma: null } : { om_mock_sigma: "0" }, { width: 1440, height: 900 }, AUTO); const w = await want(p), v = await view(p);
      const rows = v.lists.flatMap((l) => l.rows), bad = sigma ? rows.filter((x) => x.shown) : rows.filter((x) => { const c = w.cells[x.sym]; return !c || x.text !== c.text || !x.shown || !x.whole; });
      ck(sigma ? `1440x900 AUTO, the answer with 1D σ: MOVERS as slice 9 draws it (${v.lists.map((l) => l.heads.replace(/,/g, " · ")).join(" | ")}), no Contrib. cell or caption drawn (${v.cbShown}, ${v.cbcapShown}); captions "${v.lists.map((l) => l.cap).join('", "')}"`
        : `1440x900 AUTO, the answer without 1D σ (om_mock_sigma "0"): Contrib. after 1W (${v.lists.map((l) => l.heads.replace(/,/g, " · ")).join(" | ")}); every cell its row's figure, whole; captions "${v.lists.map((l) => l.cap).join('", "')}"`,
        v.lists.length === 2 && v.lists.every((l, i) => (sigma ? l.heads === WITH && l.cap === CAPS[i] : l.heads === `${WITHOUT},CONTRIB.` && l.cap === CAPS[i] + SUFFIX)) && (sigma ? v.cbShown === 0 && v.cbcapShown === 0 : v.cbShown === 32) && bad.length === 0 && v.ox <= 0 && errs.length === 0, { lists: v.lists.map((l) => [l.heads, l.cap]), cbShown: v.cbShown, bad: bad.slice(0, 3), ox: v.ox, errs });
      await ctx.close();
    }

    // (7) every other page, the switch on: nothing of it in the page; TAIEX's line only on TAIEX's (e2e/standin-words.cjs)
    { const { ctx, p: p0, errs } = await open({ om_mock_ndx_close: close12 }, { width: 1920, height: 1080 }, M_, "#equities/spx"); const seen = [];
      const TITLE = { topix: "TOPIX", nk225: "NIKKEI 225", spx: "S&P 500", ixic: "NASDAQ COMP", kospi: "KOSPI", hsi: "HANG SENG", sse: "SHANGHAI COMP", taiex: "TAIEX" };
      // TAIEX's own line carries this tooltip (lib/contrib.ts TAIEX_PART_TIP; its words: e2e/standin-words.cjs), which
      // begins "Contribution": it is TAIEX's line, not NASDAQ 100's words, so the count below leaves it out, and it must be
      // on TAIEX's page and on no other (PR #105's first run counted it as one of NASDAQ 100's words on TAIEX's page)
      const TAIEX_TIP = "Contribution, each company's weight times its 1D, is not shown here: the Monitor would weight each company by its market cap over TWSE's total market value, which it does not read.";
      await p0.close();
      // (each page in a page of its own, in the same context and with the same switches: no page read before its own drew)
      for (const id of Object.keys(TITLE)) {
        const p = await ctx.newPage(); p.on("pageerror", (e) => errs.push(e.message));
        await go(p, `#equities/${id}`, "table.eqmv tbody tr");
        const s = await p.evaluate((tip) => { const raw = document.body.innerHTML, tips = raw.split(tip).length - 1, html = raw.split(tip).join(""), opt = [...document.querySelectorAll(".src-opt")].map((e) => e.textContent); return { page: document.querySelector('.panel[data-k="eq-index"] .phead .t')?.textContent ?? "", cb: document.querySelectorAll(".c-cb, .c-cbcap, .mvwrap.cb").length, words: (html.match(/Contrib|5 largest by cap share/g) ?? []).length, opt, tips }; }, TAIEX_TIP);
        seen.push([id, s]); await p.close();
      }
      const bad = seen.filter(([id, s]) => s.page !== TITLE[id] || s.cb || s.words || (id === "taiex" ? !(s.opt.length === 1 && /^ · contribution not shown: /.test(s.opt[0]) && s.tips >= 1) : s.opt.length || s.tips));
      ck(`the other eight pages, the switch on (${seen.map(([id, s]) => `${id} "${s.page}"`).join(", ")}): no Contrib. column, caption or words, no five largest; TAIEX's line and its tooltip on TAIEX's page alone; no page errors`, seen.length === 8 && bad.length === 0 && errs.length === 0, { bad, errs });
      await ctx.close(); }

    // (8) the switch off (an account outside the preview list): #equities/ndx opens the default page, with none of it
    { const { ctx, p, errs } = await open({ om_idx: "0", om_mock_ndx_close: close12 }, { width: 1920, height: 1080 }, M_); const v = await view(p);
      const html = await p.evaluate(() => (document.body.innerHTML.match(/Contrib|5 largest by cap share|contribution not shown/g) ?? []).length);
      ck(`the switch off: #equities/ndx opens "${v.page}", with no Contrib. cell, caption, part or words (${v.cb}, ${v.cbcap}, ${v.opt ? 1 : 0}, ${html}); no page errors`, v.page === "NIKKEI 225" && v.cb === 0 && v.cbcap === 0 && !v.opt && html === 0 && errs.length === 0, { page: v.page, cb: v.cb, opt: v.opt, html, errs });
      await ctx.close(); }
  }

  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
