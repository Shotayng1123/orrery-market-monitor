// The paper book's orders (P-2.2, 24 Nov 2026), on the local copy (5179) with the stand-in preview account
// (om_paper = "preview"): the ticket's SEND places a paper order, ORDERS lists it as working, and it can be cancelled.
// Nothing fills. Nothing here reads the machine's clock: every page sets `om_mock_now` (Tue 24 Nov 2026, 10:30 JST: Tokyo
// open, New York shut since Monday's close). A computer is 1440x900 (C1) and at XL text (C3); a phone an iPhone 13 (P2)
// and an SE (P1), once with a wide font forced, and an iPhone 13 opened from the Home Screen (the frame).
//   [1] a computer: SEND, the ticket's only filled button, places an order ("Paper order accepted · Buy 1,000 7203.T");
//       ORDERS, a page of the book under the preview line: WORKING ORDERS and ORDER LOG with ACCEPTED in SGT and the
//       exchange's time, SIDE, NAME, SIZE AS ENTERED, ROUNDED, STATE; one order with its sizing price, its time and
//       source; Cancel
//   [2] a double tap, a slow server, a retry after a lost answer and a ticket changed with its request id kept: one order
//   [3] offline, signed out and refused each say so (the designer's PF-5 table), the ticket kept; a server of before
//       orders; a cancel offline and refused; a book with no order; another account
//   [4] a phone: Send paper order at the ticket's foot, Orders as a page of the book (cards and rows of three lines,
//       Cancel a 44-px tap), one order as a page of its own; nothing cut, no sideways scroll, the preview line first
//   [5] the Home Screen frame: the same, with the page scrolling in the frame and the bar on its foot
//   [6] the two findings of the checks of 30 Nov 2026, on a computer and a phone. P22-2: a SEND whose answer is lost says
//       that the order may have been placed (not "Offline"). P22-1: a second press where CANCEL was, once the row has
//       left and the next stands there, cancels nothing; every CANCEL is pressed in for about a second after a row
//       leaves WORKING ORDERS, and works again after it
// Run from web/:  node e2e/run.cjs pf-orders   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const fs = require("fs"), path = require("path");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2000)}`); };
const TOKYO_OPEN = "2026-11-24T01:30:00Z";
const WIDE = "*{font-family:monospace!important}";
const PHONES = { P1: "iPhone SE (3rd gen)", P2: "iPhone 13" };
const ID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const words = fs.readFileSync(path.join(__dirname, "..", "src", "lib", "pf", "words.ts"), "utf8");
const word = (name) => { const m = new RegExp(`export const ${name} = "((?:[^"\\\\]|\\\\.)*)";`).exec(words); return m ? JSON.parse(`"${m[1]}"`) : `(${name} is not in words.ts)`; };
const SEND_NOTE = word("SEND_NOTE"), OLD_NOTE = word("TICKET_NOTE"), NOT_ON_SERVER = word("ORDERS_NOT_ON_SERVER"), NO_SUCH = word("NO_SUCH");
// a SEND with no answer: the order may have been placed (P22-2), in the words of the layout
const NO_ANSWER = (phone) => `No answer from the server: the order may have been placed. ${phone ? "Orders" : "ORDERS"} shows it if it was; ${phone ? "Send paper order" : "SEND"} again places no second.`;
const OFFLINE = "Offline: an order needs the server. The ticket is kept on this device.", SIGNED_OUT = "Signed out: sign in again. The order was not sent; the ticket is kept.";

async function open(b, { phone = null, ls = {}, size = null, frame = false } = {}) {
  const dev = phone ? devices[PHONES[phone]] : null;
  const ctx = await b.newContext(dev ? { ...dev, deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(([at, more, sz]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "preview"); if (sz) localStorage.setItem("om_prefs", JSON.stringify({ size: sz, compact: false, v: 2 })); for (const [k, v] of Object.entries(more)) if (localStorage.getItem(k) == null) localStorage.setItem(k, v); } catch {} }, [TOKYO_OPEN, ls, size]);
  // opened from the Home Screen: navigator.standalone and display-mode standalone, as an iPhone reports them
  if (frame) await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true }); const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; }; });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  return { ctx, p, errs };
}
const settle = async (p, ms = 250) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(ms); };
const go = async (p, hash, sel, wide = false) => { await p.goto(MOCK + "#" + hash, { waitUntil: "networkidle" }); if (sel) await p.waitForSelector(sel, { timeout: 15000 }); await p.addStyleTag({ content: "#mockbar{display:none!important}" + (wide ? WIDE : "") }); await settle(p); };
const text = (p, sel) => p.evaluate((s) => document.querySelector(s)?.innerText.replace(/\s+/g, " ").trim() ?? null, sel);
const ls = (p, k, v) => p.evaluate(([k, v]) => (v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v)), [k, v]);
// the ticket filled in: a name looked up from the address, then a size
const ticket = async (p, book, sym, side, by, v, wide = false) => { await go(p, `portfolio/${ID(book)}/ticket?s=${sym}&side=${side}`, `.pf-ticket-form[data-asked="${sym}"]`, wide); await p.selectOption("#pf-t-by", by); await p.fill("#pf-t-value", v); await settle(p, 150); };
// the page loaded again, as after signing in again, at the ticket's address with no name in it: what was typed is back
const reopen = async (p, book, sym) => { await p.goto(MOCK + `#portfolio/${ID(book)}/ticket`); await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(`.pf-ticket-form[data-asked="${sym}"]`, { timeout: 15000 }); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p, 150); };
const send = async (p, phone) => { if (phone) await p.locator("#pf-t-send").tap(); else await p.click("#pf-t-send"); };
// the stand-in server's own list (the browser's storage): a book's orders as the store keeps them
const kept = (p, book = 1) => p.evaluate((id) => { const s = JSON.parse(localStorage.getItem("om_mock_pf") ?? "null"); return ((s?.books ?? []).find((b) => b.id === id)?.orders ?? []).map((o) => ({ id: o.id, side: o.side, symbol: o.symbol, qty: o.qty, rid: o.requestId, events: (o.events ?? []).map((e) => e.kind).join() })); }, ID(book));
// what is drawn: cut text, sideways scroll, and the preview line first in the grid
const fit = (p, box) => p.evaluate((box) => {
  const t = document.querySelector(box), grid = document.querySelector("#grid"), pv = document.querySelector("#pf-preview");
  const cut = [...(t?.querySelectorAll("td, th, .pf-t-lines div, .pfp-lines div, .pfp-order span, button, a, p, h2, .phead .t") ?? [])].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map((e) => e.textContent.slice(0, 40));
  // a table wider than its panel would run under what stands beside it
  for (const x of t?.querySelectorAll("table") ?? []) { const pn = x.closest(".panel, .mp-card"); if (pn && x.getBoundingClientRect().right > pn.getBoundingClientRect().right + 0.5) cut.push(`table #${x.id} wider than its panel`); }
  const R = t?.getBoundingClientRect();
  return { cut, sideways: document.documentElement.scrollWidth - innerWidth, first: !!pv && grid.firstElementChild === pv, inside: !!R && R.left >= -0.5 && R.right <= innerWidth + 0.5 };
}, box);
// a table as drawn: its head and its rows, each cell's words
const table = (p, sel) => p.evaluate((s) => { const t = document.querySelector(s); if (!t) return null; const c = (r) => [...r.cells].map((x) => x.innerText.replace(/\s+/g, " ").trim()).join("|"); return { head: c(t.tHead.rows[0]), rows: [...t.tBodies[0].rows].map(c) }; }, sel);
const heads = (p) => p.evaluate(() => [...document.querySelectorAll("#pf-orders .phead")].map((h) => [...h.children].map((c) => c.textContent.replace(/\s+/g, " ").trim()).join(" ")));
const SGT = "24 Nov 09:3\\d:\\d\\d", JST = "10:3\\d:\\d\\d JST", ET = "23 Nov 20:3\\d:\\d\\d ET";

(async () => {
  const b = await chromium.launch();

  console.log("\n[1] a computer: SEND places an order; ORDERS lists it as working; one order; Cancel");
  for (const sz of [null, "XL"]) {
    const { ctx, p, errs } = await open(b, { size: sz }), L = sz ?? "C1";
    try {
      await ticket(p, 1, "7203.T", "buy", "shares", "1,050");
      const btn = await p.evaluate(() => { const s = document.querySelector("#pf-t-send"), bg = (e) => getComputedStyle(e).backgroundColor, all = [...document.querySelectorAll("#pf-ticket button, #pf-ticket a")];
        return s ? { text: s.textContent, off: s.disabled, bg: bg(s), filled: all.filter((e) => bg(e) === bg(s)).map((e) => e.id || e.textContent), opaque: !/rgba\(.*, 0\)$|transparent/.test(bg(s)) } : null; });
      const note = await text(p, "#pf-t-note"), before = (await kept(p)).length;
      ck(`${L}: the ticket has SEND ("${btn?.text}"), its only filled button (${btn?.bg}; LOOK UP, the sides and ✕ are not), and under it "${note}"; nothing is placed by filling the ticket in (${before} orders)`, !!btn && btn.text === "SEND ORDER" && !btn.off && btn.opaque && btn.filled.join() === "pf-t-send" && note === SEND_NOTE && before === 0, { btn, note, before });
      await send(p); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p, 150);
      const flash = await text(p, ".pf-flash"), acc = await text(p, "#pf-t-accepted"), done = await text(p, "#pf-t-done"), see = await p.evaluate(() => document.querySelector("#pf-t-seeorders")?.getAttribute("href") ?? null), one = await kept(p);
      ck(`${L}: SEND: "${flash}" at the foot for six seconds; the ticket says "${acc}", what was accepted and the price it was sized on with its time and source, and offers SEE IN ORDERS (${see}) and NEW ORDER; SEND is gone until a new size is typed; one order is kept (${one.map((o) => `${o.side} ${o.qty} ${o.symbol}`).join()})`,
        flash === "Paper order accepted · Buy 1,000 7203.T" && new RegExp(`^Accepted 24 Nov 2026 09:3\\d:\\d\\d SGT \\(${JST}\\) · working$`).test(acc ?? "") && /Buy 1,000 7203\.T · sized on 2,987\.0 JPY \(24 Nov 2026 09:09 SGT · Yahoo Finance, unofficial\)/.test(done ?? "") && see === `#portfolio/${ID(1)}/orders` && !!(await p.$("#pf-t-new")) && !(await p.$("#pf-t-send"))
        && one.length === 1 && one[0].qty === 1000 && one[0].events === "accepted" && (await fit(p, "#pf-ticket")).first, { flash, acc, done, see, one });
      await p.click("#pf-t-seeorders"); await p.waitForSelector("#pf-orders", { timeout: 15000 }); await settle(p);
      const nav = await p.evaluate(() => [...document.querySelectorAll("#pf-strip .views a")].map((a) => `${a.textContent}${a.classList.contains("on") ? " ●" : ""}`).join("|"));
      const w = await table(p, "#pf-working"), g = await table(p, "#pf-log"), hd = await heads(p), nt = await text(p, "#pf-orders-note"), f = await fit(p, "#pf-orders");
      ck(`${L}: SEE IN ORDERS opens ORDERS, a page of the book (${nav}) under the preview line: "${hd[0]}" with ${w?.head} and "${w?.rows[0]}"; "${hd[1]}" with ${g?.head} and "${g?.rows[0]}"; and "${nt}"`,
        nav === "OVERVIEW|ORDERS ●|SETTINGS" && /^01 WORKING ORDERS \(1\) times in SGT, the exchange's beside$/.test(hd[0] ?? "") && /^02 ORDER LOG \(1\) newest first · times in SGT, the exchange's beside$/.test(hd[1] ?? "") && w.head === "ACCEPTED|SIDE|NAME|SIZE AS ENTERED|ROUNDED|" && g.head === "ACCEPTED|SIDE|NAME|SIZE AS ENTERED|ROUNDED|STATE"
        && new RegExp(`^${SGT} \\(${JST}\\)\\|Buy\\|7203\\.T\\|1,050 shares\\|1,000 sh\\|CANCEL$`).test(w.rows[0]) && new RegExp(`^${SGT} \\(${JST}\\)\\|Buy\\|7203\\.T\\|1,050 shares\\|1,000 sh\\|Working$`).test(g.rows[0]) && /^Nothing fills yet/.test(nt ?? "") && f.first && f.cut.length === 0 && f.sideways <= 0 && f.inside && errs.length === 0, { nav, hd, w, g, nt, f, errs });
      // a second order: a short of a US name by an amount, accepted while New York is shut (its own day beside Singapore's)
      await ticket(p, 1, "NVDA", "short", "base", "1000000"); await send(p); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p, 150);
      const flash2 = await text(p, ".pf-flash"), acc2 = await text(p, "#pf-t-accepted");
      await p.click("#pf-t-seeorders"); await p.waitForSelector("#pf-orders", { timeout: 15000 }); await settle(p);
      const w2 = await table(p, "#pf-working");
      ck(`${L}: a short by an amount: "${flash2}", "${acc2}" (New York's own day beside Singapore's); ORDERS lists both, the newest first: "${w2?.rows[0]}"`, flash2 === "Paper order accepted · Short 5,339 NVDA" && new RegExp(`^Accepted 24 Nov 2026 09:3\\d:\\d\\d SGT \\(${ET}\\) · working$`).test(acc2 ?? "") && w2.rows.length === 2 && new RegExp(`^${SGT} \\(${ET}\\)\\|Short\\|NVDA\\|USD 1,000,000\\|5,339 sh\\|CANCEL$`).test(w2.rows[0]) && /\|7203\.T\|/.test(w2.rows[1]), { flash2, acc2, w2 });
      // one order: its states, its size as entered and as rounded, and the price it was sized on
      await p.click('#pf-log tr[data-order="1"] a'); await p.waitForSelector("#pf-order #pf-o-price", { timeout: 15000 }); await settle(p);
      const d = { hash: await p.evaluate(() => location.hash), states: await text(p, "#pf-o-states"), size: await text(p, "#pf-o-size"), price: await text(p, "#pf-o-price"), head: await text(p, "#pf-order .phead .t") };
      const dr = await p.evaluate(() => { const e = document.querySelector("#pf-order"), r = e.getBoundingClientRect(), o = document.querySelector('.panel[data-k="pfo-log"]').getBoundingClientRect(); return { w: e.offsetWidth, right: r.left >= o.right - 0.5, top: getComputedStyle(e).borderTopWidth, cancel: !!document.querySelector("#pf-o-cancel"), lists: !!document.querySelector("#pf-working"),
          oneLine: [...document.querySelectorAll("#pf-working .pf-cancel, #pf-orders .nb")].every((x) => x.getClientRects().length === 1 && x.getBoundingClientRect().height < 2 * parseFloat(getComputedStyle(x).fontSize) + 8) }; });
      ck(`${L}: a click on an order's name opens it (${d.hash}) at the right of the lists, ${dr.w} CSS px wide, with no teal line at its top (read-only): "${d.head}"; "${d.states}"; "${d.size}"; "${d.price}"; and Cancel; the lists beside it are whole: no table wider than its panel, every CANCEL and every part of a moment on one line`,
        d.hash === `#portfolio/${ID(1)}/orders/1` && d.head === "ORDER 1 · Buy 1,000 7203.T · WORKING" && new RegExp(`^Accepted 24 Nov 2026 09:3\\d:\\d\\d SGT \\(${JST}\\) · by you$`).test(d.states ?? "") && d.size === "entered as \"1,050 shares\" · rounded to 1,000 shares (100-share lots) · 50 shares not placed"
        && d.price === "sizing price 2,987.0 JPY · 24 Nov 2026 09:09 SGT · 21 min old at acceptance · Yahoo Finance, unofficial" && dr.w === 460 && dr.right && dr.top === "0px" && dr.cancel && dr.lists && dr.oneLine && (await fit(p, "#pf-orders")).cut.length === 0, { d, dr, cut: (await fit(p, "#pf-orders")).cut });
      await p.click("#pf-o-close"); await p.waitForFunction(() => !document.querySelector("#pf-order")); await settle(p, 100);
      // Cancel, from the list
      await p.click('#pf-working [data-cancel="1"]'); await p.waitForFunction(() => document.querySelectorAll("#pf-working tbody tr").length === 1, null, { timeout: 15000 }); await settle(p, 150);
      const flash3 = await text(p, ".pf-flash"), w3 = await table(p, "#pf-working"), g3 = await table(p, "#pf-log"), hd3 = await heads(p), k3 = await kept(p);
      ck(`${L}: Cancel on the 7203.T order: "${flash3}"; WORKING ORDERS keeps the other alone ("${hd3[0]}"), the log keeps both, the cancelled one with its time ("${g3?.rows[1]}"); the store holds the order with both events and nothing else has changed (${k3.map((o) => `${o.id}: ${o.events}`).join("; ")})`,
        flash3 === "Paper order cancelled · Buy 1,000 7203.T" && w3.rows.length === 1 && /\|NVDA\|/.test(w3.rows[0]) && /^01 WORKING ORDERS \(1\)/.test(hd3[0]) && /^02 ORDER LOG \(2\)/.test(hd3[1]) && g3.rows.length === 2 && /\|NVDA\|.*\|Working$/.test(g3.rows[0])
        && new RegExp(`\\|7203\\.T\\|1,050 shares\\|1,000 sh\\|Cancelled ${SGT} \\(${JST}\\)$`).test(g3.rows[1]) && k3.length === 2 && k3[0].events === "accepted,cancelled" && k3[1].events === "accepted" && errs.length === 0, { flash3, w3, g3, hd3, k3, errs });
      await p.click('#pf-log tr[data-order="1"] a'); await p.waitForSelector("#pf-order #pf-o-price", { timeout: 15000 }); await settle(p);
      const st2 = await p.evaluate(() => [...document.querySelectorAll("#pf-o-states div")].map((x) => x.innerText.replace(/\s+/g, " ").trim()));
      ck(`${L}: the cancelled order's own page has both states with their times and by whom ("${st2.join("\" · \"")}"), and no Cancel`, st2.length === 2 && /^Accepted 24 Nov 2026 .* · by you$/.test(st2[0]) && new RegExp(`^Cancelled 24 Nov 2026 09:3\\d:\\d\\d SGT \\(${JST}\\) · by you$`).test(st2[1]) && !(await p.$("#pf-o-cancel")) && (await text(p, "#pf-order .phead .t")) === "ORDER 1 · Buy 1,000 7203.T · CANCELLED", st2);
    } catch (e) { ck(`${L}: the computer's flow ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  console.log("\n[2] a double tap, a slow server, a lost answer and a changed ticket: one order");
  {
    const { ctx, p, errs } = await open(b, { ls: { om_mock_pf_delay: "600" } });
    try {
      await ticket(p, 1, "7203.T", "buy", "shares", "300");
      // two taps before the first answer: the second finds the button busy
      await p.evaluate(() => { const s = document.querySelector("#pf-t-send"); s.click(); s.click(); }); await p.waitForTimeout(120);
      const busy = await p.evaluate(() => { const s = document.querySelector("#pf-t-send"); return s ? { off: s.disabled, text: s.textContent } : null; });
      await p.click("#pf-t-send", { force: true, timeout: 2000 }).catch(() => undefined);
      await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p, 150);
      const k1 = await kept(p);
      ck(`a double tap on SEND, and a third while the slow server answers (the button reads "${busy?.text}", pressed in): one order (${k1.map((o) => `${o.side} ${o.qty} ${o.symbol}`).join()})`, !!busy && busy.off && busy.text === "SENDING…" && k1.length === 1 && k1[0].qty === 300 && (await text(p, ".pf-flash")) === "Paper order accepted · Buy 300 7203.T" && errs.length === 0, { busy, k1, errs });
      await ls(p, "om_mock_pf_delay", null);
      // the answer is lost on its way back: the order is placed, the page cannot know; the same ticket sent again is that order
      await ticket(p, 1, "7203.T", "buy", "shares", "400"); await ls(p, "om_mock_pf_refuse", "lost");
      await send(p); await p.waitForSelector("#pf-t-msg", { timeout: 15000 }); const lost = await text(p, "#pf-t-msg"), k2 = await kept(p); await ls(p, "om_mock_pf_refuse", null);
      await send(p); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p, 150); const k3 = await kept(p), fl = await text(p, ".pf-flash");
      ck(`an answer lost on its way back says "${lost}" and announces nothing, though the stand-in server placed the order (${k2.length} kept); SEND again, with the ticket's own request id, is that order: "${fl}", still ${k3.length} kept, the same id (${k3[1]?.rid === k2[1]?.rid})`, lost === NO_ANSWER(false) && k2.length === 2 && k2[1].qty === 400 && k3.length === 2 && k3[1].rid === k2[1].rid && fl === "Paper order accepted · Buy 400 7203.T", { lost, k2, k3, fl });
      // lost again, and the ticket changed before it is sent again: nothing new, in words; then a ticket of its own
      await ticket(p, 1, "7203.T", "buy", "shares", "500"); await ls(p, "om_mock_pf_refuse", "lost");
      await send(p); await p.waitForSelector("#pf-t-msg", { timeout: 15000 }); await ls(p, "om_mock_pf_refuse", null);
      await p.fill("#pf-t-value", "600"); await settle(p, 150); await send(p); await p.waitForFunction(() => /Nothing new was placed/.test(document.querySelector("#pf-t-msg")?.textContent ?? ""), null, { timeout: 15000 });
      const changed = await text(p, "#pf-t-msg"), k4 = await kept(p), fl4 = await text(p, ".pf-flash");
      await send(p); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p, 150); const k5 = await kept(p);
      ck(`a ticket changed after a lost answer, sent with its request id: "${changed}"; no order is announced and none is added (${k4.length}); SEND again places this one as an order of its own (${k5.map((o) => o.qty).join(", ")})`,
        changed === "Nothing new was placed: an earlier press of this ticket placed Buy 500 7203.T, which is in ORDERS. Press SEND again to place this one as well." && k4.length === 3 && k4[2].qty === 500 && fl4 !== "Paper order accepted · Buy 600 7203.T" && k5.length === 4 && k5[3].qty === 600 && new Set(k5.map((o) => o.rid)).size === 4 && errs.length === 0, { changed, k4, k5, errs });
      await go(p, `portfolio/${ID(1)}/orders`, "#pf-orders");
      const w = await table(p, "#pf-working");
      ck(`ORDERS lists those four, each once: ${w?.rows.map((r) => r.split("|")[4]).join(", ")}`, w.rows.length === 4 && w.rows.map((r) => r.split("|")[4]).join() === "600 sh,500 sh,400 sh,300 sh", w);
    } catch (e) { ck("the double tap's flow ran to its end", false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  console.log("\n[3] offline, signed out, refused; a server of before orders; a cancel that fails; no order; another account");
  for (const ph of [null, "P2"]) {
    const { ctx, p, errs } = await open(b, { phone: ph }), L = ph ?? "C1";
    try {
      await ticket(p, 1, "7203.T", "buy", "shares", "700");
      const state = () => p.evaluate(() => { const s = document.querySelector("#pf-t-send"); return { off: s ? s.disabled : null, msg: document.querySelector("#pf-t-msg")?.textContent ?? null }; });
      await ctx.setOffline(true); await p.waitForFunction(() => document.querySelector("#pf-t-send")?.disabled === true, null, { timeout: 8000 }); const off = await state();
      await ctx.setOffline(false); await p.waitForFunction(() => document.querySelector("#pf-t-send")?.disabled === false, null, { timeout: 8000 }); const on = await state();
      ck(`${L}: offline, SEND cannot be pressed and the ticket says "${off.msg}"; back online it can, and the line is gone`, off.off === true && off.msg === OFFLINE && on.off === false && on.msg === null, { off, on });
      // the ticket is kept on this device: the page loaded again at the ticket's address has what was typed
      await reopen(p, 1, "7203.T");
      const back = await p.evaluate(() => ({ s: document.querySelector("#pf-t-symbol").value, by: document.querySelector("#pf-t-by").value, v: document.querySelector("#pf-t-value").value, side: document.querySelector("#pf-t-sides button.on")?.dataset.side, qty: document.querySelector("#pf-t-qty")?.innerText ?? null }));
      ck(`${L}: the ticket is kept on this device: after the page is loaded again it holds the name, the side, the way to size and the figure (${back.s}, ${back.side}, ${back.by}, ${back.v}: "${back.qty}")`, back.s === "7203.T" && back.side === "buy" && back.by === "shares" && back.v === "700" && /Buy 700 shares/.test(back.qty ?? ""), back);
      // a ticket kept by another account is not this one's: opened, the ticket is empty and what was kept is gone
      const mine = await p.evaluate(() => sessionStorage.getItem("om_pf_ticket"));
      await p.evaluate(() => { const d = JSON.parse(sessionStorage.getItem("om_pf_ticket")); sessionStorage.setItem("om_pf_ticket", JSON.stringify({ ...d, who: "another account" })); });
      await p.goto(MOCK + `#portfolio/${ID(1)}`); await p.reload({ waitUntil: "networkidle" }); await p.goto(MOCK + `#portfolio/${ID(1)}/ticket`); await p.waitForSelector("#pf-ticket", { timeout: 15000 }); await settle(p, 200);
      const others = await p.evaluate(() => ({ s: document.querySelector("#pf-t-symbol").value, v: document.querySelector("#pf-t-value").value, kept: sessionStorage.getItem("om_pf_ticket"), local: Object.keys(localStorage).filter((k) => /ticket/i.test(k) && !/^om_mock/.test(k)) }));
      ck(`${L}: what is kept names its account and its request id and stays in the tab's storage (nothing of it in the browser's own: ${others.local.join() || "none"}); a ticket kept by another account is not shown and is removed when the ticket opens (name "${others.s}", size "${others.v}", kept: ${others.kept})`, /"who":"stand-in account 1"/.test(mine ?? "") && /"rid":"[a-z0-9-]{8,}"/.test(mine ?? "") && others.s === "" && others.v === "" && others.kept === null && others.local.length === 0, { mine, others });
      await ticket(p, 1, "7203.T", "buy", "shares", "700");
      await ls(p, "om_mock_pf_refuse", "signedout"); await send(p, ph); await p.waitForSelector("#pf-t-msg", { timeout: 15000 }); const so = await state();
      await ls(p, "om_mock_pf_refuse", null);
      ck(`${L}: signed out: "${so.msg}"; SEND cannot be pressed, and nothing was placed`, so.msg === SIGNED_OUT && so.off === true && (await kept(p)).length === 0, so);
      await reopen(p, 1, "7203.T"); await ls(p, "om_mock_pf_refuse", "1");   // signed in again: the page is drawn anew, the ticket as it was
      await send(p, ph); await p.waitForSelector("#pf-t-msg", { timeout: 15000 }); const rf = await state(), k0 = (await kept(p)).length; await ls(p, "om_mock_pf_refuse", null);
      await send(p, ph); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p, 150); const k1 = await kept(p);
      ck(`${L}: the server refuses: "${rf.msg}"; SEND can be pressed again, and the second press places one order (${k0} then ${k1.length}: ${k1.map((o) => `${o.side} ${o.qty} ${o.symbol}`).join()})`, rf.msg === "Not sent: stand-in failure. Nothing was placed." && rf.off === false && k0 === 0 && k1.length === 1 && k1[0].qty === 700 && errs.length === 0, { rf, k0, k1, errs });
      // a cancel that cannot be made: offline, then refused; the order stays working
      await go(p, `portfolio/${ID(1)}/orders`, "#pf-orders");
      await ctx.setOffline(true); await p.waitForFunction(() => document.querySelector("#pf-working [data-cancel]")?.disabled === true, null, { timeout: 8000 }); const cOff = await text(p, "#pf-orders-msg");
      await ctx.setOffline(false); await p.waitForFunction(() => document.querySelector("#pf-working [data-cancel]")?.disabled === false, null, { timeout: 8000 });
      await ls(p, "om_mock_pf_refuse", "1"); if (ph) await p.locator("#pf-working [data-cancel]").tap(); else await p.click("#pf-working [data-cancel]");
      await p.waitForFunction(() => /^Not cancelled/.test(document.querySelector("#pf-orders-msg")?.textContent ?? ""), null, { timeout: 15000 }); const cRf = await text(p, "#pf-orders-msg"); await ls(p, "om_mock_pf_refuse", null);
      ck(`${L}: offline, Cancel cannot be pressed ("${cOff}"); refused by the server: "${cRf}"; the order is still working (${(await kept(p))[0]?.events})`, cOff === "Offline: a cancel needs the server. The order is still working." && cRf === "Not cancelled: stand-in failure. Nothing was changed." && (await kept(p))[0].events === "accepted" && (await p.$$("#pf-working [data-order]")).length === 1, { cOff, cRf });
      // a book with no order; the second stand-in account, which has none of these books
      await go(p, `portfolio/${ID(3)}/orders`, "#pf-orders");
      const none = await text(p, "#pf-orders-none"), tables = (await p.$$("#pf-working, #pf-log")).length;
      await ls(p, "om_mock_pf_account", "2"); await go(p, `portfolio/${ID(1)}/orders/1`, "#pf-nosuch"); const other = await text(p, "#pf-nosuch"); await ls(p, "om_mock_pf_account", null);
      ck(`${L}: a book with no order says "${none}" and draws no empty table; another account at this book's order sees "${other}" and nothing of it`, none === `No orders yet. ${ph ? "Buy / Sell" : "BUY / SELL"} to place the first.` && tables === 0 && (other ?? "").startsWith(NO_SUCH) && !(await p.$("#pf-orders")) && errs.length === 0, { none, tables, other, errs });
    } catch (e) { ck(`${L}: the flow of what fails ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
    // a server of before orders (rule S): the ticket as it was, with no SEND; ORDERS says where it stands
    const o = await open(b, { phone: ph, ls: { om_mock_pf_orders: "0" } });
    try {
      await ticket(o.p, 1, "7203.T", "buy", "shares", "1,050");
      const t = { send: !!(await o.p.$("#pf-t-send")), note: await text(o.p, "#pf-t-note"), qty: await text(o.p, "#pf-t-qty") };
      await go(o.p, `portfolio/${ID(1)}/orders`, "#pf-orders-error"); const e = await text(o.p, "#pf-orders-error");
      ck(`${L}: a server of before orders: the ticket sizes as it did ("${t.qty}"), with that server's own line under it and no SEND; ORDERS says "${e}"`, !t.send && t.note === OLD_NOTE && t.qty === "→ Buy 1,000 shares (100-share lots)" && e === NOT_ON_SERVER && o.errs.length === 0, { t, e, errs: o.errs });
    } catch (e) { ck(`${L}: the page on a server of before orders ran to its end`, false, String(e).slice(0, 400)); }
    await o.ctx.close();
  }

  console.log("\n[4] a phone: Send paper order, Orders as a page of the book, one order, Cancel; [5] the same in the Home Screen frame");
  for (const [ph, wide, frame] of [["P2", false, false], ["P1", false, false], ["P1", true, false], ["P2", false, true]]) {
    const { ctx, p, errs } = await open(b, { phone: ph, frame }), L = `${ph}${wide ? " (wide font)" : ""}${frame ? ", the Home Screen frame" : ""}`;
    try {
      await ticket(p, 1, "7203.T", "buy", "pct", "2", wide);
      const fr = await p.evaluate(() => ({ on: document.documentElement.classList.contains("pframe"), box: getComputedStyle(document.getElementById("pscroll") ?? document.body).display }));
      const sb = await p.evaluate(() => { const s = document.querySelector("#pf-t-send"), r = s.getBoundingClientRect(), t = document.querySelector("#pf-ticket").getBoundingClientRect(); return { text: s.textContent, h: Math.round(r.height), full: r.width >= t.width - 2, font: parseFloat(getComputedStyle(s).fontSize) }; });
      await p.locator("#pf-t-send").scrollIntoViewIfNeeded(); await send(p, true); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p, 150);
      const fl = await p.evaluate(() => { const e = document.querySelector(".pf-flash"), r = e?.getBoundingClientRect(), n = document.querySelector("#pnav")?.getBoundingClientRect(); return e ? { text: e.textContent, inside: r.left >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, aboveBar: !n || r.bottom <= n.top + 0.5 } : null; });
      const acc = await text(p, "#pf-t-accepted"), f1 = await fit(p, "#pf-ticket");
      ck(`${L}: ${frame ? `the frame is on (${fr.on}, #pscroll ${fr.box}); ` : ""}"${sb.text}" at the ticket's foot, ${sb.h} px tall and the ticket's width; a tap: "${fl?.text}" above the bar, "${acc}"; nothing of the ticket cut, no sideways scroll (${f1.sideways}), the preview line first`,
        (frame ? fr.on && fr.box === "block" : !fr.on) && sb.text === "Send paper order" && sb.h >= 52 && sb.full && sb.font >= 15 && !!fl && fl.text === "Paper order accepted · Buy 106,000 7203.T" && fl.inside && fl.aboveBar && new RegExp(`^Accepted 24 Nov 2026 09:3\\d:\\d\\d SGT \\(${JST}\\) · working$`).test(acc ?? "") && f1.cut.length === 0 && f1.sideways <= 0 && f1.first, { fr, sb, fl, acc, f1 });
      await p.locator("#pf-t-seeorders").tap(); await p.waitForSelector("#pf-orders", { timeout: 15000 }); if (wide) await p.addStyleTag({ content: WIDE }); await settle(p);
      const pg = await p.evaluate(() => { const H = (e) => Math.round(e.getBoundingClientRect().height), card = document.querySelector("#pf-working .pfp-order"), row = document.querySelector("#pf-log .pfp-order");
        return { views: [...document.querySelectorAll(".pfp-views a")].map((v) => `${v.textContent}${v.classList.contains("on") ? " ●" : ""} ${H(v)}`).join("|"), secs: [...document.querySelectorAll("#pf-orders .mp-sec h2")].map((h) => [...h.children].map((c) => c.textContent.trim()).join(" ")).join("|"),
          card: card ? [...card.querySelectorAll(".l1, .l2, .l3")].map((x) => x.innerText.replace(/\s+/g, " ").trim()) : null, cancel: card?.querySelector("[data-cancel]") ? { h: H(card.querySelector("[data-cancel]")), text: card.querySelector("[data-cancel]").textContent } : null,
          row: row ? [...row.querySelectorAll(".l1, .l2, .l3")].map((x) => x.innerText.replace(/\s+/g, " ").trim()) : null, rowH: row ? H(row.querySelector("a")) : 0, minFont: Math.min(...[...document.querySelectorAll("#pf-orders .pfp-order span, #pf-orders button")].map((e) => parseFloat(getComputedStyle(e).fontSize))) }; });
      const f2 = await fit(p, "#pf-orders");
      ck(`${L}: Orders is a page of the book (${pg.views}): ${pg.secs}; a working order's card "${pg.card?.join(" / ")}" with ${pg.cancel?.text} (${pg.cancel?.h} px); the log's row "${pg.row?.join(" / ")}" (${pg.rowH} px); nothing cut, no sideways scroll (${f2.sideways}), the preview line first`,
        pg.views === "Overview 44|Orders ● 44|Settings 44" && pg.secs === "Working orders 1|Order log 1 · newest first" && !!pg.card && pg.card[0] === "Buy 7203.T WORKING" && pg.card[1] === "2% of capital · 106,000 sh" && new RegExp(`^24 Nov 2026 09:3\\d:\\d\\d SGT \\(${JST}\\)$`).test(pg.card[2]) && pg.cancel?.text === "Cancel" && pg.cancel.h >= 44
        && !!pg.row && pg.row[0] === "Buy 7203.T WORKING" && pg.rowH >= 44 && pg.minFont >= 12 && f2.cut.length === 0 && f2.sideways <= 0 && f2.inside && f2.first && errs.length === 0, { pg, f2, errs });
      // one order, as a page of its own
      await p.locator("#pf-log .pfp-order a").first().tap(); await p.waitForSelector("#pf-order #pf-o-price", { timeout: 15000 }); if (wide) await p.addStyleTag({ content: WIDE }); await settle(p);
      const od = { back: await p.evaluate(() => { const a = document.querySelector("#pf-o-back"); return a ? { text: a.textContent.trim(), href: a.getAttribute("href"), h: Math.round(a.getBoundingClientRect().height) } : null; }), size: await text(p, "#pf-o-size"), price: await text(p, "#pf-o-price"), fx: await text(p, "#pf-o-fx"), lists: !!(await p.$("#pf-working")), cancel: await p.evaluate(() => { const c = document.querySelector("#pf-o-cancel"); return c ? Math.round(c.getBoundingClientRect().height) : 0; }) };
      const f3 = await fit(p, "#pf-order");
      ck(`${L}: a tap on the row opens the order in the lists' place (‹ ${od.back?.text?.replace(/^‹\s*/, "")}, ${od.back?.h} px): "${od.size}"; "${od.price}"; "${od.fx}"; Cancel ${od.cancel} px tall; nothing cut`,
        !!od.back && /Orders$/.test(od.back.text) && od.back.href === `#portfolio/${ID(1)}/orders` && od.back.h >= 44 && od.size === "entered as \"2% of capital\" (USD 2,000,000 = JPY 316,800,000) · rounded to 106,000 shares (100-share lots) · JPY 178,000 not placed"
        && od.price === "sizing price 2,987.0 JPY · 24 Nov 2026 09:09 SGT · 21 min old at acceptance · Yahoo Finance, unofficial" && od.fx === "USD/JPY 158.400 · 24 Nov 2026 09:29 SGT · Yahoo Finance, unofficial" && !od.lists && od.cancel >= 52 && f3.cut.length === 0 && f3.sideways <= 0 && f3.first, { od, f3 });
      await p.locator("#pf-o-cancel").tap(); await p.waitForFunction(() => document.querySelectorAll("#pf-o-states div").length === 2, null, { timeout: 15000 }); await settle(p, 150);
      const fl2 = await text(p, ".pf-flash"), k = await kept(p);
      await p.locator("#pf-o-back").tap(); await p.waitForSelector("#pf-log", { timeout: 15000 }); await settle(p);
      const after = await p.evaluate(() => ({ working: document.querySelectorAll("#pf-working .pfp-order").length, log: [...document.querySelectorAll("#pf-log .pfp-order .l1")].map((x) => x.innerText.replace(/\s+/g, " ").trim()).join("|") }));
      ck(`${L}: Cancel on the order's page: "${fl2}", its second state drawn at once; back in Orders no working order is left and the log keeps it ("${after.log}"); the store has one order with both events (${k.map((o) => o.events).join()})`, fl2 === "Paper order cancelled · Buy 106,000 7203.T" && after.working === 0 && after.log === "Buy 7203.T CANCELLED" && k.length === 1 && k[0].events === "accepted,cancelled" && errs.length === 0, { fl2, after, k, errs });
    } catch (e) { ck(`${L}: the phone's flow ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  console.log("\n[6] a SEND whose answer is lost says what the page knows; a second press where CANCEL was cancels nothing");
  for (const ph of [null, "P2"]) {
    const { ctx, p, errs } = await open(b, { phone: ph }), L = ph ?? "C1";
    try {
      // P22-2: the order is placed and its answer never arrives
      await ticket(p, 1, "7203.T", "buy", "shares", "100"); await ls(p, "om_mock_pf_refuse", "lost");
      await send(p, ph); await p.waitForSelector("#pf-t-msg", { timeout: 15000 }); const lost = await text(p, "#pf-t-msg"), again = await p.evaluate(() => document.querySelector("#pf-t-send")?.disabled === false), k0 = await kept(p), f0 = await fit(p, "#pf-ticket"); await ls(p, "om_mock_pf_refuse", null);
      await go(p, `portfolio/${ID(1)}/orders`, "#pf-working"); const shown = await p.evaluate(() => [...document.querySelectorAll("#pf-working [data-order]")].map((r) => r.dataset.order).join());
      await go(p, `portfolio/${ID(1)}/ticket`, '.pf-ticket-form[data-asked="7203.T"]'); await send(p, ph); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p, 150); const k1 = await kept(p);
      ck(`${L}: a SEND whose answer is lost on its way back: "${lost}" (never "Offline": the order was placed, ${k0.length} kept), whole on the ticket; ${ph ? "Orders" : "ORDERS"} shows it (order ${shown}); ${ph ? "Send paper order" : "SEND"} can be pressed again and places no second (${k1.length} kept, the same request id: ${k1[0]?.rid === k0[0]?.rid})`,
        lost === NO_ANSWER(!!ph) && again && f0.cut.length === 0 && f0.sideways <= 0 && k0.length === 1 && k0[0].qty === 100 && shown === "1" && k1.length === 1 && k1[0].rid === k0[0].rid && (await text(p, ".pf-flash")) === "Paper order accepted · Buy 100 7203.T", { lost, again, f0, k0, shown, k1 });
      // P22-1: four working orders, the newest first; every press is at the first CANCEL's own place
      for (const v of ["200", "300", "400"]) { await ticket(p, 1, "7203.T", "buy", "shares", v); await send(p, ph); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); }
      await go(p, `portfolio/${ID(1)}/orders`, "#pf-working"); await p.locator("#pf-working [data-cancel]").first().scrollIntoViewIfNeeded(); await settle(p, 150);
      const pt = await p.evaluate(() => { const r = document.querySelector("#pf-working [data-cancel]").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      const press = () => (ph ? p.touchscreen.tap(pt[0], pt[1]) : p.mouse.click(pt[0], pt[1]));
      const under = () => p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y)?.closest("[data-cancel]"); return e ? `order ${e.dataset.cancel}${e.disabled ? ", pressed in" : ""}` : "no CANCEL"; }, pt);
      const states = async () => (await kept(p)).map((o) => `${o.id} ${/cancelled/.test(o.events) ? "cancelled" : "working"}`).join(", ");
      const free = () => p.waitForFunction(([x, y]) => { const e = document.elementFromPoint(x, y)?.closest("[data-cancel]"); return !!e && !e.disabled; }, pt, { timeout: 8000 });
      // the stand-in server answers at once
      const u0 = await under(); await press(); await p.waitForTimeout(150); const u1 = await under(); await press(); await p.waitForTimeout(500); const s1 = await states();
      ck(`${L}: a press on the first CANCEL (${u0}) and a second at the same place 150 ms later, the server answering at once: the second finds "${u1}" there and cancels nothing (${s1})`, u0 === "order 4" && u1 === "order 3, pressed in" && s1 === "1 working, 2 working, 3 working, 4 cancelled" && errs.length === 0, { u0, u1, s1, errs });
      // the server answers after 300 ms: a second press 600 ms after the first; and how long the next CANCEL stays pressed in
      await free(); await ls(p, "om_mock_pf_delay", "300");
      await p.evaluate(([x, y]) => { const h = (window.__hold = { left: null, on: null }), see = () => { const e = document.elementFromPoint(x, y)?.closest("[data-cancel]"); if (!e || e.dataset.cancel !== "2") return; if (h.left == null) h.left = performance.now(); if (h.on == null && !e.disabled) h.on = performance.now(); };
        new MutationObserver(see).observe(document.querySelector("#pf-orders"), { subtree: true, childList: true, attributes: true }); }, pt);
      await press(); await p.waitForTimeout(600); const u2 = await under(); await press(); await p.waitForTimeout(800); const s2 = await states();
      await free(); const held = await p.evaluate(() => Math.round(window.__hold.on - window.__hold.left)); await ls(p, "om_mock_pf_delay", null);
      ck(`${L}: the same with a server that answers after 300 ms and a second press 600 ms after the first: it finds "${u2}" and cancels nothing (${s2}); the CANCEL that moved there stays pressed in for ${held} ms after its row arrived (a second or more, so a press 900 ms after the answer finds it so too; at most 2.5 s)`, u2 === "order 2, pressed in" && s2 === "1 working, 2 working, 3 cancelled, 4 cancelled" && held >= 1000 && held <= 2500 && errs.length === 0, { u2, s2, held, errs });
      // after that, CANCEL is a button again: a press there cancels the order now standing there, and no other
      const u3 = await under(); await press(); await p.waitForFunction(() => /Buy 200 7203\.T/.test(document.querySelector(".pf-flash")?.textContent ?? ""), null, { timeout: 15000 }).catch(() => undefined); await settle(p, 150);
      const fl = await text(p, ".pf-flash"), s3 = await states(), left = await p.evaluate(() => [...document.querySelectorAll("#pf-working [data-order]")].map((r) => r.dataset.order).join());
      ck(`${L}: once it is a button again, a press there (${u3}) cancels that order and no other: "${fl}" (${s3}); WORKING ORDERS keeps order ${left}`, u3 === "order 2" && fl === "Paper order cancelled · Buy 200 7203.T" && s3 === "1 working, 2 cancelled, 3 cancelled, 4 cancelled" && left === "1" && errs.length === 0, { u3, fl, s3, left, errs });
    } catch (e) { ck(`${L}: the flow of the second press ran to its end`, false, String(e).slice(0, 400)); }
    await ctx.close();
  }

  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
