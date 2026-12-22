// ERR-1 (21 Dec 2026): a screen that has nothing to show because its read failed says which. "Not found" only where
// the server says there is no such thing (a 404; a server from before ERR-1 answered an unknown symbol 500 "no quote
// for …"), "Not read" for any other failure (no connection, the Monitor's database, its server, Yahoo Finance), with
// the answer's own words under it. Until then the stock page titled every failure "Not found", and RESEARCH's pane
// kept "Loading" over a failure and over the next piece's wait, with the earlier piece's words under it.
// Run from web/:  node e2e/run.cjs failed-titles   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright"); const { routes, S } = require("./harness.cjs");
const LIVE = "http://localhost:5181/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const NO_CONN = "No connection to the Monitor's server", DB_UNREAD = "the Monitor's database could not be read", SOURCE_UNREAD = "Yahoo Finance could not be read";
const FAULT = "the Monitor's server met an error of its own and could not answer", UNKNOWN = "no quote for ZZZZQ";
const ans = (status, error) => (r) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ error }) });
const cut = (r) => r.abort("internetdisconnected");
const LAYOUTS = [["desktop", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, "", ".panel .empty"], ["phone", { ...devices["iPhone 13"] }, "?phone=new", ".mp-card .empty"]];
// the title (the box's bold line) and the line under it, as drawn; the number of such boxes on screen
const box = (p, sel) => p.evaluate((sel) => { const all = [...document.querySelectorAll(sel)]; const e = all[0]; if (!e) return { n: 0, title: null, line: null }; const t = e.querySelector("b")?.textContent ?? ""; return { n: all.length, title: t, line: e.textContent.slice(t.length).replace(/\s+/g, " ").trim() }; }, sel);
// a failed read is asked again at the page's other answers (NET-2), so the box is read until it says what is wanted
// (or 8 s pass), and once more a second later: it must still say it
const settle = async (p, sel, want) => { let v; for (const t0 = Date.now(); Date.now() - t0 < 8000; await p.waitForTimeout(150)) { v = await box(p, sel); if (v.title === want) break; } await p.waitForTimeout(1000); const again = await box(p, sel); return { ...again, steady: again.title === v.title && again.line === v.line }; };
// every frame drawn: what is on screen (`sel`: on a computer RESEARCH's selected row or the stock panel's title; on a
// phone the piece or symbol its screen is drawn for, never the address, which changes a task before the screen does) and
// the box's title and line
const record = (p, boxSel) => p.evaluate((boxSel) => { window.__frames = []; const tick = () => { const e = document.querySelector(boxSel), t = e?.querySelector("b")?.textContent ?? null;
  window.__frames.push({ sel: (document.querySelector("table.repT tr.sel")?.textContent ?? document.querySelector(".panel .phead .t")?.textContent ?? document.querySelector("[data-piece]")?.getAttribute("data-piece") ?? document.querySelector(".mp[data-symbol]")?.getAttribute("data-symbol") ?? "").replace(/\s+/g, " ").trim(), title: t, line: e ? e.textContent.slice((t ?? "").length).replace(/\s+/g, " ").trim() : null });
  if (window.__frames.length < 600) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, boxSel);
const FAILED = new Set(["Not read", "Not found"]);
const fresh = async (b, opts) => {
  const ctx = await b.newContext(opts);
  await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); } catch {} });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); await routes(p);
  return { ctx, p, errs };
};
(async () => { const b = await chromium.launch();
  // 1. the stock page, #asset/ZZZZQ, its one read (`stock`) answered each way
  const CASES = [["no connection", cut, "Not read", NO_CONN], ["the database could not be read (500)", ans(500, DB_UNREAD), "Not read", DB_UNREAD], ["Yahoo Finance could not be read (502)", ans(502, SOURCE_UNREAD), "Not read", SOURCE_UNREAD],
    ["the server's own fault (500)", ans(500, FAULT), "Not read", FAULT], ["an unknown symbol (404)", ans(404, UNKNOWN), "Not found", UNKNOWN], ["an unknown symbol, a server from before ERR-1 (500)", ans(500, UNKNOWN), "Not found", UNKNOWN]];
  for (const [layout, opts, q, sel] of LAYOUTS) {
    console.log(`\n[the stock page, ${layout}]`);
    for (const [what, answer, title, line] of CASES) {
      const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", (r) => (new URL(r.request().url()).searchParams.get("action") === "stock" ? answer(r) : r.fallback()));
      await p.goto(LIVE + q + "#asset/ZZZZQ", { waitUntil: "networkidle" });
      const v = await settle(p, sel, title);
      ck(`${what}: "${title}" over "${line}" (${v.n} box: "${v.title}" over "${v.line}")`, v.n === 1 && v.title === title && v.line === line && v.steady && errs.length === 0, { ...v, errs });
      await ctx.close();
    }
    // the page of a server from before the stock page (its `stock` unknown): its own read, `asset`, fails
    for (const [what, answer, title, line] of [["no connection", cut, "Not read", NO_CONN], ["an unknown symbol (500)", ans(500, UNKNOWN), "Not found", UNKNOWN]]) {
      const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", (r) => { const a = new URL(r.request().url()).searchParams.get("action"); return a === "stock" ? ans(400, "unknown action")(r) : a === "asset" ? answer(r) : r.fallback(); });
      await p.goto(LIVE + q + "#asset/ZZZZQ", { waitUntil: "networkidle" });
      const v = await settle(p, sel, title);
      ck(`the page of a server from before it, its read ${what}: "${title}" over "${line}" (${v.n} box: "${v.title}" over "${v.line}")`, v.n === 1 && v.title === title && v.line === line && v.steady && errs.length === 0, { ...v, errs });
      await ctx.close();
    }
    // another symbol opened after a failure, its answer on its way: every frame drawn under its name says "Loading", never
    // the last symbol's failure (ERR-1's review: one frame titled it so)
    { const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", async (r) => { const u = new URL(r.request().url()).searchParams; if (u.get("action") !== "stock") return r.fallback();
        if (u.get("symbol") === "ZZZZQ") return ans(404, UNKNOWN)(r); await new Promise((res) => setTimeout(res, 4000)); return ans(500, DB_UNREAD)(r).catch(() => {}); });
      await p.goto(LIVE + q + "#asset/ZZZZQ", { waitUntil: "networkidle" });
      const v = await settle(p, sel, "Not found");
      await record(p, sel); await p.evaluate(() => { location.hash = "#asset/AAPL"; }); await p.waitForTimeout(1000);
      const w = await box(p, sel), frames = await p.evaluate(() => window.__frames), now = frames[frames.length - 1]?.sel, own = frames.filter((f) => f.sel === now), stale = own.filter((f) => FAILED.has(f.title));
      ck(`a failure ("${v.title}" over "${v.line}"), then another symbol, its answer on its way: "Loading" over "AAPL" (${w.n} box: "${w.title}" over "${w.line}"), in each of its ${own.length} frames drawn (${stale.length} with the last symbol's failure: ${JSON.stringify(stale.slice(0, 2))})`,
        v.title === "Not found" && w.n === 1 && w.title === "Loading" && w.line === "AAPL" && /AAPL/.test(now ?? "") && own.length > 0 && stale.length === 0 && errs.length === 0, { v, w, now, stale: stale.slice(0, 3), errs });
      await ctx.close(); }
    // while the answer is on its way: "Loading" over the symbol, as before
    { const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", async (r) => { if (new URL(r.request().url()).searchParams.get("action") !== "stock") return r.fallback(); await new Promise((res) => setTimeout(res, 3000)); return ans(500, DB_UNREAD)(r).catch(() => {}); });
      await p.goto(LIVE + q + "#asset/ZZZZQ"); await p.waitForTimeout(1500);
      const v = await box(p, sel);
      ck(`while its answer is on its way: "Loading" over "ZZZZQ" (${v.n} box: "${v.title}" over "${v.line}")`, v.n === 1 && v.title === "Loading" && v.line === "ZZZZQ" && errs.length === 0, { ...v, errs });
      await ctx.close(); }
  }
  // 2. RESEARCH: the piece open now, its read (`report` or `note`) answered each way; then another piece, read only for
  // itself. (The server answers a note it does not hold 200 {note: null}; only a report it does not hold is a 404.) The
  // pieces are opened by their address, as a link from elsewhere opens them, on a computer and on a phone alike
  const PANE = { desktop: '.panel[data-k="report"] .empty', phone: ".mp-doc .empty" };
  const NOTE = (k) => `#research/note:${S.notes[k].d}`, REPORT = (id) => `#research/report:${id}`;
  // [what, first piece, its read's answer, title, line, then: the next piece, how its read is answered ("hold" or an
  // answer), its title and line while or once answered]
  const PIECES = [
    ["a note, no connection", NOTE(0), "note", cut, "Not read", NO_CONN, NOTE(1), "note", "hold", "Loading", ""],
    ["a note, the database could not be read (500)", NOTE(0), "note", ans(500, DB_UNREAD), "Not read", DB_UNREAD, NOTE(1), "note", "hold", "Loading", ""],
    ["a report, no such report (404)", REPORT(1), "report", ans(404, "not found"), "Not found", "not found", NOTE(1), "note", cut, "Not read", NO_CONN],
    ["a report, the database could not be read (500)", REPORT(1), "report", ans(500, DB_UNREAD), "Not read", DB_UNREAD, REPORT(2), "report", "hold", "Loading", ""],
    ["a note, no connection, then a report", NOTE(0), "note", cut, "Not read", NO_CONN, REPORT(2), "report", ans(404, "not found"), "Not found", "not found"],
  ];
  for (const [layout, opts, q] of LAYOUTS) {
    console.log(`\n[RESEARCH, ${layout}]`);
    for (const [what, first, a1, answer1, title1, line1, next, a2, answer2, title2, line2] of PIECES) {
      const { ctx, p, errs } = await fresh(b, opts);
      let step = 1;
      await p.route("**/fakeapi?*", async (r) => { const a = new URL(r.request().url()).searchParams.get("action");
        if (step === 1 && a === a1) return answer1(r);
        if (step === 2 && a === a2) { if (answer2 !== "hold") return answer2(r); await new Promise((res) => setTimeout(res, 4000)); return r.fallback().catch(() => {}); }
        return r.fallback(); });
      await p.goto(LIVE + q + first, { waitUntil: "networkidle" });
      const v = await settle(p, PANE[layout], title1);
      ck(`${what}: "${title1}" over "${line1}" (${v.n} box: "${v.title}" over "${v.line}")`, v.n === 1 && v.title === title1 && v.line === line1 && v.steady, v);
      // the next piece: every frame drawn from its opening shows its own state, never the last piece's failure (ERR-1's
      // review: one frame titled it with the last one's failure, over the last one's words)
      step = 2;
      await record(p, PANE[layout]);
      await p.evaluate((h) => { location.hash = h; }, next);
      const w = answer2 === "hold" ? (await p.waitForTimeout(1000), { ...(await box(p, PANE[layout])), steady: true }) : await settle(p, PANE[layout], title2);
      const frames = await p.evaluate(() => window.__frames), now = frames[frames.length - 1]?.sel, own = frames.filter((f) => f.sel === now), stale = own.filter((f) => f.title != null && (f.title !== title2 || f.line !== line2) && f.title !== "Loading");
      ck(`then ${a2 === "note" ? "a note" : "a report"}, ${answer2 === "hold" ? "its answer on its way" : "read for itself"}: "${title2}" over "${line2 || "no line"}" (${w.n} box: "${w.title}" over "${w.line}"), in each of its ${own.length} frames drawn (${stale.length} with the last piece's state: ${JSON.stringify(stale.slice(0, 2))})`,
        w.n === 1 && w.title === title2 && w.line === line2 && w.steady && own.length > 0 && stale.length === 0, { w, stale: stale.slice(0, 3) });
      ck("no page errors", errs.length === 0, errs);
      await ctx.close();
    }
  }
  // 3. FAIL-1 (22 Dec 2026): a part whose read of Yahoo Finance failed says so, in DB-R2a's words with Yahoo Finance named
  // (lib/stock.ts YAHOO_NOT_READ_TIP), never drawn as none: the stock page's own history (`unread` "history": BIG MOVES
  // "Big moves not read", never "No big moves", and a line under PERFORMANCE), a benchmark's ("bench": a line under
  // PERFORMANCE) and Yahoo's short interest ("interest": SHORT INTEREST "Short data not read", and on a computer KEY DATA's
  // Short interest "not read" with its tooltip; beside a FINRA share, a line under it), and a watchlist row whose quote
  // was not read (its last "not read", with its tooltip, where a symbol Yahoo does not know has a dash). Each answer
  // without its `unread` draws what it drew before. Until FAIL-1 the server answered such a page as one with no history
  // and no short data, and such a row as a symbol Yahoo does not know; a page of before draws the new answers as it drew
  // those (measured on main c215967: "No big moves", "No short data", "–")
  const Y = (what) => `${what} could not be read from Yahoo Finance; it is read again at the page's next update.`;
  const STOCK = { symbol: "AAPL", name: "Apple Inc. (stand-in)", exchange: "NasdaqGS", currency: "USD", quoteType: "EQUITY", sector: "Information Technology", industry: null, indices: ["SP500"], price: 230, prevClose: 228, pct: 0.88, asOf: new Date().toISOString(), open: 228, high: 231, low: 227, volume: 1e7, mcap: 3.5e12,
    benchmarks: [{ symbol: "^GSPC", name: "S&P 500", note: null }], perf: [{ h: "1D", from: null, base: 228, stock: 0.88, bench: [null], rel: [null] }, { h: "1M", from: null, base: null, stock: null, bench: [null], rel: [null] }, { h: "12M", from: null, base: null, stock: null, bench: [null], rel: [null] }],
    range: { hi: null, hiDate: null, lo: null, loDate: null, fromHi: null, fromLo: null, pos: null }, vol: { m1: null, m3: null, m12: null }, beta: [{ beta: null, corr: null, days: 0 }], drawdown: { pct: null, from: null, to: null },
    turnover: { d20: { shares: null, value: null }, d60: { shares: null, value: null } }, shares: { outstanding: null, diluted: null, dilutedNote: null, treasury: null, float: null, asOf: null, source: null }, short: null,
    moves: { eligible: true, rule: "swings", sizes: { day: 10, large: 15, small: 10 }, rows: [] }, earningsAt: null, earningsEst: null, val: { pe: null, peGuide: null, pb: null, yield: null, yieldGuide: null, basis: null }, fin: null, finNote: "Statements are not read for this stand-in." };
  const QUOTE_ROW = (symbol, name, unread) => ({ symbol, name, kind: "–", sector: null, ccy: null, last: null, asOf: null, asOfKind: null, source: null, pct1d: null, pct1w: null, pct1m: null, pct3m: null, pct12m: null, chg1d: null, chg1w: null, chg1m: null, chg3m: null, chg12m: null, vs200chg: null, vs50: null, vs200: null, pos52: null, mcap: null, earningsAt: null, earningsEst: null, isYield: false, decimals: null, ...(unread ? { unread: true } : {}) });
  const WL = (unread) => [{ symbol: "AAPL", name: "Apple Inc.", kind: "Equity", sector: "Information Technology", ccy: "USD", last: 230, asOf: new Date().toISOString(), asOfKind: "print", source: "Yahoo Finance", pct1d: 0.88, pct1w: null, pct1m: null, pct3m: null, pct12m: null, vs50: null, vs200: null, pos52: null, mcap: 3.5e12, earningsAt: null, earningsEst: null, isYield: false }, QUOTE_ROW("SHOP", "Shopify (as watched)", unread), QUOTE_ROW("ZZZQ", "ZZZQ", false)];
  const okJson = (r, x) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(x) });
  // what the stock page draws of these parts, by layout: BIG MOVES' box, the lines under PERFORMANCE, SHORT INTEREST's
  // box and (on a computer) KEY DATA's Short interest line with its tooltip
  const stockParts = (p, phone) => p.evaluate((phone) => {
    const boxOf = (e) => { if (!e) return null; const t = e.querySelector("b")?.textContent ?? ""; return { title: t, line: e.textContent.slice(t.length).replace(/\s+/g, " ").trim() }; };
    const moves = phone ? document.querySelector("#st-moves .empty") : document.querySelector(".panel[data-k='st-moves'] .empty");
    const short = phone ? document.querySelector("#st-short .empty") : document.querySelector(".panel[data-k='st-short'] .empty");
    const keyRow = phone ? null : [...document.querySelectorAll(".panel[data-k='st-key'] tr")].find((r) => /^Short interest/.test(r.textContent.trim()));
    return { moves: boxOf(moves), perf: document.querySelector("#st-perf-unread")?.textContent ?? null, bench: document.querySelector("#st-bench-unread")?.textContent ?? null, short: boxOf(short),
      key: keyRow ? { value: keyRow.querySelectorAll("td")[1]?.textContent ?? null, title: keyRow.getAttribute("title") } : null, movesAux: phone ? null : document.querySelector(".panel[data-k='st-moves'] .phead")?.textContent.replace(/\s+/g, " ") ?? null };
  }, phone);
  const lastOfRow = (p, phone, sym) => p.evaluate(([phone, sym]) => {
    if (phone) { const r = [...document.querySelectorAll(".mp-row")].find((x) => x.querySelector(".mp-st")?.textContent.includes(sym)); const c = r?.querySelector(".mp-px"); return c ? { text: c.textContent, title: c.querySelector("[title]")?.getAttribute("title") ?? null } : null; }
    const r = [...document.querySelectorAll("table.wlT tbody tr")].find((x) => x.querySelector(".nm .mut")?.textContent === sym); const c = r?.querySelectorAll("td")[3];
    return c ? { text: c.textContent, title: c.querySelector("[title]")?.getAttribute("title") ?? null } : null;
  }, [phone, sym]);
  for (const [layout, opts, q] of LAYOUTS) {
    console.log(`\n[FAIL-1: parts read from Yahoo Finance not read, ${layout}]`);
    const phone = layout === "phone", seen = {};
    for (const unread of [["history", "bench", "interest"], null]) {
      const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", (r) => (new URL(r.request().url()).searchParams.get("action") === "stock" ? okJson(r, { ...STOCK, ...(unread ? { unread } : {}) }) : r.fallback()));
      await p.goto(LIVE + q + "#asset/AAPL", { waitUntil: "networkidle" });
      await p.waitForSelector(phone ? "#st-short .empty" : ".panel[data-k='st-short'] .empty", { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(500);
      seen[unread ? "un" : "read"] = { ...(await stockParts(p, phone)), errs };
      await ctx.close();
    }
    // beside a FINRA share (SW1-7's review): the share, and under it a line where Yahoo's short interest was not read
    const finra = {};
    for (const unread of [["interest"], null]) {
      const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", (r) => (new URL(r.request().url()).searchParams.get("action") === "stock" ? okJson(r, { ...STOCK, short: { kind: "finra", d: "2026-12-10", ratio: 0.45 }, ...(unread ? { unread } : {}) }) : r.fallback()));
      await p.goto(LIVE + q + "#asset/AAPL", { waitUntil: "networkidle" });
      await p.waitForSelector("#st-short", { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(500);
      finra[unread ? "un" : "read"] = { ...(await p.evaluate(() => ({ share: document.querySelector("#st-short")?.textContent.replace(/\s+/g, " ").trim() ?? null, line: document.querySelector("#st-short-unread")?.textContent ?? null }))), errs };
      await ctx.close();
    }
    const u = seen.un, r = seen.read;
    ck(`SW1-1: the stock's history and a benchmark's not read: BIG MOVES "Big moves not read" over "${Y("The price history")}" (${JSON.stringify(u.moves)}${phone ? "" : `; its head "${u.movesAux}"`}), never "No big moves", and under PERFORMANCE "${u.perf}" and "${u.bench}"; read, "No big moves" as before and no such line (${JSON.stringify(r.moves)}, ${r.perf}, ${r.bench})`,
      u.moves?.title === "Big moves not read" && u.moves.line === Y("The price history") && u.perf === Y("The price history") && u.bench === Y("A benchmark's price history") && (phone || /not read/.test(u.movesAux ?? "")) && r.moves?.title === "No big moves" && r.perf === null && r.bench === null && u.errs.length === 0 && r.errs.length === 0, { u, r });
    ck(`SW1-7: Yahoo's short interest not read: SHORT INTEREST "Short data not read" over "${Y("The short data")}" (${JSON.stringify(u.short)})${phone ? "" : `, KEY DATA's Short interest "${u.key?.value}" titled "${u.key?.title}"`}, never "No short data"; read, "No short data" as before (${JSON.stringify(r.short)}); beside a FINRA share, under it "${finra.un.line}", never the share alone (${finra.un.share}), and read, the share alone as before (${finra.read.line})`,
      u.short?.title === "Short data not read" && u.short.line === Y("The short data") && (phone || (u.key?.value === "not read" && u.key.title === Y("Its short data"))) && r.short?.title === "No short data" && (phone || r.key?.value === "–")
        && /45%/.test(finra.un.share ?? "") && finra.un.line === Y("The short interest") && /45%/.test(finra.read.share ?? "") && finra.read.line === null && finra.un.errs.length === 0 && finra.read.errs.length === 0, { u: [u.short, u.key], r: [r.short, r.key], finra });
    // each part by its own flag (FAIL-1's review: every flag came in one answer, and a page that drew BIG MOVES or a line
    // under PERFORMANCE by another part's flag passed): one flag at a time, its own lines and no other's
    const one = {};
    for (const flag of ["history", "bench", "interest"]) {
      const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", (r) => (new URL(r.request().url()).searchParams.get("action") === "stock" ? okJson(r, { ...STOCK, unread: [flag] }) : r.fallback()));
      await p.goto(LIVE + q + "#asset/AAPL", { waitUntil: "networkidle" });
      await p.waitForSelector(phone ? "#st-short .empty" : ".panel[data-k='st-short'] .empty", { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(500);
      const v = await stockParts(p, phone);
      one[flag] = { moves: v.moves?.title ?? null, perf: v.perf != null, bench: v.bench != null, short: v.short?.title ?? null, errs: errs.length };
      await ctx.close();
    }
    const want = { history: ["Big moves not read", true, false, "No short data"], bench: ["No big moves", false, true, "No short data"], interest: ["No big moves", false, false, "Short data not read"] };
    ck(`each flag draws its own part alone: ${Object.entries(one).map(([k, v]) => `"${k}": BIG MOVES "${v.moves}", PERFORMANCE's history line ${v.perf ? "drawn" : "none"}, its benchmark line ${v.bench ? "drawn" : "none"}, SHORT INTEREST "${v.short}"`).join("; ")}`,
      Object.entries(want).every(([k, [m, pf, bn, sh]]) => one[k] && one[k].moves === m && one[k].perf === pf && one[k].bench === bn && one[k].short === sh && one[k].errs === 0), one);
    const rows = {};
    for (const unread of [true, false]) {
      const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", (r) => { const a = new URL(r.request().url()).searchParams.get("action");
        return a === "watch_syms" ? okJson(r, { symbols: ["AAPL", "SHOP", "ZZZQ"] }) : a === "watch_list" ? okJson(r, { rows: WL(unread) }) : a === "watch_feed" ? okJson(r, { alerts: [], news: [], research: [] }) : r.fallback(); });
      await p.goto(LIVE + q + "#watch", { waitUntil: "networkidle" });
      await p.waitForSelector(phone ? ".mp-row .mp-px" : "table.wlT tbody tr", { timeout: 10000 }).catch(() => {}); await p.waitForTimeout(500);
      rows[unread ? "un" : "read"] = { shop: await lastOfRow(p, phone, "SHOP"), zzzq: await lastOfRow(p, phone, "ZZZQ"), aapl: await lastOfRow(p, phone, "AAPL"), errs };
      await ctx.close();
    }
    ck(`SW1-4: a watchlist row whose quote was not read: its last "${rows.un.shop?.text}" titled "${rows.un.shop?.title}", where a symbol Yahoo does not know has "${rows.un.zzzq?.text}" and a name read its figure (${rows.un.aapl?.text}); the row's answer without \`unread\`, "${rows.read.shop?.text}" as before`,
      rows.un.shop?.text === "not read" && rows.un.shop.title === Y("Its quote") && rows.un.zzzq?.text === "–" && /^230/.test(rows.un.aapl?.text ?? "") && rows.read.shop?.text === "–" && rows.un.errs.length === 0 && rows.read.errs.length === 0, rows);
  }
  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0);
})();
