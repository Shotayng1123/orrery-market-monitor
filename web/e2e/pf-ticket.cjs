// The paper book's order ticket (P-2.1, 23 Nov 2026), on the local copy (5179) with the stand-in preview account
// (om_paper = "preview"). The ticket sizes an order; its SEND, which places one, is pf-orders.cjs's (P-2.2), and nothing
// here presses it. Nothing here reads the machine's clock: every
// page sets `om_mock_now`. A computer is 1440x900 (C1) and at XL text (C3); a phone an iPhone 13 (P2) and an SE (P1);
// what must have room is measured in the machine's fonts and once with a wide font forced.
//   [1] a computer: BUY / SELL on the book's strip opens the ticket at the right of Overview, under the preview line;
//       a Tokyo name by shares (1,050 → 1,000, 50 not placed) and by % of capital, with the price, its time, age and
//       source; the sides a book with no position allows; the line under the ticket (since P-2.2: nothing fills yet)
//   [2] a US name by an amount (USD 1,000,000 at 187.30 → 5,339 shares, USD 5.30 not placed); a share count that is
//       not whole refused in words (10.5, 0.5), 10 sized; a print too old to size an amount on (shares still size,
//       with no money beside them); a future refused in words; a server of before
//   [3] a phone: Buy / Sell in the book's head (44 px), the ticket as a page of the book, the preview line first, 16-px
//       inputs and 44-px taps, nothing cut and no sideways scroll, on a weekend's dated print, once with a wide font
//   [4] the way a figure is sized is the way the menu shows (N1-1 of the night review of 23 Nov 2026: on the yen book,
//       after "Amount in USD" for NVDA, a Tokyo name showed "% of capital" and sized "2" as JPY 2): a computer and a phone
//   [5] a computer, the page scrolled: the ticket stays under the header, its head, ✕, NAME and LOOK UP in view and
//       taking the click (L2-1 of the same review: it slid under the sticky header), at 1440x900 and 1280x720, and at XL;
//       since P-2.2 (the ticket is taller by SEND) also at the page's very end, where the book's own end lifted a
//       ticket as tall as its room: it is held to the room it has there and scrolls inside
//   [6] the ceiling on an order's size (P-2.5 F3, PM A's A5): an order far too large for the book or for the name's
//       volume: A5's sentences in the block above SEND, which cannot be pressed; Enter, a forced press and a press with
//       the lock taken off place nothing; one within the limits draws no block; a computer at 1440x900 and 1280x720,
//       AUTO to XL, and a phone; a stand-in server of before (no limits in its answer) draws no block
//   [7] P-2.5 gamma's second fix round, the designer's D7, D8 and D9: the figure after the order rounded down at the
//       fewest decimals that read above the limit (531,000 sh: 10.01%), or "more than" the limit (530,300 sh, G-vp's
//       edge case, is 10.00004%); a typed share count above 9,007,199,254,740,991 is "Not a size" alone, with no size
//       drawn, in Tokyo and New York; 1.5 keeps size.ts's words; with the rate outside 5 to 20 the block says the
//       ceiling's sentences and then the rate's, the ceiling's alone at 12.5, the rate's alone at 100 shares; a computer
//       and a phone; and D16's computer case (D15's "in one view", D/p25-rulings3.md): at 1280x720, text XL, and
//       1440x900, AUTO, the three sentences' block and SEND ORDER whole together in the drawer's box, by its own scroll
// Run from web/:  node e2e/run.cjs pf-ticket   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2000)}`); };
const TOKYO_OPEN = "2026-11-24T01:30:00Z";   // Tue 24 Nov 2026, 10:30 JST (Tokyo open), 20:30 ET Monday (New York shut)
const SATURDAY = "2026-11-21T03:00:00Z";     // Sat 21 Nov 2026, 11:00 SGT: Friday's prints
const WIDE = "*{font-family:monospace!important}";
const PHONES = { P1: "iPhone SE (3rd gen)", P2: "iPhone 13" };
const ID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const words = fs.readFileSync(path.join(__dirname, "..", "src", "lib", "pf", "words.ts"), "utf8");
const word = (name) => { const m = new RegExp(`export const ${name} = "((?:[^"\\\\]|\\\\.)*)";`).exec(words); if (!m) throw new Error(`${name} not found in words.ts`); return JSON.parse(`"${m[1]}"`); };
const NOTE = word("SEND_NOTE"), NOT_ON_SERVER = word("TICKET_NOT_ON_SERVER");

async function open(b, { phone = null, ls = {}, now = TOKYO_OPEN, size = null, view = [1440, 900] } = {}) {
  const dev = phone ? devices[PHONES[phone]] : null;
  const ctx = await b.newContext(dev ? { ...dev, deviceScaleFactor: 1 } : { viewport: { width: view[0], height: view[1] }, deviceScaleFactor: 1 });
  await ctx.addInitScript(([at, more, sz]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "preview"); if (sz) localStorage.setItem("om_prefs", JSON.stringify({ size: sz, compact: false, v: 2 })); for (const [k, v] of Object.entries(more)) localStorage.setItem(k, v); } catch {} }, [now, ls, size]);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  return { ctx, p, errs };
}
const settle = async (p, ms = 250) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(ms); };
const go = async (p, hash, sel, wide = false) => { await p.goto(MOCK + "#" + hash, { waitUntil: "networkidle" }); if (sel) await p.waitForSelector(sel, { timeout: 15000 }); await p.addStyleTag({ content: "#mockbar{display:none!important}" + (wide ? WIDE : "") }); await settle(p); };
// a name looked up: the ticket marks the answer it shows with the symbol it is for (a failed read shows its words)
const look = async (p, sym, failing = false) => { await p.fill("#pf-t-symbol", sym); await p.press("#pf-t-symbol", "Enter"); await p.waitForSelector(failing ? "#pf-t-error" : `.pf-ticket-form[data-asked="${sym}"]`, { timeout: 15000 }); await settle(p, 150); };
const size = async (p, by, v) => { await p.selectOption("#pf-t-by", by); await p.fill("#pf-t-value", v); await settle(p, 120); };
const text = (p, sel) => p.evaluate((s) => document.querySelector(s)?.innerText.replace(/\s+/g, " ").trim() ?? null, sel);
// what is drawn of the ticket: cut text, sideways scroll, and the preview line first in the grid
const fit = (p) => p.evaluate(() => {
  const t = document.querySelector("#pf-ticket"), grid = document.querySelector("#grid"), pv = document.querySelector("#pf-preview");
  const cut = [...(t?.querySelectorAll(".pf-t-lines div, .pf-t-row .k, .pf-t-sides button, #pf-t-note, .pf-err, h2, .phead") ?? [])].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 40));
  const R = t?.getBoundingClientRect();
  return { cut, sideways: document.documentElement.scrollWidth - innerWidth, first: !!pv && grid.firstElementChild === pv, inside: !!R && R.left >= -0.5 && R.right <= innerWidth + 0.5 };
});

(async () => {
  const b = await chromium.launch();

  console.log("\n[1] a computer: the ticket beside Overview, a Tokyo name by shares and by % of capital");
  for (const sz of [null, "XL"]) {
    const { ctx, p, errs } = await open(b, { size: sz });
    await go(p, `portfolio/${ID(1)}`, "#pf-overview");
    const btn = await p.evaluate(() => { const a = document.querySelector("#pf-strip #pf-buysell"); return a ? { text: a.textContent, href: a.getAttribute("href") } : null; });
    await p.click("#pf-buysell"); await p.waitForSelector("#pf-ticket", { timeout: 15000 }); await settle(p);
    const place = await p.evaluate(() => { const e = document.querySelector("#pf-ticket"), t = e.getBoundingClientRect(), o = document.querySelector("#pf-overview").getBoundingClientRect(); return { w: e.offsetWidth, right: t.left >= o.right - 0.5, top: Math.round(t.top - o.top) }; });
    ck(`${sz ?? "C1"}: BUY / SELL on the strip (${btn?.href}) opens the ticket at the right of Overview (${place.w} CSS px wide, the page's own scale aside), under the preview line`, !!btn && /^BUY \/ SELL$/.test(btn.text) && btn.href === `#portfolio/${ID(1)}/ticket` && place.right && place.w === 460 && (await fit(p)).first, { btn, place });
    await look(p, "7203.T");
    const nameLine = await text(p, "#pf-t-name"), sides = await p.evaluate(() => [...document.querySelectorAll("#pf-t-sides button")].map((x) => `${x.dataset.side}:${x.disabled ? "off" : "on"}`).join(","));
    ck(`${sz ?? "C1"}: 7203.T: its name, venue and lot, the last print with its time in SGT, its age and its source ("${nameLine}"); a book with no position may Buy or Short, not Sell or Cover (${sides})`, /Toyota Motor · Tokyo · open · lot 100 shares/.test(nameLine) && /last 2,987\.0 JPY · 24 Nov 09:09 SGT · 21 min old · Yahoo Finance, unofficial/.test(nameLine) && /position: none/.test(nameLine) && sides === "buy:on,sell:off,short:on,cover:off", { nameLine, sides });
    await size(p, "shares", "1,050");
    const q1 = await text(p, "#pf-t-qty"), l1 = await text(p, "#pf-t-left");
    ck(`${sz ?? "C1"}: 1,050 shares are "${q1}", "${l1}"`, q1 === "→ Buy 1,000 shares (100-share lots)" && /^50 shares not placed · JPY 2,987,000 at 2,987\.0$/.test(l1), { q1, l1 });
    await size(p, "pct", "2");
    const conv = await text(p, "#pf-t-conv"), q2 = await text(p, "#pf-t-qty"), l2 = await text(p, "#pf-t-left"), note = await text(p, "#pf-t-note");
    // the stand-in USD/JPY is 158.4: USD 2,000,000 = JPY 316,800,000; ÷ (2,987 × 100) = 1,060.6 lots → 106,000 shares; JPY 178,000 left
    ck(`${sz ?? "C1"}: 2% of the book's USD 100m capital: "${conv}" → "${q2}", "${l2}"; and "${note}"`, /^= USD 2,000,000 = JPY 316,800,000 at USD\/JPY 158\.400 \(24 Nov 09:29 SGT · Yahoo Finance, unofficial\)$/.test(conv) && q2 === "→ Buy 106,000 shares (100-share lots)" && /^JPY 178,000 not placed/.test(l2) && note === NOTE, { conv, q2, l2, note });
    const f = await fit(p);
    ck(`${sz ?? "C1"}: nothing of the ticket is cut, no sideways scroll (${f.sideways}), and the page asked to place nothing: no order, no write`, f.cut.length === 0 && f.sideways <= 0 && f.inside && errs.length === 0, { f, errs });
    if (!sz) {
      await size(p, "base", "1.5m");
      const am = await text(p, "#pf-t-conv");
      ck(`an amount typed as the creation form takes one ("1.5m"): "${am}"`, /^= USD 1,500,000 = JPY 237,600,000 at USD\/JPY 158\.400/.test(am ?? ""), am);
      await p.click("#pf-t-close"); await p.waitForSelector("#pf-overview"); await settle(p);
      const shut = (await p.evaluate(() => [location.hash, !!document.querySelector("#pf-ticket")])).join();
      await p.click("#pf-buysell"); await p.waitForSelector("#pf-ticket"); await p.focus("#pf-t-symbol"); await p.keyboard.press("Escape"); await p.waitForSelector("#pf-overview"); await settle(p);
      const esc = (await p.evaluate(() => [location.hash, !!document.querySelector("#pf-ticket")])).join();
      ck("✕ closes the ticket, and so does Esc; Overview stays", shut === `#portfolio/${ID(1)},false` && esc === shut, { shut, esc });
    }
    await ctx.close();
  }

  console.log("\n[2] a US name by an amount; a print too old; a future; a server of before the ticket");
  {
    const { ctx, p, errs } = await open(b);
    await go(p, `portfolio/${ID(1)}/ticket?s=NVDA&side=buy`, "#pf-ticket");
    await p.waitForSelector("#pf-t-name", { timeout: 15000 }); await settle(p);
    await size(p, "base", "1000000");
    const q = await text(p, "#pf-t-qty"), l = await text(p, "#pf-t-left"), pr = await text(p, "#pf-t-print"), nm = await text(p, "#pf-t-name");
    ck(`NVDA, filled in from the address: USD 1,000,000 at 187.30 is "${q}", "${l}" (the print: "${pr}", New York's Monday close; "${nm}")`, /NVIDIA · New York · closed · lot 1 share/.test(nm ?? "") && q === "→ Buy 5,339 shares" && l === "USD 5.30 not placed · USD 999,994.70 at 187.30" && /^last 187\.30 USD · 24 Nov 05:00 SGT · 4 h 30 min old · Yahoo Finance, unofficial$/.test(pr), { q, l, pr, nm });
    // P21-1 (the check of P-2.1): "10.5" read "→ Buy 10 shares · 1 shares not placed"; a share is not split, so a count
    // that is not whole is refused in words, with no size and no part not placed beside it
    await size(p, "shares", "10.5"); const f1 = await text(p, "#pf-t-why"), f1sized = !!(await p.$("#pf-t-qty")) || !!(await p.$("#pf-t-left"));
    await size(p, "shares", "0.5"); const f2 = await text(p, "#pf-t-why");
    await size(p, "shares", "10"); const q10 = await text(p, "#pf-t-qty"), l10 = await text(p, "#pf-t-left");
    ck(`a share count that is not whole is refused in words ("${f1}"; 0.5: "${f2}"), with no size and no part not placed beside it; 10 shares are "${q10}", "${l10}"`, f1 === "Shares are whole numbers: 10.5 is not one." && !f1sized && f2 === "Shares are whole numbers: 0.5 is not one." && q10 === "→ Buy 10 shares" && l10 === "0 shares not placed · USD 1,873 at 187.30", { f1, f1sized, f2, q10, l10 });
    // a read that fails for the next name leaves nothing of the last one's size on screen
    await p.evaluate(() => localStorage.setItem("om_mock_pf_ticket", "0"));
    await look(p, "AAPL", true);
    const failed = await text(p, "#pf-t-error"), stale = await p.$("#pf-t-qty");
    ck(`a read that fails for the next name (AAPL: "${failed}") leaves nothing of NVDA's size on screen`, !!failed && !stale, { failed, stale: !!stale });
    await p.evaluate(() => localStorage.removeItem("om_mock_pf_ticket"));
    await look(p, "9984.T");
    const old = await text(p, "#pf-t-old");
    await size(p, "pct", "1"); const why = await text(p, "#pf-t-why");
    await size(p, "shares", "1050"); const q3 = await text(p, "#pf-t-qty"), l3 = await text(p, "#pf-t-left");
    ck(`a stopped feed's print says it is too old ("${old}"); an amount is not sized on it ("${why}"); shares still are ("${q3}", "${l3}")`, /^Too old to size on: Tokyo is open and its last print is \d+ days old/.test(old ?? "") && /^No price to size an amount on/.test(why ?? "") && q3 === "→ Buy 1,000 shares (100-share lots)" && /^50 shares not placed · value: –/.test(l3), { old, why, q3, l3 });
    await look(p, "ESZ26.CME");
    const fut = await text(p, "#pf-t-refusal");
    ck(`a future is refused in words ("${fut}"), with nothing sized`, /is a future\. Only stocks and ETFs listed in New York or Tokyo can be sized for now/.test(fut ?? "") && !(await p.$("#pf-t-qty")) && errs.length === 0, { fut, errs });
    await ctx.close();
    const o = await open(b, { ls: { om_mock_pf_ticket: "0" } });
    await go(o.p, `portfolio/${ID(1)}/ticket?s=7203.T`, "#pf-t-error");
    const e = await text(o.p, "#pf-t-error");
    ck(`a server of before the ticket (no pf_ticket): "${e}", and the book's Overview stays`, e === NOT_ON_SERVER && !!(await o.p.$("#pf-overview")) && o.errs.length === 0, { e, errs: o.errs });
    await o.ctx.close();
  }

  console.log("\n[3] a phone: Buy / Sell in the book's head, the ticket as a page of the book");
  for (const [ph, wide, now] of [["P2", false, TOKYO_OPEN], ["P1", false, SATURDAY], ["P1", true, SATURDAY]]) {
    const { ctx, p, errs } = await open(b, { phone: ph, now });
    await go(p, `portfolio/${ID(1)}`, "#pf-overview", wide);
    const bs = await p.evaluate(() => { const a = document.querySelector("#pf-buysell"); const r = a?.getBoundingClientRect(); return a ? { h: Math.round(r.height), text: a.textContent } : null; });
    await p.click("#pf-buysell"); await p.waitForSelector("#pf-ticket", { timeout: 15000 }); if (wide) await p.addStyleTag({ content: WIDE }); await settle(p);
    await look(p, "7203.T"); await size(p, "shares", "1050");
    const m = await p.evaluate(() => {
      const px = (s) => parseFloat(getComputedStyle(document.querySelector(s)).fontSize), h = (s) => Math.min(...[...document.querySelectorAll(s)].map((e) => e.getBoundingClientRect().height));
      return { input: px("#pf-t-symbol"), value: px("#pf-t-value"), by: px("#pf-t-by"), sides: Math.round(h("#pf-t-sides button")), look: Math.round(h("#pf-t-look")), overview: !!document.querySelector("#pf-overview"), lit: document.querySelectorAll(".pfp-views a.on").length };
    });
    const f = await fit(p), pr = await text(p, "#pf-t-print"), q = await text(p, "#pf-t-qty");
    const label = `${ph}${wide ? " (wide font)" : ""}${now === SATURDAY ? ", Saturday" : ""}`;
    ck(`${label}: Buy / Sell in the book's head is ${bs?.h} px tall; the ticket takes Overview's place under the preview line, neither of the book's two views lit; inputs at 16 px, the sides ${m.sides} px and Look up ${m.look} px tall`, !!bs && bs.h >= 44 && bs.text === "Buy / Sell" && !m.overview && m.lit === 0 && f.first && m.input === 16 && m.value === 16 && m.by === 16 && m.sides >= 44 && m.look >= 44, { bs, m, f });
    ck(`${label}: the print ("${pr}") and the size ("${q}") whole: nothing cut, no sideways scroll (${f.sideways})`, (now === SATURDAY ? /^last 2,987\.0 JPY · 20 Nov 14:30 SGT · 20 h 30 min old · Yahoo Finance, unofficial$/ : /21 min old/).test(pr ?? "") && q === "→ Buy 1,000 shares (100-share lots)" && f.cut.length === 0 && f.sideways <= 0 && f.inside && errs.length === 0, { pr, q, f, errs });
    await ctx.close();
  }

  console.log("\n[4] the way a figure is sized is the way the menu shows: the yen book, NVDA by an amount in dollars, then a Tokyo name");
  // the stand-in yen book (ID 2) has a capital of JPY 10bn: 2% is JPY 200,000,000, which at 2,987.0 a share in lots of
  // 100 is 669 lots, 66,900 shares; read as yen ("2"), it would be no share at all
  const menu = (p) => p.evaluate(() => { const s = document.querySelector("#pf-t-by"), t = (q) => document.querySelector(q)?.innerText.replace(/\s+/g, " ").trim() ?? null;
    return { value: s.value, shown: s.options[s.selectedIndex]?.textContent ?? null, ways: [...s.options].map((o) => o.value).join(), unit: document.querySelector(".pf-t-size .u")?.textContent ?? null, conv: t("#pf-t-conv"), qty: t("#pf-t-qty"), why: t("#pf-t-why") }; });
  for (const ph of [null, "P2"]) {
    const { ctx, p, errs } = await open(b, { phone: ph });
    const label = ph ? "P2" : "C1";
    await go(p, `portfolio/${ID(2)}/ticket?s=NVDA&side=buy`, "#pf-ticket");
    await p.waitForSelector(`.pf-ticket-form[data-asked="NVDA"]`, { timeout: 15000 }); await settle(p);
    await size(p, "local", "1000"); const usd = await menu(p);
    await look(p, "7203.T"); await p.fill("#pf-t-value", "2"); await settle(p, 150); const jp = await menu(p);
    ck(`${label}: NVDA by "Amount in USD" 1000 is "${usd.qty}"; then 7203.T, whose currency is the book's, offers no amount in dollars (${jp.ways}): the menu shows "${jp.shown}" and "2" is sized as that: "${jp.conv}" → "${jp.qty}", the unit "${jp.unit}"`,
      usd.shown === "Amount in USD" && usd.unit === "USD" && usd.qty === "→ Buy 5 shares" && jp.ways === "pct,bps,base,shares" && jp.value === "pct" && jp.shown === "% of capital" && jp.unit === "%" && /^= JPY 200,000,000$/.test(jp.conv ?? "") && jp.qty === "→ Buy 66,900 shares (100-share lots)", { usd, jp });
    // back to a name that offers the dollar amount again: the menu keeps the way it last showed, and sizes by it
    await look(p, "NVDA"); const back = await menu(p);
    ck(`${label}: NVDA again: the menu keeps "${back.shown}" (it showed that last) and sizes "2" by it: "${back.conv}" → "${back.qty}"`, back.value === "pct" && back.shown === "% of capital" && back.unit === "%" && /^= JPY 200,000,000 = USD 1,262,626\.26 at USD\/JPY 158\.400/.test(back.conv ?? "") && /^→ Buy [1-9][\d,]* shares$/.test(back.qty ?? "") && errs.length === 0, { back, errs });
    await ctx.close();
  }

  console.log("\n[5] a computer, the page scrolled: the ticket under the header, its head, ✕, NAME and LOOK UP in view");
  // what stands at the ticket's head when the page has scrolled half-way and to its end: each part below the header's
  // foot, and the part itself takes a click at its middle (not the header)
  const underHeader = (p, where) => p.evaluate(async (where) => {
    document.querySelector("#pf-ticket").scrollTop = 0;   // the ticket's own scroll at its top, whatever was looked at inside it before
    const s = document.scrollingElement; s.scrollTop = where === "end" ? s.scrollHeight : where === "middle" ? Math.round((s.scrollHeight - innerHeight) / 2) : 0;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const bar = document.querySelector("#topbar").getBoundingClientRect().bottom, t = document.querySelector("#pf-ticket").getBoundingClientRect();
    const part = (sel) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { top: Math.round(r.top * 10) / 10, takes: !!hit && e.contains(hit) }; };
    const parts = { head: part("#pf-ticket .phead"), close: part("#pf-t-close"), name: part("#pf-t-symbol"), look: part("#pf-t-look") };
    const note = document.querySelector("#pf-t-note").getBoundingClientRect(), inner = document.querySelector("#pf-ticket");
    return { where, scrolled: Math.round(s.scrollTop), of: s.scrollHeight - innerHeight, bar: Math.round(bar * 10) / 10, top: Math.round(t.top * 10) / 10, bottom: Math.round(t.bottom * 10) / 10, window: innerHeight, parts,
      ok: t.top >= bar - 0.5 && Object.values(parts).every((x) => x.top >= bar - 0.5 && x.takes), foot: t.bottom <= innerHeight + 0.5, noteIn: note.bottom <= t.bottom + 0.5, inside: inner.scrollHeight > inner.clientHeight + 0.5 };
  }, where);
  for (const [w, h, sz] of [[1440, 900, null], [1280, 720, null], [1440, 900, "XL"], [1280, 720, "XL"]]) {
    const { ctx, p, errs } = await open(b, { view: [w, h], size: sz });
    await go(p, `portfolio/${ID(1)}`, "#pf-overview");
    await p.click("#pf-buysell"); await p.waitForSelector("#pf-ticket", { timeout: 15000 }); await settle(p);
    // 2% of capital: the ticket at its tallest here, with the size in dollars, in yen and its rate under the box
    await look(p, "7203.T"); await size(p, "pct", "2");
    const at = [await underHeader(p, "middle"), await underHeader(p, "end")];
    // where the ticket is taller than the room it has (the window's under the header at 1280x720 XL; at the page's very
    // end, the room the book's own end leaves), it is held to that room and scrolls inside: its head stays in view and
    // its foot in the window, and its last line comes into view by scrolling it. 1050% of capital: the longest figures
    const lastLine = async () => { await p.evaluate(() => { const t = document.querySelector("#pf-ticket"); t.scrollTop = t.scrollHeight; }); await settle(p, 100);
      return p.evaluate(() => { const t = document.querySelector("#pf-ticket").getBoundingClientRect(), n = document.querySelector("#pf-t-note").getBoundingClientRect(); return n.top >= t.top - 0.5 && n.bottom <= t.bottom + 0.5 && n.bottom <= innerHeight + 0.5; }); };
    const endNote = at[1].inside ? await lastLine() : at[1].noteIn;
    if (h === 720 && sz === "XL") {
      await p.fill("#pf-t-value", "1050"); await settle(p, 150);
      const m = await underHeader(p, "middle"), note = await lastLine();
      ck(`${w}x${h}, text ${sz}: half-way (${m.scrolled} of ${m.of}) the ticket stands under the header (its top ${m.top}, the header's foot ${m.bar}), head, ✕, NAME and LOOK UP in view, its foot inside the window (${m.bottom} of ${m.window}); it scrolls inside itself and its last line comes into view; at the page's very end too it stands under the header (its top ${at[1].top}), its foot in the window`, m.scrolled > 0 && m.ok && m.foot && m.inside && note && at[1].ok && at[1].foot && endNote && errs.length === 0, { m, note, end: at[1], endNote, errs });
    } else {
      // Since P-2.4a the ticket has three more rows (the average's line, the rate, the pace). At text XL in a 1440x900
      // window it is then taller than the room under the header and scrolls inside itself, as at 1280x720 (the designer's
      // PF-5: "its inside scrolls; an inner scroll is accepted in a drawer"): its head stays in view, its foot in the
      // window, and its last line comes into view by scrolling it. At the text size a page opens with it is whole in the
      // window, as before.
      const midNote = at[0].inside ? (await underHeader(p, "middle"), await lastLine()) : at[0].noteIn;
      ck(`${w}x${h}${sz ? `, text ${sz}` : ""}: scrolled half-way (${at[0].scrolled} of ${at[0].of}) and to the end, the ticket stands under the header (its top ${at[0].top} and ${at[1].top}, the header's foot ${at[0].bar}); its head, ✕, NAME and LOOK UP in view and taking the click; half-way ${at[0].inside ? `the ticket is held to the window (its foot ${at[0].bottom} of ${at[0].window}) and its last line comes into view once it is scrolled inside` : "the whole ticket is inside the window, nothing of it scrolled away inside"}; at the very end its foot is in the window and its last line in view${at[1].inside ? " once it is scrolled inside (the book's end leaves it less room there)" : ""}`,
        at.every((x) => x.scrolled > 0 && x.ok && x.foot) && midNote && (sz === "XL" || !at[0].inside) && endNote && errs.length === 0, { at, midNote, endNote, errs });
    }
    await ctx.close();
  }

  console.log("\n[6] the ceiling on an order's size (PM A's A5): the block's sentences above SEND, which cannot be pressed, and nothing overrides it");
  {
    const ONE = /^One name, long: limit 10\.0% of capital \(USD [\d,.]+m\); after this order [\d,.]+% \(USD [\d,.]+m\)\.$/;
    const BOTH = /^One name, long: limit 10\.0% of capital \(USD [\d,.]+m\); after this order [\d,.]+% \(USD [\d,.]+m\)\. Days to exit a long at 20% of avg daily volume \(60d\): limit 5 sessions; after this order 6\.0 \(30,000,000 sh against an average of 25\.0m sh\)\.$/;
    const orders = (p) => p.evaluate((id) => ((JSON.parse(localStorage.getItem("om_mock_pf") ?? "null")?.books ?? []).find((x) => x.id === id)?.orders ?? []).length, ID(1));
    const state = (p) => p.evaluate(() => { const blk = document.getElementById("pf-t-block"), s = document.getElementById("pf-t-send"); return { block: blk?.innerText.replace(/\s+/g, " ").trim() ?? null, send: s ? !s.disabled : null, above: !!blk && !!s && blk.getBoundingClientRect().bottom <= s.getBoundingClientRect().top + 0.5 }; });
    const cases = [...[[1440, 900], [1280, 720]].flatMap((v) => [null, "S", "M", "L", "XL"].map((sz) => ({ view: v, size: sz, phone: null }))), { phone: "P2" }, { phone: "P1" }];
    for (const c of cases) {
      const L = c.phone ?? `${c.view[0]}x${c.view[1]} ${c.size ?? "AUTO"}`, { ctx, p, errs } = await open(b, { phone: c.phone, size: c.size ?? null, view: c.view ?? [1440, 900] });
      try {
        await go(p, `portfolio/${ID(1)}/ticket?s=7203.T&side=buy`, '.pf-ticket-form[data-asked="7203.T"]');
        await size(p, "shares", "100"); const fine = await state(p);
        await size(p, "shares", "3000000"); const one = await state(p);
        await size(p, "shares", "30000000"); const both = await state(p), n0 = await orders(p), f = await fit(p);
        await p.focus("#pf-t-value"); await p.keyboard.press("Enter");
        await p.click("#pf-t-send", { force: true, timeout: 2000 }).catch(() => undefined);
        await p.evaluate(() => { const s = document.getElementById("pf-t-send"); if (s) { s.disabled = false; s.removeAttribute("disabled"); s.click(); } });
        await settle(p, 800);
        const n1 = await orders(p), done = await p.evaluate(() => !!document.getElementById("pf-t-done"));
        ck(`${L}: 100 shares draw no block and SEND can be pressed; 3,000,000 shares: "${one.block}"; 30,000,000: both of A5's sentences ("${(both.block ?? "").slice(0, 50)}… ${(both.block ?? "").slice(-60)}") above SEND, which cannot be pressed; Enter, a forced press and a press with the lock taken off place nothing (${n1 - n0}); nothing cut`,
          fine.block === null && fine.send === true && ONE.test(one.block ?? "") && one.send === false && one.above && BOTH.test(both.block ?? "") && both.send === false && both.above && n1 === n0 && !done && f.cut.length === 0 && f.sideways <= 0 && errs.length === 0, { fine, one, both, n0, n1, done, f, errs });
      } catch (e) { ck(`${L}: the ceiling ran to its end`, false, String(e).slice(0, 400)); }
      await ctx.close();
    }
    // a stand-in server of before (no limits in its answer): no block is drawn; the server's own 400 then says why
    const { ctx, p, errs } = await open(b, { ls: { om_mock_pf_checks: "0" } });
    try {
      await go(p, `portfolio/${ID(1)}/ticket?s=7203.T&side=buy`, '.pf-ticket-form[data-asked="7203.T"]');
      await size(p, "shares", "30000000"); const st = await state(p), n0 = await orders(p);
      await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-msg", { timeout: 15000 }); await settle(p);
      const msg = await text(p, "#pf-t-msg"), n1 = await orders(p);
      ck(`a page whose server's answer carries no limits (a server of before) draws no block and lets SEND be pressed (${st.send}); a server that holds the ceiling then refuses it, in its words ("${(msg ?? "").slice(0, 70)}…"), and nothing is placed (${n1 - n0})`,
        st.block === null && st.send === true && /^Not sent: One name, long: limit 10\.0% of capital/.test(msg ?? "") && /Nothing was placed\.$/.test(msg ?? "") && n1 === n0 && errs.length === 0, { st, msg, n0, n1, errs });
    } catch (e) { ck("the server of before ran to its end", false, String(e).slice(0, 400)); }
    await ctx.close();
    // a buy against a larger working short (A5, points 1 and 4; P-2.5 gamma's fix round, the pages verifier's B-1): the
    // working short is a short of 100 placed here, then made 3,000,000 in the stand-in's list (what the server of before
    // the ceiling accepts). A buy of 100 brings the position nearer zero: no block, SEND can be pressed and places it
    {
      const { ctx, p, errs } = await open(b);
      try {
        await go(p, `portfolio/${ID(1)}/ticket?s=7203.T&side=short`, '.pf-ticket-form[data-asked="7203.T"]');
        await size(p, "shares", "100"); await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-done", { timeout: 15000 });
        await p.evaluate((id) => { const s = JSON.parse(localStorage.getItem("om_mock_pf")); const o = s.books.find((x) => x.id === id).orders.find((x) => x.side === "short"); o.qty = 3000000; localStorage.setItem("om_mock_pf", JSON.stringify(s)); }, ID(1));
        await go(p, `portfolio/${ID(1)}/ticket?s=7203.T&side=buy`, '.pf-ticket-form[data-asked="7203.T"]');
        await size(p, "shares", "100"); const small = await state(p);
        await size(p, "shares", "2000000"); const mid = await state(p), n0 = await orders(p);
        await size(p, "shares", "100"); await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); const n1 = await orders(p);
        ck(`with a working short of 3,000,000 sh of 7203.T, a buy of 100 sh draws no block (${JSON.stringify(small.block)}) and SEND can be pressed (${small.send}); a buy of 2,000,000 neither (${JSON.stringify(mid.block)}, ${mid.send}); SEND places the buy of 100 (${n1 - n0})`,
          small.block === null && small.send === true && mid.block === null && mid.send === true && n1 === n0 + 1 && errs.length === 0, { small, mid, n0, n1, errs });
      } catch (e) { ck("a buy against a larger working short ran to its end", false, String(e).slice(0, 400)); }
      await ctx.close();
    }
  }

  console.log("\n[7] the designer's D7 (the figure after the order), D8 (\"Not a size\") and D9 (every block that holds, the size's first): a computer and a phone");
  {
    const NOT_A_SIZE = "Not a size: an order holds a whole number of shares up to 9,007,199,254,740,991, the most the Monitor keeps exactly.";
    const RATE = "The participation rate is from 5% to 20% of avg daily volume (60d) a session.";
    const CEIL = "One name, long: limit 10.0% of capital (USD 10.0m); after this order 565.7% (USD 565.7m). Days to exit a long at 20% of avg daily volume (60d): limit 5 sessions; after this order 6.0 (30,000,000 sh against an average of 25.0m sh).";
    const st = (p) => p.evaluate(() => { const blk = document.getElementById("pf-t-block"), s = document.getElementById("pf-t-send"); return { block: blk?.innerText.replace(/\s+/g, " ").trim() ?? null, send: s ? !s.disabled : null, result: !!document.getElementById("pf-t-result"), why: document.getElementById("pf-t-why")?.innerText.trim() ?? null, above: !!blk && !!s && blk.getBoundingClientRect().bottom <= s.getBoundingClientRect().top + 0.5 }; });
    for (const c of [{ L: "1440x900 AUTO", phone: null }, { L: "P2", phone: "P2" }]) {
      const { ctx, p, errs } = await open(b, { phone: c.phone });
      try {
        await go(p, `portfolio/${ID(1)}/ticket?s=7203.T&side=buy`, '.pf-ticket-form[data-asked="7203.T"]');
        // D7: 531,000 sh of 7203.T at 2,987 yen, USD/JPY 158.4, on capital USD 100m: 10.0133% (USD 10.0133m)
        await size(p, "shares", "531000"); const two = await st(p);
        await size(p, "shares", "530300"); const edge = await st(p);
        // D8: a typed share count above the bound, in Tokyo, then in New York; 1.5 shares
        await size(p, "shares", "9007199254740992"); const big = await st(p);
        await size(p, "shares", "1.5"); const half = await st(p);
        // D9: the rate outside 5 to 20 with a size over the ceiling; inside; and with a size inside the ceiling
        await p.fill("#pf-t-rate", "21"); await size(p, "shares", "30000000"); const both = await st(p);
        await p.fill("#pf-t-rate", "12.5"); await settle(p, 120); const ceilOnly = await st(p);
        await p.fill("#pf-t-rate", "21"); await size(p, "shares", "100"); const rateOnly = await st(p), f = await fit(p);
        await p.fill("#pf-t-rate", "20"); await look(p, "NVDA"); await size(p, "shares", "9007199254740993"); const bigNy = await st(p);
        ck(`${c.L}, D7: 531,000 sh: "${two.block}"; G-vp's edge, 530,300 sh (10.00004%): "${edge.block}"`,
          two.block === "One name, long: limit 10.0% of capital (USD 10.0m); after this order 10.01% (USD 10.01m)." && two.send === false && edge.block === "One name, long: limit 10.0% of capital (USD 10.0m); after this order more than 10.0% (more than USD 10.0m)." && edge.send === false && edge.above, { two, edge });
        ck(`${c.L}, D8: 9,007,199,254,740,992 shares of 7203.T and …993 of NVDA: "${big.block}" alone above SEND, which cannot be pressed, and no size drawn (${big.result}, ${bigNy.result}); 1.5 shares: size.ts's own words ("${half.why}"), no block`,
          big.block === NOT_A_SIZE && big.send === false && !big.result && big.above && bigNy.block === NOT_A_SIZE && bigNy.send === false && !bigNy.result && half.why === "Shares are whole numbers: 1.5 is not one." && half.block === null && half.send === false, { big, bigNy, half });
        ck(`${c.L}, D9: rate 21 with 30,000,000 sh: the ceiling's sentences, then the rate's ("${(both.block ?? "").slice(0, 40)}… ${(both.block ?? "").slice(-60)}"); rate 12.5: the ceiling's alone; rate 21 with 100 sh: the rate's alone; SEND cannot be pressed in any; nothing cut`,
          both.block === `${CEIL} ${RATE}` && both.send === false && both.above && ceilOnly.block === CEIL && ceilOnly.send === false && rateOnly.block === RATE && rateOnly.send === false && f.cut.length === 0 && f.sideways <= 0 && errs.length === 0, { both, ceilOnly, rateOnly, f, errs });
      } catch (e) { ck(`${c.L}: D7, D8 and D9 ran to their end`, false, String(e).slice(0, 400)); }
      await ctx.close();
    }
    // the designer's D15 and D16 on a computer (D/p25-rulings3.md): the drawer as it opens, the page at its top; the
    // drawer's own scroll brings the block's top to the top of its scrolling box, and the block (C3: 30,000,000 sh at a
    // rate of 21, its three sentences) and SEND ORDER stand whole in that box, each one's middle its own, the box inside
    // the window; the span (SEND's foot less the block's top) is printed against the box's height
    for (const [w, h, sz] of [[1280, 720, "XL"], [1440, 900, null]]) {
      const L = `${w}x${h} ${sz ?? "AUTO"}`;
      const { ctx, p, errs } = await open(b, { view: [w, h], size: sz });
      try {
        await go(p, `portfolio/${ID(1)}/ticket?s=7203.T&side=buy`, '.pf-ticket-form[data-asked="7203.T"]');
        await p.fill("#pf-t-rate", "21"); await size(p, "shares", "30000000"); const c3 = await st(p);
        const r = await p.evaluate(async () => {
          const two = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
          window.scrollTo(0, 0); const t = document.getElementById("pf-ticket"), blk = document.getElementById("pf-t-block"), send = document.getElementById("pf-t-send");
          // the box's own measures are in the page's px and its box on the screen in the window's (text XL zooms the page)
          const box = () => { const T = t.getBoundingClientRect(), z = T.height / t.offsetHeight; return { T, z, top: T.top + t.clientTop * z, foot: T.top + (t.clientTop + t.clientHeight) * z }; };
          // the page at its top; where the drawer's box then runs past the window's foot (1280x720 at text XL: its foot at
          // 861 of 720, as on live, whose drawer is the same), the page is scrolled by what runs past, so the box is in the
          // window (the drawer is held under the header from there, [5])
          t.scrollTop = 0; await two();
          for (let k = 0; k < 3 && t.getBoundingClientRect().bottom > innerHeight + 0.5; k++) { window.scrollBy(0, Math.ceil(t.getBoundingClientRect().bottom - innerHeight)); await two(); }
          const page = scrollY;
          t.scrollTop = Math.floor(t.scrollTop + (blk.getBoundingClientRect().top - box().top) / box().z); await two();
          const { T, z, top, foot } = box(), bb = blk.getBoundingClientRect(), sb = send.getBoundingClientRect();
          const own = (e, q) => { const at = document.elementFromPoint((q.left + q.right) / 2, (q.top + q.bottom) / 2); return !!at && (at === e || e.contains(at)); };
          const whole = (q) => q.top >= top - 0.5 && q.bottom <= foot + 0.5 && q.left >= T.left - 0.5 && q.right <= T.right + 0.5;
          return { inner: Math.round(t.scrollTop), z, top: Math.round(top), foot: Math.round(foot), boxH: Math.round(foot - top), block: [Math.round(bb.top), Math.round(bb.bottom)], send: [Math.round(sb.top), Math.round(sb.bottom)], span: Math.round(sb.bottom - bb.top),
            ok: whole(bb) && whole(sb) && own(blk, bb) && own(send, sb) && T.bottom <= innerHeight + 0.5 && scrollY === page, page, sideways: document.documentElement.scrollWidth - innerWidth };
        });
        ck(`${L}, D16's computer case: the page at its top${r.page ? `, then scrolled ${r.page} px to bring the drawer's foot into the window` : ""}, the drawer scrolled ${r.inner} px inside, the block (${r.block.join("-")}) and SEND ORDER (${r.send.join("-")}) whole in the drawer's box (${r.top}-${r.foot}), ${r.span} px of its ${r.boxH}; the ceiling's sentences, then the rate's; SEND cannot be pressed; no sideways scroll`,
          c3.block === `${CEIL} ${RATE}` && c3.send === false && r.ok && r.sideways <= 0 && errs.length === 0, { c3, r, errs });
      } catch (e) { ck(`${L}: D16's computer case ran to its end`, false, String(e).slice(0, 400)); }
      await ctx.close();
    }
  }

  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
