// ERR-2 (22 Dec 2026): a box with nothing to draw says why by the state of the read it is drawn from (lib/failed.ts
// emptyOf, components/Panel.tsx ReadEmpty). Where the read failed with nothing on hand: ERR-1's title, "Not read", over
// the answer's own words. While it is on its way with nothing on hand: "Loading", with no line. Where it answered with
// nothing for the box: the box's own words, as before. Until then these boxes said there was no data, or that it was
// loading, over a failure's words ("Statistics not computed yet", "No curve yet", "No rate history yet", "Awaiting the
// data feed", "No headlines", "Loading JPX short data", "Loading results dates", "Loading your watchlist", "No dates
// ahead", "No alerts", "Nothing published yet" …), some with no failure words at all (SHORT INTEREST's "No short-volume
// data", MOVERS IN σ, the chart groups' "No instruments in this group yet", "No pairs yet", "No yields yet", DRIVERS,
// "No dates ahead", RESEARCH's "Select a piece"), and while the read was on its way they named the job that fills them
// as the reason ("The news job runs every ten minutes.", "Loads once the curves job has run." …).
// Each page is opened once per layout, on a computer and on a phone (?phone=new): its reads are held until the boxes
// have been read ("Loading"), then answered with a failure each (the database's 500, Yahoo Finance's 502, or no
// connection), and the boxes read again until they say it, and once more a second later: they must still say it. On
// NEWS another category asked after the refused one says "Loading" while it is on its way, never the refused one's
// failure (a box that said "Not read" wherever a failure was on hand would show it under the next category's name).
// Each page is then opened once more per layout, its reads held and then answered with none: each box says "Loading"
// while they are on its way and, once answered, its own words, as before ERR-2 (one check a box, the two states).
// Run from web/:  node e2e/run.cjs empty-titles   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright"); const { routes, S } = require("./harness.cjs");
const LIVE = "http://localhost:5181/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const NO_CONN = "No connection to the Monitor's server", DB_UNREAD = "the Monitor's database could not be read", SOURCE_UNREAD = "Yahoo Finance could not be read";
const J = (r, status, body) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
const DB = (r) => J(r, 500, { error: DB_UNREAD }), YAHOO = (r) => J(r, 502, { error: SOURCE_UNREAD }), CUT = (r) => r.abort("internetdisconnected");
const WORDS = new Map([[DB, DB_UNREAD], [YAHOO, SOURCE_UNREAD], [CUT, NO_CONN]]);
const LAYOUTS = [["computer", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, ""], ["phone", { ...devices["iPhone 13"] }, "?phone=new"]];
// every box drawn with a title, by its head: a panel's title on a computer, a section's on a phone ("screen" where the
// box is in no section), each head's boxes in their order; the title and the line under it, as drawn
const boxes = (p) => p.evaluate(() => { const out = {};
  for (const e of document.querySelectorAll(".empty")) { const b = e.querySelector(":scope > b"); if (!b || !e.getClientRects().length) continue;
    const head = (e.closest(".panel")?.querySelector(":scope > .phead > .t") ?? e.closest(".mp-sec")?.querySelector(":scope > h2 > span"))?.textContent.trim() ?? "screen";
    (out[head] = out[head] ?? []).push({ title: b.textContent, line: e.textContent.slice(b.textContent.length).replace(/\s+/g, " ").trim() }); }
  return out; });
// the boxes are read until each wanted one says what is wanted (or 6 s pass), and, with `steady`, once more a second later
const settle = async (p, want, steady) => {
  const ok = (all) => want.every(([h, i, t, l]) => all[h]?.[i]?.title === t && all[h]?.[i]?.line === l);
  let v; for (const t0 = Date.now(); Date.now() - t0 < 6000; await p.waitForTimeout(150)) { v = await boxes(p); if (ok(v)) break; }
  if (!steady) return [v, v];
  await p.waitForTimeout(1000); return [v, await boxes(p)];
};
// one check a box: [head, index, title, line]
const each = (what, want, [v, w], errs) => { for (const [h, i, t, l] of want) { const a = v[h]?.[i], z = w[h]?.[i];
  ck(`${what}: ${h}${(v[h]?.length ?? 0) > 1 ? ` (${i + 1} of ${v[h].length})` : ""} says "${t}"${l ? ` over "${l}"` : " with no line"} (it says ${a ? `"${a.title}"${a.line ? ` over "${a.line}"` : ""}` : "nothing"}${z && (z.title !== a?.title || z.line !== a?.line) ? `, then "${z.title}" over "${z.line}"` : ""})`,
    a?.title === t && a?.line === l && z?.title === t && z?.line === l && errs.length === 0, { a, z, errs }); } };
const fresh = async (b, opts) => {
  const ctx = await b.newContext(opts);
  await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); } catch {} });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await routes(p);
  return { ctx, p, errs };
};
// a page whose reads `hold` are held until the boxes have been read, then answered as `fail` says (each read not named
// there as the stand-in answers it); `also` answers a read at once, held or not; `init` runs in the page before its own code
const page = async (b, opts, q, hash, { hold, fail, also = {}, init = null }) => {
  const { ctx, p, errs } = await fresh(b, opts); if (init) await ctx.addInitScript(init);
  let release; const gate = new Promise((res) => { release = res; });
  await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams, a = u.get("action");
    if (also[a]) return also[a](r).catch(() => {});
    if (hold.includes(a)) await gate;
    return (fail[a] ? fail[a](r, u) : r.fallback()).catch(() => {}); });
  await p.goto(LIVE + q + hash, { waitUntil: "domcontentloaded" });
  return { ctx, p, errs, release };
};
// one check a box for a read answered with none: "Loading" while it is on its way (`s1`), then the box's own words
// (`s2`, read twice a second apart): [head, index, title, line]
const both = (what, want, [v1], [v, w], errs) => { const say = (x) => (x ? `"${x.title}"${x.line ? ` over "${x.line}"` : ""}` : "nothing");
  for (const [h, i, t, l] of want) { const a1 = v1[h]?.[i], a = v[h]?.[i], z = w[h]?.[i];
    ck(`${what}: ${h}${(v[h]?.length ?? 0) > 1 ? ` (${i + 1} of ${v[h].length})` : ""} says "Loading" with no line, then "${t}"${l ? ` over "${l}"` : " with no line"} (it says ${say(a1)}, then ${say(a)}${z && (z.title !== a?.title || z.line !== a?.line) ? `, then ${say(z)}` : ""})`,
      a1?.title === "Loading" && a1?.line === "" && a?.title === t && a?.line === l && z?.title === t && z?.line === l && errs.length === 0, { a1, a, z, errs }); } };
// the answers with none: no rows, no curve, no statistics, no names, nothing in the feed
const NONE = { table: { rows: [], asOf: "2026-12-21T21:00:00Z" }, index_stats: { rows: [] }, curve: { current: null, ghost: null }, policy_history: { rows: [], sources: {} }, policy: { rows: [] },
  calendar: { rows: [] }, news: { rows: [] }, watch_syms: { symbols: [] }, watch_list: { rows: [] }, watch_feed: { alerts: [], news: [], research: [] }, reports: { rows: [] }, notes: { rows: [] } };
const none = (as) => Object.fromEntries(as.map((a) => [a, (r) => J(r, 200, NONE[a])]));
const loading = (heads) => heads.map((h) => (Array.isArray(h) ? [h[0], h[1], "Loading", ""] : [h, 0, "Loading", ""]));
const failed = (pairs) => pairs.map(([h, how]) => (Array.isArray(h) ? [h[0], h[1], "Not read", WORDS.get(how)] : [h, 0, "Not read", WORDS.get(how)]));
const pick = (p, label, value) => p.locator(`select[aria-label="${label}"]`).first().selectOption(value);
const q2 = (s) => (s == null ? "none" : `"${s}"`);
// FOLLOW-3 (24 Dec 2026): what a page says of its counts. Each head's words beside its title, by the title (a panel's on a
// computer, a section's on a phone; a head drawn twice, twice); the screen's line under its title on a phone (`sub`);
// RESEARCH's count beside its search box (`cnt`) and its Kind pick's options, each with "[off]" where it cannot be picked
const heads = (p) => p.evaluate(() => { const out = {}, put = (t, v) => { if (t) (out[t] = out[t] ?? []).push(v); }, words = (e) => (e ? e.textContent.replace(/\s+/g, " ").trim() : null);
  for (const h of document.querySelectorAll(".panel > .phead")) if (h.getClientRects().length) put(h.querySelector(":scope > .t")?.textContent.trim(), words(h.querySelector(":scope > .aux")));
  for (const h of document.querySelectorAll(".mp-sec > h2")) if (h.getClientRects().length) put(h.querySelector(":scope > span")?.textContent.trim(), words(h.querySelector(":scope > .aux")));
  return { ...out, sub: words(document.querySelector(".mp-head .mp-asof")), cnt: words(document.querySelector('.panel[data-k="replist"] .cnt')),
    kinds: [...(document.querySelector('select[aria-label="Kind"]')?.options ?? [])].map((o) => `${o.textContent}${o.disabled ? " [off]" : ""}`) }; });
// the Kind pick with no kind "(to be added)" and none but All to be picked (nothing listed), and once both reads have
// answered with nothing, each kind "(to be added)"
const KINDS_UNSAID = ["All", "Daily [off]", "Weekly [off]", "Alpha [off]", "Deep-dive [off]"], KINDS_NONE = ["All", "Daily (to be added) [off]", "Weekly (to be added) [off]", "Alpha (to be added) [off]", "Deep-dive (to be added) [off]"];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// RESEARCH's count until both reads have answered: a dash for each figure, its line kept (as tall as once read)
const UNCOUNTED = { cnt: "– of –", sub: "– of – pieces" };
// the height of the line RESEARCH's count stands on: the search row on a computer, the screen's head on a phone, read once
// the page and its faces have loaded (a face that lands later moves a line by a pixel)
const countLineH = async (p) => { await p.waitForLoadState("load").catch(() => {}); await p.evaluate(() => document.fonts.ready.then(() => null));
  return p.evaluate(() => { const e = document.querySelector('.panel[data-k="replist"] .searchrow') ?? document.querySelector(".mp-head"); return e ? Math.round(e.getBoundingClientRect().height * 10) / 10 : null; }); };
// the alert line's list as it stands open: its head's words (without "Notifications…"), and the box under it; with its
// head's height and the top of what stands under the head, from the list's top, in px to 0.01 (the fourth re-check of
// FOLLOW-3's review)
const alertOpen = (p) => p.evaluate(() => { const d = document.querySelector(".aldrop"); if (!d) return null; const m = d.querySelector(".minih"), all = m?.textContent ?? "", n = m?.querySelector(".alntf")?.textContent ?? "", e = d.querySelector(":scope > .empty"), t = e?.querySelector(":scope > b")?.textContent ?? null, r2 = (x) => Math.round(x * 100) / 100;
  return { head: all.slice(0, all.length - n.length).trim(), title: t, line: e ? e.textContent.slice((t ?? "").length).trim() : null, rows: d.querySelectorAll(".nw-row, tbody tr").length,
    hh: m ? r2(m.getBoundingClientRect().height) : null, top: m?.nextElementSibling ? r2(m.nextElementSibling.getBoundingClientRect().top - d.getBoundingClientRect().top) : null }; });
// the alert line's list, opened and closed again
const alertList = async (p) => { await p.locator("#alerts .alrt").click(); await p.waitForTimeout(300);
  const v = await alertOpen(p);
  await p.locator("#alerts .alrt").click(); await p.waitForTimeout(150); return v; };
// a market table of three rows (stand-in figures), one chart in each of EQUITIES, RATES and FX
const T_NOW = new Date().toISOString(), ROW = (symbol, name, group, cls, order, market) => ({ symbol, name, cls, market, currency: "USD", decimals: 2, group, order, last: 100, lastAt: T_NOW, source: "yahoo", live: false, closes: { d1: 99 }, closeDates: { d1: T_NOW.slice(0, 10) }, pct: { d1: 1.01 }, marketTab: true, chart: true });
const TABLE = { rows: [ROW("^N225", "Nikkei 225", "equity", "Equities", 1, "TSE"), ROW("JPY=X", "USD/JPY", "fx", "Currency", 2, "FX"), ROW("^TNX", "UST 10Y", "rates", "Fixed income", 3, "NYSE")], asOf: T_NOW };

(async () => { const b = await chromium.launch(); const t0 = Date.now();
  for (const [layout, opts, q] of LAYOUTS) {
    const pc = layout === "computer";
    // 1. EQUITIES, TOPIX: the market table (Yahoo Finance's 502), the statistics (the database's 500) and JPX's short data
    // (no connection). SHORT INTEREST said "Loading JPX short data" while it waits, as it still does
    { console.log(`\n[EQUITIES, TOPIX, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#equities/topix", { hold: ["table", "index_stats", "jp_shorts"], fail: { table: YAHOO, index_stats: DB, jp_shorts: CUT } });
      const stats = pc ? ["SECTOR PERFORMANCE", "FLOW BY SECTOR · 1D", "MOVERS", "MARKET BREADTH", "HEAT MAP", "SCREENER"] : ["Market breadth", "Flow by sector · 1D", "Sector performance · 12M", "Movers · 1D", "Heat map", "Screener"];
      const index = "TOPIX", drivers = pc ? "DRIVERS" : "Drivers", short = pc ? "SHORT INTEREST" : "Short interest";
      const w1 = loading([index, drivers, ...stats]); each("its reads on their way", w1, await settle(p, w1, false), errs); const h1 = await heads(p);
      release();
      const w2 = failed([[index, YAHOO], [drivers, YAHOO], ...stats.map((h) => [h, DB]), [short, CUT]]); each("its reads failed", w2, await settle(p, w2, true), errs); const h2 = await heads(p);
      // (FOLLOW-3, 24 Dec 2026; on main too: DRIVERS' head said "0 of 4" there)
      ck(`FOLLOW-3: ${drivers}'s head with no count while the table is on its way (${q2(h1[drivers]?.[0])}) and where its read failed (${q2(h2[drivers]?.[0])})`, same(h1[drivers], [""]) && same(h2[drivers], [""]) && errs.length === 0, { h1: h1[drivers], h2: h2[drivers], errs });
      await ctx.close(); }
    // 2. EQUITIES, S&P 500: SHORT INTEREST's FINRA figures come with the statistics; their read gets no connection
    { console.log(`\n[EQUITIES, S&P 500, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#equities/spx", { hold: ["index_stats"], fail: { index_stats: CUT } });
      const short = pc ? "SHORT INTEREST" : "Short interest";
      const w1 = loading([short]); each("the statistics on their way", w1, await settle(p, w1, false), errs);
      release();
      const w2 = failed([[short, CUT]]); each("the statistics' read failed", w2, await settle(p, w2, true), errs);
      await ctx.close(); }
    // 3. RATES & FX: the market table (502), the curves (500) and the policy rates' history (no connection); the policy
    // rates' table, answered with none once let go, says "Loading" while it waits (its title over a failure is the owner's)
    { console.log(`\n[RATES & FX, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#rates", { hold: ["table", "curve", "policy_history", "policy"], fail: { table: YAHOO, curve: DB, policy_history: CUT } });
      const lists = pc ? ["FX", "FX CHARTS", "YIELD CHARTS"] : ["FX", "Rates"], curves = pc ? ["US TREASURY CURVE", "JGB CURVE", "US T-BILLS (1Y AND UNDER)"] : ["Yield curve"], pol = pc ? "POLICY RATES" : "Policy rates";
      const w1 = loading([...lists, ...curves, [pol, 0], [pol, 1]]); each("its reads on their way", w1, await settle(p, w1, false), errs); const h1 = await heads(p);
      release();
      const w2 = failed([...lists.map((h) => [h, YAHOO]), ...curves.map((h) => [h, DB]), [[pol, 0], CUT]]); each("its reads failed", w2, await settle(p, w2, true), errs); const h2 = await heads(p);
      // (FOLLOW-3, 24 Dec 2026; on main too: "0 panels · 12M" over the two chart panels, "0 pairs" and "0 instruments" over a
      // phone's lists; the period stays)
      const counted = pc ? [["FX CHARTS", "12M"], ["YIELD CHARTS", "12M"]] : [["FX", ""], ["Rates", ""]];
      ck(`FOLLOW-3: the heads with no count while the table is on its way (${counted.map(([h]) => `${h} ${q2(h1[h]?.[0])}`).join(", ")}) and where its read failed (${counted.map(([h]) => `${h} ${q2(h2[h]?.[0])}`).join(", ")})`,
        counted.every(([h, w]) => same(h1[h], [w]) && same(h2[h], [w])) && errs.length === 0, { h1: counted.map(([h]) => h1[h]), h2: counted.map(([h]) => h2[h]), errs });
      await ctx.close(); }
    // 4. MARKETS: the market table gets no connection (MOVERS IN σ keeps its own "loading…" while it waits)
    { console.log(`\n[MARKETS, ${layout}]`);
      // (and on a computer the yield curves' reads, held and refused: FOLLOW-3's tiles under RATES)
      const { ctx, p, errs, release } = await page(b, opts, q, "#market", { hold: ["table", "curve"], fail: { table: CUT, curve: DB } });
      const groups = pc ? ["MARKETS", "EQUITIES", "RATES", "FX", "COMMODITIES"] : ["screen"];
      const tiles = () => p.evaluate(() => [...document.querySelectorAll(".mtile.cp")].map((t) => t.querySelector(".empty")?.textContent.trim() ?? "a curve"));
      const w1 = loading(groups); each("the table on its way", w1, await settle(p, w1, false), errs); const h1 = await heads(p), t1 = await tiles();
      release();
      const w2 = failed([...(pc ? ["MOVERS IN σ"] : []), ...groups].map((h) => [h, CUT])); each("the table's read failed", w2, await settle(p, w2, true), errs); const h2 = await heads(p), t2 = await tiles();
      // (FOLLOW-3, 24 Dec 2026; on main too: each chart group's head said "0 panels · 12M" there, and the curve tiles "no
      // curve yet" while their reads were on their way)
      if (pc) { const gs = ["EQUITIES", "RATES", "FX", "COMMODITIES"];
        ck(`FOLLOW-3: the chart groups' heads with no count while the table is on its way (${gs.map((h) => q2(h1[h]?.[0])).join(", ")}) and where its read failed (${gs.map((h) => q2(h2[h]?.[0])).join(", ")})`, gs.every((h) => same(h1[h], ["12M"]) && same(h2[h], ["12M"])) && errs.length === 0, { h1: gs.map((h) => h1[h]), h2: gs.map((h) => h2[h]), errs });
        ck(`FOLLOW-3: the yield curves' tiles say ${t1.map(q2).join(" and ")} while their reads are on their way, then ${t2.map(q2).join(" and ")}: no "no curve yet" before they are read`, same(t1, ["loading…", "loading…"]) && same(t2, [DB_UNREAD, DB_UNREAD]) && errs.length === 0, { t1, t2, errs }); }
      await ctx.close(); }
    // 5. NEWS: the calendar and the headlines on their way; then All's headlines drawn, and another category's read refused
    // (the database's 500): its box said "No headlines", the category had none; then a third category (Currency), held
    // on its way: "Loading", not the refused one's failure (it said "No headlines" over the refused one's words); then the
    // results calendar's read (502), which said "Loading results dates" over the failure for as long as it stood
    { console.log(`\n[NEWS, ${layout}]`);
      let release2; const gate2 = new Promise((res) => { release2 = res; });
      const { ctx, p, errs, release } = await page(b, opts, q, "#news", { hold: ["calendar", "news", "earnings"], fail: { news: (r, u) => (u.get("category") === "US Equities" ? DB(r) : u.get("category") ? gate2.then(() => r.fallback()) : r.fallback()), earnings: YAHOO } });
      const cal = pc ? "ECONOMIC CALENDAR" : "Economic calendar", heads = pc ? "HEADLINES" : "Headlines", results = pc ? "RESULTS CALENDAR" : "Results calendar";
      const w1 = loading([cal, heads]); each("its reads on their way", w1, await settle(p, w1, false), errs);
      release();
      await p.waitForSelector(pc ? '.panel[data-k="headlines"] a' : ".nw-row", { timeout: 8000 }).catch(() => undefined);
      const drawn = await p.locator(pc ? '.panel[data-k="headlines"] a' : ".nw-row").count();
      await pick(p, "Category", "US Equities");
      const w2 = failed([[heads, DB]]); each(`All's ${drawn} headlines drawn, then US Equities' read refused`, w2, await settle(p, w2, true), drawn > 0 ? errs : ["All's headlines were not drawn"]);
      await pick(p, "Category", "Currency");
      const w4 = loading([heads]); each("then Currency asked, its read on its way", w4, await settle(p, w4, true), errs);
      release2();
      await p.waitForSelector(pc ? '.panel[data-k="headlines"] a' : ".nw-row", { timeout: 8000 }).catch(() => undefined);
      await pick(p, "Type", "earnings");
      const w3 = failed([[results, YAHOO]]); each("then the results calendar's read failed", w3, await settle(p, w3, true), errs);
      await ctx.close(); }
    // 6. WATCHLIST, two names on the list: the names' figures (500) and the feed (no connection). MY NAMES said "Loading
    // your watchlist" while it waits, as it still does; RESULTS AHEAD told a reader with names to add some
    { console.log(`\n[WATCHLIST, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#watch", { hold: ["watch_list", "watch_feed"], fail: { watch_list: DB, watch_feed: CUT }, also: { watch_syms: (r) => J(r, 200, { symbols: ["AAPL", "7203.T"] }) } });
      const names = pc ? "MY NAMES" : "My names", ahead = pc ? "RESULTS AHEAD" : "Results ahead", feed = pc ? ["ALERTS ON MY NAMES", "HEADLINES ON MY NAMES", "IN RESEARCH"] : ["Alerts on my names", "Headlines on my names", "In research"];
      const w1 = loading([ahead, ...feed]); each("its reads on their way", w1, await settle(p, w1, false), errs); const h1 = await heads(p);
      release();
      const w2 = failed([[names, DB], [ahead, DB], ...feed.map((h) => [h, CUT])]); each("its reads failed", w2, await settle(p, w2, true), errs); const h2 = await heads(p);
      // (FOLLOW-3, 24 Dec 2026; on main too: MY NAMES' head said "0 names · times in SGT" there, two names on the list; a
      // phone's line under the title says "loading…" or the failure, as before)
      if (pc) ck(`FOLLOW-3: MY NAMES' head with no count while the names are on their way (${q2(h1[names]?.[0])}) and where their read failed (${q2(h2[names]?.[0])})`, same(h1[names], ["times in SGT"]) && same(h2[names], ["times in SGT"]) && errs.length === 0, { h1: h1[names], h2: h2[names], errs });
      await ctx.close(); }
    // 7. RESEARCH: the reports (500) and the notes (no connection); on a computer the document pane beside the empty list
    // offered "Select a piece"
    { console.log(`\n[RESEARCH, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#research", { hold: ["reports", "notes"], fail: { reports: DB, notes: CUT } });
      const boxes_ = pc ? ["RESEARCH", "REPORT"] : ["screen"];
      const w1 = loading(boxes_); each("its reads on their way", w1, await settle(p, w1, false), errs); const h1 = await heads(p);
      release();
      const w2 = failed(boxes_.map((h) => [h, DB])); each("its reads failed", w2, await settle(p, w2, true), errs); const h2 = await heads(p);
      // (FOLLOW-3, 24 Dec 2026; on main too: "0 of 0" beside the search box, a phone's "0 of 0 pieces", and every kind "(to
      // be added)" there; a dash for each figure since)
      const said = (h) => (pc ? h.cnt === UNCOUNTED.cnt : h.sub === UNCOUNTED.sub) && same(h.kinds, KINDS_UNSAID);
      ck(`FOLLOW-3: no count and no kind "(to be added)" while both reads are on their way (${pc ? `count ${q2(h1.cnt)}` : `line ${q2(h1.sub)}`}; ${h1.kinds.join(", ")}) and where they failed (${pc ? `count ${q2(h2.cnt)}` : `line ${q2(h2.sub)}`}; ${h2.kinds.join(", ")})`, said(h1) && said(h2) && errs.length === 0, { h1, h2, errs });
      await ctx.close(); }
    // 8. each page again, its reads held and then answered with none: "Loading", then the box's own words, as before
    // ERR-2 (JPX's short data, which has no such box, gets no connection; WATCHLIST has no names)
    const NOSTATS = ["Statistics not computed yet", "The daily statistics job runs after each close."], NOCURVE = ["No curve yet", "Loads once the curves job has run."], NOHIST = ["No rate history yet", "Loads once the policy jobs have run."];
    const STATS = pc ? ["SECTOR PERFORMANCE", "FLOW BY SECTOR · 1D", "MOVERS", "MARKET BREADTH", "HEAT MAP", "SCREENER"] : ["Market breadth", "Flow by sector · 1D", "Sector performance · 12M", "Movers · 1D", "Heat map", "Screener"];
    const PAGES = [
      ["EQUITIES, TOPIX", "#equities/topix", ["table", "index_stats"], { jp_shorts: CUT }, [["TOPIX", 0, "Awaiting the data feed", "The index chart loads with the market table."],
        [pc ? "DRIVERS" : "Drivers", 0, "Drivers", "Four related markets shown beside the index (an index future, other indices, a currency, a yield, the VIX or copper) load with the market table."], ...STATS.map((h) => [h, 0, ...NOSTATS])]],
      ["EQUITIES, S&P 500", "#equities/spx", ["index_stats"], {}, [[pc ? "SHORT INTEREST" : "Short interest", 0, "No short-volume data", "The FINRA job runs after the US close."]]],
      ["RATES & FX", "#rates", ["table", "curve", "policy_history", "policy"], {}, pc
        ? [["FX", 0, "Awaiting the data feed", "Pairs load with the market table."], ["FX CHARTS", 0, "No pairs yet", ""], ["YIELD CHARTS", 0, "No yields yet", ""],
          ...["US TREASURY CURVE", "JGB CURVE", "US T-BILLS (1Y AND UNDER)"].map((h) => [h, 0, ...NOCURVE]), ["POLICY RATES", 0, ...NOHIST], ["POLICY RATES", 1, "No policy rates loaded", "Fed from FRED; the others follow."]]
        : [["FX", 0, "Awaiting the data feed", "Pairs load with the market table."], ["Rates", 0, "Awaiting the data feed", "Yields load with the market table."], ["Yield curve", 0, ...NOCURVE],
          ["Policy rates", 0, ...NOHIST], ["Policy rates", 1, "No policy rates loaded", "Loads once the policy jobs have run."]]],
      ["MARKETS", "#market", ["table"], {}, pc
        ? [["MARKETS", 0, "Awaiting the data feed", "The market table fills once the Monitor backend is deployed and its first daily history run has completed."], ...["EQUITIES", "RATES", "FX", "COMMODITIES"].map((h) => [h, 0, "No instruments in this group yet", ""])]
        : [["screen", 0, "Awaiting the data feed", "The market list fills once the first prices arrive."]]],
      ["NEWS", "#news", ["calendar", "news"], {}, [[pc ? "ECONOMIC CALENDAR" : "Economic calendar", 0, "No calendar loaded", "The calendar sync runs every hour."], [pc ? "HEADLINES" : "Headlines", 0, "No headlines", "The news job runs every ten minutes."]]],
      ["WATCHLIST", "#watch", ["watch_list", "watch_feed"], { watch_syms: (r) => J(r, 200, NONE.watch_syms) }, [[pc ? "RESULTS AHEAD" : "Results ahead", 0, "No dates ahead", "Add names to see their results dates."],
        [pc ? "ALERTS ON MY NAMES" : "Alerts on my names", 0, "No alerts", "Moves beyond ±5% (large companies) or ±7%, index moves beyond ±3%, σ moves from 2.5σ, buybacks, guidance changes and large deals on your names appear here."],
        [pc ? "HEADLINES ON MY NAMES" : "Headlines on my names", 0, "No headlines", "Headlines that name one of your companies appear here."], [pc ? "IN RESEARCH" : "In research", 0, "No mentions", "Daily notes and weekly reports that mention your names appear here."]]],
      ["RESEARCH", "#research", ["reports", "notes"], {}, [[pc ? "RESEARCH" : "screen", 0, "Nothing published yet", "Daily notes arrive around 07:00 SGT, the weekly strategy report on Fridays at 15:00 SGT."], ...(pc ? [["REPORT", 0, "Select a piece", "The full text opens here."]] : [])]],
    ];
    // 9. ERR-2's review: (a) the boxes that keep their own waiting words while they wait (SHORT INTEREST on a Tokyo list,
    // MY NAMES, the results calendar, on a computer MOVERS IN σ's "loading…"), which no check read; (b) a read with no
    // connection, asked again each time another read answers (NET-2), stays "Not read": it turned "Not read" and "Loading"
    // by turns, several times a second; (c) RESEARCH's list from both its reads: the reports answered with none, the notes
    // on their way, then with no connection; (d) on a phone, EQUITIES' head says the statistics' failure, not "loading…"
    { console.log(`\n[ERR-2's review: the waiting words kept, ${layout}]`);
      for (const [hash, hold, fail, also, title, label, before] of [
        ["#equities/topix", ["jp_shorts"], { jp_shorts: CUT }, {}, pc ? "SHORT INTEREST" : "Short interest", "Loading JPX short data", null],
        ["#watch", ["watch_list"], { watch_list: DB }, { watch_syms: (r) => J(r, 200, { symbols: ["AAPL", "7203.T"] }) }, pc ? "MY NAMES" : "My names", "Loading your watchlist", null],
        ["#news", ["earnings"], { earnings: YAHOO }, {}, pc ? "RESULTS CALENDAR" : "Results calendar", "Loading results dates", (p) => pick(p, "Type", "earnings")]]) {
        const { ctx, p, errs, release } = await page(b, opts, q, hash, { hold, fail, also });
        if (before) { await p.waitForTimeout(800); await before(p); }
        const w = [[title, 0, label, ""]]; each("on its way", w, await settle(p, w, false), errs);
        release(); await ctx.close(); }
      if (pc) { const { ctx, p, errs, release } = await page(b, opts, q, "#market", { hold: ["table"], fail: { table: CUT } });
        let sg = null; for (const t0 = Date.now(); Date.now() - t0 < 6000; await p.waitForTimeout(150)) { sg = await p.evaluate(() => { const e = document.querySelector(".sgempty"); return e && e.getClientRects().length ? e.textContent.trim() : null; }); if (sg) break; }
        ck(`on its way: MOVERS IN σ says "${sg}"`, sg === "loading…" && errs.length === 0, { sg, errs });
        release(); await ctx.close(); } }
    { console.log(`\n[ERR-2's review: a curve read with no connection while the page's other reads answer, ${layout}]`);
      const head = pc ? "US TREASURY CURVE" : "Yield curve";
      const ctx = await b.newContext(opts);
      await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); } catch {} });
      // every change of the box's title, as the page draws it (a read cut fails at once: its "Loading" stood for a drawing)
      await ctx.addInitScript((head) => { window.__seen = []; const look = () => { let t = "none";
        for (const e of document.querySelectorAll(".empty")) { const b = e.querySelector(":scope > b"); if (!b) continue;
          const h = (e.closest(".panel")?.querySelector(":scope > .phead > .t") ?? e.closest(".mp-sec")?.querySelector(":scope > h2 > span"))?.textContent.trim();
          if (h === head) { t = b.textContent; break; } }
        const z = window.__seen; if (z[z.length - 1] !== t) z.push(t); };
        new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true }); }, head);
      const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await routes(p); let n = 0;
      await p.route("**/fakeapi?*", async (r) => { const a = new URL(r.request().url()).searchParams.get("action");
        if (a === "curve") return CUT(r).catch(() => {});
        // (the policy rates' reads answered with none: the stand-in has no answer of theirs, and the panel that draws them
        // stops the tab on the stand-in's default, as on main)
        await p.waitForTimeout(100 + ((n++ * 373) % 1300)).catch(() => {}); return (NONE[a] && a.startsWith("policy") ? J(r, 200, NONE[a]) : r.fallback()).catch(() => {}); });
      await p.goto(LIVE + q + "#rates", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(4500);
      const seen = (await p.evaluate(() => window.__seen)).filter((v) => v !== "none"), i = seen.indexOf("Not read"), after = i < 0 ? [] : seen.slice(i);
      ck(`${head} said ${seen.join(" → ")}: once "Not read", it stays "Not read" as the page's other reads answer and it is asked again`, i >= 0 && after.every((v) => v === "Not read") && errs.length === 0, { seen, errs });
      await ctx.close(); }
    { console.log(`\n[ERR-2's review: RESEARCH, its reports answered with none, its notes on their way and then with no connection, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#research", { hold: ["notes"], fail: { notes: CUT }, also: { reports: (r) => J(r, 200, NONE.reports) } });
      const boxes_ = pc ? ["RESEARCH", "REPORT"] : ["screen"];
      const w1 = loading(boxes_); each("the notes on their way", w1, await settle(p, w1, true), errs); const h1 = await heads(p);
      release();
      const w2 = failed(boxes_.map((h) => [h, CUT])); each("the notes' read failed", w2, await settle(p, w2, true), errs); const h2 = await heads(p);
      // (FOLLOW-3, 24 Dec 2026; on main too: "0 of 0" and every kind "(to be added)" with the reports read with none and the
      // notes on their way or failed: the count left out what the notes would list; a dash for each figure since)
      const said = (h) => (pc ? h.cnt === UNCOUNTED.cnt : h.sub === UNCOUNTED.sub) && same(h.kinds, KINDS_UNSAID);
      ck(`FOLLOW-3: the reports read with none: no count and no kind "(to be added)" while the notes are on their way (${pc ? `count ${q2(h1.cnt)}` : `line ${q2(h1.sub)}`}; ${h1.kinds.join(", ")}) and where their read failed (${pc ? `count ${q2(h2.cnt)}` : `line ${q2(h2.sub)}`}; ${h2.kinds.join(", ")})`, said(h1) && said(h2) && errs.length === 0, { h1, h2, errs });
      await ctx.close(); }
    if (!pc) { console.log(`\n[ERR-2's review: EQUITIES' head over the statistics' failure, ${layout}]`);
      const { ctx, p, errs } = await page(b, opts, q, "#equities/topix", { hold: [], fail: { index_stats: DB, jp_shorts: CUT } });   // (JPX's short data with no connection, as in 1: the stand-in has no answer of its own)
      const sub = () => p.evaluate(() => document.querySelector(".mp-head .mp-asof")?.textContent ?? null);
      let s1 = null; for (const t0 = Date.now(); Date.now() - t0 < 6000; await p.waitForTimeout(150)) { s1 = await sub(); if (s1 && s1.includes(DB_UNREAD)) break; }
      await p.waitForTimeout(1000); const s2 = await sub();
      ck(`the statistics' read refused: the head says "${s2}", the failure's words, never "loading…"`, !!s2 && s2.includes(DB_UNREAD) && !s2.includes("loading…") && errs.length === 0, { s1, s2, errs });
      await ctx.close(); }
    // 10. ERR-2's re-check: (a) the results calendar answered with none keeps its own words; (b) another category asked
    // after one answered with none waits ("Loading"), where the box kept the earlier answer's "No headlines" and the news
    // job as the reason for the whole wait; (c) ERR-1's stock page and RESEARCH's document, their read with no connection,
    // stay "Not read" as the page's other reads answer and it is asked again (on main too); (d) a phone's EQUITIES head
    // says "loading…" while the newly picked index's statistics are on their way, the last one's answered with none
    { console.log(`\n[ERR-2's re-check: the results calendar answered with none, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#news", { hold: ["earnings"], fail: { earnings: (r) => J(r, 200, { rows: [] }) } });
      await p.waitForTimeout(800); await pick(p, "Type", "earnings");
      const results = pc ? "RESULTS CALENDAR" : "Results calendar", w = [[results, 0, "No companies match", pc ? "Widen the region or size filter." : "Widen the region or the market cap."]];
      const s1 = await settle(p, [[results, 0, "Loading results dates", ""]], false); release();
      for (const [h, i, t, l] of w) { const v = s1[0][h]?.[i], [x, z] = await settle(p, w, true), a = x[h]?.[i], c = z[h]?.[i];
        ck(`on its way, then answered with none: ${h} says "Loading results dates", then "${t}" over "${l}" (it says ${v ? `"${v.title}"` : "nothing"}, then ${a ? `"${a.title}" over "${a.line}"` : "nothing"})`,
          v?.title === "Loading results dates" && a?.title === t && a?.line === l && c?.title === t && c?.line === l && errs.length === 0, { v, a, c, errs }); }
      // (FOLLOW-3, 24 Dec 2026: once read with none, the note gives its count, 0, on both layouts)
      const note = await p.evaluate(() => document.querySelector("#ern-note")?.textContent.replace(/\s+/g, " ").trim() ?? null);
      ck(`FOLLOW-3: answered with none, the note gives its count: ${q2(note)}`, (note ?? "").startsWith(pc ? "0 companies · Yahoo Finance · " : "0 companies over three weeks · Yahoo Finance · ") && errs.length === 0, { note, errs });
      await ctx.close(); }
    { console.log(`\n[ERR-2's re-check: a category asked after one answered with none, ${layout}]`);
      let open; const gate = new Promise((res) => { open = res; });
      const { ctx, p, errs } = await page(b, opts, q, "#news", { hold: [], fail: { news: (r, u) => (u.get("category") ? gate.then(() => r.fallback()) : J(r, 200, { rows: [] })) } });
      const heads = pc ? "HEADLINES" : "Headlines", none = [[heads, 0, "No headlines", "The news job runs every ten minutes."]];
      const s0 = await settle(p, none, false); await pick(p, "Category", "Currency");
      const w = [[heads, 0, "Loading", ""]]; each("All answered with none, then Currency asked, its read on its way", w, await settle(p, w, true), s0[0][heads]?.[0]?.title === "No headlines" ? errs : ["All's answer was not drawn"]);
      open(); await ctx.close(); }
    for (const [what, hash, cut, sel] of [["the stock page", "#asset/7203.T", "stock", pc ? ".panel .empty" : ".mp-card .empty"], ["RESEARCH's document", "#research/report:1", "report", pc ? '.panel[data-k="report"] .empty' : ".mp-doc .empty"]]) {
      console.log(`\n[ERR-2's re-check: ${what}, its read with no connection while the page's other reads answer, ${layout}]`);
      const ctx = await b.newContext(opts);
      await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); } catch {} });
      await ctx.addInitScript((sel) => { window.__seen = []; const look = () => { const t = document.querySelector(sel)?.querySelector(":scope > b")?.textContent ?? "none"; const z = window.__seen; if (z[z.length - 1] !== t) z.push(t); };
        new MutationObserver(look).observe(document, { subtree: true, childList: true, characterData: true }); }, sel);
      const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await routes(p); let n = 0;
      await p.route("**/fakeapi?*", async (r) => { const a = new URL(r.request().url()).searchParams.get("action");
        if (a === cut) return CUT(r).catch(() => {});
        await p.waitForTimeout(100 + ((n++ * 373) % 1300)).catch(() => {}); return (NONE[a] && a.startsWith("policy") ? J(r, 200, NONE[a]) : r.fallback()).catch(() => {}); });
      await p.goto(LIVE + q + hash, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(4500);
      const seen = (await p.evaluate(() => window.__seen)).filter((v) => v !== "none"), i = seen.indexOf("Not read"), after = i < 0 ? [] : seen.slice(i);
      ck(`${what} said ${seen.join(" → ")}: once "Not read", it stays "Not read" as the page's other reads answer and its read is asked again`, i >= 0 && after.every((v) => v === "Not read") && errs.length === 0, { seen, errs });
      await ctx.close(); }
    if (!pc) { console.log(`\n[ERR-2's re-check: EQUITIES' head while another index's statistics are on their way, ${layout}]`);
      let open; const gate = new Promise((res) => { open = res; });
      const { ctx, p, errs } = await page(b, opts, q, "#equities/kospi", { hold: [], fail: { jp_shorts: CUT, index_stats: (r, u) => (u.get("idx") === "TOPIX" ? gate.then(() => DB(r)) : J(r, 200, NONE.index_stats)) } });
      const sub = () => p.evaluate(() => document.querySelector(".mp-head .mp-asof")?.textContent ?? null);
      await p.waitForTimeout(2500); const s0 = await sub(); await pick(p, "Index", "topix"); await p.waitForTimeout(1200); const s1 = await sub();
      open(); let s2 = null; for (const t0 = Date.now(); Date.now() - t0 < 6000; await p.waitForTimeout(150)) { s2 = await sub(); if (s2 && s2.includes(DB_UNREAD)) break; }
      ck(`KOSPI's statistics answered with none (the head "${s0}"), then TOPIX picked, its statistics on their way: the head "${s1}", then refused: "${s2}"`, s1 === "loading…" && !!s2 && s2.includes(DB_UNREAD) && errs.length === 0, { s0, s1, s2, errs });
      await ctx.close(); }
    // 11. FOLLOW-1 (23 Dec 2026; on main too): ECONOMIC CALENDAR read with events, none of which the picks leave (an event
    // ahead in USD at High, one in CAD at Medium; Impact High and Currency CAD, which the Countries pick offers): its own
    // words, "No events match" over "Widen the impact, the countries or the currency.", and its note no longer says the
    // feed has no events ahead; it said "No calendar loaded" over "The calendar sync runs every hour." and "no upcoming
    // events in the feed yet". Impact All then draws CAD's event
    { console.log(`\n[FOLLOW-1: the economic calendar, its events none of which the picks leave, ${layout}]`);
      const H = 3600e3, at = (h) => new Date(Date.now() + h * H).toISOString(), ev = (id, h, country, currency, title, impact) => ({ id, at: at(h), country, currency, title, impact, forecast: "0.3%", previous: "0.2%", actual: null, better: null, kind: "release" });
      const rows = [ev(1, 5, "US", "USD", "US CPI m/m", "High"), ev(2, 7, "CA", "CAD", "CA Retail Sales m/m", "Medium")];
      const { ctx, p, errs } = await page(b, opts, q, "#news", { hold: [], fail: {}, also: { calendar: (r) => J(r, 200, { rows }) } });
      const cal = pc ? "ECONOMIC CALENDAR" : "Economic calendar";
      // the calendar's note: a computer's beside its picks, a phone's under the box; and its lines drawn
      const look = () => p.evaluate(([pc, cal]) => { const box = pc ? [...document.querySelectorAll(".panel")].find((e) => e.querySelector(":scope > .phead > .t")?.textContent.trim() === cal) : [...document.querySelectorAll("section.mp-sec")].find((e) => e.querySelector(":scope > h2 > span")?.textContent.trim() === cal);
        return { note: (pc ? box?.querySelector(".phead .mut") : box?.querySelector(".mp-note"))?.textContent.replace(/\s+/g, " ").trim() ?? null, lines: box?.querySelectorAll(pc ? "tr.ecrow" : ".ev-row").length ?? -1 }; }, [pc, cal]);
      await p.waitForSelector("#cal-ccy select", { timeout: 8000 }); await p.waitForTimeout(600);
      const first = await look(), ccys = await p.locator("#cal-ccy select").evaluate((s) => [...s.options].map((o) => o.value).join(","));
      await pick(p, "Currency", "CAD");
      const w = [[cal, 0, "No events match", "Widen the impact, the countries or the currency."]], [v, z] = await settle(p, w, true), a = v[cal]?.[0], c = z[cal]?.[0], cad = await look();
      await pick(p, "Impact", "all"); await p.waitForTimeout(500); const all = await look();
      ck(`USD's event at High drawn (${first.lines} line), Currency CAD picked (offered: ${ccys}): ${cal} says ${a ? `"${a.title}" over "${a.line}"` : "nothing"}${c && (c.title !== a?.title || c.line !== a?.line) ? `, then "${c.title}" over "${c.line}"` : ""}, its note "${cad.note}"; Impact All: ${all.lines} line`,
        first.lines === 1 && ccys === "All,USD,CAD" && a?.title === w[0][2] && a?.line === w[0][3] && c?.title === w[0][2] && c?.line === w[0][3] && !!cad.note && !/no upcoming events/.test(cad.note) && all.lines === 1
        // (a phone's note over no list says nothing of scrolling inside it, and one event is "1 event": its review; nor
        // over a list of one, which the box shows whole: FOLLOW-2, 23 Dec 2026, where this asked for the scroll words there)
        && (pc || (/^0 events · /.test(cad.note) && !/scroll inside/.test(cad.note) && /^1 event · /.test(all.note ?? "") && !/scroll inside/.test(all.note ?? ""))) && errs.length === 0, { first, ccys, a, c, cad, all, errs });
      await ctx.close(); }
    // 11b. FOLLOW-1's review: the note's "no upcoming events in the feed yet" still stands where the feed has no event
    // ahead (both events past), as before: nothing checked it once it was read from the whole feed
    { console.log(`\n[FOLLOW-1: the economic calendar, no event ahead in its feed, ${layout}]`);
      const H = 3600e3, at = (h) => new Date(Date.now() + h * H).toISOString(), ev = (id, h, country, currency, title, impact) => ({ id, at: at(h), country, currency, title, impact, forecast: "0.3%", previous: "0.2%", actual: "0.4%", better: null, kind: "release" });
      const rows = [ev(1, -5, "US", "USD", "US CPI m/m", "High"), ev(2, -7, "CA", "CAD", "CA Retail Sales m/m", "Medium")];
      const { ctx, p, errs } = await page(b, opts, q, "#news", { hold: [], fail: {}, also: { calendar: (r) => J(r, 200, { rows }) } });
      const cal = pc ? "ECONOMIC CALENDAR" : "Economic calendar";
      const look = () => p.evaluate(([pc, cal]) => { const box = pc ? [...document.querySelectorAll(".panel")].find((e) => e.querySelector(":scope > .phead > .t")?.textContent.trim() === cal) : [...document.querySelectorAll("section.mp-sec")].find((e) => e.querySelector(":scope > h2 > span")?.textContent.trim() === cal);
        return { note: (pc ? box?.querySelector(".phead .mut") : box?.querySelector(".mp-note"))?.textContent.replace(/\s+/g, " ").trim() ?? null }; }, [pc, cal]);
      await p.waitForSelector("#cal-ccy select", { timeout: 8000 }); await p.waitForTimeout(600);
      const n0 = await look(); await pick(p, "Currency", "CAD"); await p.waitForTimeout(500); const n1 = await look();
      ck(`a feed whose events are both past: the note "${n0.note}"; Currency CAD picked: "${n1.note}"`,
        /no upcoming events in the feed yet/.test(n0.note ?? "") && /no upcoming events in the feed yet/.test(n1.note ?? "") && errs.length === 0, { n0, n1, errs });
      await ctx.close(); }
    // 11c. FOLLOW-2 (23 Dec 2026; on main too): a phone's note under the calendar speaks of scrolling inside the box only
    // where the box scrolls, more events than it shows at once, and gives the count of events only once the calendar is
    // read. It said "scroll inside the box for more" over any list, also one the box showed whole, as up to ten events on
    // one day (FOLLOW-1's review, on an iPhone 13), and "0 events" under "Loading" and under "No calendar loaded" over a
    // read that failed with nothing on hand. One feed, its events two days ahead and later in USD, CAD and, outside the
    // Countries pick's major markets, MXN, and picks that leave 1 event, 10 on one day (the box's ten lines, its boundary:
    // FOLLOW-2's review), 9 on one day, 9 over three days and 14 on one day: the box whole for 1 and for 9 and 10 on one
    // day, scrolling for 14, and the scroll words wherever it scrolls and nowhere else; and in every frame the page paints
    // over those picks, not only once they have settled (FOLLOW-2's review, 23 Dec 2026: as FOLLOW-2 was first written,
    // 2cf5b4d, a pick that made the box scroll, or stop, drew one frame with the last list's words, the box resized under
    // them, the words following in a task after that frame's paint); then the calendar held and its read cut off; and
    // the results calendar's note, held and cut, with no count of companies, and once its dates are read, the count of
    // those drawn, kept while they are read again and where that read is refused (FOLLOW-2's review and its re-checks;
    // on main too, 8181770: "0 companies over three weeks" held and cut)
    if (!pc) {
      console.log(`\n[FOLLOW-2: the economic calendar's note, its scroll words only over a box that scrolls and its count once read, ${layout}]`);
      const H = 3600e3, day = Math.floor((Date.now() + 8 * H) / 864e5) + 2, at = (d, h) => new Date((day + d) * 864e5 - 8 * H + h * H).toISOString();   // an hour of the SGT day `d` after the one two days ahead
      const ev = (id, d, h, country, currency, impact) => ({ id, at: at(d, h), country, currency, title: `${currency} release ${id}`, impact, forecast: "0.3%", previous: "0.2%", actual: null, better: null, kind: "release" });
      const rows = [ev(1, 0, 1, "US", "USD", "High"), ...[2, 3, 4, 5, 6, 7, 8, 9].map((h) => ev(h, 0, h, "US", "USD", "Medium")), ...[10, 11, 12, 13, 14].map((h) => ev(h, 0, h, "US", "USD", "Low")),
        ...[0, 1, 2].flatMap((d) => [2, 4, 6].map((h) => ev(20 + d * 3 + h / 2, d + 1, h, "CA", "CAD", "Medium"))), ...[15, 16, 17, 18, 19, 20, 21, 22, 23].map((h) => ev(15 + h, 0, h, "MX", "MXN", "High"))];
      // each frame's count, and at the end of each frame's pass of the box's observers (one made after the page's own runs
      // last in it), the note's scroll words and whether the box scrolls, as that frame paints them: [frame, words, scrolls]
      const frames = () => {
        window.__f = 0; const raf = () => { window.__f++; requestAnimationFrame(raf); }; requestAnimationFrame(raf); window.__frames = [];
        const sec = () => [...document.querySelectorAll("section.mp-sec")].find((e) => e.querySelector(":scope > h2 > span")?.textContent.trim() === "Economic calendar");
        let seen = null, ro = null;
        window.__arm = () => { const box = sec()?.querySelector(".mp-scroll"); if (!box || box === seen) return; ro?.disconnect(); seen = box;
          ro = new ResizeObserver(() => { const f = window.__f; queueMicrotask(() => { const s = sec(), b = s?.querySelector(".mp-scroll"); if (b) window.__frames.push([f, (s.querySelector(".mp-note")?.textContent ?? "").includes("scroll inside"), b.scrollHeight > b.clientHeight + 4]); }); });
          ro.observe(box); ro.observe(box.firstElementChild); };
      };
      const { ctx, p, errs } = await page(b, opts, q, "#news", { hold: [], fail: {}, also: { calendar: (r) => J(r, 200, { rows }) }, init: frames });
      // the calendar's note, its lines, and whether its box scrolls: taller inside than it stands (`whole`: by no more than a pixel)
      const look = () => p.evaluate(() => { window.__arm(); const sec = [...document.querySelectorAll("section.mp-sec")].find((e) => e.querySelector(":scope > h2 > span")?.textContent.trim() === "Economic calendar"), box = sec?.querySelector(".mp-scroll");
        return { note: sec?.querySelector(".mp-note")?.textContent.replace(/\s+/g, " ").trim() ?? null, lines: sec?.querySelectorAll(".ev-row").length ?? -1, inside: box ? [box.scrollHeight, box.clientHeight] : null }; });
      const scrolls = (s) => !!s.inside && s.inside[0] > s.inside[1] + 4, whole = (s) => !!s.inside && s.inside[0] <= s.inside[1] + 1;
      const said = (s, n) => new RegExp(`^${n} ${n === 1 ? "event" : "events"} · ForexFactory( · scroll inside the box for more)?$`).test(s.note ?? "") && /scroll inside/.test(s.note) === scrolls(s);
      await p.waitForSelector("#cal-ccy select", { timeout: 8000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
      const s1 = await look(); await pick(p, "Countries", "all"); await p.waitForTimeout(500);
      const s10 = await look(); await pick(p, "Countries", "major"); await pick(p, "Impact", "hm"); await p.waitForTimeout(300); await pick(p, "Currency", "USD"); await p.waitForTimeout(500);
      const s9 = await look(); await pick(p, "Currency", "CAD"); await p.waitForTimeout(500);
      const s9c = await look(); await pick(p, "Impact", "all"); await pick(p, "Currency", "USD"); await p.waitForTimeout(500);
      const s14 = await look(); await pick(p, "Impact", "high"); await p.waitForTimeout(500); await look();
      const sz = (s) => (s.inside ? `${s.inside[0]} px in ${s.inside[1]}` : "no box");
      ck(`1 event, then 10 on one day (the box's ten lines), then 9 on one day: the box shows them whole (${sz(s1)}; ${sz(s10)}; ${sz(s9)}) and the note says nothing of scrolling inside it ("${s1.note}"; "${s10.note}"; "${s9.note}")`,
        s1.lines === 1 && s10.lines === 10 && s9.lines === 9 && whole(s1) && whole(s10) && whole(s9) && said(s1, 1) && said(s10, 10) && said(s9, 9) && errs.length === 0, { s1, s10, s9, errs });
      ck(`9 over three days (${sz(s9c)}): "${s9c.note}"; 14 on one day, the box scrolling (${sz(s14)}): "${s14.note}"`,
        s9c.lines === 9 && s14.lines === 14 && said(s9c, 9) && scrolls(s14) && said(s14, 14) && errs.length === 0, { s9c, s14, errs });
      const f = await p.evaluate(() => window.__frames), last = new Map(f.map((x) => [x[0], x])), painted = [...last.values()], off = painted.filter(([, w, sc]) => w !== sc);
      ck(`every frame painted over those picks and back to 1 event: ${painted.length} frames the box was sized in, ${painted.filter((x) => x[2]).length} of them scrolling; the note's scroll words where the box does not scroll, or none where it does, in ${off.length}${off.length ? ` (frames ${off.map(([n, w]) => `${n} ${w ? "with" : "without"} the words`).join(", ")})` : ""}`,
        painted.some((x) => x[2]) && painted.some((x) => !x[2]) && off.length === 0 && errs.length === 0, { off: off.slice(0, 6), painted: painted.length, errs });
      await ctx.close();
      const held = await page(b, opts, q, "#news", { hold: ["calendar"], fail: { calendar: CUT } }), cal = [["Economic calendar", 0, "Loading", ""]], cut = [["Economic calendar", 0, "No calendar loaded", NO_CONN]];
      const lookHeld = () => held.p.evaluate(() => [...document.querySelectorAll("section.mp-sec")].find((e) => e.querySelector(":scope > h2 > span")?.textContent.trim() === "Economic calendar")?.querySelector(".mp-note")?.textContent.replace(/\s+/g, " ").trim() ?? null);
      const [w1] = await settle(held.p, cal, false), n1 = await lookHeld(); held.release();
      const [w2] = await settle(held.p, cut, false), n2 = await lookHeld(), say = (w) => { const x = w["Economic calendar"]?.[0]; return x ? `"${x.title}"${x.line ? ` over "${x.line}"` : ""}` : "nothing"; };
      ck(`the calendar on its way: ${say(w1)}, its note ${q2(n1)}; its read cut off with nothing on hand: ${say(w2)}, its note ${q2(n2)}: no count of events where none is known`,
        w1["Economic calendar"]?.[0]?.title === "Loading" && w2["Economic calendar"]?.[0]?.title === "No calendar loaded" && w2["Economic calendar"]?.[0]?.line === NO_CONN && !/\bevents?\b/.test(n1 ?? "") && !/\bevents?\b/.test(n2 ?? "") && held.errs.length === 0, { w1: w1["Economic calendar"], w2: w2["Economic calendar"], n1, n2, errs: held.errs });
      await held.ctx.close();
      const ern = await page(b, opts, q, "#news", { hold: ["earnings"], fail: { earnings: CUT } }), rw = [["Results calendar", 0, "Loading results dates", ""]], rc = [["Results calendar", 0, "Not read", NO_CONN]];
      const lookErn = () => ern.p.evaluate(() => document.querySelector("#ern-note")?.textContent.replace(/\s+/g, " ").trim() ?? null);
      await ern.p.waitForTimeout(800); await pick(ern.p, "Type", "earnings");
      const [r1] = await settle(ern.p, rw, false), e1 = await lookErn(); ern.release();
      const [r2] = await settle(ern.p, rc, false), e2 = await lookErn(), says = (w) => { const x = w["Results calendar"]?.[0]; return x ? `"${x.title}"${x.line ? ` over "${x.line}"` : ""}` : "nothing"; };
      // then the dates read (the stand-in's, Type set to the economic calendar and back): the count, of the companies drawn
      await ern.p.unroute("**/fakeapi?*"); await routes(ern.p); await pick(ern.p, "Type", "macro"); await ern.p.waitForTimeout(300); await pick(ern.p, "Type", "earnings");
      await ern.p.waitForFunction(() => [...document.querySelectorAll("section.mp-sec")].some((e) => e.querySelector(":scope > h2 > span")?.textContent.trim() === "Results calendar" && e.querySelector(".ev-row")), null, { timeout: 8000 }).catch(() => undefined);
      const ernRows = () => ern.p.evaluate(() => [...document.querySelectorAll("section.mp-sec")].find((e) => e.querySelector(":scope > h2 > span")?.textContent.trim() === "Results calendar")?.querySelectorAll(".ev-row").length ?? 0);
      const e3 = await lookErn(), n3 = await ernRows();
      // then asked again with its dates on hand (Type to the economic calendar and back, that read held): the count stays,
      // the dates being read (FOLLOW-2's re-check, 23 Dec 2026: a count given only while no read is on its way passed)
      let again = 0, go; const gate2 = new Promise((res) => { go = res; });
      await ern.p.route("**/fakeapi?*", async (r) => { if (new URL(r.request().url()).searchParams.get("action") !== "earnings") return r.fallback(); again++; await gate2; return r.fallback().catch(() => {}); });
      await pick(ern.p, "Type", "macro"); await ern.p.waitForTimeout(300); await pick(ern.p, "Type", "earnings");
      for (let i = 0; i < 50 && !again; i++) await ern.p.waitForTimeout(100);
      await ern.p.waitForTimeout(400);
      const e4 = await lookErn(), n4 = await ernRows(); go(); await ern.p.waitForTimeout(600);
      // and asked once more, refused with the dates on hand (the database's 500): the count stays over the rows drawn
      // (FOLLOW-2's second re-check: a count given only while no read has failed passed)
      let refused = 0;
      await ern.p.route("**/fakeapi?*", (r) => { if (new URL(r.request().url()).searchParams.get("action") !== "earnings") return r.fallback(); refused++; return DB(r).catch(() => {}); });
      await pick(ern.p, "Type", "macro"); await ern.p.waitForTimeout(300); await pick(ern.p, "Type", "earnings");
      const barSaid = () => ern.p.evaluate(() => /^The Monitor's database could not be read\. Data from /.test(document.querySelector("#netbar")?.textContent.trim() ?? ""));   // (the connection bar at the foot)
      let bar = false; for (let i = 0; i < 60 && !(refused && (bar = await barSaid())); i++) await ern.p.waitForTimeout(100);
      const e5 = await lookErn(), n5 = await ernRows();
      ck(`the results calendar on its way: ${says(r1)}, its note ${q2(e1)}; its read cut off with nothing on hand: ${says(r2)}, its note ${q2(e2)}: no count of companies where none is known, the note's source and marks as before; then read, ${n3} companies drawn: its note ${q2(e3)}; then read again (${again ? "on its way" : "not asked"}), ${n4} companies drawn: its note ${q2(e4)}; then read again and refused (${refused ? (bar ? "the connection bar: the database's words over the data on hand" : "asked, the connection bar not saying so") : "not asked"}), ${n5} companies drawn: its note ${q2(e5)}`,
        r1["Results calendar"]?.[0]?.title === "Loading results dates" && r2["Results calendar"]?.[0]?.title === "Not read" && r2["Results calendar"]?.[0]?.line === NO_CONN
        && [e1, e2].every((e) => /^Yahoo Finance · each company's day in its own market · /.test(e ?? "") && /conf\. or est\. as Yahoo marks the date/.test(e ?? "") && !/compan(y|ies) over/.test(e ?? ""))
        && n3 > 0 && (e3 ?? "").startsWith(`${n3} companies over three weeks · Yahoo Finance · each company's day in its own market · `) && /conf\. or est\. as Yahoo marks the date/.test(e3 ?? "")
        && again > 0 && n4 === n3 && (e4 ?? "").startsWith(`${n3} companies over three weeks · Yahoo Finance · `)
        && refused > 0 && bar && n5 === n3 && (e5 ?? "").startsWith(`${n3} companies over three weeks · Yahoo Finance · `) && ern.errs.length === 0, { r1: r1["Results calendar"], r2: r2["Results calendar"], e1, e2, n3, e3, again, n4, e4, refused, bar, n5, e5, errs: ern.errs });
      await ern.ctx.close();
    }
    // 12. FOLLOW-3 (24 Dec 2026; on main too): no count, nor any word that says there is none, over a read on its way or
    // failed with nothing on hand (the checks of 1, 3, 4, 6, 7 and the ERR-2's review's RESEARCH above, and results-dates
    // for a computer's RESULTS CALENDAR), and no time in a computer's UPD until a payload has landed; here (a) the alert
    // line's list, its alerts' read held and then refused (the database's 500): its head said "Last 0 alerts" over "No
    // excessive moves recorded yet." in both states (on a computer both are said once the alerts are read with none); (b) a phone's
    // yield curve tiles on MARKETS, drawn under an answered table, their reads held and refused: "no curve yet" while
    // they were on their way; (c) on a computer, the header's UPD, "When the last payload landed", where health's read
    // got no connection and then the server's error with every other read held: it said "UPD 13:58 SGT", no payload
    // having landed; (d) each count kept while its read is asked again and where that read is refused, the data on hand:
    // the refresh button pressed until each read is asked again, refused (the database's 500, the connection bar saying
    // so over the data on hand), then pressed until it is asked again, held (a count given only while no read is on its
    // way, or only while none has failed, fails here)
    // (since the fourth re-check of FOLLOW-3's review, 24 Dec 2026: the list's head with a dash for its count while the
    // alerts are on their way and where their read failed, "Last – alerts · times in SGT · …" on a computer and in the
    // classic phone layout and "Last – alerts · times in SGT" on a phone, as RESEARCH's "– of –", so that the list
    // under it does not move when they are read. As FOLLOW-3 was first written the head left the count out there with
    // no dash, and was shorter at some widths, at text AUTO with COMPACT off, as installed: in the classic layout,
    // where it is a computer's head over a list 79% of the window wide, a line shorter at 184 of the 481 widths from
    // 240 to 720 px, 844 px high, 320 and 412 px among them, where the list moved 12.1 px when the alerts came, and in
    // a phone's new layout from 240 to 284 px, where its words took two lines fewer and the list moved 22.0 px up to
    // 269 px and 5.5 px from 270 px; at 390 px it did not move in either. Below, on a computer at this size, in the
    // classic layout at 320, 390 and 412 px and in a phone's new layout at 260, 280 and 390 px: the head's height, and
    // the top of what stands under it, the same while the alerts are on their way, once refused and once read, with
    // none, or with five in a phone's new layout, which draws no alert line when none is read)
    const headAt = {};   // on a computer: the list's head on its way and refused, for the check once read
    { console.log(`\n[FOLLOW-3: the alert line's list, its read on its way and then refused, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#market", { hold: ["alerts"], fail: { alerts: DB } });
      await p.locator("#alerts .alrt").waitFor({ timeout: 8000 }); await p.waitForTimeout(600);
      const l1 = await alertList(p); release();
      for (let i = 0; i < 40 && !/unavailable/.test(await p.locator("#alerts .alrt").textContent()); i++) await p.waitForTimeout(150);
      await p.waitForTimeout(300); const l2 = await alertList(p);
      const rules = pc ? /^Last – alerts · times in SGT · stock ±5% intraday \(large companies\) or ±7% · index ±3% · σ moves from 2\.5σ · buybacks and guidance \(USD 5bn\+ companies\) · M&A \(USD 1bn\+\)$/ : /^Last – alerts · times in SGT$/;
      ck(`the alerts on their way: the list's head "${l1?.head}" over ${q2(l1?.title)}${l1?.line ? ` "${l1.line}"` : ""}; refused: "${l2?.head}" over ${q2(l2?.title)} "${l2?.line}": a dash for the count of alerts, no count, nor "No excessive moves recorded yet.", where none was read`,
        !!l1 && !!l2 && [l1, l2].every((l) => rules.test(l.head) && !/\d+ alerts/.test(l.head) && !/Last 0/.test(l.head) && l.rows === 0) && l1.title === "Loading" && l1.line === "" && l2.title === "Not read" && l2.line === DB_UNREAD && errs.length === 0, { l1, l2, errs });
      headAt.held = l1; headAt.refused = l2;
      await ctx.close(); }
    // (and on a computer, the alerts read with none: the list's head counts them, "Last 0 alerts", over "No excessive moves
    // recorded yet."; a phone draws no alert line then, so no list)
    if (pc) { console.log(`\n[FOLLOW-3: the alert line's list, its alerts read with none, ${layout}]`);
      const { ctx, p, errs } = await page(b, opts, q, "#market", { hold: [], fail: {}, also: { alerts: (r) => J(r, 200, { rows: [] }) } });
      await p.locator("#alerts .alrt").waitFor({ timeout: 8000 });
      let line = ""; for (let i = 0; i < 40 && !/no excessive moves/.test(line); i++) { line = (await p.locator("#alerts .alrt").textContent()) ?? ""; if (!/no excessive moves/.test(line)) await p.waitForTimeout(150); }
      const l = await alertList(p);
      ck(`the alerts read with none: the line "${line.replace(/\s+/g, " ").trim()}", its list's head "${l?.head}" over "${l?.line}": the count of none given once read`,
        /no excessive moves/.test(line) && !!l && /^Last 0 alerts · times in SGT · /.test(l.head) && l.title === null && l.line === "No excessive moves recorded yet." && l.rows === 0 && errs.length === 0, { line, l, errs });
      const { held: h1, refused: h2 } = headAt, tall = [h1, h2, l].map((x) => x?.hh), tops = [h1, h2, l].map((x) => x?.top);
      ck(`the fourth re-check of FOLLOW-3's review: the list's head ${tall.join(", ")} px tall on its way, refused and once read with none, the box under it at ${tops.join(", ")} px: the list does not move`,
        !!h1 && !!h2 && !!l && h1.hh > 0 && tall.every((x) => x === h1.hh) && h1.top > 0 && tops.every((x) => x === h1.top) && errs.length === 0, { h1, h2, l, errs });
      await ctx.close();
      // (and in the classic phone layout, a computer's head over a list 79% of the window wide, and in a phone's new
      // layout: in each, one page whose alerts are refused and one whose alerts are read, with none in the classic layout
      // and with five in the new one, which draws no alert line when none is read; each held first, and the page resized
      // to each width while the list is open)
      const PHONES = [["the classic phone layout (?phone=old)", "?phone=old", [320, 390, 412], { rows: [] }, / · stock ±5% intraday \(large companies\) or ±7% · /],
        ["a phone's new layout (?phone=new)", "?phone=new", [260, 280, 390], { rows: S.alerts.slice(0, 5) }, /^Last [–\d]+ alerts · times in SGT$/]];
      for (const [lay, qq, WIDE, answer, rules] of PHONES) {
        console.log(`\n[the fourth re-check of FOLLOW-3's review: the alert line's list in ${lay}, its alerts on their way, then refused or read]`);
        const PH = { viewport: { width: WIDE[0], height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, seen = {}, cerrs = [], n = answer.rows.length;
        for (const [k, how] of [["refused", DB], ["read", (r) => J(r, 200, answer)]]) {
          const { ctx: c2, p: p2, errs: e2, release } = await page(b, PH, qq, "#market", { hold: ["alerts"], fail: { alerts: how } });
          await p2.locator("#alerts .alrt").waitFor({ timeout: 8000 }); await p2.waitForTimeout(600); await p2.evaluate(() => document.fonts.ready.then(() => null));
          await p2.locator("#alerts .alrt").click(); await p2.waitForTimeout(300);
          const at = async (w) => { await p2.setViewportSize({ width: w, height: 844 }); await p2.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await p2.waitForTimeout(100); return alertOpen(p2); };
          for (const w of WIDE) (seen[w] = seen[w] ?? {})[`${k}: on its way`] = await at(w);
          release(); for (let i = 0; i < 40 && (await alertOpen(p2))?.title === "Loading"; i++) await p2.waitForTimeout(150);
          await p2.waitForTimeout(300); for (const w of WIDE) seen[w][k] = await at(w);
          cerrs.push(...e2); await c2.close(); }
        for (const w of WIDE) { const v = seen[w], all = Object.values(v), h = all[0], was = [v["refused: on its way"], v.refused, v["read: on its way"]];
          ck(`${lay} at ${w} px: the list's head ${Object.entries(v).map(([k, x]) => `${k} "${x?.head.slice(0, 22)}…" ${x?.hh} px over ${x?.rows ? `${x.rows} alerts` : q2(x?.title ?? x?.line)}`).join("; ")}: the box under it at ${all.map((x) => x?.top).join(", ")} px, so the list does not move`,
            all.length === 4 && all.every((x) => !!x && rules.test(x.head)) && h.hh > 0 && all.every((x) => x.hh === h.hh && x.top === h.top)
            && was.every((x) => x.head.startsWith("Last – alerts · times in SGT") && x.rows === 0) && v.read.head.startsWith(`Last ${n} alerts · times in SGT`) && v.read.rows === n
            && v["refused: on its way"].title === "Loading" && v["read: on its way"].title === "Loading" && v.refused.title === "Not read" && v.refused.line === DB_UNREAD
            && (n ? v.read.title === null && v.read.line === null : v.read.title === null && v.read.line === "No excessive moves recorded yet.") && cerrs.length === 0, { v, cerrs }); } } }
    if (!pc) { console.log(`\n[FOLLOW-3: MARKETS' yield curve tiles under an answered table, their reads on their way and then refused, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#market", { hold: ["curve"], fail: { curve: DB }, also: { table: (r) => J(r, 200, TABLE) } });
      const tiles = () => p.evaluate(() => [...document.querySelectorAll(".mtile.cp")].map((t) => t.querySelector(".empty")?.textContent.trim() ?? "a curve"));
      let t1 = []; for (let i = 0; i < 40 && t1.length < 2; i++) { t1 = await tiles(); if (t1.length < 2) await p.waitForTimeout(150); }
      release(); let t2 = []; for (let i = 0; i < 40 && !same(t2, [DB_UNREAD, DB_UNREAD]); i++) { await p.waitForTimeout(150); t2 = await tiles(); }
      ck(`the tiles say ${t1.map(q2).join(" and ") || "nothing"} while the curves are on their way, then ${t2.map(q2).join(" and ") || "nothing"}: no "no curve yet" before they are read`, same(t1, ["loading…", "loading…"]) && same(t2, [DB_UNREAD, DB_UNREAD]) && errs.length === 0, { t1, t2, errs });
      await ctx.close(); }
    // (FOLLOW-3's review, 24 Dec 2026: and on both layouts, their reads answered with none: "no curve yet" once read, and
    // only then. No check read the tiles in that state, and tiles that said "loading…" for good passed every check)
    { console.log(`\n[FOLLOW-3's review: MARKETS' yield curve tiles under an answered table, their reads on their way and then answered with none, ${layout}]`);
      const { ctx, p, errs, release } = await page(b, opts, q, "#market", { hold: ["curve"], fail: none(["curve"]), also: { table: (r) => J(r, 200, TABLE) } });
      // (the two curve tiles by their labels: on a computer the RATES group's chart tiles stand beside them)
      const tiles = () => p.evaluate(() => [...document.querySelectorAll(".mtile.cp")].filter((t) => /^(US TREASURY|JGB) CURVE$/.test(t.querySelector(".lbtxt")?.textContent.trim() ?? "")).map((t) => t.querySelector(".empty")?.textContent.trim() ?? "a curve"));
      const NO_CURVE = ["no curve yet", "no curve yet"];
      let t1 = []; for (let i = 0; i < 40 && t1.length < 2; i++) { t1 = await tiles(); if (t1.length < 2) await p.waitForTimeout(150); }
      release(); let t2 = []; for (let i = 0; i < 40 && !same(t2, NO_CURVE); i++) { await p.waitForTimeout(150); t2 = await tiles(); }
      await p.waitForTimeout(1000); const t3 = await tiles();
      ck(`the tiles say ${t1.map(q2).join(" and ") || "nothing"} while the curves are on their way, then ${t2.map(q2).join(" and ") || "nothing"} once they are read with none${same(t3, t2) ? "" : `, then ${t3.map(q2).join(" and ") || "nothing"}`}: "no curve yet" once read, and only then`,
        same(t1, ["loading…", "loading…"]) && same(t2, NO_CURVE) && same(t3, NO_CURVE) && errs.length === 0, { t1, t2, t3, errs });
      await ctx.close(); }
    if (pc) { console.log(`\n[FOLLOW-3: the header's UPD where no answer has landed, ${layout}]`);
      let hnow = "cut", hasks = 0; const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", async (r) => { const a = new URL(r.request().url()).searchParams.get("action");
        if (a !== "health") return new Promise(() => {});   // every other read held for the whole check
        hasks++; return (hnow === "cut" ? CUT(r) : hnow === "500" ? DB(r) : r.fallback()).catch(() => {}); });
      await p.goto(LIVE + q + "#market", { waitUntil: "domcontentloaded" });
      const hdr = () => p.evaluate(() => ({ upd: document.querySelector("#upd")?.textContent ?? null, chip: document.querySelector("#hlth")?.textContent.replace(/\s+/g, " ").trim() ?? null }));
      const until = async (f) => { let v; for (let i = 0; i < 60; i++) { v = await hdr(); if (f(v)) break; await p.waitForTimeout(100); } return v; };
      const press = async () => { const n = hasks; await p.locator("#nxt").click(); for (let i = 0; i < 80 && hasks === n; i++) await p.waitForTimeout(25); await p.waitForTimeout(400); return hasks > n; };
      const u1 = await until((v) => v.chip === "DATA ✕"); await p.waitForTimeout(800); const u1b = await hdr();
      hnow = "500"; const a2 = await press(); const u2 = await until((v) => v.chip === "DATA ✕");
      hnow = "ok"; const a3 = await press(); const u3 = await until((v) => /^UPD \d\d:\d\d SGT$/.test(v.upd ?? ""));
      ck(`health's read with no connection, every other read held: UPD ${q2(u1b.upd)} beside "${u1b.chip}"; then the server's error (${a2 ? "asked" : "not asked"}): UPD ${q2(u2.upd)} beside "${u2.chip}"; then answered (${a3 ? "asked" : "not asked"}): ${q2(u3.upd)}`,
        u1.chip === "DATA ✕" && u1b.upd === "" && a2 && u2.chip === "DATA ✕" && u2.upd === "" && a3 && /^UPD \d\d:\d\d SGT$/.test(u3.upd ?? "") && errs.length === 0, { u1, u1b, u2, u3, errs });
      await ctx.close(); }
    // (FOLLOW-3's review, 24 Dec 2026: UPD is the arrival of the newest payload in the visit, whichever request it
    // answered, and stays over a refresh where nothing lands: lib/net.ts landed(). As FOLLOW-3 was first written it was
    // set at health's answer alone, so it stayed blank beside a market table that had landed where health was refused or
    // cut from the start, and kept an older time where health was refused on a later refresh; on main it was each
    // refresh's time, whatever landed. The page's clock is set (Playwright's) and moved two minutes on before each
    // refresh, so that each refresh's answers have a minute of their own; every read but health and the table is held)
    if (pc) for (const start of ["cut", "500"]) {
      console.log(`\n[FOLLOW-3's review: the header's UPD, the newest payload's time whichever request it answered, health ${start === "cut" ? "with no connection" : "refused"} from the start, ${layout}]`);
      const T1 = Date.parse("2026-12-24T09:04:20Z"), MIN = 60e3, hm = (t) => new Date(t + 8 * 3600e3).toISOString().slice(11, 16), upd = (t) => `UPD ${hm(t)} SGT`;
      let hnow = start, tnow = "ok", hasks = 0, tables = 0;
      const { ctx, p, errs } = await fresh(b, opts); await p.clock.setFixedTime(new Date(T1));
      await p.route("**/fakeapi?*", async (r) => { const a = new URL(r.request().url()).searchParams.get("action");
        if (a === "health") { hasks++; return (hnow === "cut" ? CUT(r) : hnow === "500" ? DB(r) : r.fallback()).catch(() => {}); }
        if (a === "table") { await (tnow === "ok" ? J(r, 200, TABLE) : DB(r)).catch(() => {}); tables++; return; }
        if (tnow === "500") return DB(r).catch(() => {});   // (the refresh where every read fails)
        return new Promise(() => {}); });   // every other read held
      await p.goto(LIVE + q + "#market", { waitUntil: "domcontentloaded" });
      const hdr = () => p.evaluate(() => ({ upd: document.querySelector("#upd")?.textContent ?? null, chip: document.querySelector("#hlth")?.textContent.replace(/\s+/g, " ").trim() ?? null }));
      const until = async (f) => { let v; for (let i = 0; i < 60; i++) { v = await hdr(); if (f(v)) break; await p.waitForTimeout(100); } return v; };
      // the clock moved two minutes on: the refresh loop finds its minute over and refreshes (the button, should it not
      // within 2 s); done once health has been asked and the table answered
      const later = async (t) => { const n = hasks, d = tables; await p.clock.setFixedTime(new Date(t));
        for (let i = 0; i < 80 && hasks === n; i++) await p.waitForTimeout(25);
        if (hasks === n) await p.locator("#nxt").click();
        for (let i = 0; i < 80 && tables === d; i++) await p.waitForTimeout(50);
        await p.waitForTimeout(500); return hasks > n && tables > d; };
      const u1 = await until((v) => v.chip === "DATA ✕" && v.upd === upd(T1));
      ck(`health ${start === "cut" ? "with no connection" : "refused (the database's 500)"} from the start, the market table answered at ${hm(T1)} SGT (${tables} times), every other read held: UPD ${q2(u1.upd)} beside "${u1.chip}", the table's time`,
        tables > 0 && u1.chip === "DATA ✕" && u1.upd === upd(T1) && errs.length === 0, { u1, tables, hasks, errs });
      if (start === "500") {
        const a2 = await later(T1 + 2 * MIN), u2 = await until((v) => v.upd === upd(T1 + 2 * MIN));
        ck(`then, two minutes on, a refresh (${a2 ? "asked" : "not asked"}) with health refused again and the table answered: UPD ${q2(u2.upd)} beside "${u2.chip}", the table's new time (${hm(T1 + 2 * MIN)})`,
          a2 && u2.chip === "DATA ✕" && u2.upd === upd(T1 + 2 * MIN) && errs.length === 0, { u2, errs });
        hnow = "ok"; const a3 = await later(T1 + 4 * MIN), u3 = await until((v) => v.upd === upd(T1 + 4 * MIN) && v.chip !== "DATA ✕");
        hnow = "cut"; tnow = "500"; const a4 = await later(T1 + 6 * MIN), u4 = await until((v) => v.chip === "DATA ✕");
        ck(`then health and the table answered (${a3 ? "asked" : "not asked"}): UPD ${q2(u3.upd)} beside "${u3.chip}"; then, two minutes on, a refresh where every read fails (${a4 ? "asked" : "not asked"}; health with no connection, the table and the rest refused): UPD ${q2(u4.upd)} beside "${u4.chip}", the last payload's time kept`,
          a3 && u3.upd === upd(T1 + 4 * MIN) && u3.chip !== "DATA ✕" && a4 && u4.upd === upd(T1 + 4 * MIN) && u4.chip === "DATA ✕" && errs.length === 0, { u3, u4, errs });
      }
      await ctx.close(); }
    { // (d) the re-read: a page's reads `reads` answered (`ans` where it has them, the stand-in's otherwise), `look` read
      // once `ready` says it is drawn, then over each refused re-read and while each is asked again, held
      const reread = async (what, hash, reads, ans, look, ready) => {
        console.log(`\n[FOLLOW-3: ${what}, its count kept while read again and over a refused re-read, ${layout}]`);
        const { ctx, p, errs } = await fresh(b, opts);
        let now = "ok", asks = 0, health = 0, go; const gate = () => new Promise((res) => { go = res; }); let held = gate();
        await p.route("**/fakeapi?*", async (r) => { const a = new URL(r.request().url()).searchParams.get("action");
          if (a === "health") { health++; return r.fallback(); }
          const x = reads.includes(a) ? now : "ok"; if (reads.includes(a)) asks++;
          if (x === "hold") await held;
          return (x === "500" ? DB(r) : ans[a] ? J(r, 200, ans[a]) : r.fallback()).catch(() => {}); });
        await p.goto(LIVE + q + hash, { waitUntil: "domcontentloaded" });
        // the refresh button (on a phone in the header's menu), pressed until one of `reads` is asked again: the presses it took
        const menu = async (on) => { if (pc) return; if (await p.evaluate(() => document.querySelector("#topbar")?.classList.contains("open")) !== on) { await p.locator("#topbar button[aria-expanded]").click(); await p.waitForTimeout(250); } };
        const press = async () => { const n0 = asks; let i = 0; for (; i < 45 && asks === n0; i++) { const h = health; await menu(true); await p.locator("#nxt").click(); await menu(false); for (let j = 0; j < 80 && health === h; j++) await p.waitForTimeout(25); await p.waitForTimeout(80); } return asks > n0 ? i : 0; };
        const bar = () => p.evaluate(() => /^The Monitor's database could not be read\. Data from /.test(document.querySelector("#netbar")?.textContent.trim() ?? ""));
        let v0; for (let i = 0; i < 50; i++) { v0 = await look(p); if (ready(v0)) break; await p.waitForTimeout(150); }
        await p.waitForTimeout(400); v0 = await look(p);
        now = "500"; const a1 = await press(); let barred = false; for (let i = 0; i < 60 && !(barred = await bar()); i++) await p.waitForTimeout(100);
        await p.waitForTimeout(300); const v1 = await look(p);
        held = gate(); now = "hold"; const a2 = await press(); await p.waitForTimeout(500); const v2 = await look(p); go(); await p.waitForTimeout(500);
        const say = (v) => Object.entries(v ?? {}).map(([k, x]) => `${k} ${Array.isArray(x) ? x.map(q2).join(" / ") : q2(x)}`).join(", ");
        ck(`read: ${say(v0)}; asked again at press ${a1 || "none"} and refused (${barred ? "the connection bar: the database's words over the data on hand" : "the bar not saying so"}): ${same(v1, v0) ? "the same" : say(v1)}; asked again at press ${a2 || "none"}, on its way: ${same(v2, v0) ? "the same" : say(v2)}`,
          ready(v0) && a1 > 0 && barred && same(v1, v0) && a2 > 0 && same(v2, v0) && errs.length === 0, { v0, a1, barred, v1, a2, v2, errs });
        go(); await ctx.close(); };
      const pick_ = (h, ks) => Object.fromEntries(ks.map((k) => [k, h[k] ?? null]));
      const ALERTS = { rows: S.alerts.slice(0, 20) }, RATES_ANS = { table: TABLE, alerts: ALERTS, policy_history: NONE.policy_history, policy: NONE.policy };
      const alertHead = async (p) => (await alertList(p))?.head ?? null;
      if (pc) {
        await reread("MARKETS' chart groups and the alert line's list", "#market", ["table", "alerts"], { table: TABLE, alerts: ALERTS },
          async (p) => ({ ...pick_(await heads(p), ["EQUITIES", "RATES", "FX", "COMMODITIES"]), alerts: await alertHead(p) }),
          (v) => same(v.EQUITIES, ["1 panels · 12M"]) && same(v.RATES, ["1 panels · 12M"]) && same(v.FX, ["1 panels · 12M"]) && same(v.COMMODITIES, ["0 panels · 12M"]) && (v.alerts ?? "").startsWith(`Last ${ALERTS.rows.length} alerts · times in SGT · `));
        await reread("RATES & FX's chart panels", "#rates", ["table"], RATES_ANS, async (p) => pick_(await heads(p), ["FX CHARTS", "YIELD CHARTS"]), (v) => same(v["FX CHARTS"], ["1 panels · 12M"]) && same(v["YIELD CHARTS"], ["1 panels · 12M"]));
        await reread("EQUITIES' DRIVERS (S&P 500)", "#equities/spx", ["table"], { table: TABLE }, async (p) => pick_(await heads(p), ["DRIVERS"]), (v) => same(v.DRIVERS, ["1 of 4"]));
        await reread("WATCHLIST's MY NAMES", "#watch", ["watch_list"], { watch_syms: { symbols: S.watch.rows.slice(0, 2).map((r) => r.symbol) }, watch_list: { rows: S.watch.rows.slice(0, 2) } }, async (p) => pick_(await heads(p), ["MY NAMES"]), (v) => /^2 names · .*times in SGT$/.test(v["MY NAMES"]?.[0] ?? ""));
        await reread("RESEARCH's count and Kind pick", "#research", ["reports", "notes"], {}, async (p) => pick_(await heads(p), ["cnt", "kinds"]), (v) => /^(\d+) of \1$/.test(v.cnt ?? "") && v.cnt !== "0 of 0" && same(v.kinds, ["All", "Daily", "Weekly", "Alpha (to be added) [off]", "Deep-dive (to be added) [off]"]));
      } else {
        await reread("RATES & FX's lists and the alert line's list", "#rates", ["table", "alerts"], RATES_ANS, async (p) => ({ ...pick_(await heads(p), ["FX", "Rates"]), alerts: await alertHead(p) }),
          (v) => same(v.FX, ["1 pairs"]) && same(v.Rates, ["1 instruments"]) && v.alerts === `Last ${ALERTS.rows.length} alerts · times in SGT`);
        await reread("EQUITIES' Drivers (S&P 500)", "#equities/spx", ["table"], { table: TABLE }, async (p) => pick_(await heads(p), ["Drivers"]), (v) => same(v.Drivers, ["1 of 4"]));
        await reread("RESEARCH's count and Kind pick", "#research", ["reports", "notes"], {}, async (p) => pick_(await heads(p), ["sub", "kinds"]), (v) => /^(\d+) of \1 pieces$/.test(v.sub ?? "") && v.sub !== "0 of 0 pieces" && same(v.kinds, ["All", "Daily", "Weekly", "Alpha (to be added) [off]", "Deep-dive (to be added) [off]"]));
      } }
    // (8's pages, once answered with none: each count drawn, a count of none, FOLLOW-3; on main too, as before)
    const READ = { "EQUITIES, TOPIX": [[pc ? "DRIVERS" : "Drivers", ["0 of 4"]]], "RATES & FX": pc ? [["FX CHARTS", ["0 panels · 12M"]], ["YIELD CHARTS", ["0 panels · 12M"]]] : [["FX", ["0 pairs"]], ["Rates", ["0 instruments"]]],
      MARKETS: pc ? ["EQUITIES", "RATES", "FX", "COMMODITIES"].map((h) => [h, ["0 panels · 12M"]]) : [], WATCHLIST: pc ? [["MY NAMES", ["0 names · times in SGT"]]] : [], RESEARCH: [[pc ? "cnt" : "sub", pc ? "0 of 0" : "0 of 0 pieces"], ["kinds", KINDS_NONE]] };
    for (const [name, hash, hold, also, want] of PAGES) {
      console.log(`\n[${name}, ${layout}, its reads answered with none]`);
      const { ctx, p, errs, release } = await page(b, opts, q, hash, { hold, fail: none(hold), also });
      const w1 = want.map(([h, i]) => [h, i, "Loading", ""]), s1 = await settle(p, w1, false), g1 = name === "RESEARCH" ? await countLineH(p) : null;
      release();
      both("on its way, then answered with none", want, s1, await settle(p, want, true), errs);
      // (FOLLOW-3, 24 Dec 2026: RESEARCH's count keeps its line while both reads are on their way, "– of –", so the
      // list under it does not move when they land here (Research.tsx's countOf gives the other sizes measured, and
      // where it still moved): left out, the search row and a phone's head were shorter until then, and the list stood
      // higher, in each layout by more the larger the page's zoom (countOf gives it by size, as FOLLOW-3's review and
      // its re-check measured it, 24 Dec 2026; FOLLOW-3 said 12 to 15, and its review 8 to 20 at the sizes it measured))
      if (name === "RESEARCH") { const g2 = await countLineH(p);
        ck(`FOLLOW-3: the list stays where it stands: ${pc ? "the search row" : "the screen's head"} ${g1} px while both reads are on their way, ${g2} px once read`, g1 != null && g1 > 0 && g1 === g2 && errs.length === 0, { g1, g2, errs }); }
      if (READ[name]?.length) { const h = await heads(p);
        const say = (k) => (k === "kinds" ? (h.kinds ?? []).join(", ") : Array.isArray(h[k]) ? h[k].map(q2).join(" / ") : q2(h[k]));
        ck(`FOLLOW-3: once read, each count: ${READ[name].map(([k]) => `${k} ${say(k)}`).join("; ")}`, READ[name].every(([k, w]) => same(h[k], w)) && errs.length === 0, { h, errs }); }
      await ctx.close(); }
  }
  await b.close();
  console.log(`\n(${Math.round((Date.now() - t0) / 1000)} s)`);
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0);
})();
