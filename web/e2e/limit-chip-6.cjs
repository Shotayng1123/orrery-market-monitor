// The LIMIT UP / LIMIT DOWN chip on a stock alert (slice L-5 of C/limit-chip-plan.md, 1 Dec 2026): in the list of alerts
// and its card (components/Alerts.tsx), behind the chip's switch (lib/limit.ts), never on the alert line, on the local
// copy (5179) at Tue 24 Nov 10:50 JST, where the stand-in's latest alert, Kioxia's, is a fall to its lower limit, 2,756
// (lib/mock.ts limAlert: the server's `alerts` answer with `lim`, its message as the server writes it with its own switch
// off). Each screen is set against the same screen with the switch off on the same answers (`om_limit` reads "1" to the
// stand-in feed alone and "0" to the page, as in e2e/limit-chip.cjs: the page of an account outside the preview list on
// a limit day). Lengths are CSS px of the page's own layout.
// The alert line is the live site's on every layout (the flow's rule 16: a chip on the line had a second B, a long name
// with less room than live's, the page verifiers' L5-W1 and L5r-P1, so the line went back to live's behaviour): with the
// switch on, the line's markup, the fit's trace on its holder, its words, its name's widths, the box of the line and of
// each of its parts, and every other part of the header are as with the switch off, new and once seen.
//   [8a] a computer, scrolling at 1440x900 (AUTO, S, M, L, XL), 1920x1080, 1280x720 (AUTO, M, L, XL) and 1179x540, and
//        one-screen at 1440x900, 1280x720 and 1179x540: no chip on the line and the line as with the switch off, new and
//        seen; every other part of the header where it was and the layout kept; in the list one chip, the full form, at
//        the end of Kioxia's message, every row and the list's size as with the switch off, inside the window; its card
//        (ストップ安, the limit, that the alert keeps it, JPX's credit, the prices' source and delay)
//   [8b] the layout made for phones at 390x844 and 320x640, and the Home Screen frame at 320x568: no chip on the line, the
//        line as with the switch off; in the list the short form, ▼ LIMIT, after Kioxia's figure on its first line,
//        inside the row, every row as with the switch off
//   [8c] the classic phone layout at 390x664 and 320x640: no chip on the line or in the list, both as with the switch off
//   [8d] the switch off, plainly (as on the live site): no chip, and no stand-in limit day in the alerts' figures
// It must pass as installed and GitHub's way (letters on whole px).
// Run from web/:  node e2e/run.cjs limit-chip-6   (the runner starts the server this needs)
const { chromium, devices } = require("playwright");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2400)}`); };
const AT = "2026-11-24T01:50:00Z";   // Tue 24 Nov 09:50 SGT, 10:50 JST
// `on`: the page draws the chip; `feed`: the stand-in limit day in the answers whatever the page draws (`om_limit` reads
// "1" to lib/mock.ts alone); `home`: opened from the Home Screen by an account in the preview list (the frame)
async function open(b, opts, { on = true, feed = true, prefs = null, query = "", home = false } = {}) {
  const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
  await ctx.addInitScript(([at, on, feed, prefs, home]) => {
    try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", home ? "preview" : "0"); localStorage.setItem("om_limit", on ? "1" : "0"); if (prefs) localStorage.setItem("om_prefs", JSON.stringify(prefs)); } catch {}
    if (feed && !on) { const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === "om_limit" && /\/src\/lib\/mock\.ts/.test(new Error().stack || "") ? "1" : get.call(this, k); }; }
    if (home) {
      Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
      const mm = window.matchMedia.bind(window);
      window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; };
    }
  }, [AT, on, feed, prefs, home]);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(MOCK + query + "#market", { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(700);
  return { ctx, p, errs };
}
// the line: its markup, its holder's classes and the fit's trace, its words, the boxes of the line, of each of its parts
// and of the header, the name's client and scroll widths (a name cut has a scroll width over its client width), any
// chip in it, and every other part of the header
const LINE = () => {
  const el = document.querySelector("#alerts"), al = el?.querySelector(".alrt"), R = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width, h: q.height }; };
  const nm = al?.querySelector(".nm");
  const parts = {};
  for (const [k, q] of [["k", ":scope > .k"], ["kd", ".kd"], ["nm", ".nm"], ["fig", ".fig"], ["q", ".q"], ["src", ".src"], ["one", ".one"], ["core", ".core"], ["t", ":scope > .t"], ["mut", ":scope > .mut"]]) parts[k] = al ? R(al.querySelector(q)) : null;
  const others = [...document.querySelectorAll("#topbar *")].filter((e) => !e.closest("#alerts")).map((e) => { const x = R(e); return x ? `${e.tagName}.${e.className} ${[x.l, x.t, x.w, x.h].map((v) => v.toFixed(2)).join(" ")}` : `${e.tagName} -`; });
  return { html: al?.outerHTML ?? null, holder: el ? { cls: el.className, data: JSON.stringify({ ...el.dataset }), style: el.getAttribute("style") } : null, text: al?.innerText ?? "",
    chips: al ? al.querySelectorAll(".badge.lim").length : 0, box: R(al), bar: R(document.querySelector("#topbar")), parts,
    nmw: nm ? { cw: nm.clientWidth, sw: nm.scrollWidth, w: R(nm)?.w ?? 0 } : null, others, term: document.body.classList.contains("term") };
};
// the list a click on the line opens: its box, each row's box, the chips and where each stands in its row
const LIST = () => {
  const d = document.querySelector(".aldrop"), R = (e) => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width, h: q.height }; };
  const rows = d ? [...d.querySelectorAll("table.secT tr, .nw-row")] : [];
  return { box: d ? R(d) : null, rows: rows.map((r) => ({ ...R(r), text: r.innerText.replace(/\s+/g, " ").trim() })), vw: document.documentElement.clientWidth,
    chips: [...(d?.querySelectorAll(".badge.lim") ?? [])].map((c) => { const row = c.closest("tr, .nw-row"), msg = c.closest("td.al-msg"), meta = c.closest(".nw-meta"), fig = meta?.querySelector(".al-fig"), tm = meta?.querySelector(".al-t");
      const rg = document.createRange(); if (msg) { const last = [...msg.childNodes].filter((n) => n !== c).pop(); if (last) rg.selectNodeContents(last); }
      return { text: c.textContent, side: c.dataset.lim, title: c.getAttribute("title"), ...R(c), row: R(row), rowText: row.innerText.replace(/\s+/g, " ").trim(), inMsg: !!msg, lastChild: msg ? msg.lastElementChild === c : null, afterMsg: msg ? R(c).l >= rg.getBoundingClientRect().right - 0.5 || R(c).t >= rg.getBoundingClientRect().bottom - 0.5 : null,
        inMeta: !!meta, afterFig: fig ? R(c).l >= R(fig).r - 0.01 : null, afterTime: tm ? R(c).l >= R(tm).r : null, metaH: meta ? R(meta).h : null }; }) };
};
// the alert chip's card (lib/limit.ts alertLimCard): what it is, in Japanese too; the limit the session's low reached;
// that the alert keeps it for its session; JPX's credit; the prices' source and delay
const CARD_DOWN = "LIMIT DOWN (ストップ安) · the session's low reached its lower daily limit, 2,756 JPY · the alert keeps it for its session, as it keeps its figure: the stock may have left the limit since (its page and its rows give the last print) · JPX daily price limits, read 21 Nov 2026 · personal use · Yahoo Finance's prices, about 20 min late";
const near = (a, b, tol = 0.1) => a != null && b != null && Math.abs(a - b) <= tol;
// two boxes the same within 0.01 px (both absent counts as the same)
const sameBox = (a, b) => (!a && !b) || (!!a && !!b && ["l", "t", "w", "h"].every((k) => Math.abs(a[k] - b[k]) <= 0.01));
// the line as with the switch off: its markup, the fit's trace on its holder, its words, the name's widths, the line's
// box and every part's, and no chip in it; and the parts that differ, for a failure's print
const sameLine = (a, b) => !!a.html && a.chips === 0 && b.chips === 0 && a.html === b.html && JSON.stringify(a.holder) === JSON.stringify(b.holder) && a.text === b.text
  && !!a.nmw === !!b.nmw && (!a.nmw || (a.nmw.cw === b.nmw.cw && a.nmw.sw === b.nmw.sw && Math.abs(a.nmw.w - b.nmw.w) <= 0.01)) && sameBox(a.box, b.box) && Object.keys(a.parts).every((k) => sameBox(a.parts[k], b.parts[k]));
const lineDiff = (a, b) => ({ chips: [a.chips, b.chips], html: a.html === b.html ? "same" : [a.html, b.html], holder: [a.holder, b.holder], nmw: [a.nmw, b.nmw], box: [a.box, b.box], parts: Object.keys(a.parts).filter((k) => !sameBox(a.parts[k], b.parts[k])).map((k) => [k, a.parts[k], b.parts[k]]) });
// the header around the line as with the switch off: every other part's box, the header's own box and the layout
const sameHeader = (a, b) => a.others.length === b.others.length && a.others.every((x, i) => x === b.others[i]) && sameBox(a.bar, b.bar) && a.term === b.term;
// the list's rows, each as tall and as wide and at the same place in the list, and the list as wide and as tall
const sameRows = (a, b) => !!a.box && !!b.box && a.rows.length === b.rows.length && a.rows.every((r, i) => near(r.h, b.rows[i].h) && near(r.t - a.box.t, b.rows[i].t - b.box.t) && near(r.w, b.rows[i].w)) && near(a.box.w, b.box.w) && near(a.box.h, b.box.h);
const words = (l) => l.text.replace(/\n/g, " ");

(async () => {
  const b = await chromium.launch();
  const C = (w, h) => ({ viewport: { width: w, height: h } }), PH = (w, h) => ({ ...devices["iPhone 13"], viewport: { width: w, height: h } });
  const one = { size: "AUTO", compact: true, v: 2 }, size = (s) => ({ size: s, compact: false, v: 2 });

  console.log("\n[8a] a computer: no chip on the alert line, which is the live site's (new and seen) with the header around it; the list's chip at the end of Kioxia's message, every row as with the switch off");
  for (const [what, opts, prefs] of [["1440x900", C(1440, 900), null], ["1440x900 S", C(1440, 900), size("S")], ["1440x900 M", C(1440, 900), size("M")], ["1440x900 L", C(1440, 900), size("L")], ["1440x900 XL", C(1440, 900), size("XL")],
    ["1920x1080", C(1920, 1080), null], ["1280x720", C(1280, 720), null], ["1280x720 M", C(1280, 720), size("M")], ["1280x720 L", C(1280, 720), size("L")], ["1280x720 XL", C(1280, 720), size("XL")], ["1179x540", C(1179, 540), null],
    ["one-screen 1440x900", C(1440, 900), one], ["one-screen 1280x720", C(1280, 720), one], ["one-screen 1179x540", C(1179, 540), one]]) {
    const got = {};
    for (const on of [true, false]) {
      const { ctx, p, errs } = await open(b, opts, { on, prefs });
      const line = await p.evaluate(LINE);
      await p.click("#alerts .alrt"); await p.waitForTimeout(400);
      const list = await p.evaluate(LIST), seen = await p.evaluate(LINE);   // the line once its alert is seen (no NEW)
      got[on ? "on" : "off"] = { line, list, seen, errs };
      await ctx.close();
    }
    const { on, off } = got, lc = on.list.chips;
    ck(`${what}: no chip on the alert line, new (${on.line.chips}) or seen (${on.seen.chips}); its markup and the fit's trace on its holder as with the switch off, new and seen ("${words(on.line)}"; ${on.line.holder?.data}); no error`,
      on.line.chips === 0 && on.seen.chips === 0 && !!on.line.html && on.line.html === off.line.html && on.seen.html === off.seen.html && JSON.stringify(on.line.holder) === JSON.stringify(off.line.holder) && JSON.stringify(on.seen.holder) === JSON.stringify(off.seen.holder) && !on.errs.length && !off.errs.length,
      { line: lineDiff(on.line, off.line), seen: lineDiff(on.seen, off.seen), errs: [...on.errs, ...off.errs] });
    ck(`${what}: the line new as with the switch off: its words, the name's widths (${on.line.nmw?.cw}/${on.line.nmw?.sw}, ${on.line.nmw?.w.toFixed(2)} px; off ${off.line.nmw?.cw}/${off.line.nmw?.sw}, ${off.line.nmw?.w.toFixed(2)}), the line's box (${on.line.box?.w.toFixed(2)} x ${on.line.box?.h.toFixed(2)} at ${on.line.box?.l.toFixed(1)},${on.line.box?.t.toFixed(1)}) and every part's`,
      sameLine(on.line, off.line), lineDiff(on.line, off.line));
    ck(`${what}, the alert seen: the line as with the switch off: its words, the name's widths (${on.seen.nmw?.cw}/${on.seen.nmw?.sw}; off ${off.seen.nmw?.cw}/${off.seen.nmw?.sw}), the line's box (${on.seen.box?.w.toFixed(2)} x ${on.seen.box?.h.toFixed(2)} at ${on.seen.box?.l.toFixed(1)},${on.seen.box?.t.toFixed(1)}) and every part's`,
      sameLine(on.seen, off.seen), lineDiff(on.seen, off.seen));
    const moved = on.line.others.filter((x, i) => x !== off.line.others[i]), movedSeen = on.seen.others.filter((x, i) => x !== off.seen.others[i]);
    ck(`${what}: every other part of the header where it was, new (${moved.length} of ${on.line.others.length} moved) and seen (${movedSeen.length} moved), the header's box (${on.line.bar?.h.toFixed(2)} px tall) and the layout kept (one-screen ${on.line.term}/${off.line.term})`,
      sameHeader(on.line, off.line) && sameHeader(on.seen, off.seen), { moved: moved.slice(0, 4), was: off.line.others.filter((x, i) => x !== on.line.others[i]).slice(0, 4), movedSeen: movedSeen.slice(0, 4), bar: [on.line.bar, off.line.bar], term: [on.line.term, off.line.term] });
    ck(`${what}: in the list one chip, at the end of Kioxia's message ("${lc[0]?.rowText}"), inside its row; every row and the list's box as with the switch off (${on.list.rows.length} rows; the list ${on.list.box?.w.toFixed(1)} x ${on.list.box?.h.toFixed(1)}, inside the window)`,
      lc.length === 1 && lc[0].text === "LIMIT DOWN" && lc[0].side === "down" && lc[0].inMsg && lc[0].lastChild && lc[0].afterMsg && lc[0].l >= lc[0].row.l && lc[0].r <= lc[0].row.r + 0.01 && /^\S+ KIOXIA HOLDINGS CORP\. down 20% intraday ?LIMIT DOWN TSE -20\.3%$/.test(lc[0].rowText) && sameRows(on.list, off.list) && on.list.box.r <= on.list.vw + 0.01 && off.list.chips.length === 0,
      { lc, rows: on.list.rows.map((r, i) => [r.h.toFixed(1), off.list.rows[i]?.h.toFixed(1)]).filter(([x, y]) => x !== y), box: [on.list.box, off.list.box] });
    if (what === "1440x900") ck(`its card, the list's chip's tooltip: "${lc[0]?.title}"`, lc.length === 1 && lc[0].title === CARD_DOWN, { list: lc[0]?.title });
    ck(`${what}, the switch off: no chip on the line or in the list`, off.line.chips === 0 && off.seen.chips === 0 && off.list.chips.length === 0);
  }

  console.log("\n[8b] the layout made for phones and the Home Screen frame: no chip on the line, which is the live site's; ▼ LIMIT after Kioxia's figure in the list");
  for (const [what, opts, home] of [["iPhone 13 390x844", PH(390, 844), false], ["320x640", PH(320, 640), false], ["the frame 320x568", PH(320, 568), true]]) {
    const got = {};
    for (const on of [true, false]) {
      const { ctx, p, errs } = await open(b, opts, { on, home });
      const line = await p.evaluate(LINE);
      await p.click("#alerts .alrt"); await p.waitForTimeout(500);
      got[on ? "on" : "off"] = { line, list: await p.evaluate(LIST), errs };
      await ctx.close();
    }
    const { on, off } = got, lc = on.list.chips;
    ck(`${what}: no chip on the line, which is as with the switch off, its markup, words, name and boxes ("${words(on.line)}", ${on.line.box?.w.toFixed(1)} x ${on.line.box?.h.toFixed(1)}), and the header around it; no error`,
      sameLine(on.line, off.line) && sameHeader(on.line, off.line) && !on.errs.length && !off.errs.length, { line: lineDiff(on.line, off.line), errs: [...on.errs, ...off.errs] });
    ck(`${what}: in the list one chip, the short form "${lc[0]?.text}" (${lc[0]?.side}), on Kioxia's first line after its figure and its time, inside its row (${lc[0]?.l.toFixed(1)}–${lc[0]?.r.toFixed(1)} in ${lc[0]?.row.l.toFixed(1)}–${lc[0]?.row.r.toFixed(1)}); every row and the list as with the switch off (${on.list.rows.length} rows)`,
      lc.length === 1 && lc[0].text === "LIMIT" && lc[0].side === "down" && lc[0].inMeta && lc[0].afterFig && lc[0].afterTime && lc[0].r <= lc[0].row.r + 0.01 && /KIOXIA HOLDINGS CORP\. down 20% intraday/.test(lc[0].rowText) && sameRows(on.list, off.list) && off.list.chips.length === 0,
      { lc, rows: on.list.rows.map((r, i) => [r.h.toFixed(1), off.list.rows[i]?.h.toFixed(1)]).filter(([x, y]) => x !== y) });
  }

  console.log("\n[8c] the classic phone layout: no chip on the line or in the list, both as with the switch off");
  for (const [what, opts] of [["390x664", PH(390, 664)], ["320x640", PH(320, 640)]]) {
    const got = {};
    for (const on of [true, false]) {
      const { ctx, p, errs } = await open(b, opts, { on, query: "?phone=old" });
      const line = await p.evaluate(LINE);
      await p.click("#alerts .alrt"); await p.waitForTimeout(500);
      got[on ? "on" : "off"] = { line, list: await p.evaluate(LIST), errs };
      await ctx.close();
    }
    const { on, off } = got;
    ck(`${what}: no chip (${on.line.chips} on the line, ${on.list.chips.length} in the list); the line, its markup, words, name and boxes, the header around it and the list as with the switch off (${on.list.rows.length} rows); no error`,
      on.list.chips.length === 0 && sameLine(on.line, off.line) && sameHeader(on.line, off.line) && sameRows(on.list, off.list) && !on.errs.length && !off.errs.length, { line: lineDiff(on.line, off.line), errs: [...on.errs, ...off.errs] });
  }

  console.log("\n[8d] the switch off, plainly (as on the live site for everyone outside the preview list)");
  {
    const { ctx, p, errs } = await open(b, C(1440, 900), { on: false, feed: false });
    const line = await p.evaluate(LINE);
    await p.click("#alerts .alrt"); await p.waitForTimeout(400);
    const list = await p.evaluate(LIST);
    ck(`no chip and no stand-in limit day: the line reads "${words(line)}"; ${list.chips.length} chips in the list; no error`, line.chips === 0 && list.chips.length === 0 && /KIOXIA HOLDINGS CORP\. -11\.2% intraday/.test(words(line)) && !errs.length, { text: line.text, errs });
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})();
