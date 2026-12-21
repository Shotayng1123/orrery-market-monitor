// NET-2 (21 Dec 2026): the connection's return is never missed. Two gaps the review of OPEN-1 found, each checked so it
// fails on the page before NET-2: (i) an "online" that came while a refresh was on its way was dropped (App.tsx: one
// refresh at a time), so health's failure, the DATA chip's ✕, stood until the next minute; (ii) the connection's return
// (BACK_EVENT, lib/net.ts) could come before a panel had its own failure in hand (lib/useApi.ts), so the panel kept its
// kept copy until its own turn: in the burst of answers let go when the opening ends (lib/hold.ts), while the kept copy
// is read (lib/keep.ts), and while its request was on its way and then got no answer.
// NET-2b (21 Dec 2026): a refused panel (the server answered with an error) was asked again at every return of the
// connection, and the first answer after a request that got no answer is such a return (lib/net.ts netOk), a refusal too:
// where some of the page's requests got no answer and others were refused, the two set each other asking for as long as
// their answers took turns, at each refresh, and since NET-2 (a panel's failure counted the moment it fails) also as the
// page opened. Checked so it fails on the page of NET-2 and on the page before it.
// NET-3: the rest of the page follows the connection's return too, each checked so it fails on the page before NET-3:
// (1) health that gets no answer while the rest of the page is answered (no "online" comes): the DATA chip's ✕ stood until
// the next minute; (2) the sign-in's own read (`me`), asked again only on an "online": the account chip signed out at once
// and an account in the paper book's preview list had six tabs for the whole visit; (3) the paper portfolio's reads
// (lib/pf.ts useRead), which had no path from BACK_EVENT: what the device last read, and the bar, until their own turn five
// refreshes on; (4) an answer cut off while it is read (lib/api.ts: r.text() threw before the opening's hold and before
// netFail), drawn under the opening, and with no BACK_EVENT to follow it, until the panel's own turn.
// WS-2 (21 Dec 2026): the watchlist's list of starred names (lib/watch.ts), which until then was read again only when a
// star was pressed or a name added, is read again as a panel is; checked so it fails on the page before WS-2.
// NET-4 (21 Dec 2026): the sign-in's, the sign-up's and the account box's requests (lib/api.ts post) count an answer cut
// off while it is read, or none, as no answer, in the page's words and with the bar, as the page's other requests do;
// the sign-up's question (authInfo) raises no bar; and a 401 for a sign-in replaced since the request was sent is asked
// again with a new token of the same account, and neither asked for nor clears another account's. Checked so it fails on
// the page before NET-4, the sign-up's question's line on its first version (which raised a bar nothing took down).
// Run from web/:  node e2e/run.cjs back-online   (the runner starts the built site this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright"); const { routes } = require("./harness.cjs"); const http = require("http");
const PREVIEW = "http://localhost:5187/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const token = Buffer.from(JSON.stringify({ id: "reader@example.com" })).toString("base64") + ".sig";
// the stand-in server: every request logged when it reaches the handler (`log`) and when its answer goes (`out`).
// downActs: these get no answer; failOnce: the next N of an action get none (an exact count, not a flag cleared by
// polling); park: the next N of an action wait until the check lets them go (`go`), answered or with no answer; hold: ms;
// cut: the next N of an action are cut off while they are read (`cutSrv` below); me: what `me` adds to its answer (the
// paper book's preview: paperPreview); books: the paper portfolio's list (pf_list);
// dbActs: these are refused with the database's words (500, as the server answers when its database cannot be read)
const net = { mode: "ok", downActs: [], failOnce: {}, hold: {}, park: {}, parked: {}, cut: {}, me: {}, books: [], dbActs: [], log: [], out: [], table: 0 };
const reset = () => { net.mode = "ok"; net.downActs = []; net.failOnce = {}; net.hold = {}; net.park = {}; for (const k in net.parked) for (const g of net.parked[k]) g("abort"); net.parked = {}; net.refuseTok = null; net.refused401 = 0; net.cut = {}; net.me = {}; net.books = []; net.dbActs = []; };
// an answer cut off while it is read (NET-3): its head and the start of its body, then the connection closed (the page's
// fetch resolves, and r.text() rejects with a TypeError). A server of its own, on a port the system gives, to which the
// stand-in hands the request on (route.continue with its address: the page sees its own address)
const cutSrv = http.createServer((rq, rs) => { rs.writeHead(200, { "content-type": "application/json", "content-length": "5000" }); rs.write('{"rows":[{"a":1'); setTimeout(() => rs.socket.destroy(), 60); });
// a name on the watchlist, as WATCHLIST's list (watch_list) gives it (views/Watchlist.tsx WatchRow)
const WROW = { symbol: "7203.T", name: "Toyota Motor", kind: "stock", sector: null, ccy: "JPY", last: 3000, asOf: new Date().toISOString(), pct1d: 1.2, pct1w: null, pct1m: null, pct3m: null, pct12m: null, vs50: null, vs200: null, pos52: null, mcap: null, earningsAt: null, earningsEst: null, isYield: false };
// a paper book, as the list (pf_list) gives it (lib/pf/types.ts BookRow)
const BOOK = { id: "b1", name: "Test book", kind: "AR", start: "ar-ls-jp", base: "JPY", startingNav: 100000000, fx: null, targetX: 1, targetVol: 10, reference: "", blend: null, ladderBase: "guarded", ladder: { cut1: 5, cap1: 50, cut2: 10, cap2: 25, out: 15, cooling: 20, deadline: 60 }, houseMultiple: 1, valuation: "close", status: "open", createdAt: new Date(Date.now() - 86400e3).toISOString(), startedOn: new Date(Date.now() - 86400e3).toISOString().slice(0, 10) };
const row = (i, symbol, name, cls, last) => ({ symbol, name, cls, market: "TSE", currency: "JPY", decimals: 1, group: cls === "Currency" ? "fx" : cls === "Fixed income" ? "rates" : "equity", order: i, last, lastAt: new Date().toISOString(), live: false, closes: { d1: last * 0.99 }, closeDates: {}, pct: { d1: 1.01, w1: 2.2, m1: -3.1, m3: 4.4, m12: 12.5, m36: 30 }, z1m: 0.4, pos52: 61, vs200: 3.2 });
// a market table whose first level rises by one with every answer, so a fresh answer can be told from a kept one
const table = () => ({ asOf: new Date().toISOString(), rows: [row(1, "^N225", "Nikkei 225", "Equities", 57000 + (++net.table)), row(2, "1306.T", "TOPIX", "Equities", 388), row(3, "USDJPY=X", "USD/JPY", "Currency", 158.4), row(4, "^TNX", "UST 10Y", "Fixed income", 4.859)] });
const api = async (p) => { await routes(p); await p.route("**/fakeapi?*", async (r) => {
  const a = new URL(r.request().url()).searchParams.get("action"); net.log.push({ a, at: Date.now(), tok: r.request().headers().authorization ?? "" });
  if (net.refuseTok && (r.request().headers().authorization ?? "") === `Bearer ${net.refuseTok}`) { net.refused401 = (net.refused401 ?? 0) + 1; return r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Signed out" }) }); }
  if (net.mode === "down" || net.downActs.includes(a)) return r.abort("internetdisconnected");
  if ((net.failOnce[a] ?? 0) > 0) { net.failOnce[a]--; return r.abort("internetdisconnected"); }
  if ((net.park[a] ?? 0) > 0) { net.park[a]--; const how = await new Promise((res) => { (net.parked[a] ??= []).push(res); }); if (how === "abort") return r.abort("internetdisconnected");
    if (how === "401") return r.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Signed out" }) }); }
  if (net.hold[a]) await new Promise((res) => setTimeout(res, net.hold[a]));
  if ((net.cut[a] ?? 0) > 0) { net.cut[a]--; net.out.push({ a, at: Date.now(), cut: true }); return r.continue({ url: `http://127.0.0.1:${cutSrv.address().port}/?action=${a}` }); }
  net.out.push({ a, at: Date.now() });
  if (net.dbActs.includes(a)) return r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "the Monitor's database could not be read" }) });
  const ok = (x) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
  if (a === "curve") return ok({ current: null, ghost: null });
  if (a === "pf_list") return ok({ rows: net.books, cap: 5, open: net.books.length });
  // the watchlist (WS-2): its list, one row on WATCHLIST for it, and nothing in its feed
  if (a === "login") return ok({ token });   // NET-4: a sign-in answered
  // NET-4: a password changed: a new token, and from then the old one is refused with a 401 (the server's tokens_after)
  if (a === "change_password") { net.refuseTok = token; return ok({ token: token.replace(/\.sig$/, ".sig-new") }); }
  if (a === "watch_syms") return ok({ symbols: ["7203.T"] });
  if (a === "watch_set") { const w = JSON.parse(r.request().postData() || "{}"); return ok({ symbols: w.on ? ["7203.T", w.symbol] : ["7203.T"] }); }
  if (a === "watch_list") return ok({ rows: [WROW] });
  if (a === "watch_feed") return ok({ alerts: [], news: [], research: [] });
  if (a === "me") return ok({ email: "reader@example.com", role: "user", mustChange: false, ...net.me }); if (a === "table") return ok(table()); return r.fallback(); }); };
const cutAt = (t, a) => net.out.filter((x) => x.at >= t && x.cut && (!a || x.a === a)).length;
const go = (a, how) => { const g = net.parked[a] ?? []; net.parked[a] = []; for (const f of g) f(how); return g.length; };
const level = (p) => p.evaluate(() => { const r = document.querySelector(".mp-row, table.mkt tbody tr:not(.cls)"); const m = r ? r.textContent.replace(/\s+/g, " ").match(/57,0\d\d/) : null; return m ? Number(m[0].replace(",", "")) : null; });
const bars = (p) => p.evaluate(() => ({ net: document.querySelector("#netbar")?.textContent ?? null, cls: document.querySelector("#netbar")?.className ?? null }));
const hlth = (p) => p.evaluate(() => { const e = document.querySelector("#hlth"); return e ? { cls: e.className, title: e.getAttribute("title") } : null; });
const dataOk = (p, ms) => p.waitForFunction(() => { const e = document.querySelector("#hlth"); return !!e && e.className.includes("hl-ok") && !/No connection/.test(e.getAttribute("title") ?? ""); }, null, { timeout: ms, polling: 100 }).then(() => true, () => false);
const asked = (t, a, t2 = Infinity) => net.log.filter((x) => x.at >= t && x.at < t2 && (!a || x.a === a)).length;
const outN = (t, a) => net.out.filter((x) => x.at >= t && (!a || x.a === a)).length;
const trail = (t) => net.log.filter((x) => x.at >= t).map((x) => `${x.a}+${x.at - t}`).join(" ");
// the Home Screen app (lib/install.ts: navigator.standalone, display-mode standalone), whose opening plays at every open
const HOME = () => { Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }); Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true }); const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; }; };
// the kept copy read 300 ms late (IndexedDB's get, lib/keep.ts), so a panel's failure is in hand later than the next answer
const SLOW_IDB = () => { const g = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (...a) { const rq = g.apply(this, a); let h = null; Object.defineProperty(rq, "onsuccess", { configurable: true, get: () => h, set: (f) => { h = f; } }); rq.addEventListener("success", (e) => { setTimeout(() => h?.call(rq, e), 300); }); return rq; }; };
const gone = (p, ms) => p.waitForFunction(() => !document.querySelector("#opening"), null, { timeout: ms }).then(() => true, () => false);
// where the opening's piece is (components/Opening.tsx: its canvas's data-t, in seconds)
const at = (p, s) => p.waitForFunction((s) => Number(document.querySelector("#opening canvas")?.dataset.t ?? -1) >= s, s, { timeout: 15000, polling: 50 });
const until = async (f, ms, step = 50) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise((r) => setTimeout(r, step)); } return !!(await f()); };
const laptop = async (b, extra = []) => { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); await c.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); } catch {} }, token); for (const s of extra) await c.addInitScript(s);
  const q = await c.newPage(); const errs = []; q.on("pageerror", (e) => errs.push(e.message)); await api(q); return { c, q, errs }; };
const homeApp = async (b) => { const ctx = await b.newContext({ ...devices["iPhone 13"] }); await ctx.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); localStorage.setItem("om_a2hs_hide", "1"); } catch {} }, token); await ctx.addInitScript(HOME);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await api(p);
  await p.goto(PREVIEW, { waitUntil: "domcontentloaded" }); const played = await p.waitForSelector("#opening canvas", { timeout: 8000 }).then(() => true, () => false); await p.touchscreen.tap(195, 400); await gone(p, 3000);
  await p.waitForSelector(".mp-row"); await p.waitForTimeout(2500); return { ctx, p, errs, played }; };

(async () => { await new Promise((r) => cutSrv.listen(0, "127.0.0.1", r)); const b = await chromium.launch();
  console.log("\n[(i) a laptop: the connection comes back while a refresh's health is on its way]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1500);
    // the refresh-now chip's refresh, its health held until the check lets it go: with no answer, with no answer and a new
    // sign-in token of the same account meanwhile (a password change, lib/api.ts: the re-check of NET-3 found its "online"
    // dropped where the refresh compared the token itself), answered, or (the control) with no answer and the "online"
    // after the refresh has ended
    const token2 = token.replace(/\.sig$/, ".sig2");
    for (const kind of ["fail", "password", "answered", "control"]) {
      const h0 = await hlth(q);
      net.park.health = 1; await q.locator("#nxt").click(); const parked = await until(() => (net.parked.health ?? []).length > 0, 5000);
      if (kind !== "control") await q.evaluate(() => window.dispatchEvent(new Event("online")));
      if (kind === "password") await q.evaluate((t) => localStorage.setItem("om_token", t), token2);
      // (NET-3: in the control the table's and the alerts' asks get no answer too, so that no answer comes before the
      // "online" (BACK_EVENT would ask health itself) and the "online" alone asks it)
      if (kind === "control") net.failOnce = { table: 1, alerts: 1 };
      await q.waitForTimeout(300); const tRel = Date.now(); go("health", kind === "answered" ? "answer" : "abort");
      if (kind === "control") { await q.waitForTimeout(300); await q.evaluate(() => window.dispatchEvent(new Event("online"))); }
      // the chip is read once health's next answer has gone (the review of NET-2: read at once, its first poll saw the chip
      // of before the failure, and a page that asked health again without using the answer passed)
      const next = kind === "answered" ? true : await until(() => outN(tRel, "health") >= 1, 8000);
      const ok = next && (await dataOk(q, 8000)); await q.waitForTimeout(kind === "answered" ? 3000 : 1500);
      const n = { health: asked(tRel, "health"), healthOut: outN(tRel, "health"), table: asked(tRel, "table"), alerts: asked(tRel, "alerts") }, h1 = await hlth(q);
      if (kind === "fail") {
        ck(`health gets no answer after the connection came back while it was on its way: it is asked again at once and, with its answer, the DATA chip is ok, not a ✕ until the next minute (${JSON.stringify(n)})`, parked && !!h0?.cls.includes("hl-ok") && ok && !!h1?.cls.includes("hl-ok") && n.healthOut >= 1, { n, h0, h1, trail: trail(tRel), errs });
        ck(`  and that ask is health's alone: the tick moved once (the table and the alerts asked once each), health asked once more (${JSON.stringify(n)})`, n.table === 1 && n.alerts === 1 && n.health === 1, { n, trail: trail(tRel) });
      }
      if (kind === "password") ck(`  and where a password change gave this browser a new token of the same account while health was on its way: health is still asked again and the DATA chip is ok (${JSON.stringify(n)})`, parked && !!h0?.cls.includes("hl-ok") && ok && !!h1?.cls.includes("hl-ok") && n.healthOut >= 1, { n, h0, h1, trail: trail(tRel), errs });
      if (kind === "answered") ck(`health answered after the connection came back while it was on its way: nothing more is asked (health none after it, the table and the alerts once each) (${JSON.stringify(n)})`, parked && ok && n.health === 0 && n.table === 1 && n.alerts === 1, { n, trail: trail(tRel) });
      if (kind === "control") ck(`the "online" after the refresh has ended: health is asked at once and, with its answer, the DATA chip is ok, as before (${JSON.stringify(n)})`, parked && ok && !!h1?.cls.includes("hl-ok") && n.healthOut >= 1 && n.health === 1, { n, h1, trail: trail(tRel) });
      await q.waitForTimeout(1500);
    }
    // health and the ask after it both get no answer: still one tick move, so the panels' answers are not dropped
    net.park.health = 1; await q.locator("#nxt").click(); await until(() => (net.parked.health ?? []).length > 0, 5000);
    await q.evaluate(() => window.dispatchEvent(new Event("online"))); await q.waitForTimeout(300);
    net.failOnce = { health: 1 }; const tRel = Date.now(); go("health", "abort"); await q.waitForTimeout(3000);
    const n = { health: asked(tRel, "health"), table: asked(tRel, "table"), alerts: asked(tRel, "alerts") };
    ck(`health and the ask after it both get no answer: the tick moves once (the table and the alerts asked once each) (${JSON.stringify(n)})`, n.table === 1 && n.alerts === 1, { n, trail: trail(tRel) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[(i) and (ii) the Home Screen app opened with no connection, which comes back while the opening plays]");
  { const { ctx, p, errs, played: first } = await homeApp(b);
    net.mode = "down"; await ctx.setOffline(true);
    await p.reload({ waitUntil: "load" }); const pl = await p.waitForSelector("#opening canvas", { timeout: 8000 }).then(() => true, () => false);
    await at(p, 1.0); net.mode = "ok"; const tBack = Date.now(); await ctx.setOffline(false);
    await at(p, 3.0); const tTap = Date.now(); await p.touchscreen.tap(195, 400);
    // (both counted from the opening's end, side by side: the review of NET-2)
    const [okI, okII] = await Promise.all([dataOk(p, 8000), until(async () => asked(tBack, "notes") >= 1 && (await bars(p)).net === null, 8000, 100)]);
    await p.waitForTimeout(1500);
    const n = { me: asked(tBack, "me"), health: asked(tTap, "health"), notes: asked(tTap, "notes"), table: asked(tTap, "table"), alerts: asked(tTap, "alerts"), curve: asked(tTap, "curve") };
    ck(`the opening played at the first visit and at the reload, and the sign-in's own read asked again when the connection came back (${n.me})`, first && pl && n.me >= 1, { first, pl, n });
    ck("(i) health is asked after the connection came back and the DATA chip is ok within 8 s of the opening's end", okI && outN(tBack, "health") >= 1, { n, h: await hlth(p) });
    ck("(ii) the morning note, asked every ten refreshes, is asked again after the connection came back, and the bar goes within 8 s of the opening's end", okII, { n, bar: await bars(p) });
    ck(`  the table is asked once after the opening's end (the tick moved and the ask again are one ask), health at most once (${JSON.stringify(n)})`, n.table === 1 && n.health <= 1, { n });
    ck("no page errors", errs.length === 0, errs); reset(); await ctx.setOffline(false); await ctx.close(); }

  console.log("\n[(ii) the opening's end lets the answers go together: the table's ask got none, the others answered]");
  { const { ctx, p, errs } = await homeApp(b);
    await p.waitForTimeout(1500); const l0 = await level(p);
    net.failOnce = { table: 1 }; net.hold = { alerts: 400 }; const tR = Date.now();
    await p.reload({ waitUntil: "domcontentloaded" }); const pl = await p.waitForSelector("#opening canvas", { timeout: 8000 }).then(() => true, () => false);
    await until(() => asked(tR, "table") >= 1 && outN(tR, "alerts") >= 1 && outN(tR, "health") >= 1, 5000);
    await at(p, 1.5); net.hold = {};
    const before = { table: asked(tR, "table"), alertsOut: outN(tR, "alerts"), health: outN(tR, "health") };
    const tTap = Date.now(); await p.touchscreen.tap(195, 400);
    const ok = await until(async () => { const l = await level(p); return l != null && l > l0 && (await bars(p)).net === null; }, 8000, 100);
    await p.waitForTimeout(1000);
    const n = { table: asked(tTap, "table"), health: asked(tTap, "health"), alerts: asked(tTap, "alerts") };
    ck(`the opening played and, before its end, the table was asked once (no answer) and the alerts and health answered (${JSON.stringify(before)})`, pl && before.table === 1 && before.alertsOut >= 1 && before.health >= 1, { before });
    ck(`the table is asked again at the opening's end and shows a fresh level, with no bar, within 8 s (kept ${l0})`, ok && n.table >= 1, { n, l: await level(p), bar: await bars(p) });
    ck(`  once: the table asked once after the opening's end, the alerts and health not again (${JSON.stringify(n)})`, n.table === 1 && n.alerts === 0 && n.health === 0, { n, trail: trail(tTap) });
    ck("no page errors", errs.length === 0, errs); reset(); await ctx.close(); }

  console.log("\n[(ii) the connection comes back while the yield curves are on their way, and they then get no answer]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(2000);
    // the alerts' first ask gets no answer and their second comes back (BACK_EVENT) while both curves are parked
    net.park = { curve: 2 }; net.failOnce = { alerts: 1 }; net.hold = { table: 300, me: 300, health: 300 }; const tR = Date.now();
    await q.reload({ waitUntil: "load" });
    await until(() => asked(tR, "alerts") >= 1 && (net.parked.curve ?? []).length >= 2, 6000, 50);
    await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(2500);
    const b0 = await bars(q); const tRel = Date.now(); const alertsBefore = asked(tR, "alerts", tRel); go("curve", "abort"); net.hold = {};
    const ok = await until(async () => asked(tRel, "curve") >= 2 && (await bars(q)).net === null, 8000, 100);
    await q.waitForTimeout(800);
    ck(`before the curves get no answer: the alerts asked twice (the connection came back with the second) and the bar says the connection is slow (${alertsBefore}; "${b0.net}")`, alertsBefore === 2 && /^Slow connection/.test(b0.net ?? ""), { b0 });
    ck(`both curves ask again at once and the bar goes within 8 s, not at their own turn half an hour on (${asked(tRel, "curve")} asks)`, ok, { bar: await bars(q), trail: trail(tRel), errs });
    ck(`  once each: the curves asked at most twice after they got no answer (${asked(tRel, "curve")})`, asked(tRel, "curve") <= 2, { trail: trail(tRel) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[(ii) no opening: the alerts' ask gets no answer as the page opens, the kept copy read late, the next answer 100 ms on]");
  { const { c, q, errs } = await laptop(b, [SLOW_IDB]);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1500);
    let missed = 0, extra = 0; const N = 3, seen = [];
    for (let i = 0; i < N; i++) {
      net.failOnce = { alerts: 1 }; net.hold = { table: 100, curve: 100, me: 100, health: 100 }; const tR = Date.now(); await q.reload({ waitUntil: "load" });
      const ok = await until(async () => asked(tR, "alerts") >= 2 && (await bars(q)).net === null, 6000, 100); net.hold = {};
      await q.waitForTimeout(500); const k = asked(tR, "alerts"); if (!ok) missed++; if (k > 2) extra++; seen.push(k);
    }
    ck(`the alerts ask again once the next answer comes, in each of ${N} opens, and no bar stays (missed in ${missed}; asks ${seen.join(", ")})`, missed === 0, { errs });
    ck(`  never more than twice (${extra} opens with more)`, extra === 0, { seen });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-2b MARKETS: the alerts and the table get no answer, the yield curves and the charts are refused, as the page opens and at a refresh]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(2000);
    // the alerts and the table get no answer at once; the yield curves (2 panels) and the charts (one a row) are refused with
    // the database's words, the curves 300 ms and the charts 600 ms after they are asked (a stalled database refuses when
    // its wait ends, and the waits differ, so the two refusals take turns with the failures, each step with 300 ms to
    // spare for a failure to come back first). The first answer after
    // a request that got no answer is a return of the connection (BACK_EVENT, lib/net.ts), here a refusal, and before NET-2b
    // it asked again every panel showing an error, refused ones included, whose refusals came back as more such returns: a
    // burst for as long as the failures and the refusals took turns, at each refresh, and since NET-2 also as the page opened
    net.downActs = ["alerts", "table"]; net.dbActs = ["curve", "series"]; net.hold = { curve: 300, series: 600 };
    const count = (t) => ({ all: asked(t), alerts: asked(t, "alerts"), table: asked(t, "table"), curve: asked(t, "curve"), series: asked(t, "series") });
    const tR = Date.now(); await q.reload({ waitUntil: "load" }); await q.waitForTimeout(8000); const nA = count(tR);
    ck(`as the page opens, refused panels are not asked again at each return of the connection: at most 30 requests in 8 s (${JSON.stringify(nA)})`, nA.all <= 30, { nA, trail: trail(tR).slice(0, 400) });
    const tF = Date.now(); await q.locator("#nxt").click(); await q.waitForTimeout(8000); const nF = count(tF);
    ck(`  at a refresh (the refresh-now chip) the same: at most 30 requests in 8 s (${JSON.stringify(nF)})`, nF.all <= 30, { nF, trail: trail(tF).slice(0, 400) });
    // the way back is kept: once the server serves again, the next refresh asks the refused panels (BR-1's REFRESH_EVENT)
    // and the others (its tick), and the bar goes. Counted as answers sent once the server serves (`outN`): on a page that
    // still asks at each return, a refused panel's request on its way then is answered before the refresh
    const tL = Date.now(); net.downActs = []; net.dbActs = []; net.hold = {}; await q.waitForTimeout(300); const tB = Date.now(); await q.locator("#nxt").click();
    const back = await until(async () => (await bars(q)).net === null && outN(tL, "curve") >= 1 && outN(tL, "series") >= 1, 8000, 100);
    ck(`  once the server serves again, a refresh brings every panel back and the bar goes within 8 s (answers since: curves ${outN(tL, "curve")}, charts ${outN(tL, "series")}, table ${outN(tL, "table")}, alerts ${outN(tL, "alerts")})`, back, { bar: await bars(q), trail: trail(tB) });
    ck("no page errors", errs.length === 0, errs); reset(); await q.waitForTimeout(300); await c.close(); }

  console.log("\n[NET-3 (1) a laptop: health gets no answer while the rest of the refresh is answered, and no \"online\" comes]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1500);
    // the refresh-now chip's refresh: health's ask gets no answer (BACK_EVENT is armed), the table's and the alerts' asks
    // after it are answered (BACK_EVENT fires); the chip is read once health's next answer has gone
    const h0 = await hlth(q); net.failOnce = { health: 1 }; const t0 = Date.now(); await q.locator("#nxt").click();
    const after = await until(() => asked(t0, "health") >= 1 && outN(t0, "table") >= 1, 5000);
    const next = await until(() => outN(t0, "health") >= 1, 8000), ok = next && (await dataOk(q, 8000)); await q.waitForTimeout(2000);
    const n = { health: asked(t0, "health"), healthOut: outN(t0, "health"), table: asked(t0, "table"), alerts: asked(t0, "alerts") }, h1 = await hlth(q);
    ck(`health gets no answer at a refresh whose other asks are answered (no "online"): it is asked again once the next answer comes and, with its answer, the DATA chip is ok within 8 s, not a ✕ until the next minute (${JSON.stringify(n)})`, after && !!h0?.cls.includes("hl-ok") && ok && !!h1?.cls.includes("hl-ok") && n.healthOut >= 1, { n, h0, h1, trail: trail(t0), errs });
    ck(`  once: health asked twice at most (the refresh's and one more), the table and the alerts once each (${JSON.stringify(n)})`, n.health <= 2 && n.table === 1 && n.alerts === 1, { n, trail: trail(t0) });
    // a health route that keeps failing: one more ask for the refresh, not one at each later answer (the alerts' answer is
    // held, so it comes after the second ask has failed)
    await q.waitForTimeout(1500); net.downActs = ["health"]; net.hold = { alerts: 600 }; const t1 = Date.now(); await q.locator("#nxt").click(); await q.waitForTimeout(4000); net.downActs = []; net.hold = {};
    const k = { health: asked(t1, "health"), table: asked(t1, "table"), alerts: asked(t1, "alerts") }, h2 = await hlth(q);
    ck(`  where health keeps getting no answer it is asked twice at most for the refresh, the table and the alerts once each, and the DATA chip says ✕ (${JSON.stringify(k)})`, k.health <= 2 && k.table === 1 && k.alerts === 1 && !!h2?.cls.includes("hl-bad"), { k, h2, trail: trail(t1) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-3 (1) the Home Screen app's opening on a flaky link: health gets no answer, the rest is answered]");
  { const { ctx, p, errs } = await homeApp(b);
    net.failOnce = { health: 1 }; const tR = Date.now();
    await p.reload({ waitUntil: "domcontentloaded" }); const pl = await p.waitForSelector("#opening canvas", { timeout: 8000 }).then(() => true, () => false);
    const before = await until(() => asked(tR, "health") >= 1 && outN(tR, "table") >= 1, 5000); await at(p, 2.0);
    const tTap = Date.now(); await p.touchscreen.tap(195, 400);
    const next = await until(() => outN(tTap, "health") >= 1, 8000), ok = next && (await dataOk(p, 8000)); await p.waitForTimeout(1500);
    const n = { health: asked(tTap, "health"), table: asked(tTap, "table") };
    ck(`the opening played; before its end health got no answer and the table was answered; health is asked again at its end and the DATA chip is ok within 8 s (${JSON.stringify(n)})`, pl && before && ok, { n, h: await hlth(p), trail: trail(tR) });
    ck(`  the table asked once after the opening's end (one tick move), health once at most (${JSON.stringify(n)})`, n.table === 1 && n.health <= 1, { n, trail: trail(tTap) });
    ck("no page errors", errs.length === 0, errs); reset(); await ctx.close(); }

  console.log("\n[NET-3 (2) a laptop: the sign-in's own read (me) gets no answer as the page opens, the rest answered, no \"online\"]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1500);
    // health's and the table's answers held, so they come after me's failure (BACK_EVENT)
    const tabs = () => q.evaluate(() => [...document.querySelectorAll("#nav a")].map((a) => a.textContent));
    for (const preview of [false, true]) {
      net.me = preview ? { paperPreview: true } : {}; net.failOnce = { me: 1 }; net.hold = { health: 400, table: 400 }; const tR = Date.now();
      await q.reload({ waitUntil: "load" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)");
      const again = await until(() => outN(tR, "me") >= 1, 8000); net.hold = {}; await q.waitForTimeout(1500);
      const nMe = asked(tR, "me"), t = await tabs();
      if (preview) {
        ck(`an account in the paper book's preview list: me is asked again once the next answer comes, and its seventh tab is drawn within 8 s, not six tabs for the whole visit (${nMe} asks; ${t.join(" · ")})`, again && t.length === 7 && t.includes("PORTFOLIO"), { nMe, t, trail: trail(tR) });
      } else {
        await q.locator("#userchip").click(); await q.waitForTimeout(800);
        const box = await q.evaluate(() => ({ account: !!document.querySelector(".modal.acct"), signIn: !!document.querySelector(".gatewrap"), token: localStorage.getItem("om_token") != null }));
        ck(`me is asked again once the next answer comes (${nMe} asks), and the account chip then opens the account box, not a sign-out at the first click`, again && box.account && !box.signIn && box.token, { nMe, box, trail: trail(tR) });
        if (box.account) { await q.keyboard.press("Escape"); await q.locator(".modal.acct .x").click().catch(() => undefined); }
        if (!box.token) await q.evaluate((t) => localStorage.setItem("om_token", t), token);
      }
      ck(`  me asked twice at most (${nMe})`, nMe <= 2, { trail: trail(tR) });
    }
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-3 (3) the paper portfolio, an account in its preview list: the list's read gets no answer, then the connection's return]");
  { const { c, q, errs } = await laptop(b); net.me = { paperPreview: true }; net.books = [BOOK];
    await q.goto(PREVIEW + "#portfolio", { waitUntil: "networkidle" }); await q.waitForSelector("#pf-list tbody tr", { timeout: 8000 }); await q.waitForTimeout(1000);
    // the list's ask gets no answer as the page opens: what this device last read stands, and the bar; health's answer,
    // held until then, comes after it (the connection is back: BACK_EVENT)
    net.downActs = ["pf_list"]; net.park = { health: 1 }; const tR = Date.now(); await q.reload({ waitUntil: "load" });
    const failed = await until(async () => asked(tR, "pf_list") >= 1 && (net.parked.health ?? []).length >= 1 && !!(await q.$("#pf-kept")), 8000); net.downActs = [];
    await q.waitForTimeout(500); const k0 = await q.evaluate(() => document.querySelector("#pf-kept")?.textContent ?? null), b0 = await bars(q);
    const tRel = Date.now(); go("health", "answer");
    const ok = await until(async () => asked(tRel, "pf_list") >= 1 && !(await q.$("#pf-kept")) && (await bars(q)).net === null, 8000, 100); await q.waitForTimeout(1000);
    ck(`the list's read got no answer and shows what this device last read ("${k0}"; "${b0.net}"); once health is answered the list is asked again, and the kept line and the bar go within 8 s, not at the list's own turn five refreshes on`, failed && ok, { k: await q.evaluate(() => document.querySelector("#pf-kept")?.textContent ?? null), bar: await bars(q), trail: trail(tR), errs });
    ck(`  once: the list asked once after health's answer (${asked(tRel, "pf_list")})`, asked(tRel, "pf_list") <= 1, { trail: trail(tRel) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-3 (2) the Home Screen app: the sign-in's own read (me) gets no answer as the opening plays, the rest answered]");
  { const { ctx, p, errs } = await homeApp(b);
    // me's failure is let go first when the opening ends (lib/hold.ts) and the next answer, the connection's return
    // (BACK_EVENT), comes before me has its failure in hand: me asks again at once because the connection's count moved
    // while it was on its way (App.tsx), not at a later return, which may not come (the review of NET-3)
    await p.waitForTimeout(1000); net.failOnce = { me: 1 }; const tR = Date.now();
    await p.reload({ waitUntil: "domcontentloaded" }); const pl = await p.waitForSelector("#opening canvas", { timeout: 8000 }).then(() => true, () => false);
    const failed = await until(() => asked(tR, "me") >= 1 && (net.failOnce.me ?? 0) === 0 && outN(tR, "table") >= 1, 5000); await at(p, 2.0);
    const tTap = Date.now(); await p.touchscreen.tap(195, 400);
    const again = await until(() => outN(tTap, "me") >= 1, 8000); await p.waitForTimeout(1000);
    ck(`the opening played, me got no answer under it and the table was answered; at its end me is asked again and answered within 8 s, not left unanswered for the visit (${asked(tTap, "me")} asks after the tap)`, pl && failed && again, { trail: trail(tR) });
    ck(`  once: me asked once after the opening's end (${asked(tTap, "me")})`, asked(tTap, "me") <= 1, { trail: trail(tTap) });
    ck("no page errors", errs.length === 0, errs); reset(); await ctx.close(); }

  console.log("\n[NET-3 (3) the paper portfolio: the connection comes back while the list's read is on its way, and it then gets no answer]");
  { const { c, q, errs } = await laptop(b); net.me = { paperPreview: true }; net.books = [BOOK];
    await q.goto(PREVIEW + "#portfolio", { waitUntil: "networkidle" }); await q.waitForSelector("#pf-list tbody tr", { timeout: 8000 }); await q.waitForTimeout(1000);
    // the list's read waits as the page opens (nothing of it on screen yet); then a refresh whose health gets no answer and
    // whose alerts are answered: the connection comes back (BACK_EVENT) while the list's read is on its way, so that return
    // asks nothing of it; the read then gets no answer, and asks again at once (lib/pf.ts), the next ask waiting in turn
    net.park = { pf_list: 1 }; const tR = Date.now(); await q.reload({ waitUntil: "load" });
    const parked = await until(() => (net.parked.pf_list ?? []).length >= 1, 8000); await q.waitForTimeout(1500);
    net.failOnce = { health: 1 }; const tF = Date.now(); await q.locator("#nxt").click();
    const back = await until(() => asked(tF, "health") >= 1 && (net.failOnce.health ?? 0) === 0 && outN(tF, "alerts") >= 1, 8000); await q.waitForTimeout(500);
    net.park = { pf_list: 1 }; const tA = Date.now(); go("pf_list", "abort");
    // meanwhile what this device last read is on screen, as it was before NET-3 (the review of NET-3: "loading…" until then)
    const meanwhile = await until(async () => asked(tA, "pf_list") >= 1 && !!(await q.$("#pf-kept")), 8000, 100);
    const k1 = await q.evaluate(() => document.querySelector("#pf-kept")?.textContent ?? null);
    ck(`the list's read got no answer after the connection came back while it was on its way: it is asked again at once, and meanwhile what this device last read is on screen, not "loading…" (${asked(tA, "pf_list")} asks; "${k1}")`, parked && back && meanwhile, { parked, back, trail: trail(tR) });
    const tB = Date.now(); go("pf_list");
    const fresh = await until(async () => !(await q.$("#pf-kept")) && (await bars(q)).net === null && !!(await q.$("#pf-list tbody tr")), 8000, 100); await q.waitForTimeout(500);
    ck(`  with its answer the kept line and the bar go within 8 s, the list asked once (${asked(tA, "pf_list")})`, fresh && asked(tA, "pf_list") <= 1, { bar: await bars(q), trail: trail(tB) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-3 (4) a laptop: a yield curve's answer is cut off while it is read as the page opens, the next answers after it]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(2000);
    net.cut = { curve: 1 }; net.hold = { health: 600, table: 600 }; const tR = Date.now(); await q.reload({ waitUntil: "load" });
    const cut = await until(() => cutAt(tR, "curve") === 1, 5000);
    const ok = await until(async () => asked(tR, "curve") >= 3 && (await bars(q)).net === null, 8000, 100); net.hold = {}; await q.waitForTimeout(800);
    ck(`one curve's answer is cut off while it is read and the table and health are answered after it: that curve is asked again and the bar goes within 8 s, not at the curves' own turn half an hour on (${asked(tR, "curve")} asks; "${(await bars(q)).net}")`, cut && ok, { trail: trail(tR), errs });
    ck(`  once: the curves asked three times in all (${asked(tR, "curve")})`, asked(tR, "curve") <= 3, { trail: trail(tR) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-3 (4) the Home Screen app: the table's answer is cut off while it is read, as the opening plays]");
  { const { ctx, p, errs } = await homeApp(b);
    await p.waitForTimeout(1500); const l0 = await level(p);
    // the alerts' answer held 400 ms, so it is let go after the cut table's failure when the opening ends (lib/hold.ts) and
    // is the connection's return that asks the table again (the review of NET-3: without it, the return came from the
    // yield curves, which a phone asks only once the kept rows are drawn)
    net.cut = { table: 1 }; net.hold = { alerts: 400 }; const tR = Date.now();
    await p.reload({ waitUntil: "domcontentloaded" }); const pl = await p.waitForSelector("#opening canvas", { timeout: 8000 }).then(() => true, () => false);
    const cut = await until(() => cutAt(tR, "table") === 1, 5000); await at(p, 2.0);
    const under = await p.evaluate(() => document.querySelectorAll(".mp-row").length);
    const tTap = Date.now(); await p.touchscreen.tap(195, 400);
    const ok = await until(async () => { const l = await level(p); return l != null && l > l0 && (await bars(p)).net === null; }, 8000, 100); await p.waitForTimeout(1000);
    const n = { table: asked(tTap, "table") };
    ck(`the opening played and the table's answer was cut off while it was read: nothing is drawn underneath before the opening's end, as with any other answer (${under} rows)`, pl && cut && under === 0, { under, trail: trail(tR) });
    ck(`the table is asked again at the opening's end and shows a fresh level, with no bar, within 8 s (kept ${l0}), not the kept copy until the next minute`, ok && n.table >= 1, { n, l: await level(p), bar: await bars(p), trail: trail(tTap) });
    ck(`  once: the table asked once after the opening's end (${JSON.stringify(n)})`, n.table <= 1, { trail: trail(tTap) });
    ck("no page errors", errs.length === 0, errs); reset(); await ctx.close(); }

  console.log("\n[NET-3 (2) the server refuses me as the page opens (its database), then serves again]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1500);
    net.dbActs = ["me", "table"]; const tR = Date.now(); await q.reload({ waitUntil: "load" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(2000);
    const n0 = asked(tR, "me"); net.dbActs = []; const t1 = Date.now(); await q.locator("#nxt").click();
    const again = await until(() => outN(t1, "me") >= 1, 8000); await q.waitForTimeout(800);
    await q.locator("#userchip").click(); await q.waitForTimeout(800);
    const box = await q.evaluate(() => ({ account: !!document.querySelector(".modal.acct"), signIn: !!document.querySelector(".gatewrap"), token: localStorage.getItem("om_token") != null }));
    ck(`me refused as the page opens is asked again at the next refresh once the server serves (${n0}, then ${asked(t1, "me")}), and the account chip then opens the account box, not a sign-out at the first click`, n0 <= 2 && again && box.account && !box.signIn && box.token, { box, trail: trail(tR) });
    if (box.account) { await q.keyboard.press("Escape"); await q.locator(".modal.acct .x").click().catch(() => undefined); }
    if (!box.token) { await q.evaluate((t) => localStorage.setItem("om_token", t), token); await q.reload({ waitUntil: "networkidle" }); }
    // a server that keeps refusing me: asked once a refresh, never at each return of the connection (the alerts never
    // answered and the table's answer held 300 ms, so an answer follows a failure at each refresh: the review of NET-3 found
    // that without them no return came, and a me asked at each return passed; on such a page it was asked 10 times)
    await q.waitForTimeout(1000); net.dbActs = ["me"]; net.downActs = ["alerts"]; net.hold = { table: 300 }; const t2 = Date.now(); await q.reload({ waitUntil: "load" }); await q.waitForTimeout(2000);
    for (let k = 0; k < 3; k++) { await q.locator("#nxt").click(); await q.waitForTimeout(2000); }
    ck(`  where the server keeps refusing me it is asked at the open and once a refresh, the page's first included (${asked(t2, "me")} asks with 3 refreshes)`, asked(t2, "me") <= 5, { trail: trail(t2) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[WS-2 WATCHLIST: the list of starred names gets no answer, or is refused, as the page opens]");
  { const { c, q, errs } = await laptop(b);
    const star = () => q.evaluate(() => { const e = document.querySelector(".star"); return e ? { cls: e.className, text: e.textContent } : null; });
    await q.goto(PREVIEW + "#watch", { waitUntil: "networkidle" }); await q.waitForSelector(".star.on", { timeout: 8000 }); await q.waitForTimeout(1000);
    // no answer as the page opens; the page's first refresh ends (its read again then gets no answer either), and the
    // table's answer, held until then, comes after it: the connection's return with no "online" and no refresh (the
    // review of WS-2: a return at the first refresh's health was also that refresh's end, which read it anyway). The
    // fault is lifted and the table let go together, so a read on its way then is counted after
    net.downActs = ["watch_syms"]; net.park = { table: 1 }; const tR = Date.now(); await q.reload({ waitUntil: "load" });
    const unread = await until(async () => asked(tR, "watch_syms") >= 1 && outN(tR, "health") >= 1 && (net.parked.table ?? []).length >= 1 && !!(await q.$(".star.unk")), 8000);
    await q.waitForTimeout(800); const s0 = await star();
    net.downActs = []; const tRel = Date.now(); go("table", "answer");
    const lit = await until(async () => outN(tRel, "watch_syms") >= 1 && !!(await q.$(".star.on")), 8000, 100); await q.waitForTimeout(800);
    ck(`no answer for the list of starred names ("${s0?.text}"): once the connection is back it is read again and the star is lit within 8 s, not a "?" until a star is pressed or a name added (${asked(tRel, "watch_syms")} reads)`, unread && lit, { s0, s1: await star(), trail: trail(tR) });
    ck(`  once after the table's answer (${asked(tRel, "watch_syms")}); before it, while it got no answer, read at most once for each of the page's few other answers, not in a loop with WATCHLIST's own list and feed, which follow each change of it (${asked(tR, "watch_syms", tRel)} reads in ${tRel - tR} ms)`, asked(tRel, "watch_syms") <= 1 && asked(tR, "watch_syms", tRel) <= 10, { trail: trail(tR).slice(0, 600) });
    // refused as the page opens (its database); the server then serves: the next refresh reads it again
    await q.waitForTimeout(500); net.dbActs = ["watch_syms"]; const tD = Date.now(); await q.reload({ waitUntil: "load" });
    const refused = await until(async () => asked(tD, "watch_syms") >= 1 && !!(await q.$(".star.unk")), 8000); await q.waitForTimeout(1000);
    net.dbActs = []; const tF = Date.now(); await q.locator("#nxt").click();
    const lit2 = await until(async () => outN(tF, "watch_syms") >= 1 && !!(await q.$(".star.on")), 8000, 100);
    ck(`the list refused as the page opens: once the server serves, the next refresh reads it again and the star is lit (${asked(tF, "watch_syms")} reads)`, refused && lit2, { s: await star(), trail: trail(tD) });
    // refused again, a refresh's read on its way (its refusal 3 s on), and a "?" pressed meanwhile: the press is that
    // read's, and when it is refused the line at the foot says so (the review of WS-2: the press asked nothing, and
    // nothing was said)
    await q.waitForTimeout(500); net.dbActs = ["watch_syms"]; const tP = Date.now(); await q.reload({ waitUntil: "load" });
    await until(async () => !!(await q.$(".star.unk")), 8000); await q.waitForTimeout(1000);
    net.hold = { watch_syms: 3000 }; const tN = Date.now(); await q.locator("#nxt").click();
    const onWay = await until(() => asked(tN, "watch_syms") >= 1, 5000); await q.waitForTimeout(300);
    const pending = outN(tN, "watch_syms") === 0; await q.locator(".star.unk").first().click();
    const said = await until(async () => /Your watchlist could not be read/.test(await q.evaluate(() => document.querySelector("#watchbar")?.textContent ?? "")), 8000, 100);
    ck(`a "?" pressed while a refresh's read of the list is on its way waits for that read, asking none of its own, and the line at the foot says it still cannot be read (${asked(tN, "watch_syms")} reads)`, onWay && pending && said && asked(tN, "watch_syms") === 1, { pending, bar: await q.evaluate(() => document.querySelector("#watchbar")?.textContent ?? null), trail: trail(tP) });
    // the server then serves, and the next refresh reads the list: the line goes with it, not six seconds on above lit
    // stars (the re-check of WS-2)
    net.hold = {}; net.dbActs = []; await q.locator("#nxt").click();
    const litL = await until(async () => !!(await q.$(".star.on")), 5000, 50), tLit = Date.now();
    const gone = await until(async () => !(await q.$("#watchbar")), 1000, 50);
    ck(`  once the list is read (the next refresh), the line saying it could not be goes with it (${Date.now() - tLit} ms after the star is lit)`, litL && gone, { bar: await q.evaluate(() => document.querySelector("#watchbar")?.textContent ?? null) });
    // and a name added through the add box while such a read is on its way: the write's answer is the server's list, and
    // the older read's refusal, which comes after it, does not put the stars back to "?"
    await q.waitForTimeout(500); net.dbActs = ["watch_syms"]; await q.reload({ waitUntil: "load" });
    await until(async () => !!(await q.$(".star.unk")), 8000); await q.waitForTimeout(1000);
    net.hold = { watch_syms: 3000 }; const tA = Date.now(); await q.locator("#nxt").click();
    await until(() => asked(tA, "watch_syms") >= 1, 5000); await q.waitForTimeout(300);
    const pendingA = outN(tA, "watch_syms") === 0; await q.locator("#wl-add").fill("NVDA"); await q.locator("#wl-add").press("Enter");
    const added = await until(() => outN(tA, "watch_set") >= 1, 5000), beforeRead = outN(tA, "watch_syms") === 0; await q.waitForTimeout(4000);
    const sA = await star();
    ck(`a name added while a read of the list is on its way: the stars show the write's list, not a "?" again when that older read is refused ("${sA?.text}")`, pendingA && added && beforeRead && outN(tA, "watch_syms") >= 1 && sA?.cls.includes("on"), { pendingA, beforeRead, sA, trail: trail(tA) });
    net.hold = {}; net.dbActs = [];
    // a server that keeps refusing it, beside a route that never answers (each refresh then has a return of the
    // connection): read at each refresh, never at each return
    await q.waitForTimeout(500); net.dbActs = ["watch_syms"]; net.downActs = ["alerts"]; net.hold = { watch_list: 300 }; const t2 = Date.now(); await q.reload({ waitUntil: "load" }); await q.waitForTimeout(2000);
    for (let k = 0; k < 3; k++) { await q.locator("#nxt").click(); await q.waitForTimeout(2000); }
    ck(`  where the server keeps refusing it, it is read at the open and once a refresh, the page's first included (${asked(t2, "watch_syms")} reads with 3 refreshes)`, asked(t2, "watch_syms") <= 5, { trail: trail(t2) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-4 the sign-in screen and the account box: a request cut off while it is read, or not answered]");
  { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const q = await c.newPage(); const errs = []; q.on("pageerror", (e) => errs.push(e.message)); await api(q);
    const errLine = (sel) => q.evaluate((sel) => document.querySelector(sel)?.textContent ?? null, sel);
    // each sign-in from a fresh sign-in screen with no bar, so the bar each raises is its own (the review of NET-4)
    const fresh = async () => { await q.goto(PREVIEW, { waitUntil: "load" }); await q.waitForSelector("#g-id", { timeout: 8000 }); await q.waitForTimeout(500);
      await q.fill("#g-id", "reader@example.com"); await q.fill("#g-pw", "password123"); return (await bars(q)).net; };
    // the sign-up's question cut off as the sign-in screen opens: it is asked once, and nothing would ask it again to take a
    // bar down, so it raises none (the review of NET-4: "No connection." stood there after the connection was back)
    net.cut = { auth_info: 1 }; const tQ = Date.now(); await q.goto(PREVIEW, { waitUntil: "load" }); await q.waitForSelector("#g-id", { timeout: 8000 });
    const cutQ = await until(() => cutAt(tQ, "auth_info") === 1, 5000); await q.waitForTimeout(1500); const bQ = await bars(q);
    ck(`the sign-up's question cut off as the sign-in screen opens raises no bar, as nothing on that screen would ask it again ("${bQ.net}")`, cutQ && bQ.net === null, { bQ, trail: trail(tQ) });
    // a sign-in whose answer is cut off while it is read: the page's words for no answer, not "Sign-in failed (200)"
    const b0 = await fresh(); net.cut = { login: 1 }; const t1 = Date.now(); await q.click(".gatewrap button.go");
    const said = await until(async () => /No connection to the Monitor's server/.test((await errLine(".gatewrap .err")) ?? ""), 8000, 100); const e1 = await errLine(".gatewrap .err"), b1 = await bars(q);
    ck(`a sign-in whose answer is cut off while it is read says there is no connection ("${e1}"), not "Sign-in failed (200)", and the bar, which said nothing before, says so ("${b1.net}")`, b0 === null && cutAt(t1, "login") === 1 && said && /^No connection\./.test(b1.net ?? ""), { b0, e1, b1, trail: trail(t1) });
    // one that gets no answer at all: the same, not the browser's own words ("Failed to fetch")
    const b2 = await fresh(); net.failOnce = { login: 1 }; const tN = Date.now(); await q.click(".gatewrap button.go");
    const saidN = await until(async () => asked(tN, "login") >= 1 && (net.failOnce.login ?? 0) === 0 && /No connection to the Monitor's server/.test((await errLine(".gatewrap .err")) ?? ""), 8000, 100); const eN = await errLine(".gatewrap .err"), bN = await bars(q);
    ck(`  and one that gets no answer at all says the same ("${eN}"), not the browser's own words, and so does the bar ("${bN.net}")`, b2 === null && saidN && /^No connection\./.test(bN.net ?? ""), { b2, eN, bN, trail: trail(tN) });
    // the next try is answered: signed in, the page opens, and the bar goes
    const t2 = Date.now(); await q.click(".gatewrap button.go");
    const inn = await until(async () => !!(await q.$("#topbar")) && (await bars(q)).net === null, 10000, 100);
    ck(`  the next try, answered, signs in: the page opens and the bar goes`, inn && outN(t2, "login") === 1, { bar: await bars(q), trail: trail(t2).slice(0, 300) });
    await q.waitForSelector("table.mkt tbody tr:not(.cls)", { timeout: 8000 }); await q.waitForTimeout(1000);
    const box = async () => { await q.locator("#userchip").click(); await q.waitForSelector(".modal.acct #c-cur", { timeout: 5000 }); await q.fill("#c-cur", "password123"); await q.fill("#c-new", "password456"); await q.fill("#c-new2", "password456"); };
    // the account box's password change with no answer: the same words in the box, and the bar
    await box(); net.failOnce = { change_password: 1 }; const t3 = Date.now(); await q.locator(".modal.acct form button[type=submit]").click();
    const said3 = await until(async () => /No connection to the Monitor's server/.test((await errLine(".modal.acct .err")) ?? ""), 8000, 100); const e3 = await errLine(".modal.acct .err"), b3 = await bars(q);
    ck(`the account box's password change with no answer says there is no connection ("${e3}"), and so does the bar ("${b3.net}")`, asked(t3, "change_password") === 1 && said3 && /^No connection\./.test(b3.net ?? ""), { e3, b3, trail: trail(t3) });
    await q.keyboard.press("Escape"); await q.locator(".modal.acct .x").click().catch(() => undefined); await q.waitForTimeout(500);
    // a password changed while the connection comes back: a refresh's health, alerts and table got no answer, and the
    // change's answer is the connection's return, at which App asks health again at once, before the new token is stored,
    // so with the old one, which the server now refuses (401); the panels ask after it is stored. Health is asked again
    // with the new one, and the reader stays signed in (the review of NET-4: the 401 cleared the new token and signed the
    // reader out, right after the change)
    net.downActs = ["health", "alerts", "table"]; const t4 = Date.now(); await q.locator("#nxt").click();
    await until(() => asked(t4, "health") >= 1 && asked(t4, "table") >= 1, 5000); await q.waitForTimeout(800); net.downActs = [];
    await box(); const t5 = Date.now(); await q.locator(".modal.acct form button[type=submit]").click();
    const changed = await until(async () => /Password changed/.test((await errLine(".modal.acct .err")) ?? ""), 8000, 100); await q.waitForTimeout(3000);
    const st = await q.evaluate(() => ({ gate: !!document.querySelector(".gatewrap"), token: localStorage.getItem("om_token") ?? sessionStorage.getItem("om_token") }));
    const again = net.log.some((x) => x.at >= t5 && x.a === "health" && /\.sig-new$/.test(x.tok)), hOk = await dataOk(q, 3000);
    ck(`a password changed as the connection comes back: health, asked at once with the old token, is refused (${net.refused401 ?? 0}) and asked again with the new one (the DATA chip ok), and the reader stays signed in with the new token, not signed out`, changed && !st.gate && /\.sig-new$/.test(st.token ?? "") && (net.refused401 ?? 0) >= 1 && again && hOk, { st, again, hOk, refused: net.refused401, trail: trail(t5).slice(0, 400) });
    // another account's sign-in arrives in this browser (another tab) while a request of this one is on its way, which the
    // server then refuses (401): it is not asked for the other account, and the other's sign-in is not cleared (the
    // re-check of NET-4: a star's change made for one account was written in the other's list)
    const other = Buffer.from(JSON.stringify({ id: "other@example.com" })).toString("base64") + ".sig";
    await q.keyboard.press("Escape"); await q.locator(".modal.acct .x").click().catch(() => undefined); await q.waitForTimeout(500);
    net.park.health = 1; const t6 = Date.now(); await q.locator("#nxt").click(); await until(() => (net.parked.health ?? []).length >= 1, 5000);
    await q.evaluate((t) => { if (localStorage.getItem("om_token")) localStorage.setItem("om_token", t); else sessionStorage.setItem("om_token", t); }, other);
    const t7 = Date.now(); go("health", "401"); await q.waitForTimeout(2500);
    const st2 = await q.evaluate(() => localStorage.getItem("om_token") ?? sessionStorage.getItem("om_token")), forOther = net.log.filter((x) => x.at >= t7 && x.a === "health" && x.tok === `Bearer ${other}`).length;
    ck(`another account's sign-in arriving while a request is on its way that is then refused (401): it is not asked for the other account (${forOther}), and the other's sign-in stays`, forOther === 0 && st2 === other, { st2, forOther, trail: trail(t6).slice(0, 300) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
