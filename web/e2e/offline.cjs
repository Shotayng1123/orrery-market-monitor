// Opening without a connection: the service worker and the kept data.
// Run from web/:  node e2e/run.cjs offline   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright"); const fs = require("fs"); const { routes } = require("./harness.cjs");
const path = require("path"), http = require("http"), crypto = require("crypto"), { spawnSync } = require("child_process");
// the bar's items on the site as published: six while the paper book's switch is off, seven once it is on
// (PAPER_ON_LIVE_SITE in src/lib/paper.ts, read as local-copy.cjs reads it: PC-8, DC-2 of the second review of P-1)
const BAR_ITEMS = /^export const PAPER_ON_LIVE_SITE = true;/m.test(require("fs").readFileSync(require("path").join(__dirname, "..", "src", "lib", "paper.ts"), "utf8")) ? 7 : 6;
const PREVIEW = "http://localhost:5187/orrery-market-monitor/", MOCK = "http://localhost:5179/orrery-market-monitor/", INDEX = require("path").join(__dirname, ".dist", "index.html");
// the worker's cache, by the worker's own name (public/sw.js): its name changes with what a new worker must drop (slice 11)
const CACHE = /const CACHE = "([^"]+)"/.exec(fs.readFileSync(require("path").join(__dirname, "..", "public", "sw.js"), "utf8"))[1];
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const token = Buffer.from(JSON.stringify({ id: "reader@example.com" })).toString("base64") + ".sig";
// a stand-in market table whose first level rises by one with every answer, so a fresh answer can be told from a kept one
const net = { srvActs: ["table"], downActs: [], mode: "ok", calls: 0, table: 0, dberr: 0, curve: 0, dbActs: ["table"], z: false, by: {}, hold: {}, held: [], answeredAt: null, firstAnsweredAt: null, log: [] };
// DB-R1 (11 Dec 2026): the server's answer when its database could not be read (supabase/functions/_shared/paging.ts DB_UNREAD)
const DB_UNREAD = "the Monitor's database could not be read";
const row = (i, symbol, name, cls, last) => ({ symbol, name, cls, market: "TSE", currency: "JPY", decimals: 1, group: cls === "Currency" ? "fx" : cls === "Fixed income" ? "rates" : "equity", order: i, last, lastAt: new Date().toISOString(), live: false, closes: { d1: last * 0.99 }, closeDates: {}, pct: { d1: 1.01, w1: 2.2, m1: -3.1, m3: 4.4, m12: 12.5, m36: 30 }, z1m: 0.4, pos52: 61, vs200: 3.2 });
const table = () => ({ asOf: new Date().toISOString(), rows: [row(1, "^N225", "Nikkei 225", "Equities", 57000 + (++net.table)), row(2, "1306.T", "TOPIX", "Equities", 388), row(3, "USDJPY=X", "USD/JPY", "Currency", 158.4), row(4, "^TNX", "UST 10Y", "Fixed income", 4.859)] });
const api = async (p) => { await routes(p); await p.route("**/fakeapi?*", async (r) => { net.calls++; const a = new URL(r.request().url()).searchParams.get("action"); net.log.push({ a, at: Date.now() });   // every request, when it reached this handler (OFF-4)
  if (net.mode === "down" || net.downActs.includes(a)) return r.abort("internetdisconnected");   // downActs: these alone get no answer (the review of OPEN-1)
  // each answer held, with when this handler had its request and when it let the answer go (Date.now(), this machine's clock)
  if (net.mode === "slow") { const h = { a, country: new URL(r.request().url()).searchParams.get("country"), at: Date.now(), out: null }; net.held.push(h); await new Promise((res) => setTimeout(res, 4000)); h.out = Date.now(); }
  const ok = (x) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(x) });
  if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,OPTIONS" } });
  net.by[a] = (net.by[a] ?? 0) + 1; if (net.hold[a]) await new Promise((res) => setTimeout(res, net.hold[a]));   // requests per action; an answer held back (ms)
  net.answeredAt = Date.now(); net.firstAnsweredAt ??= net.answeredAt;   // the server's first and last answers to the page, whatever they say (NC-1's check)
  if (net.mode === "dberr" && net.dbActs.includes(a)) { net.dberr++; return r.fulfill({ status: 500, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify({ error: DB_UNREAD }) }); }
  // DB-R2b: a server that answers with an error of another kind (a gateway's page, not the Monitor's JSON)
  if (net.mode === "srverr" && net.srvActs.includes(a)) return r.fulfill({ status: 502, contentType: "text/html", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: "<html><body>Bad gateway</body></html>" });
  if (a === "curve") { net.curve++; return ok({ current: null, ghost: null }); }
  if (a === "login") return ok({ token }); if (a === "me") return ok({ email: "reader@example.com", role: "user", mustChange: false }); if (a === "table") { const t = table(); if (net.z) t.rows[2].z1d = 1.8; return ok(t); } return r.fallback(); }); };
// DB-R2b (16 Dec 2026): the bar's words where the server answered but could not serve the screen, and the MARKETS as-of
// marked as not updated (#mk-asof, #mk-sigma-asof: each one on screen has the class warn and a title naming the failure)
const DB_BAR = /^The Monitor's database could not be read\. Data from \d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT\.$/, SRV_BAR = /^The Monitor's server answered with an error\. Data from \d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT\.$/;
// warn: the class, and the colour drawn is the warning's (the phone's strip head greys its as-of with a rule of its own)
const asofs = (p) => p.evaluate(() => { const ref = document.createElement("span"); ref.style.color = "var(--warn)"; document.body.appendChild(ref); const w = getComputedStyle(ref).color; ref.remove();
  return [...document.querySelectorAll("#mk-asof, #mk-sigma-asof")].map((e) => ({ id: e.id, warn: e.classList.contains("warn") && getComputedStyle(e).color === w, cls: e.className, color: getComputedStyle(e).color, title: e.getAttribute("title") ?? "", text: e.textContent })); });
const marked = (a, re) => a.length > 0 && a.every((x) => x.warn && re.test(x.title)), unmarked = (a) => a.length > 0 && a.every((x) => !x.warn && !/\bwarn\b/.test(x.cls) && !x.title);
// the bar's time as the page writes it (lib/time.ts fmtStamp, in Singapore's time): "16 Dec 13:37 SGT"
const stamp = (ms) => { const d = new Date(ms + 8 * 3600e3); return `${d.getUTCDate()} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} SGT`; };
const since = (b) => Object.fromEntries(Object.keys(net.by).filter((k) => (net.by[k] ?? 0) > (b[k] ?? 0)).map((k) => [k, net.by[k] - (b[k] ?? 0)]));
const headH = (p) => p.evaluate(() => document.querySelector('.panel[data-k="mkt"] .phead')?.getBoundingClientRect().height ?? null);
// the first row's text, long enough to hold its level after the longest state line ("Last print 09:44 · session 08:00–10:30
// SGT, scheduled" in Tokyo's morning: at 60 characters the level was cut off, and the checks failed in those hours only)
const first = (p) => p.evaluate(() => { const r = document.querySelector(".mp-row, table.mkt tbody tr:not(.cls)"); return r ? r.textContent.replace(/\s+/g, " ").trim().slice(0, 160) : null; });
const level = async (p) => { const t = await first(p); const m = t && t.match(/57,0\d\d/); return m ? Number(m[0].replace(",", "")) : null; };
const bars = (p) => p.evaluate(() => ({ net: document.querySelector("#netbar")?.textContent ?? null, cls: document.querySelector("#netbar")?.className ?? null, upd: !!document.querySelector("#updbar") }));
// the kept copy of the market table (its key ends "|table|{}"): when it was received and its first row's level
const keptTable = (p) => p.evaluate(() => new Promise((res) => { const r = indexedDB.open("om-keep"); r.onerror = () => res(null); r.onsuccess = () => { try { const st = r.result.transaction("api").objectStore("api"), ks = st.getAllKeys(); ks.onsuccess = () => { const k = ks.result.map(String).find((x) => /\|table\|\{\}$/.test(x)); if (!k) return res(null); const g = st.get(k); g.onsuccess = () => res(g.result ? { at: g.result.at, last: g.result.data?.rows?.[0]?.last ?? null } : null); g.onerror = () => res(null); }; ks.onerror = () => res(null); } catch { res(null); } }; }));
const keptCount = (p) => p.evaluate(() => new Promise((res) => { const r = indexedDB.open("om-keep"); r.onsuccess = () => { try { const q = r.result.transaction("api").objectStore("api").getAllKeys(); q.onsuccess = () => res(q.result.map(String)); q.onerror = () => res(null); } catch { res([]); } }; r.onerror = () => res(null); }));
// The screen's own record of what it drew when (performance.now(), the page's clock, from the start of the document): the
// first row's level and the bar, at each change, and when the page asked the server for each action. A read from the
// test comes as late as the test is in asking; a record does not. A document starts it only while the tab's
// sessionStorage holds "om-e2e-drawn" (set around the slow connection's reload), and the step stops it once it has read
// the record (window.__drawnStop: the page's own fetch back, the observer off), so no other step's page carries it
// (the review of OFF-3: the document of that reload carried it into the next step's first check).
const record = () => {
  try { if (sessionStorage.getItem("om-e2e-drawn") !== "1") return; } catch { return; }
  const d = window.__drawn = { level: [], bar: [], asked: [] }, t = () => performance.now();
  const f = window.fetch;
  window.fetch = function (input, init) { const u = typeof input === "string" ? input : input instanceof URL ? input.href : input?.url ?? ""; const m = /\/fakeapi\?(.*)$/.exec(u); if (m) d.asked.push({ t: t(), a: new URLSearchParams(m[1]).get("action") }); return f.call(this, input, init); };
  const look = () => {
    const r = document.querySelector(".mp-row, table.mkt tbody tr:not(.cls)"), m = r ? r.textContent.replace(/\s+/g, " ").trim().slice(0, 160).match(/57,0\d\d/) : null, v = m ? Number(m[0].replace(",", "")) : null;
    const n = document.querySelector("#netbar"), bar = n ? { text: n.textContent, cls: n.className } : null;
    const L = d.level[d.level.length - 1], B = d.bar[d.bar.length - 1];
    if (!L || L.v !== v) d.level.push({ t: t(), v });
    if (!B || (B.v?.text ?? null) !== (bar?.text ?? null) || (B.v?.cls ?? null) !== (bar?.cls ?? null)) d.bar.push({ t: t(), v: bar });
  };
  const o = new MutationObserver(look); o.observe(document, { subtree: true, childList: true, characterData: true, attributes: true });
  window.__drawnStop = () => { o.disconnect(); window.fetch = f; delete window.__drawnStop; };
};
(async () => { const b = await chromium.launch();
  console.log("\n[a phone: first visit with a connection]");
  const ctx = await b.newContext({ ...devices["iPhone 13"] }); const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await api(p);
  await p.goto(PREVIEW, { waitUntil: "networkidle" }); await p.waitForSelector(".gatewrap .modal");
  await p.locator("#g-id").fill("reader@example.com"); await p.locator("#g-pw").fill("a-password"); await p.locator(".gatewrap button.go").tap(); await p.waitForSelector(".mp-row"); await p.waitForTimeout(2500);
  const sw = await p.evaluate(async (CACHE) => ({ controlled: !!navigator.serviceWorker.controller, kept: (await (await caches.open(CACHE)).keys()).map((r) => r.url.replace(location.origin + "/orrery-market-monitor/", "/")) }), CACHE);
  ck("the service worker is in control and holds the page, its script and its stylesheet", sw.controlled && sw.kept.includes("/") && sw.kept.some((u) => /^\/assets\/index-.*\.js$/.test(u)) && sw.kept.some((u) => /^\/assets\/index-.*\.css$/.test(u)), sw);
  const fonts = await p.evaluate(() => ({ loaded: performance.getEntriesByType("resource").filter((e) => /fonts\.(googleapis|gstatic)\.com/.test(e.name)).length }));
  const keptFonts = sw.kept.filter((u) => /fonts\.(googleapis|gstatic)\.com/.test(u)).length;
  if (fonts.loaded) ck(`the fonts are kept too: the font stylesheet and its font files (${keptFonts} files)`, keptFonts >= 2 && sw.kept.some((u) => /fonts\.googleapis\.com/.test(u)), { fonts, keptFonts }); else console.log("  · the font host is not reachable from this machine: font keeping not checked here");
  const l1 = await level(p), b1 = await bars(p); ck("with a connection: fresh data, no bar", l1 != null && b1.net === null, { l1, b1, first: await first(p) });
  await p.goto(PREVIEW + "#news"); await p.waitForSelector(".nw-row"); await p.waitForTimeout(400); const heads = await p.locator(".nw-row").count();
  await p.goto(PREVIEW + "#market"); await p.waitForSelector(".mp-row"); await p.waitForTimeout(400);
  const keys = await keptCount(p); ck(`what the screens received is kept on the device, per account (${keys?.length} entries)`, Array.isArray(keys) && keys.some((k) => k === "reader@example.com|table|{}") && keys.some((k) => /^reader@example\.com\|news\|/.test(k)) && !keys.some((k) => /\|search\|/.test(k)), keys);

  console.log("\n[the connection goes]");
  // NC-1 (20 Dec 2026): lost while the screens show their own answers, the bar says when the server last answered the
  // page, at once. Until then it said "No connection." alone: it gave a time only for kept copies, drawn after a reload.
  // The page's answers so far came within seconds of each other: it is answered once more in a later minute (its refresh
  // when the browser says it is online), and the check waits into a minute after that answer's (or the next second's,
  // when the page took it), so that the time can be told from the first answer's and from the reading's (the second
  // review of NC-1: a bar that kept the first answer's time passed the check before)
  { const first = net.firstAnsweredAt; while (stamp(Date.now()) === stamp(first)) await p.waitForTimeout(250);
    await p.evaluate(() => window.dispatchEvent(new Event("online"))); for (let k = 0; k < 40 && stamp(net.answeredAt) === stamp(first); k++) await p.waitForTimeout(250); await p.waitForTimeout(600); }
  net.mode = "down"; const last = net.answeredAt, firstAt = net.firstAnsweredAt;
  while ([stamp(last), stamp(last + 1000)].includes(stamp(Date.now()))) await p.waitForTimeout(250);
  await ctx.setOffline(true); const before = await level(p);
  { await p.waitForTimeout(800); const bl = await bars(p), now = stamp(Date.now()), m = /^No connection\. Last answer at (\d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT)\.$/.exec(bl.net ?? ""), want = [stamp(last), stamp(last + 1000)];
    ck(`the connection lost while the screens show their own answers: the bar says so at once, with when the server last answered the page (${m?.[1] ?? "none"}; first answered at ${stamp(firstAt)}, read at ${now})`, !!m && want.includes(m[1]) && m[1] !== now && m[1] !== stamp(firstAt) && bl.cls === "off" && before != null, { bl, want, now, first: stamp(firstAt), before }); }
  await p.reload({ waitUntil: "load" }); await p.waitForSelector("#topbar"); await p.waitForTimeout(1200);
  const l2 = await level(p), b2 = await bars(p); await p.screenshot({ path: "off-phone.png" });
  ck(`the app opens without a connection (the page comes from the device): ${BAR_ITEMS} items in the bar, as the page's switch says`, (await p.locator("#pnav a").count()) === BAR_ITEMS && (await p.evaluate(() => document.body.classList.contains("pv2"))));
  ck("Markets shows the last data it received", l2 != null && l2 === before, { before, l2, first: await first(p) });
  ck("a bar says so, with the time of that data", !!b2.net && /^No connection\. Data from \d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT\.$/.test(b2.net) && b2.cls === "off", b2);
  const pos = await p.evaluate(() => { const r = document.querySelector("#footbars").getBoundingClientRect(), n = document.querySelector("#pnav").getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), bottom: Math.round(r.bottom), navTop: Math.round(n.top), vw: innerWidth, font: parseFloat(getComputedStyle(document.querySelector("#netbar")).fontSize), overflowX: document.documentElement.scrollWidth - innerWidth }; });
  ck("the bar sits above the tab bar, inside the screen", pos.left >= 0 && pos.right <= pos.vw && pos.bottom <= pos.navTop - 4 && pos.font >= 13 && pos.overflowX <= 0, pos);
  await p.locator("#pnav a", { hasText: "News" }).tap(); await p.waitForTimeout(900); ck("News shows its last headlines", (await p.locator(".nw-row").count()) === heads && heads > 0, { now: await p.locator(".nw-row").count(), heads });
  await p.locator("#pnav a", { hasText: "Rates" }).tap(); await p.waitForTimeout(900); const empty = await p.evaluate(() => [...document.querySelectorAll(".mp .empty")].map((e) => e.textContent).slice(0, 2));
  ck("Rates, never opened before: its pairs and yields come from the kept market table; the policy rates, never received, say there is no connection", (await p.locator(".mp-row").count()) >= 2 && empty.some((t) => /No connection to the Monitor's server/.test(t)) && errs.length === 0, { rows: await p.locator(".mp-row").count(), empty, errs });

  console.log("\n[the connection comes back]");
  // OFF-4 (20 Dec 2026): until then these checks read the screen once, 2.5 s after the connection came back, and the first
  // failed its first try in test-2 of #115's run 50636503707 (the page had asked 8 times and the table was fresh; the bar
  // still said "Slow connection."); the job's log does not show why the bar had not gone. And the asks they counted were
  // not the page's answer to the connection: the tap on Market came back at once (the Rates tab's rows are .mp-row too),
  // so the Market tab was drawn, and asked for its table, notes and curves, only after the connection was back, and a page
  // that does nothing when it comes back passed (the review of OFF-4). Now the Market tab is drawn first, its curves asked
  // for and refused, with the kept level on screen; the browser's own "online" event follows setOffline(false); and the
  // checks wait for the bar to go (at most 15 s) against when the connection came back and when the page asked: within
  // 10 s, where its own rhythm is a minute or more (half an hour for the yield curves), both curves among the asks
  const tTap = Date.now(); await p.locator("#pnav a", { hasText: "Market" }).tap();
  await p.waitForFunction((l2) => { const r = document.querySelector(".mp-row"), m = r ? r.textContent.replace(/\s+/g, " ").trim().slice(0, 160).match(/57,0\d\d/) : null;
    return location.hash.startsWith("#market") && !!document.querySelector("#mk-asof") && !!m && Number(m[0].replace(",", "")) === l2 && document.querySelectorAll(".cgrid .mtile.cp").length === 2; }, l2, { timeout: 15000, polling: 100 });
  for (let k = 0; k < 60 && net.log.filter((x) => x.a === "curve" && x.at >= tTap).length < 2; k++) await p.waitForTimeout(100);
  const curvesBefore = net.log.filter((x) => x.a === "curve" && x.at >= tTap).length; await p.waitForTimeout(300);
  net.mode = "ok"; const tBack = Date.now(); await ctx.setOffline(false);
  const back = await p.waitForFunction((l2) => { const r = document.querySelector(".mp-row, table.mkt tbody tr:not(.cls)"), m = r ? r.textContent.replace(/\s+/g, " ").trim().slice(0, 160).match(/57,0\d\d/) : null;
    return !document.querySelector("#netbar") && !!m && Number(m[0].replace(",", "")) > l2; }, l2, { timeout: 15000, polling: 100 }).then(() => Date.now() - tBack, () => null);
  const asks = net.log.filter((x) => x.at >= tBack), firstAsk = asks.length ? asks[0].at - tBack : null, curvesAsked = asks.filter((x) => x.a === "curve").length;
  const l3 = await level(p), b3 = await bars(p);
  ck(`the page asks again at once (${firstAsk} ms after the connection came back): fresh data, the bar goes (${back == null ? "not within 15 s" : `${back} ms`})`, curvesBefore >= 2 && firstAsk != null && firstAsk <= 10000 && back != null && l3 != null && l3 > l2 && b3.net === null, { l2, l3, b3, curvesBefore, firstAsk, back, asked: asks.map((x) => `${x.a} +${x.at - tBack}`) });
  ck(`panels that refresh only every half hour (the yield curves) asked again too (${curvesAsked}): nothing on screen is kept data any more`, back != null && curvesAsked >= 2 && b3.net === null, { curvesAsked, asked: asks.map((x) => x.a) });

  console.log("\n[a slow connection]");
  // Every answer is held 4 s. The table's kept copy is drawn 1.5 s after the page asks (SLOW_MS in src/lib/useApi.ts), and
  // only then are the yield curves asked (MarketPhone draws their panel once the table has rows), so their kept copies
  // come 1.5 s after the table's and their answers 1.5 s after its answer: the bar goes with the last of them. Until
  // 20 Dec 2026 these checks read the screen at fixed times after #topbar (800, 2,300 and 5,500 ms), the last with no
  // margin against the curves' answers: `offline` failed its first try in 13 of 120 runs on GitHub from 1 to 16 Dec 2026,
  // 12 at the third check (the table fresh, the bar still up) and 1 at the first (the bar up at 800 ms, #topbar seen
  // late). They now set the screen's own record (`record` above) against when the page asked and when each answer was
  // let go (net.held).
  { await p.addInitScript(record); await p.evaluate(() => sessionStorage.setItem("om-e2e-drawn", "1")); net.held = [];
    net.mode = "slow"; await p.reload({ waitUntil: "load" }); await p.waitForSelector("#topbar");
    // until the bar has come and gone: the last of the answers is let go about 5.5 s after the page asks
    const went = await p.waitForFunction(() => { const d = window.__drawn; return !!d && d.bar.some((x) => x.v) && d.bar[d.bar.length - 1].v === null; }, null, { timeout: 15000, polling: 50 }).then(() => true, () => false);
    const dr = await p.evaluate(() => ({ ...(window.__drawn ?? { level: [], bar: [], asked: [] }), origin: performance.timeOrigin }));
    const stopped = await p.evaluate(() => { const on = typeof window.__drawnStop === "function"; window.__drawnStop?.(); sessionStorage.removeItem("om-e2e-drawn"); return on && window.__drawnStop === undefined && !/d\.asked\.push/.test(String(window.fetch)); });
    const l5 = await level(p), b5 = await bars(p); net.mode = "ok";
    // Each panel arms its own 1.5 s timer just before it asks, and any panel showing a kept copy puts up the bar: the
    // alerts (in the top bar, asked a few ms before the table) can be first. So the table's level is counted from the
    // table's ask and the bar from the page's first ask (the review of OFF-3: counted from the table's, a 20 ms stall of
    // the page after the alerts' ask failed a correct page, the bar at 1,485 ms), each at least 1,450 ms: 50 ms for a stall
    // between a timer armed and its ask.
    const asked = dr.asked.find((x) => x.a === "table")?.t ?? null, fromAsk = (x) => (x == null || asked == null ? null : Math.round(x.t - asked));
    const firstAsk = dr.asked.length ? dr.asked.reduce((x, y) => (y.t < x.t ? y : x)) : null, fromFirst = (x) => (x == null || firstAsk == null ? null : Math.round(x.t - firstAsk.t));
    const kept = dr.level.find((x) => x.v != null) ?? null, slowBar = dr.bar.find((x) => x.v) ?? null, fresh = dr.level.find((x) => x.v != null && x.v !== l3) ?? null;
    ck(`for the first second and a half the screen waits for a fresh answer: nothing is drawn until 1.5 s after the page asks (the table's level ${fromAsk(kept)} ms after the page asks for the table, the bar ${fromFirst(slowBar)} ms after its first ask, for ${firstAsk?.a ?? "nothing"})`, asked != null && kept != null && slowBar != null && fromAsk(kept) >= 1450 && fromFirst(slowBar) >= 1450, { asked, firstAsk, kept, slowBar, level: dr.level.slice(0, 4), bar: dr.bar.slice(0, 4) });
    ck("then it shows the last data and says the connection is slow", kept?.v === l3 && !!slowBar && /^Slow connection\. Data from \d{1,2} [A-Z][a-z]{2} \d\d:\d\d SGT\.$/.test(slowBar.v.text) && slowBar.v.cls === "slow" && fresh != null && kept.t < fresh.t && slowBar.t < fresh.t, { l3, kept, slowBar, fresh });
    // the screen's first answers: those asked before the table's was let go (until OPEN-1, 20 Dec 2026, the health answer
    // then moved the tick, and the table and the alerts were asked again; those panels showed fresh data by then, so they
    // had no part in the bar; since OPEN-1 nothing is asked again then, and the filter keeps every ask of the round)
    const tableOut = net.held.find((h) => h.a === "table")?.out ?? null, round = tableOut == null ? [] : net.held.filter((h) => h.at <= tableOut);
    const curves = round.filter((h) => h.a === "curve"), lastOut = round.length && round.every((h) => h.out != null) ? Math.max(...round.map((h) => h.out)) : null;
    const goneAt = went ? dr.origin + dr.bar[dr.bar.length - 1].t : null, freshAt = fresh ? dr.origin + fresh.t : null, lag = goneAt != null && lastOut != null ? Math.round(goneAt - lastOut) : null;
    ck(`the fresh answers replace the kept data as they arrive, the table's and then the yield curves' (asked once the table's rows are drawn), and the bar goes with the last of them (${lag != null ? `${lag} ms after it was let go` : !went ? "it did not go in 15 s" : `it went while ${round.filter((h) => h.out == null).length} of the ${round.length} were still held`})`,
      went && stopped && l5 != null && l5 > l3 && b5.net === null && fresh != null && fresh.v > l3 && freshAt >= tableOut - 20 && curves.length === 2 && lag != null && lag >= -20 && lag <= 1000,
      { went, stopped, l3, l5, b5, fresh, freshAt, tableOut, lag, round: round.map((h) => ({ a: h.a, country: h.country, at: h.at - (round[0]?.at ?? 0), out: h.out == null ? null : h.out - (round[0]?.at ?? 0) })), bar: dr.bar.map((x) => ({ t: fromAsk(x), v: x.v && x.v.cls })) }); }

  // DB-R1: a server whose database cannot be read answers 500 with fixed words (supabase/functions/api/index.ts), where
  // before it answered some routes with an empty list, which the page drew and kept in place of what it had
  console.log("\n[the server answers that its database could not be read]");
  { await p.waitForSelector(".mp-row"); const s0 = await level(p), k0 = await keptTable(p), e0 = net.dberr;
    net.mode = "dberr"; await p.evaluate(() => window.dispatchEvent(new Event("online"))); await p.waitForTimeout(2500);
    const s1 = await level(p), k1 = await keptTable(p), b1 = await bars(p), a1 = await asofs(p);
    // DB-R2b: until 16 Dec 2026 no bar said so, and the screen read as up to date (the stall of 11 Dec)
    ck(`a refresh answered so keeps what Markets shows and its kept copy (the same level; the kept entry's time and level unchanged); the bar says the database could not be read, with the time of the data on screen, and the as-of is marked as not updated (${a1.map((x) => x.id).join(", ") || "none on screen"})`, net.dberr > e0 && s0 != null && s1 === s0 && !!k0 && !!k1 && k1.at === k0.at && k1.last === k0.last && DB_BAR.test(b1.net ?? "") && !!k0 && (b1.net ?? "").endsWith(`Data from ${stamp(k0.at)}.`) && b1.cls === "db" && marked(a1, /could not be read/), { s0, s1, k0, k1, b1, a1, want: k0 && stamp(k0.at), asked: net.dberr - e0 });
    await p.reload({ waitUntil: "load" }); await p.waitForSelector("#topbar"); await p.waitForTimeout(2500);
    const s2 = await level(p), k2 = await keptTable(p), b2 = await bars(p);
    ck("a screen opened while the server answers so shows the last data it received, with the time of that data, and keeps it; the bar says the database could not be read, never a slow connection", !!k0 && s2 != null && s2 === k0.last && DB_BAR.test(b2.net ?? "") && (b2.net ?? "").endsWith(`Data from ${stamp(k0.at)}.`) && b2.cls === "db" && k2?.at === k0.at, { s2, k0, k2, b2, want: k0 && stamp(k0.at) });
    net.mode = "ok"; await p.evaluate(() => window.dispatchEvent(new Event("online"))); await p.waitForTimeout(2500);
    const s3 = await level(p), b3 = await bars(p), a3 = await asofs(p); ck("once the database answers again a fresh answer replaces it, the bar goes and the as-of is plain again", s3 != null && s2 != null && s3 > s2 && b3.net === null && unmarked(a3), { s2, s3, b3, a3 });
    net.mode = "srverr"; await p.evaluate(() => window.dispatchEvent(new Event("online"))); await p.waitForTimeout(2500);
    const s4 = await level(p), b4 = await bars(p), a4 = await asofs(p);
    ck("a refresh the server answers with an error of another kind (a gateway's 502 page) keeps what Markets shows, and the bar says the server answered with an error, never a slow connection", s4 === s3 && SRV_BAR.test(b4.net ?? "") && b4.cls === "db" && marked(a4, /Bad response \(502\)/), { s3, s4, b4, a4 });
    net.mode = "ok"; await p.evaluate(() => window.dispatchEvent(new Event("online"))); await p.waitForTimeout(2500);
    const b5 = await bars(p); ck("and once it answers again the bar goes", b5.net === null, b5);
    // BR-1 (20 Dec 2026): a part the server refused asks again at each of the page's refreshes, whatever its own rhythm.
    // The yield curves (asked every thirty refreshes) are refused with a gateway's 502 page as the screen opens, the rest
    // answered: they show their kept copies and the bar names the error. Once the server serves again, one refresh of the
    // page asks for them and the bar goes; until then they waited for their thirtieth refresh, the bar up all along
    { net.srvActs = ["curve"]; net.mode = "srverr"; await p.reload({ waitUntil: "load" }); await p.waitForSelector(".mp-row");
      await p.waitForFunction(() => /server answered with an error/.test(document.querySelector("#netbar")?.textContent ?? ""), null, { timeout: 10000 }).catch(() => null);
      const bc = await bars(p); net.mode = "ok"; net.srvActs = ["table"]; const c0 = net.by.curve ?? 0;
      await p.evaluate(() => window.dispatchEvent(new Event("online")));   // the page's refresh, as when the browser says it is online
      const goneIn = await p.waitForFunction(() => !document.querySelector("#netbar"), null, { timeout: 10000, polling: 100 }).then(() => true, () => false);
      ck(`a part the server refused (the yield curves, asked every thirty refreshes) asks again at the page's next refresh once it serves, and the bar goes (${(net.by.curve ?? 0) - c0} asked)`,
        SRV_BAR.test(bc.net ?? "") && goneIn && (net.by.curve ?? 0) - c0 >= 2, { bc, goneIn, asked: (net.by.curve ?? 0) - c0, now: await bars(p) }); }
    // the phone's σ strip carries the screen's as-of when it shows (a row with a σ): its head greys the as-of with a rule
    // of its own, so the warning's colour is checked there too
    net.z = true; await p.evaluate(() => window.dispatchEvent(new Event("online"))); await p.waitForSelector("#mk-sigma .aux"); await p.waitForTimeout(600);
    net.mode = "dberr"; await p.evaluate(() => window.dispatchEvent(new Event("online"))); await p.waitForTimeout(2500); const a6 = await asofs(p), b6 = await bars(p);
    net.mode = "ok"; await p.evaluate(() => window.dispatchEvent(new Event("online"))); await p.waitForTimeout(2500); const a7 = await asofs(p), b7 = await bars(p); net.z = false;
    ck(`the same with the phone's σ strip on screen: its as-of (${a6.map((x) => x.id).join(", ")}) is drawn in the warning's colour (${a6[0]?.color}), then plain again (${a7[0]?.color})`, a6.length === 1 && a6[0].id === "mk-sigma-asof" && marked(a6, /could not be read/) && DB_BAR.test(b6.net ?? "") && unmarked(a7) && b7.net === null, { a6, a7, b6, b7 }); }

  console.log("\n[a new version is not held back by the kept page]");
  { const original = fs.readFileSync(INDEX, "utf8");
    try { fs.writeFileSync(INDEX, original.replace('<div id="root"></div>', '<div id="root" data-published="2"></div>')); if (!fs.readFileSync(INDEX, "utf8").includes('data-published="2"')) throw new Error("the page was not rewritten");
      await p.reload({ waitUntil: "load" }); await p.waitForSelector("#topbar"); await p.waitForTimeout(600);
      ck("with a connection the page always comes from the network: the newly published page is the one shown", (await p.evaluate(() => document.getElementById("root").dataset.published)) === "2");
      net.mode = "down"; await ctx.setOffline(true); await p.reload({ waitUntil: "load" }); await p.waitForSelector("#topbar"); await p.waitForTimeout(600);
      ck("and that newer page is what the device keeps for the next time without a connection", (await p.evaluate(() => document.getElementById("root").dataset.published)) === "2");
      net.mode = "ok"; await ctx.setOffline(false); await p.waitForTimeout(600); }
    finally { fs.writeFileSync(INDEX, original); } }

  console.log("\n[sign-out]");
  await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector(".mp-row"); await p.locator("#pv2-btns button").last().tap(); await p.waitForTimeout(300); await p.locator("#userchip").tap(); await p.waitForTimeout(500);
  await p.locator(".modal button.go.ghost").tap(); await p.waitForSelector(".gatewrap .modal #g-id"); await p.waitForTimeout(600);
  const after = await keptCount(p); ck("signing out empties the kept data", Array.isArray(after) && after.length === 0, after);
  net.mode = "down"; await ctx.setOffline(true); await p.reload({ waitUntil: "load" }); await p.waitForSelector(".gatewrap .modal"); await p.waitForTimeout(500); const bg = await bars(p);
  ck("without a connection the sign-in screen still opens, and says there is none", bg.net === "No connection.", bg); net.mode = "ok"; await ctx.setOffline(false);
  ck("no page errors", errs.length === 0, errs); await ctx.close();

  console.log("\n[a laptop]");
  { const c2 = await b.newContext({ viewport: { width: 1440, height: 900 } }); await c2.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); } catch {} }, token); const q = await c2.newPage(); const e2 = []; q.on("pageerror", (e) => e2.push(e.message)); await api(q);
    // OPEN-1 (20 Dec 2026): a page that opens asks each panel once. The table's answer is held 700 ms, so it is still on its
    // way when the first refresh's health answer comes; until then that answer moved the refresh count, each panel that
    // takes the count itself (the table, the alerts) was asked again, and an answer still on its way was dropped
    const t0 = Date.now(); net.hold = { table: 700 };
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(2500); net.hold = {}; const d1 = await level(q);
    const opened = net.log.filter((x) => x.at >= t0), n = (a) => opened.filter((x) => x.a === a).length;
    ck(`a page that opens asks each panel once: the table (its answer still on its way when health's comes) and the alerts once each, as health (${JSON.stringify({ table: n("table"), alerts: n("alerts"), health: n("health") })}), and the table is drawn`,
      n("table") === 1 && n("alerts") === 1 && n("health") === 1 && d1 != null, { asked: opened.map((x) => `${x.a}+${x.at - t0}`), d1 });
    net.mode = "down"; await c2.setOffline(true); await q.reload({ waitUntil: "load" }); await q.waitForSelector("#topbar"); await q.waitForTimeout(1200); const d2 = await level(q), bb = await bars(q);
    const pos = await q.evaluate(() => { const r = document.querySelector("#footbars").getBoundingClientRect(); return { mid: Math.round((r.left + r.right) / 2), vw: innerWidth, bottom: Math.round(r.bottom), vh: innerHeight }; }); await q.screenshot({ path: "off-laptop.png" });
    ck("the desktop table opens without a connection with its last data, the bar centred at the foot of the window", d1 != null && d2 === d1 && /^No connection\. Data from /.test(bb.net ?? "") && Math.abs(pos.mid - pos.vw / 2) <= 2 && pos.bottom <= pos.vh && e2.length === 0, { d1, d2, bb, pos, e2 }); net.mode = "ok"; await c2.setOffline(false);
    // the review of OPEN-1: where the first refresh's health gets no answer, the page's own asks most likely got none either
    // (a Home Screen app opened with no connection), so the count moves as before and each panel that takes it asks again
    // (the connection's return just above sends the page its "online" event, and its refresh asks health at once: that ask
    // is let finish first, so the window counts the reloaded page's asks alone)
    await q.waitForTimeout(1500); const t1 = Date.now(); net.downActs = ["health"];
    await q.reload({ waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(2500); net.downActs = [];
    const re = net.log.filter((x) => x.at >= t1), m = (a) => re.filter((x) => x.a === a).length;
    // (NET-3, 21 Dec 2026: and health is asked again once, as their answers come: the connection came back after health
    // got no answer, and App.tsx's BACK_EVENT listener asks it in a follow-up refresh, which moves no tick, so the DATA chip
    // is not a ✕ until the next minute)
    ck(`where the first refresh's health gets no answer, the count moves as before: the table and the alerts ask again at once, and health is asked again once (${JSON.stringify({ table: m("table"), alerts: m("alerts"), health: m("health") })})`,
      m("table") === 2 && m("alerts") === 2 && m("health") === 2, re.map((x) => `${x.a}+${x.at - t1}`));
    // the re-check of OPEN-1: health answered with an error (its database could not be read) is an answer: the panels' asks
    // reached the server too, so the count stays and each is asked once (a refused one asks again at each refresh, BR-1)
    await q.waitForTimeout(1500); const t2 = Date.now(); net.dbActs = ["health"]; net.mode = "dberr";
    await q.reload({ waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(2500); net.mode = "ok"; net.dbActs = ["table"];
    const rf = net.log.filter((x) => x.at >= t2), k = (a) => rf.filter((x) => x.a === a).length;
    ck(`where the first refresh's health is answered with an error, the server did answer: the count stays, and the table and the alerts are asked once each (${JSON.stringify({ table: k("table"), alerts: k("alerts"), health: k("health") })})`,
      k("table") === 1 && k("alerts") === 1 && k("health") === 1, rf.map((x) => `${x.a}+${x.at - t2}`));
    // DB-R2b (16 Dec 2026): the laptop's table and its yield curves while the database cannot be read, and after
    console.log("\n[a laptop: the server answers that its database could not be read]");
    await q.reload({ waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)"); await q.waitForTimeout(2500);
    const h0 = await headH(q), g0 = await level(q), kt = await keptTable(q);
    net.dbActs = ["table", "curve", "alerts"]; net.mode = "dberr"; await q.locator("#nxt").click(); await q.waitForTimeout(2500);
    const g1 = await level(q), bd1 = await bars(q), ad1 = await asofs(q), h1 = await headH(q);
    ck("a refresh answered so keeps the table; the bar says the database could not be read with the time of that data; both as-ofs are marked as not updated, in colour only (MARKETS' head is as tall as before)", g0 != null && g1 === g0 && DB_BAR.test(bd1.net ?? "") && !!kt && (bd1.net ?? "").endsWith(`Data from ${stamp(kt.at)}.`) && bd1.cls === "db" && marked(ad1, /could not be read/) && ad1.length === 2 && h0 != null && h1 === h0, { g0, g1, bd1, want: kt && stamp(kt.at), ad1, h0, h1 });
    await q.reload({ waitUntil: "load" }); await q.waitForSelector("#topbar"); await q.waitForTimeout(2500);
    const bd2 = await bars(q); ck("opened while it answers so: the last data, and the bar says the database could not be read, never a slow connection", DB_BAR.test(bd2.net ?? "") && bd2.cls === "db" && (await level(q)) != null, bd2);
    // the alerts' answer is held back 400 ms, so it is still on its way when the table's answer comes: a panel whose
    // request is on its way is not asked again (the review of DB-R2b: each answer of a refused panel set the others
    // asking again, about N²/2 requests to a database that had just come back)
    const c0 = net.curve, b0 = { ...net.by }; net.hold = { alerts: 400 }; net.mode = "ok"; await q.locator("#nxt").click(); await q.waitForTimeout(2500); net.hold = {};
    const bd3 = await bars(q), ad3 = await asofs(q), asked = since(b0);
    ck(`once the database answers again, the yield curves (asked every half hour) ask again at once with the table, the bar goes and the as-ofs are plain; each refused panel is asked once (${JSON.stringify(asked)})`, net.curve - c0 === 2 && asked.curve === 2 && asked.table === 1 && asked.alerts === 1 && bd3.net === null && unmarked(ad3), { curves: net.curve - c0, asked, bd3, ad3 });
    net.dbActs = ["table"];
    // a refused panel that leaves the screen takes its part of the bar with it (the review of DB-R2b: Research's report,
    // refused, then a note opened in its place: the bar said the database could not be read until the tab was left)
    console.log("\n[a laptop: Research, a report refused, then a note opened in its place]");
    await q.goto(PREVIEW + "#research", { waitUntil: "networkidle" }); await q.waitForSelector("table.repT tbody tr.click"); await q.waitForTimeout(600);
    const pieces = q.locator("table.repT tbody tr.click"), nPieces = await pieces.count(), open = async (i) => { const b = { ...net.by }; await pieces.nth(i).click(); await q.waitForTimeout(500); return since(b); };
    const reps = []; let noteAt = -1;
    for (let i = 0; i < nPieces && (reps.length < 2 || noteAt < 0); i++) { const a = await open(i); if (a.report) reps.push(i); else if (a.note && noteAt < 0) noteAt = i; }
    let rb1 = null, rb2 = null;
    if (reps.length === 2 && noteAt >= 0) {
      await open(reps[0]); net.dbActs = ["report"]; net.mode = "dberr"; await open(reps[1]); await q.waitForTimeout(600); rb1 = await bars(q);
      await open(noteAt); await q.waitForTimeout(600); rb2 = await bars(q); net.mode = "ok"; net.dbActs = ["table"];
    }
    ck(`a report whose opening is refused keeps the one on screen and the bar says so; a note opened in its place takes that away (pieces: ${nPieces}, reports at ${reps.join(", ")}, a note at ${noteAt})`, DB_BAR.test(rb1?.net ?? "") && rb2?.net === null, { rb1, rb2, reps, noteAt });
    ck("no page errors on the laptop", e2.length === 0, e2); await c2.close(); }

  // The 1-minute tour (slice 11, the designer's work order §7.4): a page of the worker's scope that is not the app's. The
  // worker before it answered every page of its scope from the network and kept the answer under the app's own key, so
  // the tour's page, once opened, was what the device showed for the Monitor without a connection.
  console.log(`\n[the tour's page and its film are the network's: the app's key keeps the app (cache ${CACHE})]`);
  { const c4 = await b.newContext({ viewport: { width: 1280, height: 800 } }); await c4.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); } catch {} }, token); const q = await c4.newPage(); const e4 = []; q.on("pageerror", (e) => e4.push(e.message)); await api(q);
    await q.goto(PREVIEW, { waitUntil: "networkidle" }); await q.waitForSelector("table.mkt tbody tr:not(.cls)");
    const keptApp = (pg) => pg.evaluate(async (CACHE) => { const c = await caches.open(CACHE), page = await c.match(location.origin + "/orrery-market-monitor/"); return { page: page ? await page.text() : null, keys: (await c.keys()).map((r) => r.url.replace(location.origin + "/orrery-market-monitor/", "/")) }; }, CACHE);
    for (let i = 0; i < 20 && !(await keptApp(q)).page; i++) await q.waitForTimeout(250);   // the page sends the worker its files once it has loaded
    const before = await keptApp(q), ctl = await q.evaluate(() => !!navigator.serviceWorker.controller);
    const t1 = await q.goto(PREVIEW + "tour/", { waitUntil: "load" }), tour = await q.evaluate(() => ({ h1: document.querySelector("h1")?.textContent ?? null, controlled: !!navigator.serviceWorker.controller }));
    const t2 = await q.goto(PREVIEW + "tour/orrery-tour.mp4", { waitUntil: "commit" }).then((r) => r.status(), (e) => String(e.message).slice(0, 80)); await q.waitForTimeout(400);
    await q.goto(PREVIEW + "tour/", { waitUntil: "load" }); const after = await keptApp(q);
    ck(`the app's page kept under its key (${before.keys.length} entries); then the tour's page (${t1.status()}, "${tour.h1}") and its film (${t2}) opened by address: the key still holds the app's page, and nothing of the tour is kept`,
      ctl && /<div id="root">/.test(before.page ?? "") && t1.status() === 200 && tour.h1 === "The one-minute tour" && t2 === 200 && /<div id="root">/.test(after.page ?? "") && !/one-minute tour/.test(after.page ?? "") && !after.keys.some((k) => /^\/tour\//.test(k)), { ctl, tour, t2, before: before.keys, after: after.keys, page: (after.page ?? "").slice(0, 120) });
    await c4.setOffline(true); await q.goto(PREVIEW, { waitUntil: "load" }).catch(() => undefined); await q.waitForSelector("#topbar", { timeout: 8000 }).catch(() => undefined); await q.waitForTimeout(800);
    const off = await q.evaluate(() => ({ app: !!document.querySelector("#topbar"), h1: document.querySelector("h1")?.textContent ?? null }));
    ck("offline, the app's address opens the Monitor (from the device), not the tour", off.app && off.h1 !== "The one-minute tour" && e4.length === 0, { off, e4 });
    await c4.setOffline(false); await c4.close(); }

  // An update of the worker itself (V11-1 of slice 11's check). A device whose Monitor was kept by live's worker (cache
  // om-shell-v1; e2e/sw-om-shell-v1.js is web/public/sw.js as published until slice 11, byte for byte) visits once after
  // the publish that brings this worker, then has no connection. That visit is answered by the worker before (the app's
  // "keep" at its load goes there too) and the new one's activation removes the older cache: nothing of the visit was
  // left, and without a connection the Monitor did not open until a second visit. The first visit is the app's, or the
  // tour's page, which live's worker keeps under the app's own key. One origin, served as GitHub Pages serves a folder:
  // live's worker on a build of its own (GitHub checks out one commit, so live's site cannot be built from its commit
  // there), then this site; "off" drops every connection, the page's and the worker's, and no-cache keeps the browser's
  // own cache from standing in for the device's copy.
  console.log(`\n[an update from live's worker (om-shell-v1) to this one (${CACHE}) on one origin: one visit, then no connection]`);
  { const PORT = 5189, UPG = `http://localhost:${PORT}/orrery-market-monitor/`, OLD = path.join(__dirname, ".out", "upgrade-live"), NEW = path.join(__dirname, ".dist"), site = { dir: OLD, off: false };
    const v1 = fs.readFileSync(path.join(__dirname, "sw-om-shell-v1.js")), v1sha = crypto.createHash("sha256").update(v1).digest("hex");
    // the older site: a build of its own (GITHUB_SHA empty: its id from the time, another release than this site's) with live's worker
    const lb = spawnSync(process.execPath, [path.join(__dirname, "..", "node_modules", "vite", "bin", "vite.js"), "build", "--outDir", OLD, "--emptyOutDir"], { cwd: path.join(__dirname, ".."), env: { ...process.env, VITE_API_URL: "http://localhost:5187/fakeapi", GITHUB_SHA: "" }, encoding: "utf8" });
    if (lb.status !== 0) throw new Error(`the older site's build failed: ${(lb.stderr || lb.stdout || "").split("\n").slice(-6).join(" | ")}`);
    fs.writeFileSync(path.join(OLD, "sw.js"), v1);
    const id = (d) => JSON.parse(fs.readFileSync(path.join(d, "version.json"), "utf8")).id, page = (d) => fs.readFileSync(path.join(d, "index.html"), "utf8");
    const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4" };
    const srv = http.createServer((rq, rs) => { if (site.off) return rq.socket.destroy();
      let f = path.join(site.dir, decodeURIComponent(new URL(rq.url, UPG).pathname).replace(/^\/orrery-market-monitor\//, "")); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
      if (!f.startsWith(site.dir) || !fs.existsSync(f)) { rs.writeHead(404); return rs.end("not found"); }
      rs.writeHead(200, { "content-type": TYPES[path.extname(f)] ?? "application/octet-stream", "cache-control": "no-cache" }); fs.createReadStream(f).pipe(rs); });
    await new Promise((res) => srv.listen(PORT, res));
    const ROW = "table.mkt tbody tr:not(.cls)";
    const held = (pg) => pg.evaluate(async (P) => { const out = {}; for (const k of await caches.keys()) { const c = await caches.open(k), r = await c.match(P), keys = (await c.keys()).map((x) => x.url.replace(P, "/")); out[k] = { n: keys.length, tour: keys.filter((u) => u.startsWith("/tour/")).length, page: r ? await r.text() : null }; } return { out, ctl: !!navigator.serviceWorker.controller }; }, UPG).catch((e) => ({ out: {}, err: String(e.message).slice(0, 80) }));
    const said = (k) => ({ ctl: k.ctl, err: k.err, caches: Object.fromEntries(Object.entries(k.out).map(([n, v]) => [n, `${v.n} entries${v.tour ? `, ${v.tour} of the tour` : ""}, page: ${v.page == null ? "none" : v.page === page(OLD) ? "live's" : v.page === page(NEW) ? "this build's" : v.page.slice(0, 50)}`])) });
    for (const firstVisit of ["", "tour/"]) {
      site.dir = OLD; const c5 = await b.newContext({ viewport: { width: 1280, height: 800 } }); await c5.addInitScript((t) => { try { if (!localStorage.getItem("om_token")) localStorage.setItem("om_token", t); } catch {} }, token);
      const q = await c5.newPage(); const e5 = []; q.on("pageerror", (e) => e5.push(e.message)); await api(q);
      const go = (u, waitUntil = "networkidle") => q.goto("about:blank").then(() => q.goto(UPG + u, { waitUntil })).then(() => "", (e) => String(e.message).split("\n")[0].slice(0, 100));
      try {
        await go(""); await q.waitForSelector(ROW); for (let i = 0; i < 40 && !(await held(q)).out["om-shell-v1"]?.page; i++) await q.waitForTimeout(250);   // the page sends live's worker its files once it has loaded
        await go(""); await q.waitForSelector(ROW); await q.waitForTimeout(1500); const k1 = await held(q), before = await level(q);
        if (!firstVisit) ck(`live's worker (sha256 ${v1sha.slice(0, 12)}…) with a build of its own (${id(OLD)}), opened twice: the worker controls the page, and om-shell-v1 keeps it and its files`,
          v1sha === "1d698aff117f6fdc3d98aac97aa1f127e5ffe06b4946e8562bcf3d409b7b2a00" && id(OLD) !== id(NEW) && k1.ctl && Object.keys(k1.out).join() === "om-shell-v1" && k1.out["om-shell-v1"].page === page(OLD), said(k1));
        site.dir = NEW; const nav = await go(firstVisit, firstVisit ? "load" : "networkidle");
        const seen = firstVisit ? await q.evaluate(() => document.querySelector("h1")?.textContent ?? null) : await q.waitForSelector(ROW).then(() => level(q), () => null);
        let k2 = await held(q); for (let i = 0; i < 80 && (k2.err || "om-shell-v1" in k2.out); i++) { await q.waitForTimeout(250); k2 = await held(q); }   // the visit brings the new worker (the browser looks for one at every visit); its activation removes om-shell-v1
        ck(firstVisit ? `a first visit to the tour's page after the publish ("${seen}"): the new worker takes over and keeps this build's page and its files (${k2.out[CACHE]?.n} entries), nothing of the tour`
          : `the site published again with this worker (${id(NEW)}): one visit with a connection opens the Monitor with fresh data, and the new worker takes over (om-shell-v1 removed) and keeps what that visit loaded, this build's page and its files (${k2.out[CACHE]?.n} entries)`,
          !nav && (firstVisit ? seen === "The one-minute tour" : seen != null && seen !== before) && k2.ctl && !("om-shell-v1" in k2.out) && k2.out[CACHE]?.page === page(NEW) && !k2.out[CACHE].tour && k2.out[CACHE].n >= 3, { nav, seen, before, ...said(k2) });
        const last = firstVisit ? before : await level(q);
        site.off = true; net.mode = "down"; await c5.setOffline(true);
        const offNav = await go("", "load"); await q.waitForSelector(ROW, { timeout: 8000 }).catch(() => undefined); await q.waitForTimeout(800);
        const off = await q.evaluate(() => ({ app: !!document.querySelector("#topbar"), build: document.documentElement.dataset.build ?? null, bar: document.querySelector("#netbar")?.textContent ?? null })).catch(() => ({ app: false })), kept = await level(q).catch(() => null);
        const tourOff = firstVisit ? await go("tour/", "load") : null;
        ck(`then no connection: the Monitor opens from the device, this build's page, with the last data it received (${last}) and a bar that says so${firstVisit ? "; the tour's page is not answered from the device" : ""}`,
          !offNav && off.app && off.build === id(NEW) && kept != null && kept === last && /^No connection\. Data from /.test(off.bar ?? "") && (!firstVisit || /ERR_/.test(tourOff)) && e5.length === 0, { offNav, off, last, kept, tourOff, e5 });
      } finally { site.off = false; net.mode = "ok"; await c5.setOffline(false); await c5.close(); }
    }
    srv.closeAllConnections(); await new Promise((res) => srv.close(res)); }

  console.log("\n[the dev servers]");
  { const c3 = await b.newContext({ ...devices["iPhone 13"] }); const q = await c3.newPage(); await q.goto(MOCK, { waitUntil: "networkidle" }); await q.waitForSelector(".mp-row"); await q.waitForTimeout(800);
    ck("no service worker on a dev server", (await q.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)) === 0); await c3.close(); }
  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
