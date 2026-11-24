// The LIMIT UP / LIMIT DOWN chip on the stock page and WATCHLIST (slice L-3 of C/limit-chip-plan.md, 24 Nov 2026; the
// owner's cards of 24 Nov: "Yes, that", and English on the chip with ストップ高 / ストップ安 in its card). On the local copy
// (5179), behind the chip's switch (lib/limit.ts: the local copy draws it with `om_limit` = "1"), at a set clock
// (`om_mock_now`), where the stand-in 7203.T trades at its upper limit 3,487 (base 2,987 ± 500) from 10:12 to 10:39 JST,
// off it from 10:40 and at it again from 15:00 to the close (lib/mock.ts). Lengths are CSS px of the page's own layout.
//   [1] the stock page on a computer, scrolling and one-screen, at Tue 24 Nov 10:50 JST (the print of 10:30): the chip
//       first among the head's tags, its card with every part of the plan's §1 (ストップ高, the print in SGT and JST,
//       "since" from the page's one-minute bars, the limits and their base, JPX's credit, the delay, no bid shown), its
//       height a badge's within 0.1 px, the head no taller and its figures unmoved; KEY DATA's "Daily limits"
//   [1b] KEY DATA's "Daily limits" never widens its table (the page verifier's B-1 of L-3): for a name at its limit,
//       one whose limits are known and one whose are not (7203.T, 6758.T, 7182.T), at 1440x900 and 1280x720, scrolling
//       and one-screen, S, M and XL, and at the one-screen floor (1179x540), no other label takes more lines than
//       without the line and every value starts where it does without it; the line is two lines at most; no row of
//       KEY DATA leaves the first view and not fewer whole rows are in it (the line is KEY DATA's last row: after "Day's
//       range" it pushed rows out at M and at the floor), the line whole in a one-screen panel where every row is, and
//       NEWS's first headline still whole at 1440x900
//   [2] WATCHLIST on a computer at AUTO, S and XL: the chip after 7203.T's symbol, its card (the base with its close's
//       date); every row as tall as without it and every figure where it was. In the one-screen layout (1440x900 and
//       1280x720) no chip until the owner answers the card on shortening the name (D's LK-2): rows, figures and names as
//       without the switch (the page verifier's B-2: 7203.T's row 13.56 px against 12.25 at 1280x720)
//   [2b] WATCHLIST's card before Tokyo opens (Tue 08:50 JST): Friday's close at the limit, on the base of Thursday's close
//       (PM A's F1-1: the card gave no date)
//   [3] the stock page on a phone (iPhone 13, 320 px): the chip first among the tags, the head at most 19 px taller,
//       nothing cut or sideways, a tap on it opens its card; its reach 44 px and over no figure; Key data's line; the
//       line of a name whose limits are not known three text lines at most for every reason (D's LK-1).
//       WATCHLIST's phone rows carry none (the plan's fallback: under the price the line "7203.T · close 24 Nov" would
//       not fit beside the chip at 320 px); a row opens the stock page, which does
//   [3b] the classic phone layout: the chip in the head, a tap on it opens its card (PM A's B-2); WATCHLIST without it
//   [4] the next print off the limit removes it (10:40 JST), on WATCHLIST and on the page; NVDA and the
//       ETF 1306.T never show one; a session closed at its limit reads "closed at LIMIT UP · 24 Nov"; limits not known
//       today say why (7182.T: its session before ended before the closing auction)
//   [5] the switch off (as on the live site for everyone outside the preview list): no chip, no line, no Help paragraph,
//       and no stand-in day in the local copy's figures; on, Help's paragraph with ストップ高 and ストップ安
//   [6] KEY DATA's words for each reason the rule gives, run through the page's own rule and words: the cases where the
//       Monitor does not hold what the rule needs say so (PM A's B-1 of L-3: the words named causes that did not happen)
// It must pass as installed and GitHub's way (letters on whole px).
// Run from web/:  node e2e/run.cjs limit-chip   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2400)}`); };
const AT = "2026-11-24T01:50:00Z";   // Tue 24 Nov 09:50 SGT, 10:50 JST: the print of 10:30 JST is at the limit since 10:12
const HIDE = ".badge.lim{display:none!important}";
const r1 = (x) => Math.round(x * 10) / 10;
async function open(b, opts, { at = AT, on = true, prefs = null, hash = "#asset/7203.T" } = {}) {
  const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
  await ctx.addInitScript(([at, on, prefs]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); localStorage.setItem("om_limit", on ? "1" : "0"); if (prefs) localStorage.setItem("om_prefs", JSON.stringify(prefs)); } catch {} }, [at, on, prefs]);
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
    badge: R(tags?.querySelector(".badge.delay")), vl: R(vl), px: R(px), ch: R(ch), chart: R(tile?.querySelector(".chartbox, .uplot")), tags: R(tags), tile: R(tile) };
};
// KEY DATA's line: its value, its second part (the base, or why the limits are not known), its row's tooltip; no-break
// spaces read as spaces
const KEY = () => { const t = (e) => (e ? e.textContent.replace(/ /g, " ") : null), v = document.getElementById("st-limits"); return { v: t(v), src: t(document.getElementById("st-limits-src")), tip: v?.closest("tr")?.getAttribute("title") ?? null }; };
// KEY DATA's table on a computer: each row's label lines and where its value starts, whether it is whole in view (inside
// the window and every box that clips it); the daily limits' row by itself; whole rows of the page in view; NEWS's first
// headline
const KD = () => {
  const vh = innerHeight, t = document.getElementById("st-key"); if (!t) return null;
  const lines = (e) => { if (!e) return 0; const rg = document.createRange(); rg.selectNodeContents(e); const tops = [...rg.getClientRects()].filter((q) => q.width > 0.5 && q.height > 0.5).map((q) => q.top).sort((a, c) => a - c); let n = 0, last = -1e9; for (const t of tops) { if (t - last > 4) n++; last = t; } return n; };
  const whole = (e) => { const r = e.getBoundingClientRect(); if (r.height <= 0 || r.top < -0.5 || r.bottom > vh + 0.5) return false; for (let a = e.parentElement; a; a = a.parentElement) { const cs = getComputedStyle(a); if (/hidden|auto|scroll|clip/.test(cs.overflowX + cs.overflowY)) { const q = a.getBoundingClientRect(); if (r.top < q.top - 0.5 || r.bottom > q.bottom + 0.5) return false; } } return true; };
  const lim = document.getElementById("st-limits")?.closest("tr") ?? null;
  const rows = [...t.querySelectorAll("tr")].filter((tr) => tr !== lim && tr.getBoundingClientRect().height > 0).map((tr) => ({ k: tr.children[0].textContent.trim(), kl: lines(tr.children[0]), vx: Math.round(tr.children[1].getBoundingClientRect().left * 10) / 10, whole: whole(tr) }));
  const n1 = document.querySelector('.panel[data-k="st-news"] .snrow');
  return { rows, inView: [...document.querySelectorAll("tr")].filter((tr) => whole(tr)).length, news1: n1 ? whole(n1) : null,
    lim: lim && lim.getBoundingClientRect().height > 0 ? { kl: lines(lim.children[0]), vl: lines(lim.children[1]), whole: whole(lim), h: Math.round(lim.getBoundingClientRect().height * 10) / 10 } : null };
};
const HIDE_KEY = "#st-key tr:has(#st-limits){display:none!important}";
// the short reasons on the line (lib/limit.ts WHY_SHORT), for the reasons the stock page can show
const SHORT = { "no-print": "no trade in a session", "no-base": "base not known", unconfirmed: "band read once", "base-in-doubt": "base in doubt", "ex-day": "month's ex-date", run: "limit may be broadened", beyond: "traded outside them" };
// WATCHLIST's rows: each row's height, its name cell's parts, and where each figure stands
const ROWS = () => [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].map((tr) => {
  const nm = tr.querySelector("td.nm"), chip = nm.querySelector(".badge.lim"), lnk = nm.querySelector(".lnk"), sym = nm.querySelector(".mut");
  const figs = [...tr.querySelectorAll("td")].slice(3).map((td) => { const rg = document.createRange(); rg.selectNodeContents(td); const q = rg.getBoundingClientRect(); return [Math.round(q.left * 10) / 10, Math.round(q.top * 10) / 10]; });
  const h = tr.getBoundingClientRect().height;
  return { sym: sym?.textContent, h: Math.round(h * 10) / 10, figs, chip: chip ? { text: chip.textContent, title: chip.getAttribute("title"), whole: chip.scrollWidth <= chip.clientWidth + 0.5, ch: chip.getBoundingClientRect().height, r: chip.getBoundingClientRect().right, cell: nm.getBoundingClientRect().right } : null,
    name: { text: lnk.textContent, cut: lnk.scrollWidth > lnk.clientWidth + 0.5 }, symWhole: sym ? sym.getBoundingClientRect().right <= nm.getBoundingClientRect().right + 0.5 : false };
});
const CARD = ["LIMIT UP (ストップ高)", "last 3,487 JPY at 09:30 SGT (10:30 JST) is the day's upper limit", "since 09:12 SGT (10:12 JST)", "daily limits 2,487–3,487: base 2,987 (close of 20 Nov) ± 500", "JPX daily price limits, read 21 Nov 2026 · personal use", "Yahoo Finance, about 20 min late: it may have left the limit since", "a bid at the limit with no trade is not shown"];
// WATCHLIST's card: the stock page's but "since" (the list keeps no one-minute bars); its base with its close's date too
const ROWCARD = CARD.filter((x) => !x.startsWith("since"));
// KEY DATA's line for a name at its limit, on a computer (the credit in the row's tooltip) and on a phone (on the line)
const KEYLINE = { v: "2,487–3,487 JPY", src: "base 2,987 ± 500 · 20 Nov" };

(async () => {
  const b = await chromium.launch();
  try {
    console.log("\n[1] the stock page on a computer at Tue 24 Nov 10:50 JST: the chip first among the head's tags, its card, its box a badge's; KEY DATA's daily limits");
    for (const [what, prefs] of [["1440x900, scrolling", null], ["1440x900, one-screen", { size: "AUTO", compact: true, v: 2 }]]) {
      const { ctx, p, errs } = await open(b, { viewport: { width: 1440, height: 900 } }, { prefs });
      await p.waitForSelector(".mtile.cp.large .badge.lim", { timeout: 8000 }).catch(() => undefined);
      const h = await p.evaluate(HEAD), k = await p.evaluate(KEY);
      await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(150);
      const h0 = await p.evaluate(HEAD);
      const parts = h.chip ? CARD.filter((x) => !h.chip.title?.includes(x)) : CARD;
      ck(`${what}: the chip "${h.chip?.text}" is first among the head's tags (${h.first}), filled, up; its card holds every part (${parts.length} missing): "${h.chip?.title}"`, !!h.chip && h.chip.text === "LIMIT UP" && /\bbadge lim up\b/.test(h.first ?? "") && parts.length === 0, { chip: h.chip, first: h.first, parts });
      ck(`${what}: the chip is ${r1(h.chip?.h ?? 0)} px tall, the DELAYED badge beside it ${r1(h.badge?.h ?? 0)} px (within 0.1 px), and whole`, !!h.chip && !!h.badge && Math.abs(h.chip.h - h.badge.h) <= 0.1 && h.chip.whole, { chip: h.chip, badge: h.badge });
      const dy = (a, b0) => (a && b0 ? Math.abs(a.y - b0.y) + Math.abs(a.x - b0.x) : 99);
      ck(`${what}: the head is no taller with the chip (${r1(h.vl?.h ?? 0)} px against ${r1(h0.vl?.h ?? 0)}), the price and the change where they stand without it (moved ${r1(dy(h.px, h0.px))} and ${r1(dy(h.ch, h0.ch))} px), the chart at the same top (${r1(h.chart?.y ?? 0)} against ${r1(h0.chart?.y ?? 0)})`,
        !!h.vl && Math.abs(h.vl.h - h0.vl.h) <= 0.5 && dy(h.px, h0.px) <= 0.5 && dy(h.ch, h0.ch) <= 0.5 && Math.abs(h.chart.y - h0.chart.y) <= 0.5, { vl: [h.vl, h0.vl], px: [h.px, h0.px], ch: [h.ch, h0.ch], chart: [h.chart?.y, h0.chart?.y] });
      if (!prefs) ck(`${what}: KEY DATA's daily limits on a placed name: "${k.v}" · "${k.src}", JPX's credit with personal use and the base's close in the row's tooltip ("${k.tip}")`, k.v === KEYLINE.v && k.src === KEYLINE.src && /close of 20 Nov/.test(k.tip ?? "") && /JPX daily price limits/.test(k.tip ?? "") && /personal use/.test(k.tip ?? ""), k);
      ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
    }

    console.log("\n[1b] KEY DATA's daily limits never widen its table: no other label wraps, no value moves, the line two lines at most, no row leaves the first view");
    for (const [what, vp, prefs] of [["1440x900", [1440, 900], null], ["1280x720", [1280, 720], null], ["1280x720 one-screen", [1280, 720], { size: "AUTO", compact: true, v: 2 }], ["1440x900 S", [1440, 900], { size: "S", compact: false, v: 2 }], ["1280x720 M", [1280, 720], { size: "M", compact: false, v: 2 }], ["1440x900 XL", [1440, 900], { size: "XL", compact: false, v: 2 }], ["1179x540 one-screen", [1179, 540], { size: "AUTO", compact: true, v: 2 }]]) {
      for (const sym of ["7203.T", "6758.T", "7182.T"]) {
        const { ctx, p, errs } = await open(b, { viewport: { width: vp[0], height: vp[1] } }, { prefs, hash: `#asset/${sym}` });
        await p.waitForSelector("#st-limits", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(200);
        const on = await p.evaluate(KD), k = await p.evaluate(KEY);
        await p.addStyleTag({ content: HIDE_KEY }); await p.waitForTimeout(200);
        const off = await p.evaluate(KD);
        const wrapped = on.rows.filter((r, i) => off.rows[i] && r.kl > off.rows[i].kl).map((r) => r.k), moved = on.rows.filter((r, i) => off.rows[i] && Math.abs(r.vx - off.rows[i].vx) > 0.5).map((r) => r.k);
        ck(`${what} ${sym}: KEY DATA's line "${k.v}" · "${k.src}" widens nothing: no other label takes more lines (${wrapped.length}: ${wrapped.join("; ") || "none"}), every value starts where it does without it (${moved.length} moved)`, !!on.lim && on.rows.length === off.rows.length && wrapped.length === 0 && moved.length === 0, { wrapped, moved, lim: on.lim });
        ck(`${what} ${sym}: the line is two lines at most (the label and its base or reason ${on.lim?.kl}, the value ${on.lim?.vl}; ${on.lim?.h} px)`, !!on.lim && on.lim.kl <= 2 && on.lim.vl <= 1, on.lim);
        const keyLost = on.rows.filter((r, i) => off.rows[i]?.whole && !r.whole).map((r) => r.k);
        const allWhole = off.rows.every((r) => r.whole);   // a one-screen panel whose every row of live is in view must show the line whole too
        ck(`${what} ${sym}: no row leaves the first view (${on.inView} whole rows in view against ${off.inView} without the line; KEY DATA's rows lost ${keyLost.length}: ${keyLost.join("; ") || "none"})${prefs?.compact ? `, the line ${on.lim?.whole ? "whole" : "not whole"} in its panel, every row of live ${allWhole ? "whole" : "not"} in it` : ""}${vp[1] === 900 && !prefs ? `; NEWS's first headline whole as without it (${on.news1} against ${off.news1})` : ""}`,
          on.inView >= off.inView && keyLost.length === 0 && (!prefs?.compact || on.lim?.whole || !allWhole) && (vp[1] !== 900 || prefs || !off.news1 || on.news1), { on: [on.inView, on.news1], off: [off.inView, off.news1], keyLost, allWhole });
        ck(`${what} ${sym}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
    }

    console.log("\n[2] WATCHLIST on a computer: the chip after 7203.T's symbol, every row as tall as without it and every figure where it was; none in the one-screen layout until the owner's card");
    for (const [what, prefs] of [["AUTO", null], ["S", { size: "S", compact: false, v: 2 }], ["XL", { size: "XL", compact: false, v: 2 }]]) {
      const { ctx, p, errs } = await open(b, { viewport: { width: 1440, height: 900 } }, { prefs, hash: "#watch" });
      await p.waitForSelector('.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(300);
      const on = await p.evaluate(ROWS);
      await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(150);
      const off = await p.evaluate(ROWS);
      const t = on.find((r) => r.sym === "7203.T"), chips = on.filter((r) => r.chip).map((r) => r.sym);
      const missing = t?.chip ? ROWCARD.filter((x) => !t.chip.title.includes(x)) : ROWCARD;
      ck(`${what}: one chip, after 7203.T's symbol ("${t?.chip?.text}", ${chips.join(", ") || "none"}), whole, inside its cell; its card holds the print, the limits and their base with its close's date, the credit, the delay (${missing.length} missing: ${missing.join(" | ")})`, chips.join() === "7203.T" && t.chip.text === "LIMIT UP" && t.chip.whole && t.chip.r <= t.chip.cell + 0.5 && missing.length === 0, { t, missing });
      const moved = on.filter((r, i) => !off[i] || Math.abs(r.h - off[i].h) > 0.1 || r.figs.some((f, j) => Math.abs(f[0] - off[i].figs[j][0]) > 0.1 || Math.abs(f[1] - off[i].figs[j][1]) > 0.1)).map((r) => r.sym);
      const hs = [...new Set(on.map((r) => r.h))].sort((a, c) => a - c);
      ck(`${what}: every row as tall as without the chip (heights ${hs.join(", ")} px; 7203.T's ${t?.h}) and every figure of every row where it was (${moved.length} moved)`, moved.length === 0 && on.length === off.length && on.length >= 6, { moved, on: on.map((r) => [r.sym, r.h]), off: off.map((r) => [r.sym, r.h]) });
      ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
    }
    // the one-screen layout: shortening a name for the chip ("Toyota Motor Corp" to "Toyota Mot…") is the owner's to
    // decide by a card (rule 17; D's LK-2); until then the row is drawn as without the switch, and the 1,280 x 720 row
    // that grew 1.31 px with the chip (the page verifier's B-2) cannot grow
    for (const [what, vp] of [["one-screen 1440x900", [1440, 900]], ["one-screen 1280x720", [1280, 720]]]) {
      const prefs = { size: "AUTO", compact: true, v: 2 }, rows = {};
      for (const sw of [true, false]) {
        const { ctx, p, errs } = await open(b, { viewport: { width: vp[0], height: vp[1] } }, { prefs, hash: "#watch", on: sw });
        await p.waitForSelector('.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(300);
        rows[sw] = await p.evaluate(ROWS);
        ck(`${what}, switch ${sw ? "on" : "off"}: no page errors`, errs.length === 0, errs); await ctx.close();
      }
      // with the switch off the local copy's 7203.T is its own (no stand-in limit day: lib/mock.ts), so its figures are other
      // figures, of other widths: of its row the height, the name and the figures' line are compared; of every other row all
      const on = rows[true], off = rows[false], t = on.find((r) => r.sym === "7203.T");
      const diff = on.filter((r, i) => !off[i] || r.sym !== off[i].sym || Math.abs(r.h - off[i].h) > 0.05 || r.name.text !== off[i].name.text || r.name.cut !== off[i].name.cut || r.figs.some((f, j) => (r.sym !== "7203.T" && Math.abs(f[0] - off[i].figs[j][0]) > 0.05) || Math.abs(f[1] - off[i].figs[j][1]) > 0.05)).map((r) => r.sym);
      ck(`${what}: no chip in a row until the owner's card (${on.filter((r) => r.chip).length}); every row, name and figure as with the switch off (${diff.length} differ: ${diff.join(", ") || "none"}; 7203.T's row ${t?.h} px, its name "${t?.name.text}" ${t?.name.cut ? "cut" : "whole"})`, on.length === off.length && on.length >= 6 && on.every((r) => !r.chip) && diff.length === 0, { diff, on: on.map((r) => [r.sym, r.h, r.name.cut, r.figs]), off: off.map((r) => [r.sym, r.h, r.name.cut, r.figs]) });
    }

    console.log("\n[2b] WATCHLIST's card before Tokyo opens: Friday's close at the limit, its base Thursday's close, by date");
    {
      const { ctx, p, errs } = await open(b, { viewport: { width: 1440, height: 900 } }, { at: "2026-11-23T23:50:00Z", hash: "#watch" });
      await p.waitForSelector('.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(300);
      const t = (await p.evaluate(ROWS)).find((r) => r.sym === "7203.T");
      ck(`Tue 24 Nov 08:50 JST: 7203.T's chip reads Friday's close at the limit on the base of Thursday's close, by date (${t?.chip ? `"${t.chip.title}"` : "no chip"})`, !!t?.chip && t.chip.title.startsWith("closed at LIMIT UP (ストップ高) · 20 Nov") && t.chip.title.includes("base 2,987 (close of 19 Nov) ± 500"), t);
      ck("no page errors", errs.length === 0, errs); await ctx.close();
    }

    console.log("\n[3] the stock page on a phone: the chip first among the tags, the head at most 19 px taller, nothing cut, its card a tap away");
    for (const [what, opts] of [["iPhone 13", { ...devices["iPhone 13"] }], ["320x640", { ...devices["iPhone SE"], viewport: { width: 320, height: 640 } }]]) {
      const { ctx, p, errs } = await open(b, opts);
      await p.waitForSelector(".mp-hero .badge.lim", { timeout: 8000 }).catch(() => undefined);
      const h = await p.evaluate(HEAD), k = await p.evaluate(KEY);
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
      ck(`${what}: Key data's daily limits: "${k.v}" · "${k.src}"`, k.v === KEYLINE.v && k.src === `${KEYLINE.src} · JPX · personal use`, k);
      // Key data's line where the limits are not known (7182.T), with each reason the page can give in its place: three text
      // lines at most (D's LK-1: the whole sentence ran two or three words a line, 11 lines at 320 px)
      await p.goto(MOCK + "#asset/7182.T", { waitUntil: "networkidle" }); await p.waitForSelector("#st-limits", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(300);
      const nk = await p.evaluate(KEY);
      const tall = await p.evaluate((words) => {
        const src = document.getElementById("st-limits-src"), tr = src?.closest("tr"); if (!src || !tr) return null;
        const lines = (e) => { if (!e) return 0; const rg = document.createRange(); rg.selectNodeContents(e); const tops = [...rg.getClientRects()].filter((q) => q.width > 0.5 && q.height > 0.5).map((q) => q.top).sort((a, c) => a - c); let n = 0, last = -1e9; for (const t of tops) { if (t - last > 4) n++; last = t; } return n; };
        const was = src.textContent, out = {};
        for (const w of words) { src.textContent = w; out[w] = Math.max(lines(tr.children[0]), lines(tr.children[1])); }
        src.textContent = was; return out;
      }, Object.values(SHORT));
      const over = tall ? Object.entries(tall).filter(([, n]) => n > 3) : [["no line", 0]];
      ck(`${what}: 7182.T's Key data "${nk.v}" · "${nk.src}"; with every reason the line is three text lines at most (${tall ? Object.entries(tall).map(([w, n]) => `${w}: ${n}`).join(", ") : "no line"})`, nk.v === "not known today" && nk.src === SHORT["base-in-doubt"] && over.length === 0, { nk, tall });
      // WATCHLIST: the plan's fallback (under the price does not measure in at 320 px): no chip in the rows, which keep
      // their height; the row opens the stock page, whose head carries it
      await p.goto(MOCK + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row.starred"); await p.waitForTimeout(400);
      const wl = await p.evaluate(() => ({ chips: document.querySelectorAll(".mp-row .badge.lim").length, rows: [...document.querySelectorAll(".mp-row.starred")].map((r) => Math.round(r.getBoundingClientRect().height)), st: [...document.querySelectorAll(".mp-row.starred .mp-st")].every((s) => s.scrollWidth <= s.clientWidth + 1) }));
      ck(`${what}: WATCHLIST's lines carry no chip (the plan's fallback), keep their height (${[...new Set(wl.rows)].join(", ")} px) and their as-of whole`, wl.chips === 0 && wl.rows.every((x) => x >= 50 && x <= 52) && wl.st, wl);
      ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
    }

    console.log("\n[3b] the classic phone layout (the computer's pages on a phone): the chip in the stock page's head, at most one line more, its card a tap away; WATCHLIST's rows without it, as tall as before");
    for (const [what, opts] of [["iPhone 13", { ...devices["iPhone 13"] }], ["320x640", { ...devices["iPhone SE"], viewport: { width: 320, height: 640 } }]]) {
      const { ctx, p, errs } = await open(b, opts, { hash: "?phone=old#asset/7203.T" });
      await p.waitForSelector(".mtile.cp.large .badge.lim", { timeout: 8000 }).catch(() => undefined);
      const h = await p.evaluate(HEAD); await p.addStyleTag({ content: HIDE }); await p.waitForTimeout(150); const h0 = await p.evaluate(HEAD);
      await p.evaluate(() => { const s = document.querySelector("style:last-of-type"); if (s && /badge\.lim/.test(s.textContent)) s.remove(); }); await p.waitForTimeout(150);
      const grew = (h.chart?.y ?? 0) - (h0.chart?.y ?? 0), ox = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ck(`${what}: the chip first among the head's tags (${h.first}), whole and inside the tile, the head at most one line taller (${r1(grew)} px), nothing sideways (${ox})`, !!h.chip && /\bbadge lim up\b/.test(h.first ?? "") && h.chip.whole && h.chip.r <= h.tile.r + 0.5 && grew >= 0 && grew <= 16 && ox <= 0, { chip: h.chip, grew, ox });
      // a phone has no tooltip: a tap on the chip opens its card, as in the phone layout (PM A's B-2 of L-3: it opened nothing)
      if (h.chip) { await p.locator(".mtile.cp.large .badge.lim").tap().catch(() => undefined); await p.waitForSelector("#lim-card", { timeout: 5000 }).catch(() => undefined); }
      const card = await p.evaluate(() => { const s = document.getElementById("lim-card"); return s ? s.textContent : null; });
      const missing = card ? CARD.filter((x) => !card.includes(x)) : CARD;
      ck(`${what}: a tap on the chip opens its card with every part (${missing.length} missing), ストップ高 in it`, !!card && missing.length === 0 && card.includes("ストップ高"), { card, missing });
      await p.keyboard.press("Escape"); await p.waitForTimeout(200);
      await p.goto(MOCK + "?phone=old#watch", { waitUntil: "networkidle" }); await p.waitForSelector('.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(400);
      const wl = await p.evaluate(ROWS);
      ck(`${what}: WATCHLIST's rows carry no chip on a phone's screen (${wl.filter((r) => r.chip).length}); 7203.T's row ${wl.find((r) => r.sym === "7203.T")?.h} px`, wl.length >= 6 && wl.every((r) => !r.chip), wl.map((r) => [r.sym, r.h]));
      ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
    }

    console.log("\n[4] the next print off the limit; names that never show one; a close at the limit; limits not known today");
    {
      // 10:59:57 JST: the print of 10:39:57 is at the limit; past 11:00 the next print (10:40) is off it
      const { ctx, p, errs } = await open(b, { viewport: { width: 1440, height: 900 } }, { at: "2026-11-24T01:59:57Z", hash: "#watch" });
      await p.waitForSelector('.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(200);
      const before = await p.evaluate(() => { const tr = [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].find((x) => x.querySelector("td.nm .mut")?.textContent === "7203.T"); return { chip: !!tr?.querySelector(".badge.lim"), last: tr?.children[3].textContent, as: tr?.querySelector("td.asof")?.textContent }; });
      await p.waitForFunction(() => Date.now() >= Date.parse("2026-11-24T02:00:01Z"), null, { timeout: 15000 });
      // the next answer (the local copy's list is asked again when the tab is opened again): the next print
      await p.evaluate(() => { location.hash = "#market"; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = "#watch"; });
      await p.waitForSelector('.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(500);
      const after = await p.evaluate(() => { const tr = [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].find((x) => x.querySelector("td.nm .mut")?.textContent === "7203.T"); return { chip: !!tr?.querySelector(".badge.lim"), last: tr?.children[3].textContent, as: tr?.querySelector("td.asof")?.textContent, nvda: !![...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].find((x) => x.querySelector("td.nm .mut")?.textContent === "NVDA")?.querySelector(".badge.lim") }; });
      ck(`WATCHLIST: at the print of 10:39 JST 7203.T is at its limit (${before.last} at ${before.as}, chip ${before.chip}); the next print, 10:40 JST, read when the tab is opened again, is off it and the chip goes (${after.last} at ${after.as}, chip ${after.chip}); NVDA never (${after.nvda})`, before.chip && before.last === "3,487" && !after.chip && after.last !== "3,487" && after.as !== before.as && !after.nvda, { before, after });
      ck("no page errors", errs.length === 0, errs); await ctx.close();
    }
    for (const [what, at, sym, want] of [["the page's next print, 10:40 JST", "2026-11-24T02:00:30Z", "7203.T", "off"], ["NVDA", AT, "NVDA", "none"], ["the ETF 1306.T", AT, "1306.T", "none"], ["a session closed at its limit, read at 16:10 JST", "2026-11-24T07:10:00Z", "7203.T", "closed"], ["7182.T (its session before ended at 14:52 JST)", AT, "7182.T", "unknown"]]) {
      const { ctx, p, errs } = await open(b, { viewport: { width: 1440, height: 900 } }, { at, hash: `#asset/${sym}` });
      await p.waitForFunction(() => document.querySelector(".asof .st")?.textContent, null, { timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(300);
      const h = await p.evaluate(HEAD), k = await p.evaluate(KEY);
      const ok = want === "off" ? !h.chip && k.v === "2,487–3,487 JPY" : want === "none" ? !h.chip && k.v === null : want === "closed" ? !!h.chip && h.chip.title.startsWith("closed at LIMIT UP (ストップ高) · 24 Nov · last 3,487 JPY at 14:30 SGT (15:30 JST)") : !h.chip && k.v === "not known today" && k.src === SHORT["base-in-doubt"] && /before the closing auction/.test(k.tip ?? "");
      ck(`${what}: ${want === "off" ? "no chip, the day's limits still in KEY DATA" : want === "none" ? "no chip and no daily limits" : want === "closed" ? "the chip, its card \"closed at LIMIT UP · 24 Nov\"" : "no chip; KEY DATA says why the limits are not known, in short on the line and in full in its tooltip"} (chip ${h.chip ? `"${h.chip.title?.slice(0, 90)}…"` : "none"}; KEY DATA "${k.v}" · "${k.src}"${want === "unknown" ? `; "${k.tip}"` : ""})`, ok, { chip: h.chip, k });
      ck(`${what}: no page errors`, errs.length === 0, errs); await ctx.close();
    }

    console.log("\n[5] the switch: off (as on the live site outside the preview list) nothing of it is drawn and the local copy's figures are its own; on, Help's paragraph");
    for (const on of [false, true]) {
      const { ctx, p, errs } = await open(b, { viewport: { width: 1440, height: 900 } }, { on });
      await p.waitForFunction(() => document.querySelector(".asof .st")?.textContent, null, { timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(300);
      const page = await p.evaluate(() => ({ chips: document.querySelectorAll(".badge.lim").length, line: !!document.getElementById("st-limits"), px: document.querySelector(".mtile.cp.large .px")?.textContent }));
      await p.goto(MOCK + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector('.panel[data-k="wl"] tbody tr'); await p.waitForTimeout(300);
      const wl = await p.evaluate(() => { const tr = [...document.querySelectorAll('.panel[data-k="wl"] tbody tr')].find((x) => x.querySelector("td.nm .mut")?.textContent === "7203.T"); return { chips: document.querySelectorAll(".badge.lim").length, last: tr?.children[3].textContent }; });
      await p.locator("#help-ctl").click(); await p.waitForSelector(".helpbox");
      const help = await p.evaluate(() => { const dt = [...document.querySelectorAll(".helpbox dt")].find((x) => x.textContent === "LIMIT UP · LIMIT DOWN"); return dt ? dt.nextElementSibling.textContent : null; });
      if (!on) ck(`off: no chip, no daily limits line, no Help paragraph (${page.chips + wl.chips} chips, line ${page.line}, Help ${!!help}); the stand-in figures are the local copy's own (7203.T's page ${page.px}, its WATCHLIST row ${wl.last})`, page.chips + wl.chips === 0 && !page.line && !help && wl.last === "3,121" && page.px !== "3,487", { page, wl, help });
      else ck(`on: Help's paragraph after LIVE · CLOSED says what the chip is, its source, its delay, that it shows trades only, the days it does not show and that it is Tokyo's only (${help?.length} characters)`, !!help && ["ストップ高", "ストップ安", "JPX", "personal use", "20 minutes", "a bid at the limit with no trade shows none", "second-to-last session", "broadened", "does not hold", "not known to the Monitor", "no chip on a US name"].every((x) => help.includes(x)), help);
      ck(`${on ? "on" : "off"}: no page errors`, errs.length === 0, errs); await ctx.close();
    }

    console.log("\n[6] KEY DATA's words for each reason the rule gives, the cases where the Monitor does not hold what it needs among them");
    {
      const { ctx, p, errs } = await open(b, { viewport: { width: 1200, height: 800 } }, { hash: "#market" });
      // the page's own rule and words, as the development server serves them, on a print at the limit (7203.T, base 2,987,
      // close of Fri 20 Nov; Mon 23 Nov a holiday) changed one fact at a time; each the cause its tooltip must name
      const res = await p.evaluate(async () => {
        const L = await import("/orrery-market-monitor/src/lib/limit.ts"), R = await import("/orrery-market-monitor/src/lib/rules/pricelimit.ts");
        const at = { symbol: "7203.T", members: new Set(["7203.T"]), price: 3487, at: "2026-11-24T01:30:00.000Z", high: 3487, low: 2990, base: 2987, baseDay: "2026-11-20", quotePrev: 2987, prevVolume: 1.2e7, prevLastAt: "2026-11-20T06:30:00Z", run: 0, holidays: new Set(["2026-11-23"]), now: new Date("2026-11-24T01:50:00Z") };
        const cases = [
          ["Yahoo's previous close is not the booked one (a split)", { quotePrev: 1494 }, "base-in-doubt", "the quote's previous close is not the booked one"],
          ["the session before's last trade before the closing auction", { prevLastAt: "2026-11-20T05:52:00Z" }, "base-in-doubt", "before the closing auction"],
          ["no trade in the session before", { prevVolume: 0 }, "base-in-doubt", "it had none"],
          ["the session before's last trade and volume not held", { prevLastAt: null, prevVolume: null }, "base-in-doubt", "the Monitor does not hold that session's last trade or volume"],
          ["the session before's volume not held", { prevVolume: null }, "base-in-doubt", "the Monitor does not hold that session's last trade or volume"],
          ["two limit closes in a row", { run: 2 }, "run", "two sessions in a row closed at a limit or without a trade"],
          ["the run before not known", { run: null }, "run", "the run of sessions before is not known"],
          ["the session before's close not booked", { baseDay: "2026-11-19" }, "no-base", "is not booked"],
          ["the run the booked close rests on not known", { baseDay: null }, "no-base", "the run it rests on is not known"],
          ["the month's second-to-last session", { at: "2026-11-27T01:30:00.000Z", baseDay: "2026-11-26", prevLastAt: "2026-11-26T06:30:00Z" }, "ex-day", "second-to-last session"],
          ["a trade beyond the limits", { price: 3100, high: 3600 }, "beyond", "a trade outside the limits worked out"],
        ];
        return cases.map(([what, o, want, cause]) => { const s = R.limitState({ ...at, ...o }); const x = L.limitsLine({ upper: s.upper, lower: s.lower, base: s.base, baseDay: s.baseDay, width: s.width, why: s.why }); return { what, why: s.why, want, cause, value: x.value, sub: x.sub, tip: x.tip }; });
      }).catch((e) => [{ what: "the page's modules", error: String(e) }]);
      for (const r of res) ck(`${r.what}: the rule's reason ${r.why} (${r.want}); KEY DATA reads "${r.value}" · "${r.sub}", and its tooltip names this cause ("${r.cause}") and JPX's credit: "${r.tip}"`, !r.error && r.why === r.want && r.value === "not known today" && r.sub === SHORT[r.want] && r.tip.includes(r.cause) && r.tip.includes("personal use"), r);
      ck("no page errors", errs.length === 0, errs); await ctx.close();
    }
  } finally { await b.close(); }
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
