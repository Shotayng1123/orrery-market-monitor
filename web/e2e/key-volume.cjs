// KEY DATA's average daily volume (60d) is the order ticket's figure by the ticket's rule (A7, 8 Dec 2026: PM A's
// ruling on the ledger's P24-I3, where the local copy's KEY DATA said 20.0m for 7203.T and the ticket 25.0m). The 60
// sessions of the name's exchange before the session an order sent now first works in (X-3: lib/pf/adtv.ts adtvOf);
// a session with no volume counts 0, one missing from the feed is left out and counted, the feed's newest bar is not
// counted yet, 20 to 59 sessions give their mean with the count and under 20 there is none. The "Volume today · % of"
// line and the short interest's days of volume divide by that figure; the value (60d) is over the same sessions; the
// 20-day lines and a name listed elsewhere keep the old rule. The words say which: on a computer the row's tooltip, on
// a phone's screen (no tooltip) a card a tap on the label opens, which adds no line and moves no row.
// On the local copy (5179), at set clocks (`om_mock_now`): the page and the ticket of the stand-in preview account
// (`om_paper` = "preview") read the same stand-in bars (lib/mockBars.ts): 7203.T 25.0m a session; 9997.T 8.0m with three
// sessions of none; AAPL 52.0m with three sessions missing; 9998.T listed 45 sessions ago at 2.4m; 9999.T 12 sessions ago.
// Each figure and count is worked out by hand beside its case. And a stand-in server of before A7 (5181), with no rule.
//   [1] a computer, 1440x900: for each case KEY DATA's figure is the ticket's (A's four cases and the now check), its
//       words say the count, the last counted, after a close the session not counted yet in the ticket's words (under
//       20 sessions too); Volume today's per cent and the short interest's days divide by it; the value (60d) over the
//       same sessions; the 20-day lines' words the old rule's; no tap card on a computer
//   [2] the phone layout (iPhone 13, iPhone SE) and the classic one on a phone: the same figure and Volume today's per
//       cent of it; a tap on the label opens the card with the words, inside the screen; the label's tap target adds
//       no line and moves no row, in this machine's fonts, in DejaVu Sans and with every letter 0.5 px wider
//   [3] a server of before A7 (no rule in its answer): the figure as sent, the old rule's words, nothing broken
// Run from web/:  node e2e/run.cjs key-volume   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { routes } = require("./harness.cjs");
const { keepFaces } = require("./faces.cjs");   // the page's faces from Google once per process, not once per fresh context (CI-4)
const MOCK = "http://localhost:5179/orrery-market-monitor/", STANDIN = "http://localhost:5181/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2000)}`); };
const ID = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const DEJAVU = '*{font-family:"DejaVu Sans"!important}', WIDER = "*{letter-spacing:0.5px!important}";
const TOKYO_OPEN = "2026-11-24T01:30:00Z";    // Tue 24 Nov 2026, 10:30 JST: Tokyo in session; Mon 23 Nov 20:30 in New York, after its close
const TOKYO_AFTER = "2026-11-24T07:00:00Z";   // Tue 24 Nov, 16:00 JST: after Tokyo's close
const NY_OPEN = "2026-11-24T15:00:00Z";       // Tue 24 Nov, 10:00 ET: New York in session
const SRC = "Yahoo Finance daily bars, unofficial";
const NONE0 = "a session with no volume counts 0";
const OLD = "Average daily volume of the 60 most recent days with a trade before the latest bar; a day with no trade is skipped";
const OLD_VALUE = "Average daily value traded over the same 60 days: each day's volume times its close";
const D20 = "Average daily volume of the 20 most recent days with a trade before the latest bar; a day with no trade is skipped";
const D20_VALUE = "Average daily value traded over the same 20 days: each day's volume times its close";
const VALUE = "Average daily value traded over the same sessions: each session's volume times its close";
// By hand. Tokyo's 60 sessions before Tue 24 Nov end on Fri 20 Nov (Mon 23 is a holiday); in session the feed's newest
// bar is the day in progress, so all 60 count. After Tokyo's close on Tue 24 an order works first on Wed 25: its 60 end
// on Tue 24, still the feed's newest bar: 59 of 60, the last counted Fri 20 (the old rule dropped Tue 24 and took the 60
// before). New York at 20:30 ET on Mon 23 has closed: Tuesday's 60 end on Mon 23, the feed's newest bar: not counted
// yet, and three missing: 56 of 60. At 10:00 ET on Tue 24 Monday's bar counts: 57 of 60.
// [symbol, clock, figure, KEY DATA's text, the ticket's line up to its source, KEY DATA's words, why]
const CASES = [
  ["7203.T", TOKYO_OPEN, 25e6, "25.0m", "avg daily volume (60d) 25.0m sh · 60 sessions to 20 Nov 2026", `Average daily volume of the exchange's 60 sessions to 20 Nov 2026; ${NONE0}`, "now: in session, a trade on each of the 60 (the local copy's KEY DATA said 20.0m)"],
  ["7203.T", TOKYO_AFTER, 25e6, "25.0m", "avg daily volume (60d) 25.0m sh · 59 of 60 sessions to 24 Nov 2026 · 24 Nov not counted yet (the feed's newest bar)", `Average daily volume of 59 of the exchange's 60 sessions to 24 Nov 2026, the last counted 20 Nov; 24 Nov not counted yet (the feed's newest bar); ${NONE0}`, "A's case 3: after a close, 59 of 60, provisional"],
  ["9997.T", TOKYO_OPEN, 7.6e6, "7.6m", "avg daily volume (60d) 7.60m sh · 60 sessions to 20 Nov 2026 · 3 with no volume", "Average daily volume of the exchange's 60 sessions to 20 Nov 2026; 3 with no volume, each counted 0", "A's case 1: three sessions of none count 0, 57 x 8.0m / 60 (the old rule skipped them: 8.0m)"],
  ["AAPL", NY_OPEN, 52e6, "52.0m", "avg daily volume (60d) 52.0m sh · 57 of 60 sessions to 23 Nov 2026 · 3 not in the feed", `Average daily volume of 57 of the exchange's 60 sessions to 23 Nov 2026; 3 not in the feed; ${NONE0}`, "A's case 2: three sessions missing from the feed, left out and counted"],
  ["AAPL", TOKYO_OPEN, 52e6, "52.0m", "avg daily volume (60d) 52.0m sh · 56 of 60 sessions to 23 Nov 2026 · 3 not in the feed · 23 Nov not counted yet (the feed's newest bar)", `Average daily volume of 56 of the exchange's 60 sessions to 23 Nov 2026, the last counted 20 Nov; 23 Nov not counted yet (the feed's newest bar); 3 not in the feed; ${NONE0}`, "cases 2 and 3 together: New York after its close"],
  ["9998.T", TOKYO_OPEN, 2.4e6, "2.4m", "avg daily volume (60d) 2.40m sh · 45 of 60 sessions to 20 Nov 2026 · 15 not in the feed", `Average daily volume of 45 of the exchange's 60 sessions to 20 Nov 2026; 15 not in the feed; ${NONE0}`, "A's case 4: listed 45 sessions ago, the mean of 45 of 60 (the old rule gave none under 60)"],
  ["9999.T", TOKYO_OPEN, null, "–", "No avg daily volume (60d): fewer than 20 sessions · 12 of 60 sessions to 20 Nov 2026 · 48 not in the feed", "Fewer than 20 sessions, so no average: 12 of the exchange's 60 to 20 Nov 2026 counted; 48 not in the feed", "under 20 sessions: none on either"],
  // after Tokyo's close the window ends on Tue 24, still the feed's newest bar: 11 counted, 24 Nov not counted yet, 48
  // not in the feed (the C check of A7-W1 and B1: KEY DATA said "11 of the exchange's 60 to 24 Nov 2026 are in the feed")
  ["9999.T", TOKYO_AFTER, null, "–", "No avg daily volume (60d): fewer than 20 sessions · 11 of 60 sessions to 24 Nov 2026 · 48 not in the feed · 24 Nov not counted yet (the feed's newest bar)", "Fewer than 20 sessions, so no average: 11 of the exchange's 60 to 24 Nov 2026 counted, the last 20 Nov; 24 Nov not counted yet (the feed's newest bar); 48 not in the feed", "under 20 sessions after a close: none on either, the ended session not counted yet"],
];
const num = (t) => { const m = /^(\d+(?:\.\d+)?)(tn|bn|m|k)?/.exec(String(t ?? "").replace(/,/g, "").trim()); return m ? Number(m[1]) * ({ tn: 1e12, bn: 1e9, m: 1e6, k: 1e3 }[m[2]] ?? 1) : null; };

async function open(b, { now, phone = null, v2 = "1", css = "" } = {}) {
  const ctx = await b.newContext(phone ? { ...devices[phone], deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await keepFaces(ctx);
  await ctx.addInitScript(([at, v]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "preview"); localStorage.setItem("om_phone_v2", v); } catch {} }, [now, v2]);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  p.__css = css;
  return { ctx, p, errs };
}
const settle = async (p, ms = 300) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(ms); };
const go = async (p, base, hash, sel) => { await p.goto(base + "#" + hash, { waitUntil: "networkidle" }); await p.waitForSelector(sel, { timeout: 15000 }); await p.addStyleTag({ content: "#mockbar{display:none!important}" + (p.__css ?? "") }); await settle(p); };
// a computer's KEY DATA: each row's label, figure and tooltip; the short interest's row of shares and days
const deskKey = (p) => p.evaluate(() => ({
  rows: Object.fromEntries([...document.querySelectorAll("#st-key tr")].map((tr) => [tr.cells[0].textContent.trim(), { v: tr.cells[1].textContent.trim(), title: tr.title }])),
  short: [...document.querySelectorAll("#st-short tr")].map((tr) => [tr.cells[0].textContent.trim(), tr.cells[1]?.textContent.trim()]).find(([k]) => k.startsWith("Shares · days")) ?? null,
  taps: document.querySelectorAll("#st-key .kcard, #st-key [data-card]").length,
}));
// a phone's Key data (either layout): each row's label (without its small line), figure and small line
const phoneKey = (p) => p.evaluate(() => Object.fromEntries([...document.querySelectorAll("#st-key tr")].map((tr) => { const k = tr.cells[0].cloneNode(true), sub = k.querySelector("small"); sub?.remove(); return [k.textContent.trim(), { v: tr.cells[1]?.textContent.trim(), sub: sub?.textContent.trim() ?? null }]; })));
const ticketLine = async (p, sym) => {
  await go(p, MOCK, `portfolio/${ID(1)}/ticket?s=${sym}&side=buy`, `.pf-ticket-form[data-asked="${sym}"]`);
  await p.waitForSelector("#pf-t-adtv", { timeout: 8000 }).catch(() => undefined); await settle(p, 200);
  return p.evaluate(() => document.querySelector("#pf-t-adtv")?.innerText.replace(/\s+/g, " ").trim() ?? null);
};
// what the label's tap target does to the rows: every row's box with it and with the label's plain text in its place
const rowsWithAndWithout = (p) => p.evaluate(async () => {
  const boxes = () => [...document.querySelectorAll("#st-key tr")].map((tr) => { const r = tr.getBoundingClientRect(); return [Math.round(r.top * 10) / 10, Math.round(r.height * 10) / 10]; });
  const span = document.querySelector('#st-key .kcard[data-card="vol-card"]'); if (!span) return null;
  span.scrollIntoView({ block: "center" }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const tr = span.closest("tr"), lines = Math.round(span.getBoundingClientRect().height / parseFloat(getComputedStyle(span).lineHeight || "0") || 0);
  const withIt = boxes(), cut = span.scrollWidth > span.parentElement.clientWidth + 1;
  // the target a finger has: from the middle of the label up and down, as long as a tap there lands on it (on the screen's px)
  const r0 = span.getClientRects()[0], R = span.getBoundingClientRect(), x = r0.left + Math.min(10, r0.width / 2), cy = (R.top + R.bottom) / 2;
  const on = (y) => { const e = document.elementFromPoint(x, y); return !!e && (e === span || span.contains(e)); };
  let up = 0, dn = 0; while (up < 80 && on(cy - up - 1)) up++; while (dn < 80 && on(cy + dn + 1)) dn++;
  const target = on(cy) ? up + dn + 1 : 0;
  const text = document.createTextNode(span.textContent), parent = span.parentNode; parent.replaceChild(text, span);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const without = boxes(); parent.replaceChild(span, text);
  return { same: JSON.stringify(withIt) === JSON.stringify(without), rowH: tr.getBoundingClientRect().height, lines, cut, target, withIt: withIt.slice(0, 8), without: without.slice(0, 8), sideways: document.documentElement.scrollWidth - innerWidth };
});
const card = async (p) => {
  await p.locator('#st-key .kcard[data-card="vol-card"]').click({ timeout: 4000 }).catch(() => undefined);
  await p.waitForSelector("#vol-card", { timeout: 3000 }).catch(() => undefined); await settle(p, 200);
  const c = await p.evaluate(() => { const x = document.getElementById("vol-card"); if (!x) return null; const r = x.getBoundingClientRect(); return { head: x.querySelector("h2, .t, [class*=title]")?.textContent.trim() ?? null, paras: [...x.querySelectorAll("p")].map((e) => e.textContent.trim()), inside: r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, ox: x.scrollWidth - x.clientWidth }; });
  await p.keyboard.press("Escape"); await settle(p, 300);
  const gone = await p.evaluate(() => !document.getElementById("vol-card"));
  return { c, gone };
};

(async () => { const b = await chromium.launch();
  console.log("\n[1] a computer, 1440x900: KEY DATA's 60-day figure is the ticket's, by its rule, and says so");
  for (const [sym, now, fig, keyText, tline, words, why] of CASES) {
    const { ctx, p, errs } = await open(b, { now });
    await go(p, MOCK, `asset/${sym}`, "#st-key");
    const k = await deskKey(p), vol = k.rows["Avg daily volume (60d)"], val = k.rows["Avg daily turnover (60d)"], today = k.rows["Volume today"], last = num((await p.evaluate(() => [...document.querySelectorAll('.panel[data-no="02"] .krow > span')].map((s) => s.textContent)).catch(() => [])).find((t) => t.startsWith("Last"))?.slice(4));
    const line = await ticketLine(p, sym);
    const L = `${sym} at ${now.slice(5, 16)}Z (${why})`;
    ck(`${L}: KEY DATA "${vol?.v}" is the ticket's figure ("${line?.split(" · ").slice(0, 2).join(" · ")}")`, !!vol && vol.v === keyText && !!line && line.startsWith(`${tline} · ${SRC}`) && (fig == null ? num(vol.v) == null : Math.abs(num(vol.v) - fig) <= 0.05e6 + 1), { vol: vol?.v, line, errs });
    ck(`${L}: its words "${vol?.title}"`, vol?.title === words && k.taps === 0, { title: vol?.title, taps: k.taps });
    // Volume today's per cent: of the same figure (from the figures as drawn, so within their rounding)
    const tv = today?.v.split(" · ") ?? [], pct = /^(\d+)% of avg \(60d\)$/.exec(tv[1] ?? "")?.[1], want = fig && num(tv[0]) ? (num(tv[0]) / fig) * 100 : null;
    ck(`${L}: Volume today "${today?.v}" is a per cent of that figure${fig ? ` (${want?.toFixed(1)}% by the figures drawn)` : ": none without one"}`, fig ? pct != null && Math.abs(Number(pct) - want) <= 1 : tv.length === 1, today);
    // the value (60d): over the same sessions (the stand-in's bars carry its price as every close), its words; the 20-day lines' words
    const v60 = num(val?.v);
    ck(`${L}: Avg daily turnover (60d) "${val?.v}" over the same sessions, its words "${val?.title}"; the 20-day lines keep the old rule and say so`,
      val?.title === VALUE && (fig == null ? val.v === "–" : v60 != null && last != null && Math.abs(v60 / (fig * last) - 1) < 0.02) && k.rows["Avg daily volume (20d)"]?.title === D20 && k.rows["Avg daily turnover (20d)"]?.title === D20_VALUE, { val, last, d20: k.rows["Avg daily volume (20d)"] });
    if (sym.endsWith(".T")) {
      // the short interest's days: its shares over the same figure, in KEY DATA's line and in SHORT INTEREST's row
      const [sh, days] = (k.short?.[1] ?? "").split(" · "), rowDays = /· (\d+\.\d)d$/.exec(k.rows["Short interest (reported)"]?.v ?? "")?.[1] ?? null;
      const by = fig && num(sh) ? num(sh) / fig : null;
      ck(`${L}: the short interest's days of volume "${days}" (KEY DATA "${k.rows["Short interest (reported)"]?.v}") are its shares ${sh} over that figure${by ? ` (${by.toFixed(2)})` : ": none without one"}`,
        fig ? by != null && Math.abs(Number(days) - by) <= 0.06 + by * 0.004 && rowDays === days : days === "–" && rowDays === null, { short: k.short, row: k.rows["Short interest (reported)"] });
    }
    ck(`${L}: no page errors`, errs.length === 0, errs);
    await ctx.close();
  }
  { // a name listed elsewhere: the old rule, its words; the ticket orders only Tokyo and New York names
    const { ctx, p, errs } = await open(b, { now: TOKYO_OPEN });
    await go(p, MOCK, "asset/BMW.DE", "#st-key");
    const k = await deskKey(p), vol = k.rows["Avg daily volume (60d)"], val = k.rows["Avg daily turnover (60d)"];
    ck(`BMW.DE (listed elsewhere): the old rule's figure "${vol?.v}" and its words "${vol?.title}", the value's "${val?.title}"`, vol?.v === "20.0m" && vol.title === OLD && val?.title === OLD_VALUE && errs.length === 0, { vol, val, errs });
    await ctx.close();
  }

  console.log("\n[2] a phone: the same figure, a tap on the label opens its words; the tap target adds no line and moves no row");
  const PH = [["iPhone 13", "1"], ["iPhone SE (3rd gen)", "1"], ["iPhone 13", "0"]];
  for (const [phone, v2] of PH) {
    const lay = v2 === "1" ? "the phone layout" : "the classic layout";
    for (const [sym, now, fig, keyText, , words, why] of CASES.filter((c) => ["7203.T", "9997.T", "9998.T", "9999.T"].includes(c[0]))) {
      const { ctx, p, errs } = await open(b, { now, phone, v2 });
      await go(p, MOCK, `asset/${sym}`, "#st-key"); await p.waitForSelector("#st-key .kcard", { timeout: 3000 }).catch(() => undefined);
      const rows = await phoneKey(p), vol = rows["Avg daily volume (60d)"], today = rows["Volume today"];
      const { c, gone } = await card(p);
      const L = `${phone}, ${lay}, ${sym} at ${now.slice(5, 16)}Z (${why.split(":")[0]})`;
      // Volume today's per cent (the phone layout's small line, the classic one's figure): of the same figure, within the
      // figures' rounding; none without one (C's check of A7's M4: 9997.T's 20-day figure, 8.0m, is not its 7.6m)
      const tt = `${today?.v ?? ""} ${today?.sub ?? ""}`, pct = /(\d+)% of avg \(60d\)/.exec(tt)?.[1], want = fig && num(today?.v) ? (num(today.v) / fig) * 100 : null;
      ck(`${L}: "${vol?.v}"; a tap on the label opens its card ("${c?.paras?.[0]}"), inside the screen, nothing cut; Esc closes it; Volume today "${tt.trim()}" is a per cent of that figure${want ? ` (${want.toFixed(1)}%)` : ": none without one"}`,
        vol?.v === keyText && !!c && c.paras.length === 2 && c.paras[0] === words && c.paras[1] === VALUE && c.inside && c.ox <= 0 && gone && (fig ? pct != null && Math.abs(Number(pct) - want) <= 1 : pct == null) && errs.length === 0, { vol, today, c, gone, errs });
      await ctx.close();
    }
    for (const [face, css] of [["this machine's fonts", ""], ["DejaVu Sans", DEJAVU], ["letters 0.5 px wider", WIDER], ["DejaVu Sans, letters 0.5 px wider", DEJAVU + WIDER]]) {
      const { ctx, p, errs } = await open(b, { now: TOKYO_AFTER, phone, v2, css });
      await go(p, MOCK, "asset/7203.T", "#st-key"); await p.waitForSelector("#st-key .kcard", { timeout: 3000 }).catch(() => undefined);
      const m = await rowsWithAndWithout(p);
      ck(`${phone}, ${lay}, ${face}: the label's tap target adds no line and moves no row (every row of Key data the same with the label's plain text in its place; its row ${m?.rowH?.toFixed(1)} px, the label on ${m?.lines} line${m?.lines === 1 ? "" : "s"}), yet is a finger tall (${m?.target} px on the screen); no sideways scroll`,
        !!m && m.same && !m.cut && m.target >= 44 && m.sideways <= 0 && errs.length === 0, { m, errs });
      await ctx.close();
    }
  }

  console.log("\n[3] a server of before A7: its answer has no rule; the page says the old rule's words and draws as before");
  { const old = { symbol: "7203.T", name: "Toyota Motor", exchange: "Tokyo", currency: "JPY", quoteType: "EQUITY", sector: "Consumer Discretionary", industry: "Auto Manufacturers", indices: ["NK225", "TOPIX"], price: 2987, prevClose: 2950, pct: 1.25, asOf: new Date().toISOString(), open: 2960, high: 2995, low: 2955, volume: 18_300_000, mcap: 4.7e13, benchmarks: [{ symbol: "^N225", name: "Nikkei 225", note: null }], perf: [{ h: "1D", from: null, base: 2950, stock: 1.25, bench: [0.4], rel: [0.85] }], range: { hi: 3600, hiDate: "2026-07-01", lo: 2100, loDate: "2026-02-01", fromHi: -17, fromLo: 42, pos: 59 }, vol: { m1: 24, m3: 27, m12: 31 }, beta: [{ beta: 1.12, corr: 0.71, days: 252 }], drawdown: { pct: -22, from: "2026-07-01", to: "2026-10-01" }, turnover: { d20: { shares: 2.2e7, value: 2.2e7 * 2987 }, d60: { shares: 2.0e7, value: 2.0e7 * 2987 } }, shares: { outstanding: 1.55e10, diluted: null, dilutedNote: null, treasury: null, float: null, asOf: null, source: null }, short: null, moves: { eligible: false, rule: "classic", rows: [] }, earningsAt: null, earningsEst: null, val: { pe: null, peGuide: null, pb: null, yield: null, yieldGuide: null, basis: null }, fin: null, finNote: "Statements are not read for this stand-in." };
    for (const dev of ["desk", "iPhone 13"]) {
      const ctx = await b.newContext(dev === "desk" ? { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } : { ...devices[dev], deviceScaleFactor: 1 });
      await keepFaces(ctx);
      await ctx.addInitScript(() => { try { localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_phone_v2", "1"); } catch {} });
      const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
      await routes(p);
      await p.route("**/fakeapi?*", (r) => { const q = new URL(r.request().url()).searchParams, h = { "access-control-allow-origin": "*" };
        if (q.get("action") === "stock") return r.fulfill({ status: 200, contentType: "application/json", headers: h, body: JSON.stringify(old) });
        return r.fallback(); });
      await go(p, STANDIN, "asset/7203.T", "#st-key");
      if (dev === "desk") {
        const k = await deskKey(p), vol = k.rows["Avg daily volume (60d)"], today = k.rows["Volume today"];
        ck(`computer: the server's figure "${vol?.v}", the old rule's words "${vol?.title}", the value's too; Volume today "${today?.v}" of that figure; no page errors`, vol?.v === "20.0m" && vol.title === OLD && k.rows["Avg daily turnover (60d)"]?.title === OLD_VALUE && today?.v === "18.3m · 92% of avg (60d)" && errs.length === 0, { vol, today, errs });
      } else {
        const rows = await phoneKey(p), { c, gone } = await card(p);
        ck(`iPhone 13: the server's figure "${rows["Avg daily volume (60d)"]?.v}"; the card says the old rule's words ("${c?.paras?.[0]}"); no page errors`, rows["Avg daily volume (60d)"]?.v === "20.0m" && c?.paras?.[0] === OLD && c.paras[1] === OLD_VALUE && gone && errs.length === 0, { rows: rows["Avg daily volume (60d)"], c, errs });
      }
      await ctx.close();
    }
  }

  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
