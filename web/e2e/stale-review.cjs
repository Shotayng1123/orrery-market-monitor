// The review of STALE-1 (21 Dec 2026): its fixes, each checked so it fails on STALE-1 as first written (pull request #129's
// first head) or, where the fault is older, on main before STALE-1, and passes with them. STALE-1 took a panel out of the
// connection bar while its data on hand answered another request, but NEWS (as the charts and the curves) draws that data
// until the new answer lands: All's kept headlines stood under another category with no bar. lib/useApi.ts's `own` keeps
// that rule to the screens that draw only their own request's answer (RESEARCH, the stock page), and NEWS keeps its bar
// (1); RESEARCH's bar no longer dates the last piece's kept copy while the next piece is on its way, STALE-1's own fix,
// which no check held (2: it fails on main). Where this device keeps nothing (IndexedDB blocked), a piece gone back to while
// its read is refused said "Not read": a panel's own last answers stand in for the kept copy (3). The hover card held the
// slow wait's kept copy for the visit, so the answer that came moments later never replaced it, and a card moved straight
// to another name drew, and held, the last name's figures as the new one's (4, both on main too). WORKING ORDERS: a line
// that comes over the lists moved every row under a press with no hold, so a press meant for one order's CANCEL cancelled
// another ("Not updated"; "Not cancelled" on main too: 5; on a phone a card is taller than the line, and the press lands on
// the same order's row, so this is checked on a computer); "Not updated"'s RETRY was a 20-px tap on a phone (6); one order's
// page said CANCELLED over events that said only Accepted (7); "Not updated" is a refusal's line, never a lost connection's
// (8: it passes before and after the review, and holds the line's condition, failing where `list.error.status !== 0` is
// dropped); and a kept copy the server then refused to read again stood under "Offline", CANCEL held, with a bar saying
// "Slow connection" over a server that answers (9, on main too). Its re-check (22 Dec 2026): the book's page and the list of
// books did the same, a kept copy the server then refused to read again standing under "Offline", where ORDERS now said
// "Not updated" (10, on main too); WORKING ORDERS' hold counted only ORDERS' own lines, so that the markets line going as
// Tokyo opens, and the book's kept line going as the book's read lands after the list's, put the next order's CANCEL, live,
// under a press (11, on main too; on a computer, as 5: on a phone the press lands on the next order's row, not on a
// CANCEL); and a line over the lists held a computer's drawer, beside them, which no such line moves (12; on main no line
// held the lists either). Its final review (22 Dec 2026): the hold as the re-check first wrote it, measured where the
// CANCELs stood from one drawing to the next, did not hold anew for a second line going within it, held one order's Cancel
// on a phone as its page loaded, and held still rows at a drawing after the window had moved them; it is told by the lines
// drawn since (13). And a list of books shown from this device's copy whose next read was the paper switch off (404) said
// "loading…" for as long as it stood (14, on main too), and on a phone the book's new "Not updated" line sat 8 px further
// left than the "Offline" line it replaces (14).
// Run from web/:  node e2e/run.cjs stale-review   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright"); const { routes } = require("./harness.cjs"); const { report } = require("./standin.cjs");
const LIVE = "http://localhost:5181/orrery-market-monitor/";
const PF = require("./pf-net5.json");
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const DB_UNREAD = "the Monitor's database could not be read";
const H = { "access-control-allow-origin": "*" };
const send = (r, status, body) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(body) }).catch(() => {});
const DESK = ["desktop", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, ""], PHONE = ["phone", { ...devices["iPhone 13"] }, "?phone=new"], SE = ["iPhone SE", { ...devices["iPhone SE"] }, "?phone=new"];
// a time as the page writes one ("22 Dec 07:51 SGT"), and the bar's two sentences with it
const STAMP = "\\d{1,2} [A-Z][a-z]{2} \\d\\d:\\d\\d SGT";
const SLOW_BAR = new RegExp(`^Slow connection\\. Data from ${STAMP}\\.$`), DB_BAR = new RegExp(`^The Monitor's database could not be read\\. Data from ${STAMP}\\.$`);
const stampOf = (s) => (s ?? "").match(new RegExp(STAMP))?.[0] ?? null;
const q2 = (s) => (s == null ? "none" : `"${s}"`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms, step = 100) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await sleep(step); } return !!(await f()); };
const go = (p, h) => p.evaluate((h) => { location.hash = h; }, h);
const pick = (p, label, value) => p.locator(`select[aria-label="${label}"]`).first().selectOption(value);
const bar = (p) => p.evaluate(() => document.querySelector("#netbar")?.textContent.replace(/\s+/g, " ").trim() ?? null);
// a kept copy is written as the answer lands (lib/keep.ts, IndexedDB): wait until it is in the store
const keptNow = (p, key) => p.evaluate((key) => new Promise((res) => { const r = indexedDB.open("om-keep", 1); r.onsuccess = () => { try { const g = r.result.transaction("api").objectStore("api").get(key); g.onsuccess = () => res(!!g.result); g.onerror = () => res(false); } catch { res(false); } }; r.onerror = () => res(false); }), key);
const keptIn = (p, key) => until(() => keptNow(p, key), 5000, 150);
const fresh = async (b, opts, init) => {
  const ctx = await b.newContext(opts);
  await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); } catch {} });
  if (init) await ctx.addInitScript(init);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await routes(p);
  return { ctx, p, errs };
};
// RESEARCH's pieces, each answered as `how` says now: "ok", "500" (the database's words), "404", "cut" or ["slow", ms]
const research = (p, how) => p.route("**/fakeapi?*", async (r) => { const q = new URL(r.request().url()).searchParams;
  if (q.get("action") !== "report") return r.fallback();
  const id = Number(q.get("id")), w = how[`report:${id}`] ?? "ok";
  (how.__asks ??= []).push(id);   // (every piece asked, in order: STALE-2's fifth check)
  if (Array.isArray(w)) { await sleep(w[1]); if (w[2] === "404") return send(r, 404, { error: "no such piece" }); if (w[2] === "cut") return r.abort("internetdisconnected").catch(() => {});
    if (w[2] === "v2") return send(r, 200, { report: { ...report(id), title: `PIECE-${id}-v2`, summary: `PIECE-${id}-v2` } }); }   // (the summary: a phone heads the piece with the list's title)   // (["slow", ms, "404" | "cut" | "v2"]: STALE-2)
  if (w === "404") return send(r, 404, { error: "no such piece" });
  if (w === "cut") return r.abort("internetdisconnected").catch(() => {});   // (no answer: STALE-2's final check)
  if (w === "500") return send(r, 500, { error: DB_UNREAD });
  return send(r, 200, { report: { ...report(id), title: `PIECE-${id}` } }); });
// the text of RESEARCH's document, whatever it draws (its title on both layouts)
const docText = (p, layout) => p.evaluate((layout) => document.querySelector(layout === "desktop" ? '.panel[data-k="report"]' : ".mp-doc")?.textContent ?? "", layout);
// what RESEARCH's document draws now: the piece's own (`doc`: its title on a computer, its key on a phone), or the box of a
// screen that has nothing to show (`title` over `line`)
const view = (p, layout) => p.evaluate((layout) => {
  const e = document.querySelector(layout === "desktop" ? '.panel[data-k="report"] .empty' : ".mp-doc .empty"), t = e?.querySelector("b")?.textContent ?? null;
  const doc = layout === "desktop" ? document.querySelector('.panel[data-k="report"] .brnar h2')?.textContent ?? null : document.querySelector(".mp-doc .brnar") ? document.querySelector(".mp-doc")?.getAttribute("data-piece") : null;
  return { doc, title: t, line: e ? e.textContent.slice((t ?? "").length).replace(/\s+/g, " ").trim() : null };
}, layout);
const piece = (v, id, layout) => v.doc === (layout === "desktop" ? `PIECE-${id}` : `report:${id}`);
const said = (v) => (v.doc ? v.doc : v.line ? `"${v.title}" over "${v.line}"` : `"${v.title}"`);

// the paper book's stand-in: the orders `st.ids` (newest first), working until cancelled; `st.list` how a read of the list
// is answered now and `st.one` one order's ("ok", "500", or [ms, either] after a wait); a cancel is answered as `st.refuse`
// says for its order ("500"), else with the order cancelled, and noted in `st.cancels`; `st.off`: no request answered;
// `st.books` how a read of the book and of the list of books is answered (as `st.list`); `st.markets` the markets a read of
// the list gives (else the stand-in's, Tokyo's opening passed: no markets line)
const base = PF.pf_orders.orders[0];
const ord = (id, at) => ({ ...base, id, symbol: ["7203.T", "6758.T", "9984.T"][(id - 1) % 3], state: at ? "cancelled" : "working", cancelledAt: at ?? null });
const book = async (p, st) => {
  st.cancels = []; st.done = {};
  const after = async (w) => { if (Array.isArray(w)) { await sleep(w[0]); return w[1]; } return w; };
  await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()), a = u.searchParams.get("action"), ok = (x) => send(r, 200, x);
    if (st.off) return r.abort("internetdisconnected").catch(() => {});   // (a route's answer is given whatever the context's offline says)
    if (a === "pf_list" && st.lst === "404") return send(r, 404, { error: "Paper portfolios are not available yet." });   // (the server's paper switch off: 14)
    if (a === "pf_list" || a === "pf_get") { const w = await after(st.books ?? "ok"); return w === "500" ? send(r, 500, { error: DB_UNREAD }) : ok(PF[a]); }
    if (a === "pf_form") return ok(PF.pf_form);
    if (a === "pf_orders") { const w = await after(st.list ?? "ok"); return w === "500" ? send(r, 500, { error: DB_UNREAD }) : ok({ ...PF.pf_orders, orders: st.ids.map((i) => ord(i, st.done[i])), ...(st.markets ? { markets: st.markets } : {}) }); }
    if (a === "pf_order" && r.request().method() === "GET") { const w = await after(st.one ?? "ok"), id = Number(u.searchParams.get("order"));
      return w === "500" ? send(r, 500, { error: DB_UNREAD }) : ok({ ...PF.pf_order, order: ord(id, st.done[id]), events: [...PF.pf_order.events, ...(st.done[id] ? [{ kind: "cancelled", by: "account", at: st.done[id] }] : [])] }); }
    if (a === "pf_order_cancel") { let id = null; try { id = Number(JSON.parse(r.request().postData() || "{}").order); } catch {} st.cancels.push(id);
      if (st.refuse?.[id]) return send(r, 500, { error: DB_UNREAD });
      if (st.done[id]) return send(r, 400, { error: "This order is not working." });
      st.done[id] = new Date().toISOString(); return ok({ order: ord(id, st.done[id]) }); }
    return r.fallback(); });
};
const cancelSel = (layout, id) => (layout === "desktop" ? `#pf-working tr[data-order='${id}'] .pf-cancel` : `#pf-working .pfp-order[data-order='${id}'] .pf-cancel`);
const centre = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; }, sel);
// what a press at a point lands on: a CANCEL (whose, live or held), or else what is there
const underAt = (p, at) => p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); if (!e) return "nothing"; const c = e.closest(".pf-cancel"); if (c) return `order ${c.getAttribute("data-cancel")}'s CANCEL, ${c.disabled ? "held" : "live"}`; const o = e.closest("[data-order]"); return o ? `order ${o.getAttribute("data-order")}'s row` : e.tagName.toLowerCase(); }, [at.x, at.y]);
// the lines over the lists, the bar, and the CANCEL `sel` (live or held)
const lines = (p, sel) => p.evaluate((sel) => { const t = (s) => document.querySelector(s)?.textContent.replace(/\s+/g, " ").trim() ?? null; const c = sel && document.querySelector(sel); return { kept: t("#pf-orders-kept"), stale: t("#pf-orders-stale"), msg: t("#pf-orders-msg"), bar: t("#netbar"), cancel: c ? (c.disabled ? "held" : "live") : null }; }, sel ?? null);

(async () => { const b = await chromium.launch();
  // 1 (F1) NEWS draws All's headlines until another category's answer lands: they keep their part in the bar
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[1 NEWS: another category asked while All's kept or refused headlines are drawn, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts);
    const how = { all: "ok", cat: "ok" };
    await p.route("**/fakeapi?*", async (r) => { const q = new URL(r.request().url()).searchParams; if (q.get("action") !== "news") return r.fallback();
      const w = q.get("category") ? how.cat : how.all;
      if (w === "hold") { await sleep(20000); return r.abort().catch(() => {}); }   // (no answer while the page is measured)
      if (w === "500") return send(r, 500, { error: DB_UNREAD });
      return r.fallback(); });
    // the headlines on hand (a phone draws 30 at a time: its "Show 30 more of N" counts them), their categories (a computer
    // names each row's), the category picked, and the bar
    const look = () => p.evaluate((desk) => { const rows = [...document.querySelectorAll(desk ? '.panel[data-k="headlines"] .nwrow' : ".nw-row")], more = document.querySelector(".mp-more")?.textContent ?? "";
      return { rows: desk ? rows.length : Number(/ of (\d+)$/.exec(more)?.[1] ?? rows.length), cats: desk ? new Set(rows.map((x) => x.querySelector(".nwc.cat")?.textContent.trim())).size : null, pick: document.querySelector('select[aria-label="Category"]')?.value ?? null, bar: document.querySelector("#netbar")?.textContent.replace(/\s+/g, " ").trim() ?? null }; }, layout === "desktop");
    await p.goto(LIVE + q + "#news", { waitUntil: "networkidle" });
    const read = await until(async () => (await look()).rows > 0, 10000), kept = await keptIn(p, '-|news|{"n":150}'), all = (await look()).rows;
    for (const [what, w, re] of [["held", "hold", SLOW_BAR], ["refused (500)", "500", DB_BAR]]) {
      how.all = w; how.cat = "hold";
      await p.reload({ waitUntil: "domcontentloaded" });
      await until(async () => { const x = await look(); return x.rows === all && re.test(x.bar ?? ""); }, 8000);
      const l0 = await look();
      await p.selectOption('select[aria-label="Category"]', "US Equities"); const t = Date.now();
      await sleep(500); const l1 = await look();
      await sleep(2300 - (Date.now() - t)); const l2 = await look();   // past the slow wait of US Equities' own read (1.5 s): it has no kept copy
      ck(`All's ${all} headlines read and kept (${read}, ${kept}); the page opened again with All's read ${what}: its kept headlines (${l0.rows}) under ${q2(l0.bar)}; then US Equities picked (${q2(l1.pick)}), its answer on its way: 0.5 s and 2.3 s on, All's headlines still drawn (${l1.rows} and ${l2.rows}${l2.cats == null ? "" : `, of ${l2.cats} categories`}), and the bar still dating them (${q2(l1.bar)}, ${q2(l2.bar)})`,
        read && kept && re.test(l0.bar ?? "") && l0.rows === all && l1.pick === "US Equities" && l1.rows === all && l2.rows === all && (l2.cats == null || l2.cats > 1) && l1.bar === l0.bar && l2.bar === l0.bar && errs.length === 0, { l0, l1, l2, errs });
    }
    await ctx.close();
  }

  // 2 (F1, `own`) RESEARCH draws only the piece asked for: the last piece's kept copy has no part in the bar meanwhile
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[2 RESEARCH: a piece opened while the last one's kept copy stands for a refused read, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const how = {}; await research(p, how);
    await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
    const r1 = await until(async () => piece(await view(p, layout), 1, layout), 10000), kept = await keptIn(p, '-|report|{"id":1}');
    how["report:1"] = "500";
    await p.goto("about:blank"); await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
    await until(async () => piece(await view(p, layout), 1, layout) && DB_BAR.test((await bar(p)) ?? ""), 6000);
    const v1 = await view(p, layout), b1 = await bar(p);
    how["report:4"] = ["slow", 5000]; await go(p, "#research/report:4"); const t = Date.now();
    await sleep(400); const v2 = await view(p, layout), b2 = await bar(p);
    await sleep(2400 - (Date.now() - t)); const v3 = await view(p, layout), b3 = await bar(p);   // past the slow wait (1.5 s): report 4 is kept nowhere
    ck(`report 1 read and kept (${r1}, ${kept}), opened again with its read refused (500): its kept copy (${said(v1)}) under ${q2(b1)}; then report 4, kept nowhere, its answer 5 s away: 0.4 s and 2.4 s on, ${said(v2)} and ${said(v3)}, and no bar dating report 1's data, which no screen shows (${q2(b2)}, ${q2(b3)})`,
      r1 && kept && piece(v1, 1, layout) && DB_BAR.test(b1 ?? "") && v2.doc == null && v3.doc == null && b2 === null && b3 === null && errs.length === 0, { v1, b1, v2, b2, v3, b3, errs });
    await ctx.close();
  }

  // 3 (F2) where this device keeps nothing, a panel's own last answer stands in for the kept copy
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[3 RESEARCH where this device keeps nothing (IndexedDB blocked), ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts, () => { Object.defineProperty(window, "indexedDB", { configurable: true, get() { throw new DOMException("The site's data is blocked", "SecurityError"); } }); });
    const how = {}; await research(p, how);
    await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
    const r1 = await until(async () => piece(await view(p, layout), 1, layout), 10000), none = await p.evaluate(() => { try { void window.indexedDB; return "nothing"; } catch (e) { return e.name; } });
    how["report:1"] = "500"; how["report:2"] = "500";
    await go(p, "#research/report:2"); await until(async () => (await view(p, layout)).title === "Not read", 6000); const v2 = await view(p, layout);
    await go(p, "#research/report:1"); await until(async () => { const v = await view(p, layout); return v.doc != null || v.title === "Not read"; }, 6000); await sleep(500);
    const v1 = await view(p, layout), b1 = await bar(p);
    ck(`IndexedDB throwing (${none}): report 1 read (${r1}), report 2 refused (500: ${said(v2)}), then report 1 again, refused too: report 1 still drawn (${said(v1)}) under ${q2(b1)}`,
      r1 && none === "SecurityError" && v2.title === "Not read" && piece(v1, 1, layout) && DB_BAR.test(b1 ?? "") && errs.length === 0, { v2, v1, b1, errs });
    await ctx.close();
  }

  // 4 (F3) the hover card: only a fresh answer is held for the visit, and a card moved to another name begins afresh
  { console.log("\n[4 the hover card: its kept copy, then the answer; and a card moved straight to another name, desktop]");
    const { ctx, p, errs } = await fresh(b, DESK[1]);
    const st = { price: 100, wait: 0 }, slow = {};
    const CARD = (symbol, name, price) => ({ symbol, name, exchange: "NasdaqGS", currency: "USD", quoteType: "EQUITY", sector: "Technology", industry: "Software", price, prevClose: price, pct: 0, mcap: 3e12, volume: 1e7, adv3m: 1e7, asOf: new Date().toISOString(), home: { symbol: "^GSPC", name: "S&P 500" }, rel: [], statements: null, short: null });
    await p.route("**/fakeapi?*", async (r) => { const q = new URL(r.request().url()).searchParams; if (q.get("action") !== "asset") return r.fallback();
      const s = q.get("symbol"), aapl = s === "AAPL", w = aapl ? st.wait : slow[s] ?? 0;
      if (w) await sleep(w);
      return send(r, 200, CARD(s, aapl ? "Apple Inc." : "Microsoft Corp.", aapl ? st.price : 410)); });
    const card = () => p.evaluate(() => ({ head: document.querySelector(".ccard .ccard-h")?.firstElementChild?.textContent.replace(/\s+/g, " ").trim() ?? null, px: document.querySelector(".ccard .ccard-px b")?.textContent ?? null, wait: document.querySelector(".ccard .ccard-loading")?.textContent ?? null, bar: document.querySelector("#netbar")?.textContent.replace(/\s+/g, " ").trim() ?? null }));
    const show = (symbol) => p.evaluate((symbol) => window.dispatchEvent(new CustomEvent("om:card", { detail: { symbol, x: 400, y: 300 } })), symbol);   // (as showCard after its delay)
    const drawn = (c) => (c.head ? `"${c.head}" at ${c.px}` : c.wait ? `"${c.wait}"` : "no card");
    await p.goto(LIVE + "#research", { waitUntil: "networkidle" });
    await show("AAPL"); const first = await until(async () => (await card()).px === "100.00", 6000), kept = await keptIn(p, '-|asset|{"lite":1,"symbol":"AAPL"}');
    await p.evaluate(() => window.dispatchEvent(new CustomEvent("om:card:hide")));
    st.price = 250; st.wait = 3000;
    await p.reload({ waitUntil: "networkidle" });
    await show("AAPL"); const t = Date.now();
    await sleep(2200); const c1 = await card();
    await until(async () => (await card()).px === "250.00", 5000 - (Date.now() - t)); const c2 = await card(), s2 = ((Date.now() - t) / 1000).toFixed(1);
    ck(`AAPL's card read at 100 and kept (${first}, ${kept}); the page opened again, AAPL now 250, answered 3 s after the card is shown: 2.2 s on, the kept copy (${drawn(c1)}) under ${q2(c1.bar)}; once answered, the card still open, the answer (${drawn(c2)}, ${s2} s on)`,
      first && kept && c1.px === "100.00" && SLOW_BAR.test(c1.bar ?? "") && c2.px === "250.00" && /AAPL/.test(c2.head ?? "") && errs.length === 0, { c1, c2, errs });
    // the card, open on AAPL, moved straight to MSFT, whose answer is 3 s away (MSFT is kept nowhere)
    slow.MSFT = 3000; await show("MSFT"); const t2 = Date.now();
    await sleep(400); const m1 = await card(); await sleep(2000 - (Date.now() - t2)); const m2 = await card();
    await until(async () => /MSFT/.test((await card()).head ?? ""), 4500 - (Date.now() - t2)); const m3 = await card();
    const aapl = (c) => /AAPL|Apple/.test(c.head ?? "") || c.px === "250.00" || c.px === "100.00";
    ck(`  then moved straight to MSFT, its answer 3 s away: 0.4 s and 2 s on, nothing of AAPL under MSFT's name (${drawn(m1)}, ${drawn(m2)}), and once answered, MSFT's own (${drawn(m3)})`,
      !aapl(m1) && !aapl(m2) && /MSFT/.test(m3.head ?? "") && m3.px === "410.00" && errs.length === 0, { m1, m2, m3, errs });
    await ctx.close(); }

  // 5 (F4) WORKING ORDERS: a line that comes over the lists moves every row; the hold starts with it
  for (const [layout, opts, q] of [DESK]) {
    console.log(`\n[5 WORKING ORDERS: a line that comes over the lists, under a press, ${layout}]`);
    // a cancel answered at once, then the list's re-read refused 2.2 s on: "Not updated" comes
    { const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [3, 2, 1] }; await book(p, st);
      await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
      const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); await sleep(1200);
      await p.$eval(cancelSel(layout, 2), (e) => e.scrollIntoView({ block: "center" })); await sleep(300); const at = await centre(p, cancelSel(layout, 2));
      st.list = [2200, "500"]; await p.mouse.click(at.x, at.y); const t = Date.now();
      await sleep(1600); const u0 = await underAt(p, at);   // past the hold after the cancel's answer (1.2 s)
      const line = await until(async () => (await p.$("#pf-orders-stale")) != null, 6000, 20), u1 = await underAt(p, at), ms = Date.now() - t;
      await sleep(100); await p.mouse.click(at.x, at.y); await sleep(1300);
      ck(`orders 3, 2 and 1 working; CANCEL of order 2, answered at once, the list's re-read refused 2.2 s on: 1.6 s on, ${u0} under the press; ${line ? `"Not updated" comes ${ms} ms on and puts ${u1} there` : `no "Not updated" in ${ms} ms (${u1} there)`}; a press there 0.1 s later cancels no other order (cancels sent: ${st.cancels.join(", ")})`,
        shown && line && st.cancels.join() === "2" && errs.length === 0, { u0, u1, cancels: st.cancels, errs });
      await ctx.close(); }
    // a cancel the server refuses: "Not cancelled" comes
    { const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [3, 2, 1], refuse: { 2: true } }; await book(p, st);
      await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
      const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); await sleep(1200);
      await p.$eval(cancelSel(layout, 2), (e) => e.scrollIntoView({ block: "center" })); await sleep(300); const at = await centre(p, cancelSel(layout, 2));
      await p.mouse.click(at.x, at.y);
      const line = await until(async () => /^Not cancelled/.test((await lines(p)).msg ?? ""), 5000, 20), u1 = await underAt(p, at), m = (await lines(p)).msg;
      await sleep(300); await p.mouse.click(at.x, at.y); await sleep(1300);
      ck(`  CANCEL of order 2, refused by the server (500): ${q2(m)} comes over the lists and puts ${u1} under the press; a press there 0.3 s later cancels no other order (cancels sent: ${st.cancels.join(", ")})`,
        shown && line && st.cancels.join() === "2" && errs.length === 0, { u1, m, cancels: st.cancels, errs });
      await ctx.close(); }
  }

  // 6 (F7) "Not updated"'s RETRY is a phone's 44-px tap
  for (const [layout, opts, q] of [["iPhone 13", PHONE[1], PHONE[2]], SE]) {
    console.log(`\n[6 "Not updated"'s RETRY on a phone, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [1] }; await book(p, st);
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector(`${cancelSel("phone", 1)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); await sleep(800);
    st.list = "500"; await p.click(cancelSel("phone", 1));
    const line = await until(async () => (await p.$("#pf-orders-stale .pf-link")) != null, 6000); await sleep(300);
    const r = await p.evaluate(() => { const e = document.querySelector("#pf-orders-stale .pf-link"); if (!e) return null; const x = e.getBoundingClientRect(); return { w: Math.round(x.width * 10) / 10, h: Math.round(x.height * 10) / 10 }; });
    ck(`${layout} (?phone=new), a cancel answered and the list's re-read refused: "Not updated"'s RETRY is a tap of 44 x 44 px or more (${r ? `${r.w} x ${r.h} px` : "no RETRY"})`, shown && line && r && r.w >= 44 && r.h >= 44 && errs.length === 0, { r, errs });
    await ctx.close();
  }

  // 7 (F6) one order's page: the cancel's answer stands for the read in what happened to it, as in its head
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[7 one order's page after its cancel, its read on its way, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [1] }; await book(p, st);
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders/1`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector("#pf-o-cancel:not([disabled])", { timeout: 10000 }).then(() => true, () => false); await sleep(800);
    st.list = [6000, "ok"]; st.one = [6000, "ok"]; await p.click("#pf-o-cancel");
    await until(() => st.cancels.length >= 1, 4000); await sleep(2500);
    const o = await p.evaluate((desk) => ({ head: (desk ? document.querySelector("#pf-order .phead .t") : document.querySelector("#pf-order")?.closest(".mp-sec")?.querySelector("h2 .aux"))?.textContent.replace(/\s+/g, " ").trim() ?? null, states: [...document.querySelectorAll("#pf-o-states > div")].map((e) => e.textContent.replace(/\s+/g, " ").trim()) }), layout === "desktop");
    ck(`CANCEL on order 1's page, answered at once, its reads 6 s away: 2.5 s on, its head says CANCELLED (${q2(o.head)}) and what happened to it the cancel by you after its acceptance (${o.states.map((s) => `"${s}"`).join(", ")})`,
      shown && / · CANCELLED$/.test(o.head ?? "") && o.states.length === 2 && /^Accepted .* · by you$/.test(o.states[0]) && /^Cancelled .* · by you$/.test(o.states[1]) && errs.length === 0, { o, errs });
    await ctx.close();
  }

  // 8 (the line's condition) and 9 (F5): WORKING ORDERS read again with no connection, then refused by a server that answers
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[8, 9 WORKING ORDERS read again with no connection, then refused, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [1] }; await book(p, st);
    const C = cancelSel(layout, 1);
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector(`${C}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); await sleep(1000);
    // the connection lost, the book's page opened and WORKING ORDERS again: what this device last read stands in
    st.off = true; await ctx.setOffline(true);
    await go(p, `#portfolio/${PF.id}`); await sleep(1200); await go(p, `#portfolio/${PF.id}/orders`);
    const off = await until(async () => (await lines(p, C)).kept != null, 8000); await sleep(600);
    const l0 = await lines(p, C);
    ck(`WORKING ORDERS read (${shown}), then read again with no connection: ${q2(l0.kept)}, and no "Not updated" line, which is a refusal's (${q2(l0.stale)})`,
      shown && off && new RegExp(`^Offline: what this device last read, as of ${STAMP}\\. A cancel needs the server\\.$`).test(l0.kept ?? "") && l0.stale === null && errs.length === 0, { l0, errs });
    // the connection back (the page asks again at its "online"), and the server refuses the list's read
    st.list = "500"; st.off = false; await ctx.setOffline(false);
    const back = await until(async () => (await lines(p, C)).stale != null, 6000); await sleep(1400);   // (past the hold the line's coming starts)
    const l1 = await lines(p, C);
    const exact = new RegExp(`^Not updated: your orders could not be read again \\(the Monitor's database could not be read\\)\\. The list is what this device last read, as of ${STAMP}\\. RETRY$`);
    ck(`  then the connection back and the list's read refused (500): no "Offline" line (${q2(l1.kept)}), ${q2(l1.stale)} with the time the bar gave offline (${stampOf(l0.bar)}), the bar ${q2(l1.bar)}, and CANCEL ${l1.cancel ?? "none"}`,
      back && l1.kept === null && exact.test(l1.stale ?? "") && stampOf(l1.stale) === stampOf(l0.bar) && DB_BAR.test(l1.bar ?? "") && stampOf(l1.bar) === stampOf(l0.bar) && l1.cancel === "live" && errs.length === 0, { l0, l1, errs });
    await ctx.close();
  }

  // 10 (R1, the re-check of the review) the book's page and the list of books: a kept copy that the server then refused to
  // read again says so, with RETRY, as ORDERS' list does (9), where it stood under "Offline"
  const BOOK_OFF = new RegExp(`^Offline: what this device last read, as of ${STAMP}\\. A change needs the server\\.$`), LIST_OFF = new RegExp(`^Offline: what this device last read, as of ${STAMP}\\.$`);
  const BOOK_STALE = new RegExp(`^Not updated: this portfolio could not be read again \\(the Monitor's database could not be read\\)\\. It is what this device last read, as of ${STAMP}\\. RETRY$`);
  const LIST_STALE = new RegExp(`^Not updated: your paper portfolios could not be read again \\(the Monitor's database could not be read\\)\\. The list is what this device last read, as of ${STAMP}\\. RETRY$`);
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[10 the book's page and the list of books read again with no connection, then refused, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [1] }; await book(p, st);
    // the line over the book or the list, kept or refused, RETRY in it, any line that says "Offline", and the bar
    const look = () => p.evaluate(() => { const t = (s) => document.querySelector(s)?.textContent.replace(/\s+/g, " ").trim() ?? null;
      return { kept: t("#pf-kept"), stale: t("#pf-stale"), retry: !!document.querySelector("#pf-stale button.pf-link"), offline: [...document.querySelectorAll("p")].filter((e) => /^\s*Offline\b/.test(e.textContent)).length, bar: t("#netbar") }; });
    await p.goto(LIVE + q + `#portfolio/${PF.id}`, { waitUntil: "networkidle" });
    const read = await p.waitForSelector("#pf-overview", { timeout: 10000 }).then(() => true, () => false); await sleep(800);
    for (const [what, hash, off, stale] of [["the book's page", `#portfolio/${PF.id}`, BOOK_OFF, BOOK_STALE], ["the list of books", "#portfolio/all", LIST_OFF, LIST_STALE]]) {
      // the connection lost, the page opened again: what this device last read stands in, under "Offline"
      st.off = true; await ctx.setOffline(true);
      await go(p, "#news"); await sleep(600); await go(p, hash);
      const k = await until(async () => (await look()).kept != null, 8000); const l0 = await look();
      // the connection back (the page asks again at its "online"), and the server refuses the read
      st.books = "500"; st.off = false; await ctx.setOffline(false);
      const back = await until(async () => (await look()).stale != null, 6000); await sleep(300); const l1 = await look();
      ck(`${what} read (${read}), then read again with no connection: ${q2(l0.kept)}; the connection back and the read refused (500): ${q2(l1.stale)}${l1.retry ? "" : " (no RETRY)"}, with the time of the line before (${stampOf(l0.kept)}), no "Offline" line (${l1.offline}), and the bar ${q2(l1.bar)}`,
        read && k && off.test(l0.kept ?? "") && back && l1.kept === null && stale.test(l1.stale ?? "") && l1.retry && stampOf(l1.stale) === stampOf(l0.kept) && l1.offline === 0 && DB_BAR.test(l1.bar ?? "") && errs.length === 0, { l0, l1, errs });
      st.books = "ok";
    }
    await ctx.close();
  }

  // 11 (R2) WORKING ORDERS: the rows moved by a line over the lists that the hold did not count, the markets line going as
  // Tokyo opens (at the page's next drawing) and the book's kept line going as the book's read lands after the list's
  {
    const [layout, opts, q] = DESK;
    console.log(`\n[11 WORKING ORDERS: the markets line, then the book's kept line, going under a press, ${layout}]`);
    // the markets line: orders 2 and 1 working in Tokyo, closed, its opening a few seconds on; past it, the page drawn
    // again (it hears the connection's "online", as any event that draws it)
    { const { ctx, p, errs } = await fresh(b, opts); const opens = Date.now() + 7000;
      const st = { ids: [2, 1], markets: { TSE: { state: "closed", now: false, at: new Date(opens).toISOString(), words: "Tokyo is closed: from the opening auction (stand-in words)" } } }; await book(p, st);
      await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
      const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false);
      const m0 = (await p.$("#pf-orders-markets")) != null, t0 = ((opens - Date.now()) / 1000).toFixed(1);
      await sleep(opens - Date.now() + 200); const at = await centre(p, cancelSel(layout, 2)), m1 = (await p.$("#pf-orders-markets")) != null, live = (await underAt(p, at)) === "order 2's CANCEL, live";
      await p.evaluate(() => window.dispatchEvent(new Event("online"))); await sleep(100);
      const m2 = (await p.$("#pf-orders-markets")) != null, u1 = await underAt(p, at);
      await p.mouse.click(at.x, at.y); await sleep(1300);
      ck(`orders 2 and 1 working in Tokyo, closed, its opening ${t0} s on: the markets line drawn (${m0}), and past the opening, still drawn (${m1}), order 2's CANCEL live under the press (${live}); the page drawn again: the line gone (${!m2}), ${u1} under the press 0.1 s on; a press there cancels no order (cancels sent: ${st.cancels.join(", ") || "none"})`,
        shown && m0 && m1 && live && !m2 && st.cancels.length === 0 && errs.length === 0, { u1, cancels: st.cancels, errs });
      await ctx.close(); }
    // the book's kept line: kept copies drawn with no connection; the connection back, the list read again at once and the
    // book 3 s later
    { const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [2, 1] }; await book(p, st);
      await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
      const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false);
      await sleep(800);
      st.off = true; await ctx.setOffline(true);
      await go(p, "#news"); await sleep(600); await go(p, `#portfolio/${PF.id}/orders`);
      const off = await until(async () => (await lines(p)).kept != null && (await p.$("#pf-kept")) != null, 8000);
      st.books = [3000, "ok"]; st.off = false; await ctx.setOffline(false); const t = Date.now();
      await sleep(2200); const at = await centre(p, cancelSel(layout, 2)), live = (await underAt(p, at)) === "order 2's CANCEL, live", k1 = (await p.$("#pf-kept")) != null;
      const gone = await until(async () => (await p.$("#pf-kept")) == null, 4000, 20), ms = Date.now() - t; await sleep(60);
      const u1 = await underAt(p, at); await p.mouse.click(at.x, at.y); await sleep(1300);
      ck(`  orders 2 and 1 read, drawn again with no connection under the book's "Offline" line (${off}); the connection back, the list answered at once and the book 3 s on: 2.2 s on, the line still drawn (${k1}) and order 2's CANCEL live under the press (${live}); the line gone ${gone ? `${ms} ms on` : "never"}, ${u1} under the press; a press there cancels no order (cancels sent: ${st.cancels.join(", ") || "none"})`,
        shown && off && k1 && live && gone && st.cancels.length === 0 && errs.length === 0, { u1, cancels: st.cancels, errs });
      await ctx.close(); }
  }

  // 12 (R2) a computer's drawer, beside the lists, is no row a line over them moves: its CANCEL is not held by one
  {
    const [layout, opts, q] = DESK;
    console.log(`\n[12 one order's drawer beside WORKING ORDERS while a line over the lists comes and goes, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [2, 1] }; await book(p, st);
    const look = () => p.evaluate(() => { const c = document.querySelector("#pf-o-cancel"); return { drawer: c ? (c.disabled ? "held" : "live") : "none", y: c ? Math.round(c.getBoundingClientRect().y) : null, rows: [...document.querySelectorAll("#pf-working .pf-cancel")].map((e) => (e.disabled ? "held" : "live")).join(", "), msg: document.querySelector("#pf-orders-msg")?.textContent.replace(/\s+/g, " ").trim() ?? null }; });
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders/1`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector("#pf-o-cancel:not([disabled])", { timeout: 10000 }).then(() => true, () => false); await sleep(1300);
    const l0 = await look();
    st.off = true; await ctx.setOffline(true);
    const came = await until(async () => (await look()).msg != null, 4000); await sleep(1000);
    st.off = false; await ctx.setOffline(false); const t = Date.now();
    const went = await until(async () => (await look()).msg == null, 3000, 20); await sleep(100);
    const l1 = await look(), ms = Date.now() - t;
    await p.evaluate(() => document.querySelector("#pf-o-cancel")?.click());   // (a DOM click: headless hit-testing of the sticky drawer is unreliable)
    await until(() => st.cancels.length > 0, 1500);
    ck(`order 1's drawer open beside the lists; the connection lost (${came ? "a line over the lists came" : "no line came"}) and back (${went ? "the line gone" : "the line still drawn"}): ${ms} ms on, the lists' CANCELs ${l1.rows || "none"}, the drawer's CANCEL ${l1.drawer} where it stood (y ${l0.y} and ${l1.y}), and a press on it (a DOM click: headless hit-testing of the sticky drawer is unreliable) sends a cancel of order 1 (cancels sent: ${st.cancels.join(", ") || "none"})`,
      shown && came && went && /^held(, held)*$/.test(l1.rows) && l1.drawer === "live" && l0.y === l1.y && st.cancels.join() === "1" && errs.length === 0, { l0, l1, cancels: st.cancels, errs });
    await ctx.close();
  }
  // 13 (the final review of STALE-1) the hold told by the lines drawn: a second line going within the hold holds anew; one
  // order's page on a phone, opened, holds nothing; nor does a drawing after the window has moved the rows (the hold measured
  // where the CANCELs stood, from one drawing to the next, as first written by the re-check, did each of these)
  {
    const [layout, opts, q] = DESK;
    console.log(`\n[13 the hold, told by the lines drawn: two lines going 1 s apart, ${layout}]`);
    { const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [3, 2, 1] }; await book(p, st);
      await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
      const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false);
      await sleep(800);
      st.off = true; await ctx.setOffline(true);
      await go(p, "#news"); await sleep(600); await go(p, `#portfolio/${PF.id}/orders`);
      const off = await until(async () => (await lines(p)).kept != null && (await p.$("#pf-kept")) != null, 8000); await sleep(1200);
      // the connection back: the book answered at once, the list 1 s later; each takes its "Offline" line away
      st.list = [1000, "ok"]; st.off = false; await ctx.setOffline(false);
      const first = await until(async () => (await p.$("#pf-kept")) == null, 4000, 10); await sleep(150);
      const at = await centre(p, cancelSel(layout, 2));
      const t = Date.now(), second = await until(async () => (await lines(p)).kept == null, 4000, 10), ms = Date.now() - t;
      await sleep(400); const u1 = await underAt(p, at); await p.mouse.click(at.x, at.y); await sleep(1500);
      ck(`orders 3, 2 and 1 drawn again with no connection under both "Offline" lines (${off}); the connection back, the book's line going first (${first}) and ORDERS' own ${second ? `${ms} ms later` : "never"}: 0.4 s after the second, ${u1} where order 2's CANCEL stood between them; a press there cancels no order (cancels sent: ${st.cancels.join(", ") || "none"})`,
        shown && off && first && second && ms >= 600 && /held$/.test(u1) && st.cancels.length === 0 && errs.length === 0, { u1, ms, cancels: st.cancels, errs });
      await ctx.close(); }
    // the window made narrower moves the rows with no line coming or going: the next drawing holds nothing
    { console.log(`\n[13 the hold, told by the lines drawn: the window resized, then the page drawn again, ${layout}]`);
      const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [3, 2, 1] }; await book(p, st);
      await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
      const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false);
      await sleep(1500); const y0 = (await centre(p, cancelSel(layout, 2)))?.y;
      await p.setViewportSize({ width: 1100, height: 900 }); await sleep(1500); const y1 = (await centre(p, cancelSel(layout, 2)))?.y;
      await p.evaluate(() => window.dispatchEvent(new Event("online"))); await sleep(150);
      const all = await p.evaluate(() => [...document.querySelectorAll("#pf-working .pf-cancel")].map((e) => (e.disabled ? "held" : "live")).join(", "));
      ck(`orders 3, 2 and 1 drawn, the window made narrower (order 2's CANCEL at y ${y0}, then ${y1}), the page then drawn again (the connection's "online"): 0.15 s on, the CANCELs ${all}, none held for a move no line made`,
        shown && y0 != null && y1 != null && y0 !== y1 && all === "live, live, live" && errs.length === 0, { y0, y1, all, errs });
      await ctx.close(); }
  }
  {
    const [layout, opts, q] = PHONE;
    console.log(`\n[13 one order's page opened on a phone, its read 0.6 s away, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [3, 2, 1] }; await book(p, st);
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector(`${cancelSel(layout, 2)}:not([disabled])`, { timeout: 10000 }).then(() => true, () => false);
    await sleep(1500); st.one = [600, "ok"];
    await p.click(`#pf-working .pfp-order[data-order='2'] a`);
    const drawn = await until(() => p.evaluate(() => !!document.querySelector("#pf-o-cancel")), 6000, 5);
    const held = await p.evaluate(() => document.querySelector("#pf-o-cancel")?.disabled ?? null);
    await p.tap("#pf-o-cancel").catch(() => {}); await until(() => st.cancels.length > 0, 1500);
    ck(`order 2 opened from WORKING ORDERS, its read 0.6 s away: its Cancel drawn (${drawn}) ${held ? "held" : "live"} as it is drawn, and a tap at once sends its cancel (cancels sent: ${st.cancels.join(", ") || "none"})`,
      shown && drawn && held === false && st.cancels.join() === "2" && errs.length === 0, { held, cancels: st.cancels, errs });
    await ctx.close();
  }
  // 14 (the final review of STALE-1) the list of books shown from this device's copy, its next read the server's paper
  // switch off (404): the read's sentence with RETRY, where the reader kept the copy's time with no rows and the page said
  // "loading…" for as long as it stood (on main too); and on a phone the book's "Not updated" line stands where its
  // "Offline" line stood, where it sat 8 px further left, against the tab row
  {
    const [layout, opts, q] = DESK;
    console.log(`\n[14 the list of books kept on this device, then the paper switch off, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [2, 1] }; await book(p, st);
    await p.goto(LIVE + q + "#portfolio/all", { waitUntil: "networkidle" });
    const shown = await until(async () => (await p.$("#pf-list")) != null, 10000);
    st.off = true; await ctx.setOffline(true); await go(p, `#portfolio/${PF.id}`); await sleep(800); await go(p, "#portfolio/all");
    const kept = await until(async () => (await p.$("#pf-kept")) != null, 8000);
    st.lst = "404"; st.off = false; await ctx.setOffline(false);
    const said = await until(async () => (await p.$("#pf-read-error")) != null, 8000); await sleep(300);
    const s1 = await p.evaluate(() => ({ err: document.querySelector("#pf-read-error")?.textContent.replace(/\s+/g, " ").trim() ?? null, loading: /loading…/.test(document.body.innerText) }));
    ck(`the list of books read, then drawn again from this device with no connection (${kept}); the connection back and the list answered 404, the paper switch off: ${q2(s1.err)}${s1.loading ? ", and \"loading…\" still drawn" : ""}`,
      shown && kept && said && s1.err === "Your paper portfolios could not be read: Paper portfolios are not available yet. Nothing in them has changed. RETRY" && !s1.loading && errs.length === 0, { s1, errs });
    await ctx.close();
  }
  {
    const [layout, opts, q] = PHONE;
    console.log(`\n[14 the book's "Not updated" line where its "Offline" line stood, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts); const st = { ids: [2, 1] }; await book(p, st);
    const geo = (sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), pv = e.previousElementSibling?.getBoundingClientRect(); return { left: Math.round(r.left), gap: pv ? Math.round(r.top - pv.bottom) : null }; }, sel);
    await p.goto(LIVE + q + `#portfolio/${PF.id}`, { waitUntil: "networkidle" });
    const shown = await until(async () => (await p.$("#pf-strip")) != null, 10000);
    st.off = true; await ctx.setOffline(true); await go(p, "#portfolio/all"); await sleep(800); await go(p, `#portfolio/${PF.id}`);
    const kept = await until(async () => (await p.$("#pf-kept")) != null, 8000); const g0 = await geo("#pf-kept");
    st.books = "500"; st.off = false; await ctx.setOffline(false);
    const stale = await until(async () => (await p.$("#pf-stale")) != null, 8000); const g1 = await geo("#pf-stale");
    ck(`a book drawn from this device with no connection, its "Offline" line ${g0 ? `${g0.left} px from the left, ${g0.gap} px under the tab row` : "not drawn"} (${kept}); the connection back and its read refused: "Not updated" ${g1 ? `${g1.left} px from the left, ${g1.gap} px under the tab row` : "not drawn"}, where the "Offline" line stood`,
      shown && kept && stale && g0 && g1 && g0.left === g1.left && g0.gap === g1.gap && errs.length === 0, { g0, g1, errs });
    await ctx.close();
  }
  // 15 (STALE-2, the final check of ERR-2) a piece removed since it was kept on this device answers 404, "Not found"; asked
  // again (the app's refresh asks a refused read again) with its answer slow, the slow wait put the kept copy over "Not
  // found" until the 404 came back (on main too)
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[15 a removed piece kept on this device, asked again slowly, ${layout}]`);
    const how = {};
    const { ctx, p, errs } = await fresh(b, opts, () => { window.__doc = []; new MutationObserver(() => { const d = !!document.querySelector('.panel[data-k="report"] .brnar h2, .mp-doc .brnar'); const z = window.__doc; if (z[z.length - 1] !== d) z.push(d); }).observe(document, { subtree: true, childList: true }); });
    await research(p, how);
    await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
    const read = await until(async () => piece(await view(p, layout), 1, layout), 10000), kept = await keptIn(p, '-|report|{"id":1}');
    await go(p, "#research/report:2"); await until(async () => piece(await view(p, layout), 2, layout), 8000);
    how["report:1"] = "404"; await go(p, "#research/report:1");
    const gone = await until(async () => (await view(p, layout)).title === "Not found", 8000);
    how["report:1"] = ["slow", 2500, "404"]; const mark = await p.evaluate(() => window.__doc.length);
    await p.evaluate(() => window.dispatchEvent(new Event("om:refresh"))); await sleep(3500);
    const after = await p.evaluate((m) => window.__doc.slice(m), mark), v = await view(p, layout);
    ck(`report 1 read and kept (${read}, ${kept}), report 2 read, then report 1 again, removed since: ${said(v)} (${gone}); asked again by the app's refresh, its 404 2.5 s away: the piece's kept copy ${after.includes(true) ? "drawn over it" : "never drawn"}, then ${said(v)}`,
      read && kept && gone && !after.includes(true) && v.title === "Not found" && errs.length === 0, { after, v, errs });
    await ctx.close(); }

  // 15b (STALE-2's final check) the 404 holds past the panel: RESEARCH left for MARKETS and opened again, then the page
  // reloaded, report 1 asked each time with no answer: "Not read", the removed piece's kept copy never drawn (it was, under
  // "No connection. Data from …", on main too: the copy stayed on the device and the panel's memory of the 404 went with it)
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[15b a removed piece, RESEARCH opened again and the page reloaded with no answer, ${layout}]`);
    const how = {};
    const { ctx, p, errs } = await fresh(b, opts, () => { window.__doc = []; new MutationObserver(() => { const d = !!document.querySelector('.panel[data-k="report"] .brnar h2, .mp-doc .brnar'); const z = window.__doc; if (z[z.length - 1] !== d) z.push(d); }).observe(document, { subtree: true, childList: true }); });
    await research(p, how);
    await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
    const key = '-|report|{"id":1}';
    const read = await until(async () => piece(await view(p, layout), 1, layout), 10000), kept = await keptIn(p, key);
    await go(p, "#research/report:2"); await until(async () => piece(await view(p, layout), 2, layout), 8000);
    how["report:1"] = "404"; await go(p, "#research/report:1");
    const gone = await until(async () => (await view(p, layout)).title === "Not found", 8000); await sleep(300);
    const left = await keptNow(p, key);
    how["report:1"] = "cut"; await go(p, "#market"); await sleep(600);
    const mark = await p.evaluate(() => window.__doc.length);
    await go(p, "#research/report:1"); await sleep(2500);
    const back = await p.evaluate((m) => window.__doc.slice(m), mark), v1 = await view(p, layout);
    await p.reload({ waitUntil: "domcontentloaded" }); await sleep(3500);
    const re = await p.evaluate(() => window.__doc), v2 = await view(p, layout);
    ck(`report 1 read and kept (${read}, ${kept}), report 2 read, then report 1 again, removed since: "Not found" (${gone}), its copy on the device ${left ? "still" : "gone"}; MARKETS, then RESEARCH again with no answer: the piece ${back.includes(true) ? "drawn" : "never drawn"}, ${said(v1)}; the page reloaded with no answer: the piece ${re.includes(true) ? "drawn" : "never drawn"}, ${said(v2)}`,
      read && kept && gone && !left && !back.includes(true) && !v1.doc && !!v1.title && !re.includes(true) && !v2.doc && !!v2.title && errs.length === 0, { back, v1, re, v2, errs });
    await ctx.close(); }

  // 15c (STALE-2's second final check) a kept copy on screen goes when the newest answer of its request is a 404 that
  // lands for an ask the panel left: report 1 asked (its 404 6 s away), its kept copy drawn at the slow wait; report 2,
  // then report 1 again, slow and then no answer, its kept copy drawn at the slow wait; the first ask's 404 lands: the copy
  // goes, and the ask on its way fails: "Not read" (it kept the removed piece under "No connection. Data from …", on main too)
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[15c a kept copy on screen when an abandoned ask's 404 lands, ${layout}]`);
    const how = {};
    const { ctx, p, errs } = await fresh(b, opts);
    await research(p, how);
    await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
    const read = await until(async () => piece(await view(p, layout), 1, layout), 10000), kept = await keptIn(p, '-|report|{"id":1}');
    await go(p, "#research/report:2"); await until(async () => piece(await view(p, layout), 2, layout), 8000);
    how["report:1"] = ["slow", 6000, "404"]; const t0 = Date.now(); await go(p, "#research/report:1"); await sleep(1900);
    const v0 = await view(p, layout);
    await go(p, "#research/report:2"); await until(async () => piece(await view(p, layout), 2, layout), 1500);
    how["report:1"] = ["slow", 6000, "cut"]; await go(p, "#research/report:1"); await sleep(1900);
    const v1 = await view(p, layout), early = Date.now() - t0 < 6000;
    await sleep(Math.max(0, t0 + 6800 - Date.now())); const v2 = await view(p, layout), before = !piece(await view(p, layout), 1, layout) && Date.now() - t0 < 7900;
    await sleep(3500); const v3 = await view(p, layout);
    ck(`report 1 read and kept (${read}, ${kept}); asked, its 404 6 s away: at the slow wait ${said(v0)}; report 2, then report 1 again, slow, no answer 6 s away: at the slow wait ${said(v1)} (before the first 404: ${early}); the first ask's 404 lands: ${said(v2)} (before the ask on its way fails: ${before}); the ask on its way fails: ${said(v3)}`,
      read && kept && piece(v0, 1, layout) && piece(v1, 1, layout) && early && !v2.doc && before && !v3.doc && v3.title === "Not read" && errs.length === 0, { v0, v1, v2, v3, errs });
    await ctx.close(); }

  // 15d (STALE-2's third check) the 404 reaches every panel of the request: report 1 asked (its 404 6 s away), RESEARCH
  // left for MARKETS and opened again, its ask refused at once, the kept copy drawn under the database's words; the first
  // ask's 404 lands: the copy goes, "Not found", the panel taking it as its own ask's answer (its fourth check; it stayed
  // until the app's next refresh, on main too)
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[15d a kept copy in RESEARCH opened again when an abandoned ask's 404 lands, ${layout}]`);
    const how = {};
    const { ctx, p, errs } = await fresh(b, opts);
    await research(p, how);
    await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
    const read = await until(async () => piece(await view(p, layout), 1, layout), 10000), kept = await keptIn(p, '-|report|{"id":1}');
    await go(p, "#research/report:2"); await until(async () => piece(await view(p, layout), 2, layout), 8000);
    how["report:1"] = ["slow", 6000, "404"]; const t0 = Date.now(); await go(p, "#research/report:1"); await sleep(500);
    await go(p, "#market"); await sleep(500); how["report:1"] = "500"; await go(p, "#research/report:1");
    const drawn = await until(async () => piece(await view(p, layout), 1, layout), 3000), v0 = await view(p, layout), early = Date.now() - t0 < 5500;
    await sleep(Math.max(0, t0 + 7500 - Date.now())); const v1 = await view(p, layout);
    ck(`report 1 read and kept (${read}, ${kept}); asked, its 404 6 s away; MARKETS, then RESEARCH again, refused at once: ${said(v0)} (${drawn}, before the 404: ${early}); the 404 lands: ${said(v1)}`,
      read && kept && drawn && early && !v1.doc && v1.title === "Not found" && errs.length === 0, { v0, v1, errs });
    await ctx.close(); }
  // 15e (STALE-2's third check) an answer to an ask the panel left is drawn: report 1 asked (its answer, a new text, 4 s
  // away), report 2, then report 1 again, refused: its kept copy under the database's words; the left ask's answer lands:
  // the new text, fresh (it stayed until the app's next refresh, on main too)
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[15e an answer to an ask RESEARCH left, ${layout}]`);
    const how = {};
    const { ctx, p, errs } = await fresh(b, opts);
    await research(p, how);
    await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
    const read = await until(async () => piece(await view(p, layout), 1, layout), 10000), kept = await keptIn(p, '-|report|{"id":1}');
    await go(p, "#research/report:2"); await until(async () => piece(await view(p, layout), 2, layout), 8000);
    how["report:1"] = ["slow", 4000, "v2"]; const t0 = Date.now(); await go(p, "#research/report:1"); await sleep(600);
    await go(p, "#research/report:2"); await until(async () => piece(await view(p, layout), 2, layout), 2000);
    how["report:1"] = "500"; await go(p, "#research/report:1");
    const drawn = await until(async () => piece(await view(p, layout), 1, layout), 3000), t1 = await docText(p, layout), early = Date.now() - t0 < 3800, asks0 = how.__asks.length;
    await sleep(Math.max(0, t0 + 6000 - Date.now())); const t2 = await docText(p, layout), again = how.__asks.slice(asks0).filter((x) => x === 1).length;
    ck(`report 1 read and kept (${read}, ${kept}); asked, its new text 4 s away; report 2, then report 1 again, refused: its kept copy (${drawn}, the new text ${t1.includes("PIECE-1-v2") ? "drawn" : "not drawn"}, before it lands: ${early}); the left ask's answer lands: the new text ${t2.includes("PIECE-1-v2") ? "drawn" : "not drawn"}, report 1 asked again ${again} time(s) (its fifth check: the panel that drew it asked again at once)`,
      read && kept && drawn && early && !t1.includes("PIECE-1-v2") && t2.includes("PIECE-1-v2") && again === 0 && errs.length === 0, { again, errs });
    await ctx.close(); }

  // 15f (STALE-2's fourth check) a panel's own 404 over the kept copy its slow wait drew goes straight to "Not found",
  // recorded at every change: a "Loading" was drawn between (the panel heard its own 404 before its fill)
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[15f a kept copy at the slow wait, then its own 404, ${layout}]`);
    const how = {};
    const { ctx, p, errs } = await fresh(b, opts, () => { window.__st = []; new MutationObserver(() => { const d = !!document.querySelector('.panel[data-k="report"] .brnar h2, .mp-doc .brnar'); const e = document.querySelector('.panel[data-k="report"] .empty b, .mp-doc .empty b'); const v = d ? "doc" : e ? e.textContent : "none"; const z = window.__st; if (z[z.length - 1] !== v) z.push(v); }).observe(document, { subtree: true, childList: true, characterData: true }); });
    await research(p, how);
    await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
    const read = await until(async () => piece(await view(p, layout), 1, layout), 10000), kept = await keptIn(p, '-|report|{"id":1}');
    await go(p, "#research/report:2"); await until(async () => piece(await view(p, layout), 2, layout), 8000);
    how["report:1"] = ["slow", 3000, "404"]; const mark = await p.evaluate(() => window.__st.length); await go(p, "#research/report:1");
    const gone = await until(async () => (await view(p, layout)).title === "Not found", 8000); await sleep(300);
    const seq = await p.evaluate((m) => window.__st.slice(m), mark), first = seq.indexOf("doc"), after = first < 0 ? [] : seq.slice(first + 1);
    ck(`report 1 read and kept (${read}, ${kept}), report 2, then report 1 again, its 404 3 s away: drawn ${JSON.stringify(seq)}; after the kept copy ${JSON.stringify(after)}`,
      read && kept && gone && first >= 0 && after.length > 0 && after.every((x) => x === "Not found") && errs.length === 0, { seq, errs });
    await ctx.close(); }

  // 15g (STALE-2's fifth check) a device that keeps nothing (the site's data blocked): an answer heard by RESEARCH opened
  // again is held in its memory as its own answer is, so report 2 and back with the read refused draws it under the
  // database's words (it said "Not read": only the panel that asked, gone with its tab, held it)
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[15g a device that keeps nothing, an answer heard by RESEARCH opened again, ${layout}]`);
    const how = {};
    const { ctx, p, errs } = await fresh(b, opts, () => { Object.defineProperty(window, "indexedDB", { configurable: true, get() { throw new DOMException("The site's data is blocked", "SecurityError"); } }); });
    await research(p, how);
    await p.goto(LIVE + q + "#research/report:2", { waitUntil: "networkidle" });
    const read = await until(async () => piece(await view(p, layout), 2, layout), 10000);
    how["report:1"] = ["slow", 3000, "v2"]; const t0 = Date.now(); await go(p, "#research/report:1"); await sleep(400);
    await go(p, "#market"); await sleep(400); how["report:1"] = "500"; await go(p, "#research/report:1");
    const notRead = await until(async () => (await view(p, layout)).title === "Not read", 2500), early = Date.now() - t0 < 2900;
    const heard = await until(async () => (await docText(p, layout)).includes("PIECE-1-v2"), 4000);
    await go(p, "#research/report:2"); await until(async () => piece(await view(p, layout), 2, layout), 4000);
    await go(p, "#research/report:1"); await sleep(1200); const v = await view(p, layout), t = await docText(p, layout);
    ck(`the site's data blocked, report 2 read (${read}); report 1 asked (its new text 3 s away), MARKETS, RESEARCH again, refused: "Not read" (${notRead}, before it lands: ${early}); the answer lands and is drawn (${heard}); report 2, then report 1 again, refused: ${t.includes("PIECE-1-v2") ? "the new text" : said(v)}`,
      read && notRead && early && heard && t.includes("PIECE-1-v2") && v.title !== "Not read" && errs.length === 0, { v, errs });
    await ctx.close(); }

  // 16 (STALE-2) EQUITIES while a newly picked index's statistics are on their way draws the last index's, as STALE-1
  // keeps them (a panel that draws the last answer until the new one lands): their count and their currency are named by
  // the list they are of, never the new one's (on main the strip read "225 of 225 S&P 500 members priced" over NIKKEI
  // 225's, and FLOW BY SECTOR "USD" over its yen). The statistics are the mock's own (lib/mock.ts), as the page makes them
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[16 EQUITIES, the S&P 500 picked while its statistics are on their way, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts);
    await p.goto(LIVE + q + "#research", { waitUntil: "domcontentloaded" });
    const M = await p.evaluate(async () => { const m = await import("/orrery-market-monitor/src/lib/mock.ts"); return { NK225: m.mockAction("index_stats", { idx: "NK225" }), SP500: m.mockAction("index_stats", { idx: "SP500" }) }; });
    let open; const gate = new Promise((res) => { open = res; });
    await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams, a = u.get("action");
      if (a === "jp_shorts") return r.abort("internetdisconnected").catch(() => {});
      if (a === "breadth_history") return send(r, 200, { rows: [] });
      if (a === "index_stats") { const idx = u.get("idx"); if (idx === "SP500") await gate; return send(r, 200, M[idx] ?? { idx, rows: [] }); }
      return r.fallback(); });
    await go(p, "#equities/nk225");
    const pc = layout === "desktop";
    const look = () => p.evaluate((pc) => { const t = (e) => e?.textContent.replace(/\s+/g, " ").trim() ?? null;
      const flow = pc ? document.querySelector('.panel[data-k="eq-flow"] .phead') : [...document.querySelectorAll(".mp-sec > h2")].find((h) => /^Flow by sector/.test(h.textContent));
      return { count: t(document.querySelector(pc ? ".ix-cnt" : ".mp-note.first")), flow: t(flow) }; }, pc);
    const nk = await until(async () => /225 of 225/.test((await look()).count ?? ""), 10000);
    await pick(p, "Index", "spx"); await sleep(1200); const w = await look();
    open(); const sp = await until(async () => /503/.test((await look()).count ?? ""), 10000); const a = await look();
    ck(`NIKKEI 225's statistics drawn (${nk}), then the S&P 500 picked, its statistics on their way: the count "${w.count}" and FLOW BY SECTOR "${w.flow}", NIKKEI 225's; answered (${sp}): "${a.count}" and "${a.flow}"`,
      nk && sp && !/S&P 500/.test(w.count ?? "") && /JPY/.test(w.flow ?? "") && !/USD/.test(w.flow ?? "") && /USD/.test(a.flow ?? "") && errs.length === 0, { w, a, errs });
    await ctx.close(); }
  // 16e (STALE-2's third check) MARKET BREADTH's history beside the statistics on hand is their list's: the S&P 500 picked
  // from NIKKEI 225, its statistics on their way and its history answered: no S&P 500 history ("83%") beside NIKKEI 225's
  // figures and labels; answered, the S&P 500's (on main the S&P 500's history stood under "today's 225 members")
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[16e EQUITIES' MARKET BREADTH, the S&P 500 picked while its statistics are on their way, its history answered, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts);
    await p.goto(LIVE + q + "#research", { waitUntil: "domcontentloaded" });
    const M = await p.evaluate(async () => { const m = await import("/orrery-market-monitor/src/lib/mock.ts"); return { NK225: m.mockAction("index_stats", { idx: "NK225" }), SP500: m.mockAction("index_stats", { idx: "SP500" }) }; });
    const hist = (n, share) => { const rows = []; for (let i = 1100; i >= 0; i--) { const d = new Date(Date.now() - i * 86400e3); if (d.getUTCDay() === 0 || d.getUTCDay() === 6) continue; const k = Math.round(n * share); rows.push({ d: d.toISOString().slice(0, 10), n, adv: k, dec: n - k, above50: k, above200: k, new_hi: 1, new_lo: 1 }); } return rows; };
    const H = { NK225: hist(225, 0.17), SP500: hist(503, 0.83) };
    let open; const gate = new Promise((res) => { open = res; });
    await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams, a = u.get("action");
      if (a === "jp_shorts") return r.abort("internetdisconnected").catch(() => {});
      if (a === "breadth_history") { const idx = u.get("idx"); return send(r, 200, { idx, rows: H[idx] ?? [] }); }
      if (a === "index_stats") { const idx = u.get("idx"); if (idx === "SP500") await gate; return send(r, 200, M[idx] ?? { idx, rows: [] }); }
      return r.fallback(); });
    await go(p, "#equities/nk225");
    const pc = layout === "desktop";
    const look = () => p.evaluate((pc) => { const t = (e) => e?.textContent.replace(/\s+/g, " ").trim() ?? "";
      if (pc) { const tr = [...document.querySelectorAll("tr")].find((x) => t(x.firstElementChild) === "Above 50D, window start"); return { count: t(document.querySelector(".ix-cnt")), start: tr ? [...tr.children].slice(1).map(t) : null, chart: !!document.querySelector(".brchart .uplot") }; }
      const sub = [...document.querySelectorAll(".mp-sub")].find((x) => /^Where breadth stood/.test(x.textContent)), tb = sub?.nextElementSibling;
      return { count: t(document.querySelector(".mp-note.first")), start: tb ? [...tb.querySelectorAll("tbody tr")].map((r) => t(r.children[1])) : null }; }, pc);
    const nk = await until(async () => { const x = await look(); return /225 of 225/.test(x.count) && !!x.start && x.start.includes("17%"); }, 10000); const a0 = await look();
    await pick(p, "Index", "spx"); await sleep(1500); const w = await look();
    open(); const sp = await until(async () => { const x = await look(); return /503 of 503/.test(x.count) && !!x.start && x.start.includes("83%"); }, 10000); const a1 = await look();
    // (on a computer the three-year chart too: none drawn while the history is another list's, its re-check)
    ck(`NIKKEI 225 with its history (${nk}): window start ${JSON.stringify(a0.start)}${pc ? `, chart ${a0.chart}` : ""}; the S&P 500 picked, its statistics on their way, its history answered: "${w.count}", window start ${JSON.stringify(w.start)}${pc ? `, chart ${w.chart}` : ""}; answered (${sp}): ${JSON.stringify(a1.start)}${pc ? `, chart ${a1.chart}` : ""}`,
      nk && sp && /225 of 225/.test(w.count) && !!w.start && !w.start.includes("83%") && (!pc || (a0.chart && !w.chart && a1.chart)) && errs.length === 0, { a0, w, a1, errs });
    await ctx.close(); }
  // 16b (STALE-2's review) the same for everything else that names the statistics: the members' credit in SCREENER's head
  // and the STAND-IN badge. From the S&P 500 to NASDAQ COMP (the Nasdaq 100's list standing in), its statistics on their
  // way: SCREENER's head as it was on the S&P 500's page, and no STAND-IN over the S&P 500's own list (on main: Nasdaq's
  // credit and STAND-IN over the S&P 500's 503 names); answered, NASDAQ's credit and STAND-IN
  for (const [layout, opts, q] of [DESK, PHONE]) {
    console.log(`\n[16b EQUITIES, NASDAQ COMP picked from the S&P 500 while its statistics are on their way, ${layout}]`);
    const { ctx, p, errs } = await fresh(b, opts);
    await p.goto(LIVE + q + "#research", { waitUntil: "domcontentloaded" });
    const M = await p.evaluate(async () => { const m = await import("/orrery-market-monitor/src/lib/mock.ts"); return { SP500: m.mockAction("index_stats", { idx: "SP500" }), NDX: m.mockAction("index_stats", { idx: "NDX" }) }; });
    let open; const gate = new Promise((res) => { open = res; });
    await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams, a = u.get("action");
      if (a === "breadth_history") return send(r, 200, { rows: [] });
      if (a === "index_stats") { const idx = u.get("idx"); if (idx === "NDX") await gate; return send(r, 200, M[idx] ?? { idx, rows: [] }); }
      return r.fallback(); });
    await go(p, "#equities/spx");
    const pc = layout === "desktop";
    const look = () => p.evaluate((pc) => { const t = (e) => e?.textContent.replace(/\s+/g, " ").trim() ?? null;
      const scr = pc ? document.querySelector('.panel[data-k="eq-screener"] .phead') : [...document.querySelectorAll(".mp-sec > h2")].find((h) => /^Screener/.test(h.textContent));
      const where = pc ? document.querySelector("#grid") ?? document.body : document.querySelector(".mp-head");
      return { count: t(document.querySelector(pc ? ".ix-cnt" : ".mp-note.first")), screener: t(scr), standIn: where ? [...where.querySelectorAll(".badge.proxy")].filter((x) => /STAND-IN/.test(x.textContent)).length : null }; }, pc);
    const sp = await until(async () => /503 of 503/.test((await look()).count ?? ""), 10000); await sleep(400); const b0 = await look();
    await pick(p, "Index", "ixic"); await sleep(1200); const w = await look();
    // (a phone's Screener card, opened during the wait: its credit the S&P 500's list's, as the head's; its re-check)
    let card = null;
    if (!pc) { const sec = p.locator(".mp-sec").filter({ has: p.locator("h2", { hasText: /^Screener/ }) }).first();
      await sec.locator("button.psrc").first().click({ timeout: 3000 }).catch(() => {}); await sleep(250);
      card = await p.evaluate(() => document.querySelector(".psrc-p")?.textContent.replace(/\s+/g, " ").trim() ?? null);
      await p.keyboard.press("Escape"); await sleep(250); }
    open(); const nd = await until(async () => /100 of 100/.test((await look()).count ?? ""), 10000); await sleep(400); const a = await look();
    if (!pc) ck(`a phone's Screener card opened while NASDAQ COMP's statistics are on their way, over the S&P 500's: "${card}"`, !!card && /Wikipedia/.test(card) && !/Nasdaq/.test(card), { card });
    ck(`the S&P 500's statistics drawn (${sp}; SCREENER "${b0.screener}", STAND-IN ${b0.standIn}), then NASDAQ COMP picked, its statistics on their way: SCREENER "${w.screener}", STAND-IN ${w.standIn}; answered (${nd}): SCREENER "${a.screener}", STAND-IN ${a.standIn}`,
      sp && nd && w.screener === b0.screener && w.standIn === 0 && b0.standIn === 0 && a.standIn > 0 && a.screener !== b0.screener && errs.length === 0, { b0, w, a, errs });
    await ctx.close(); }
  // 16c (STALE-2's re-check) HEAT MAP's size words, where no row has a market cap and the tiles are sized by the index's
  // weights: from NIKKEI 225 to NASDAQ COMP, its statistics on their way, still "size = index weight" over NIKKEI 225's
  // (on main and until the re-check "cap share in Nasdaq's list", the new page's words)
  {
    console.log(`\n[16c EQUITIES' HEAT MAP sized by weight, NASDAQ COMP picked from NIKKEI 225 while its statistics are on their way, desktop]`);
    const { ctx, p, errs } = await fresh(b, DESK[1]);
    await p.goto(LIVE + DESK[2] + "#research", { waitUntil: "domcontentloaded" });
    const M = await p.evaluate(async () => { const m = await import("/orrery-market-monitor/src/lib/mock.ts"); const o = {}; for (const idx of ["NK225", "NDX"]) { const x = m.mockAction("index_stats", { idx }); o[idx] = { ...x, rows: x.rows.map((r) => ({ ...r, mcap: null })) }; } return o; });
    let open; const gate = new Promise((res) => { open = res; });
    await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams, a = u.get("action");
      if (a === "jp_shorts") return r.abort("internetdisconnected").catch(() => {});
      if (a === "breadth_history") return send(r, 200, { rows: [] });
      if (a === "index_stats") { const idx = u.get("idx"); if (idx === "NDX") await gate; return send(r, 200, M[idx] ?? { idx, rows: [] }); }
      return r.fallback(); });
    await go(p, "#equities/nk225");
    const heat = () => p.evaluate(() => document.querySelector('.panel[data-k="eq-heat"] .phead')?.textContent.replace(/\s+/g, " ").trim() ?? null);
    const nk = await until(async () => /225 of 225/.test(await p.evaluate(() => document.querySelector(".ix-cnt")?.textContent ?? "")), 10000); await sleep(300); const h0 = await heat();
    await pick(p, "Index", "ixic"); await sleep(1200); const h1 = await heat(); open();
    ck(`NIKKEI 225's statistics drawn with no market caps (${nk}): HEAT MAP "${h0}"; NASDAQ COMP picked, its statistics on their way: "${h1}"`,
      nk && /size = index weight/.test(h0 ?? "") && /size = index weight/.test(h1 ?? "") && !/Nasdaq's list/.test(h1 ?? "") && errs.length === 0, { h0, h1, errs });
    await ctx.close(); }
  // 16d (STALE-2's re-check) a sector's drawer left open across Back, the statistics of the page gone back to on their
  // way: titled by the list its rows are of, its short column FINRA's ("Short vol %"), not the page's (on main "NIKKEI
  // 225" and JPX's "Short pos %" over the S&P 500's rows)
  {
    console.log(`\n[16d EQUITIES' sector drawer across Back, NIKKEI 225's statistics on their way, desktop]`);
    const { ctx, p, errs } = await fresh(b, DESK[1]);
    await p.goto(LIVE + DESK[2] + "#research", { waitUntil: "domcontentloaded" });
    const M = await p.evaluate(async () => { const m = await import("/orrery-market-monitor/src/lib/mock.ts"); return { NK225: m.mockAction("index_stats", { idx: "NK225" }), SP500: m.mockAction("index_stats", { idx: "SP500" }) }; });
    let hold = false, open; const gate = new Promise((res) => { open = res; });
    await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams, a = u.get("action");
      if (a === "jp_shorts") return r.abort("internetdisconnected").catch(() => {});
      if (a === "breadth_history") return send(r, 200, { rows: [] });
      if (a === "index_stats") { const idx = u.get("idx"); if (idx === "NK225" && hold) await gate; return send(r, 200, M[idx] ?? { idx, rows: [] }); }
      return r.fallback(); });
    await go(p, "#equities/nk225");
    const cnt = () => p.evaluate(() => document.querySelector(".ix-cnt")?.textContent ?? "");
    const nk = await until(async () => /225 of 225/.test(await cnt()), 10000);
    await pick(p, "Index", "spx"); const sp = await until(async () => /503 of 503/.test(await cnt()), 10000); await sleep(300);
    await p.locator('.panel[data-k="eq-sectors"] tbody .lnk').first().click({ timeout: 3000 }).catch(() => {});
    const dr = () => p.evaluate(() => { const d = document.querySelector(".drawer"); if (!d) return null; const t = (e) => e?.textContent.replace(/\s+/g, " ").trim() ?? null;
      return { title: t(d.querySelector(".phead .pno")), short: [...d.querySelectorAll("thead th")].map(t).filter((x) => /^Short/.test(x)).join("|") || null }; });
    const d0 = await until(async () => !!(await dr()), 3000) ? await dr() : null;
    hold = true; await p.goBack(); await sleep(800); const d1 = await dr(); open();
    ck(`NIKKEI 225 (${nk}), then the S&P 500 (${sp}) and a sector's drawer: ${JSON.stringify(d0)}; Back, NIKKEI 225's statistics on their way: ${JSON.stringify(d1)}`,
      nk && sp && !!d0 && /S&P 500/.test(d0.title ?? "") && !!d1 && /S&P 500/.test(d1.title ?? "") && d1.short === d0.short && !/pos/.test(d1.short ?? "") && errs.length === 0, { d0, d1, errs });
    await ctx.close(); }
  // 17 (STALE-2's fifth check) RATES & FX on a computer: US TREASURY CURVE and US T-BILLS ask one request (the US curve).
  // Both refused, then the app's refresh: one answered at once, the other's held. The panel answered settles its state
  // and tells the page; the other, refused, its ask still on its way, hears the answer and settles its own; the server is
  // then said to serve again, once, by the panel answered: 2 asks (on 46b58c4 the panel answered told the page before
  // settling its state, and asked again: 3)
  {
    console.log(`\n[17 RATES & FX's two US curve panels refused, then answered, desktop]`);
    const { ctx, p, errs } = await fresh(b, DESK[1]);
    await p.goto(LIVE + DESK[2] + "#research", { waitUntil: "domcontentloaded" });
    const M = await p.evaluate(async () => { const m = await import("/orrery-market-monitor/src/lib/mock.ts"); const c = {}; for (const k of ["US", "JP", "DE", "EA", "EB", "GB", "CN", "KR", "TW", "IN", "AU", "CA", "CH", "SG"]) c[k] = m.mockAction("curve", { country: k, ago: "1M" }); return { c, policy: m.mockAction("policy", {}), hist: m.mockAction("policy_history", {}) }; });
    let refuse = true, served = 0; const us = [];
    await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams, a = u.get("action");
      if (a === "policy") return send(r, 200, M.policy);
      if (a === "policy_history") return send(r, 200, M.hist);
      if (a === "curve") { const c = u.get("country");
        if (c !== "US") return send(r, 200, M.c[c] ?? { current: null, ghost: null });
        us.push(Date.now()); if (refuse) return send(r, 500, { error: DB_UNREAD });
        if (served++ > 0) await sleep(500); return send(r, 200, M.c.US); }
      return r.fallback(); });
    await go(p, "#rates");
    const both = await until(async () => us.length >= 2, 8000); await sleep(1500);
    refuse = false; const mark = us.length; await p.evaluate(() => window.dispatchEvent(new Event("om:refresh"))); await sleep(2500);
    const asks = us.length - mark;
    ck(`the US curve asked by both panels (${both}, ${mark} asks), refused; the app's refresh, one answered at once, the other's held 0.5 s: asked ${asks} time(s)`,
      both && asks === 2 && errs.length === 0, { mark, asks, errs });
    await ctx.close(); }
  // 17b, 17c (STALE-2's sixth check) the other orders of RATES & FX's two US curve panels. The US curve's asks after the
  // first answer lands are counted: none, where a panel asked again for the answer it had just drawn or was about to hear.
  // 17b: both refused; at the app's refresh one ask is answered 0.3 s on, the other refused at once (the panel answered
  // said the server serves again before telling the page: the other, refused again, asked again). 17c: the US curve kept
  // on this device; RATES opened again, one panel refused, the other's ask held past its slow wait over the kept copy and
  // then answered (the panel answered, not refused, still waiting, asked again when the other said the server serves again)
  const ratesUS = async (label, plan, kept, detour = false) => {
    console.log(`\n[${label}]`);
    const { ctx, p, errs } = await fresh(b, DESK[1]);
    await p.goto(LIVE + DESK[2] + "#research", { waitUntil: "domcontentloaded" });
    const M = await p.evaluate(async () => { const m = await import("/orrery-market-monitor/src/lib/mock.ts"); const c = {}; for (const k of ["US", "JP", "DE", "EA", "EB", "GB", "CN", "KR", "TW", "IN", "AU", "CA", "CH", "SG"]) c[k] = m.mockAction("curve", { country: k, ago: "1M" }); return { c, policy: m.mockAction("policy", {}), hist: m.mockAction("policy_history", {}) }; });
    let mode = kept ? "ok" : "500", k = 0, landed = 0; const us = [];
    await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams, a = u.get("action");
      if (a === "policy") return send(r, 200, M.policy);
      if (a === "policy_history") return send(r, 200, M.hist);
      if (a === "curve") { const c = u.get("country");
        if (c !== "US") return send(r, 200, M.c[c] ?? { current: null, ghost: null });
        us.push(Date.now());
        if (mode === "ok") return send(r, 200, M.c.US);
        if (mode === "500") return send(r, 500, { error: DB_UNREAD });
        const w = plan[k++] ?? "ok";
        if (w === "500") return send(r, 500, { error: DB_UNREAD });
        if (typeof w === "number") await sleep(w);
        if (!landed) landed = Date.now(); return send(r, 200, M.c.US); }
      return r.fallback(); });
    await go(p, "#rates");
    let ready;
    const keys = () => p.evaluate(() => new Promise((res) => { const r = indexedDB.open("om-keep", 1); r.onsuccess = () => { try { const g = r.result.transaction("api").objectStore("api").getAllKeys(); g.onsuccess = () => res(g.result.map(String)); g.onerror = () => res([]); } catch { res([]); } }; r.onerror = () => res([]); }));
    if (kept) { ready = await until(async () => (await keys()).some((x) => x.startsWith("-|curve|") && x.includes('"country":"US"')), 8000, 150); await sleep(800); await go(p, "#research"); await sleep(800); mode = "plan"; await go(p, "#rates"); }
    else { ready = await until(async () => us.length >= 2, 8000); await sleep(1500); mode = "plan"; await p.evaluate(() => window.dispatchEvent(new Event("om:refresh")));
      if (detour) { await sleep(500); await go(p, "#research"); await sleep(500); await go(p, "#rates"); } }
    const got = await until(async () => landed > 0, 9000); await sleep(2500);
    const after = us.filter((t) => t > landed).length;
    ck(`${kept ? "the US curve kept on this device" : "both panels refused"} (${ready})${detour ? ", RESEARCH and back while the first is on its way" : ""}; ${plan.join(", ")}: the first answer landed (${got}), the US curve asked again ${after} time(s) after it`,
      ready && got && after === 0 && errs.length === 0, { plan, asks: us.length, after, errs });
    await ctx.close();
  };
  await ratesUS("17b RATES & FX's two US curve panels refused, at the refresh one answered 0.3 s on and the other refused at once, desktop", [300, "500"], false);
  await ratesUS("17c RATES & FX's two US curve panels, the US curve kept, RATES opened again: one refused, the other answered past its slow wait, desktop", ["500", "500", "500", 4000], true);
  // 17d (its seventh check) an answer to an ask left: both refused; at the refresh one ask held 3 s then answered, the
  // other refused; RESEARCH and back, the panels' new asks refused. The answer lands for an ask no panel has, and both
  // hear it: the first refused hearer said the server serves again inside the telling, and the second, not yet told,
  // asked again
  await ratesUS("17d RATES & FX's two US curve panels refused, one ask left for RESEARCH and back and then answered, desktop", [3000, "500", "500", "500", "500", "500", "500"], false, true);
  // 17e (STALE-2's eighth check) a slow device store (every read 0.2 s): both US curve panels refused; at the app's refresh
  // one ask refused and the other answered 30 ms later. The refused panel's failure reads the device while the answer is
  // heard: the answer stays, and 6 s on the bar is gone (the failure put "The Monitor's database could not be read" back
  // over it, the panel no longer refused and so not asked again until the app's refresh)
  {
    console.log(`\n[17e RATES & FX's two US curve panels, one refused and the other answered 30 ms later, a slow device store, desktop]`);
    const { ctx, p, errs } = await fresh(b, DESK[1], () => { const g = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (...a) { const r = g.apply(this, a); let on = null; Object.defineProperty(r, "onsuccess", { configurable: true, get: () => on, set: (f) => { on = f; } }); r.addEventListener("success", (e) => { setTimeout(() => { if (on) on.call(r, e); }, 200); }); return r; }; });
    await p.goto(LIVE + DESK[2] + "#research", { waitUntil: "domcontentloaded" });
    const M = await p.evaluate(async () => { const m = await import("/orrery-market-monitor/src/lib/mock.ts"); const c = {}; for (const k of ["US", "JP", "DE", "EA", "EB", "GB", "CN", "KR", "TW", "IN", "AU", "CA", "CH", "SG"]) c[k] = m.mockAction("curve", { country: k, ago: "1M" }); return { c, policy: m.mockAction("policy", {}), hist: m.mockAction("policy_history", {}) }; });
    let phase = "setup"; const held = []; let n = 0;
    await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams, a = u.get("action");
      if (a === "policy") return send(r, 200, M.policy);
      if (a === "policy_history") return send(r, 200, M.hist);
      if (a === "curve") { const c = u.get("country");
        if (c !== "US") return send(r, 200, M.c[c] ?? { current: null, ghost: null });
        n++; if (phase === "plan") { held.push(r); return; }
        if (phase === "after") return send(r, 200, M.c.US);
        return send(r, 500, { error: DB_UNREAD }); }
      return r.fallback(); });
    await go(p, "#rates");
    const barText = () => p.evaluate(() => document.querySelector("#netbar")?.textContent.replace(/\s+/g, " ").trim() ?? "");
    const ready = await until(async () => n >= 2, 12000); await sleep(2000);
    phase = "plan"; await p.evaluate(() => window.dispatchEvent(new Event("om:refresh")));
    const both = await until(async () => held.length >= 2, 5000, 20); phase = "after";
    if (both) { await send(held[0], 500, { error: DB_UNREAD }); await sleep(30); await send(held[1], 200, M.c.US); }
    await sleep(6000); const bar6 = await barText();
    ck(`both US curve panels refused (${ready}); at the refresh both asked (${both}), one refused and the other answered 30 ms later, every read of the device 0.2 s: the bar 6 s on "${bar6}"`,
      ready && both && !/database/.test(bar6) && errs.length === 0, { bar6, errs });
    await ctx.close(); }
  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0);
})();
