// When a paper order can start to fill (P-2.3a, 30 Nov 2026), on the local copy (5179) with the stand-in preview
// account (om_paper = "preview"). Under the ticket's size a line says it: "from the next 1-minute bar" in a session; in
// Tokyo's lunch break, on a weekend, a holiday, after a close or after New York's early close, the session the order
// waits for; and what is not known, in words. An order sent while its market is shut says the same sentence when it is
// accepted, in ORDERS and on its own page, instead of a bare "working". Nothing fills. Nothing here reads the
// machine's clock: every page sets `om_mock_now`, in and out of each session. A computer is 1440x900 (C1) and at XL
// text (C3); a phone an iPhone 13 (P2) and an SE (P1), once with a wide font forced.
//   [1] a computer: the line for a Tokyo and a New York name at ten set clocks; nothing of the ticket cut
//   [2] a computer, Tokyo's holiday: SEND can be pressed; the accepted order, ORDERS and the order's own page say the
//       ticket's sentence; cancelled, the line goes; an order sent in a session has none; a SEND whose answer is lost
//       and is pressed again shows the accepted order with its sentence too (one order)
//   [3] a stand-in server of before this step: the ticket says the line is not on the server yet, SEND still places,
//       ORDERS reads as before; a server of before orders draws no such row
//   [4] a phone: the same line under the size, the accepted order, Orders and the order's page; nothing cut, no
//       sideways scroll, the preview line first
//   [5] the checks of 30 Nov 2026 on this step, a computer and a phone: an order accepted in Tokyo's lunch break says
//       what it waits for until 12:30 JST and not after it (the sentence was kept as text and stood on); the ticket's
//       line turns with it
// In Tokyo an order that takes part fills on no first bar of a session and starts on the next (the plan's V-3 addition 2
// and V-24), so a Tokyo sentence that names a session to come says so: after the lunch break "the 12:31 bar, not the
// 12:30 bar"; after an open "the bar after the session's first", whose minute no source read gives, said in words.
// Run from web/:  node e2e/run.cjs pf-sessions   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2000)}`); };
const WIDE = "*{font-family:monospace!important}";
const PHONES = { P1: "iPhone SE (3rd gen)", P2: "iPhone 13" };
const ID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const words = fs.readFileSync(path.join(__dirname, "..", "src", "lib", "pf", "words.ts"), "utf8");
const word = (name) => { const m = new RegExp(`export const ${name} = "((?:[^"\\\\]|\\\\.)*)";`).exec(words); return m ? JSON.parse(`"${m[1]}"`) : `(${name} is not in words.ts)`; };
const NOT_ON_SERVER = word("FILL_NOT_ON_SERVER"), OLD_NOTE = word("TICKET_NOTE");
const NEXT = "from the next 1-minute bar";
const HOLIDAY = "2026-11-23T01:00:00Z";   // Mon 23 Nov 2026, 10:00 JST: Labour Thanksgiving Day; Sunday 20:00 in New York
const AFTER_OPEN = " · an order can start to fill on the bar after the session's first (which minute that is is not known)", AFTER_LUNCH = " · an order can start to fill on the 12:31 bar, not on the 12:30 bar";
const TK_HOLIDAY = `Tokyo is closed (holiday): from Tue 24 Nov's opening auction, 09:00 JST${AFTER_OPEN}`;
const TK_LUNCH = `Tokyo is in its lunch break: from the afternoon session, 12:30 JST${AFTER_LUNCH}`;
const TK_UNKNOWN = "After 15:24 JST Tokyo's one-minute bars showed no volume on the days read (Yahoo Finance, unofficial), and the exchange's rule for the minutes before its 15:30 closing auction has not been read: whether an order can start to fill today is not known.";
// the page's clock, and what the line says for a Tokyo name (7203.T) and a New York name (NVDA); `now`: in a session
const CLOCKS = [
  ["Tue 24 Nov, 10:30 JST (Tokyo open; Monday 20:30 in New York)", "2026-11-24T01:30:00Z", [NEXT, true], ["New York is closed: from Tue 24 Nov's opening auction, 09:30 ET", false]],
  ["Tue 24 Nov, 11:40 JST (Tokyo's lunch break)", "2026-11-24T02:40:00Z", [TK_LUNCH, false], null],
  ["Tue 24 Nov, 12:40 JST (Tokyo's afternoon)", "2026-11-24T03:40:00Z", [NEXT, true], null],
  ["Tue 24 Nov, 15:26 JST (Tokyo's last minutes)", "2026-11-24T06:26:00Z", [TK_UNKNOWN, false], null],
  ["Tue 24 Nov, 10:00 ET (New York open; Wednesday 00:00 in Tokyo)", "2026-11-24T15:00:00Z", [`Tokyo is closed: from Wed 25 Nov's opening auction, 09:00 JST${AFTER_OPEN}`, false], [NEXT, true]],
  ["Sun 22 Nov, 14:00 JST (a weekend)", "2026-11-22T05:00:00Z", [`Tokyo is closed (weekend): from Tue 24 Nov's opening auction, 09:00 JST${AFTER_OPEN}`, false], ["New York is closed (weekend): from Mon 23 Nov's opening auction, 09:30 ET", false]],
  ["Mon 23 Nov, 10:00 JST (Tokyo's holiday)", HOLIDAY, [TK_HOLIDAY, false], ["New York is closed (weekend): from Mon 23 Nov's opening auction, 09:30 ET", false]],
  ["Wed 25 Nov, 16:30 ET (before Thanksgiving and New York's half day)", "2026-11-25T21:30:00Z", null, ["New York is closed: from Fri 27 Nov's opening auction, 09:30 ET · that day closes early, 13:00 ET (half day)", false]],
  ["Fri 27 Nov, 12:30 ET (New York's half day, in session)", "2026-11-27T17:30:00Z", null, [`${NEXT} · New York closes early today, 13:00 ET (half day)`, true]],
  ["Fri 27 Nov, 13:30 ET (after New York's early close)", "2026-11-27T18:30:00Z", [`Tokyo is closed (weekend): from Mon 30 Nov's opening auction, 09:00 JST${AFTER_OPEN}`, false], ["New York is closed (early close, 13:00 ET): from Mon 30 Nov's opening auction, 09:30 ET", false]],
];

async function open(b, { phone = null, ls = {}, now, size = null } = {}) {
  const dev = phone ? devices[PHONES[phone]] : null;
  const ctx = await b.newContext(dev ? { ...dev, deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(([at, more, sz]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "preview"); if (sz) localStorage.setItem("om_prefs", JSON.stringify({ size: sz, compact: false, v: 2 })); for (const [k, v] of Object.entries(more)) if (localStorage.getItem(k) == null) localStorage.setItem(k, v); } catch {} }, [now, ls, size]);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  return { ctx, p, errs };
}
const settle = async (p, ms = 250) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(ms); };
const go = async (p, hash, sel, wide = false) => { await p.goto(MOCK + "#" + hash, { waitUntil: "networkidle" }); if (sel) await p.waitForSelector(sel, { timeout: 15000 }); await p.addStyleTag({ content: "#mockbar{display:none!important}" + (wide ? WIDE : "") }); await settle(p); };
const text = (p, sel) => p.evaluate((s) => document.querySelector(s)?.innerText.replace(/\s+/g, " ").trim() ?? null, sel);
const ticket = async (p, book, sym, wide = false) => { await go(p, `portfolio/${ID(book)}/ticket?s=${sym}&side=buy`, `.pf-ticket-form[data-asked="${sym}"]`, wide); };
const shares = async (p, v) => { await p.selectOption("#pf-t-by", "shares"); await p.fill("#pf-t-value", v); await settle(p, 150); };
// the line as drawn: its words, whether it is in the warning colour, and its label
const line = (p) => p.evaluate(() => { const e = document.querySelector("#pf-t-fill"); return e ? { words: e.innerText.replace(/\s+/g, " ").trim(), warn: e.classList.contains("warn"), k: e.closest(".pf-t-row")?.querySelector(".k")?.textContent ?? null, colour: getComputedStyle(e).color } : null; });
// what is drawn in a box: cut text, sideways scroll, the preview line first in the grid
const fit = (p, box) => p.evaluate((box) => {
  const t = document.querySelector(box), grid = document.querySelector("#grid"), pv = document.querySelector("#pf-preview");
  const cut = [...(t?.querySelectorAll("td, th, .pf-t-lines div, .pfp-lines div, .pf-t-row .k, .pf-t-fill, .pf-orders-markets div, .pfp-order span, button, a, p, h2, .phead .t") ?? [])].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.textContent.slice(0, 40));
  const R = t?.getBoundingClientRect();
  return { cut, sideways: document.documentElement.scrollWidth - innerWidth, first: !!pv && grid.firstElementChild === pv, inside: !!R && R.left >= -0.5 && R.right <= innerWidth + 0.5 };
}, box);
const fits = (f) => f.cut.length === 0 && f.sideways <= 0 && f.first && f.inside;
// the stand-in server's own list: a book's orders with their events
const kept = (p, book = 1) => p.evaluate((id) => { const s = JSON.parse(localStorage.getItem("om_mock_pf") ?? "null"); return ((s?.books ?? []).find((b) => b.id === id)?.orders ?? []).map((o) => `${o.id}:${o.symbol}:${(o.events ?? []).map((e) => e.kind).join("+")}`).join(); }, ID(book));

(async () => {
  const b = await chromium.launch();

  console.log("\n[1] a computer: the line under the size at ten set clocks, in and out of each session");
  for (const sz of [null, "XL"]) {
    const L = sz ?? "C1";
    for (const [what, now, tk, ny] of sz ? CLOCKS.filter((c) => [3, 6, 7, 9].includes(CLOCKS.indexOf(c))) : CLOCKS) {
      const { ctx, p, errs } = await open(b, { now, size: sz });
      try {
        for (const [sym, want] of [["7203.T", tk], ["NVDA", ny]]) {
          if (!want) continue;
          await ticket(p, 1, sym); await shares(p, "1000");
          const l = await line(p), f = await fit(p, "#pf-ticket"), send = await p.evaluate(() => { const e = document.querySelector("#pf-t-send"); return e ? !e.disabled : null; });
          ck(`${L} · ${what} · ${sym}: "${l?.words}"${want[1] ? "" : " (in the warning colour)"}; SEND can be pressed; nothing of the ticket is cut`, !!l && l.words === want[0] && l.warn === !want[1] && l.k === "Start" && send === true && fits(f) && errs.length === 0, { l, f, send, errs });
        }
      } catch (e) { ck(`${L} · ${what}: the ticket ran to its end`, false, String(e).slice(0, 400)); }
      await ctx.close();
    }
  }

  console.log("\n[2] a computer, Tokyo's holiday: the accepted order, ORDERS and the order's own page say the ticket's sentence");
  for (const sz of [null, "XL"]) {
    const L = sz ?? "C1", { ctx, p, errs } = await open(b, { now: HOLIDAY, size: sz });
    try {
      await ticket(p, 1, "7203.T"); await shares(p, "1,050");
      const before = (await line(p))?.words;
      await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p);
      const acc = await text(p, "#pf-t-accepted"), waits = await text(p, "#pf-t-waits"), f1 = await fit(p, "#pf-ticket");
      ck(`${L}: sent on Tokyo's holiday: "${acc}", and under it "${waits}" (the ticket's line: "${before}")`, /^Accepted 23 Nov 2026 09:00:\d\d SGT \(10:00:\d\d JST\) · working$/.test(acc ?? "") && waits === TK_HOLIDAY && before === TK_HOLIDAY && fits(f1) && (await kept(p)) === "1:7203.T:accepted", { acc, waits, before, f1 });
      await go(p, `portfolio/${ID(1)}/orders`, "#pf-working");
      const m1 = await text(p, "#pf-orders-markets"), f2 = await fit(p, "#pf-orders"), colour = await p.evaluate(() => getComputedStyle(document.querySelector("#pf-orders-markets")).color);
      ck(`${L}: ORDERS says it over the lists: "${m1}"; nothing cut`, m1 === `1 working order in Tokyo · ${TK_HOLIDAY}` && fits(f2), { m1, f2, colour });
      await go(p, `portfolio/${ID(1)}/orders/1`, "#pf-o-states");
      const own = await text(p, "#pf-o-fill"), f3 = await fit(p, "#pf-order");
      ck(`${L}: the order's own page says it too: "${own}"; nothing cut`, own === TK_HOLIDAY && f3.cut.length === 0 && f3.sideways <= 0, { own, f3 });
      // a second order, in New York (shut for the weekend there): each market has its own line
      await ticket(p, 1, "NVDA"); await shares(p, "10"); await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-done", { timeout: 15000 });
      const w2 = await text(p, "#pf-t-waits");
      await go(p, `portfolio/${ID(1)}/orders`, "#pf-working");
      const both = await p.evaluate(() => [...document.querySelectorAll("#pf-orders-markets [data-venue]")].map((e) => `${e.dataset.venue}: ${e.innerText.replace(/\s+/g, " ").trim()}`));
      ck(`${L}: a New York order sent the same hour waits for its own market ("${w2}"); ORDERS has a line for each (${both.length})`, w2 === "New York is closed (weekend): from Mon 23 Nov's opening auction, 09:30 ET" && both.length === 2 && both[0] === `TSE: 1 working order in Tokyo · ${TK_HOLIDAY}` && both[1] === `NYSE: 1 working order in New York · ${w2}` && fits(await fit(p, "#pf-orders")), { w2, both });
      // cancelled: Tokyo's line goes; the cancelled order's own page has none
      await p.click('#pf-working tr[data-order="1"] [data-cancel]'); await p.waitForFunction(() => document.querySelectorAll("#pf-working [data-order]").length === 1, null, { timeout: 15000 }); await settle(p);
      const after = await p.evaluate(() => [...document.querySelectorAll("#pf-orders-markets [data-venue]")].map((e) => e.dataset.venue).join());
      await go(p, `portfolio/${ID(1)}/orders/1`, "#pf-o-states");
      ck(`${L}: the Tokyo order cancelled, its line goes (left: ${after}); its own page says no start (${!(await p.$("#pf-o-fill"))}); no page error`, after === "NYSE" && !(await p.$("#pf-o-fill")) && errs.length === 0, { after, errs });
    } catch (e) { ck(`${L}: the flow on Tokyo's holiday ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }
  {
    // a SEND whose answer is lost on its way back, pressed again: the same order, accepted, with what it waits for (P23-1
    // of the checks of 30 Nov 2026: the earlier order came back without its market, and read a bare "working")
    const { ctx, p, errs } = await open(b, { now: HOLIDAY });
    try {
      await ticket(p, 1, "7203.T"); await shares(p, "500");
      await p.evaluate(() => localStorage.setItem("om_mock_pf_refuse", "lost"));
      await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-msg", { timeout: 15000 }); const lost = await text(p, "#pf-t-msg"), k1 = await kept(p);
      await p.evaluate(() => localStorage.removeItem("om_mock_pf_refuse"));
      await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p);
      const acc = await text(p, "#pf-t-accepted"), waits = await text(p, "#pf-t-waits");
      ck(`C1: SEND with its answer lost ("${(lost ?? "").slice(0, 60)}…"), pressed again: one order (${await kept(p)}), "${acc}", and under it "${waits}"`, /^No answer from the server: the order may have been placed/.test(lost ?? "") && k1 === "1:7203.T:accepted" && (await kept(p)) === "1:7203.T:accepted" && /· working$/.test(acc ?? "") && waits === TK_HOLIDAY && errs.length === 0, { lost, k1, acc, waits, errs });
    } catch (e) { ck("C1: the retry after a lost answer ran to its end", false, String(e).slice(0, 400)); }
    await ctx.close();
  }
  {
    // in a session: no sentence beside "working", and no line over the lists
    const { ctx, p, errs } = await open(b, { now: "2026-11-24T01:30:00Z" });
    try {
      await ticket(p, 1, "7203.T"); await shares(p, "1000"); await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p);
      const acc = await text(p, "#pf-t-accepted"), waits = !!(await p.$("#pf-t-waits"));
      await go(p, `portfolio/${ID(1)}/orders`, "#pf-working"); const m = !!(await p.$("#pf-orders-markets"));
      await go(p, `portfolio/${ID(1)}/orders/1`, "#pf-o-states"); const own = !!(await p.$("#pf-o-fill"));
      ck(`an order sent in Tokyo's session ("${acc}") has no such sentence: not in the ticket (${waits}), over the lists (${m}) or on its own page (${own})`, /· working$/.test(acc ?? "") && !waits && !m && !own && errs.length === 0, { acc, waits, m, own, errs });
    } catch (e) { ck("the flow in a session ran to its end", false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  console.log("\n[3] a stand-in server of before this step, and one of before orders (rule S)");
  for (const ph of [null, "P2"]) {
    const L = ph ?? "C1", { ctx, p, errs } = await open(b, { phone: ph, now: HOLIDAY, ls: { om_mock_pf_fill: "0" } });
    try {
      await ticket(p, 1, "7203.T"); await shares(p, "1000");
      const l = await line(p), f = await fit(p, "#pf-ticket");
      if (ph) await p.locator("#pf-t-send").tap(); else await p.click("#pf-t-send");
      await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p);
      const acc = await text(p, "#pf-t-accepted"), waits = !!(await p.$("#pf-t-waits"));
      await go(p, `portfolio/${ID(1)}/orders`, ph ? "#pf-working .pfp-order" : "#pf-working tr[data-order]"); const m = !!(await p.$("#pf-orders-markets")), rows = (await p.$$("#pf-working [data-order]")).length;
      await go(p, `portfolio/${ID(1)}/orders/1`, "#pf-o-states"); const own = !!(await p.$("#pf-o-fill"));
      ck(`${L}: a server of before this step: the ticket says "${l?.words}", in the warning colour, nothing cut; SEND still places ("${acc}"); ORDERS lists it as before (${rows} working, no line over the lists: ${!m}; none on its own page: ${!own})`,
        !!l && l.words === NOT_ON_SERVER && l.warn && fits(f) && /· working$/.test(acc ?? "") && !waits && !m && rows === 1 && !own && errs.length === 0, { l, f, acc, waits, m, rows, own, errs });
    } catch (e) { ck(`${L}: the page on a server of before this step ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
    const o = await open(b, { phone: ph, now: HOLIDAY, ls: { om_mock_pf_orders: "0" } });
    try {
      await ticket(o.p, 1, "7203.T"); await shares(o.p, "1000");
      const t = { row: !!(await o.p.$("#pf-t-fill")), send: !!(await o.p.$("#pf-t-send")), note: await text(o.p, "#pf-t-note") };
      ck(`${L}: a server of before orders: no SEND and no such row (it places nothing), that server's own line under the ticket`, !t.row && !t.send && t.note === OLD_NOTE && o.errs.length === 0, { t, errs: o.errs });
    } catch (e) { ck(`${L}: the page on a server of before orders ran to its end`, false, String(e).slice(0, 400)); }
    await o.ctx.close();
  }

  console.log("\n[4] a phone: the line under the size, the accepted order, Orders and the order's page");
  for (const [ph, wide] of [["P2", false], ["P1", false], ["P1", true]]) {
    const L = `${ph}${wide ? " (a wide font)" : ""}`;
    for (const [what, now, tk, ny] of [CLOCKS[0], CLOCKS[1], CLOCKS[3], CLOCKS[8], CLOCKS[9]]) {
      const { ctx, p, errs } = await open(b, { phone: ph, now });
      try {
        for (const [sym, want] of [["7203.T", tk], ["NVDA", ny]]) {
          if (!want) continue;
          await ticket(p, 1, sym, wide); await shares(p, "1000");
          const l = await line(p), f = await fit(p, "#pf-ticket");
          ck(`${L} · ${what} · ${sym}: "${l?.words}"; nothing cut, no sideways scroll (${f.sideways}), the preview line first`, !!l && l.words === want[0] && l.warn === !want[1] && fits(f) && errs.length === 0, { l, f, errs });
        }
      } catch (e) { ck(`${L} · ${what}: the ticket ran to its end`, false, String(e).slice(0, 400)); }
      await ctx.close();
    }
    const { ctx, p, errs } = await open(b, { phone: ph, now: HOLIDAY });
    try {
      await ticket(p, 1, "7203.T", wide); await shares(p, "1,050");
      await p.locator("#pf-t-send").tap(); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p);
      const waits = await text(p, "#pf-t-waits"), f1 = await fit(p, "#pf-ticket");
      await go(p, `portfolio/${ID(1)}/orders`, "#pf-working .pfp-order", wide);
      const m = await text(p, "#pf-orders-markets"), f2 = await fit(p, "#pf-orders"), above = await p.evaluate(() => document.querySelector("#pf-orders-markets").getBoundingClientRect().bottom <= document.querySelector("#pf-working").getBoundingClientRect().top + 0.5);
      await go(p, `portfolio/${ID(1)}/orders/1`, "#pf-o-states", wide);
      const own = await text(p, "#pf-o-fill"), f3 = await fit(p, "#pf-orders");
      ck(`${L}: sent on Tokyo's holiday: the accepted order says "${waits}"; Orders says "${m}" above the working orders; the order's page the same; nothing cut, no sideways scroll`,
        waits === TK_HOLIDAY && m === `1 working order in Tokyo · ${TK_HOLIDAY}` && above && own === TK_HOLIDAY && fits(f1) && fits(f2) && fits(f3) && errs.length === 0, { waits, m, above, own, f1, f2, f3, errs });
    } catch (e) { ck(`${L}: the flow on Tokyo's holiday ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  console.log("\n[5] an order accepted in Tokyo's lunch break: its sentence holds until 12:30 JST and goes then");
  // the page's clock starts at 12:29:30 JST and runs on: both pages are opened, then each is watched across 12:30
  const jst = (p) => p.evaluate(() => new Date(Date.now() + 9 * 36e5).toISOString().slice(11, 19));
  await Promise.all([[null, "C1"], ["P2", "P2"]].map(async ([ph, L]) => {
    const { ctx, p, errs } = await open(b, { phone: ph, now: "2026-11-24T03:29:30Z" });
    try {
      await ticket(p, 1, "7203.T"); await shares(p, "300");
      if (ph) await p.locator("#pf-t-send").tap(); else await p.click("#pf-t-send");
      await p.waitForSelector("#pf-t-done", { timeout: 15000 });
      const t0 = await jst(p), w0 = await text(p, "#pf-t-waits"), s0 = (await line(p))?.words;
      // gone within the first seconds of 12:30 (the page draws again at the moment the sentence names), not a minute on
      const gone = await p.waitForFunction(() => !document.querySelector("#pf-t-waits") && new Date(Date.now() + 9 * 36e5).toISOString().slice(11, 19) < "12:30:10", null, { timeout: 45000 }).then(() => true, () => false);
      const t1 = await jst(p);
      await p.waitForFunction(() => /^from the next 1-minute bar/.test(document.querySelector("#pf-t-fill")?.innerText ?? ""), null, { timeout: 8000 }).catch(() => undefined);
      const s1 = await line(p), acc = await text(p, "#pf-t-accepted"), f = await fit(p, "#pf-ticket");
      ck(`${L}: accepted at ${t0} JST the order says "${w0}" (the ticket's line the same); at ${t1} JST it says no more than "${acc}", and the ticket's line reads "${s1?.words}"; nothing cut`,
        t0 < "12:30:00" && w0 === TK_LUNCH && s0 === TK_LUNCH && gone && t1 >= "12:30:00" && /^Accepted 24 Nov 2026 11:29:\d\d SGT \(12:29:\d\d JST\) · working$/.test(acc ?? "") && !!s1 && s1.words === NEXT && !s1.warn && fits(f) && errs.length === 0, { t0, w0, s0, gone, t1, s1, acc, f, errs });
    } catch (e) { ck(`${L}: the order accepted in the lunch break ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }));

  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
