// ERR-1 (21 Dec 2026): a screen that has nothing to show because its read failed says which. "Not found" only where
// the server says there is no such thing (a 404; a server from before ERR-1 answered an unknown symbol 500 "no quote
// for …"), "Not read" for any other failure (no connection, the Monitor's database, its server, Yahoo Finance), with
// the answer's own words under it. Until then the stock page titled every failure "Not found", and RESEARCH's pane
// kept "Loading" over a failure and over the next piece's wait, with the earlier piece's words under it.
// Run from web/:  node e2e/run.cjs failed-titles   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright"); const { routes } = require("./harness.cjs");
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
    // while the answer is on its way: "Loading" over the symbol, as before
    { const { ctx, p, errs } = await fresh(b, opts);
      await p.route("**/fakeapi?*", async (r) => { if (new URL(r.request().url()).searchParams.get("action") !== "stock") return r.fallback(); await new Promise((res) => setTimeout(res, 3000)); return ans(500, DB_UNREAD)(r).catch(() => {}); });
      await p.goto(LIVE + q + "#asset/ZZZZQ"); await p.waitForTimeout(1500);
      const v = await box(p, sel);
      ck(`while its answer is on its way: "Loading" over "ZZZZQ" (${v.n} box: "${v.title}" over "${v.line}")`, v.n === 1 && v.title === "Loading" && v.line === "ZZZZQ" && errs.length === 0, { ...v, errs });
      await ctx.close(); }
  }
  // 2. RESEARCH: the piece open now, its read (`report` or `note`) answered each way; then another piece, its answer held
  const PANE = { desktop: '.panel[data-k="report"] .empty', phone: ".mp-doc .empty" };
  for (const [layout, opts, q] of LAYOUTS) {
    console.log(`\n[RESEARCH, ${layout}]`);
    for (const [what, answer, title, line] of [["no connection", cut, "Not read", NO_CONN], ["the database could not be read (500)", ans(500, DB_UNREAD), "Not read", DB_UNREAD], ["no such piece (404)", ans(404, "not found"), "Not found", "not found"]]) {
      const { ctx, p, errs } = await fresh(b, opts);
      let mode = "fail";
      await p.route("**/fakeapi?*", async (r) => { const a = new URL(r.request().url()).searchParams.get("action"); if (a !== "report" && a !== "note") return r.fallback();
        if (mode === "fail") return answer(r);
        await new Promise((res) => setTimeout(res, 4000)); return r.fallback().catch(() => {}); });
      await p.goto(LIVE + q + "#research", { waitUntil: "networkidle" });
      const rows = layout === "phone" ? "button.rs-row" : "table.repT tbody tr";
      await p.waitForSelector(rows); await p.waitForTimeout(400);
      // (a computer opens the newest piece at once; a phone shows the list, and a tap opens one)
      if (layout === "phone") { await p.locator(rows).nth(0).tap(); }
      const v = await settle(p, PANE[layout], title);
      ck(`a piece whose read failed, ${what}: "${title}" over "${line}" (${v.n} box: "${v.title}" over "${v.line}")`, v.n === 1 && v.title === title && v.line === line && v.steady, v);
      // another piece opened while its answer is on its way: "Loading" with no line, never the earlier piece's words
      mode = "hold";
      if (layout === "phone") { await p.locator(".mp-back").tap(); await p.waitForSelector(rows); await p.waitForTimeout(300); await p.locator(rows).nth(1).tap(); }
      else await p.locator(rows).nth(1).click();
      await p.waitForTimeout(1000);
      const w = await box(p, PANE[layout]);
      ck(`then another piece, its answer on its way: "Loading" with no line (${w.n} box: "${w.title}" over "${w.line}")`, w.n === 1 && w.title === "Loading" && w.line === "", w);
      ck("no page errors", errs.length === 0, errs);
      await ctx.close();
    }
  }
  await b.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0);
})();
