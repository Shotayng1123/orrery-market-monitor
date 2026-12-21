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
// Run from web/:  node e2e/run.cjs back-online   (the runner starts the built site this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright"); const { routes } = require("./harness.cjs");
const PREVIEW = "http://localhost:5187/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const token = Buffer.from(JSON.stringify({ id: "reader@example.com" })).toString("base64") + ".sig";
// the stand-in server: every request logged when it reaches the handler (`log`) and when its answer goes (`out`).
// downActs: these get no answer; failOnce: the next N of an action get none (an exact count, not a flag cleared by
// polling); park: the next N of an action wait until the check lets them go (`go`), answered or with no answer; hold: ms;
// dbActs: these are refused with the database's words (500, as the server answers when its database cannot be read)
const net = { mode: "ok", downActs: [], failOnce: {}, hold: {}, park: {}, parked: {}, dbActs: [], log: [], out: [], table: 0 };
const reset = () => { net.mode = "ok"; net.downActs = []; net.failOnce = {}; net.hold = {}; net.park = {}; for (const k in net.parked) for (const g of net.parked[k]) g("abort"); net.parked = {}; net.dbActs = []; };
const row = (i, symbol, name, cls, last) => ({ symbol, name, cls, market: "TSE", currency: "JPY", decimals: 1, group: cls === "Currency" ? "fx" : cls === "Fixed income" ? "rates" : "equity", order: i, last, lastAt: new Date().toISOString(), live: false, closes: { d1: last * 0.99 }, closeDates: {}, pct: { d1: 1.01, w1: 2.2, m1: -3.1, m3: 4.4, m12: 12.5, m36: 30 }, z1m: 0.4, pos52: 61, vs200: 3.2 });
// a market table whose first level rises by one with every answer, so a fresh answer can be told from a kept one
const table = () => ({ asOf: new Date().toISOString(), rows: [row(1, "^N225", "Nikkei 225", "Equities", 57000 + (++net.table)), row(2, "1306.T", "TOPIX", "Equities", 388), row(3, "USDJPY=X", "USD/JPY", "Currency", 158.4), row(4, "^TNX", "UST 10Y", "Fixed income", 4.859)] });
const api = async (p) => { await routes(p); await p.route("**/fakeapi?*", async (r) => {
  const a = new URL(r.request().url()).searchParams.get("action"); net.log.push({ a, at: Date.now() });
  if (net.mode === "down" || net.downActs.includes(a)) return r.abort("internetdisconnected");
  if ((net.failOnce[a] ?? 0) > 0) { net.failOnce[a]--; return r.abort("internetdisconnected"); }
  if ((net.park[a] ?? 0) > 0) { net.park[a]--; const how = await new Promise((res) => { (net.parked[a] ??= []).push(res); }); if (how === "abort") return r.abort("internetdisconnected"); }
  if (net.hold[a]) await new Promise((res) => setTimeout(res, net.hold[a]));
  net.out.push({ a, at: Date.now() });
  if (net.dbActs.includes(a)) return r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "the Monitor's database could not be read" }) });
  const ok = (x) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(x) });
  if (a === "curve") return ok({ current: null, ghost: null });
  if (a === "me") return ok({ email: "reader@example.com", role: "user", mustChange: false }); if (a === "table") return ok(table()); return r.fallback(); }); };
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

(async () => { const b = await chromium.launch();
  console.log("\n[(i) a laptop: the connection comes back while a refresh's health is on its way]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1500);
    // the refresh-now chip's refresh, its health held until the check lets it go: with no answer, answered, or (the
    // control) with no answer and the "online" after the refresh has ended
    for (const kind of ["fail", "answered", "control"]) {
      const h0 = await hlth(q);
      net.park.health = 1; await q.locator("#nxt").click(); const parked = await until(() => (net.parked.health ?? []).length > 0, 5000);
      if (kind !== "control") await q.evaluate(() => window.dispatchEvent(new Event("online")));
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
      if (kind === "answered") ck(`health answered after the connection came back while it was on its way: nothing more is asked (health none after it, the table and the alerts once each) (${JSON.stringify(n)})`, parked && ok && n.health === 0 && n.table === 1 && n.alerts === 1, { n, trail: trail(tRel) });
      if (kind === "control") ck(`the "online" after the refresh has ended: health is asked at once and, with its answer, the DATA chip is ok, as before (${JSON.stringify(n)})`, parked && ok && !!h1?.cls.includes("hl-ok") && n.healthOut >= 1, { n, h1, trail: trail(tRel) });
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

  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
