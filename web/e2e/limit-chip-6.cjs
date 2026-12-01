// The LIMIT UP / LIMIT DOWN chip on a stock alert (slice L-5 of C/limit-chip-plan.md, 1 Dec 2026): the alert line and
// its list (components/Alerts.tsx), behind the chip's switch (lib/limit.ts), on the local copy (5179) at Tue 24 Nov
// 10:50 JST, where the stand-in's latest alert, Kioxia's, is a fall to its lower limit, 2,756 (lib/mock.ts limAlert: the
// server's `alerts` answer with `lim`, its message as the server writes it with its own switch off). Each screen is set
// against the same screen with the switch off on the same answers (`om_limit` reads "1" to the stand-in feed alone and "0"
// to the page, as in e2e/limit-chip.cjs: the page of an account outside the preview list on a limit day). Lengths are CSS
// px of the page's own layout.
//   [8a] a computer, scrolling at 1440x900 (AUTO, S, M, L, XL), 1280x720 (AUTO, XL) and 1179x540, and one-screen at
//        1440x900, 1280x720 and 1179x540: on the line the full form after the figure and before its word, whole, with
//        the figure, its word and the time whole (the name gives way), the line no taller and every other part of the
//        header where it was, the one-screen layout kept, and so once the alert is seen; its card (ストップ安, the limit,
//        JPX's credit); in the list one chip, at the end of Kioxia's message, every row and the list's size as with the
//        switch off, inside the window
//   [8b] the layout made for phones at 390x844 and 320x640, and the Home Screen frame at 320x568: no chip on the line (the
//        designer's §3.4: no room), the line as with the switch off; in the list the short form, ▼ LIMIT, after Kioxia's
//        figure on its first line, inside the row, every row as with the switch off
//   [8c] the classic phone layout at 390x664 and 320x640: no chip on the line or in the list, both as with the switch off
//   [8d] the switch off, plainly (as on the live site): no chip, and no stand-in limit day in the alerts' figures
// It must pass as installed and GitHub's way (letters on whole px).
// Run from web/:  node e2e/run.cjs limit-chip-6   (the runner starts the server this needs)
const { chromium, devices } = require("playwright");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2400)}`); };
const AT = "2026-11-24T01:50:00Z";   // Tue 24 Nov 09:50 SGT, 10:50 JST
const j = (x) => JSON.stringify(x);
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
// the line: its parts' boxes, the chip's, whether each part lies inside the line's box (less its border), the header's
// other parts, the fit's trace and whether the one-screen layout stands
const LINE = () => {
  const al = document.querySelector("#alerts .alrt"), R = (e) => { if (!e || !e.getClientRects().length) return null; const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width, h: q.height }; };
  const box = R(al), bw = al ? parseFloat(getComputedStyle(al).borderRightWidth) : 0, zoom = al && al.offsetWidth ? box.w / al.offsetWidth : 1;
  const inside = (e) => { const q = R(e); return !!q && !!box && q.r <= box.r - bw * zoom + 0.01 && q.l >= box.l + bw * zoom - 0.01; };
  const chip = al?.querySelector(".badge.lim"), fig = al?.querySelector(".fig"), q = al?.querySelector(".q"), t = al?.querySelector(":scope > .t"), nm = al?.querySelector(".nm");
  const others = [...document.querySelectorAll("#topbar *")].filter((e) => !e.closest("#alerts")).map((e) => { const x = R(e); return x ? `${e.tagName}.${e.className} ${[x.l, x.t, x.w, x.h].map((v) => v.toFixed(1)).join(" ")}` : `${e.tagName} -`; });
  return { box, chip: chip ? { text: chip.textContent, side: chip.dataset.lim, title: chip.getAttribute("title"), ...R(chip), whole: inside(chip) } : null, fig: R(fig), q: R(q), t: R(t), nm: R(nm),
    whole: { fig: !fig || inside(fig), q: !q || !R(q) || inside(q), t: !t || inside(t) }, others, fit: document.querySelector("#alerts")?.dataset.fit ?? null, term: document.body.classList.contains("term"), text: al?.innerText ?? "" };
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
const near = (a, b, tol = 0.1) => a != null && b != null && Math.abs(a - b) <= tol;
// the list's rows, each as tall and as wide and at the same place in the list, and the list as wide and as tall (where the
// line stands decides where the list hangs: that is measured on the line)
const sameRows = (a, b) => !!a.box && !!b.box && a.rows.length === b.rows.length && a.rows.every((r, i) => near(r.h, b.rows[i].h) && near(r.t - a.box.t, b.rows[i].t - b.box.t) && near(r.w, b.rows[i].w)) && near(a.box.w, b.box.w) && near(a.box.h, b.box.h);

(async () => {
  const b = await chromium.launch();
  const C = (w, h) => ({ viewport: { width: w, height: h } }), PH = (w, h) => ({ ...devices["iPhone 13"], viewport: { width: w, height: h } });
  const one = { size: "AUTO", compact: true, v: 2 }, size = (s) => ({ size: s, compact: false, v: 2 });

  console.log("\n[8a] a computer: the line's full form after the figure, the list's chip at the end of Kioxia's message, every other part as with the switch off");
  for (const [what, opts, prefs] of [["1440x900", C(1440, 900), null], ["1440x900 S", C(1440, 900), size("S")], ["1440x900 M", C(1440, 900), size("M")], ["1440x900 L", C(1440, 900), size("L")], ["1440x900 XL", C(1440, 900), size("XL")],
    ["1280x720", C(1280, 720), null], ["1280x720 XL", C(1280, 720), size("XL")], ["1179x540", C(1179, 540), null], ["one-screen 1440x900", C(1440, 900), one], ["one-screen 1280x720", C(1280, 720), one], ["one-screen 1179x540", C(1179, 540), one]]) {
    const got = {};
    for (const on of [true, false]) {
      const { ctx, p, errs } = await open(b, opts, { on, prefs });
      const line = await p.evaluate(LINE);
      await p.click("#alerts .alrt"); await p.waitForTimeout(400);
      const list = await p.evaluate(LIST), seen = await p.evaluate(LINE);   // the line once its alert is seen (no NEW)
      got[on ? "on" : "off"] = { line, list, seen, errs };
      await ctx.close();
    }
    const { on, off } = got, c = on.line.chip;
    ck(`${what}: the line's chip "${c?.text}" (${c?.side}) stands after the figure and before its word ("${on.line.text.replace(/\n/g, " ")}"), whole, and the figure, its word and the time whole (${j(on.line.whole)}); the name gives way (${on.line.nm?.w.toFixed(1)} px, ${off.line.nm?.w.toFixed(1)} off); no error`,
      !!c && c.text === "LIMIT DOWN" && c.side === "down" && c.whole && !!on.line.fig && c.l >= on.line.fig.r - 0.01 && (!on.line.q || on.line.q.l >= c.r - 0.01) && on.line.whole.fig && on.line.whole.q && on.line.whole.t && !on.errs.length && !off.errs.length, { c, whole: on.line.whole, fig: on.line.fig, q: on.line.q, errs: [...on.errs, ...off.errs] });
    const moved = on.line.others.filter((x, i) => x !== off.line.others[i]);
    ck(`${what}: the line no taller (${on.line.box?.h.toFixed(2)} px, ${off.line.box?.h.toFixed(2)} off), its top where it was, every other part of the header where it was (${moved.length} of ${on.line.others.length} moved), the layout kept (one-screen ${on.line.term}/${off.line.term}, fit "${on.line.fit}"/"${off.line.fit}")`,
      near(on.line.box?.h, off.line.box?.h) && near(on.line.box?.t, off.line.box?.t) && near(on.line.box?.l, off.line.box?.l) && moved.length === 0 && on.line.others.length === off.line.others.length && on.line.term === off.line.term && on.line.fit !== "refuse", { moved: moved.slice(0, 4), was: off.line.others.filter((x, i) => x !== on.line.others[i]).slice(0, 4), h: [on.line.box?.h, off.line.box?.h], fit: [on.line.fit, off.line.fit] });
    // once seen the line is shorter by "NEW": where the header wraps, live's goes up beside the tabs, and with the chip it
    // may stay where it stood; nothing else of the header moves, and the header is as tall
    const movedSeen = on.seen.others.filter((x, i) => x !== off.seen.others[i]);
    ck(`${what}, the alert seen: the line no taller (${on.seen.box?.h.toFixed(2)}, ${off.seen.box?.h.toFixed(2)} off), the chip and the time whole, every other part of the header where it was (${movedSeen.length} of ${on.seen.others.length} moved); the line at ${on.seen.box?.l.toFixed(1)},${on.seen.box?.t.toFixed(1)} (${off.seen.box?.l.toFixed(1)},${off.seen.box?.t.toFixed(1)} off)`,
      near(on.seen.box?.h, off.seen.box?.h) && !!on.seen.chip && on.seen.chip.whole && on.seen.whole.t && on.seen.whole.fig && movedSeen.length === 0 && on.seen.others.length === off.seen.others.length, { movedSeen: movedSeen.slice(0, 4), was: off.seen.others.filter((x, i) => x !== on.seen.others[i]).slice(0, 4) });
    const lc = on.list.chips;
    ck(`${what}: in the list one chip, at the end of Kioxia's message ("${lc[0]?.rowText}"), inside its row; every row and the list's box as with the switch off (${on.list.rows.length} rows; the list ${on.list.box?.w.toFixed(1)} x ${on.list.box?.h.toFixed(1)}, inside the window)`,
      lc.length === 1 && lc[0].text === "LIMIT DOWN" && lc[0].inMsg && lc[0].lastChild && lc[0].afterMsg && lc[0].l >= lc[0].row.l && lc[0].r <= lc[0].row.r + 0.01 && /^\S+ KIOXIA HOLDINGS CORP\. down 20% intraday ?LIMIT DOWN TSE -20\.3%$/.test(lc[0].rowText) && sameRows(on.list, off.list) && on.list.box.r <= on.list.vw + 0.01 && off.list.chips.length === 0,
      { lc, rows: on.list.rows.map((r, i) => [r.h.toFixed(1), off.list.rows[i]?.h.toFixed(1)]).filter(([x, y]) => x !== y), box: [on.list.box, off.list.box] });
    if (what === "1440x900") ck(`its card, the chip's tooltip on the line and in the list: "${c?.title}"`, !!c && c.title === lc[0]?.title && c.title.startsWith("LIMIT DOWN (ストップ安) · the session's low reached its lower daily limit, 2,756 JPY · the alert keeps it for its session") && c.title.endsWith("JPX daily price limits, read 21 Nov 2026 · personal use"), { line: c?.title, list: lc[0]?.title });
    ck(`${what}, the switch off: no chip on the line or in the list`, !off.line.chip && off.list.chips.length === 0);
  }

  console.log("\n[8b] the layout made for phones and the Home Screen frame: no chip on the line; ▼ LIMIT after Kioxia's figure in the list");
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
    ck(`${what}: no chip on the line, which is as with the switch off ("${on.line.text.replace(/\n/g, " ")}", ${on.line.box?.w.toFixed(1)} x ${on.line.box?.h.toFixed(1)}); no error`, !on.line.chip && !!on.line.box && near(on.line.box.h, off.line.box?.h) && near(on.line.box.w, off.line.box?.w) && on.line.text === off.line.text && on.line.others.join("|") === off.line.others.join("|") && !on.errs.length && !off.errs.length, { on: on.line.box, off: off.line.box, errs: [...on.errs, ...off.errs] });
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
    ck(`${what}: no chip (${on.line.chip ? 1 : 0} on the line, ${on.list.chips.length} in the list); the line and the list as with the switch off (${on.list.rows.length} rows); no error`, !on.line.chip && on.list.chips.length === 0 && near(on.line.box?.w, off.line.box?.w) && near(on.line.box?.h, off.line.box?.h) && on.line.text === off.line.text && sameRows(on.list, off.list) && !on.errs.length && !off.errs.length, { line: [on.line.box, off.line.box], errs: [...on.errs, ...off.errs] });
  }

  console.log("\n[8d] the switch off, plainly (as on the live site for everyone outside the preview list)");
  {
    const { ctx, p, errs } = await open(b, C(1440, 900), { on: false, feed: false });
    const line = await p.evaluate(LINE);
    await p.click("#alerts .alrt"); await p.waitForTimeout(400);
    const list = await p.evaluate(LIST);
    ck(`no chip and no stand-in limit day: the line reads "${line.text.replace(/\n/g, " ")}"; ${list.chips.length} chips in the list; no error`, !line.chip && list.chips.length === 0 && /KIOXIA HOLDINGS CORP\. -11\.2% intraday/.test(line.text.replace(/\n/g, " ")) && !errs.length, { text: line.text, errs });
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})();
