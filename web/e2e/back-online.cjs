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
// NET-5 (21 Dec 2026): the readers the page's connection return still missed, each checked so it fails on the page before
// NET-5: (1) one order's own page (components/pf/Orders.tsx), asked once: "Offline" for good, and after a cancel whose answer
// was lost WORKING with a live CANCEL for good; (2) the notifications window and its offer on the phone's watchlist
// (components/Notify.tsx), asked when opened: the window no controls and "No connection" until opened again, the offer
// nothing for the visit; (3) the manager's list of
// accounts (auth/Account.tsx), the same; (4) the search at the top and WATCHLIST's add box (lib/candidates.ts): a search
// with no answer read as no match and was never asked again, and Enter opened or added the text typed ("toyota"), also
// with a connection where Enter came before the names. And none of them asked at each return where the server refused it.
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
const PF = require("./pf-net5.json"), { S } = require("./standin.cjs"), crypto = require("crypto");
net.sets = [];
// the server's push key (any EC P-256 point: the browser's subscribe is a stand-in, as e2e/notifications.cjs's)
const kp = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export({ format: "jwk" });
const PUSH_KEY = Buffer.concat([Buffer.from([4]), Buffer.from(kp.x, "base64url"), Buffer.from(kp.y, "base64url")]).toString("base64url");
const FAKE_PUSH = () => { const KEY = "t_push_sub"; const mk = () => ({ endpoint: "https://fcm.googleapis.com/fcm/send/test-device-1", toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "x", auth: "y" } }; }, async unsubscribe() { sessionStorage.removeItem(KEY); return true; } });
  PushManager.prototype.subscribe = async function () { sessionStorage.setItem(KEY, "1"); return mk(); };
  PushManager.prototype.getSubscription = async function () { return sessionStorage.getItem(KEY) ? mk() : null; }; };
const ACCOUNTS = [{ email: "reader@example.com", role: "manager", status: "active", mustChange: false, createdAt: "2026-11-01T00:00:00Z", lastSeen: new Date().toISOString(), logins: 9, watch: 1 }, { email: "new@example.com", role: "user", status: "pending", mustChange: false, createdAt: "2026-12-20T00:00:00Z", lastSeen: null, logins: 0, watch: 0 }];
const reset = () => { net.pf = false; net.pfCancelled = false; net.loseCancel = false; net.mode = "ok"; net.downActs = []; net.failOnce = {}; net.hold = {}; net.park = {}; for (const k in net.parked) for (const g of net.parked[k]) g("abort"); net.parked = {}; net.refuseTok = null; net.refused401 = 0; net.cut = {}; net.me = {}; net.books = []; net.dbActs = []; net.pfMissing = []; net.emptySearch = false; };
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
  if (net.loseCancel && a === "pf_order_cancel") { net.pfCancelled = true; net.loseCancel = false; net.mode = "down"; return r.abort("internetdisconnected"); }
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
  // NET-5: a paper book with one working order (made by the local copy's engine, lib/mockPf.ts: e2e/pf-net5.json), which
  // the stand-in cancels when asked (pfCancelled); loseCancel: the cancel is made and its answer lost, and from then no
  // request gets an answer (the connection dropped as it was sent)
  if (net.pf && a === "pf_list") return ok(PF.pf_list);
  if (net.pf && a === "pf_get") return ok(PF.pf_get);
  if (net.pf && a === "pf_form") return ok(PF.pf_form);
  if (net.pf && a === "pf_orders") return ok(net.pfCancelled ? PF.pf_orders_c : PF.pf_orders);
  if (net.pf && a === "pf_order" && r.request().method() === "GET" && (net.pfMissing ?? []).includes(new URL(r.request().url()).searchParams.get("order"))) return r.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "No such order." }) });
  if (net.pf && a === "pf_order" && r.request().method() === "GET") return ok(net.pfCancelled ? PF.pf_order_c : PF.pf_order);
  if (net.pf && a === "pf_order_cancel") { net.pfCancelled = true; return ok({ order: PF.pf_order_c.order }); }
  // NET-5: the manager's list of accounts, and the search (a part of a symbol or of a name, as e2e/watchdata.cjs)
  if (a === "push_key") return ok({ key: PUSH_KEY });
  if (a === "push_state") return ok({ on: false, scope: null, kinds: null, sigmaLine: null });
  // an approve makes the waiting account active (approved); refuseSet: the next changes are refused with these words
  if (a === "admin_set") { if (net.refuseSet) return r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: net.refuseSet }) }); net.approved = true; return ok({ ok: true }); }
  if (a === "admin_users") return ok({ rows: ACCOUNTS.map((x) => (net.approved && x.status === "pending" ? { ...x, status: "active" } : x)), signup: "email", mail: { ready: false, from: null, via: null, problem: null } });
  if (a === "search" && net.emptySearch) return r.fulfill({ status: 200, contentType: "application/json", body: "" });
  if (a === "search") { const t = (new URL(r.request().url()).searchParams.get("q") ?? "").trim().toLowerCase(); return ok({ rows: t ? S.watch.search.filter((x) => x.symbol.toLowerCase().includes(t) || x.name.toLowerCase().includes(t)) : [] }); }
  if (a === "pf_list") return ok({ rows: net.books, cap: 5, open: net.books.length });
  // the watchlist (WS-2): its list, one row on WATCHLIST for it, and nothing in its feed
  if (a === "login") return ok({ token });   // NET-4: a sign-in answered
  // NET-4: a password changed: a new token, and from then the old one is refused with a 401 (the server's tokens_after)
  if (a === "change_password") { net.refuseTok = token; return ok({ token: token.replace(/\.sig$/, ".sig-new") }); }
  if (a === "watch_syms") return ok({ symbols: ["7203.T"] });
  if (a === "watch_set") { const w = JSON.parse(r.request().postData() || "{}"); net.sets.push({ ...w, at: Date.now() }); return ok({ symbols: w.on ? ["7203.T", w.symbol] : ["7203.T"] }); }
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

// BACK_ONLINE_PART (NET-5, 21 Dec 2026): two suites run this file, as layout-guard.cjs's halves do: `back-online`, NET-2's
// to NET-4's checks (74), and `back-online-2`, NET-5's and its reviews' (73), each far inside the runner's six minutes;
// with NET-5's first 40 checks in one suite the whole took 289 s on the engineer's machine, where GitHub's runs of the 74
// took 180 to 184 s against 177 s here; `back-online-2` took 176 s here with 60 (184 and 186 s in pull request #127's
// first run on GitHub), 202 s with 68 and 218 s with its 73. This file run alone runs the first.
const PART = ({ 2: 2 })[process.env.BACK_ONLINE_PART] ?? 1;
(async () => { await new Promise((r) => cutSrv.listen(0, "127.0.0.1", r)); const b = await chromium.launch();
  const hash = (q) => q.evaluate(() => location.hash);
  if (PART === 1) {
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

  }
  if (PART === 2) {
  console.log("\n[NET-5 (1) the paper book's one order: its read gets no answer, then the connection's return; a cancel whose answer is lost]");
  { const { c, q, errs } = await laptop(b); net.me = { paperPreview: true }; net.pf = true;
    const page = () => q.evaluate(() => { const x = document.querySelector("#pf-o-cancel"); return { drawer: document.querySelector("#pf-order")?.textContent.replace(/\s+/g, " ").trim() ?? null, err: document.querySelector("#pf-o-error")?.textContent ?? null, cancel: x ? (x.disabled ? "disabled" : "live") : null, msg: document.querySelector("#pf-orders-msg")?.textContent ?? null, bar: document.querySelector("#netbar")?.textContent ?? null }; });
    await q.goto(PREVIEW + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" }); await q.waitForSelector("#pf-working tr[data-order='1']", { timeout: 8000 }); await q.waitForTimeout(1000);
    // the connection drops and the order is opened: its page says it needs the server
    net.mode = "down"; await q.locator("#pf-working tr[data-order='1'] a").click();
    const off = await until(async () => /needs the server/.test((await page()).err ?? ""), 8000, 100); await q.waitForTimeout(500); const p0 = await page();
    // the connection comes back: the next refresh's health is answered (its return, BACK_EVENT, with no "online")
    net.mode = "ok"; const tRel = Date.now(); await q.locator("#nxt").click();
    const read = await until(async () => { const x = await page(); return /WORKING/.test(x.drawer ?? "") && !x.err; }, 8000, 100); await q.waitForTimeout(1500); const p1 = await page();
    ck(`an order opened with no connection says its page needs the server ("${p0.err}"); once the connection is back it is read again and shown within 8 s with its CANCEL, not "Offline" for good (${asked(tRel, "pf_order")} reads)`, off && read && p1.cancel === "live" && p1.bar === null, { p0, p1, trail: trail(tRel) });
    ck(`  once after the return (${asked(tRel, "pf_order")}; two where that refresh also moved the book's turn)`, asked(tRel, "pf_order") <= 2, { trail: trail(tRel) });
    // from a fresh page with the order open: a cancel the server makes, whose answer is lost as the connection drops
    await q.reload({ waitUntil: "networkidle" }); await q.waitForSelector("#pf-o-cancel:not([disabled])", { timeout: 8000 }); await q.waitForTimeout(1500);
    net.loseCancel = true; const tC = Date.now(); await q.locator("#pf-o-cancel").click();
    const lost = await until(async () => /may not have been made/.test((await page()).msg ?? ""), 8000, 100); await q.waitForTimeout(1500); const p2 = await page();
    net.mode = "ok"; const tB = Date.now(); await q.locator("#nxt").click();
    const shown = await until(async () => /CANCELLED/.test((await page()).drawer ?? ""), 8000, 100); await q.waitForTimeout(1000); const p3 = await page();
    ck(`a cancel whose answer is lost ("${p2.msg}"): once the connection is back the order's page is read again and shows it CANCELLED, with no CANCEL, within 8 s, not WORKING with a live CANCEL for good (${asked(tB, "pf_order")} reads)`, lost && net.pfCancelled && shown && p3.cancel === null, { p2, p3, trail: trail(tC) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-5 (2) the notifications window and its offer on the phone's watchlist: a read with no answer, then the connection's return]");
  { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); await c.grantPermissions(["notifications"], { origin: new URL(PREVIEW).origin });
    await c.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); } catch {} }, token); await c.addInitScript(FAKE_PUSH);
    const q = await c.newPage(); const errs = []; q.on("pageerror", (e) => errs.push(e.message)); await api(q);
    // the worker is in place from the second load (lib/push.ts needs its registration)
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForTimeout(1500); await q.reload({ waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    const win = () => q.evaluate(() => { const m = document.querySelector(".modal.ntf"); return m ? { state: m.querySelector(".ntf-state")?.textContent ?? null, buttons: [...m.querySelectorAll("button.go")].map((x) => x.textContent), msg: m.querySelector(".err")?.textContent ?? "" } : null; });
    const close = async () => { await q.keyboard.press("Escape"); await q.waitForTimeout(300); };
    // a refresh's health on its way; the window opened meanwhile, its read with no answer; then health is answered: the
    // connection's return with no "online"
    net.park = { health: 1 }; await q.locator("#nxt").click(); await until(() => (net.parked.health ?? []).length >= 1, 5000);
    net.downActs = ["push_key"]; const tO = Date.now(); await q.evaluate(() => window.dispatchEvent(new Event("om:notify")));
    const none = await until(async () => /No connection/.test((await win())?.msg ?? ""), 8000, 100); await q.waitForTimeout(500); const w0 = await win();
    net.downActs = []; const tRel = Date.now(); go("health", "answer");
    const back = await until(async () => (await win())?.state === "Off for this device", 8000, 100); await q.waitForTimeout(800); const w1 = await win();
    ck(`the notifications window opened while its read gets no answer ("${w0?.msg}", ${w0?.buttons.length} buttons): once the connection is back it is read again within 8 s, with this device's state and its button, and the words go (${asked(tRel, "push_key")} reads)`, none && w0?.buttons.length === 0 && back && w1?.buttons.join() === "TURN ON NOTIFICATIONS" && w1?.msg === "", { w0, w1, trail: trail(tO) });
    ck(`  once (${asked(tRel, "push_key")})`, asked(tRel, "push_key") <= 1, { trail: trail(tRel) });
    await close();
    // the connection comes back while the window's read is on its way, and that read then gets no answer: asked again at
    // once, once (a refresh whose health gets no answer and whose table and alerts are answered after it: the return)
    net.park = { push_key: 1 }; await q.evaluate(() => window.dispatchEvent(new Event("om:notify"))); await until(() => (net.parked.push_key ?? []).length >= 1, 5000);
    net.failOnce = { health: 1 }; net.hold = { table: 400, alerts: 400 }; const tF = Date.now(); await q.evaluate(() => window.dispatchEvent(new Event("online")));
    const ret = await until(() => asked(tF, "health") >= 1 && (net.failOnce.health ?? 0) === 0 && outN(tF, "alerts") >= 1, 8000); await q.waitForTimeout(500);
    const tA = Date.now(); go("push_key", "abort");
    const back2 = await until(async () => (await win())?.state === "Off for this device", 8000, 100); await q.waitForTimeout(800); const w2 = await win();
    ck(`  the connection back while its read was on its way, which then got no answer: asked again at once and shown within 8 s (${asked(tA, "push_key")} reads after)`, ret && back2 && w2?.msg === "" && asked(tA, "push_key") === 1, { w2, trail: trail(tF) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }
  // the offer on the phone's watchlist (NotifyNudge): its first read with no answer offered nothing for the visit
  { const c = await b.newContext({ ...devices["iPhone 13"] }); await c.grantPermissions(["notifications"], { origin: new URL(PREVIEW).origin });
    await c.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); localStorage.setItem("om_a2hs_hide", "1"); sessionStorage.setItem("om.opening.skip", "1"); } catch {} }, token); await c.addInitScript(FAKE_PUSH);
    const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await api(p);
    await p.goto(PREVIEW + "#watch", { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
    net.downActs = ["push_key"]; const tR = Date.now(); await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".mp-row", { timeout: 8000 });
    const failed = await until(() => asked(tR, "push_key") >= 1, 8000); await p.waitForTimeout(1000); const n0 = !!(await p.$("#ntf-nudge"));
    net.downActs = []; const tRel = Date.now(); await p.evaluate(() => window.dispatchEvent(new Event("online")));
    const shown = await until(async () => !!(await p.$("#ntf-nudge button")), 8000, 100);
    ck(`the phone's watchlist: the offer's read got no answer (offer shown: ${n0}); once the connection is back it is read again and TURN ON is offered within 8 s (${asked(tRel, "push_key")} reads)`, failed && !n0 && shown, { trail: trail(tR) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-5 (3) the manager's list of accounts: its read gets no answer, then the connection's return]");
  { net.me = { role: "manager" }; const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    const box = () => q.evaluate(() => ({ err: document.querySelector(".modal.acct .acct-adm .err")?.textContent ?? null, rows: [...document.querySelectorAll(".modal.acct .acct-adm tbody tr")].map((r) => r.textContent.replace(/\s+/g, " ").trim()) }));
    net.park = { health: 1 }; await q.locator("#nxt").click(); await until(() => (net.parked.health ?? []).length >= 1, 5000);
    net.downActs = ["admin_users"]; const tO = Date.now(); await q.locator("#userchip").click();
    const none = await until(async () => /No connection/.test((await box()).err ?? ""), 8000, 100); const b0 = await box();
    net.downActs = []; const tRel = Date.now(); go("health", "answer");
    const read = await until(async () => { const x = await box(); return x.rows.length === 2 && x.err === null; }, 8000, 100); await q.waitForTimeout(800); const b1 = await box();
    ck(`the account box opened while the list of accounts gets no answer ("${b0.err}", ${b0.rows.length} rows): once the connection is back it is read again within 8 s, its rows shown and the words gone (${asked(tRel, "admin_users")} reads)`, none && b0.rows.length === 0 && read && /waiting/.test(b1.rows[1] ?? ""), { b0, b1, trail: trail(tO) });
    ck(`  once (${asked(tRel, "admin_users")})`, asked(tRel, "admin_users") <= 1, { trail: trail(tRel) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-5 (4) the search box at the top: a search with no answer, then the connection's return; Enter]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    const box = q.locator("#search input"), list = () => q.evaluate(() => [...document.querySelectorAll("#search .sres .sitem")].map((e) => e.textContent.replace(/\s+/g, " ").trim()));
    const home = async () => { await q.evaluate(() => { location.hash = "#market"; }); await box.fill(""); await q.keyboard.press("Escape"); await q.waitForTimeout(600); };
    // typed with no answer, and Enter
    net.downActs = ["search"]; const t0 = Date.now(); await box.fill("toyota");
    await until(() => asked(t0, "search") >= 1, 5000); await q.waitForTimeout(800); await box.press("Enter"); await q.waitForTimeout(800);
    const h0 = await hash(q), l0 = await list();
    ck(`"toyota" typed while the search gets no answer, and Enter: no page is opened for a guess (${h0}); the list says the search could not be made (${JSON.stringify(l0)})`, !/#asset\//.test(h0) && l0.some((x) => /could not be made/.test(x)), { h0, l0 });
    await home();
    // typed with no answer; the connection comes back (the next refresh's health answered) with the text still in the box
    net.downActs = ["search"]; const t1 = Date.now(); await box.fill("toyota"); await until(() => asked(t1, "search") >= 1, 5000); await q.waitForTimeout(800);
    net.downActs = []; const tRel = Date.now(); await q.locator("#nxt").click(); await box.focus();
    const found = await until(async () => (await list()).some((x) => /^7203\.T/.test(x)), 8000, 100); await q.waitForTimeout(500);
    await box.press("Enter"); await q.waitForTimeout(800); const h1 = await hash(q);
    ck(`"toyota" typed while the search gets no answer: once the connection is back it is searched again within 8 s and its names are listed (${asked(tRel, "search")} searches), and Enter opens the first, ${h1}, not a page for "TOYOTA"`, found && h1 === "#asset/7203.T", { h1, l: await list(), trail: trail(tRel) });
    ck(`  once (${asked(tRel, "search")})`, asked(tRel, "search") <= 1, { trail: trail(tRel) });
    await home();
    // with a connection, the names on their way (300 ms) and Enter pressed at once: it waits for them
    net.hold = { search: 300 }; await box.fill("toyota"); await box.press("Enter"); await q.waitForTimeout(1500); const h2 = await hash(q);
    ck(`"toyota" and Enter at once, its names on their way: Enter waits for them and opens the first (${h2}), not a page for "TOYOTA"`, h2 === "#asset/7203.T", { h2 });
    await home(); net.hold = {};
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[NET-5 (4) WATCHLIST's add box: names with no answer, then the connection's return; Enter]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW + "#watch", { waitUntil: "networkidle" }); await q.waitForSelector(".star.on", { timeout: 8000 }); await q.waitForTimeout(1000);
    const box = q.locator("#wl-add"), cands = () => q.evaluate(() => [...document.querySelectorAll("#wl-cands .sitem b")].map((e) => e.textContent)), msg = () => q.evaluate(() => document.querySelector("#wl-msg")?.textContent ?? null);
    net.downActs = ["search"]; net.sets = []; const t0 = Date.now(); await box.fill("toyota"); await until(() => asked(t0, "search") >= 1, 5000); await q.waitForTimeout(800);
    await box.press("Enter"); await q.waitForTimeout(1000); const s0 = net.sets.map((x) => x.symbol), m0 = await msg();
    ck(`"toyota" typed while the names get no answer, and Enter: nothing is added (${JSON.stringify(s0)}), and it says why ("${m0}")`, s0.length === 0 && /could not be looked up/.test(m0 ?? ""), { s0, m0 });
    net.downActs = []; const tRel = Date.now(); await q.locator("#nxt").click(); await box.focus();
    const found = await until(async () => (await cands()).includes("7203.T"), 8000, 100); await q.waitForTimeout(500); const m1 = await msg();
    ck(`  once the connection is back, with the text still in the box, its names are looked up again within 8 s (${asked(tRel, "search")} searches) and the words saying they could not be go ("${m1}")`, found && m1 === null && asked(tRel, "search") <= 1, { c: await cands(), m1, trail: trail(tRel) });
    await box.fill(""); await q.waitForTimeout(500);
    // with a connection, the names on their way (300 ms) and Enter pressed at once: no guess
    net.hold = { search: 300 }; net.sets = []; await box.fill("toyota"); await box.press("Enter"); await q.waitForTimeout(1500);
    const s2 = net.sets.map((x) => x.symbol), m2 = await msg();
    ck(`"toyota" and Enter at once, its names on their way: nothing is added by a guess (${JSON.stringify(s2)}); once they are in it says to choose one ("${m2}")`, s2.length === 0 && /Choose one/.test(m2 ?? ""), { s2, m2 });
    await box.fill(""); await q.waitForTimeout(500);
    net.sets = []; await box.fill("NVDA"); await box.press("Enter"); await q.waitForTimeout(1500); const s3 = net.sets.map((x) => x.symbol);
    ck(`  a symbol typed in full and Enter at once is still added, once its names are in (${JSON.stringify(s3)})`, s3.join() === "NVDA", { s3, m: await msg() });
    net.hold = {};
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[storm: readers that never get an answer, or are refused, while the page's other requests are answered]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    const box = q.locator("#search input");
    // the search never answers, the text stays in the box; three refreshes (each answered: a return of the connection)
    net.downActs = ["search"]; net.hold = { table: 300 }; const t0 = Date.now(); await box.fill("toyota"); await q.waitForTimeout(1500); const a0 = asked(t0, "search");
    for (let k = 0; k < 3; k++) { await q.locator("#nxt").click(); await q.waitForTimeout(2500); }
    ck(`a search that never answers: ${a0} as typed, then ${asked(t0, "search") - a0} with 3 refreshes (at most five a refresh, against a loop: about three, at each answer after a failure, and once at once where that came while it was on its way, as a paper read, lib/pf.ts)`, asked(t0, "search") - a0 <= 15, { trail: trail(t0).slice(0, 600) });
    await box.fill(""); await q.waitForTimeout(500); reset();
    // refused (its database) beside a route that never answers (each refresh then has a return): not asked at the returns
    net.dbActs = ["search"]; net.downActs = ["alerts"]; net.hold = { table: 300 }; const t1 = Date.now(); await box.fill("toyota"); await q.waitForTimeout(1500); const a1 = asked(t1, "search");
    for (let k = 0; k < 3; k++) { await q.locator("#nxt").click(); await q.waitForTimeout(2500); }
    ck(`a search refused beside a route that never answers: ${a1} as typed, then ${asked(t1, "search") - a1} with 3 refreshes (none: a refusal is not asked again at the connection's return)`, asked(t1, "search") - a1 === 0, { trail: trail(t1).slice(0, 600) });
    await box.fill(""); reset();
    ck("no page errors", errs.length === 0, errs); await c.close(); }
  { net.me = { role: "manager" }; const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    // the accounts list refused, the box open, the alerts never answered; three "online"s (each a refresh, and a return)
    net.dbActs = ["admin_users"]; net.downActs = ["alerts"]; net.hold = { table: 300 }; const t0 = Date.now(); await q.locator("#userchip").click(); await q.waitForTimeout(1500); const a0 = asked(t0, "admin_users");
    for (let k = 0; k < 3; k++) { await q.evaluate(() => window.dispatchEvent(new Event("online"))); await q.waitForTimeout(2500); }
    ck(`the accounts list refused: ${a0} as the box opens, then ${asked(t0, "admin_users") - a0} with 3 returns`, asked(t0, "admin_users") - a0 === 0, { trail: trail(t0).slice(0, 600) });
    // and never answered: asked at the returns, about once each
    await q.keyboard.press("Escape"); await q.locator(".modal.acct .x").click().catch(() => undefined); await q.waitForTimeout(300); reset(); net.me = { role: "manager" };
    net.downActs = ["admin_users", "alerts"]; net.hold = { table: 300 }; const t1 = Date.now(); await q.locator("#userchip").click(); await q.waitForTimeout(1500); const a1 = asked(t1, "admin_users");
    for (let k = 0; k < 3; k++) { await q.evaluate(() => window.dispatchEvent(new Event("online"))); await q.waitForTimeout(2500); }
    ck(`the accounts list never answered: ${a1} as the box opens, then ${asked(t1, "admin_users") - a1} with 3 returns (at most five a return, against a loop: about three, the "online" and each answer after a failure)`, asked(t1, "admin_users") - a1 <= 15, { trail: trail(t1).slice(0, 600) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[review (A) the manager's list: a change the server refuses, whose answer is the connection's return, keeps its words]");
  { net.me = { role: "manager" }; net.approved = false; const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    const box = () => q.evaluate(() => ({ err: document.querySelector(".modal.acct .acct-adm .err")?.textContent ?? null, rows: [...document.querySelectorAll(".modal.acct .acct-adm tbody tr")].map((r) => r.textContent.replace(/\s+/g, " ").trim()) }));
    await q.locator("#userchip").click(); const two = await until(async () => (await box()).rows.length === 2, 8000, 100);
    // APPROVE is made, and the read after it gets no answer: the list as it was, under "No connection"
    net.downActs = ["admin_users"]; const tA = Date.now(); await q.locator(".modal.acct .acct-adm tbody tr:nth-child(2) .chip-sm.on").click();
    const lost = await until(async () => /No connection/.test((await box()).err ?? ""), 8000, 50); const b0 = await box();
    // APPROVE pressed again on the row still drawn as waiting: the server refuses it, and its answer is the connection's return
    net.downActs = []; net.refuseSet = "That account is already active"; const tR = Date.now(); await q.locator(".modal.acct .acct-adm tbody tr:nth-child(2) .chip-sm.on").click();
    const said = await until(async () => /already active/.test((await box()).err ?? ""), 8000, 50); await q.waitForTimeout(2000); const b1 = await box();
    ck(`a change refused by the server ("${b1.err}") whose answer is the connection's return after the list's read got none: its words stay once the read it set off is answered (${asked(tR, "admin_users")} reads, rows ${JSON.stringify(b1.rows.map((x) => x.slice(0, 30)))})`,
      two && lost && said && /already active/.test(b1.err ?? "") && asked(tR, "admin_users") >= 1 && outN(tR, "admin_users") >= 1 && b1.rows.length === 2 && !/waiting/.test(b1.rows[1] ?? ""), { b0, b1, trail: trail(tA) });
    ck("no page errors", errs.length === 0, errs); reset(); net.refuseSet = null; net.approved = false; await c.close(); }

  console.log("\n[review (B) the search box at the top: Enter while the names are on their way, then Escape or a click elsewhere; a search asked again after the reader went on]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    const box = q.locator("#search input"), list = () => q.evaluate(() => [...document.querySelectorAll("#search .sres .sitem")].map((e) => e.textContent.replace(/\s+/g, " ").trim()));
    const home = async () => { await q.evaluate(() => { location.hash = "#market"; }); await box.fill(""); await q.keyboard.press("Escape"); await q.evaluate(() => document.activeElement && document.activeElement.blur()); await q.waitForTimeout(600); };
    await home();
    net.hold = { search: 1500 }; await box.fill("toyota"); await box.press("Enter"); await q.waitForTimeout(200); const l0 = await list();
    await box.press("Escape"); await q.waitForTimeout(2600); const h0 = await hash(q);
    ck(`"toyota" and Enter at once, the names 1.5 s away: the list says it is searching (${JSON.stringify(l0)}), and Escape before they come drops the Enter: no page opens (${h0})`, l0.some((x) => /searching/.test(x)) && !/#asset\//.test(h0), { l0, h0 });
    await home();
    net.hold = { search: 1500 }; await box.fill("toyota"); await box.press("Enter"); await q.waitForTimeout(200);
    await q.evaluate(() => { document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); document.activeElement && document.activeElement.blur(); }); await q.waitForTimeout(2600); const h1 = await hash(q);
    ck(`  the same, and a click elsewhere on the page before they come: no page opens (${h1})`, !/#asset\//.test(h1), { h1 });
    await home(); net.hold = {};
    // a search with no answer; the reader goes on to the page (the refresh chip); the connection comes back
    net.downActs = ["search"]; const t1 = Date.now(); await box.fill("toyota"); await until(() => asked(t1, "search") >= 1, 5000); await q.waitForTimeout(800);
    net.downActs = []; const tRel = Date.now(); await q.locator("#nxt").click();
    const again = await until(() => outN(tRel, "search") >= 1, 8000, 100); await q.waitForTimeout(1000); const l1 = await list();
    await box.focus(); await q.waitForTimeout(500); const l2 = await list();
    ck(`a search with no answer, asked again at the connection's return after the reader clicked elsewhere (${asked(tRel, "search")} searches): its list does not open over the page (${JSON.stringify(l1)}); back in the box, its names are there (${JSON.stringify(l2.slice(0, 2))})`, again && l1.length === 0 && l2.some((x) => /^7203\.T/.test(x)), { l1, l2, trail: trail(tRel) });
    await home();
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[review (C) the paper book's one order: opened, closed, and opened again with no connection]");
  { const { c, q, errs } = await laptop(b); net.me = { paperPreview: true }; net.pf = true;
    const page = () => q.evaluate(() => { const x = document.querySelector("#pf-o-cancel"); return { drawer: document.querySelector("#pf-order")?.textContent.replace(/\s+/g, " ").trim().slice(0, 80) ?? null, err: document.querySelector("#pf-o-error")?.textContent ?? null, cancel: x ? (x.disabled ? "disabled" : "live") : null }; });
    await q.goto(PREVIEW + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" }); await q.waitForSelector("#pf-working tr[data-order='1']", { timeout: 8000 }); await q.waitForTimeout(1000);
    await q.locator("#pf-working tr[data-order='1'] a").click();
    const read = await until(async () => /WORKING/.test((await page()).drawer ?? ""), 8000, 100); const p0 = await page();
    await q.evaluate((id) => { location.hash = `#portfolio/${id}/orders`; }, PF.id); await q.waitForTimeout(800);
    net.mode = "down"; const tD = Date.now(); await q.locator("#pf-working tr[data-order='1'] a").click(); await q.waitForTimeout(2500); const p1 = await page();
    ck(`an order read ("${p0.drawer}"), closed, and opened again with no connection says its page needs the server ("${p1.err}"), not the earlier answer with nothing to say how old it is ("${p1.drawer}")`, read && /needs the server/.test(p1.err ?? ""), { p0, p1, trail: trail(tD) });
    net.mode = "ok"; const tRel = Date.now(); await q.locator("#nxt").click();
    const back = await until(async () => { const x = await page(); return /WORKING/.test(x.drawer ?? "") && !x.err && x.cancel === "live"; }, 8000, 100);
    ck(`  and once the connection is back it is read again and shown (${asked(tRel, "pf_order")} reads)`, back, { p: await page(), trail: trail(tRel) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }

  console.log("\n[review (D) the search's ask again at once: the connection back while it was on its way, and it then gets no answer]");
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    const box = q.locator("#search input"), list = () => q.evaluate(() => [...document.querySelectorAll("#search .sres .sitem")].map((e) => e.textContent.replace(/\s+/g, " ").trim()));
    net.park = { search: 1 }; await box.fill("toyota"); await until(() => (net.parked.search ?? []).length >= 1, 5000);
    net.failOnce = { health: 1 }; net.hold = { table: 400, alerts: 400 }; const tF = Date.now(); await q.evaluate(() => window.dispatchEvent(new Event("online")));
    const ret = await until(() => asked(tF, "health") >= 1 && (net.failOnce.health ?? 0) === 0 && outN(tF, "alerts") >= 1, 8000); await q.waitForTimeout(500);
    const tA = Date.now(); go("search", "abort");
    const found = await until(async () => (await list()).some((x) => /^7203\.T/.test(x)), 8000, 100); await q.waitForTimeout(500);
    ck(`the connection back while the search was on its way, which then got no answer: asked again at once, its names listed within 8 s (${asked(tA, "search")} searches after; returned ${ret})`, ret && found && asked(tA, "search") === 1, { l: await list(), trail: trail(tF) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }


  console.log("\n[NET-5's review: two readers of one thing, a refused order, a closed window, and the search boxes]");
  // readers-1: the notifications window and its offer on the phone's watchlist each read this device's state, two requests
  // (push_key, then push_state); where push_state got no answer and push_key was answered, each one's answer was a return
  // of the connection for the other, and they set each other asking without end (about 29 of each a second, measured)
  { const c = await b.newContext({ ...devices["iPhone 13"] }); await c.grantPermissions(["notifications"], { origin: new URL(PREVIEW).origin });
    await c.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); localStorage.setItem("om_a2hs_hide", "1"); sessionStorage.setItem("om.opening.skip", "1"); sessionStorage.setItem("t_push_sub", "1"); } catch {} }, token); await c.addInitScript(FAKE_PUSH);
    const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await api(p);
    await p.goto(PREVIEW + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row", { timeout: 8000 }); await p.waitForTimeout(1500);
    net.downActs = ["push_state"]; net.hold = { push_key: 40 }; await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".mp-row", { timeout: 8000 }); await p.waitForTimeout(1500);
    const t0 = Date.now(); await p.evaluate(() => window.dispatchEvent(new Event("om:notify"))); await p.waitForTimeout(5000);
    const k0 = asked(t0, "push_key"), s0 = asked(t0, "push_state"), open0 = !!(await p.$(".modal.ntf"));
    const t1 = Date.now(); await p.keyboard.press("Escape"); await p.waitForTimeout(4300); const k1 = asked(t1, "push_key");
    ck(`the window and the offer on the phone's watchlist, push_state with no answer: ${k0} push_key and ${s0} push_state in the window's first 5 s (open: ${open0}), and ${k1} push_key in the 4 s from its closing, the offer reading once again (at most 4, 4, and 1 or 2: they do not set each other asking)`,
      open0 && k0 <= 4 && s0 <= 4 && k1 >= 1 && k1 <= 2, { k0, s0, k1, trail: trail(t0).slice(0, 400) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }
  // readers-4: the window closed while its read was out: a read lost after that asks nothing for it
  { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); await c.grantPermissions(["notifications"], { origin: new URL(PREVIEW).origin });
    await c.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); } catch {} }, token); await c.addInitScript(FAKE_PUSH);
    const q = await c.newPage(); const errs = []; q.on("pageerror", (e) => errs.push(e.message)); await api(q);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForTimeout(1500); await q.reload({ waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    net.park = { push_key: 1 }; await q.evaluate(() => window.dispatchEvent(new Event("om:notify"))); await until(() => (net.parked.push_key ?? []).length >= 1, 5000);
    await q.keyboard.press("Escape"); await q.waitForTimeout(300); const closed = !(await q.$(".modal.ntf"));
    net.failOnce = { health: 1 }; net.hold = { table: 400, alerts: 400 }; const tF = Date.now(); await q.evaluate(() => window.dispatchEvent(new Event("online")));
    const ret = await until(() => asked(tF, "health") >= 1 && (net.failOnce.health ?? 0) === 0 && outN(tF, "alerts") >= 1, 8000); await q.waitForTimeout(500);
    const tA = Date.now(); go("push_key", "abort"); await q.waitForTimeout(1500);
    ck(`the window closed while its read was out, the connection back meanwhile and that read then lost: nothing is asked for the closed window (${asked(tA, "push_key")} reads; closed ${closed}, returned ${ret})`, closed && ret && asked(tA, "push_key") === 0, { trail: trail(tF) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }
  // readers-2 and readers-3: the one order's page
  { const { c, q, errs } = await laptop(b); net.me = { paperPreview: true }; net.pf = true;
    const page = () => q.evaluate(() => { const x = document.querySelector("#pf-o-cancel"); return { drawer: document.querySelector("#pf-order")?.textContent.replace(/\s+/g, " ").trim().slice(0, 90) ?? null, err: document.querySelector("#pf-o-error")?.textContent ?? null, cancel: x ? (x.disabled ? "disabled" : "live") : null }; });
    await q.goto(PREVIEW + `#portfolio/${PF.id}/orders`, { waitUntil: "networkidle" }); await q.waitForSelector("#pf-working tr[data-order='1']", { timeout: 8000 }); await q.waitForTimeout(1000);
    await q.locator("#pf-working tr[data-order='1'] a").click(); await until(async () => (await page()).cancel === "live", 8000, 100); await q.waitForTimeout(1500);
    // one read at the book's turn with no answer: the page says it needs the server, never an answer it cannot date (an
    // answer held through such a read came back WORKING after a cancel, with a live CANCEL: the last checks of the
    // re-check), and the order is back at the next answer
    net.downActs = ["pf_order"]; const tT = Date.now(); for (let k = 0; k < 8 && asked(tT, "pf_order") === 0; k++) { await q.locator("#nxt").click(); await q.waitForTimeout(700); }
    await q.waitForTimeout(1200); const pT = await page();
    net.downActs = []; await q.locator("#nxt").click(); const backT = await until(async () => (await page()).cancel === "live", 8000, 100); await q.waitForTimeout(800);
    ck(`a read of the open order at the book's turn with no answer (${asked(tT, "pf_order")} asked): "${pT.err}" in its place, no CANCEL (${pT.cancel}), and the order back at the next answer (${backT})`, asked(tT, "pf_order") >= 1 && /needs the server/.test(pT.err ?? "") && pT.cancel === null && backT, { pT, trail: trail(tT) });
    // a cancel the server makes, and the order's read after it refused: it says so in the order's place, no CANCEL
    net.dbActs = ["pf_order"]; const tC = Date.now(); await q.locator("#pf-o-cancel").click();
    const said = await until(async () => /could not be read/.test((await page()).err ?? ""), 8000, 100); await q.waitForTimeout(500); const p0 = await page();
    ck(`a cancel the server made, then the order's read refused: "${p0.err}" in the order's place, with no CANCEL (${p0.cancel}), not the order as it was, WORKING, with nothing to say the read failed`, said && p0.cancel === null && !/WORKING/.test(p0.drawer ?? ""), { p0, trail: trail(tC) });
    // then the order's next read at the book's turn gets no answer: it says the page needs the server, not the answer from
    // before the cancel, WORKING (the re-check of the review, readers-B3)
    net.dbActs = []; net.downActs = ["pf_order"]; const tN = Date.now(); for (let k = 0; k < 8 && asked(tN, "pf_order") === 0; k++) { await q.locator("#nxt").click(); await q.waitForTimeout(700); }
    await until(async () => /needs the server/.test((await page()).err ?? ""), 8000, 100); await q.waitForTimeout(500); const p1 = await page();
    ck(`  and its next read with no answer (${asked(tN, "pf_order")} asked): "${p1.err}", not the answer from before the cancel ("${p1.drawer}")`, asked(tN, "pf_order") >= 1 && /needs the server/.test(p1.err ?? "") && !/WORKING/.test(p1.drawer ?? "") && p1.cancel === null, { p1, trail: trail(tN) });
    // a cancel the server makes, its order's read then with no answer: the page says it needs the server, not WORKING
    reset(); net.me = { paperPreview: true }; net.pf = true;
    await q.goto(PREVIEW + `#portfolio/${PF.id}/orders/1`, { waitUntil: "networkidle" }); await q.reload({ waitUntil: "networkidle" }); await until(async () => (await page()).cancel === "live", 8000, 100); await q.waitForTimeout(1500);
    net.downActs = ["pf_order"]; await q.locator("#pf-o-cancel").click(); await until(async () => /needs the server/.test((await page()).err ?? ""), 8000, 100); await q.waitForTimeout(800); const p2 = await page();
    ck(`a cancel the server made, then the order's read with no answer: "${p2.err}", not the order as it was before the cancel ("${p2.drawer}")`, /needs the server/.test(p2.err ?? "") && !/WORKING/.test(p2.drawer ?? "") && p2.cancel === null, { p2 });
    reset(); net.me = { paperPreview: true }; net.pf = true; net.pfMissing = ["2"];
    // an order the server does not have, then another opened: no drawing of the new one carries the last one's words
    await q.goto(PREVIEW + `#portfolio/${PF.id}/orders/2`, { waitUntil: "networkidle" }); await q.reload({ waitUntil: "networkidle" }); await q.waitForSelector("#pf-working tr[data-order='1']", { timeout: 8000 });
    await until(async () => /No such order/.test((await page()).err ?? ""), 8000, 100); await q.waitForTimeout(500);
    await q.evaluate(() => { window.__drawn = []; new MutationObserver(() => { const d = document.querySelector("#pf-order"); window.__drawn.push(d ? d.textContent.replace(/\s+/g, " ").trim().slice(0, 60) : null); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await q.locator("#pf-working tr[data-order='1'] a").click(); const shown = await until(async () => /WORKING/.test((await page()).drawer ?? ""), 8000, 100); await q.waitForTimeout(300);
    const drawn = [...new Set(await q.evaluate(() => window.__drawn))], stale = drawn.filter((x) => /ORDER 1/.test(x ?? "") && /No such order/.test(x ?? ""));
    ck(`an order the server does not have ("No such order."), then order 1 opened: none of its ${drawn.length} drawings carries the last one's words (${JSON.stringify(stale)})`, shown && stale.length === 0, { drawn });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }
  // S-1, S-2, S-3, S-7: the search box at the top
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    const box = q.locator("#search input"), list = () => q.evaluate(() => [...document.querySelectorAll("#search .sres .sitem")].map((e) => e.textContent.replace(/\s+/g, " ").trim()));
    const home = async () => { await q.evaluate(() => { location.hash = "#market"; }); await box.fill(""); await q.keyboard.press("Escape"); await q.waitForTimeout(600); };
    net.hold = { search: 1500 }; await box.fill("toyota"); await box.press("Enter"); await q.keyboard.press("Tab"); await q.waitForTimeout(2500); const h0 = await hash(q);
    await home(); await box.fill("toyota"); await box.press("Enter"); await q.evaluate(() => { location.hash = "#research"; }); await q.waitForTimeout(2500); const h1 = await hash(q);
    ck(`Enter while the names are on their way, then Tab away (${h0}) or another tab (${h1}): no page is opened once they come`, !/#asset\//.test(h0) && h1 === "#research", { h0, h1 });
    await home(); net.hold = {};
    await box.fill("toy"); await until(async () => (await list()).length === 4, 5000, 100);
    net.hold = { search: 1500 }; await box.press("o"); await q.waitForTimeout(400); const l1 = await list();
    await until(async () => (await list()).length === 4 && !(await list()).some((x) => /searching/.test(x)), 5000, 100);
    await box.press("ArrowDown"); await box.press("ArrowDown"); await box.press("Enter"); await q.waitForTimeout(600); const h2 = await hash(q);
    ck(`"toy" listed, then "toyo" typed, its names on their way: the list says "searching …" (${JSON.stringify(l1)}), not "toy"'s names; once they are in, the row the arrows reach is the one opened (${h2})`, l1.length === 1 && /searching/.test(l1[0] ?? "") && h2 === "#asset/8015.T", { l1, h2 });
    await home(); net.hold = {};
    // the same search asked again (a space typed after "toy"), its names already listed: the row the arrows reach opens at once
    await box.fill("toy"); await until(async () => (await list()).length === 4, 5000, 100);
    net.hold = { search: 1500 }; await box.press(" "); await box.press("ArrowDown"); await box.press("ArrowDown"); await box.press("Enter"); await q.waitForTimeout(500); const h5 = await hash(q);
    ck(`"toy" listed, a space typed (the same search asked again) and the third row chosen with the arrows: Enter opens it at once (${h5}), not the first row once the answer comes`, h5 === "#asset/8015.T", { h5 });
    await home(); net.hold = {};
    await box.fill("toy"); await until(async () => (await list()).length === 4, 5000, 100);
    net.hold = { search: 1500 }; await box.press("o"); await q.waitForTimeout(300); await box.press("ArrowDown"); await box.press("Backspace"); await box.press("Enter"); await q.waitForTimeout(500); const h9 = await hash(q);
    ck(`an arrow pressed while the list said "searching …", then Backspace back to "toy" and Enter: a listed name opens (${h9}), never a page for the text typed`, h9 === "#asset/7203.T", { h9 });
    await home(); net.hold = {};
    net.emptySearch = true; await box.fill("toyota"); await q.waitForTimeout(1500); await box.press("Enter"); await q.waitForTimeout(1200); const l3 = await list(), h3 = await hash(q); net.emptySearch = false;
    ck(`a search answered with nothing at all reads as no names: Enter acts at once, opening the text typed as before (${h3}), and nothing says "searching …" (${JSON.stringify(l3)})`, h3 === "#asset/TOYOTA" && !l3.some((x) => /searching/.test(x)) && errs.length === 0, { l3, h3, errs });
    await home();
    net.downActs = ["search"]; const tS = Date.now(); await box.fill("toyota"); await until(() => asked(tS, "search") >= 1, 5000); await q.waitForTimeout(800); const l6 = await list();
    await q.evaluate(() => { document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); document.activeElement?.blur(); }); await q.waitForTimeout(300); await q.keyboard.press("/"); await q.waitForTimeout(400); const l7 = await list(); net.downActs = [];
    ck(`a search that could not be made says so in the list (${JSON.stringify(l6)}), and again when the reader comes back to the box (${JSON.stringify(l7)})`, l6.some((x) => /could not be made/.test(x)) && l7.some((x) => /could not be made/.test(x)), { l6, l7 });
    await home();
    net.hold = { search: 1200 }; await box.fill("toyota"); await box.press("Escape"); await q.waitForTimeout(2200); const l4 = await list();
    ck(`Escape before the names come: the list stays closed when they do (${JSON.stringify(l4)})`, l4.length === 0, { l4 });
    await home(); net.hold = {};
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }
  // S-4 and S-6: WATCHLIST's add box on a computer
  { const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW + "#watch", { waitUntil: "networkidle" }); await q.waitForSelector(".star.on", { timeout: 8000 }); await q.waitForTimeout(1000);
    const box = q.locator("#wl-add"), msg = () => q.evaluate(() => document.querySelector("#wl-msg")?.textContent ?? null), failedRow = () => q.evaluate(() => document.querySelector("#wl-failed")?.textContent ?? null);
    net.downActs = ["search"]; const t0 = Date.now(); await box.fill("toyota"); await until(() => asked(t0, "search") >= 1, 5000); await q.waitForTimeout(800); const f0 = await failedRow();
    ck(`names that could not be looked up are said so in the list as typed, before Enter ("${f0}"), not shown as no names`, /could not be looked up: No connection/.test(f0 ?? ""), { f0 });
    reset(); await box.fill(""); await q.waitForTimeout(500);
    net.hold = { search: 1200 }; net.sets = []; await box.fill("NVDA"); await box.press("Enter"); await box.press("Escape"); await q.waitForTimeout(2000); const s1 = net.sets.map((x) => x.symbol);
    await box.fill(""); await q.waitForTimeout(300); await box.fill("toyota"); await box.press("Enter"); await q.keyboard.press("Tab"); await q.waitForTimeout(2000); const m2 = await msg();
    ck(`a press waiting for the names is taken back by Escape (${JSON.stringify(s1)} added) or by leaving the box ("${m2}": no "choose one" with no list on screen)`, s1.length === 0 && !/Choose one/.test(m2 ?? ""), { s1, m2 });
    // ADD, the same as Enter: it waits for the names and guesses nothing; with names that could not be looked up it adds
    // nothing and says why (the checks' review, F4: no check pressed ADD)
    const add = q.locator(".chip-sm", { hasText: "ADD" });
    await box.fill(""); await q.waitForTimeout(300); net.sets = []; await box.fill("toyota"); await add.click(); await q.waitForTimeout(2000); const s5 = net.sets.map((x) => x.symbol), m5 = await msg();
    net.hold = {}; await box.fill(""); await q.waitForTimeout(300); net.downActs = ["search"]; const t6 = Date.now(); await box.fill("toyota"); await until(() => asked(t6, "search") >= 1, 5000); await q.waitForTimeout(800); await add.click(); await q.waitForTimeout(800);
    const s6 = net.sets.map((x) => x.symbol), m6 = await msg();
    ck(`ADD while the names are on their way: nothing is added by a guess (${JSON.stringify(s5)}), and once they are in it says to choose one ("${m5}"); ADD where they could not be looked up adds nothing and says why ("${m6}")`, s5.length === 0 && /Choose one/.test(m5 ?? "") && s6.length === 0 && /could not be looked up/.test(m6 ?? ""), { s5, m5, s6, m6 });
    // an ADD waiting for the names is taken back as a waiting Enter is: by Escape, or by a click elsewhere (the re-check)
    net.downActs = []; net.hold = { search: 1200 }; await box.fill(""); await q.waitForTimeout(300); net.sets = []; await box.fill("NVDA"); await add.click(); await q.keyboard.press("Escape"); await q.waitForTimeout(2000); const s7 = net.sets.map((x) => x.symbol);
    await box.fill(""); await q.waitForTimeout(300); await box.fill("toyota"); await add.click(); await q.evaluate(() => { document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); document.activeElement?.blur(); }); await q.waitForTimeout(2000); const m8 = await msg();
    ck(`an ADD waiting for the names is taken back by Escape (${JSON.stringify(s7)} added) or by a click elsewhere ("${m8}": no "choose one" with no list on screen)`, s7.length === 0 && !/Choose one/.test(m8 ?? ""), { s7, m8 });
    // ADD clicked while the search at the top has the focus: that box is left as a click elsewhere leaves it
    net.hold = {}; await box.fill("NVDA"); await q.waitForTimeout(800); const top = q.locator("#search input"); net.hold = { search: 1500 };
    await top.fill("sony"); await add.click(); await q.waitForTimeout(2500);
    const topNow = await q.evaluate(() => ({ focused: document.activeElement === document.querySelector("#search input"), open: !!document.querySelector("#search .sres") }));
    ck(`ADD clicked while the search box at the top has the focus: it is left (focused ${topNow.focused}), and its answer opens no list over the watchlist (${topNow.open})`, !topNow.focused && !topNow.open, { topNow });
    await top.fill(""); net.hold = {};
    net.hold = {};
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }
  // the checks' review, F2: a window's read still on its way at a return is not asked again (useAsk's `out`). (Its other
  // rule, that refusalOver's BACK_EVENT asks nothing, cannot be seen alone: a read that got no answer has made the next
  // answer a counted return)
  { net.me = { role: "manager" }; net.approved = false; const { c, q, errs } = await laptop(b);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(1000);
    const box = () => q.evaluate(() => ({ err: document.querySelector(".modal.acct .acct-adm .err")?.textContent ?? null, rows: [...document.querySelectorAll(".modal.acct .acct-adm tbody tr")].map((r) => r.textContent.replace(/\s+/g, " ").trim()) }));
    await q.locator("#userchip").click(); const two = await until(async () => (await box()).rows.length === 2, 8000, 100);
    net.downActs = ["admin_users"]; await q.locator(".modal.acct .acct-adm tbody tr:nth-child(2) .chip-sm.on").click(); const lost = await until(async () => /No connection/.test((await box()).err ?? ""), 8000, 50);
    // the connection comes back (an "online", the box open over the page): the list is asked again, and that read is held
    net.downActs = []; net.park = { admin_users: 1 }; const tP = Date.now(); await q.evaluate(() => window.dispatchEvent(new Event("online"))); const held = await until(() => (net.parked.admin_users ?? []).length >= 1, 8000); await q.waitForTimeout(1500);
    // another return while it is out (an "online", whose refresh loses health once and answers the table after it): no second read
    net.failOnce = { health: 1 }; net.hold = { table: 300 }; const tQ = Date.now(); await q.evaluate(() => window.dispatchEvent(new Event("online"))); const ret = await until(() => asked(tQ, "health") >= 1 && outN(tQ, "table") >= 1, 8000); await q.waitForTimeout(800);
    const during = asked(tP, "admin_users") - 1; go("admin_users", "answer"); const read = await until(async () => { const x = await box(); return x.err === null && !/waiting/.test(x.rows[1] ?? "x"); }, 8000, 100);
    ck(`a read of the manager's list on its way at a return is not asked again, at that return's answers or at the next return (${during} more; held ${held}, returned ${ret}); its answer then shows the list (${read})`, two && lost && held && ret && during === 0 && read, { trail: trail(tP) });
    ck("no page errors", errs.length === 0, errs); reset(); net.approved = false; await c.close(); }
  // S-5: the phone's add box, names asked again at the connection's return after the reader left the field
  { const c = await b.newContext({ ...devices["iPhone 13"] });
    await c.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); localStorage.setItem("om_a2hs_hide", "1"); sessionStorage.setItem("om.opening.skip", "1"); } catch {} }, token);
    const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await api(p);
    await p.goto(PREVIEW + "#watch", { waitUntil: "networkidle" }); await p.waitForSelector(".mp-row", { timeout: 8000 }); await p.waitForTimeout(1000);
    const cands = () => p.evaluate(() => !!document.querySelector("#wl-cands"));
    net.downActs = ["search"]; const t0 = Date.now(); await p.locator("#wl-add").fill("toyota"); await until(() => asked(t0, "search") >= 1, 5000); await p.waitForTimeout(800);
    await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(300);
    net.downActs = []; const tR = Date.now(); await p.evaluate(() => window.dispatchEvent(new Event("online"))); await until(() => asked(tR, "search") >= 1, 5000); await p.waitForTimeout(1200); const c0 = await cands();
    await p.locator("#wl-add").focus(); const c1 = await until(cands, 3000, 100);
    // (the re-check) a lookup that fails after the field was left: its failure and the names asked again wait too
    await p.locator("#wl-add").fill(""); await p.waitForTimeout(300);
    net.park = { search: 1 }; const tL = Date.now(); await p.locator("#wl-add").fill("toyota"); await until(() => (net.parked.search ?? []).length >= 1, 5000);
    await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(200); go("search", "abort"); await p.waitForTimeout(800); const c2 = await cands();
    const tR2 = Date.now(); await p.evaluate(() => window.dispatchEvent(new Event("online"))); await until(() => asked(tR2, "search") >= 1, 5000); await p.waitForTimeout(1200); const c3 = await cands();
    ck(`a lookup that fails after the phone's field was left: neither its failure (card: ${c2}) nor the names asked again at the return (card: ${c3}) are drawn under the field while the reader is away`, (net.parked.search ?? []).length === 0 && !c2 && !c3 && asked(tR2, "search") >= 1, { trail: trail(tL) });
    // Add after a failed lookup: it says why, and the names asked again at the return are listed for it to point to
    await p.locator("#wl-add").fill(""); await p.waitForTimeout(300);
    net.downActs = ["search"]; const tA = Date.now(); await p.locator("#wl-add").fill("toyota"); await until(() => asked(tA, "search") >= 1, 5000); await p.waitForTimeout(800);
    await p.locator(".mp-add .mp-act").tap(); await p.waitForTimeout(500); const mA = await p.evaluate(() => document.querySelector("#wl-msg")?.textContent ?? null);
    net.downActs = []; const tR3 = Date.now(); await p.evaluate(() => window.dispatchEvent(new Event("online"))); await until(() => asked(tR3, "search") >= 1, 5000); await p.waitForTimeout(1200); const c4 = await cands();
    ck(`Add after a failed lookup on the phone says why ("${mA}"), and the names asked again at the return are listed under the field (card: ${c4})`, /could not be looked up/.test(mA ?? "") && c4, { mA, c4 });
    // Add pressed while the lookup is out, which then fails: the names asked again at the return are listed for it
    await p.locator("#wl-add").fill(""); await p.waitForTimeout(300);
    net.park = { search: 1 }; const tB = Date.now(); await p.locator("#wl-add").fill("toyota"); await until(() => (net.parked.search ?? []).length >= 1, 5000);
    await p.locator(".mp-add .mp-act").tap(); await p.waitForTimeout(300); go("search", "abort"); await p.waitForTimeout(800);
    const tR4 = Date.now(); await p.evaluate(() => window.dispatchEvent(new Event("online"))); await until(() => asked(tR4, "search") >= 1, 5000); await p.waitForTimeout(1200); const c5 = await cands();
    ck(`Add pressed on the phone while the lookup was out, which then failed: the names asked again at the return are listed under the field (card: ${c5})`, c5 && asked(tR4, "search") >= 1, { trail: trail(tB) });
    // a press from the keyboard (Go) while the lookup is out, taken back by leaving the field: a failure after that waits too
    await p.locator("#wl-add").fill(""); await p.waitForTimeout(300);
    net.park = { search: 1 }; await p.locator("#wl-add").fill("toyota"); await until(() => (net.parked.search ?? []).length >= 1, 5000);
    await p.locator("#wl-add").press("Enter"); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(200); go("search", "abort"); await p.waitForTimeout(800); const c6 = await cands();
    ck(`a press from the phone's keyboard while the lookup was out, taken back by leaving the field: its failure is not drawn under the field while the reader is away (card: ${c6})`, !c6, { c6 });
    // Escape takes back a press waiting for the names, as on a computer
    await p.locator("#wl-add").fill(""); await p.waitForTimeout(300); net.hold = { search: 1200 }; net.sets = [];
    await p.locator("#wl-add").fill("NVDA"); await p.locator("#wl-add").press("Enter"); await p.keyboard.press("Escape"); await p.waitForTimeout(2000); const sE = net.sets.map((x) => x.symbol); net.hold = {};
    ck(`on the phone's add box Escape takes back a press waiting for the names (${JSON.stringify(sE)} added)`, sE.length === 0, { sE });
    ck(`the phone's add box left while its names could not be looked up: asked again at the connection's return (${asked(tR, "search")}), its names wait for the field (card drawn: ${c0}) and show when it is entered again (${c1})`, asked(tR, "search") >= 1 && !c0 && c1, { trail: trail(tR) });
    ck("no page errors", errs.length === 0, errs); reset(); await c.close(); }
  }
  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
