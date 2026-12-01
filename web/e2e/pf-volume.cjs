// A name's average daily volume and an order's pace on the ticket (P-2.4a, 30 Nov 2026), on the local copy (5179) with
// the stand-in preview account (om_paper = "preview"). Under the name a line gives its average daily volume over the 60
// sessions of its exchange before the session an order sent now first works in, with how many sessions it is the mean
// of, the last of them and the source; a row takes the order's own participation rate (5 to 20% of that average a
// session, 20 to start); under it the fewest sessions the order needs at that rate, marked as an estimate. A name with
// fewer than 20 sessions, or whose bars could not be read, cannot be ordered, and the sentence stands above SEND.
// Nothing fills, and no page says a fill. Nothing here reads the machine's clock: every page sets `om_mock_now`.
// The stand-in volumes (web/src/lib/mockPf.ts): 7203.T 25.0m a session; 1306.T 1.0m with three sessions of none (the
// plan's X-3 example, 0.95m); AAPL 52.0m with three sessions missing from the feed; 9999.T listed 12 sessions ago.
// The figures asserted here are worked out by hand beside each check.
// A computer is 1440x900 (C1) and at XL text (C3); a phone an iPhone 13 (P2) and an SE (P1), once with a wide font.
//   [1] a computer: the line for five names at two clocks, each as worked out by hand; nothing of the ticket cut
//   [2] a computer: the rate's row and the pace under it; a rate outside 5 to 20 cannot be sent (with 6,000,000 sh the
//       block says the one-name limit first, then the rate: the designer's D9); the accepted order
//       keeps its rate, and the stand-in store has it with the order; the rate as typed survives a reload
//   [3] under 20 sessions and unread bars: the sentence above SEND, which cannot be pressed; a stand-in server of
//       before this step: the ticket says the average is not on the server yet, offers no rate, and SEND places as before
//   [4] a phone: the same rows, nothing cut, no sideways scroll, the preview line first, the rate's box a finger wide;
//       what each row adds in px
//   [5] a slow source (the stand-in's om_mock_pf_bars = "slow"): the unread line within the ticket's wait, SEND places
//       nothing; the next look fills the line in, the entry kept; SEND then places one (the ledger's P24b-F2b)
// Run from web/:  node e2e/run.cjs pf-volume   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2000)}`); };
const WIDE = "*{font-family:monospace!important}";
const PHONES = { P1: "iPhone SE (3rd gen)", P2: "iPhone 13" };
const ID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ADTV_TS = path.join(__dirname, "..", "src", "lib", "pf", "adtv.ts"), src = fs.existsSync(ADTV_TS) ? fs.readFileSync(ADTV_TS, "utf8") : "";   // (none on a tree of before: every check then fails by name)
const word = (name) => { const m = new RegExp(`export const ${name} = "((?:[^"\\\\]|\\\\.)*)";`).exec(src); return m ? JSON.parse(`"${m[1]}"`) : `(${name} is not in adtv.ts)`; };
const NOT_ON_SERVER = word("ADTV_NOT_ON_SERVER");
const SRC = "Yahoo Finance daily bars, unofficial · splits not read yet", RATE_WORDS = "The participation rate is from 5% to 20% of avg daily volume (60d) a session.";
// (P-2.5 gamma's second fix round, the designer's D9) 6,000,000 sh of 7203.T at 2,987 yen, USD/JPY 158.4, on the book's
// USD 100m: 113.14% of capital, over "One name, long": with the rate outside 5 to 20 the block says that first, then the rate's
const ONE_6M = "One name, long: limit 10.0% of capital (USD 10.0m); after this order 113.1% (USD 113.1m).", BOTH_6M = `${ONE_6M} ${RATE_WORDS}`;
const TOKYO_OPEN = "2026-11-24T01:30:00Z";   // Tue 24 Nov 2026, 10:30 JST: Tokyo in session; Monday 20:30 in New York
const NY_OPEN = "2026-11-24T15:00:00Z";      // Tue 24 Nov, 10:00 ET: New York in session
// By hand. Tokyo's 60 sessions before Tue 24 Nov end on Fri 20 Nov (Mon 23 is a holiday); the feed's newest bar is the
// day in progress, so all 60 count. New York at 20:30 ET on Mon 23 Nov has closed: the session is Tue 24 Nov, its 60
// sessions end on Mon 23 Nov, which is still the feed's newest bar: not counted yet. At 10:00 ET on Tue it counts.
const LINES = [
  ["7203.T", TOKYO_OPEN, `avg daily volume (60d) 25.0m sh · 60 sessions to 20 Nov 2026 · ${SRC}`, false, "25.0m a session on all 60"],
  ["1306.T", TOKYO_OPEN, `avg daily volume (60d) 0.95m sh · 60 sessions to 20 Nov 2026 · 3 with no volume · ${SRC}`, false, "57 sessions of 1.0m and three of none: 57.0m ÷ 60 = 0.95m (the plan's X-3)"],
  ["AAPL", TOKYO_OPEN, `avg daily volume (60d) 52.0m sh · 56 of 60 sessions to 23 Nov 2026 · 3 not in the feed · 23 Nov not counted yet (the feed's newest bar) · ${SRC}`, false, "three sessions missing, and Mon 23 Nov still the feed's newest bar: 56 of 60"],
  ["AAPL", NY_OPEN, `avg daily volume (60d) 52.0m sh · 57 of 60 sessions to 23 Nov 2026 · 3 not in the feed · ${SRC}`, false, "in Tuesday's session Monday's bar counts: 57 of 60"],
  ["NVDA", NY_OPEN, `avg daily volume (60d) 187.3m sh · 60 sessions to 23 Nov 2026 · ${SRC}`, false, "187.3m on all 60"],
  ["9999.T", TOKYO_OPEN, `No avg daily volume (60d): fewer than 20 sessions · 12 of 60 sessions to 20 Nov 2026 · 48 not in the feed · ${SRC}`, true, "listed 12 sessions ago"],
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
const rate = async (p, v) => { await p.fill("#pf-t-rate", v); await settle(p, 150); };
// the average's line as drawn: its words and whether it is in the warning colour
const adtv = (p) => p.evaluate(() => { const e = document.querySelector("#pf-t-adtv"); return e ? { words: e.innerText.replace(/\s+/g, " ").trim(), warn: e.classList.contains("warn") } : null; });
const sendable = (p) => p.evaluate(() => { const e = document.querySelector("#pf-t-send"); return e ? !e.disabled : null; });
// what is drawn in a box: cut text, sideways scroll, the preview line first in the grid
const fit = (p, box) => p.evaluate((box) => {
  const t = document.querySelector(box), grid = document.querySelector("#grid"), pv = document.querySelector("#pf-preview");
  const cut = [...(t?.querySelectorAll("td, th, .pf-t-lines div, .pfp-lines div, .pf-t-row .k, .pf-t-fill, .pf-t-rate .u, button, a, p, h2, .phead .t") ?? [])].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.textContent.slice(0, 40));
  const R = t?.getBoundingClientRect();
  return { cut, sideways: document.documentElement.scrollWidth - innerWidth, first: !!pv && grid.firstElementChild === pv, inside: !!R && R.left >= -0.5 && R.right <= innerWidth + 0.5 };
}, box);
const fits = (f) => f.cut.length === 0 && f.sideways <= 0 && f.first && f.inside;
// the stand-in server's own list: a book's orders, each with the rate kept with it
const kept = (p, book = 1) => p.evaluate((id) => { const s = JSON.parse(localStorage.getItem("om_mock_pf") ?? "null"); return ((s?.books ?? []).find((b) => b.id === id)?.orders ?? []).map((o) => `${o.id}:${o.symbol}:${o.qty}:${o.sized?.rate ?? "no rate"}:${o.sized?.adtv ? `${o.sized.adtv.shares}/${o.sized.adtv.sessions}` : "no average"}`).join(); }, ID(book));
// no page says a fill: nothing reads "filled" or "partly filled", and no line gives a fill a time or a price
const saysFill = (p) => p.evaluate(() => /\bfilled\b|\bfill(s|ed)? (at|on) \d\d:\d\d|\bfill price\b/i.test(document.querySelector("#grid")?.innerText ?? ""));

(async () => {
  const b = await chromium.launch();

  console.log("\n[1] a computer: the average's line under the name, each figure worked out by hand");
  for (const sz of [null, "XL"]) {
    const L = sz ?? "C1";
    for (const [sym, now, want, warn, why] of sz ? LINES.filter((_, i) => [0, 2, 5].includes(i)) : LINES) {
      const { ctx, p, errs } = await open(b, { now, size: sz });
      try {
        await ticket(p, 1, sym); await shares(p, "1000");
        const l = await adtv(p), f = await fit(p, "#pf-ticket"), r = await p.inputValue("#pf-t-rate").catch(() => null);
        ck(`${L} · ${sym} at ${now.slice(5, 16)}Z (${why}): "${l?.words}"${warn ? " (in the warning colour)" : ""}; the rate starts at ${r}; nothing of the ticket is cut`, !!l && l.words === want && l.warn === warn && r === "20" && fits(f) && !(await saysFill(p)) && errs.length === 0, { l, r, f, errs });
      } catch (e) { ck(`${L} · ${sym}: the ticket ran to its end`, false, String(e).slice(0, 400)); }
      await ctx.close();
    }
  }

  console.log("\n[2] a computer: the order's own rate, the sessions it needs, and what the accepted order keeps");
  for (const sz of [null, "XL"]) {
    const L = sz ?? "C1", { ctx, p, errs } = await open(b, { now: TOKYO_OPEN, size: sz });
    try {
      await ticket(p, 1, "7203.T");
      const empty = await text(p, "#pf-t-pace"), row = await p.evaluate(() => { const e = document.querySelector("#pf-t-rate"); return e ? { k: e.closest(".pf-t-row")?.querySelector(".k")?.textContent, u: e.closest(".pf-t-rate")?.querySelector(".u")?.innerText.replace(/\s+/g, " ").trim(), mode: e.inputMode, label: e.getAttribute("aria-label") } : null; });
      ck(`${L}: the rate's row reads "${row?.k} [20] ${row?.u}"; with no size typed there is no pace line`, row?.k === "Rate" && row.u === "% of avg daily volume (60d) a session · 5 to 20" && row.mode === "decimal" && /Participation rate/.test(row.label ?? "") && empty === null, { row, empty });
      // by hand: 20% of 25,000,000 is 5,000,000 a session: 100,400 shares need 1 session, 6,000,000 need 2; at 5% (1,250,000 a
      // session) 6,000,000 need ceil(4.8) = 5; at 12.5% (3,125,000) 2
      await shares(p, "100400"); const p1 = await text(p, "#pf-t-pace");
      await shares(p, "6000000"); const p2 = await text(p, "#pf-t-pace");
      await rate(p, "5"); const p3 = await text(p, "#pf-t-pace");
      await rate(p, "12.5"); const p4 = await text(p, "#pf-t-pace"), f = await fit(p, "#pf-ticket");
      ck(`${L}: 100,400 shares: "${p1}"; 6,000,000: "${p2}"; at 5%: "${p3}"; at 12.5%: "${p4}"; nothing cut`,
        p1 === "sessions to fill at 20% of avg daily volume (60d): at least 1 (E) · at most 5,000,000 shares a session" && p2 === "sessions to fill at 20% of avg daily volume (60d): at least 2 (E) · at most 5,000,000 shares a session"
        && p3 === "sessions to fill at 5% of avg daily volume (60d): at least 5 (E) · at most 1,250,000 shares a session" && p4 === "sessions to fill at 12.5% of avg daily volume (60d): at least 2 (E) · at most 3,125,000 shares a session" && fits(f), { p1, p2, p3, p4, f });
      const tried = [];
      for (const v of ["4", "21", "", "abc", "4.99"]) { await rate(p, v); tried.push({ v, block: await text(p, "#pf-t-block"), send: await sendable(p), pace: await text(p, "#pf-t-pace") }); }
      ck(`${L}: a rate of 4, 21, 4.99, a word or none cannot be sent: "${tried[0].block}" stands above SEND, which cannot be pressed, and no pace is worked out`, tried.every((t) => t.block === BOTH_6M && t.send === false && t.pace === null), tried);
      await rate(p, "7.5"); await p.waitForTimeout(200); await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector('.pf-ticket-form[data-asked="7203.T"]', { timeout: 15000 }); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p);
      const back = { rate: await p.inputValue("#pf-t-rate"), value: await p.inputValue("#pf-t-value"), pace: await text(p, "#pf-t-pace") };
      ck(`${L}: the rate as typed is kept with the ticket across a reload (${back.rate}% of ${back.value} shares: "${back.pace}")`, back.rate === "7.5" && back.value === "6000000" && back.pace === "sessions to fill at 7.5% of avg daily volume (60d): at least 4 (E) · at most 1,875,000 shares a session", back);
      await rate(p, "12.5"); await shares(p, "100400");
      const can = await sendable(p), block = await text(p, "#pf-t-block");
      await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p);
      const acc = await text(p, "#pf-t-accepted"), keptLine = await text(p, "#pf-t-kept"), store = await kept(p), f2 = await fit(p, "#pf-ticket"), again = await p.inputValue("#pf-t-rate");
      ck(`${L}: sent at 12.5%: "${acc}"; the accepted order says "${keptLine}"; the stand-in store keeps the rate and the average with the order (${store}); nothing filled is said; nothing cut`,
        can === true && block === null && /^Accepted 24 Nov 2026 09:30:\d\d SGT \(10:30:\d\d JST\) · working$/.test(acc ?? "") && keptLine === "at most 12.5% of avg daily volume (60d) a session (25.0m sh over 60 sessions, Yahoo Finance daily bars, unofficial)" && store === "1:7203.T:100400:12.5:25000000/60" && again === "12.5" && fits(f2) && !(await saysFill(p)) && errs.length === 0, { can, block, acc, keptLine, store, f2, errs });
      // (the fix of 30 Nov) the ticket's line of the position says nothing false once an order in the name is accepted
      const pos = await p.evaluate(() => [...document.querySelectorAll("#pf-ticket .m")].map((e) => e.innerText.replace(/\s+/g, " ").trim()).find((t) => /^position:/.test(t)) ?? null);
      ck(`${L}: with the order accepted and working, the ticket's line of the position says only what is known ("${pos}"), not that no order has been placed`, pos === "position: none (nothing fills yet)" && !/no order has been placed/.test((await text(p, "#pf-ticket")) ?? ""), pos);
      await go(p, `portfolio/${ID(1)}/orders`, "#pf-working");
      ck(`${L}: ORDERS lists the order as working, and says no fill`, /7203\.T/.test((await text(p, "#pf-working")) ?? "") && !(await saysFill(p)) && fits(await fit(p, "#pf-orders")), await text(p, "#pf-working"));
      // (the fix of 30 Nov) the order's own page says its rate and the average it was accepted on, as the accepted block did
      await p.click('#pf-working tr[data-order="1"] a, #pf-working a[href$="/orders/1"]'); await p.waitForSelector("#pf-order #pf-o-price", { timeout: 15000 }); await settle(p);
      const oRate = await text(p, "#pf-o-rate"), oOrder = await p.evaluate(() => { const r = document.querySelector("#pf-o-rate"), a = document.querySelector("#pf-o-size"), b = document.querySelector("#pf-o-price"); return !!r && !!a && !!b && a.getBoundingClientRect().bottom <= r.getBoundingClientRect().top + 0.5 && r.getBoundingClientRect().bottom <= b.getBoundingClientRect().top + 0.5; });
      ck(`${L}: the order's own page says its rate and the average it was accepted on, in the accepted block's words ("${oRate}"), between its size and its price; nothing cut; no fill said`, oRate === keptLine && keptLine === "at most 12.5% of avg daily volume (60d) a session (25.0m sh over 60 sessions, Yahoo Finance daily bars, unofficial)" && oOrder && fits(await fit(p, "#pf-order")) && !(await saysFill(p)) && errs.length === 0, { oRate, oOrder, errs });
    } catch (e) { ck(`${L}: the rate and the pace ran to their end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  console.log("\n[3] no average, no order; and a stand-in server of before this step");
  {
    const { ctx, p, errs } = await open(b, { now: TOKYO_OPEN });
    try {
      await ticket(p, 1, "9999.T"); await shares(p, "100");
      const l = await adtv(p), block = await text(p, "#pf-t-block"), send = await sendable(p), pace = await text(p, "#pf-t-pace"), colour = await p.evaluate(() => getComputedStyle(document.querySelector("#pf-t-adtv")).color === getComputedStyle(document.querySelector("#pf-t-print")).color);
      ck(`C1 · a name listed 12 sessions ago: "${block}" above SEND, which cannot be pressed; no pace is worked out; nothing cut`, l?.warn === true && colour === false && block === "No avg daily volume (60d): fewer than 20 sessions (12 of 60 in the feed): no order can be placed in this name" && send === false && pace === null && fits(await fit(p, "#pf-ticket")) && (await kept(p)) === "" && errs.length === 0, { l, block, send, pace });
    } catch (e) { ck("C1: the short history ran to its end", false, String(e).slice(0, 400)); }
    await ctx.close();
  }
  {
    const { ctx, p, errs } = await open(b, { now: TOKYO_OPEN, ls: { om_mock_pf_bars: "fail" } });
    try {
      await ticket(p, 1, "7203.T"); await shares(p, "100");
      const l = await adtv(p), block = await text(p, "#pf-t-block"), send = await sendable(p);
      ck(`C1 · the name's daily bars cannot be read: "${l?.words}"; "${block}" above SEND, which cannot be pressed: no figure is made up`, l?.words === "avg daily volume (60d): – (the name's daily bars could not be read)" && l.warn === true && block === "An order needs the name's avg daily volume (60d): its daily bars could not be read" && send === false && (await text(p, "#pf-t-pace")) === null && fits(await fit(p, "#pf-ticket")) && errs.length === 0, { l, block, send });
    } catch (e) { ck("C1: the unread bars ran to their end", false, String(e).slice(0, 400)); }
    await ctx.close();
  }
  for (const phone of [null, "P2"]) {
    const L = phone ?? "C1", { ctx, p, errs } = await open(b, { now: TOKYO_OPEN, phone, ls: { om_mock_pf_bars: "0" } });
    try {
      await ticket(p, 1, "7203.T"); await shares(p, "1000");
      const l = await adtv(p), hasRate = await p.evaluate(() => !!document.querySelector("#pf-t-rate")), pace = await text(p, "#pf-t-pace"), send = await sendable(p);
      if (phone) await p.locator("#pf-t-send").tap(); else await p.click("#pf-t-send");
      await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p);
      ck(`${L} · a stand-in server of before this step: the ticket says "${l?.words}", offers no rate and no pace, and SEND places as before (${await kept(p)}); nothing cut`, l?.words === NOT_ON_SERVER && /not on the Monitor's server yet/.test(NOT_ON_SERVER) && l.warn === false && hasRate === false && pace === null && send === true && (await kept(p)) === "1:7203.T:1000:no rate:no average" && (await text(p, "#pf-t-kept")) === null && fits(await fit(p, "#pf-ticket")) && errs.length === 0, { l, hasRate, pace, send, kept: await kept(p) });
    } catch (e) { ck(`${L}: the server of before ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  console.log("\n[4] a phone: the same rows; nothing cut, no sideways scroll, the preview line first");
  for (const [phone, wide] of [["P2", false], ["P1", false], ["P1", true]]) {
    const L = `${phone}${wide ? " (a wide font forced)" : ""}`, { ctx, p, errs } = await open(b, { now: TOKYO_OPEN, phone });
    try {
      await ticket(p, 1, "AAPL", wide); await shares(p, "1000");
      const l1 = await adtv(p), f1 = await fit(p, "#pf-ticket");
      await ticket(p, 1, "7203.T", wide); await shares(p, "6000000"); await rate(p, "5");
      const l = await adtv(p), pace = await text(p, "#pf-t-pace"), f = await fit(p, "#pf-ticket");
      const m = await p.evaluate(() => {
        const form = document.querySelector(".pf-ticket-form"), h = () => form.getBoundingClientRect().height, whole = h(), q = (s) => document.querySelector(s), out = {};
        const rows = { adtv: q("#pf-t-adtv"), rate: q("#pf-t-rate").closest(".pf-t-row"), pace: q("#pf-t-pace").closest(".pf-t-lines") };
        for (const [k, e] of Object.entries(rows)) { const was = e.style.display; e.style.display = "none"; out[k] = Math.round(whole - h()); e.style.display = was; }
        const r = q("#pf-t-rate").getBoundingClientRect(), row = rows.rate.getBoundingClientRect(), k = rows.rate.querySelector(".k").getBoundingClientRect(), s = q("#pf-t-send").getBoundingClientRect(), st = q("#pf-t-fill").getBoundingClientRect();
        return { ...out, box: { w: Math.round(r.width), h: Math.round(r.height) }, oneLine: k.top >= row.top - 0.5 && k.bottom <= row.bottom + 0.5 && k.right <= r.left + 0.5, order: rows.adtv.getBoundingClientRect().bottom <= rows.rate.getBoundingClientRect().top && row.bottom <= rows.pace.getBoundingClientRect().top + 0.5 && rows.pace.getBoundingClientRect().bottom <= st.top + 0.5 && st.bottom <= s.top + 0.5, font: parseFloat(getComputedStyle(q("#pf-t-rate")).fontSize) };
      });
      ck(`${L}: "${l?.words}"; the rate's box is ${m.box.w} x ${m.box.h} px beside its label, in 16-px figures (no zoom on focus); "${pace}"; the rows stand in order (the average, the rate, the pace, START, Send); nothing cut, no sideways scroll, the preview line first [px] the average's line adds ${m.adtv} px to the ticket, the rate's row ${m.rate}, the pace's line ${m.pace}`,
        l?.words === LINES[0][2] && l1?.words === LINES[2][2] && pace === "sessions to fill at 5% of avg daily volume (60d): at least 5 (E) · at most 1,250,000 shares a session" && m.box.h >= 44 && m.box.w >= 44 && m.oneLine && m.order && m.font >= 16 && fits(f) && fits(f1) && !(await saysFill(p)) && errs.length === 0, { l, l1, pace, m, f, f1, errs });
      for (const v of ["21"]) { await rate(p, v); }
      const block = await text(p, "#pf-t-block"), send = await sendable(p), fb = await fit(p, "#pf-ticket");
      await rate(p, "20"); await shares(p, "100400");
      await p.locator("#pf-t-send").tap(); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p);
      const keptLine = await text(p, "#pf-t-kept"), f2 = await fit(p, "#pf-ticket");
      ck(`${L}: a rate of 21 cannot be sent ("${block}"); sent at 20% the accepted order says "${keptLine}" (${await kept(p)}); nothing cut`, block === BOTH_6M && send === false && fits(fb) && keptLine === "at most 20% of avg daily volume (60d) a session (25.0m sh over 60 sessions, Yahoo Finance daily bars, unofficial)" && (await kept(p)) === "1:7203.T:100400:20:25000000/60" && fits(f2) && errs.length === 0, { block, send, keptLine, fb, f2, errs });
      // (the fix of 30 Nov) on a phone too: the order's page says the rate, whole in the page's width
      await go(p, `portfolio/${ID(1)}/orders/1`, "#pf-o-price", wide);
      const oRate = await text(p, "#pf-o-rate"), oBox = await p.evaluate(() => { const r = document.querySelector("#pf-o-rate")?.getBoundingClientRect(); return r ? { l: Math.round(r.left), r: Math.round(r.right), w: innerWidth, side: document.documentElement.scrollWidth - innerWidth } : null; });
      ck(`${L}: the order's own page says "${oRate}", inside the screen's width (${oBox?.l}-${oBox?.r} of ${oBox?.w}), no sideways scroll; no fill said`, oRate === keptLine && !!oBox && oBox.l >= 0 && oBox.r <= oBox.w && oBox.side <= 0 && !(await saysFill(p)) && errs.length === 0, { oRate, oBox, errs });
    } catch (e) { ck(`${L}: the phone's ticket ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  console.log("\n[5] a slow source (the ledger's P24b-F2b; om_mock_pf_bars = \"slow\": a name's first read takes 8 s, longer than the ticket's 4 s): the unread line within the wait and SEND places nothing; the next look fills the line in, the entry kept; SEND then places one");
  for (const phone of [null, "P2"]) {
    const L = phone ?? "C1", { ctx, p, errs } = await open(b, { now: TOKYO_OPEN, phone, ls: { om_mock_pf_bars: "slow", om_mock_pf_slow_ms: "8000" } });
    try {
      await p.clock.install({ time: new Date(TOKYO_OPEN) });
      const t0 = Date.now();
      await go(p, `portfolio/${ID(1)}/ticket?s=7203.T&side=buy`, null);
      await p.waitForFunction(() => /could not be read/.test(document.querySelector("#pf-t-adtv")?.textContent ?? ""), null, { timeout: 15000 });
      const waited = Date.now() - t0;
      await shares(p, "100400"); await p.focus("#pf-t-value");
      const count = () => p.evaluate((id) => ((JSON.parse(localStorage.getItem("om_mock_pf") ?? "null")?.books ?? []).find((x) => x.id === id)?.orders ?? []).length, ID(1));
      const first = { line: await adtv(p), block: await text(p, "#pf-t-block"), send: await sendable(p), print: await text(p, "#pf-t-print"), qty: await text(p, "#pf-t-qty") }, n0 = await count();
      await p.keyboard.press("Enter"); await p.click("#pf-t-send", { force: true, timeout: 2000 }).catch(() => undefined); await settle(p, 600);
      const placed0 = (await count()) - n0;
      await p.focus("#pf-t-value");
      ck(`${L}: the ticket answers within its wait (${waited} ms of the page's run) with the print and the size whole ("${first.qty}") and the line "${first.line?.words}"; "${first.block}" stands above SEND, which cannot be pressed; a forced press and Enter place nothing (${placed0})`,
        waited < 8000 && first.line?.words === "avg daily volume (60d): – (the name's daily bars could not be read)" && first.line.warn === true && /^last /.test(first.print ?? "") && /→ Buy 100,400 shares/.test(first.qty ?? "") && first.block === "An order needs the name's avg daily volume (60d): its daily bars could not be read" && first.send === false && placed0 === 0 && !(await saysFill(p)), { waited, first, placed0 });
      // the next look: the ticket asks again each minute; the page's clock moves 61 s, and the read, in by then, is kept for it
      await p.clock.runFor(61000); await settle(p, 600);
      const next = { line: await adtv(p), value: await p.inputValue("#pf-t-value"), rate: await p.inputValue("#pf-t-rate").catch(() => null), focus: await p.evaluate(() => document.activeElement?.id ?? null), pace: await text(p, "#pf-t-pace"), send: await sendable(p), block: await text(p, "#pf-t-block") };
      ck(`${L}: the next look fills the line in ("${next.line?.words}") and keeps what was typed (${next.value} shares at ${next.rate}%, the focus in the size's box: ${next.focus}); "${next.pace}"; SEND can be pressed`,
        next.line?.words === LINES[0][2] && next.line.warn === false && next.value === "100400" && next.rate === "20" && next.focus === "pf-t-value" && next.pace === "sessions to fill at 20% of avg daily volume (60d): at least 1 (E) · at most 5,000,000 shares a session" && next.send === true && next.block === null, next);
      if (phone) await p.locator("#pf-t-send").tap(); else await p.click("#pf-t-send");
      await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p);
      const n1 = await count(), list = await kept(p), f = await fit(p, "#pf-ticket");
      ck(`${L}: SEND then places one order, on the figure of the read (${list}); nothing cut; no fill said`, n1 - n0 === 1 && /^1:7203\.T:100400:20:/.test(String(list)) && fits(f) && !(await saysFill(p)) && errs.length === 0, { n0, n1, list, f, errs });
    } catch (e) { ck(`${L}: the slow source ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
