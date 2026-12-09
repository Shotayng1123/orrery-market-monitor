// IDX-4b (C/idx-workorder.md §3.5; the designer's §2.3, §2.4 and §2.5; W-6, W-7, W-8, D-R6, D-R7, D-R12): STAND-IN in
// words on the pages whose members are another list's (NASDAQ COMP, KOSPI and SHANGHAI COMP for everyone; TAIEX behind
// its switch), SHORT INTEREST's reason where no per-name short data is read, and TAIEX's page itself.
//   - A computer: no words on the strip, live's strip (since the layout check of 9 Dec 2026, I4b2-L1: the words drawn
//     after the count made the strip a line taller than main's for a frame or more after each change that resized its
//     room, the text size, COMPACT, the window, letters drawn wider, the picks; the second blocking finding on that
//     part, so it went back to live's behaviour, rule 16); live's badge in the panels' heads, its tooltip the sentence.
//     Checked at 1440x900, 1366x768 and 1280x720, text AUTO, S, M, L and XL, FULL and COMPACT; INTRADAY; with every
//     face DejaVu Sans and with every letter 0.5 px wider; and in every frame drawn (an observer told after each
//     frame's layout, before its paint, and a read after each paint) while the count's answer comes late and while the
//     text size, COMPACT, the window, the letters and the picks change: never a strip taller than without the words.
//   - A phone: a second line of the sticky head's as-of line, the badge and "for the index's members ›", which opens
//     the sheet "Stand-in"; left out wherever it would make the head taller than main's or cut a word (live's badge
//     stays): in a browser's tab at 430, 390 and 320, in the Home Screen app's frame at 393 and 320, and in the classic
//     layout (the computer's strip, no words) at 390 and 320; closed and INTRADAY, DejaVu Sans and letters 0.5 px
//     wider; and in every frame drawn (I4b2-L2) as the window widens from 320 to 393, 390 and 430 px and narrows back,
//     in the tab and the frame, and as the statistics' answer comes late and changes the as-of words.
//   Each line names, page by page, what is drawn (line, or – left out) and the room measured in px.
//   - The switch: everyone else's ^TWII opens #asset/%5ETWII and the INDEX picker offers main's pages; nothing of TWSE's
//     list reaches a screen. The preview account (here the local copy's om_idx = "1") gets #equities/taiex: ^TWII and
//     its drivers, every panel, the words with and without `members`, the count naming the list, KEY DATA; and (since
//     I4b-W1) beside TAIEX "members" only in the designer's three phrases and TWSE's list never "the index", in the
//     words drawn, the forms not drawn, tooltips and labels, on a computer (FULL and COMPACT) and a phone.
// Run from web/:  node e2e/run.cjs standin-words   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { MAIN_LABELS, HOME, DEJAVU, FACE, spaced, state, show, judge } = require("./ixroom.cjs");
const { keepFaces } = require("./faces.cjs");   // the page's faces from Google once per process, not once per fresh context (CI-4)
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 1800)}`); };
const PAGES = ["ixic", "kospi", "sse", "taiex"];
const NOTE = {
  ixic: "The Nasdaq 100's members stand in for the Nasdaq Composite's, whose count is not read here.",
  kospi: "The KOSPI 200's members stand in for the KOSPI's, whose count is not read here.",
  sse: "The SSE 180's members stand in for the Shanghai Composite's, whose count is not read here.",
};
const DATE = "\\d{1,2} [A-Z][a-z]{2} \\d{4}";
// TAIEX's sentence: M = members.n and the list's date (W-6); without `members`, "Companies from TWSE's list …"
const TAIEX_NOTE = new RegExp(`^41 companies from TWSE's list of listed companies \\(TWSE Open Data, dated ${DATE}\\) stand in for TAIEX's members, whose count is not read here\\.$`);
const TAIEX_NOTE0 = "Companies from TWSE's list of listed companies (TWSE Open Data) stand in for TAIEX's members, whose count is not read here.";
const noteOk = (id, t, members = true) => (id === "taiex" ? (members ? TAIEX_NOTE.test(t ?? "") : t === TAIEX_NOTE0) : t === NOTE[id]);
// the words §0.1 forbids on any screen: a licence, "personal use" on TWSE's line, an eligibility rule, "members" for TWSE's
const FORBID = /OGDL|Open Government Data|政府資料開放|licen[cs]|eligib|TWSE (constituents|names)|of [\d,]+ TWSE listed companies members|\d+ of \d+ members priced/i;
// beside TAIEX, "members" only in the designer's three phrases (§2.3, §2.4: the sentence's "TAIEX's members, whose count
// is not read here", the members line "members: TWSE Open Data…", the phone's "for the index's members ›"), and TWSE's list
// never "the index" (I4b-W1: D-R6 outside the count, §0.1): in the words drawn, the forms not drawn, tooltips and labels
const MEMBERS_OK = /TAIEX's members, whose count is not read here|\bmembers: TWSE Open Data\b|for the index's members ›/g;
const listWordsBad = (ws) => [...new Set(ws.flatMap((t) => { const s = t.replace(MEMBERS_OK, "‹ok›"), out = []; for (const m of s.matchAll(/\bmembers?\b|\b(left|over|joined) the index\b/gi)) out.push(s.slice(Math.max(0, m.index - 60), m.index + 30).replace(/\s+/g, " ").trim()); return out; }))];
// every word of the page: the text drawn, each text node (a form not drawn too) and every tooltip, label and alt text
const allWords = (p) => p.evaluate(() => {
  const out = [document.body.innerText], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = w.nextNode(); n; n = w.nextNode()) out.push(n.nodeValue);
  for (const e of document.querySelectorAll("[title],[aria-label],[placeholder],[alt]")) for (const a of ["title", "aria-label", "placeholder", "alt"]) { const v = e.getAttribute(a); if (v) out.push(v); }
  return out;
});
// nothing of TWSE's list with the switch off
const TWSE_LIST = /TWSE Open Data|TWSE listed companies|TWSE's list|Formosa Stand-in|TAIEX's members/;
// TAIEX's drivers as a phone's rows name them (lib/short.ts): ^SOX, TWD=X, NQ=F and ^KS11
const PHONE_DRIVERS = ["SOX", "USD/TWD", "NDX fut", "KOSPI"];

// ---- in the page: the strip (a computer, and the classic layout on a phone): live's, with no STAND-IN words ----
function stripIn() {
  const strip = document.querySelector("#grid > .c12:not(.panel)"), si = strip?.querySelector("#eq-standin");
  const badges = [...document.querySelectorAll("#grid .panel .badge.proxy")].filter((b) => b.textContent === "STAND-IN").map((b) => b.getAttribute("title"));
  const ox = document.documentElement.scrollWidth - innerWidth;
  if (!strip) return { none: true, badges, ox };
  const H = () => Math.round(strip.getBoundingClientRect().height * 10) / 10;
  const drawn = H(), shown = !!si && si.getClientRects().length > 0, words = shown ? si.innerText.replace(/\s+/g, " ").trim() : null;
  // the strip without any words of a STAND-IN part (main's strip: the picks and the count as drawn), in this task
  let out = drawn; if (si) { const was = si.style.display; si.style.display = "none"; out = H(); si.style.display = was; }
  return { si: !!si, shown, words, text: strip.innerText.replace(/\s+/g, " ").trim(), drawn, out, badges, term: document.body.classList.contains("term"), ox };
}
// ---- in the page, from the first frame: the strip, or the phone's head, as drawn in every frame (I4b2-L1, I4b2-L2) ----
// An observer of a 1-px element resized in each frame's animation callback is told in every frame after its layout and
// before its paint (made before the page's own observers, so told first: the page measures in its animation callbacks,
// before layout, or after a later one); a message posted from each animation callback is read after that frame's paint.
// Each read: the height drawn, whether STAND-IN words are drawn, and the height with them left out ("out", in the same
// task, so nothing is drawn or observed), and on a phone whether the line would fit ("fits": no taller, nothing cut).
// A read after a paint is of that paint only while the window has the size the frame was drawn at: a window resized
// between a paint and that read (setViewportSize's change arrives as a task of its own) is laid out by the read itself
// at the new size before any frame draws it, its resize event and its measure still to come. Such a read is kept,
// marked `moved`, and judged by nothing; the next frame's reads are of what is drawn at the new size (seen on the
// fixed page: a read at 430 px, of a frame painted at 320, laid out the line's 320-px decision; the frame after, the
// first drawn at 430 px, had the line left out before its paint: C/I4b3/probe/frame393.cjs)
function frames() {
  const r1 = (x) => Math.round(x * 10) / 10, rec = (window.__fr = []), sizeAt = {};
  const read = (k, fr) => {
    const strip = document.querySelector("#grid > .c12:not(.panel)"), head = document.querySelector(".mp .mp-head");
    const o = { k, t: Math.round(performance.now()), w: innerWidth }, size = `${innerWidth}x${innerHeight}`;
    if (k === "pre") sizeAt[fr] = size; else if (sizeAt[fr] !== undefined && sizeAt[fr] !== size) o.moved = true;
    if (strip) {
      const si = strip.querySelector("#eq-standin"), H = () => r1(strip.getBoundingClientRect().height);
      o.h = H(); o.words = !!si && si.getClientRects().length > 0; o.page = document.querySelector('.panel[data-k="eq-index"] .phead .t')?.textContent ?? null;
      if (o.words) { const was = si.style.display; si.style.display = "none"; o.out = H(); si.style.display = was; } else o.out = o.h;
    } else if (head) {
      const ph = head.querySelector(".si-ph"), H = () => r1(head.getBoundingClientRect().height); if (!ph) return;
      const line = ph.querySelector(".si-line"), asof = head.querySelector(".mp-asof"), cut = () => [asof, line].some((e) => !!e && e.scrollWidth > e.clientWidth + 0.5);
      const was = ph.classList.contains("ix-no"); o.h = H(); o.words = !was; o.page = document.querySelector(".mp-sec > h2 > span")?.textContent ?? null; o.asof = (asof?.firstChild?.textContent ?? "").slice(0, 24);
      ph.classList.add("ix-no"); o.out = H(); ph.classList.remove("ix-no"); const withIt = H(), cutWith = cut(); ph.classList.toggle("ix-no", was);
      o.fits = withIt <= o.out + 0.5 && !cutWith;
    } else return;
    rec.push(o);
  };
  let f = 0, tick = null;
  const pf = new ResizeObserver(() => read("pre", f));
  const mc = new MessageChannel(); mc.port1.onmessage = (e) => read("post", e.data);
  const loop = () => { f++;
    if (!tick && document.body) { tick = document.createElement("div"); tick.style.cssText = "position:fixed;left:-20px;top:0;height:1px;width:1px;visibility:hidden;pointer-events:none"; document.body.appendChild(tick); pf.observe(tick); }
    if (tick) { if (!tick.isConnected) document.body.appendChild(tick); tick.style.width = (f % 2 ? 2 : 1) + "px"; }
    mc.port2.postMessage(f); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
// the frames read since `t0` (performance.now() in the page), and those drawn taller than with the words left out
const framesSince = (p, t0) => p.evaluate((t0) => (window.__fr ?? []).filter((r) => r.t >= t0), t0);
const nowIn = (p) => p.evaluate(() => performance.now());
// after a change: its 700 ms, and then, where the page drew fewer frames in that time (a page or COMPACT drawn anew),
// until five frames have been read before their paint and five after (at most 5 s more; fewer still fail the check)
const settle = async (p, t0) => { await p.waitForTimeout(700); await p.waitForFunction((t0) => { const f = (window.__fr ?? []).filter((r) => r.t >= t0); return f.filter((r) => r.k === "pre").length >= 5 && f.filter((r) => r.k === "post").length >= 5; }, t0, { timeout: 5000 }).catch(() => undefined); };
const tallerOf = (fr) => fr.filter((r) => !r.moved && r.words && r.h > r.out + 0.5);
const spells = (xs) => { const out = []; for (const r of xs) { const l = out[out.length - 1]; if (l && l.h === r.h && l.out === r.out && r.t - l.to <= 120) { l.to = r.t; l.n++; } else out.push({ h: r.h, out: r.out, w: r.w, page: r.page, from: r.t, to: r.t, n: 1 }); } return out.map((x) => `${x.h} px where ${x.out} px without the words (${x.page}, ${x.w} px wide), ${x.n} read(s) over ${x.to - x.from} ms`); };
// ---- in the page: the phone head's line ----
function phoneIn() {
  const head = document.querySelector(".mp-head"), asof = head?.querySelector(".mp-asof"), ph = head?.querySelector(".si-ph"), line = ph?.querySelector(".si-line"), badge = ph?.querySelector(".si-badge");
  const ox = document.documentElement.scrollWidth - innerWidth;
  if (!head || !ph || !line) return { none: true, ph: !!ph, ox };
  const H = () => Math.round(head.getBoundingClientRect().height * 10) / 10;
  const cut = () => [asof, line, ...line.children].some((e) => e.scrollWidth > e.clientWidth + 0.5);
  const first = () => Math.round((document.querySelector(".mp-sec")?.getBoundingClientRect().top ?? -1) * 10) / 10;
  const was = ph.classList.contains("ix-no"), drawn = H(), drawnFirst = first();
  ph.classList.add("ix-no"); const live = H(), liveFirst = first(), liveText = asof.innerText.replace(/\s+/g, " ").trim();
  ph.classList.remove("ix-no"); const withIt = H(), cutWith = cut(), room = Math.round(asof.clientWidth * 10) / 10, words = line.innerText.replace(/\s+/g, " ").trim();
  const rg = document.createRange(); rg.selectNodeContents(line); const need = Math.round(rg.getBoundingClientRect().width * 10) / 10;
  // the tap area: the points 21 px above and 17 px below the middle of the line open it; the INDEX picker stays its own
  const r = line.getBoundingClientRect(), x = r.left + Math.min(r.width / 2, 60), y = r.top + r.height / 2;
  const tap = [-21, 0, 17].every((dy) => { const hit = document.elementFromPoint(x, y + dy); return !!hit && (hit === line || line.contains(hit)); });
  const sel = head.querySelector(".pick select"), sr = sel?.getBoundingClientRect(), selHit = sr ? document.elementFromPoint(sr.left + sr.width / 2, sr.top + sr.height / 2) : null;
  const pickOwn = !sel || !!selHit && (selHit === sel || sel.contains(selHit) || selHit.closest(".pick") === sel.closest(".pick"));
  ph.classList.toggle("ix-no", was);
  const b = badge && badge.getClientRects().length > 0;
  return { shown: !was, drawn, live, withIt, cutWith, need, room, words, liveText, tap, pickOwn, shift: Math.round((drawnFirst - liveFirst) * 10) / 10,
    badgeShown: !!b, badgeTip: badge?.getAttribute("title") ?? null, lineTip: line.getAttribute("title"), ox };
}

// the verdicts
function stripBad(id, s, { members = true } = {}) {
  const bad = [];
  if (s.none) return [`no strip (${JSON.stringify(s)})`];
  // live's strip: no STAND-IN part on it, drawn or left out, and none of its words
  if (s.si) bad.push(`STAND-IN words on the strip${s.shown ? ` drawn, "${s.words}"` : " (left out)"}`);
  if (/stand in|STAND-IN/i.test(s.text)) bad.push(`the strip says "${s.text}"`);
  if (s.drawn > s.out + 0.5) bad.push(`strip ${s.drawn} px drawn, ${s.out} px without the words`);
  // live's badge stays in the panels' heads, its tooltip the sentence
  if (!s.badges.length || !s.badges.every((t) => noteOk(id, t, members))) bad.push(`panel badges ${JSON.stringify(s.badges)}`);
  if (s.ox > 0) bad.push(`${s.ox} px sideways`);
  return bad;
}
function phoneBad(id, s, { members = true } = {}) {
  const bad = [];
  if (s.none) return [`no STAND-IN in the head (${JSON.stringify(s)})`];
  if (s.drawn > s.live + 0.5) bad.push(`head ${s.drawn} px drawn, main's form ${s.live} px`);
  // the page below the head is never lower than in main's form (the line, 15 px, is up to 1 px shorter than the
  // badge's wrapped line it replaces: the sections may rise by that much, never fall)
  if (s.shift > 0.5) bad.push(`the first section ${s.shift} px lower than in main's form`);
  const fits = s.withIt <= s.live + 0.5 && !s.cutWith;
  if (s.shown && !fits) bad.push(`line shown though it costs ${Math.round((s.withIt - s.live) * 10) / 10} px or cuts`);
  if (!s.shown && fits) bad.push("line left out though it fits");
  if (s.words !== "STAND-IN for the index's members ›") bad.push(`line "${s.words}"`);
  if (s.shown && (!s.tap || !s.pickOwn)) bad.push(`tap area ${s.tap ? "" : "under 44 px"}${s.pickOwn ? "" : " over the INDEX picker"}`);
  if (s.shown === s.badgeShown) bad.push(`live's badge ${s.badgeShown ? "drawn beside the line" : "missing"}`);
  if (!noteOk(id, s.badgeTip, members)) bad.push(`badge tooltip "${s.badgeTip}"`);
  // live's form: the as-of words and the badge, nothing more
  if (!/STAND-IN$/.test(s.liveText) || /for the index's/.test(s.liveText)) bad.push(`live's form "${s.liveText}"`);
  if (s.ox > 0) bad.push(`${s.ox} px sideways`);
  return bad;
}
const stripLine = (rows) => rows.map(([id, s]) => `${id} ${s.none ? "?" : `${s.si ? (s.shown ? "WORDS" : "part") : "–"}(strip ${s.drawn} px, ${s.badges.length} badge${s.badges.length === 1 ? "" : "s"})`}`).join(" ");
const phoneLine = (rows) => rows.map(([id, s]) => `${id} ${s.none ? "?" : s.shown ? "line" : "–"}(head ${s.drawn}, main's ${s.live}, with the line ${s.withIt}${s.cutWith ? " cut" : ""}; line ${s.need} of ${s.room})`).join(" ");

// the switch, per page and at once (lib/indices.ts asks it at each look): "0" off, "1" the preview account
const setIdx = (p, on) => p.evaluate((on) => { try { localStorage.setItem("om_idx", on ? "1" : "0"); } catch {} }, on);
async function visit(p, phone, wide, read) {
  const rows = [];
  for (const id of PAGES) {
    await setIdx(p, id === "taiex");
    await show(p, id, phone);
    if (wide === "spaced") { await spaced(p); await p.waitForTimeout(250); }
    rows.push([id, await p.evaluate(read)]);
  }
  return rows;
}
async function ctxFor(b, opts, { prefs = null, live = false, wide = null, frame = false, v2 = null, members = true } = {}) {
  const ctx = await b.newContext(opts); await keepFaces(ctx);
  if (frame) await ctx.addInitScript(HOME);
  if (wide === "dejavu") await ctx.addInitScript(FACE, DEJAVU);
  await ctx.addInitScript(([pr, live, v2, members]) => { try { if (pr) localStorage.setItem("om_prefs", JSON.stringify(pr)); if (live) localStorage.setItem("om_mock_live", "1"); if (v2 != null) localStorage.setItem("om_phone_v2", v2); if (!members) localStorage.setItem("om_mock_members", "0"); localStorage.setItem("om_mock_twii", "1"); } catch {} }, [prefs, live, v2, members]);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  return { ctx, p, errs };
}
const ready = async (p, phone) => { await p.waitForSelector(phone ? ".mp-note.first" : "#grid .panel[data-k='eq-screener'] table", { timeout: 15000 }).catch(() => undefined); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); };
const pool = async (items, n, fn) => { const out = new Array(items.length); let next = 0; await Promise.all(Array.from({ length: n }, async () => { for (let i = next++; i < items.length; i = next++) out[i] = await fn(items[i]).catch((e) => ({ rows: [], bad: [String(e && e.message || e).split("\n")[0]], errs: [] })); })); return out; };
const pickLabels = (p) => p.evaluate(() => { const s = [...document.querySelectorAll(".pick")].find((x) => /^index$/i.test(x.querySelector(".lbl")?.textContent ?? ""))?.querySelector("select"); return s ? [...s.options].map((o) => o.textContent) : null; });
const bodyText = (p) => p.evaluate(() => document.body.innerText);

(async () => { const b = await chromium.launch(); const t0 = Date.now();
  // ---------- a computer: the strip ----------
  console.log("\n[a computer: live's strip, with no STAND-IN words (left out since the layout check of 9 Dec 2026, rule 16), never taller than without them; live's badge in the panels' heads, its tooltip the sentence]");
  {
    const SIZES = [[1440, 900], [1366, 768], [1280, 720]].flatMap(([w, h]) => ["AUTO", "S", "M", "L", "XL"].flatMap((size) => [false, true].map((compact) => ({ w, h, size, compact }))));
    const MORE = [{ w: 1440, h: 900, size: "AUTO", compact: false, live: true }, { w: 1440, h: 900, size: "AUTO", compact: true, live: true }, { w: 1280, h: 720, size: "XL", compact: false, live: true }, { w: 1280, h: 720, size: "XL", compact: true, live: true },
      ...[[1440, 900, "AUTO", false], [1280, 720, "XL", false], [1440, 900, "AUTO", true]].flatMap(([w, h, size, compact]) => [{ w, h, size, compact, wide: "dejavu" }, { w, h, size, compact, wide: "spaced" }])];
    const all = [...SIZES, ...MORE];
    const out = await pool(all, 4, async (c) => {
      const { ctx, p, errs } = await ctxFor(b, { viewport: { width: c.w, height: c.h } }, { prefs: { size: c.size, compact: c.compact, v: 2 }, live: c.live, wide: c.wide });
      try {
        await p.goto(MOCK + "#equities/ixic", { waitUntil: "networkidle" }); await ready(p, false);
        const rows = await visit(p, false, c.wide, stripIn);
        const bad = rows.flatMap(([id, s]) => stripBad(id, s).map((x) => `${id}: ${x}`));
        return { rows, bad, errs, main: [...new Set(rows.map(([, s]) => s.out))] };
      } finally { await ctx.close(); }
    });
    all.forEach((c, i) => { const r = out[i], where = `${c.w}x${c.h} ${c.size} ${c.compact ? "COMPACT" : "FULL"}${c.live ? ", INTRADAY" : ""}${c.wide === "dejavu" ? ", DejaVu Sans" : c.wide === "spaced" ? ", letters 0.5 px wider" : ""}`;
      ck(`${where}: the strip ${r.main?.join("/") ?? "?"} px, live's, with no STAND-IN words; by page (words on the strip, or –; the badges in the panels' heads) ${stripLine(r.rows)}`, r.bad.length === 0 && r.errs.length === 0 && r.rows.length === PAGES.length, { bad: r.bad, errs: r.errs }); });
    // a page that is no stand-in draws no words; TAIEX's without `members`: "Companies from TWSE's list …", no count
    const { ctx, p, errs } = await ctxFor(b, { viewport: { width: 1440, height: 900 } }, { prefs: { size: "AUTO", compact: false, v: 2 } });
    await p.goto(MOCK + "#equities/spx", { waitUntil: "networkidle" }); await ready(p, false);
    const plain = [];
    for (const id of ["topix", "nk225", "spx", "hsi"]) { await setIdx(p, false); await show(p, id, false); plain.push([id, await p.evaluate(() => document.querySelectorAll("#eq-standin").length + [...document.querySelectorAll("#grid .badge")].filter((x) => x.textContent === "STAND-IN").length)]); }
    ck(`a page whose members are its own draws no STAND-IN words or badge (${plain.map(([id, n]) => `${id} ${n}`).join(", ")})`, plain.every(([, n]) => n === 0) && errs.length === 0, { plain, errs }); await ctx.close();
    const x = await ctxFor(b, { viewport: { width: 1440, height: 900 } }, { prefs: { size: "AUTO", compact: false, v: 2 }, members: false });
    await x.p.goto(MOCK + "#equities/spx", { waitUntil: "networkidle" }); await ready(x.p, false); await setIdx(x.p, true); await show(x.p, "taiex", false);
    const s0 = await x.p.evaluate(stripIn), cnt0 = await x.p.evaluate(() => { const c = document.querySelector(".ix-cnt"); return c && c.getClientRects().length ? c.textContent : null; }), ml0 = await x.p.locator("#eq-members-src").innerText().catch(() => null), lw0 = listWordsBad(await allWords(x.p));
    ck(`TAIEX's page with a server from before IDX-1a-1 (no \`members\`): the badge's sentence "${s0.badges?.[0]}", no words on the strip (${stripLine([["taiex", s0]])}), no count (${cnt0}), the members line "${ml0}"; "members" only in the designer's phrases and no "the index" for TWSE's list (${lw0.join("; ") || "none"})`, stripBad("taiex", s0, { members: false }).length === 0 && cnt0 === null && ml0 === "members: TWSE Open Data, listed companies" && lw0.length === 0 && x.errs.length === 0, { bad: stripBad("taiex", s0, { members: false }), cnt0, ml0, lw0, errs: x.errs }); await x.ctx.close();
    // In every frame drawn while the strip's room changes without the page drawing its words again (I4b2-L1 of the
    // layout check of 9 Dec 2026): the count's answer after the first drawing (the mock's `om_mock_hold`, let go on cue),
    // the pages, the window, the text size, COMPACT, letters drawn wider, and at 1,280 x 720 with text L on SHANGHAI COMP
    // the picks narrowed (1D, σ 1M), the page left and opened again, and the picks widened (12M, σ 12M). Each frame is
    // read before its paint and after it (frames() above); none may draw STAND-IN words on the strip, and none a strip
    // taller than without them. e883751's words, decided again only in the frame after such a change, drew the strip a
    // line taller (48.6 px where main's is 30 at text M) for one frame or more at each of them
    const size = (p, k) => p.evaluate((k) => { const sel = document.querySelector("#sz-ctl select"); if (!sel) return "no text size"; sel.value = k; sel.dispatchEvent(new Event("change", { bubbles: true })); return "ok"; }, k);
    const compact = (p) => p.evaluate(() => { const c = document.querySelector("#cmp-ctl"); if (!c) return "no COMPACT"; c.click(); return "ok"; });
    const pick = (p, label, value) => p.evaluate(([label, value]) => { const strip = document.querySelector("#grid > .c12:not(.panel)"), pk = [...(strip?.querySelectorAll(".pick") ?? [])].find((x) => x.querySelector(".lbl")?.textContent?.trim().toLowerCase() === label.toLowerCase()), sel = pk?.querySelector("select"); if (!sel) return `no ${label}`; sel.value = value; sel.dispatchEvent(new Event("change", { bubbles: true })); return "ok"; }, [label, value]);
    const page = (p, id) => p.evaluate((id) => { location.hash = `equities/${id}`; return "ok"; }, id);
    const seqs = [
      { where: "1440x900 AUTO FULL", w: 1440, h: 900, size: "AUTO", start: "ixic", hold: true, steps: [
        ["page KOSPI", (p) => page(p, "kospi")], ["page SHANGHAI COMP", (p) => page(p, "sse")], ["page NASDAQ COMP", (p) => page(p, "ixic")],
        ["window 1366x768", (p) => p.setViewportSize({ width: 1366, height: 768 })], ["window 1280x720", (p) => p.setViewportSize({ width: 1280, height: 720 })], ["window 1440x900", (p) => p.setViewportSize({ width: 1440, height: 900 })],
        ...["S", "M", "L", "XL", "AUTO"].map((k) => [`text ${k}`, (p) => size(p, k)]), ["COMPACT on", (p) => compact(p)], ["COMPACT off", (p) => compact(p)], ["letters 0.5 px wider", (p) => spaced(p)]] },
      { where: "1280x720 L FULL", w: 1280, h: 720, size: "L", start: "sse", steps: [
        ["period 1D", (p) => pick(p, "Period", "1D")], ["σ 1M", (p) => pick(p, "σ window", "m1")], ["page KOSPI (picks narrow)", (p) => page(p, "kospi")], ["page SHANGHAI COMP (picks narrow)", (p) => page(p, "sse")],
        ["period 12M", (p) => pick(p, "Period", "12M")], ["σ 12M", (p) => pick(p, "σ window", "m12")]] },
    ];
    // (the two sequences side by side, each in its own context, their checks printed in order: the suite's time stays
    // inside the runner's six minutes a suite with the other suites running beside it)
    const seqOut = await pool(seqs, 2, async (q) => {
      const res = [], { ctx, p, errs } = await ctxFor(b, { viewport: { width: q.w, height: q.h } }, { prefs: { size: q.size, compact: false, v: 2 } });
      try {
        await ctx.addInitScript(frames);
        if (q.hold) await ctx.addInitScript(() => { try { localStorage.setItem("om_mock_hold", "index_stats"); } catch {} });
        await p.goto(MOCK + `#equities/${q.start}`, { waitUntil: "networkidle" });
        const steps = [];
        if (q.hold) steps.push(["the count's answer after the first drawing", async (p) => { await p.waitForSelector("#grid > .c12:not(.panel) .pick", { timeout: 15000 }).catch(() => undefined); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); return p.evaluate(() => (typeof window.__omLetGo === "function" && !document.querySelector("#grid > .c12:not(.panel) .ix-cnt") ? (window.__omLetGo(), "ok") : "not held")); }]);
        else { await ready(p, false); }
        for (const [name, fn] of [...steps, ...q.steps]) {
          const t0 = await nowIn(p), r = await fn(p);
          await settle(p, t0);
          if (/^page/.test(name) || /answer/.test(name)) await p.waitForSelector("#grid .panel[data-k='eq-screener'] table", { timeout: 8000 }).catch(() => undefined);
          const fr = await framesSince(p, t0), s = await p.evaluate(stripIn), id = { "NASDAQ COMP": "ixic", KOSPI: "kospi", "SHANGHAI COMP": "sse" }[fr[fr.length - 1]?.page] ?? q.start;
          const bad = [...(r === "ok" || r === undefined ? [] : [`${name}: ${r}`]), ...stripBad(id, s)];
          const words = fr.filter((x) => x.words), taller = tallerOf(fr), pre = fr.filter((x) => x.k === "pre").length, post = fr.length - pre;
          if (pre < 5 || post < 5) bad.push(`too few frames read (${pre} before paint, ${post} after)`);
          if (words.length) bad.push(`STAND-IN words drawn on the strip in ${words.length} of ${fr.length} reads`);
          for (const t of spells(taller)) bad.push(`drawn ${t}`);
          res.push([`${q.where} → ${name}: in each of the ${pre} frames read before their paint and ${post} after, the strip ${[...new Set(fr.map((x) => x.h))].join("/")} px, live's, no STAND-IN words, never taller than without them (${taller.length} taller); settled ${s.drawn} px on ${fr[fr.length - 1]?.page ?? "?"}`, bad.length === 0 && errs.length === 0, { bad: bad.slice(0, 8), errs: [...errs] }]);
        }
      } catch (e) { res.push([`${q.where}: the strip in every frame drawn`, false, String(e && e.message || e).split("\n")[0]]); } finally { await ctx.close(); }
      return res;
    });
    seqOut.forEach((res, i) => (Array.isArray(res) ? res : [[`${seqs[i].where}: the strip in every frame drawn`, false, res]]).forEach(([n, ok, d]) => ck(n, ok, d)));
  }

  // ---------- a phone: the head's second line ----------
  console.log("\n[a phone: the line \"STAND-IN for the index's members ›\" under the as-of words, only where the head keeps main's height and nothing is cut; the classic layout's strip as a computer's]");
  {
    const PH = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices["iPhone 13"].userAgent });
    const cases = [["tab 430", PH(430, 932), "tab"], ["tab 390", PH(390, 844), "tab"], ["tab 320", PH(320, 568), "tab"], ["frame 393", PH(393, 852), "frame"], ["frame 320", PH(320, 568), "frame"], ["classic 390", PH(390, 844), "classic"], ["classic 320", PH(320, 568), "classic"]];
    const runs = [...cases.flatMap(([n, o, l]) => [{ n, o, l, live: false }, { n, o, l, live: true }]), ...cases.filter(([n]) => ["tab 390", "tab 320", "frame 393", "classic 320"].includes(n)).flatMap(([n, o, l]) => [{ n, o, l, wide: "dejavu" }, { n, o, l, wide: "spaced" }])];
    const out = await pool(runs, 4, async (r) => {
      const phone = r.l !== "classic", { ctx, p, errs } = await ctxFor(b, r.o, { live: r.live, wide: r.wide, frame: r.l === "frame", v2: phone ? "1" : "0" });
      try {
        await p.goto(MOCK + "#equities/ixic", { waitUntil: "networkidle" }); await ready(p, phone);
        const rows = await visit(p, phone, r.wide, phone ? phoneIn : stripIn);
        const bad = rows.flatMap(([id, s]) => (phone ? phoneBad(id, s) : stripBad(id, s)).map((x) => `${id}: ${x}`));
        return { rows, bad, errs, phone };
      } finally { await ctx.close(); }
    });
    runs.forEach((r, i) => { const x = out[i], where = `${r.n}${r.live ? ", INTRADAY" : r.wide ? "" : ", closed"}${r.wide === "dejavu" ? ", DejaVu Sans" : r.wide === "spaced" ? ", letters 0.5 px wider" : ""}`;
      ck(`${where}: by page ${x.phone === false ? `(the strip: form; room, long, short px) ${stripLine(x.rows)}` : `(line drawn or –; head px, with the line; the line's width of the as-of line's) ${phoneLine(x.rows)}`}`, x.bad.length === 0 && x.errs.length === 0 && x.rows.length === PAGES.length, { bad: x.bad, errs: x.errs }); });
    // the sheet: where the line is drawn, a tap opens "Stand-in" with the sentence and the members line; Back and ✕ close it
    for (const id of ["kospi", "taiex"]) {
      const { ctx, p, errs } = await ctxFor(b, PH(320, 568), { v2: "1" });
      await p.goto(MOCK + "#equities/ixic", { waitUntil: "networkidle" }); await ready(p, true); await setIdx(p, id === "taiex"); await show(p, id, true);
      const s = await p.evaluate(phoneIn), hash = await p.evaluate(() => location.hash);
      if (!s.shown) { ck(`${id} at 320: the line is drawn, to open its sheet`, false, s); await ctx.close(); continue; }
      await p.locator("#eq-standin-line").tap(); await p.waitForTimeout(400);
      const sh = await p.evaluate(() => ({ t: document.querySelector(".sheet .sheet-head .t")?.textContent ?? null, note: document.querySelector("#si-note")?.textContent ?? null, members: document.querySelector("#si-members")?.textContent ?? null }));
      await p.goBack(); await p.waitForTimeout(400);
      const afterBack = await p.evaluate(() => ({ open: !!document.querySelector(".sheet"), hash: location.hash }));
      await p.locator("#eq-standin-line").tap(); await p.waitForTimeout(400); await p.locator(".sheet .x").tap(); await p.waitForTimeout(400);
      const afterX = await p.evaluate(() => ({ open: !!document.querySelector(".sheet"), hash: location.hash }));
      const want = id === "taiex" ? new RegExp(`^members: TWSE Open Data, listed companies, dated ${DATE}$`) : new RegExp(`^members: Korean Wikipedia's list, read ${DATE} \\(not the index publisher's\\)$`);
      ck(`${id} at 320: the line opens the sheet "${sh.t}" with "${sh.note}" and "${sh.members}"; Back closes it (${afterBack.hash}) and so does ✕ (${afterX.hash})`, sh.t === "Stand-in" && noteOk(id, sh.note) && want.test(sh.members ?? "") && !afterBack.open && afterBack.hash === hash && !afterX.open && afterX.hash === hash && errs.length === 0, { sh, afterBack, afterX, hash, errs });
      await ctx.close();
    }
    // In every frame drawn as the window changes width (I4b2-L2 of the layout check of 9 Dec 2026): at 320 px the line is
    // drawn where the as-of words wrap anyway; widened to 393, 390 or 430 they fit on one line, and the line drawn there
    // makes the head a line taller (124.3 px where main's is 104.1). e883751 decided again only in the frame after the
    // widening, so that frame was drawn with the line (73 to 169 ms here). Now the page decides in the frame that first
    // draws the new width, before its layout. Each frame is read before its paint and after it (frames() above): none
    // may draw the head taller than with the line left out (live's form, the badge)
    const W = { 430: 932, 393: 852, 390: 844, 320: 568 };
    const widen = async (lay) => {
      const res = [], { ctx, p, errs } = await ctxFor(b, PH(320, 568), { frame: lay === "frame", v2: "1" });
      try {
        await ctx.addInitScript(frames);
        await p.goto(MOCK + "#equities/ixic", { waitUntil: "networkidle" }); await ready(p, true);
        const steps = [["393 px", 393], ["320 px", 320], ["430 px", 430], ["KOSPI", "kospi"], ["320 px", 320], ["390 px", 390], ["SHANGHAI COMP", "sse"], ["320 px", 320], ["430 px", 430]];
        for (const [name, x] of steps) {
          const t0 = await nowIn(p);
          if (typeof x === "number") await p.setViewportSize({ width: x, height: W[x] }); else await show(p, x, true);
          await settle(p, t0);
          const fr = await framesSince(p, t0), s = await p.evaluate(phoneIn), page = fr[fr.length - 1]?.page, id = { "NASDAQ COMP": "ixic", KOSPI: "kospi", "SHANGHAI COMP": "sse" }[page] ?? "ixic";
          const taller = tallerOf(fr), pre = fr.filter((r) => r.k === "pre").length, post = fr.length - pre, bad = phoneBad(id, s);
          if (pre < 5 || post < 5) bad.push(`too few frames read (${pre} before paint, ${post} after)`);
          for (const t of spells(taller)) bad.push(`drawn ${t}`);
          res.push([`${lay} ${name === "KOSPI" || name === "SHANGHAI COMP" ? `page ${name}` : `window ${name} wide`}: in each of the ${pre} frames read before their paint and ${post} after (${fr.filter((r) => r.moved).length} of them read after the window moved, of no painted frame), the head ${[...new Set(fr.filter((r) => !r.moved).map((r) => r.h))].join("/")} px, never taller than with the line left out (${taller.length} taller); settled on ${page}: line ${s.shown ? "drawn" : "left out"} (head ${s.drawn} px, main's form ${s.live} px)`, bad.length === 0 && errs.length === 0, { bad: bad.slice(0, 8), errs: [...errs] }]);
        }
      } catch (e) { res.push([`${lay}: the head in every frame as the window changes width`, false, String(e && e.message || e).split("\n")[0]]); } finally { await ctx.close(); }
      return res;
    };
    // The statistics' answer after the head was first drawn (the mock's `om_mock_hold`, let go on cue): "loading…" there,
    // then the as-of words, which wrap at 320 px (and with INTRADAY at 390). The line is decided again in the drawing
    // that brings the new as-of words (they are in its measure's key: components/StandIn.tsx), so no frame draws it left
    // out where it now fits, nor drawn where it would make the head taller (e883751 left it out for a frame or more)
    const late = async (c) => {
      const res = [], { ctx, p, errs } = await ctxFor(b, c.o, { frame: !!c.frame, live: !!c.live, v2: "1" });
      try {
        await ctx.addInitScript(frames); await ctx.addInitScript(() => { try { localStorage.setItem("om_mock_hold", "index_stats"); } catch {} });
        await p.goto(MOCK + `#equities/${c.id}`, { waitUntil: "networkidle" }); await p.waitForSelector(".mp-head .si-ph", { timeout: 15000 }).catch(() => undefined);
        await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
        const before = await p.evaluate(() => ({ asof: document.querySelector(".mp-head .mp-asof")?.firstChild?.textContent ?? null, cue: typeof window.__omLetGo === "function" }));
        const t0 = await nowIn(p); await p.evaluate(() => window.__omLetGo?.());
        await p.waitForSelector(".mp-note.first", { timeout: 8000 }).catch(() => undefined); await p.waitForTimeout(700);
        const fr = (await framesSince(p, t0)).filter((r) => !/^loading/.test(r.asof ?? "")), s = await p.evaluate(phoneIn);
        const bad = phoneBad(c.id, s), out = fr.filter((r) => !r.moved && !r.words && r.fits), taller = tallerOf(fr);
        if (before.asof !== "loading…" || !before.cue) bad.push(`not the sequence asked for: before the answer "${before.asof}", cue ${before.cue}`);
        if (!s.shown) bad.push("not the sequence asked for: the line is not drawn once the answer is in");
        if (fr.length < 5) bad.push(`too few frames read after the answer (${fr.length})`);
        if (out.length) bad.push(`the line left out though it fits in ${out.length} read(s) after the answer, the first at ${out[0].t - t0} ms after the cue (head ${out[0].h} px, "${out[0].asof}…")`);
        for (const t of spells(taller)) bad.push(`drawn ${t}`);
        res.push([`${c.n}, ${c.id}: the statistics' answer after the head was drawn ("${before.asof}" → "${fr[fr.length - 1]?.asof ?? "?"}…"): in each of the ${fr.length} frames read since, the line drawn where it fits and left out where it would cost height (${out.length} left out though it fits, ${taller.length} taller); settled: line ${s.shown ? "drawn" : "left out"}, head ${s.drawn} px, main's form ${s.live} px`, bad.length === 0 && errs.length === 0, { bad: bad.slice(0, 8), errs: [...errs] }]);
      } catch (e) { res.push([`${c.n}: the statistics' answer after the head was drawn`, false, String(e && e.message || e).split("\n")[0]]); } finally { await ctx.close(); }
      return res;
    };
    // (the five side by side, four at a time, each in its own context, their checks printed in order: the suite's time
    // stays inside the runner's six minutes a suite with the other suites running beside it)
    const jobs = [...["tab", "frame"].map((lay) => ({ n: lay, run: () => widen(lay) })), ...[{ n: "tab 320", o: PH(320, 568), id: "kospi" }, { n: "frame 320", o: PH(320, 568), id: "ixic", frame: true }, { n: "tab 390, INTRADAY", o: PH(390, 844), id: "sse", live: true }].map((c) => ({ n: c.n, run: () => late(c) }))];
    const jobOut = await pool(jobs, 4, (j) => j.run());
    jobOut.forEach((res, i) => (Array.isArray(res) ? res : [[`${jobs[i].n}: the head in every frame`, false, res]]).forEach(([n, ok, d]) => ck(n, ok, d)));
  }

  // ---------- SHORT INTEREST: the reason where no per-name short data is read (D-R12), the figures where it is ----------
  // "No page loses short data", held both ways (the words re-check's F2 of IDX-4b): the server sends FINRA's short-sale
  // volume for the two US lists, SP500 and NDX (api/index.ts indexStats), and the Tokyo pages read JPX's files
  // (jp_shorts); the local copy's mock answers the same (lib/mock.ts). So S&P 500, NASDAQ COMP and NASDAQ 100 (both on
  // NDX's list; NASDAQ 100 behind the switch) draw FINRA's figures, NIKKEI 225 and TOPIX JPX's, each with its source in
  // the head, and none of them a reason or live's "No short-volume data" in their place
  const FIGS = { spx: "FINRA", ixic: "FINRA", ndx: "FINRA", nk225: "JPX", topix: "JPX" };
  const shortIn = (phone) => {
    const T = (e) => (e ? e.innerText.replace(/\s+/g, " ").trim() : null);
    const box = phone ? [...document.querySelectorAll(".mp-sec")].find((s) => /^Short interest/.test(s.querySelector("h2 > span")?.textContent ?? "")) : document.querySelector('.panel[data-k="eq-short"]');
    if (!box) return null;
    const head = T(phone ? box.querySelector("h2") : box.querySelector(".phead")), e = box.querySelector(".empty"), all = T(box) ?? "";
    const kind = /short-volume share/i.test(all) ? "FINRA" : /short-selling share/i.test(all) ? "JPX" : null;
    // (the computer's heads are in capitals: innerText gives "SHORT-SELLING SHARE · 8 DEC 2026 43.0%")
    const value = (kind === "FINRA" ? /short-volume share\s*(\d+\.\d)%/i : /short-selling share · [^%]*?(\d+\.\d)%/i).exec(all)?.[1] ?? null;
    const rows = [...box.querySelectorAll("tbody tr")].filter((r) => [...r.cells].some((c) => /\d%$/.test(T(c) ?? ""))).length;
    return { empty: e ? T(e) : null, head, kind, value, rows };
  };
  const figsOk = (id, s) => !!s && s.empty === null && s.kind === FIGS[id] && s.value !== null && s.rows > 0 && (s.head ?? "").includes(FIGS[id]);
  console.log("\n[SHORT INTEREST: the reason where no per-name short data is read (KOSPI, HANG SENG, SHANGHAI COMP, TAIEX), and the figures where they are (FINRA's on S&P 500, NASDAQ COMP and NASDAQ 100; JPX's on NIKKEI 225 and TOPIX), on both layouts]");
  // (the two side by side, each in its own context, their checks printed in order: the suite's time stays inside the
  // runner's six minutes a suite with the other suites running beside it)
  const SI = [["computer 1440x900", { viewport: { width: 1440, height: 900 } }, false], ["iPhone 13", { ...devices["iPhone 13"] }, true]];
  const siOut = await pool(SI, 2, async ([where, opts, phone]) => {
    const res = [], ck = (n, ok, d) => res.push([n, ok, d]);
    const { ctx, p, errs } = await ctxFor(b, opts, { prefs: phone ? null : { size: "AUTO", compact: false, v: 2 }, v2: phone ? "1" : null });
    try {
    await p.goto(MOCK + "#equities/kospi", { waitUntil: "networkidle" }); await ready(p, phone);
    const got = [];
    for (const id of ["kospi", "hsi", "sse", "taiex", ...Object.keys(FIGS)]) {
      await setIdx(p, id === "taiex" || id === "ndx"); await show(p, id, phone);
      // (JPX's panel asks jp_shorts on its own: its figures, or an empty state other than its "Loading …", within 8 s)
      let s = null;
      for (let i = 0; i < 40; i++) { s = await p.evaluate(shortIn, phone); if (s && (s.kind !== null || (s.empty !== null && !/^Loading/.test(s.empty)))) break; await p.waitForTimeout(200); }
      got.push([id, s]);
    }
    const W = "No short data read for this market The Monitor reads no per-name short-selling source for this exchange.";
    const txt = await bodyText(p), reason = got.filter(([id]) => !FIGS[id]), figs = got.filter(([id]) => FIGS[id]);
    ck(`${where}: the reason where no per-name short data is read: ${reason.map(([id, s]) => `${id} "${s?.empty ?? (s ? `(figures: ${s.kind})` : null)}"`).join("; ")}`,
      reason.every(([, s]) => !!s && s.empty === W && s.kind === null) && !/Public per-name short data is not available|No short data for this market/.test(txt) && errs.length === 0, { reason, errs });
    ck(`${where}: the figures where they are read: ${figs.map(([id, s]) => `${id} ${s ? (s.empty !== null ? `"${s.empty}"` : `${s.kind} ${s.value}%, ${s.rows} rows, head "${(s.head ?? "").replace(/^(\d+ )?SHORT INTEREST /i, "").slice(0, 48)}"`) : "no box"}`).join("; ")}`,
      figs.every(([id, s]) => figsOk(id, s)) && errs.length === 0, { bad: figs.filter(([id, s]) => !figsOk(id, s)), errs });
    } catch (e) { res.push([`${where}: SHORT INTEREST's reason and figures`, false, String(e && e.message || e).split("\n")[0]]); } finally { await ctx.close(); }
    return res;
  });
  siOut.forEach((res, i) => (Array.isArray(res) ? res : [[`${SI[i][0]}: SHORT INTEREST's reason and figures`, false, res]]).forEach(([n, ok, d]) => ck(n, ok, d)));

  // ---------- the switch ----------
  // (the six side by side, three at a time, each in its own context, their checks printed in order under their heads:
  // the suite's time stays inside the runner's six minutes a suite with the other suites running beside it)
  const SW = [false, true].flatMap((on) => [["computer 1440x900", { viewport: { width: 1440, height: 900 } }, false], ["computer 1440x900 COMPACT", { viewport: { width: 1440, height: 900 } }, false], ["iPhone 13", { ...devices["iPhone 13"] }, true]].map(([where, opts, phone]) => ({ on, where, opts, phone })));
  const swOut = await pool(SW, 3, async ({ on, where, opts, phone }) => {
    const res = [], ck = (n, ok, d) => res.push([n, ok, d]);
      const compact = /COMPACT/.test(where), { ctx, p, errs } = await ctxFor(b, opts, { prefs: phone ? null : { size: "AUTO", compact, v: 2 }, v2: phone ? "1" : null });
    try {
      await ctx.addInitScript((on) => { try { localStorage.setItem("om_idx", on ? "1" : "0"); } catch {} }, on);
      // MARKETS' TAIEX row (om_mock_twii, as the live table has it)
      await p.goto(MOCK + (phone ? "?phone=new" : "") + "#market", { waitUntil: "networkidle" }); await p.waitForSelector(phone ? ".mp-row" : "table.mkt tbody tr.click", { timeout: 15000 }).catch(() => undefined); await p.waitForTimeout(500);
      let href = null;
      if (phone) { await p.locator(".mp-row", { hasText: "TAIEX" }).first().click().catch(() => undefined); await p.waitForTimeout(500); await p.locator(".mp-more", { hasText: "Open TAIEX's page" }).first().click({ timeout: 4000 }).catch(() => undefined); }
      else { const a = p.locator("table.mkt tbody tr.click a.lnk", { hasText: /^TAIEX$/ }).first(); href = await a.getAttribute("href", { timeout: 4000 }).catch(() => null); await a.click({ timeout: 4000 }).catch(() => undefined); }
      await p.waitForTimeout(1200);
      const at = await p.evaluate(() => ({ hash: location.hash, view: document.querySelector("#grid")?.dataset.view ?? null, eq: document.querySelector('.panel[data-k="eq-index"] .phead .t')?.textContent ?? document.querySelector(".mp-sec > h2 > span")?.textContent ?? null, asset: document.querySelector('.panel[data-k="in-chart"] .phead .t')?.textContent ?? document.querySelector(".mp-doc.asset h1")?.textContent ?? null }));
      if (on) ck(`${where}: MARKETS' TAIEX ${href ? `(${href}) ` : ""}opens #equities/taiex (${at.hash}, "${at.eq}")`, (phone || href === "#equities/taiex") && at.hash === "#equities/taiex" && at.eq === "TAIEX", { href, at });
      else ck(`${where}: MARKETS' TAIEX ${href ? `(${href}) ` : ""}opens #asset/%5ETWII, its instrument page, as on main (${at.hash}, "${at.asset}")`, (phone || href === "#asset/%5ETWII") && at.hash === "#asset/%5ETWII" && /^TAIEX$/i.test(at.asset ?? ""), { href, at });
      // KOSPI's drivers name ^TWII: its link goes where MARKETS' does
      await p.goto(MOCK + (phone ? "?phone=new" : "") + "#equities/kospi", { waitUntil: "networkidle" }); await ready(p, phone);
      // (a phone's driver row opens its page: "Open TAIEX's page ›"; a computer's drivers are tiles without a link)
      if (phone) { const drv = p.locator(".mp-sec", { has: p.locator('h2 > span:first-child:text-is("Drivers")') });
        await drv.locator(".mp-row", { hasText: "TAIEX" }).first().click().catch(() => undefined); await p.waitForTimeout(400); await drv.locator(".mp-more", { hasText: "Open TAIEX's page" }).first().click({ timeout: 4000 }).catch(() => undefined); await p.waitForTimeout(1000);
        const dh = await p.evaluate(() => location.hash);
        ck(`${where}: KOSPI's driver TAIEX opens ${dh}`, dh === (on ? "#equities/taiex" : "#asset/%5ETWII"), dh);
        await p.evaluate(() => { location.hash = "equities/kospi"; }); await p.waitForTimeout(800); }
      const labels = await pickLabels(p);
      // the old address and the new one
      await p.evaluate(() => { location.hash = "asset/%5ETWII"; }); await p.waitForTimeout(1000);
      const old = await p.evaluate(() => location.hash);
      await p.evaluate(() => { location.hash = "asset/%5ETWII/data"; }); await p.waitForTimeout(1000);
      const data = await p.evaluate(() => ({ hash: location.hash, t: document.querySelector('.panel[data-k="in-chart"] .phead .t')?.textContent ?? document.querySelector(".mp-doc.asset h1")?.textContent ?? null }));
      ck(`${where}: the INDEX picker offers ${labels?.join(" · ")}; #asset/%5ETWII ${on ? "is sent on to" : "stays"} ${old}; #asset/%5ETWII/data opens TAIEX's instrument page and stays (${data.hash}, "${data.t}")`,
        JSON.stringify(labels) === JSON.stringify(on ? [...MAIN_LABELS, "NASDAQ 100", "TAIEX"] : MAIN_LABELS) && old === (on ? "#equities/taiex" : "#asset/%5ETWII") && data.hash === "#asset/%5ETWII/data" && /^TAIEX$/i.test(data.t ?? ""), { labels, old, data });
      await p.evaluate(() => { location.hash = "equities/taiex"; }); await p.waitForTimeout(1500); await ready(p, phone);
      const eq = await p.evaluate(() => ({ hash: location.hash, t: document.querySelector('.panel[data-k="eq-index"] .phead .t')?.textContent ?? document.querySelector(".mp-sec > h2 > span")?.textContent ?? null }));
      if (!on) {
        // nothing of TWSE's list on any screen: every EQUITIES page, the default one #equities/taiex opens, MARKETS and ^TWII's page
        const seen = [];
        for (const h of ["equities/taiex", "equities/topix", "equities/nk225", "equities/spx", "equities/ixic", "equities/kospi", "equities/hsi", "equities/sse", "market", "asset/%5ETWII", "asset/%5ETWII/data"]) { await p.evaluate((h) => { location.hash = h; }, h); await p.waitForTimeout(900); const t = await bodyText(p); const m = TWSE_LIST.exec(t) ?? FORBID.exec(t); if (m) seen.push(`${h}: "${m[0]}"`); }
        ck(`${where}: #equities/taiex opens the default page, as an unknown id does (${eq.t}); nothing of TWSE's list on any of 11 screens (${seen.join("; ") || "none"})`, eq.t === "NIKKEI 225" && seen.length === 0 && errs.length === 0, { eq, seen, errs });
        return res;
      }
      // the preview account: TAIEX's page
      const v = await p.evaluate((phone) => {
        const T = (e) => (e ? e.innerText.replace(/\s+/g, " ").trim() : null);
        if (phone) {
          const secs = [...document.querySelectorAll(".mp-sec > h2 > span:first-child")].map((e) => e.textContent);
          const drv = [...document.querySelectorAll(".mp-sec")].find((s) => s.querySelector("h2 > span")?.textContent === "Drivers");
          return { secs, drivers: drv ? [...drv.querySelectorAll(".mp-row .mp-nm .n")].map((e) => e.textContent) : [], kd: document.querySelector(".mp-sec > h2 .ix-kd:not(.ix-no) a")?.getAttribute("href") ?? null, kdText: T(document.querySelector(".mp-sec > h2 .ix-kd:not(.ix-no) a")),
            count: T(document.querySelector(".mp-note.first .ix-cnt:not(.ix-no)")), note: T(document.querySelector(".mp-note.first")), members: [...document.querySelectorAll(".mp-sec")].map((s) => T(s.querySelector("h2"))).find((t) => /^Screener/i.test(t ?? "")) ?? null, badge: document.querySelector(".mp-head .si-badge")?.getAttribute("title") ?? null };
        }
        const head = (k) => T(document.querySelector(`.panel[data-k="${k}"] > .phead`));
        const panels = ["eq-sectors", "eq-flow", "eq-movers", "eq-breadth", "eq-heat", "eq-screener"].map((k) => { const pn = document.querySelector(`.panel[data-k="${k}"]`); return [k, !!pn && !pn.querySelector(".empty") && (pn.querySelector("table, canvas, svg, .tmap, .brwrap, .msg2") !== null)]; });
        const drivers = [...document.querySelectorAll('.panel[data-k="eq-drivers"] .lbtxt')].map((a) => /\(([^)]+)\)(: open its page)?$/.exec(a.getAttribute("title") ?? "")?.[1] ?? null);
        const kd = document.querySelector('.panel[data-k="eq-index"] .ix-kd:not(.ix-no) a');
        return { title: document.querySelector('.panel[data-k="eq-index"] .phead .t')?.textContent ?? null, head01: head("eq-index"), drivers, panels, kd: kd?.getAttribute("href") ?? null, kdText: T(kd), count: T(document.querySelector(".ix-cnt:not(.ix-no)")), countTip: document.querySelector(".ix-cnt")?.getAttribute("title") ?? null,
          members: T(document.querySelector("#eq-members-src")), flow: head("eq-flow"), screener: head("eq-screener"), badge: [...document.querySelectorAll("#grid .panel .badge.proxy")].find((x) => x.textContent === "STAND-IN")?.getAttribute("title") ?? null };
      }, phone);
      const txt = await bodyText(p), bad = FORBID.exec(txt), lw = listWordsBad(await allWords(p));
      ck(`${where}: TAIEX's page says "members" only in the designer's three phrases and never calls TWSE's list "the index", in the words drawn, the forms not drawn, tooltips and labels (${lw.join("; ") || "none"})`, lw.length === 0, lw);
      if (phone) {
        const s = await p.evaluate(phoneIn);
        ck(`${where}: #equities/taiex is TAIEX's page (${v.secs.join(" · ")}); drivers ${v.drivers.join(", ")}; "${v.kdText}" → ${v.kd}; SCREENER "${v.note}" and its head "${v.members}"; STAND-IN ${s.shown ? "line" : "badge"} "${v.badge}"; no licence, eligibility or "members" words (${bad ? bad[0] : "none"})`,
          eq.hash === "#equities/taiex" && v.secs[0] === "TAIEX" && v.secs.length === 9 && JSON.stringify(v.drivers) === JSON.stringify(PHONE_DRIVERS) && v.kd === "#asset/%5ETWII/data" && v.kdText === "^TWII · Key data, events, news ›"
          && /^\d+ of \d+ names · 40 of 41 TWSE listed companies priced/.test(v.note ?? "") && /members: TWSE Open Data$/.test(v.members ?? "") && noteOk("taiex", v.badge) && phoneBad("taiex", s).length === 0 && !bad && errs.length === 0, { v, s: phoneBad("taiex", s), bad: bad?.[0], errs });
      } else {
        const s = await p.evaluate(stripIn), ix = await state(p, false), ixBad = judge("taiex", ix, false, { mustLink: true, mustCount: true });
        ck(`${where}: #equities/taiex is TAIEX's page ("${v.head01}"); drivers ${v.drivers.join(", ")}; ${v.panels.map(([k, ok]) => `${k.slice(3)} ${ok ? "drawn" : "MISSING"}`).join(", ")}`,
          eq.hash === "#equities/taiex" && v.title === "TAIEX" && JSON.stringify(v.drivers) === JSON.stringify(["^SOX", "TWD=X", "NQ=F", "^KS11"]) && v.panels.every(([, ok]) => ok) && errs.length === 0, { v, errs });
        ck(`${where}: "${v.kdText}" → ${v.kd}; the count "${v.count}" ("${v.countTip}"); the members line "${v.members}"; FLOW "${(v.flow ?? "").slice(0, 80)}"; no words on the strip (${stripLine([["taiex", s]])}); the badge "${v.badge}"; no licence, eligibility or "members" words (${bad ? bad[0] : "none"})`,
          v.kd === "#asset/%5ETWII/data" && v.kdText === "^TWII · KEY DATA · EVENTS · NEWS ↗" && v.count === "40 of 41 TWSE listed companies priced" && v.countTip === "Companies with a price from Yahoo Finance, of the list's 41"
          && new RegExp(`^members: TWSE Open Data, listed companies, dated ${DATE}$`).test(v.members ?? "") && /TWD/.test(v.flow ?? "") && (compact || /TWSE listed companies · TWD/.test(v.flow ?? "")) && !/TWSE( ·| constituents| names)/.test(`${v.flow} ${v.screener}`) && /TWSE listed companies · closes of/.test(v.screener ?? "") && noteOk("taiex", v.badge) && stripBad("taiex", s).length === 0 && ixBad.length === 0 && !bad,
          { v, s: stripBad("taiex", s), ix: ixBad, bad: bad?.[0] });
      }
    } catch (e) { res.push([`${where}: TAIEX's page (${on ? "the preview account" : "everyone else"})`, false, String(e && e.message || e).split("\n")[0]]); } finally { await ctx.close(); }
    return res;
  });
  for (const on of [false, true]) {
    console.log(`\n[TAIEX's page: ${on ? "the preview account (the local copy's om_idx = \"1\")" : "everyone else (the switch off, as on main: an account outside the preview list, or nobody signed in)"}]`);
    SW.forEach((j, i) => { if (j.on === on) (Array.isArray(swOut[i]) ? swOut[i] : [[`${j.where}: TAIEX's page`, false, swOut[i]]]).forEach(([n, ok, d]) => ck(n, ok, d)); });
  }
  console.log(`\n  (${Math.round((Date.now() - t0) / 1000)} s)`);
  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
