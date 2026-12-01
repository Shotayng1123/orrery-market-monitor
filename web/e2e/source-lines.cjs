// Source lines: drawn whole or in their short form, never cut; "personal use" whole, on a computer and a phone, and in
// FULL; JPX's holiday calendar named with "(personal use)"; no source named that is not read (round 3b, 22 Nov 2026:
// UI-2 and LV-1 to LV-5 of the second review of P-1, by the designer's B.0.3 and B.1).
// On the local copy (5179), six tabs (`om_paper` "0", the page as published). Every page sets its clock
// (`om_mock_now`), so nothing here depends on the hour or the day. Lengths are CSS px of the page's own layout.
//   [1] the one-screen layout at 1179x800, 1280x720, 1440x900, 1920x1080 (AUTO), 1114x800 (S) and 1507x900 (L), on
//       EQUITIES with the Nikkei 225 and TOPIX, RATES & FX, WATCHLIST and a Tokyo stock's News screen: no panel head's
//       source line has its drawn text (a range over it) wider than its own box, none scrolls; a "personal use" that is
//       drawn lies wholly inside its head; a line in its short form has the whole line as its tooltip; EQUITIES'
//       SHORT INTEREST reads "JPX · personal use" with at least 145 px to spare (twice the largest difference the
//       designer measured between the two letter placements)
//   [2] the same with DejaVu Sans forced (a wider face) at 1179x800 and 1440x900
//   [3] 1440x900 resized to 1179x800 and back, with no reload: never cut at any step; FLOW BY SECTOR's line takes its
//       compact form beside its title at 1179x800 (until R2 of the check of fix part 3, the head's second line) and
//       comes back to the form it had
//   [4] the short form's "personal use" opens Help at its paragraph, as the whole line's does
//   [5] a phone at 360, 375 and 390 px: the dot keeps a space on each side ("JPX · personal use", the distance from the
//       dot to "personal" a space ±0.5 px); no heading's title on two lines; every source line inside its heading
//   [6] FULL: "personal use" opens Help over the page, scrolled to its paragraph
//   [7] Tokyo's holiday (Mon 23 Nov 2026): every text that names JPX's calendar says "(personal use)" right after it
//   [8] TOPIX's PROXY badges, and Help's PROXY row, name what the prices are (Yahoo Finance's), not an official close
//       nobody reads, nor "during the session"; Help's "opens 22:30 SGT" row names the header's chips for the scrolling
//       layout only, where they are drawn (WD-1 and WD-3 of the final review of pull request #50)
//   [11] SCREENER on all seven EQUITIES pages names who published the list's members and when (D-I1 of the designer's
//       review of the index pages' work order, §2.4; IDX-1a-2, 1 Dec 2026): on a computer the whole line with its date
//       and the unit of turnover and net flow, with the market closed and open, and every short form of the one-screen
//       layout the publisher and the date; with a server from before IDX-1a-1 (no `members`), the line and no date; on
//       a phone "members: ‹publisher›" with no date, whole in its heading at 390 and 320 px, and a card with the list and
//       its date. "personal use" and the owner's paragraph on TOPIX, NIKKEI 225 and NASDAQ COMP only, in the line and its
//       card (D-R3). A stock's line credits the Tokyo lists' publishers and, since IDX-1c (1 Dec 2026), Nasdaq's list of the
//       Nasdaq 100's members, "(Nasdaq · personal use)"; never Wikipedia's lists or China Securities Index's (D-R18): a
//       Seoul, Hong Kong or Shanghai stock in its own list, and a US stock in the S&P 500 alone. The Nikkei 225's line,
//       which names its weights too, claims no date in any form or card, as live: the weights drawn are the statistics
//       job's copy, whose date the answer does not give (B-1 of the slice's check)
//   [9] and [10] (EQUITIES' statistics heads, which must take no table row or chart height; a Tokyo stock's line with
//       its memberships' credit) are the suite source-lines-fit since the check of fix part 4 (23 Nov 2026), widened to
//       the three indices whose names are a STAND-IN and to names of any length: each suite stays under three minutes
// It must pass as installed and GitHub's way (letters on whole px).
// Run from web/:  node e2e/run.cjs source-lines   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2400)}`); };
const MORNING = "2026-11-23T23:10:00Z", HOLIDAY = "2026-11-23T02:00:00Z";
const DEJAVU = "*{font-family:'DejaVu Sans'!important}";
const WINDOWS = [[1179, 800, "AUTO"], [1280, 720, "AUTO"], [1440, 900, "AUTO"], [1920, 1080, "AUTO"], [1114, 800, "S"], [1507, 900, "L"]];
const PAGES = [["equities", ".panel[data-k='eq-short'] .phead .aux"], ["equities/topix", ".panel[data-k='eq-short'] .phead .aux"], ["rates", ".panel[data-k='curve'] .phead .aux"], ["watch", ".panel[data-k='wl-earn'] .phead .aux"], ["asset/7203.T", "#st-short-src", "SHORT INTEREST"]];
const SPARE = 145;

async function open(b, { vw, vh, size = "AUTO", compact = true, clock = MORNING }) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
  await ctx.addInitScript(([at, prefs]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_prefs", JSON.stringify(prefs)); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); } catch {} }, [clock, { size, compact, v: 2 }]);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  return { ctx, p, errs };
}
const settle = async (p, ms = 250) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(ms); };
async function go(p, hash, sel, chip, face = "") {
  await p.goto(`${MOCK}#${hash}`, { waitUntil: "networkidle" }); await p.waitForSelector(chip ? "#scrbar .chip-sm" : sel, { timeout: 20000 });
  await p.addStyleTag({ content: "#mockbar{display:none!important}" + face }); await settle(p);
  // a face put in by the check comes with no font event (a page's own web face sends "loadingdone", on which the fit runs
  // again): a resize, on which the fit runs too, has every source line fitted in the face now drawn
  if (face) { await p.evaluate(() => window.dispatchEvent(new Event("resize"))); await settle(p, 300); }
  // a stock's SHORT INTEREST is on its News screen in the one-screen layout: GO TO › SHORT INTEREST
  if (chip) { await p.locator("#scrbar .chip-sm").filter({ hasText: new RegExp(`^${chip}$`, "i") }).first().click(); await p.waitForSelector(sel, { timeout: 10000 }); await settle(p, 300); }
}

// Every source line in a panel head: its drawn text (a range over the form that shows) against its own content box,
// scrolling, the "personal use" that shows against the head's box, and the tooltip of a line in its short form.
const audit = (p) => p.evaluate(() => {
  const z = Number(document.body.style.zoom) || 1, R = (e) => e.getBoundingClientRect(), px = (x) => Math.round((x / z) * 10) / 10;
  // the whole line as words: no star, and a badge's word apart from the words beside it ("INTRADAY KOSPI200 …")
  const words = (el) => { const c = el.cloneNode(true); c.querySelectorAll(".badge").forEach((x) => x.replaceWith(` ${x.textContent} `)); return c.textContent.replace(/[☆★]/g, "").replace(/\s+/g, " ").trim(); };
  return [...document.querySelectorAll(".phead .aux")].filter((a) => a.getClientRects().length && a.textContent.trim()).map((a) => {
    const head = a.closest(".phead"), t = head.querySelector(".t"), vis = [...a.querySelectorAll(":scope > .src-long, :scope > .src-short, :scope > .src-compact, :scope > .src-min")].find((e) => getComputedStyle(e).display !== "none") ?? a;
    const rg = document.createRange(); rg.selectNodeContents(vis); const cs = getComputedStyle(a), box = R(a).width - (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) * z, need = rg.getBoundingClientRect().width;
    const pu = [...vis.querySelectorAll(".puse")].find((e) => e.getClientRects().length) ?? null, hr = R(head), ar = R(a);
    const puIn = pu ? (() => { const r = R(pu); return r.left >= Math.max(hr.left, ar.left) - 0.5 && r.right <= Math.min(hr.right, ar.right) + 0.5 && r.top >= hr.top - 0.5 && r.bottom <= hr.bottom + 0.5; })() : null;
    const long = a.querySelector(":scope > .src-long"), compact = a.classList.contains("compact") || a.classList.contains("min"), short = a.classList.contains("short") || compact;
    return { panel: t ? t.textContent.trim() : "?", k: head.parentElement?.dataset.k ?? "", text: vis.textContent.replace(/\s+/g, " ").trim(), need: px(need), box: px(box), spare: px(box - need), over: need > box + 0.01, scrolls: a.scrollWidth > a.clientWidth, pu: !!pu, puIn, short, compact, wrap: a.classList.contains("wrap"), tipWhole: !short || (!!long && a.title === words(long)), headH: px(hr.height) };
  });
});
const bad = (rows) => rows.filter((r) => r.over || r.scrolls || r.puIn === false || !r.tipWhole);
const label = (w, h, size) => `${w}x${h}${size !== "AUTO" ? ` ${size}` : ""}`;

(async () => {
  const b = await chromium.launch();
  try {
    console.log("\n[1] the one-screen layout: every source line whole or in its short form, never cut");
    for (const [w, h, size] of WINDOWS) {
      const { ctx, p, errs } = await open(b, { vw: w, vh: h, size });
      const all = [], short = [];
      for (const [hash, sel, chip] of PAGES) { await go(p, hash, sel, chip); const rows = await audit(p); all.push(...rows.map((r) => ({ ...r, page: hash }))); }
      const term = await p.evaluate(() => document.body.classList.contains("term"));
      for (const hash of ["equities", "equities/topix"]) { const r = all.find((x) => x.page === hash && x.k === "eq-short"); short.push(r); }
      const badRows = bad(all);
      ck(`${label(w, h, size)}: ${all.length} source lines on the five screens, none cut, none wider than its box, every "personal use" drawn inside its head, every short form with the whole line as its tooltip (${all.filter((r) => r.short).length} in a short form, ${all.filter((r) => r.compact).length} of them compact, ${all.filter((r) => r.wrap).length} on the head's second line)`, term && all.length >= 20 && badRows.length === 0 && errs.length === 0, { term, badRows, errs });
      ck(`${label(w, h, size)}: EQUITIES' SHORT INTEREST (Nikkei 225, TOPIX) reads "${short[0]?.text}" with ${short.map((r) => r?.spare).join(" and ")} px to spare (at least ${SPARE}), "personal use" whole in its head`, short.every((r) => r && r.text === "JPX · personal use" && r.short && r.spare >= SPARE && r.puIn === true), short);
      await ctx.close();
    }

    console.log("\n[2] a wider face: DejaVu Sans forced");
    for (const [w, h] of [[1179, 800], [1440, 900]]) {
      const { ctx, p, errs } = await open(b, { vw: w, vh: h });
      const all = [];
      for (const [hash, sel, chip] of PAGES) { await go(p, hash, sel, chip, DEJAVU); all.push(...(await audit(p)).map((r) => ({ ...r, page: hash }))); }
      const badRows = bad(all), sh = all.filter((r) => r.k === "eq-short");
      ck(`${w}x${h} in DejaVu Sans: ${all.length} source lines, none cut or wider than its box; SHORT INTEREST "${sh[0]?.text}" with ${sh.map((r) => r.spare).join(" and ")} px to spare`, all.length >= 20 && badRows.length === 0 && sh.length === 2 && sh.every((r) => r.spare >= SPARE && r.puIn) && errs.length === 0, { badRows, sh, errs });
      await ctx.close();
    }

    console.log("\n[3] a window resized with no reload: the line follows its head's width");
    {
      const { ctx, p, errs } = await open(b, { vw: 1440, vh: 900 });
      await go(p, "equities", ".panel[data-k='eq-flow'] .phead .aux");
      const step = async (w, h) => { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(450); const rows = await audit(p); return { rows, flow: rows.find((r) => r.k === "eq-flow") }; };
      const a = await step(1440, 900), c = await step(1179, 800), d = await step(1440, 900);
      // FLOW BY SECTOR's short form is wider than its head's room at 1179x800: it took the head's second line there until
      // the compact form (R2 of the check of fix part 3), which stands beside the title
      const form = (f) => (!f ? "none" : f.wrap ? "on the head's second line" : f.compact ? "compact beside its title" : f.short ? "short beside its title" : "whole beside its title");
      ck(`1440x900 → 1179x800 → 1440x900: never cut (${[a, c, d].map((s) => bad(s.rows).length).join(", ")} cut); FLOW BY SECTOR "${c.flow?.text}" ${form(c.flow)} at 1179x800, then "${d.flow?.text}" ${form(d.flow)} at 1440x900, as at first`,
        [a, c, d].every((s) => bad(s.rows).length === 0) && !!c.flow && c.flow.compact && !c.flow.wrap && !!d.flow && !d.flow.wrap && !!a.flow && !a.flow.wrap && form(a.flow) === form(d.flow) && errs.length === 0, { a: a.flow, c: c.flow, d: d.flow, cut: [a, c, d].map((s) => bad(s.rows)), errs });
      await ctx.close();
    }

    console.log("\n[4] the short form's \"personal use\" opens Help at its paragraph");
    {
      const { ctx, p, errs } = await open(b, { vw: 1440, vh: 900 });
      await go(p, "equities/topix", ".panel[data-k='eq-short'] .phead .aux");
      const shown = p.locator(".panel[data-k='eq-short'] .phead .aux .src-short .puse");
      const before = await shown.isVisible();
      await shown.click(); await p.waitForSelector("#help-personal-use", { timeout: 5000 }); await p.waitForTimeout(250);
      const h = await p.evaluate(() => { const row = document.querySelector("#help-personal-use"), box = document.querySelector(".helpbody").getBoundingClientRect(), r = row.getBoundingClientRect(); return { at: row.classList.contains("at"), inView: r.top >= box.top - 1 && r.bottom <= box.bottom + 1 }; });
      ck(`SHORT INTEREST's short line: "personal use" can be pressed (${before ? "drawn" : "not drawn"}) and Help opens with its paragraph outlined and in view`, before && h.at && h.inView && errs.length === 0, { before, h, errs });
      await ctx.close();
    }

    console.log("\n[5] a phone: \"· personal use\" with a space on each side of the dot; titles on one line");
    for (const [w, h] of [[360, 800], [375, 667], [390, 664]]) {
      const ctx = await b.newContext({ ...devices["iPhone 13"], viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      await ctx.addInitScript(([at]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); } catch {} }, [MORNING]);
      const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      const rows = [];
      for (const hash of ["equities", "equities/topix", "asset/7203.T"]) {
        await p.goto(`${MOCK}#${hash}`, { waitUntil: "networkidle" }); await p.waitForSelector(".psrc", { timeout: 20000 }); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p, 300);
        rows.push(...(await p.evaluate(() => [...document.querySelectorAll(".psrc")].filter((x) => x.getClientRects().length).map((x) => {
          const R = (e) => e.getBoundingClientRect(), h2 = x.closest("h2"), title = h2.querySelector(":scope > span:first-child"), pu = x.querySelector(".pu");
          // the dot: the last "·" of the line's own text, outside "personal use"
          let dot = null; const tw = document.createTreeWalker(x, NodeFilter.SHOW_TEXT); for (let n = tw.nextNode(); n; n = tw.nextNode()) { const i = n.nodeValue.lastIndexOf("·"); if (i >= 0 && !pu.contains(n)) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); dot = r.getBoundingClientRect(); } }
          if (!dot) return { section: title.textContent, line: x.textContent, gap: null, space: null, titleLines: 0, inside: false, h2H: 0 };
          const sp = document.createElement("span"); sp.textContent = " "; sp.style.whiteSpace = "pre"; x.appendChild(sp); const space = R(sp).width; sp.remove();
          const tr = document.createRange(); tr.selectNodeContents(title); const lines = tr.getClientRects().length; const lh = parseFloat(getComputedStyle(title).lineHeight) || 16;
          const hr = R(h2), br = R(x);
          return { section: title.textContent, line: x.textContent, gap: Math.round((R(pu).left - dot.right) * 10) / 10, space: Math.round(space * 10) / 10, titleLines: Math.round(R(title).height / lh) <= 1 && lines <= 1 ? 1 : 2, inside: br.left >= hr.left - 0.5 && br.right <= hr.right + 0.5 && br.top >= hr.top - 0.5 && br.bottom <= hr.bottom + 0.5, h2H: Math.round(hr.height) };
        }))).map((r) => ({ ...r, page: hash })));
      }
      const off = rows.filter((r) => Math.abs(r.gap - r.space) > 0.5 || r.titleLines !== 1 || !r.inside || !/ · personal use$/.test(r.line));
      ck(`${w} px: ${rows.length} source lines (${[...new Set(rows.map((r) => `"${r.line}"`))].join(", ")}), the dot then a space (${[...new Set(rows.map((r) => `${r.gap} of ${r.space} px`))].join(", ")}), every title on one line, every line inside its heading (headings ${[...new Set(rows.map((r) => r.h2H))].join(" or ")} px)`, rows.length >= 5 && off.length === 0 && errs.length === 0, { off, errs });
      await ctx.close();
    }

    console.log("\n[6] FULL: \"personal use\" opens Help over the page, at its paragraph");
    {
      const { ctx, p, errs } = await open(b, { vw: 1440, vh: 900 });
      await go(p, "equities/topix", "#eq-members-src");
      await p.click("#more-btn"); await p.waitForTimeout(60); await p.click("#fs-ctl");   // FULL is in the one-screen header's menu (≡)
      await p.waitForFunction(() => document.body.classList.contains("full"), null, { timeout: 5000 }).catch(() => {});
      const full = await p.evaluate(() => ({ full: document.body.classList.contains("full"), header: getComputedStyle(document.querySelector("#topbar")).display }));
      await p.locator("#eq-members-src .puse").click(); await p.waitForTimeout(400);
      const h = await p.evaluate(() => { const box = document.querySelector(".helpbox"), row = document.querySelector("#help-personal-use"); if (!box || !row) return null; const b = box.getBoundingClientRect(), body = document.querySelector(".helpbody").getBoundingClientRect(), r = row.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), onScreen: b.width > 100 && b.height > 100 && b.top >= 0 && b.bottom <= innerHeight + 1, rowIn: r.top >= body.top - 1 && r.bottom <= body.bottom + 1, at: row.classList.contains("at") }; });
      ck(`FULL on (the header ${full.header === "none" ? "hidden" : "drawn"}): SCREENER's "personal use" opens Help on screen (${h ? `${h.w}x${h.h} px` : "nothing"}), its paragraph outlined and in view`, full.full && full.header === "none" && !!h && h.onScreen && h.rowIn && h.at && errs.length === 0, { full, h, errs });
      await ctx.close();
    }

    console.log("\n[7] Tokyo's holiday: JPX's calendar is named with \"(personal use)\"");
    {
      const { ctx, p, errs } = await open(b, { vw: 1440, vh: 900, compact: false, clock: HOLIDAY });
      await p.goto(`${MOCK}#market`, { waitUntil: "networkidle" }); await p.waitForSelector("table.mkt"); await settle(p, 400);
      const texts = async () => p.evaluate(() => { const out = []; for (const e of document.querySelectorAll("*")) { const t = e.getAttribute("title"); if (t && /JPX's calendar|calendar \(JPX/.test(t)) out.push(t); } const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/JPX's calendar/.test(n.nodeValue)) out.push(n.nodeValue); return out; });
      const market = await texts();
      await p.locator("#help-ctl").click(); await p.waitForSelector(".helpbox"); const help = await p.evaluate(() => [...document.querySelectorAll(".helpbox dd")].map((d) => d.textContent).filter((t) => /JPX's calendar/.test(t)));
      await ctx.close();
      const ph = await b.newContext({ ...devices["iPhone 13"], deviceScaleFactor: 1 });
      await ph.addInitScript(([at]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); } catch {} }, [HOLIDAY]);
      const pp = await ph.newPage(); await pp.goto(`${MOCK}#market`, { waitUntil: "networkidle" }); await pp.waitForSelector(".mp-sec"); await settle(pp, 400);
      const row = pp.locator(".mp-row, .mrow, [data-sym]").filter({ hasText: /Nikkei 225/ }).first();
      if (await row.count()) { await row.click().catch(() => {}); await pp.waitForTimeout(400); }
      const phone = await pp.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/JPX's calendar/.test(n.nodeValue)) out.push(n.nodeValue); return out; });
      await ph.close();
      const all = [...market, ...help, ...phone], missing = all.filter((t) => [...t.matchAll(/JPX's calendar(?! \(personal use\))/g)].length > 0);
      ck(`${all.length} texts name JPX's calendar (${market.length} on MARKETS' tooltips, ${help.length} in Help, ${phone.length} in a phone's opened Nikkei 225 row), each followed by "(personal use)"`, market.length > 0 && help.length > 0 && missing.length === 0 && errs.length === 0, { missing, help, phone, errs });
    }

    console.log("\n[8] TOPIX's PROXY: what its prices are, and no source that is not read");
    {
      const { ctx, p, errs } = await open(b, { vw: 1440, vh: 900, compact: false });
      await go(p, "equities/topix", ".panel[data-k='eq-index'] .phead .badge.proxy");
      const eq = await p.locator(".panel[data-k='eq-index'] .phead .badge.proxy").getAttribute("title");
      await p.goto(`${MOCK}#market`, { waitUntil: "networkidle" }); await p.waitForSelector("table.mkt"); await settle(p);
      const mk = await p.evaluate(() => [...document.querySelectorAll("table.mkt .badge.proxy, table.mkt [title]")].map((e) => e.getAttribute("title")).filter((t) => t && /stands in for/.test(t)));
      ck(`EQUITIES: "${eq}"; MARKETS: "${mk[0]}": Yahoo Finance's prices, and no "official" close`, /Yahoo Finance's/.test(eq ?? "") && !/official/i.test(eq ?? "") && mk.length > 0 && mk.every((t) => /Yahoo Finance's/.test(t) && !/official/i.test(t)) && errs.length === 0, { eq, mk, errs });
      // WD-1 and WD-3 of the final review of pull request #50: Help's PROXY row said 1306.T stood for TOPIX "during the
      // session" (every TOPIX figure is its Yahoo price at all hours); its "opens 22:30 SGT" row said the header's market
      // chips give the opening, and the one-screen layout draws no chips
      const helpRow = async (pg, k) => pg.evaluate((k) => [...document.querySelectorAll(".helpbox dt")].find((d) => d.textContent === k)?.nextElementSibling?.textContent ?? null, k);
      await p.locator("#help-ctl").click(); await p.waitForSelector(".helpbox");
      const proxy = await helpRow(p, "PROXY"), opens = await helpRow(p, "opens 22:30 SGT");
      const chips = await p.evaluate(() => [...document.querySelectorAll("#mktstat [title]")].filter((e) => e.getClientRects().length && /opens/.test(e.title)).length);
      await ctx.close();
      const t = await open(b, { vw: 1440, vh: 900 });
      await t.p.goto(`${MOCK}#market`, { waitUntil: "networkidle" }); await t.p.waitForSelector("table.mkt"); await settle(t.p);
      const term = await t.p.evaluate(() => ({ term: document.body.classList.contains("term"), chips: [...document.querySelectorAll("#mktstat")].filter((e) => e.getClientRects().length).length }));
      await t.ctx.close();
      ck(`Help: PROXY "${proxy}"; "opens 22:30 SGT" says the chips give it in the scrolling layout (${chips} chip(s) with an opening drawn there) and not in the one-screen layout, which draws ${term.chips} (term ${term.term})`, /1306\.T ETF for TOPIX: its prices, intraday and daily, are Yahoo Finance's/.test(proxy ?? "") && !/during the session/.test(proxy ?? "") && /in the scrolling layout so do the exchange chips in the header/.test(opens ?? "") && !/the market chips in the header say it too/.test(opens ?? "") && chips > 0 && term.term && term.chips === 0 && t.errs.length === 0, { proxy, opens: opens?.slice(-260), chips, term });
    }

    console.log("\n[11] SCREENER names who published each list's members, and when; \"personal use\" only where the owner gave it (IDX-1a-2)");
    {
      // the mock holds each list six days before the page's clock (lib/mock.ts): MORNING 23 Nov 23:10 UTC, so 17 Nov 2026
      const D = "17 Nov 2026", DM = "17 Nov";
      const LISTS = [
        ["topix", "JPY", true, "JPX", `members: JPX, list of TSE-listed issues (東証上場銘柄一覧) of ${D}`, `TOPIX's members and their sectors: JPX, list of TSE-listed issues (東証上場銘柄一覧) of ${D}.`, true],
        ["nk225", "JPY", true, "Nikkei", "members and weights: Nikkei Inc., Nikkei 225 weights file", "The Nikkei 225's members and weights: Nikkei Inc., its weights file.", false],
        ["spx", "USD", false, "Wikipedia", `members: Wikipedia's list, read ${D} (not the index publisher's)`, null, true],
        ["ixic", "USD", true, "Nasdaq", `members: Nasdaq's Nasdaq 100 list, read ${D}`, null, true],
        ["kospi", "KRW", false, "Korean Wikipedia", `members: Korean Wikipedia's list, read ${D} (not the index publisher's)`, null, true],
        ["hsi", "HKD", false, "Wikipedia", `members: Wikipedia's list, read ${D} (not the index publisher's)`, null, true],
        ["sse", "CNY", false, "China Securities Index", `members: China Securities Index's file of ${D}`, null, true],
      ];
      const PERSONAL = "Files from JPX, Nikkei, JSF and fund issuers are used on the owner's statement that this Monitor's use is personal and non-commercial (20 Nov 2026). Each is credited where it is used. Nasdaq's list of the Nasdaq 100's members is read on the same basis, by the owner's decision of 24 Nov 2026, and credited where it is used.";
      const scr = (p) => p.evaluate(() => {
        const a = document.querySelector(".panel[data-k='eq-screener'] > .phead > .aux"); if (!a) return null;
        const vis = [...a.querySelectorAll(":scope > .src-long, :scope > .src-short, :scope > .src-compact, :scope > .src-min")].find((e) => getComputedStyle(e).display !== "none") ?? a;
        const flat = (e) => { const c = e.cloneNode(true); c.querySelectorAll(".badge").forEach((x) => x.replaceWith(` ${x.textContent} `)); return c.textContent.replace(/\s+/g, " ").trim(); };
        return { whole: flat(a.querySelector(":scope > .src-long") ?? a), shown: flat(vis), members: document.querySelector("#eq-members-src")?.textContent.replace(/\s+/g, " ").trim() ?? null, puse: a.querySelectorAll(".puse").length, words: /personal use/.test(a.textContent), form: a.classList.contains("wrap") ? "second line" : a.classList.contains("min") ? "min" : a.classList.contains("compact") ? "compact" : a.classList.contains("short") ? "short" : "whole" };
      });
      // a computer: the scrolling layout (the whole line) with the market closed and open, and the one-screen layout
      for (const [mode, compact, live] of [["the scrolling layout, market closed", false, false], ["the scrolling layout, market open (INTRADAY)", false, true], ["the one-screen layout, market closed", true, false], ["the one-screen layout, market open (INTRADAY)", true, true]]) {
        const { ctx, p, errs } = await open(b, { vw: 1440, vh: 900, compact });
        if (live) await ctx.addInitScript(() => { try { localStorage.setItem("om_mock_live", "1"); } catch {} });
        const bad = [], seen = [];
        for (const [id, ccy, personal, pub, long, , dated] of LISTS) {
          await go(p, `equities/${id}`, ".panel[data-k='eq-screener'] table"); await p.waitForTimeout(150);
          const x = await scr(p); seen.push(`${id}: "${compact ? x?.shown : x?.members}"`);
          if (!x) { bad.push(`${id}: no SCREENER line`); continue; }
          if (!compact) {
            if (x.members !== long + (personal ? " · personal use" : "")) bad.push(`${id}: "${x.members}"`);
            if (!x.whole.endsWith(` · ${ccy} · ${long}${personal ? " · personal use" : ""}`)) bad.push(`${id}: the unit ${ccy} and the members line not at the line's end: "${x.whole}"`);
          } else if (!x.shown.includes(x.form === "whole" ? long : `members: ${pub}${dated ? `, ${DM}` : ""}`) || !x.shown.split(" · ").includes(ccy)) bad.push(`${id}: the ${x.form} form "${x.shown}" without the publisher, the date or ${ccy}`);
          if (!dated && (x.whole.includes(DM) || x.shown.includes(DM))) bad.push(`${id}: the list's date on a line that names the weights too: "${x.shown}"`);
          if (personal !== (x.puse > 0) || personal !== x.words) bad.push(`${id}: "personal use" ${x.puse} time(s), where the owner ${personal ? "gave" : "did not give"} it`);
        }
        ck(`1440x900, ${mode}: SCREENER on the seven pages names the members' publisher and date (the Nikkei 225's, which names its weights too, no date), and the unit of turnover and net flow; "personal use" on TOPIX, NIKKEI 225 and NASDAQ COMP only (${seen.join("; ")})`, bad.length === 0 && errs.length === 0, { bad, errs });
        await ctx.close();
      }
      // a server from before IDX-1a-1: no `members` in its answer, so no date is claimed
      {
        const { ctx, p, errs } = await open(b, { vw: 1440, vh: 900, compact: false });
        await ctx.addInitScript(() => { try { localStorage.setItem("om_mock_members", "0"); } catch {} });
        await go(p, "equities/spx", ".panel[data-k='eq-screener'] table"); const sp = await scr(p);
        await go(p, "equities/topix", ".panel[data-k='eq-screener'] table"); const tp = await scr(p);
        ck(`a server from before IDX-1a-1 (no members' date): S&P 500 "${sp?.members}", TOPIX "${tp?.members}": the publisher, no date`, sp?.members === "members: Wikipedia's list (not the index publisher's)" && tp?.members === "members: JPX, list of TSE-listed issues (東証上場銘柄一覧) · personal use" && errs.length === 0, { sp, tp, errs });
        await ctx.close();
      }
      // a phone: "members: ‹publisher›" with no date, whole in its heading; its card the list and its date, and the owner's
      // paragraph only where the line says "personal use" (D-R3, D-R19)
      for (const [w, h] of [[390, 664], [320, 568]]) {
        const ctx = await b.newContext({ ...devices["iPhone 13"], viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        await ctx.addInitScript(([at]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); } catch {} }, [MORNING]);
        const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
        const bad = [], seen = [];
        for (const [id, , personal, pub, long, full] of LISTS) {
          await p.goto(`${MOCK}#equities/${id}`, { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred", { timeout: 20000 }); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p, 300);
          const sec = p.locator(".mp-sec", { has: p.locator('h2 > span:first-child:text-is("Screener")') }), line = sec.locator("h2 .psrc");
          if (!(await line.count())) { bad.push(`${id}: no members line`); seen.push(`${id}: none`); continue; }
          // whole: every letter inside its heading and the screen (the text's own boxes; the button's scrollWidth runs 4 px past
          // its box on live's TOPIX line too, with nothing clipped: its overflow is visible)
          const g = await line.evaluate((x) => { const h2 = x.closest("h2"), R = (e) => e.getBoundingClientRect(), r = R(x), hr = R(h2), rg = document.createRange(); rg.selectNodeContents(x); const t = rg.getBoundingClientRect(); return { text: x.textContent, inside: r.left >= hr.left - 0.5 && r.right <= hr.right + 0.5 && r.right <= innerWidth + 0.5, cut: t.left < hr.left - 0.5 || t.right > Math.min(hr.right, innerWidth) + 0.5 || (getComputedStyle(x).overflowX !== "visible" && x.scrollWidth > x.clientWidth + 0.5), h2H: Math.round(hr.height) }; });
          seen.push(`${id}: "${g.text}" (${g.h2H} px)`);
          if (g.text !== `members: ${pub}${personal ? " · personal use" : ""}`) bad.push(`${id}: "${g.text}"`);
          if (!g.inside || g.cut) bad.push(`${id}: the line cut or outside its heading`, g);
          await line.scrollIntoViewIfNeeded(); await line.tap(); await p.waitForSelector(".sheet", { timeout: 5000 }).catch(() => {});
          const card = await p.evaluate(() => { const s = document.querySelector(".sheet"); return s ? { title: s.querySelector(".sheet-head .t")?.textContent, lines: [...s.querySelectorAll(".psrc-p")].map((x) => x.textContent), text: s.textContent } : null; });
          if (!card || card.title !== "Source" || card.lines[0] !== (full ?? long) || JSON.stringify(card.lines.slice(1)) !== JSON.stringify(personal ? [PERSONAL] : []) || (!personal && /personal use|personal and non-commercial/.test(card.text))) bad.push(`${id}: the card ${JSON.stringify(card)}`);
          if (card) { await p.locator(".sheet-head .x").tap(); await p.waitForTimeout(250); }
        }
        ck(`${w} px: SCREENER's line on the seven pages, "members: ‹publisher›" with no date, whole in its heading (${seen.join("; ")}); its card the list and its date, with the owner's paragraph on TOPIX, NIKKEI 225 and NASDAQ COMP only`, bad.length === 0 && errs.length === 0, { bad, errs });
        await ctx.close();
      }
      // a stock's line: the Tokyo lists' publishers and Nasdaq's list credited (IDX-1c), never Wikipedia's lists or China
      // Securities Index's file (D-R18). The mock draws every symbol outside Tokyo in the S&P 500 and the Nasdaq 100: the
      // Seoul, Hong Kong and Shanghai stocks and JPM are put in their own lists with `om_mock_indices` (lib/mockStock.ts)
      {
        const { ctx, p, errs } = await open(b, { vw: 1440, vh: 900, compact: false });
        await ctx.addInitScript(() => { try { localStorage.setItem("om_mock_indices", JSON.stringify({ "005930.KS": ["KOSPI200"], "0700.HK": ["HSI"], "600519.SS": ["SSE180"], JPM: ["SP500"] })); } catch {} });
        const out = [];
        for (const sym of ["NVDA", "JPM", "005930.KS", "0700.HK", "600519.SS", "7203.T"]) {
          await p.goto(`${MOCK}#asset/${encodeURIComponent(sym)}`, { waitUntil: "networkidle" }); await p.waitForSelector("#st-members", { timeout: 20000 }); await settle(p, 200);
          out.push(await p.evaluate((sym) => ({ sym, members: document.querySelector("#st-members")?.textContent, by: document.querySelector("#st-members-by")?.textContent.replace(/\s+/g, " ").trim() ?? null, wiki: /Wikipedia|China Securities|Nasdaq's/.test(document.querySelector("#st-members")?.closest(".phead, .sthead, .panel")?.textContent ?? "") }), sym));
        }
        const want = { NVDA: ["SP500, NDX", "(Nasdaq · personal use)"], JPM: ["SP500", null], "005930.KS": ["KOSPI200", null], "0700.HK": ["HSI", null], "600519.SS": ["SSE180", null], "7203.T": ["NK225, TOPIX", "(Nikkei, JPX · personal use)"] };
        ck(`a stock's line credits the Tokyo lists' publishers and Nasdaq's list, and no other: ${out.map((x) => `${x.sym} "${x.members}${x.by ? ` ${x.by}` : ""}"`).join("; ")}`, out.length === 6 && out.every((x) => x.members === want[x.sym][0] && x.by === want[x.sym][1] && !x.wiki) && errs.length === 0, { out, errs });
        await ctx.close();
      }
    }

  } finally { await b.close(); }
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
