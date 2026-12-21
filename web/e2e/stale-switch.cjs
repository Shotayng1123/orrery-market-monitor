// STALE-1 (21 Dec 2026): the data on hand is the request's own. lib/useApi.ts kept the answer of the piece or symbol
// opened before in its state while the new one was asked for (a panel that draws the last answer until the new one
// lands), and nothing said which request it answered. Two of the page's choices read it as the new one's: the connection
// bar's time (PAGE-2: RESEARCH's report 1 read, then report 2 answered 404, said "The Monitor's server answered with an
// error. Data from <report 1's time>" over "Not found", no word of report 1 on screen), and whether the kept copy of the
// new one is read (PAGE-3: report 3 kept on this device, report 1 read, then report 3 refused or slow showed "Not read"
// or "Loading", never report 3's kept copy with its time). The stock page the same, by symbol. And the paper book's
// WORKING ORDERS (B2): a cancel the server made, then a read of the list it refused, kept the order WORKING with a live
// CANCEL (lib/pf.ts useRead keeps its rows through a refusal), and a press there sent a second cancel. Each checked so it
// fails on the page before STALE-1, on a computer and on a phone. And the checks of its review: a piece read on this device
// and removed since (404) is "Not found", never its kept copy (STALE-1 as first written showed the kept copy, where a switch
// to it had said "Not found"), and one order's own page, its read after a cancel still on its way past the hold, stood
// WORKING with a live CANCEL that sent a second cancel (before STALE-1 and with it as first written)
// Run from web/:  node e2e/run.cjs stale-switch   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright"); const { routes } = require("./harness.cjs"); const { report } = require("./standin.cjs");
const LIVE = "http://localhost:5181/orrery-market-monitor/";
const PF = require("./pf-net5.json");
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const DB_UNREAD = "the Monitor's database could not be read";
const H = { "access-control-allow-origin": "*" };
const send = (r, status, body) => r.fulfill({ status, contentType: "application/json", headers: H, body: JSON.stringify(body) }).catch(() => {});
const LAYOUTS = [["desktop", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, ""], ["phone", { ...devices["iPhone 13"] }, "?phone=new"]];
// a stock's page, as the server answers `stock` (e2e/key-volume.cjs's stand-in, by symbol)
const STOCK = (symbol, name) => ({ symbol, name, exchange: "Tokyo", currency: "JPY", quoteType: "EQUITY", sector: "Consumer Discretionary", industry: "Auto Manufacturers", indices: ["NK225", "TOPIX"], price: 2987, prevClose: 2950, pct: 1.25, asOf: new Date().toISOString(), open: 2960, high: 2995, low: 2955, volume: 18_300_000, mcap: 4.7e13, benchmarks: [{ symbol: "^N225", name: "Nikkei 225", note: null }], perf: [{ h: "1D", from: null, base: 2950, stock: 1.25, bench: [0.4], rel: [0.85] }], range: { hi: 3600, hiDate: "2026-07-01", lo: 2100, loDate: "2026-02-01", fromHi: -17, fromLo: 42, pos: 59 }, vol: { m1: 24, m3: 27, m12: 31 }, beta: [{ beta: 1.12, corr: 0.71, days: 252 }], drawdown: { pct: -22, from: "2026-07-01", to: "2026-10-01" }, turnover: { d20: { shares: 2.2e7, value: 2.2e7 * 2987 }, d60: { shares: 2.0e7, value: 2.0e7 * 2987 } }, shares: { outstanding: 1.55e10, diluted: null, dilutedNote: null, treasury: null, float: null, asOf: null, source: null }, short: null, moves: { eligible: false, rule: "classic", rows: [] }, earningsAt: null, earningsEst: null, val: { pe: null, peGuide: null, pb: null, yield: null, yieldGuide: null, basis: null }, fin: null, finNote: "Statements are not read for this stand-in." });
const NAMES = { "7203.T": "Toyota Motor", "6758.T": "Sony Group" };
// how the stand-in answers each piece and symbol now: "ok", "404", "500" (the database's words) or ["slow", ms]
const how = {};
const fresh = async (b, opts) => {
  const ctx = await b.newContext(opts);
  await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); } catch {} });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await routes(p);
  p.__asked = [];
  await p.route("**/fakeapi?*", async (r) => { const q = new URL(r.request().url()).searchParams, a = q.get("action"), k = a === "report" ? `report:${q.get("id")}` : a === "stock" ? `stock:${q.get("symbol")}` : a;
    p.__asked.push(k);
    if (a !== "report" && a !== "stock" && !(k in how)) return r.fallback();
    const w = how[k] ?? "ok";
    if (Array.isArray(w)) await new Promise((res) => setTimeout(res, w[1]));
    if (w === "404") return send(r, 404, { error: a === "stock" ? `no quote for ${q.get("symbol")}` : "not found" });
    if (w === "500") return send(r, 500, { error: DB_UNREAD });
    if (a === "report") { const id = Number(q.get("id")); return send(r, 200, { report: { ...report(id), title: `PIECE-${id}` } }); }
    if (a === "stock") return send(r, 200, STOCK(q.get("symbol"), NAMES[q.get("symbol")] ?? "Stand-in"));
    return r.fallback(); });
  return { ctx, p, errs };
};
const bar = (p) => p.evaluate(() => document.querySelector("#netbar")?.textContent.replace(/\s+/g, " ").trim() ?? null);
// what RESEARCH's document or the stock page draws now: the document's or page's own (`doc`), or the box of a screen that
// has nothing to show (`title` over `line`)
const view = (p, layout, kind) => p.evaluate(([layout, kind]) => {
  const boxSel = kind === "report" ? (layout === "phone" ? ".mp-doc .empty" : '.panel[data-k="report"] .empty') : (layout === "phone" ? ".mp-card .empty" : ".panel .empty");
  const e = document.querySelector(boxSel), t = e?.querySelector("b")?.textContent ?? null;
  const doc = kind === "report" ? (layout === "phone" ? (document.querySelector(".mp-doc .brnar") ? document.querySelector(".mp-doc")?.getAttribute("data-piece") : null) : document.querySelector('.panel[data-k="report"] .brnar h2')?.textContent ?? null)
    : (layout === "phone" ? document.querySelector(".mp-doc.asset h1")?.textContent ?? null : document.querySelector('.panel[data-k="st-chart"]') ? document.querySelector('.panel[data-k="st-chart"] .phead')?.textContent.replace(/\s+/g, " ").trim().slice(0, 40) ?? "" : null);
  return { doc, title: t, line: e ? e.textContent.slice((t ?? "").length).replace(/\s+/g, " ").trim() : null };
}, [layout, kind]);
const until = async (f, ms, step = 100) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, step)); } return !!(await f()); };
const go = (p, h) => p.evaluate((h) => { location.hash = h; }, h);
// a kept copy is written as the answer lands (lib/keep.ts, IndexedDB): wait until it is in the store
const keptIn = (p, key) => until(() => p.evaluate((key) => new Promise((res) => { const r = indexedDB.open("om-keep", 1); r.onsuccess = () => { try { const g = r.result.transaction("api").objectStore("api").get(key); g.onsuccess = () => res(!!g.result); g.onerror = () => res(false); } catch { res(false); } }; r.onerror = () => res(false); }), key), 5000, 150);
const reset = () => { for (const k of Object.keys(how)) delete how[k]; };

(async () => { const b = await chromium.launch();
  for (const [layout, opts, q] of LAYOUTS) {
    console.log(`\n[PAGE-2 the bar after a switch to a piece or symbol whose read fails, ${layout}]`);
    // report 1 read, then report 2: the server has no such report (404), or its database could not be read (500)
    for (const [what, w, title, line] of [["has no such report (404)", "404", "Not found", "not found"], ["could not read its database (500)", "500", "Not read", DB_UNREAD]]) {
      reset(); const { ctx, p, errs } = await fresh(b, opts);
      await p.goto(LIVE + q + "#research/report:1", { waitUntil: "networkidle" });
      const read = await until(async () => (await view(p, layout, "report")).doc != null, 10000);
      how["report:2"] = w; await go(p, "#research/report:2");
      await until(async () => (await view(p, layout, "report")).title === title, 8000); await p.waitForTimeout(1500);
      const v = await view(p, layout, "report"), nb = await bar(p);
      ck(`report 1 read (${read}), then report 2, whose read the server ${what}: "${title}" over "${line}" ("${v.title}" over "${v.line}"), and no bar dating report 1's data, which no screen shows ("${nb}")`, read && v.doc == null && v.title === title && v.line === line && nb === null && errs.length === 0, { v, nb, errs });
      await ctx.close();
    }
    // (the review of STALE-1) report 2 read and kept on this device, report 1 read, then report 2 again, removed since (404):
    // no kept copy stands in for a 404, "there is no such thing"; nor where report 2 is opened first (a page opened anew)
    { reset(); const { ctx, p, errs } = await fresh(b, opts);
      await p.goto(LIVE + q + "#research/report:2", { waitUntil: "networkidle" });
      const r2 = await until(async () => (await view(p, layout, "report")).doc != null, 10000), kept = await keptIn(p, '-|report|{"id":2}');
      await go(p, "#research/report:1"); const r1 = await until(async () => { const v = await view(p, layout, "report"); return layout === "phone" ? v.doc === "report:1" : v.doc === "PIECE-1"; }, 8000);
      how["report:2"] = "404"; await go(p, "#research/report:2");
      await until(async () => { const v = await view(p, layout, "report"); return v.title === "Not found" || v.doc === (layout === "phone" ? "report:2" : "PIECE-2"); }, 8000); await p.waitForTimeout(1500);
      const v = await view(p, layout, "report"), nb = await bar(p);
      await p.goto("about:blank"); await p.goto(LIVE + q + "#research/report:2", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
      const f = await view(p, layout, "report"), fb = await bar(p);
      ck(`report 2 read and kept (${r2}, ${kept}), report 1 read (${r1}), then report 2 again, removed since (404): "Not found" over "not found" ("${v.doc ? `report 2's kept copy, ${v.doc}` : `${v.title}" over "${v.line}`}"), no bar ("${nb}"); opened anew, the same ("${f.doc ? `report 2's kept copy, ${f.doc}` : `${f.title}" over "${f.line}`}", bar "${fb}")`,
        r2 && kept && r1 && v.doc == null && v.title === "Not found" && v.line === "not found" && nb === null && f.doc == null && f.title === "Not found" && fb === null && errs.length === 0, { v, nb, f, fb, errs });
      await ctx.close(); }
    // 7203.T read, then ZZZZQ, a symbol the server does not know (404)
    { reset(); const { ctx, p, errs } = await fresh(b, opts);
      await p.goto(LIVE + q + "#asset/7203.T", { waitUntil: "networkidle" });
      const read = await until(async () => (await view(p, layout, "stock")).doc != null, 10000);
      how["stock:ZZZZQ"] = "404"; await go(p, "#asset/ZZZZQ");
      await until(async () => (await view(p, layout, "stock")).title === "Not found", 8000); await p.waitForTimeout(1500);
      const v = await view(p, layout, "stock"), nb = await bar(p);
      ck(`the stock page: 7203.T read (${read}), then ZZZZQ, a symbol the server does not know: "Not found" ("${v.title}" over "${v.line}"), and no bar dating 7203.T's data ("${nb}")`, read && v.title === "Not found" && v.line === "no quote for ZZZZQ" && nb === null && errs.length === 0, { v, nb, errs });
      await ctx.close(); }

    console.log(`\n[PAGE-3 the kept copy of the piece or symbol opened again, ${layout}]`);
    // report 3 read (and kept on this device), report 1 read, then report 3 again: refused, or its answer slow
    { reset(); const { ctx, p, errs } = await fresh(b, opts);
      await p.goto(LIVE + q + "#research/report:3", { waitUntil: "networkidle" });
      const r3 = await until(async () => (await view(p, layout, "report")).doc != null, 10000), kept = await keptIn(p, '-|report|{"id":3}');
      await go(p, "#research/report:1"); const r1 = await until(async () => { const v = await view(p, layout, "report"); return v.doc != null && (layout === "phone" ? v.doc === "report:1" : v.doc === "PIECE-1"); }, 8000);
      how["report:3"] = "500"; await go(p, "#research/report:3");
      await until(async () => (await view(p, layout, "report")).doc != null, 6000); await p.waitForTimeout(1500);
      const v = await view(p, layout, "report"), nb = await bar(p);
      const own = layout === "phone" ? v.doc === "report:3" : v.doc === "PIECE-3";
      ck(`report 3 read and kept (${r3}, ${kept}), report 1 read (${r1}), then report 3 again, its read refused (500): report 3's kept copy ("${v.doc ?? `${v.title}" over "${v.line}`}"), the bar saying so with its time ("${nb}")`, r3 && kept && r1 && own && /^The Monitor's database could not be read\. Data from \d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT\.$/.test(nb ?? "") && errs.length === 0, { v, nb, errs });
      // the same, its answer four seconds away: the kept copy once the slow wait (1.5 s) is over, then the answer
      reset(); await go(p, "#research/report:1"); await until(async () => { const x = await view(p, layout, "report"); return layout === "phone" ? x.doc === "report:1" : x.doc === "PIECE-1"; }, 8000); await p.waitForTimeout(800);
      how["report:3"] = ["slow", 4500]; await go(p, "#research/report:3"); await p.waitForTimeout(2600);
      const s = await view(p, layout, "report"), sb = await bar(p);
      const mine = (x) => (layout === "phone" ? x.doc === "report:3" : x.doc === "PIECE-3");
      await until(async () => (await bar(p)) === null && mine(await view(p, layout, "report")), 6000); await p.waitForTimeout(300);
      const f = await view(p, layout, "report"), fb = await bar(p);
      const own2 = mine(s), own3 = mine(f);
      ck(`  and with its answer 4.5 s away: 2.6 s after it was opened, its kept copy ("${s.doc ?? `${s.title}" over "${s.line}`}") with "Slow connection." and its time ("${sb}"); once answered, the answer and no bar ("${fb}")`, own2 && /^Slow connection\. Data from /.test(sb ?? "") && own3 && fb === null && errs.length === 0, { s, sb, f, fb, errs });
      await ctx.close(); }
    // 6758.T read (and kept), 7203.T read, then 6758.T again, its read refused
    { reset(); const { ctx, p, errs } = await fresh(b, opts);
      await p.goto(LIVE + q + "#asset/6758.T", { waitUntil: "networkidle" });
      const a = await until(async () => (await view(p, layout, "stock")).doc != null, 10000), kept = await keptIn(p, '-|stock|{"symbol":"6758.T"}');
      await go(p, "#asset/7203.T"); const t = await until(async () => /toyota/i.test((await view(p, layout, "stock")).doc ?? ""), 8000);
      how["stock:6758.T"] = "500"; await go(p, "#asset/6758.T");
      await until(async () => /sony/i.test((await view(p, layout, "stock")).doc ?? ""), 6000); await p.waitForTimeout(1500);
      const v = await view(p, layout, "stock"), nb = await bar(p);
      ck(`the stock page: 6758.T read and kept (${a}, ${kept}), 7203.T read (${t}), then 6758.T again, its read refused (500): 6758.T's kept page ("${v.doc ?? `${v.title}" over "${v.line}`}"), the bar saying so with its time ("${nb}")`, a && kept && t && /sony/i.test(v.doc ?? "") && /^The Monitor's database could not be read\. Data from /.test(nb ?? "") && errs.length === 0, { v, nb, errs });
      await ctx.close(); }
  }

  // B2: the paper book's WORKING ORDERS, a cancel the server makes, then the list's read refused
  for (const [layout, opts, q] of LAYOUTS) {
    console.log(`\n[B2 WORKING ORDERS after a cancel whose re-read of the list is refused, ${layout}]`);
    reset(); const { ctx, p, errs } = await fresh(b, opts);
    const st = { cancelled: false, refuse: false, cancels: 0 };
    await p.route("**/fakeapi?*", (r) => { const a = new URL(r.request().url()).searchParams.get("action"), ok = (x) => send(r, 200, x);
      if (a === "pf_list") return ok(PF.pf_list); if (a === "pf_get") return ok(PF.pf_get); if (a === "pf_form") return ok(PF.pf_form);
      if (a === "pf_orders") return st.refuse ? send(r, 500, { error: DB_UNREAD }) : ok(st.cancelled ? PF.pf_orders_c : PF.pf_orders);
      if (a === "pf_order" && r.request().method() === "GET") return ok(st.cancelled ? PF.pf_order_c : PF.pf_order);
      if (a === "pf_order_cancel") { st.cancels++; const was = st.cancelled; st.cancelled = true; return was ? send(r, 400, { error: "This order is not working." }) : ok({ order: PF.pf_order_c.order }); }
      return r.fallback(); });
    const ROW = layout === "phone" ? "#pf-working .pfp-order[data-order='1']" : "#pf-working tr[data-order='1']";
    const list = () => p.evaluate((ROW) => { const x = document.querySelector(`${ROW} .pf-cancel`); return { row: !!document.querySelector(ROW), cancel: x ? (x.disabled ? "disabled" : "live") : null, stale: document.querySelector("#pf-orders-stale")?.textContent.replace(/\s+/g, " ").trim() ?? null, msg: document.querySelector("#pf-orders-msg")?.textContent ?? null, log: document.querySelector("#pf-log [data-order='1']")?.textContent.replace(/\s+/g, " ").trim() ?? null }; }, ROW);
    await p.goto(LIVE + q + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" });
    const shown = await p.waitForSelector(`${ROW} .pf-cancel:not([disabled])`, { timeout: 10000 }).then(() => true, () => false); await p.waitForTimeout(1000);
    const btn = await p.$(`${ROW} .pf-cancel`), at = btn ? await btn.boundingBox() : null;
    st.refuse = true; if (btn) await btn.click();
    await until(() => st.cancels >= 1, 5000); await p.waitForTimeout(2500);
    const l0 = await list();
    // a press where CANCEL was, past the hold after a cancel (1.2 s)
    // (where the row has left, what moved under the press is pressed: on a phone the order log's row, whose page opens, as
    // after any cancel; the lists are opened again for RETRY)
    if (at) await p.mouse.click(at.x + at.width / 2, at.y + at.height / 2); await p.waitForTimeout(1500);
    const h = await p.evaluate(() => location.hash);
    ck(`a cancel the server made (${shown}), then its read of the list refused (500): the order is not left in WORKING ORDERS with a live CANCEL (${l0.row ? `row, CANCEL ${l0.cancel}` : "no row"}; the log: "${l0.log}"), a press where CANCEL was sends no second cancel (${st.cancels} sent; ${h.endsWith("/orders") ? "nothing opened" : `it opened ${h.replace(PF.id, "<book>")}`}), and a line says the list is not updated ("${l0.stale}")`,
      shown && !(l0.row && l0.cancel === "live") && st.cancels === 1 && /^Not updated: your orders could not be read again \(the Monitor's database could not be read\)\. The list is as of its last read\. RETRY$/.test(l0.stale ?? "") && /Cancelled/i.test(l0.log ?? "") && errs.length === 0, { l0, cancels: st.cancels, h, errs });
    if (!h.endsWith("/orders")) { await go(p, `#portfolio/${PF.id}/orders`); await p.waitForTimeout(800); }
    st.refuse = false; const retry = await p.$("#pf-orders-stale .pf-link"); if (retry) await retry.click();
    await until(async () => (await list()).stale === null, 5000); await p.waitForTimeout(500); const l1 = await list();
    ck(`  RETRY with the server answering: the list as it gives it (order 1 ${l1.row ? "still in WORKING ORDERS" : "cancelled"}: "${l1.log}"), and the line gone ("${l1.stale}")`, !!retry && !l1.row && /Cancelled/i.test(l1.log ?? "") && l1.stale === null && errs.length === 0, { l1, errs });
    // (the review of STALE-1) the order's own page: CANCEL there, the server cancels it, and its reads after it are slow
    // (5 s): past the hold (1.2 s), the page and the list do not stand WORKING with a live CANCEL, and a press sends nothing
    { const st2 = { cancelled: false, slow: 0, cancels: 0 };
      await p.unroute("**/fakeapi?*"); await routes(p);   // (the stand-in's own answers first: a route added later is asked first)
      await p.route("**/fakeapi?*", async (r) => { const a = new URL(r.request().url()).searchParams.get("action"), ok = (x) => send(r, 200, x);
        if (a === "pf_list") return ok(PF.pf_list); if (a === "pf_get") return ok(PF.pf_get); if (a === "pf_form") return ok(PF.pf_form);
        if ((a === "pf_orders" || (a === "pf_order" && r.request().method() === "GET")) && st2.slow) await new Promise((res) => setTimeout(res, st2.slow));
        if (a === "pf_orders") return ok(st2.cancelled ? PF.pf_orders_c : PF.pf_orders);
        if (a === "pf_order" && r.request().method() === "GET") return ok(st2.cancelled ? PF.pf_order_c : PF.pf_order);
        if (a === "pf_order_cancel") { st2.cancels++; const was = st2.cancelled; st2.cancelled = true; return was ? send(r, 400, { error: "This order is not working." }) : ok({ order: PF.pf_order_c.order }); }
        return r.fallback(); });
      await p.goto("about:blank"); await p.goto(LIVE + q + `#portfolio/${PF.id}/orders/1`, { waitUntil: "networkidle" });
      const ok1 = await p.waitForSelector("#pf-o-cancel:not([disabled])", { timeout: 10000 }).then(() => true, () => false); await p.waitForTimeout(800);
      const ob = await p.$("#pf-o-cancel");
      st2.slow = 5000; if (ob) await ob.click();
      await until(() => st2.cancels >= 1, 5000); await p.waitForTimeout(2500);
      const o = await p.evaluate((ROW) => { const x = document.querySelector("#pf-o-cancel"), y = document.querySelector(`${ROW} .pf-cancel`); return { page: x ? (x.disabled ? "disabled" : "live") : null, list: y ? (y.disabled ? "disabled" : "live") : null }; }, ROW);
      // (a press on the page's CANCEL where one is still drawn live: the layout moves as the order leaves the list, so a press
      // at its old place proves nothing)
      const still = await p.$("#pf-o-cancel:not([disabled])"); if (still) await still.click(); await p.waitForTimeout(1200);
      ck(`the order's own page: CANCEL there, the server cancels it, its reads after it 5 s away: 2.5 s on, no live CANCEL on the page (${o.page ?? "none"}) or in WORKING ORDERS (${o.list ?? "none"}), and no second cancel sent (${st2.cancels} sent${still ? ", the page's CANCEL pressed again" : ""})`,
        ok1 && o.page !== "live" && o.list !== "live" && st2.cancels === 1 && errs.length === 0, { o, cancels: st2.cancels, errs }); }
    ck("no page errors", errs.length === 0, errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0);
})();
