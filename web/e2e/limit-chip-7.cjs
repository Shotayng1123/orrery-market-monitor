// The LIMIT UP / LIMIT DOWN chip on the paper book's order ticket (slice L-6 of C/limit-chip-plan.md, 8 Dec 2026; PM A's
// spec §4.4 and row 1.12; the designer's §3.5). On the local copy (5179) with the stand-in preview account
// (om_paper = "preview") and the chip's switch on (om_limit = "1"), at a set clock (`om_mock_now`) on the stand-in limit
// day (lib/mock.ts: 7203.T at its upper limit 3,487, base 2,987 ± 500, from 10:12 to 10:39 JST and from 15:00 to the
// close; with om_mock_lim = "down" the same day turned over its base, at its lower limit 2,487). The ticket draws the
// server's `lim` of its own print (lib/pf/route.ts pf_ticket; in the local copy lib/mockPf.ts hands the stand-in day's
// rule in). Lengths are CSS px of the page's own layout.
//   [8] a computer, 1440x900 at 10:50 JST (the print of 10:30): the chip after the price on the "last …" line, its card
//       the stock page's (ストップ高, the print in SGT and JST, the limits from the base's close of 20 Nov, JPX's credit,
//       the delay); on Buy the one amber line in A's words, on Short none; the order still sized on the print (1,050
//       shares: 1,000 placed at 3,487.0) and SEND still offered; the ticket's last price and the stock page's the same
//       (the ledger's P24-I3), at the limit and off it; SEND on Buy accepted, the line at the foot, after what was accepted
//   [8b] at LIMIT DOWN (om_mock_lim = "down"): the chip ▼ LIMIT DOWN after 2,487.0; Short warns in A's words and Buy
//       does not; Sell cannot be chosen (a book with no position), so its line is sim/logic.test.ts [L6]'s
//   [8c] the next print off the limit (11:01 JST, the print of 10:41): no chip and no line; after the close (16:00 JST)
//       the chip with "closed at LIMIT UP · 24 Nov" in its card and no line (the next session has limits of its own);
//       NVDA and the ETF 1306.T never
//   [8d] the switch off on the same answers (the page of an account outside the preview list on the limit day: om_limit
//       reads "1" to the stand-in feed and the stand-in store alone): no chip and no line, every word else the same; a
//       stand-in server of before L-6 (om_mock_pf_lim = "0": no `lim` in the ticket's answer): no chip and no line; the
//       switch plainly off: the ticket of before, at the stand-in's own 2,987.0
//   [8e] the line's height with and without the chip (hidden for the measure): no more line on a computer, on iPhone 13
//       and in the 390 frame (the designer's 35.7 and 43.4 px stay), one more at most at 320 px (the designer's
//       allowance); nothing of the line cut or outside the ticket, no sideways scroll, on a computer at 1440x900 and
//       1280x720 (AUTO and XL), in the phone layout on iPhone 13 and at 320 px, and in the Home Screen frame at 390x844
//       and 320x568; each in the page's own faces, with every letter 0.5 px wider, and with every face DejaVu Sans (a wrap
//       must hold in any face: the heights are printed)
//   [8f] a phone (iPhone 13): the chip takes a tap and opens its card; the reach its style sheet gives it covers neither
//       the name box, LOOK UP nor a side's button
//   [8g] A's line at the ticket's foot (the L-6 check's LV-1: above SEND it pushed SEND and, with wider letters, the size
//       field out of a computer's first view where the live site shows them whole; between SEND and the note, the
//       note): the line stands after SEND and the note under it, and the size field, SEND and the note stand where they
//       stand without it (the line hidden for the measure), as the ticket opens and once sized, at 1440x900 XL, 1366x768
//       L and XL, 1280x720 M and L, on iPhone 13 and in the 320 frame, and on Short at LIMIT DOWN at 1280x720 L; each in
//       the page's own faces, with every letter 0.5 px wider, and in DejaVu Sans
// It must pass as installed and GitHub's way (letters on whole px).
// Run from web/:  node e2e/run.cjs limit-chip-7   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { keepFaces } = require("./faces.cjs");   // the page's faces from Google once per process, not once per fresh context (CI-4)
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2400)}`); };
const AT = "2026-11-24T01:50:00Z";        // Tue 24 Nov 09:50 SGT, 10:50 JST: the print of 10:30 JST, at the limit since 10:12
const OFF = "2026-11-24T02:01:00Z";       // 11:01 JST: the print of 10:41, off the limit
const SHUT = "2026-11-24T07:00:00Z";      // 16:00 JST: the session closed at its limit
const ID = "00000000-0000-4000-8000-000000000001";
const NOBAR = "#mockbar{display:none!important}";
const HIDE = "#pf-t-print .badge.lim{display:none!important}";
const DEJAVU = "*{font-family:'DejaVu Sans'!important}";
const j = (x) => JSON.stringify(x);
// A's words (A/limit-chip-spec.md §4.4), with the ticket's own price and time
const WARN = (word, px, when, noun) => `At LIMIT ${word} ${px} JPY (${when} SGT print): while the price stays locked there, a paper ${noun} does not fill (the paper book's fill rule).`;

// `feed`: the switch off for the page, on for the stand-in feed and the stand-in store (lib/mock.ts, lib/mockPf.ts,
// found by their place in the call's stack), as the server sends every account the same answers
async function open(b, opts, { at = AT, on = true, feed = false, ls = {}, prefs = null, home = false } = {}) {
  const ctx = await b.newContext({ ...opts, deviceScaleFactor: 1 });
  await keepFaces(ctx);
  await ctx.addInitScript(([at, on, feed, ls, prefs, home]) => {
    try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "preview"); localStorage.setItem("om_limit", on ? "1" : "0"); if (prefs) localStorage.setItem("om_prefs", JSON.stringify(prefs)); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v); } catch {}
    if (feed) { const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === "om_limit" && /\/src\/lib\/mock(Pf)?\.ts/.test(new Error().stack || "") ? "1" : get.call(this, k); }; }
    if (home) {
      Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true });
      const mm = window.matchMedia.bind(window);
      window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; };
    }
  }, [at, on, feed, ls, prefs, home]);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", (e) => errs.push(e.message));
  return { ctx, p, errs };
}
const settle = async (p, ms = 300) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(ms); };
async function ticket(p, sym = "7203.T", side = "buy") {
  await p.goto(`${MOCK}#portfolio/${ID}/ticket?s=${encodeURIComponent(sym)}&side=${side}`, { waitUntil: "networkidle" });
  await p.waitForSelector(`.pf-ticket-form[data-asked="${sym}"]`, { timeout: 15000 });
  await p.addStyleTag({ content: NOBAR }); await settle(p);
}
const pick = async (p, side) => { await p.click(`#pf-t-sides button[data-side="${side}"]`); await settle(p, 150); };
const size = async (p, v) => { await p.selectOption("#pf-t-by", "shares"); await p.fill("#pf-t-value", v); await settle(p, 150); };
// the ticket's "last …" line and its chip, the amber line, the size, SEND; the chip's neighbours (the price before it,
// " · " after it); the warning colour as the style sheet gives `.warn`
const TK = () => {
  const pr = document.getElementById("pf-t-print"), chip = pr?.querySelector(".badge.lim"), w = document.getElementById("pf-t-limit");
  const t = (e) => (e ? e.innerText.replace(/\s+/g, " ").trim() : null), probe = document.createElement("span"); probe.className = "warn"; document.body.appendChild(probe); const warnColor = getComputedStyle(probe).color; probe.remove();
  // the line's words before the chip and after it (React writes the line in several text nodes)
  const side = (after) => { if (!chip) return null; const r = document.createRange(); r.selectNodeContents(pr); if (after) r.setStartAfter(chip); else r.setEndBefore(chip); return r.toString(); };
  const prev = side(false), next = side(true);
  return { line: t(pr), chip: chip ? { text: chip.textContent, side: chip.dataset.lim, title: chip.getAttribute("title"), tap: chip.getAttribute("role") === "button" } : null, prev, next,
    warn: w ? { text: t(w), color: getComputedStyle(w).color === warnColor, cls: w.className } : null, qty: t(document.getElementById("pf-t-qty")), left: t(document.getElementById("pf-t-left")),
    send: (() => { const s = document.getElementById("pf-t-send"); return s ? { text: s.textContent, off: s.disabled } : null; })(), block: t(document.getElementById("pf-t-block")),
    sides: [...document.querySelectorAll("#pf-t-sides button")].map((x) => `${x.dataset.side}:${x.disabled ? "off" : x.getAttribute("aria-pressed") === "true" ? "on" : "can"}`).join(",") };
};
// the "last …" line's height, its line's height, whether its words and the chip stand inside it and the ticket, and the
// page's sideways scroll
const BOX = () => {
  const pr = document.getElementById("pf-t-print"), tk = document.getElementById("pf-ticket"), chip = pr?.querySelector(".badge.lim");
  const q = pr.getBoundingClientRect(), T = tk.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(pr);
  const rects = [...rg.getClientRects()].filter((r) => r.width > 0.5), c = chip && chip.getBoundingClientRect().width > 0 ? chip.getBoundingClientRect() : null;
  return { h: q.height, lh: parseFloat(getComputedStyle(pr).lineHeight), inside: rects.every((r) => r.left >= q.left - 0.5 && r.right <= q.right + 0.5) && q.left >= T.left - 0.5 && q.right <= T.right + 0.5,
    chipIn: c ? c.left >= q.left - 0.5 && c.right <= q.right + 0.5 && c.top >= q.top - 0.5 && c.bottom <= q.bottom + 0.5 : null, scroll: pr.scrollWidth - pr.clientWidth, sideways: document.documentElement.scrollWidth - innerWidth };
};
const stockPrice = async (p) => { await p.goto(`${MOCK}#asset/7203.T`, { waitUntil: "networkidle" }); await p.waitForSelector(".mtile.cp.large .px", { timeout: 15000 }); await settle(p, 400); return p.evaluate(() => ({ px: document.querySelector(".mtile.cp.large .px")?.textContent ?? null, chip: document.querySelector(".mtile.cp.large .tags .badge.lim")?.dataset.lim ?? null })); };
const num = (s) => (s == null ? null : Number(String(s).replace(/[^0-9.]/g, "")));
// every letter of every element 0.5 px wider than its own spacing (every value read before any is set)
const spaced = (p, px) => p.evaluate((x) => { const all = [...document.body.querySelectorAll("*")].filter((e) => e.style), was = all.map((e) => parseFloat(getComputedStyle(e).letterSpacing) || 0); all.forEach((e, i) => e.style.setProperty("letter-spacing", (was[i] + x) + "px", "important")); }, px);

(async () => {
  const b = await chromium.launch(); const t0 = Date.now();
  const C1 = { viewport: { width: 1440, height: 900 } };

  console.log("\n[8] a computer at 10:50 JST: the chip after the price, its card, A's line on Buy, none on Short, the size on the print");
  {
    const { ctx, p, errs } = await open(b, C1);
    await ticket(p); await size(p, "1,050");
    const buy = await p.evaluate(TK);
    ck(`the "last …" line: "${buy.line}": the chip ${j(buy.chip?.text)} (${buy.chip?.side}) stands after the price ("…${(buy.prev ?? "").slice(-14)}") and before its time ("${(buy.next ?? "").slice(0, 3)}…")`,
      /^last 3,487\.0 JPY LIMIT UP · 24 Nov 09:30 SGT · 20 min old · Yahoo Finance, unofficial$/.test(buy.line ?? "") && buy.chip?.text === "LIMIT UP" && buy.chip.side === "up" && /3,487\.0 JPY $/.test(buy.prev ?? "") && /^ · /.test(buy.next ?? ""), buy);
    const title = buy.chip?.title ?? "";
    ck(`its card is the stock page's: "${title}"`, /^LIMIT UP \(ストップ高\) · last 3,487 JPY at .*09:30 SGT \(10:30 JST\) is its session's upper limit · daily limits 2,487–3,487: base 2,987 \(close of 20 Nov\) ± 500 · JPX daily price limits/.test(title) && /Yahoo Finance, about 20 min late: it may have left the limit since · a bid at the limit with no trade is not shown$/.test(title) && !buy.chip.tap, { title });
    ck(`Buy: the one amber line, A's words ("${buy.warn?.text}"), in the warning colour`, buy.warn?.text === WARN("UP", "3,487.0", "24 Nov 09:30", "buy") && buy.warn.color, buy.warn);
    ck(`never refused, sized on the print as before: "${buy.qty}" · "${buy.left}"; SEND "${buy.send?.text}" can be pressed (${buy.send && !buy.send.off}), no block (${buy.block})`, buy.qty === "→ Buy 1,000 shares (100-share lots)" && /^50 shares not placed · JPY 3,487,000 at 3,487\.0$/.test(buy.left ?? "") && !!buy.send && !buy.send.off && buy.block === null, buy);
    await pick(p, "short");
    const short = await p.evaluate(TK);
    ck(`Short at LIMIT UP: no line (${j(short.warn)}), the chip stays, sized the same ("${short.qty}")`, short.warn === null && short.chip?.side === "up" && short.qty === "→ Short 1,000 shares (100-share lots)" && short.left === buy.left, short);
    // SEND on Buy: accepted as before, and the line stays at the ticket's foot, after what was accepted and the note
    await pick(p, "buy"); await p.click("#pf-t-send"); await p.waitForSelector("#pf-t-done", { timeout: 15000 }); await settle(p, 200);
    const sent = await p.evaluate(() => { const d = document.getElementById("pf-t-done"), n = document.getElementById("pf-t-note"), w = document.getElementById("pf-t-limit"); return { acc: d ? d.innerText.replace(/\s+/g, " ").trim() : null, warn: w ? w.innerText.replace(/\s+/g, " ").trim() : null, under: !!d && !!n && !!w && n.getBoundingClientRect().top >= d.getBoundingClientRect().bottom - 0.5 && w.getBoundingClientRect().top >= n.getBoundingClientRect().bottom - 0.5 }; });
    ck(`SEND on Buy at LIMIT UP is accepted ("${(sent.acc ?? "").slice(0, 60)}…") and A's line stays at the ticket's foot, after what was accepted and the note (${sent.under})`, /^Accepted 24 Nov 2026 09:5\d:\d\d SGT \(10:5\d:\d\d JST\) · working/.test(sent.acc ?? "") && /Buy 1,000 7203\.T · sized on 3,487\.0 JPY/.test(sent.acc ?? "") && sent.warn === WARN("UP", "3,487.0", "24 Nov 09:30", "buy") && sent.under, sent);
    const page = await stockPrice(p);
    ck(`the ledger's P24-I3: the ticket's last price and the stock page's are the same (${num(page.px)} on the stock page, its chip ${page.chip}; ${(/^last ([\d,.]+) JPY/.exec(buy.line ?? "") ?? [])[1]} on the ticket)`, num(page.px) === 3487 && page.chip === "up" && /^last 3,487\.0 JPY /.test(buy.line ?? ""), { page, line: buy.line });
    ck("no error on the page", errs.length === 0, errs);
    await ctx.close();
  }

  console.log("\n[8b] at LIMIT DOWN (the stand-in day turned over its base): Short warns, Buy does not, Sell cannot be chosen");
  {
    const { ctx, p, errs } = await open(b, C1, { ls: { om_mock_lim: "down" } });
    await ticket(p, "7203.T", "short"); await size(p, "100");
    const short = await p.evaluate(TK);
    ck(`"${short.line}": ▼ LIMIT DOWN after 2,487.0; Short: "${short.warn?.text}"`, /^last 2,487\.0 JPY LIMIT DOWN · 24 Nov 09:30 SGT · 20 min old/.test(short.line ?? "") && short.chip?.side === "down" && short.warn?.text === WARN("DOWN", "2,487.0", "24 Nov 09:30", "short") && short.warn.color && short.qty === "→ Short 100 shares (100-share lots)" && !!short.send && !short.send.off, short);
    ck(`its card: "${short.chip?.title}"`, /^LIMIT DOWN \(ストップ安\) · last 2,487 JPY at .*09:30 SGT \(10:30 JST\) is its session's lower limit · daily limits 2,487–3,487: base 2,987 \(close of 20 Nov\) ± 500/.test(short.chip?.title ?? ""), short.chip);
    await pick(p, "buy");
    const buy = await p.evaluate(TK);
    ck(`Buy at LIMIT DOWN: no line (${j(buy.warn)}); Sell and Cover cannot be chosen with no position (${buy.sides}): a sale's line is checked in sim/logic.test.ts [L6]`, buy.warn === null && buy.chip?.side === "down" && /sell:off/.test(buy.sides) && /cover:off/.test(buy.sides), buy);
    const page = await stockPrice(p);
    ck(`the stock page says the same: ${num(page.px)}, its chip ${page.chip}`, num(page.px) === 2487 && page.chip === "down", page);
    ck("no error on the page", errs.length === 0, errs);
    await ctx.close();
  }

  console.log("\n[8c] off the limit, after the close, and names that never carry the chip");
  {
    const off = await open(b, C1, { at: OFF });
    await ticket(off.p); const o = await off.p.evaluate(TK); const op = await stockPrice(off.p);
    ck(`11:01 JST, the print of 10:41: "${o.line}": no chip, no line; the stock page's last is the same (${num(op.px)}, chip ${op.chip})`, o.chip === null && o.warn === null && /^last 3,48\d\.0 JPY · 24 Nov 09:41 SGT · 20 min old/.test(o.line ?? "") && num(op.px) === num(/last ([\d,.]+)/.exec(o.line ?? "")?.[1]) && op.chip === null && off.errs.length === 0, { o, op, errs: off.errs });
    await off.ctx.close();
    const shut = await open(b, C1, { at: SHUT });
    await ticket(shut.p); const s = await shut.p.evaluate(TK);
    ck(`16:00 JST, closed at the limit: the chip ("${(s.chip?.title ?? "").split(" · ")[0]}") and no line on Buy (${j(s.warn)})`, s.chip?.side === "up" && /^closed at LIMIT UP \(ストップ高\) · 24 Nov · /.test(s.chip.title ?? "") && s.warn === null && /^last 3,487\.0 JPY LIMIT UP · 24 Nov 14:30 SGT/.test(s.line ?? "") && shut.errs.length === 0, { s, errs: shut.errs });
    await shut.ctx.close();
    const other = await open(b, C1);
    const said = [];
    for (const sym of ["NVDA", "1306.T"]) { await ticket(other.p, sym); said.push({ sym, ...(await other.p.evaluate(TK)) }); }
    ck(`NVDA and the ETF 1306.T: no chip, no line (${said.map((x) => `${x.sym}: "${x.line}"`).join("; ")})`, said.every((x) => x.chip === null && x.warn === null && /^last /.test(x.line ?? "")) && other.errs.length === 0, said);
    await other.ctx.close();
  }

  console.log("\n[8d] the switch off on the same answers, a server of before L-6, and the switch plainly off");
  {
    const on = await open(b, C1), feed = await open(b, C1, { on: false, feed: true }), old = await open(b, C1, { ls: { om_mock_pf_lim: "0" } }), plain = await open(b, C1, { on: false });
    const read = async (o) => { await ticket(o.p); await size(o.p, "1,050"); return o.p.evaluate(() => ({ ...(document.getElementById("pf-ticket") ? { words: document.getElementById("pf-ticket").innerText.replace(/\s+/g, " ").trim() } : {}), chips: document.querySelectorAll("#pf-ticket .badge.lim, #pf-ticket [data-lim]").length, warn: !!document.getElementById("pf-t-limit") })); };
    const [a, f, s, x] = [await read(on), await read(feed), await read(old), await read(plain)];
    const without = (w) => (w ?? "").replace(" LIMIT UP · ", " · ").replace(/ At LIMIT UP [^)]*\): while the price stays locked there, a paper buy does not fill \(the paper book's fill rule\)\./, "");
    ck(`the switch off on the same answers: no chip (${f.chips}) and no line (${f.warn}), every other word of the ticket the same as with it on`, f.chips === 0 && !f.warn && a.chips === 1 && a.warn && f.words === without(a.words) && feed.errs.length === 0, { on: a.words, off: f.words });
    ck(`a stand-in server of before L-6 (no lim in its answer): no chip (${s.chips}), no line (${s.warn}), the same words as the switch off`, s.chips === 0 && !s.warn && s.words === f.words && old.errs.length === 0, { old: s.words });
    ck(`the switch plainly off: the ticket of before, at the stand-in's own price ("${/last [^·]*· [^·]*·[^·]*·/.exec(x.words ?? "")?.[0]}")`, x.chips === 0 && !x.warn && /last 2,987\.0 JPY · 24 Nov 09:29 SGT · 21 min old · /.test(x.words ?? "") && plain.errs.length === 0, { plain: x.words });
    for (const o of [on, feed, old, plain]) await o.ctx.close();
  }

  console.log("\n[8e] the line with the chip: no more line (one at most at 320 px), nothing cut, in the page's faces, wider letters and DejaVu Sans");
  {
    const where = [
      ["1440x900", C1, {}], ["1440x900 XL", C1, { prefs: { size: "XL", compact: false, v: 2 } }], ["1280x720", { viewport: { width: 1280, height: 720 } }, {}], ["1280x720 XL", { viewport: { width: 1280, height: 720 } }, { prefs: { size: "XL", compact: false, v: 2 } }],
      ["iPhone 13", devices["iPhone 13"], {}], ["320x568", { ...devices["iPhone SE"], viewport: { width: 320, height: 568 } }, {}],
      ["frame 390x844", { ...devices["iPhone 13"], viewport: { width: 390, height: 844 } }, { home: true }], ["frame 320x568", { ...devices["iPhone SE"], viewport: { width: 320, height: 568 } }, { home: true }],
    ];
    const rows = [];
    for (const [name, dev, more] of where) {
      const { ctx, p, errs } = await open(b, dev, more);
      await ticket(p); await size(p, "1,050");
      for (const face of ["own", "+0.5 px", "DejaVu"]) {
        if (face === "+0.5 px") await spaced(p, 0.5);
        if (face === "DejaVu") { await p.reload({ waitUntil: "networkidle" }); await p.waitForSelector('.pf-ticket-form[data-asked="7203.T"]', { timeout: 15000 }); await p.addStyleTag({ content: NOBAR + DEJAVU }); await size(p, "1,050"); await settle(p); }
        const w = await p.evaluate(BOX), st = await p.addStyleTag({ content: HIDE }); await settle(p, 120);
        const wo = await p.evaluate(BOX); await st.evaluate((e) => e.remove()); await settle(p, 120);
        const lines = (h, lh) => Math.round(h / lh), more1 = lines(w.h, w.lh) - lines(wo.h, wo.lh), warn = await p.evaluate(() => { const e = document.getElementById("pf-t-limit"); if (!e) return null; const q = e.getBoundingClientRect(), T = document.getElementById("pf-ticket").getBoundingClientRect(); const send = document.getElementById("pf-t-send")?.getBoundingClientRect(); return { whole: e.scrollWidth <= e.clientWidth + 0.5 && q.left >= T.left - 0.5 && q.right <= T.right + 0.5, h: q.height, lines: Math.round(q.height / parseFloat(getComputedStyle(e).lineHeight)), send: send ? Math.round(send.bottom + scrollY) : null, vh: innerHeight }; });
        rows.push(`${name}, ${face}: ${Math.round(wo.h * 10) / 10} -> ${Math.round(w.h * 10) / 10} px (${more1 >= 0 ? "+" : ""}${more1} line); A's line ${warn ? `${Math.round(warn.h * 10) / 10} px, ${warn.lines} lines; SEND's foot at ${warn.send} px of a ${warn.vh}-px window` : "none"}`);
        ck(`${name}, ${face}: the "last …" line ${Math.round(wo.h * 10) / 10} px without the chip, ${Math.round(w.h * 10) / 10} with it (${more1 >= 0 ? "+" : ""}${more1} line of ${w.lh} px; ${/^(frame )?320/.test(name) ? "one more at most at 320 px" : "none more"}); its words and the chip inside it and the ticket, nothing scrolled, no sideways scroll; A's line whole`,
          (more1 === 0 || (/^(frame )?320/.test(name) && more1 === 1)) && w.inside && w.chipIn === true && w.scroll <= 0.5 && w.sideways <= 0 && wo.inside && !!warn && warn.whole && errs.length === 0, { w, wo, warn, errs });
      }
      await ctx.close();
    }
    console.log(`    measured: ${rows.join(" · ")}`);
  }

  console.log("\n[8g] A's line at the ticket's foot: the size field, SEND and the note where they stand without it, in the page's faces, wider letters and DejaVu Sans");
  {
    const at = (w, h, size) => [{ viewport: { width: w, height: h } }, { prefs: { size, compact: false, v: 2 } }];
    const where = [
      ["1440x900 XL", ...at(1440, 900, "XL")], ["1366x768 L", ...at(1366, 768, "L")], ["1366x768 XL", ...at(1366, 768, "XL")], ["1280x720 M", ...at(1280, 720, "M")], ["1280x720 L", ...at(1280, 720, "L")],
      ["iPhone 13", devices["iPhone 13"], {}], ["frame 320x568", { ...devices["iPhone SE"], viewport: { width: 320, height: 568 } }, { home: true }],
      ["1280x720 L, Short at LIMIT DOWN", ...at(1280, 720, "L"), "down"],
    ];
    // tops and feet against the form's own top (the page or the drawer may scroll); the line hidden for the second measure
    const POS = () => { const f = document.querySelector(".pf-ticket-form").getBoundingClientRect(), of = (id) => { const e = document.getElementById(id); if (!e) return null; const r = e.getBoundingClientRect(); return { top: r.top - f.top, foot: r.bottom - f.top, h: r.height }; }; return { send: of("pf-t-send"), val: of("pf-t-value"), note: of("pf-t-note"), lim: of("pf-t-limit") }; };
    // letters 0.5 px wider on the elements not yet widened (so that what typing adds is widened once too)
    const widen = (p) => p.evaluate(() => { const all = [...document.body.querySelectorAll("*")].filter((e) => e.style && !e.hasAttribute("data-wide")), was = all.map((e) => parseFloat(getComputedStyle(e).letterSpacing) || 0); all.forEach((e, i) => { e.style.setProperty("letter-spacing", (was[i] + 0.5) + "px", "important"); e.setAttribute("data-wide", ""); }); });
    const r1 = (x) => Math.round(x * 10) / 10;
    for (const [name, dev, more, down] of where) for (const face of ["own", "+0.5 px", "DejaVu"]) {
      const { ctx, p, errs } = await open(b, dev, { ...more, ...(down ? { ls: { om_mock_lim: "down" } } : {}) });
      await ticket(p, "7203.T", down ? "short" : "buy");
      if (face === "DejaVu") { await p.addStyleTag({ content: DEJAVU }); await settle(p); }
      const said = [];
      for (const state of ["opened", "sized"]) {
        if (state === "sized") await size(p, "1,050");
        if (face === "+0.5 px") { await widen(p); await settle(p, 120); }
        const w = await p.evaluate(POS), st = await p.addStyleTag({ content: "#pf-t-limit{display:none!important}" }); await settle(p, 120);
        const wo = await p.evaluate(POS); await st.evaluate((e) => e.remove()); await settle(p, 120);
        const m = w.send && wo.send && w.val && wo.val && w.note && wo.note ? { send: { dy: w.send.top - wo.send.top }, val: { dy: w.val.top - wo.val.top }, note: { dy: w.note.top - wo.note.top } } : null;
        said.push(`${state}: A's line ${w.lim ? `${r1(w.lim.h)} px, ${r1(w.lim.top - (w.note?.foot ?? NaN))} px under the note's foot` : "none"}; the size field ${m ? r1(m.val.dy) : "?"} px, SEND ${m ? r1(m.send.dy) : "?"} px and the note ${m ? r1(m.note.dy) : "?"} px from where they stand without it`);
        ck(`${name}, ${face}, ${said[said.length - 1]}`, !!w.lim && !!m && w.note.top >= w.send.foot - 0.5 && w.lim.top >= w.note.foot - 0.5 && Math.abs(m.send.dy) <= 0.5 && Math.abs(m.val.dy) <= 0.5 && Math.abs(m.note.dy) <= 0.5 && errs.length === 0, { w, wo, errs });
      }
      await ctx.close();
    }
  }

  console.log("\n[8f] a phone (iPhone 13): the chip opens its card, its reach over no control of the ticket");
  {
    const { ctx, p, errs } = await open(b, devices["iPhone 13"]);
    await ticket(p);
    const reach = await p.evaluate(() => {
      const chip = document.querySelector("#pf-t-print .badge.lim"), ctl = ["#pf-t-symbol", "#pf-t-look", ...[...document.querySelectorAll("#pf-t-sides button")].map((x) => `#pf-t-sides button[data-side="${x.dataset.side}"]`)];
      const hit = ctl.filter((s) => { const e = document.querySelector(s); if (!e) return false; const q = e.getBoundingClientRect(); return [[q.left + 2, q.top + 2], [q.left + q.width / 2, q.top + q.height / 2], [q.right - 2, q.bottom - 2], [q.right - 2, q.top + 2], [q.left + 2, q.bottom - 2]].some(([x, y]) => { const at = document.elementFromPoint(x, y); return at === chip || (chip && chip.contains(at)); }); });
      return { tap: chip?.getAttribute("role") === "button", over: hit };
    });
    await p.tap("#pf-t-print .badge.lim"); await p.waitForSelector("#lim-card", { timeout: 5000 }).catch(() => null);
    const card = await p.evaluate(() => { const c = document.getElementById("lim-card"); return c ? c.innerText.replace(/\s+/g, " ").trim() : null; });
    ck(`the chip takes a tap (${reach.tap}) and opens its card: "${(card ?? "").slice(0, 160)}…"; its reach covers no control (${reach.over.join(", ") || "none"})`, reach.tap && /LIMIT UP · ストップ高/.test(card ?? "") && /close of 20 Nov/.test(card ?? "") && /about 20 min late/.test(card ?? "") && reach.over.length === 0 && errs.length === 0, { reach, card, errs });
    await ctx.close();
  }

  await b.close();
  console.log(`\n${fails ? `✗ ${fails} check(s) failed` : "✓ all checks passed"} (${Math.round((Date.now() - t0) / 1000)} s)`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
