// A results date as its source gives it (A's A-30, first step, 20 Nov 2026; web/src/lib/results.ts): the day in the
// company's own market and no time of day, as Yahoo Finance gives a time with the date that is the market's close, not
// the company's release time. On both layouts:
//   - a stock's KEY DATA: 7203.T's next results on Tokyo's day, NVIDIA's on New York's (the stand-in stamps 21:00 UTC,
//     16:00 in New York, already the next day in Singapore), each with its mark and the source: a Tokyo company's
//     "est. (Yahoo Finance)" whatever Yahoo marks, until JPX's own calendar is read (A-30; the reviewer's S5), a US
//     company's as Yahoo marks it;
//   - WATCHLIST: MY NAMES' Next results, RESULTS AHEAD (computer) and Results ahead under its days' bars (phone); MY
//     NAMES carries the same marks as RESULTS AHEAD (A's A-37, 21 Nov 2026): "conf." for a date Yahoo marks confirmed
//     (the stand-in AAPL, added to the list here), a dash where it gives no mark (the stand-in AVGO), "est." otherwise;
//   - a stored date more than a day old is not a next one (the checks of round 3b: RM-3): MY NAMES reads a dash for
//     it, as RESULTS AHEAD leaves the name out; one under a day old is still drawn by both;
//   - NEWS › Results calendar: every company under the bar of its own market's day, its mark where the time was, a
//     mark the source does not give as a dash, and no time of day anywhere; from a server before 20 Nov 2026, which sent a
//     missing mark as false, no "conf." at all (the reviewer's F4); each row's tooltip with the company's memberships, the
//     lists read for personal use credited after them, "· NK225 (Nikkei · personal use)", "· SP500, NDX (Nasdaq ·
//     personal use)" (W7-B2 of IDX-1c's check).
//   - FOLLOW-3 (24 Dec 2026): NEWS › Results calendar on a computer and in the classic phone layout gives its count of
//     companies only once the dates are read, a dash in its place until then ("– companies"), never "0 companies" beside
//     "Loading results dates" or "Not read", its picks' row as tall then as once read (the list under it does not move),
//     and keeps the count while the dates on hand are read again and where that read is refused.
// The expected days are worked out here with the browser's own calendar for each market, not with the page's code.
// Run from web/:  node e2e/run.cjs results-dates   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { S } = require("./standin.cjs");
const { routes } = require("./harness.cjs");
const MOCK = "http://localhost:5179/orrery-market-monitor/", STANDIN = "http://localhost:5181/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d)}`); };
const AUTO = { size: "AUTO", compact: false, v: 2 };
const DESK = { viewport: { width: 1440, height: 900 } }, PHONE = devices["iPhone 13"];
async function page(b, opts, watch) {
  const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
  await ctx.addInitScript(([pr, wl]) => { try { localStorage.setItem("om_prefs", JSON.stringify(pr)); localStorage.setItem("om_a2hs_hide", "1"); if (wl) localStorage.setItem("om_mock_watch", JSON.stringify(wl.map((symbol) => ({ symbol, name: null })))); } catch {} }, [AUTO, watch || null]);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); return { ctx, p, errs };
}
const go = async (p, base, hash, sel) => { await p.goto(base + hash, { waitUntil: "networkidle" }); if (sel) await p.waitForSelector(sel); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await p.waitForTimeout(500); };
// a day in a market's own calendar, by the browser's Intl (not the page's code): "21 Nov 2026" and its bar "Saturday 21 Nov"
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dayIn = (iso, tz) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(iso)).map((x) => [x.type, x.value])); const y = +p.year, m = +p.month, d = +p.day; return { ymd: `${y}-${m}-${d}`, date: `${d} ${MON[m - 1]} ${y}`, bar: `${WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MON[m - 1]}` }; };
const TZ = (symbol, indices = []) => (/\.T$/.test(symbol) || indices.some((i) => i === "NK225" || i === "TOPIX") ? "Asia/Tokyo" : /\.HK$/.test(symbol) || indices.includes("HSI") ? "Asia/Hong_Kong" : "America/New_York");
// the mark a date carries: a Tokyo company's est. until JPX's calendar is read (A-30), anyone else's as Yahoo marks it
const markOf = (symbol, est, indices = []) => (TZ(symbol, indices) === "Asia/Tokyo" ? true : est ?? null);
const CLOCK = /\d:\d\d/;   // a time of day, in any form
const mockAnswer = (p, action, params) => p.evaluate(async ([a, q]) => { const { mockAction } = await import("/orrery-market-monitor/src/lib/mock.ts"); return mockAction(a, q); }, [action, params]);

(async () => { const b = await chromium.launch();
  for (const [dev, opts] of [["computer 1440x900", DESK], ["phone, iPhone 13", PHONE]]) {
    const phone = dev.startsWith("phone");
    console.log(`\n[a stock's KEY DATA, ${dev}]`);
    { const { ctx, p, errs } = await page(b, opts);
      for (const [sym, city, tz, mark] of [["7203.T", "Tokyo", "Asia/Tokyo", "est. (Yahoo Finance)"], ["NVDA", "New York", "America/New_York", "est. (Yahoo Finance)"]]) {
        await go(p, MOCK, `#asset/${sym}`, "#st-results");
        const at = (await mockAnswer(p, "stock", { symbol: sym })).earningsAt, want = dayIn(at, tz), sgt = dayIn(at, "Asia/Singapore");
        const v = await p.evaluate((ph) => { const val = document.querySelector("#st-results"), tr = val.closest("tr"); return { date: val.textContent, src: document.querySelector("#st-results-src")?.textContent ?? null, row: tr.textContent, tip: ph ? null : tr.getAttribute("title"), label: tr.cells[0].textContent }; }, phone);
        ck(`${sym}: "Next results" reads ${v.date} · ${v.src}, the day in ${city} of the source's stamp ${at}${sgt.date !== want.date ? ` (in Singapore it is ${sgt.date})` : ""}; no time of day`, v.date === want.date && v.src === mark && !CLOCK.test(v.row) && /^Next results/.test(v.label), { v, want, sgt });
        if (!phone) ck(`${sym}: its tooltip names the market and why there is no time ("${(v.tip ?? "").slice(0, 70)}…")`, new RegExp(`the day in ${city}, where the company is listed`).test(v.tip ?? "") && /No time of day: the source gives a time with the date but does not say that it is the company's release time\.$/.test(v.tip ?? ""), v.tip);
        if (!phone && sym === "7203.T") ck(`7203.T: est. because a Tokyo company's date is confirmed by JPX's calendar, which the Monitor does not read yet, and what Yahoo marks ("…${(v.tip ?? "").split("; ")[1]?.split(". No time")[0]}")`, /; marked est\.: a Tokyo company's date is confirmed by JPX's results calendar \(決算発表予定日\), which the Monitor does not read yet \(Yahoo marks it confirmed\)\./.test(v.tip ?? ""), v.tip);
      }
      { const at = (await mockAnswer(p, "stock", { symbol: "NVDA" })).earningsAt;
        ck(`the stand-in stamps NVIDIA's results at 21:00 UTC (${at}): a day apart in New York and in Singapore, so the check above tells the two apart`, /T21:00:00\.000Z$/.test(at) && dayIn(at, "America/New_York").date !== dayIn(at, "Asia/Singapore").date, at); }
      ck("no page errors", errs.length === 0, errs);
      await ctx.close(); }

    console.log(`\n[WATCHLIST, ${dev}]`);
    { // the stand-in list and AAPL, whose stand-in date Yahoo marks confirmed (A-37's done-when: "I add AAPL")
      const { ctx, p, errs } = await page(b, opts, [...S.watch.start, "AAPL"]);
      await go(p, MOCK, "#watch", phone ? ".mp-sec .ev-row" : '.panel[data-k="wl-earn"] tr');
      const rows = (await mockAnswer(p, "watch_list")).rows.filter((r) => r.earningsAt);
      const short = (est) => (est === true ? "est." : est === false ? "conf." : "–");
      ck(`the stand-in list holds the three marks Yahoo can give a US company's date: AAPL confirmed (${rows.find((r) => r.symbol === "AAPL")?.earningsEst}), NVDA an estimate (${rows.find((r) => r.symbol === "NVDA")?.earningsEst}), AVGO none (${rows.find((r) => r.symbol === "AVGO")?.earningsEst})`, rows.find((r) => r.symbol === "AAPL")?.earningsEst === false && rows.find((r) => r.symbol === "NVDA")?.earningsEst === true && rows.some((r) => r.symbol === "AVGO" && r.earningsEst === null), rows.map((r) => [r.symbol, r.earningsEst]));
      const want = rows.map((r) => ({ sym: r.symbol, name: r.name, est: markOf(r.symbol, r.earningsEst), ...dayIn(r.earningsAt, TZ(r.symbol)) })).sort((a, c) => a.ymd.localeCompare(c.ymd, "en", { numeric: true }));
      if (!phone) {
        const v = await p.evaluate(() => {
          const heads = [...document.querySelectorAll("table.wlT thead th")].map((t) => t.textContent), ni = heads.indexOf("Next results");
          const my = [...document.querySelectorAll("table.wlT tbody tr")].map((tr) => ({ sym: tr.querySelector(".nm .mut")?.textContent ?? "", cell: tr.cells[ni].textContent, tip: tr.cells[ni].getAttribute("title") }));
          const pn = document.querySelector('.panel[data-k="wl-earn"]');
          return { my, headTip: document.querySelectorAll("table.wlT thead th")[ni]?.getAttribute("title") ?? "", aux: (pn.querySelector(".phead .aux .src-long") ?? pn.querySelector(".phead .aux")).textContent, ahead: [...pn.querySelectorAll("tbody tr")].map((tr) => [...tr.cells].map((c) => c.textContent)), body: pn.querySelector("table")?.textContent ?? "" };
        });
        const myOk = want.every((w) => v.my.find((m) => m.sym === w.sym)?.cell === `${w.date} ${short(w.est)}`);
        ck(`MY NAMES' Next results: each name on its own market's day with its mark (${want.map((w) => `${w.sym} ${w.date} ${short(w.est)}`).join(", ")}), no time of day; the header says whose day and why, and what the marks are`, myOk && v.my.every((m) => !CLOCK.test(m.cell)) && /the day in the company's own market/.test(v.headTip) && /does not state the release time/.test(v.headTip) && /conf\. or est\. as Yahoo marks the date/.test(v.headTip) && /a dash where no mark is held: the source gives none, or the Monitor has not read it again since 22 Nov 2026 \(an index member's is read again by its list's next weekday quote run\)/.test(v.headTip), { my: v.my, want });
        // A-37: a confirmed date and one the source does not mark no longer read alike, and MY NAMES agrees with RESULTS AHEAD
        const cellOf = (sym) => v.my.find((m) => m.sym === sym)?.cell ?? null, aheadOf = (sym) => v.ahead.find((r) => r[1] === rows.find((x) => x.symbol === sym)?.name)?.[2] ?? null;
        ck(`AAPL, which Yahoo marks confirmed: MY NAMES reads "${cellOf("AAPL")}" as RESULTS AHEAD reads "${aheadOf("AAPL")}"; AVGO, which Yahoo does not mark: "${cellOf("AVGO")}" and "${aheadOf("AVGO")}"; NVDA, an estimate: "${cellOf("NVDA")}" and "${aheadOf("NVDA")}"`, /^\d{1,2} [A-Z][a-z]{2} \d{4} conf\.$/.test(cellOf("AAPL") ?? "") && aheadOf("AAPL") === "confirmed" && /^\d{1,2} [A-Z][a-z]{2} \d{4} –$/.test(cellOf("AVGO") ?? "") && aheadOf("AVGO") === "–" && /^\d{1,2} [A-Z][a-z]{2} \d{4} est\.$/.test(cellOf("NVDA") ?? "") && aheadOf("NVDA") === "est.", { my: v.my, ahead: v.ahead });
        ck(`a name without a results date keeps one dash, no mark (${v.my.filter((m) => m.cell === "–").length} of ${v.my.length})`, v.my.filter((m) => m.cell === "–").length === v.my.length - want.length && v.my.length === S.watch.start.length + 1, v.my);
        ck(`RESULTS AHEAD: "${v.aux}"; ${v.ahead.length} names in the order of their days, each its date and its mark, no time of day`, v.aux === "my names · Yahoo Finance · dates only" && v.ahead.length === want.length && v.ahead.every((r, i) => r[0] === want[i].date && r[1] === want[i].name && r[2] === (want[i].est === true ? "est." : want[i].est === false ? "confirmed" : "–")) && want.some((w) => TZ(w.sym) === "Asia/Tokyo") && !CLOCK.test(v.body), { ahead: v.ahead, want });
      } else {
        const v = await p.evaluate(() => { const s = [...document.querySelectorAll(".mp-sec")].find((x) => x.querySelector("h2 span").textContent === "Results ahead");
          const out = []; let bar = null; for (const el of s.querySelectorAll(".ev-day, .ev-row")) { if (el.classList.contains("ev-day")) bar = el.textContent; else out.push({ bar, t: el.querySelector(".ev-t").textContent, n: el.querySelector(".ev-n").textContent }); }
          return { aux: s.querySelector("h2 .aux").textContent, rows: out, note: s.querySelector("#wl-results-note")?.textContent ?? "", text: s.textContent }; });
        ck(`Results ahead ("${v.aux}"): each name under the bar of its own market's day (${v.rows.map((r) => `${r.bar}: ${r.t} ${r.n}`).join("; ")}), conf. or est. where the time was`, v.aux === "Yahoo Finance · dates only" && v.rows.length === want.length && v.rows.every((r, i) => r.bar === want[i].bar && r.n === want[i].name && r.t === (want[i].est === true ? "est." : want[i].est === false ? "conf." : "–")) && !CLOCK.test(v.text), { v, want });
        ck(`its note: "${v.note}"`, /^Yahoo Finance · each company's day in its own market · no time of day: the source states no release time/.test(v.note), v.note);
        const markOn = (sym) => v.rows.find((r) => r.n === rows.find((x) => x.symbol === sym)?.name)?.t ?? null;
        ck(`A-37 on the phone: AAPL "${markOn("AAPL")}", AVGO "${markOn("AVGO")}", NVDA "${markOn("NVDA")}"`, markOn("AAPL") === "conf." && markOn("AVGO") === "–" && markOn("NVDA") === "est.", v.rows);
      }
      ck("no page errors", errs.length === 0, errs);
      await ctx.close(); }

    // A stored date that is past (RM-3). The server sends an index member's stored date as it is, and nothing rewrites it
    // from a list's last run on Friday to its first on Monday: a company that reported on Friday kept Friday's date under
    // "Next results", now with "conf.", for 41 hours, while RESULTS AHEAD beside it had dropped it. On the stand-in
    // server: the list's own answers with AAPL's results 30 hours ago (confirmed) and NVIDIA's 20 hours ago.
    if (!phone) {
      console.log(`\n[WATCHLIST, ${dev}, on the stand-in server: a results date more than a day old]`);
      const { ctx: c0, p: p0 } = await page(b, opts, [...S.watch.start, "AAPL"]); await go(p0, MOCK, "#watch", "table.wlT tbody tr");
      const ans = { watch_syms: await mockAnswer(p0, "watch_syms"), watch_list: await mockAnswer(p0, "watch_list"), watch_feed: await mockAnswer(p0, "watch_feed"), table: await mockAnswer(p0, "table") }; await c0.close();
      const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString(), nameOf = (sym) => ans.watch_list.rows.find((r) => r.symbol === sym)?.name;
      ans.watch_list = { ...ans.watch_list, rows: ans.watch_list.rows.map((r) => (r.symbol === "AAPL" ? { ...r, earningsAt: ago(30), earningsEst: false } : r.symbol === "NVDA" ? { ...r, earningsAt: ago(20), earningsEst: true } : r)) };
      const { ctx, p, errs } = await page(b, opts);
      await p.route("**/fakeapi?*", (r) => { const a = new URL(r.request().url()).searchParams.get("action"), now = new Date().toISOString();
        const ok = (body) => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) });
        return ok(a in ans ? ans[a] : a === "health" ? { ok: true, at: now, tick: { lastAt: now, ageMin: 1, ok: true }, daily: { lastAt: now, ok: true }, sources: [], holidays: {}, holidaysVerified: true } : { rows: [] }); });
      await go(p, STANDIN, "#watch", "table.wlT tbody tr");
      const v = await p.evaluate(() => { const heads = [...document.querySelectorAll("table.wlT thead th")].map((t) => t.textContent), ni = heads.indexOf("Next results");
        return { my: [...document.querySelectorAll("table.wlT tbody tr")].map((tr) => ({ sym: tr.querySelector(".nm .mut")?.textContent ?? "", cell: tr.cells[ni].textContent, tip: tr.cells[ni].getAttribute("title") })), ahead: [...document.querySelectorAll('.panel[data-k="wl-earn"] tbody tr')].map((tr) => tr.cells[1]?.textContent ?? "") }; });
      const aapl = v.my.find((m) => m.sym === "AAPL"), nvda = v.my.find((m) => m.sym === "NVDA"), nvDay = dayIn(ago(20), "America/New_York").date;
      ck(`AAPL's stored date is 30 hours old: MY NAMES reads "${aapl?.cell}" under Next results, with no tooltip (it read the date with "conf."), and RESULTS AHEAD does not list ${nameOf("AAPL")}`, aapl?.cell === "–" && aapl.tip === null && !v.ahead.includes(nameOf("AAPL")) && v.my.length === S.watch.start.length + 1, { aapl, ahead: v.ahead });
      ck(`NVIDIA's is 20 hours old, still within the day: MY NAMES reads "${nvda?.cell}" and RESULTS AHEAD lists ${nameOf("NVDA")}: the two agree`, nvda?.cell === `${nvDay} est.` && v.ahead.includes(nameOf("NVDA")) && errs.length === 0, { nvda, ahead: v.ahead, errs });
      await ctx.close();
    }

    // the server since 20 Nov 2026 sends Yahoo's mark as Yahoo gives it and says so; one from before sent a missing mark as
    // false, which must never read as confirmed (the reviewer's F4)
    for (const [srv, extra] of [["the server since 20 Nov 2026", { estimateAsGiven: true }], ["a server from before 20 Nov 2026", {}]]) {
    console.log(`\n[NEWS › Results calendar, ${dev}, on the stand-in server: ${srv}]`);
    { const { ctx, p, errs } = await page(b, opts);
      // the stand-in rows, and one more whose mark the source does not give
      const rows = [...S.earnings, { symbol: "US99", name: "American Stand-in Unflagged", sector: "Utilities", indices: ["SP500"], mcapUsd: 99e9, at: S.earnings.find((r) => r.symbol === "US6").at, estimate: null }];
      await routes(p);
      await p.route("**/fakeapi?*", (r) => { const a = new URL(r.request().url()).searchParams.get("action"); if (a !== "earnings") return r.fallback(); r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ rows, source: S.earningsSource, ...extra }) }); });
      await go(p, STANDIN, "#news", phone ? ".mp-sec" : ".panel");
      await p.locator(".pick", { has: p.locator('.lbl:text-is("Type")') }).first().locator("select").selectOption("earnings");
      await p.locator(".pick", { has: p.locator(`.lbl:text-is("Mkt cap")`) }).first().locator("select").selectOption("all");
      await p.waitForSelector(phone ? ".ev-row.tap" : "table.ernT tr.ecrow"); await p.waitForTimeout(500);
      const v = await p.evaluate((ph) => { const out = []; let bar = null;
        for (const el of document.querySelectorAll(ph ? ".mp-scroll .ev-day, .mp-scroll .ev-row" : "table.ernT tr.cls, table.ernT tr.ecrow")) {
          if (el.matches(ph ? ".ev-day" : "tr.cls")) { bar = el.textContent; continue; }
          out.push(ph ? { bar, sym: el.querySelector(".ev-t small").textContent, mark: el.querySelector(".ev-t").firstChild.textContent, text: el.textContent, tip: el.getAttribute("title") } : { bar, sym: el.querySelector("td.ev .mut").textContent, mark: el.cells[0].textContent, text: el.textContent, tip: el.querySelector("td.ev").getAttribute("title") });
        }
        return { rows: out, head: ph ? null : [...document.querySelectorAll("table.ernT thead th")].map((t) => t.textContent), note: document.querySelector("#ern-note")?.textContent ?? "" }; }, phone);
      // the mark each row must carry: a Tokyo company's est.; a US one's as Yahoo marks it, where the server passes it as given
      const flag = (r) => (r.estimate === true ? true : r.estimate === false && extra.estimateAsGiven ? false : null);
      const exp = (r) => { const m = markOf(r.symbol, flag(r), r.indices); return { bar: dayIn(r.at, TZ(r.symbol, r.indices)).bar, mark: m === true ? "est." : m === false ? "conf." : "–" }; };
      const bad = v.rows.filter((x) => { const r = rows.find((y) => y.symbol === x.sym); return !r || x.bar !== exp(r).bar || x.mark !== exp(r).mark || CLOCK.test(x.text); });
      const marks = (re) => v.rows.filter((x) => re.test(x.sym)).map((x) => x.mark);
      const jp = marks(/^(JP\d|\d{4}\.T)/), us = v.rows.filter((x) => /^US\d/.test(x.sym)), usApart = us.filter((x) => { const r = rows.find((y) => y.symbol === x.sym); return dayIn(r.at, "Asia/Singapore").bar !== x.bar; });
      const usFalse = rows.filter((r) => /^US\d/.test(r.symbol) && r.estimate === false).map((r) => v.rows.find((x) => x.sym === r.symbol)?.mark);
      ck(`all ${rows.length} companies, each under the bar of its own market's day with its mark (a Tokyo company's est. ×${jp.length}; a US company's as Yahoo marks it, a dash where it gives none) and no time of day`, v.rows.length === rows.length && bad.length === 0 && v.rows.find((x) => x.sym === "US99")?.mark === "–" && jp.length > 5 && jp.every((m) => m === "est."), { bad: bad.slice(0, 4), n: v.rows.length });
      if (extra.estimateAsGiven) ck(`a US company Yahoo marks confirmed reads conf. (${usFalse.length} of them)`, usFalse.length > 3 && usFalse.every((m) => m === "conf."), usFalse);
      else ck(`from a server before: a false mark is not a confirmation, so no row reads conf. (the ${usFalse.length} US companies Yahoo's false reached read "${[...new Set(usFalse)].join(", ")}")`, usFalse.length > 3 && usFalse.every((m) => m === "–") && !v.rows.some((x) => x.mark === "conf."), usFalse);
      ck(`the US companies (stamped 21:00 UTC, 16:00 in New York) sit under New York's day, not Singapore's: ${usApart.length} of ${us.length}`, us.length > 10 && usApart.length === us.length, { us: us.slice(0, 3) });
      // W7-B2 of IDX-1c's check (1 Dec 2026): a row's tooltip names the company's memberships, and the lists whose files
      // are read for personal use credit their publishers after them, as a stock's line credits the Tokyo lists (the owner's
      // decisions of 20 Nov, Nikkei's and JPX's files, and of 24 Nov 2026, Nasdaq's list): "… · NK225 (Nikkei · personal
      // use)", "… · SP500, NDX (Nasdaq · personal use)"; Wikipedia's lists none (README, "Data sources": "Each is credited
      // where it is used"). Until then the tooltip named NK225, TOPIX and NDX with no credit
      if (extra.estimateAsGiven) {
        const BY = { NK225: "Nikkei", TOPIX: "JPX", NDX: "Nasdaq" };
        const tipOf = (r) => { const who = [...new Set(r.indices.filter((i) => BY[i]).map((i) => BY[i]))]; return `${r.name} (${r.symbol}) · ${r.indices.join(", ")}${who.length ? ` (${who.join(", ")} · personal use)` : ""}`; };
        const tipBad = v.rows.filter((x) => { const r = rows.find((y) => y.symbol === x.sym); return !r || x.tip !== tipOf(r); }).map((x) => [x.sym, x.tip]);
        const kinds = ["NK225", "TOPIX", "SP500, NDX", "SP500", "HSI"].map((k) => [k, v.rows.find((x) => (rows.find((y) => y.symbol === x.sym)?.indices.join(", ")) === k)?.tip ?? null]);
        ck(`each row's tooltip names its memberships, the personal-use lists' publishers credited after them (${kinds.map(([k, t]) => `${k}: "${t?.replace(/^.*\) · /, "")}"`).join("; ")}); ${tipBad.length} of ${v.rows.length} otherwise`, tipBad.length === 0 && kinds.every(([, t]) => t !== null), { tipBad: tipBad.slice(0, 6), kinds });
      }
      ck(`the bars run in order, each day once (${[...new Set(v.rows.map((x) => x.bar))].slice(0, 4).join(", ")} …)`, new Set(v.rows.map((x) => x.bar)).size === [...v.rows.map((x) => x.bar)].filter((x, i, a) => i === 0 || a[i - 1] !== x).length, v.rows.map((x) => x.bar));
      ck(`the line under the picks: "${v.note.slice(0, 160)}…"${phone ? "" : `; the first column is "${v.head?.[0]}"`}`, /Yahoo Finance · each company's day in its own market · no time of day: the source states no release time · conf\. or est\. as Yahoo marks the date; a Tokyo company's est\. until JPX's own calendar is read/.test(v.note) && (phone || v.head?.[0] === "Date"), { note: v.note, head: v.head });
      ck("no page errors", errs.length === 0, errs);
      await ctx.close(); }
    }

    // FOLLOW-3 (24 Dec 2026; on main too): a computer's RESULTS CALENDAR, and the classic phone layout's (?phone=old),
    // which draws the same component, give the count of companies beside the picks only once the dates are read, as a
    // phone's note under the results calendar has since FOLLOW-2's review: they said "0 companies · Yahoo Finance · …"
    // beside "Loading results dates", and beside "Not read" over Yahoo Finance's 502 or over no connection. Until then a
    // dash stands in its place, "– companies", one figure wide, and with the stand-in's 43 companies the picks' row keeps
    // its height (left out, the classic layout's note was a line shorter here, at 390 px, and the list under it stood 16
    // px higher until the dates came; with a count of three figures the note is two characters longer once read, and at
    // 335 to 340 px wide the classic layout's row one line taller, as on main: FOLLOW-3's review, 24 Dec 2026). The
    // source and the marks stay. After the 502 the refused read is asked again at the next refresh and answered (the
    // count of the companies drawn, the row as tall as before); on a computer the page then goes on: asked again at the
    // refresh that moves its half-hour (the refresh button pressed until it is) and refused (the database's 500), and
    // asked again at the next refresh, on its way: the count stays, the dates on hand (a count given only while no read
    // is on its way, or only while none has failed, fails here)
    for (const [how, fail] of [["Yahoo Finance's 502", "502"], ["no connection", "cut"]]) {
      const lay = phone ? "the classic phone layout (?phone=old)" : "a computer", readBack = fail === "502", reread = !phone && readBack;
      console.log(`\n[FOLLOW-3: NEWS › Results calendar, ${lay}: its count of companies once its dates are read; held, then ${how}${reread ? ", then read, read again and refused, and asked again" : readBack ? ", then read" : ""}]`);
      const { ctx, p, errs } = await page(b, opts);
      // each read of the dates answered as `now` says when it is asked ("hold:X": held until `go`, then X; "ok": the
      // stand-in's), every ask of a phase alike (a page in development asks twice as a panel is drawn)
      let now = `hold:${fail}`, asks = 0, health = 0, go; const gate = () => new Promise((res) => { go = res; }); let held = gate();
      const J = (r, status, body) => r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(body) }).catch(() => {});
      await routes(p);
      await p.route("**/fakeapi?*", async (r) => { const a = new URL(r.request().url()).searchParams.get("action");
        if (a === "health") { health++; return r.fallback(); }
        if (a !== "earnings") return r.fallback();
        asks++; let x = now;
        if (x.startsWith("hold:")) { await held; x = x.slice(5); }
        return x === "502" ? J(r, 502, { error: "Yahoo Finance could not be read" }) : x === "500" ? J(r, 500, { error: "the Monitor's database could not be read" }) : x === "cut" ? r.abort("internetdisconnected").catch(() => {}) : r.fallback(); });
      await p.goto(STANDIN + (phone ? "?phone=old" : "") + "#news", { waitUntil: "domcontentloaded" }); await p.waitForSelector(".panel", { timeout: 8000 }); await p.waitForTimeout(600);
      // (the page and its faces loaded before the picks' row is measured: a face that lands later moves a line by a pixel)
      await p.waitForLoadState("load").catch(() => {}); await p.evaluate(() => document.fonts.ready.then(() => null));
      await p.locator('select[aria-label="Type"]').first().selectOption("earnings");
      const look = () => p.evaluate(() => { const pn = [...document.querySelectorAll(".panel")].find((e) => e.querySelector(":scope > .phead > .t")?.textContent.trim() === "RESULTS CALENDAR"), box = pn?.querySelector(".empty");
        return { note: document.querySelector("#ern-note")?.textContent.replace(/\s+/g, " ").trim() ?? null, title: box?.querySelector(":scope > b")?.textContent ?? null, line: box ? box.textContent.slice((box.querySelector(":scope > b")?.textContent ?? "").length).trim() : null, rows: pn?.querySelectorAll("table.ernT tr.ecrow").length ?? -1, bar: document.querySelector("#netbar")?.textContent.trim() ?? null,
          row: Math.round((document.querySelector(".ernchips")?.getBoundingClientRect().height ?? 0) * 10) / 10 }; });
      const until = async (f) => { let v; for (let i = 0; i < 60; i++) { v = await look(); if (f(v)) break; await p.waitForTimeout(100); } return v; };
      const words = fail === "502" ? "Yahoo Finance could not be read" : "No connection to the Monitor's server";
      const v1 = await until((v) => v.title === "Loading results dates"); go();
      const v2 = await until((v) => v.title === "Not read"); await p.waitForTimeout(800); const v2b = await look();
      const bare = (n) => /^– companies · Yahoo Finance · each company's day in its own market · no time of day: the source states no release time · conf\. or est\. as Yahoo marks the date; a Tokyo company's est\. until JPX's own calendar is read$/.test(n ?? "");
      ck(`the dates on their way: "${v1.title}", its note "${v1.note}"; then ${how} with nothing on hand: "${v2b.title}" over "${v2b.line}", its note "${v2b.note}": no count of companies where none is known, a dash in its place, the source and the marks as before`,
        v1.title === "Loading results dates" && bare(v1.note) && v2.title === "Not read" && v2b.title === "Not read" && v2b.line === words && bare(v2.note) && bare(v2b.note) && errs.length === 0, { v1, v2, v2b, errs });
      // the refresh button, pressed until the dates are asked again (each press asks health, then moves the page's tick)
      // (the number of presses it took, 0 where 45 did not)
      const press = async (n0) => { let i = 0; for (; i < 45 && asks === n0; i++) { const h = health; await p.locator("#nxt").click(); for (let j = 0; j < 80 && health === h; j++) await p.waitForTimeout(25); await p.waitForTimeout(60); } return asks > n0 ? i : 0; };
      let a1 = 0, v3b = null;
      if (readBack) {
        now = "ok"; const n0 = asks; a1 = await press(n0); await until((v) => v.rows > 0); await p.waitForTimeout(300); v3b = await look();
        ck(`the picks' row ${v1.row} px while the dates were on their way and ${v2b.row} px over "Not read", then read (${a1 ? `asked again at press ${a1}` : "not asked"}): ${v3b.rows} companies drawn, "${(v3b.note ?? "").split(" · ")[0]}", the row ${v3b.row} px: the list under it where it stood`,
          a1 > 0 && v3b.rows > 0 && v1.row > 0 && v1.row === v3b.row && v2b.row === v3b.row && (v3b.note ?? "").startsWith(`${v3b.rows} companies · `) && errs.length === 0, { v1, v2b, a1, v3b, errs });
      }
      if (reread) {
        now = "500"; const n1 = asks, a2 = await press(n1), v4 = await until((v) => /^The Monitor's database could not be read\. Data from /.test(v.bar ?? "")); await p.waitForTimeout(300); const v4b = await look();
        held = gate(); now = "hold:ok"; const n2 = asks, a3 = await press(n2); await p.waitForTimeout(500); const v5 = await look(); go(); await p.waitForTimeout(500); const v6 = await look();
        const counted = (v, n) => (v.note ?? "").startsWith(`${n} companies · Yahoo Finance · each company's day in its own market · `) && /conf\. or est\. as Yahoo marks the date/.test(v.note ?? "");
        ck(`then asked again at the next refresh (${a1 ? `asked at press ${a1}` : "not asked"}) and read, ${v3b.rows} companies drawn: its note "${v3b.note}"; asked again at the refresh that moves its half-hour (${a2 ? `asked at press ${a2}` : "not asked"}) and refused (${/^The Monitor's database could not be read\. Data from /.test(v4.bar ?? "") ? "the connection bar: the database's words over the dates on hand" : `the bar "${v4.bar}"`}), ${v4b.rows} drawn: "${v4b.note}"; asked again at the next refresh (${a3 ? `asked at press ${a3}, on its way` : "not asked"}), ${v5.rows} drawn: "${v5.note}"; then answered: "${v6.note}"`,
          a1 && v3b.rows > 0 && counted(v3b, v3b.rows) && a2 && /^The Monitor's database could not be read\. Data from /.test(v4.bar ?? "") && v4b.rows === v3b.rows && counted(v4b, v3b.rows)
          && a3 && v5.rows === v3b.rows && counted(v5, v3b.rows) && v6.rows === v3b.rows && counted(v6, v3b.rows) && errs.length === 0, { a1, v3b, a2, v4, v4b, a3, v5, v6, errs });
      }
      go(); await ctx.close();
    }
  }
  await b.close();
  console.log(fails ? `\n${fails} check(s) failed` : "\nall checks passed");
  process.exit(fails ? 1 : 0);
})();
