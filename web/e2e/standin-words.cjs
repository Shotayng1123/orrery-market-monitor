// IDX-4b (C/idx-workorder.md §3.5; the designer's §2.3, §2.4 and §2.5; W-6, W-7, D-R6, D-R12): on the pages whose
// members are another list's (NASDAQ COMP, KOSPI and SHANGHAI COMP for everyone; TAIEX behind its switch), STAND-IN as
// live says it, SHORT INTEREST's reason where no per-name short data is read, and TAIEX's page itself.
//   - STAND-IN stays live's badge on both layouts, never words. IDX-4b first said it in words, on a computer's strip
//     and as a second line under a phone's title; each drew the strip or the head a line taller than live's for a frame
//     after some changes (the layout checks of 9 Dec 2026, I4b2-L1 and I4b3-L1: a second blocking finding on each part,
//     so both went back to live's behaviour, rule 16; the words come back as a slice of their own). Checked on a
//     computer at 1440x900, 1366x768 and 1280x720, text AUTO, S, M, L and XL, FULL and COMPACT, some also INTRADAY, in
//     DejaVu Sans and with letters 0.5 px wider: no words anywhere on the page, nothing of STAND-IN on the strip, and the
//     panels' badges with the page's sentence as their tooltip. On a phone 430, 393, 390 and 320 px wide, in a
//     browser's tab and the Home Screen app's frame (and the classic layout, a computer's panels, at 390 and 320),
//     closed and INTRADAY, some also in DejaVu Sans and with letters 0.5 px wider: no words, one badge after the as-of
//     words under EQUITIES' title with the sentence as its tooltip, and the head as tall as with live's as-of line (the
//     as-of words and that badge, built in its place as main's EquitiesPhone.tsx builds it). The strip holds live's
//     picks, σ legend and count and no other words.
//   - TAIEX's phone head (it has no page on main): no taller than the tallest of main's pages in the same layout and
//     state, at the four widths above and at every whole px from 320 to 430 (main's seven as-of lines built in its
//     place), in the tab and the frame, closed and INTRADAY, in the page's faces, DejaVu Sans and letters 0.5 px wider
//     (the layout check of 9 Dec 2026, I4b4-L1: "TWSE listed companies" there drew it a line taller).
//   Each line names, page by page, the badges and heights measured.
//   - SHORT INTEREST: the reason where no per-name short data is read, and the figures where they are.
//   - The switch: everyone else's ^TWII opens #asset/%5ETWII and the INDEX picker offers main's pages; nothing of TWSE's
//     list reaches a screen. The preview account (here the local copy's om_idx = "1") gets #equities/taiex: ^TWII and
//     its drivers, every panel, the count naming the list, the members line, KEY DATA; and (since I4b-W1) beside TAIEX
//     "members" only in the designer's two phrases and TWSE's list never "the index", in the words drawn, the forms not
//     drawn, tooltips and labels, on a computer (FULL and COMPACT) and a phone.
// Two suites run this file, as limit-chip.cjs's parts do (STANDIN_WORDS_PART): `standin-words`, this file alone, checks
// STAND-IN on a computer and SHORT INTEREST (46 checks); `standin-words-2` (e2e/standin-words-2.cjs) STAND-IN on a phone,
// TAIEX's phone head at every width and the switch (65). As one suite in part 3 it started beside e2e/index-room.cjs,
// each drawing four pages at once, and in pull request #101's run 48410824028 both were stopped at the runner's six
// minutes on both tries in both of part 3's jobs, the second try again side by side. On the engineer's machine (four
// cores) the two side by side took 182 s and 243 s, the cores 99% busy while both ran, where alone they took 105 s and
// 179 s (9 Dec 2026), when GitHub's runner fell further behind that machine the more of its cores were busy (README.md,
// "Tests"). So the two halves run in parts 1 and 3, the second at part 3's end (e2e/run.cjs), where it starts after
// index-room has ended even when index-room takes both its tries; neither starts beside another suite that draws four
// pages at once.
// Run from web/:  node e2e/run.cjs standin-words   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const { MAIN_LABELS, NOTE, HOME, DEJAVU, FACE, spaced, state, show, judge } = require("./ixroom.cjs");
const { keepFaces } = require("./faces.cjs");   // the page's faces from Google once per process, not once per fresh context (CI-4)
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 1800)}`); };
const PAGES = ["ixic", "kospi", "sse", "taiex"];
// STANDIN_WORDS_PART: this file run alone checks the computer's STAND-IN and SHORT INTEREST (the suite standin-words);
// "2" (e2e/standin-words-2.cjs) the phone's STAND-IN, TAIEX's phone head at every width and the switch
const PART = ({ 2: 2 })[process.env.STANDIN_WORDS_PART] ?? 1;
const DATE = "\\d{1,2} [A-Z][a-z]{2} \\d{4}";
// the words §0.1 forbids on any screen: a licence, "personal use" on TWSE's line, an eligibility rule, "members" for TWSE's
const FORBID = /OGDL|Open Government Data|政府資料開放|licen[cs]|eligib|TWSE (constituents|names)|of [\d,]+ TWSE listed companies members|\d+ of \d+ members priced/i;
// beside TAIEX, "members" only in the designer's two phrases (§2.3, §2.4: the sentence's "TAIEX's members, whose count is
// not read here", the members line "members: TWSE Open Data…"), and TWSE's list never "the index" (I4b-W1: D-R6 outside
// the count, §0.1): in the words drawn, the forms not drawn, tooltips and labels
const MEMBERS_OK = /TAIEX's members, whose count is not read here|\bmembers: TWSE Open Data\b/g;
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
// TAIEX's MOVERS on a computer (IDX-3c, 11 Dec 2026; the designer's W-10 Ruling 3): why it shows no contribution, the
// whole line's last part, after STAND-IN's badge, and the first thing the head leaves out: drawn only where the whole
// line with it stands on one line of the head (components/Panel.tsx useSourceFit, `.src-opt`), its tooltip the
// designer's; the head's tooltip, the whole line's words, ends in it; MOVERS' head as tall as without it; nothing of it on
// a phone (Ruling 5), on another page, or with the switch off. Its words pass this file's rules (FORBID, the "members"
// phrases, the STAND-IN words, nothing of TWSE's list): sim/logic.test.ts [S10] holds them to lib/contrib.ts.
const TAIEX_PART = " · contribution not shown: TWSE's total market value is not read";
const TAIEX_PART_TIP = "Contribution, each company's weight times its 1D, is not shown here: the Monitor would weight each company by its market cap over TWSE's total market value, which it does not read.";
// ---- in the page: TAIEX's MOVERS, its part and its head, MOVERS' head measured with the part left out in the same task ----
function taiexIn() {
  const mv = document.querySelector('.panel[data-k="eq-movers"]'); if (!mv) return null;
  const aux = mv.querySelector(":scope > .phead .aux"), long = aux?.querySelector(":scope > .src-long"), head = mv.querySelector(":scope > .phead"), opts = [...mv.querySelectorAll(".src-opt")], o = opts[0] ?? null;
  let lr = []; if (long) { const rg = document.createRange(); rg.selectNodeContents(long); lr = [...rg.getClientRects()].filter((q) => q.width > 0 && q.height > 0); }
  const shown = !!o && o.getClientRects().length > 0, oneLine = !lr.length || Math.max(...lr.map((q) => q.top)) < Math.min(...lr.map((q) => q.bottom)) - 0.5;
  const H = () => Math.round(head.getBoundingClientRect().height * 10) / 10, h1 = H(); let h0 = h1;
  if (o) { const was = o.style.display; o.style.setProperty("display", "none", "important"); h0 = H(); o.style.display = was; }
  return { n: opts.length, all: document.querySelectorAll(".src-opt").length, text: o?.textContent ?? null, tip: o?.title ?? null, shown, oneLine, noOpt: !!aux?.classList.contains("no-opt"), auxTip: aux?.title ?? "", h1, h0 };
}
// (with letters 0.5 px wider, put on after the page has fitted its heads, the line's fit is not judged: `fit` = false.
// `must`: a place where the part must be DRAWN on the head's one line, not left out (the re-check of slice 10, G1b:
// everywhere else either is accepted). That place is 1440x900 at AUTO in the scrolling layout, closed, in the page's
// faces, worked out from tokens.css and the letters' widths (IBM Plex Mono 0.6 em a letter; on GitHub's placement each
// letter a whole device px; slice 9's I2br-W2 model): AUTO's zoom there is 1440/1500 = 0.96, so the page is 1500 CSS px
// wide and MOVERS' head's content box 1500 - 24 (#wrap) - 2 (the panel's border) - 20 (.phead's padding) = 1454; "05",
// "MOVERS", CSV and the head's three gaps of 10 px leave the line 1324.80 CSS px as installed and 1322.67 on GitHub. The
// whole line with the part, "TWSE listed companies · closes of 10 Dec 2026", the STAND-IN badge (8.5 px, .04em, its
// padding, border and margin) and "· contribution not shown: TWSE's total market value is not read" at 10.5 px with the
// line's two 6-px gaps, takes 750.92 as installed and 746.47 on GitHub: 573.88 and 576.20 px to spare.)
const TAIEX_MUST = (c) => c.w === 1440 && c.h === 900 && c.size === "AUTO" && !c.compact && !c.live && !c.wide;
function taiexBad(t, fit = true, must = false) {
  if (!t) return ["no MOVERS"];
  const bad = [];
  if (t.n !== 1 || t.all !== 1) bad.push(`${t.n} part(s) in MOVERS, ${t.all} in the page`);
  if (t.text !== TAIEX_PART) bad.push(`its words "${t.text}"`);
  if (t.tip !== TAIEX_PART_TIP) bad.push(`its tooltip "${t.tip}"`);
  if (!t.auxTip.endsWith(`STAND-IN${TAIEX_PART}`)) bad.push(`the head's tooltip "${t.auxTip.slice(-120)}"`);
  if (fit && t.shown && (!t.oneLine || t.noOpt)) bad.push("drawn, the whole line on two lines");
  if (fit && !t.shown && !t.noOpt) bad.push("not drawn, and not left out by the head");
  if (fit && Math.abs(t.h1 - t.h0) > 0.5) bad.push(`MOVERS' head ${t.h1} px, ${t.h0} px without it`);
  if (must && (!t.shown || t.noOpt || !t.oneLine)) bad.push(`not drawn on the head's one line where the whole line with it has about 574 px to spare (drawn ${t.shown}, left out ${t.noOpt}, one line ${t.oneLine})`);
  return bad;
}

// ---- in the page: STAND-IN in words, which no page draws (on both layouts, live's badge alone) ----
// The words IDX-4b first drew: on a computer's strip, "#eq-standin" (`.ix-si`: the badge and "On this page the …'s
// members stand in for …" or "‹list› stand in for the index's"); under a phone's title, `.si-ph` (the line "STAND-IN for
// the index's members ›", `.si-line`, and live's badge beside it, `.si-badge`), whose sheet "Stand-in" held the sentence
// (#si-note) and the members line (#si-members). Any of those elements, drawn or not, and any text of the page (each
// text node, a form not drawn too) that says the sentence or those words, count; a tooltip does not (live's badge's is
// the sentence). Repeated in both readers below: a page's function carries nothing from this file.
// ---- in the page: a computer, and the classic layout on a phone (the computer's panels): the strip and the badges ----
function compIn() {
  const els = document.querySelectorAll(".si-ph, .si-line, .si-badge, .ix-si, #eq-standin, #eq-standin-line, #si-note, #si-members").length, said = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = tw.nextNode(); n; n = tw.nextNode()) if (/whose count is not read here|stand in for the index's|for the index's members|^On this page /i.test(n.nodeValue.trim())) said.push(n.nodeValue.trim().slice(0, 70));
  const strip = document.querySelector("#grid > .c12:not(.panel)"), ox = document.documentElement.scrollWidth - innerWidth;
  // every STAND-IN badge: in the panels' heads (live's), and none elsewhere (the strip, the drawer)
  const all = [...document.querySelectorAll("#grid .badge")].filter((b) => b.textContent === "STAND-IN"), inPanels = all.filter((b) => b.closest(".panel"));
  const base = { els, said, badges: inPanels.map((b) => b.getAttribute("title")), drawnBadges: inPanels.filter((b) => b.getClientRects().length > 0).length, outside: all.length - inPanels.length, ox };
  if (!strip) return { none: true, ...base };
  // live's strip holds the picks (INDEX, PERIOD, the σ window), the σ legend and the count, and no other words: any
  // other text in it, drawn or not, in any words (the layout re-check's F2 of 9 Dec 2026: a regex for STAND-IN alone
  // would pass "Another list ›")
  const rest = strip.cloneNode(true); rest.querySelectorAll(".pick, .legend, .ix-cnt").forEach((e) => e.remove());
  return { ...base, stripText: strip.innerText.replace(/\s+/g, " ").trim(), stripExtra: rest.textContent.replace(/\s+/g, " ").trim(), strip: Math.round(strip.getBoundingClientRect().height * 10) / 10 };
}
// ---- in the page: a phone's sticky head, against live's form ----
// Live's as-of line under EQUITIES' title (main's EquitiesPhone.tsx): INTRADAY's badge where the market is open, the
// as-of words, then STAND-IN's badge with the page's sentence as its tooltip. That line is built in the as-of line's
// place, in the same task (nothing is painted or observed), the head and the first section measured, and the page's own
// nodes put back: the head drawn must be as tall as with it, the first section where it puts it, and its words the same
function phoneIn(note) {
  const els = document.querySelectorAll(".si-ph, .si-line, .si-badge, .ix-si, #eq-standin, #eq-standin-line, #si-note, #si-members").length, said = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = tw.nextNode(); n; n = tw.nextNode()) if (/whose count is not read here|stand in for the index's|for the index's members|^On this page /i.test(n.nodeValue.trim())) said.push(n.nodeValue.trim().slice(0, 70));
  const r1 = (x) => Math.round(x * 10) / 10, T = (e) => e.innerText.replace(/\s+/g, " ").trim(), ox = document.documentElement.scrollWidth - innerWidth;
  const head = document.querySelector(".mp-head"), asof = head?.querySelector(".mp-asof");
  if (!head || !asof) return { none: true, els, said, ox };
  const sb = [...asof.querySelectorAll(".badge")].filter((b) => b.textContent === "STAND-IN");
  const H = () => r1(head.getBoundingClientRect().height), first = () => r1(document.querySelector(".mp-sec")?.getBoundingClientRect().top ?? -1);
  const drawn = H(), drawnFirst = first(), text = T(asof);
  const kids = [...asof.childNodes], live = asof.querySelector(":scope > .badge.live"), words = kids.filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.nodeValue).join("");
  const b = document.createElement("span"); b.className = "badge proxy"; b.title = note; b.textContent = "STAND-IN";
  asof.replaceChildren(...(live ? [live.cloneNode(true)] : []), document.createTextNode(words), b);
  // (with letters 0.5 px wider, `spaced` has widened every element of the page: the badge built here is widened the same
  // way, as the page's own is, so that the two lines are drawn in the same letters)
  if (document.querySelector("[data-sp]")) b.style.setProperty("letter-spacing", ((parseFloat(getComputedStyle(b).letterSpacing) || 0) + 0.5) + "px", "important");
  const main = H(), mainFirst = first(), mainText = T(asof);
  asof.replaceChildren(...kids);
  return { n: sb.length, drawnB: sb.filter((x) => x.getClientRects().length > 0).length, last: sb.length > 0 && asof.lastChild === sb[sb.length - 1], tip: sb[0]?.getAttribute("title") ?? null,
    drawn, main, shift: r1(drawnFirst - mainFirst), text, mainText, els, said, ox };
}

// the verdicts
const wordsBad = (s) => (s.els || s.said.length ? [`STAND-IN in words: ${s.els} element(s) of the words${s.said.length ? `, the text "${[...new Set(s.said)].join(" | ")}"` : ""}`] : []);
function compBad(id, s) {
  const bad = wordsBad(s);
  if (s.none) return [...bad, `no strip (${JSON.stringify(s).slice(0, 200)})`];
  // live's strip: nothing of STAND-IN on it
  if (/STAND-IN|stand in/i.test(s.stripText)) bad.push(`the strip says "${s.stripText}"`);
  if (s.stripExtra) bad.push(`the strip holds words beside live's picks, legend and count: "${s.stripExtra.slice(0, 120)}"`);
  if (s.outside) bad.push(`${s.outside} STAND-IN badge(s) outside the panels' heads`);
  // live's badge in the panels' heads, its tooltip the page's sentence
  if (!s.drawnBadges || !s.badges.every((t) => t === NOTE[id])) bad.push(`panel badges: ${s.drawnBadges} drawn of ${s.badges.length}, tooltips ${JSON.stringify([...new Set(s.badges)])}`);
  if (s.ox > 0) bad.push(`${s.ox} px sideways`);
  return bad;
}
function phoneBad(id, s) {
  const bad = wordsBad(s);
  if (s.none) return [...bad, `no as-of line in the head (${JSON.stringify(s).slice(0, 200)})`];
  // live's badge: one, drawn, the as-of line's last, its tooltip the page's sentence
  if (s.n !== 1 || s.drawnB !== 1 || !s.last) bad.push(`STAND-IN badges in the as-of line: ${s.n}, ${s.drawnB} drawn, the line's last ${s.last}`);
  if (s.tip !== NOTE[id]) bad.push(`badge tooltip "${s.tip}"`);
  // the head as tall as with live's as-of line, the page below where it puts it, the same words
  if (Math.abs(s.drawn - s.main) > 0.5) bad.push(`head ${s.drawn} px drawn, ${s.main} px with live's as-of line`);
  if (Math.abs(s.shift) > 0.5) bad.push(`the first section ${s.shift} px from where live's as-of line puts it`);
  if (s.text !== s.mainText) bad.push(`as-of line "${s.text}", live's "${s.mainText}"`);
  if (s.ox > 0) bad.push(`${s.ox} px sideways`);
  return bad;
}
// ---- in the page: TAIEX's sticky head against the tallest of main's seven (I4b4-L1) ----
// TAIEX has no page on main, so its head may be no taller than the tallest head main draws in the same layout and
// state: main's as-of line of each of its seven pages (main's EquitiesPhone.tsx: INTRADAY's badge where the market is
// open, "‹list id› names · ‹closes of d | 1D at t›", and STAND-IN's badge on its three stand-in pages) is built in the
// as-of line's place, in the same task, with this page's own date (as drawn, and a long one), the head measured with
// each, and the page's own nodes put back. TAIEX's own words are measured with the long date too. A form that wraps
// on any phone is caught at every width the scan below passes through, in any face.
const MAIN_FORMS = [["TOPIX", false], ["NK225", false], ["SP500", false], ["NDX", true], ["KOSPI200", true], ["HSI", false], ["SSE180", true]];
async function taiexHeadIn(forms) {
  // (two frames after the window's new width, as the page draws it, then the measures in one task)
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const r1 = (x) => Math.round(x * 10) / 10, head = document.querySelector(".mp-head"), asof = head?.querySelector(".mp-asof");
  if (!head || !asof) return null;
  const H = () => r1(head.getBoundingClientRect().height);
  const kids = [...asof.childNodes], live = asof.querySelector(":scope > .badge.live"), sb = [...asof.querySelectorAll(":scope > .badge")].find((x) => x.textContent === "STAND-IN");
  const words = kids.filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.nodeValue).join(""), m = /^(.*) · (closes of .+|1D at .+)$/.exec(words);
  if (!m || !sb) { return { words, bad: `no as-of words or no STAND-IN badge ("${words}")` }; }
  const LONG = live ? "1D at 28 Nov 23:59 SGT" : "closes of 28 Nov 2026";
  const put = (w, badge) => { asof.replaceChildren(...(live ? [live.cloneNode(true)] : []), document.createTextNode(w), ...(badge ? [sb.cloneNode(true)] : [])); return H(); };
  const drawn = H(), own = put(`${m[1]} · ${LONG}`, true), mains = forms.map(([id, badge]) => [id, put(`${id} names · ${m[2]}`, badge), put(`${id} names · ${LONG}`, badge)]);
  asof.replaceChildren(...kids);
  const max = Math.max(...mains.map((x) => x[1])), maxLong = Math.max(...mains.map((x) => x[2]));
  return { words, drawn, own, max, maxLong, top: mains.filter((x) => x[1] === max).map((x) => x[0]).join("/"), back: H() };
}
const compLine = (rows) => rows.map(([id, s]) => `${id} ${s.none ? "?" : `${s.els || s.said.length ? "WORDS" : "–"}(strip ${s.strip} px, ${s.drawnBadges} badge${s.drawnBadges === 1 ? "" : "s"} drawn)`}`).join(" ");
const phoneLine = (rows) => rows.map(([id, s]) => `${id} ${s.none ? "?" : `${s.els || s.said.length ? "WORDS" : "–"}(${s.drawnB} badge${s.drawnB === 1 ? "" : "s"}; head ${s.drawn}, live's ${s.main})`}`).join(" ");

// the switch, per page and at once (lib/indices.ts asks it at each look): "0" off, "1" the preview account
const setIdx = (p, on) => p.evaluate((on) => { try { localStorage.setItem("om_idx", on ? "1" : "0"); } catch {} }, on);
async function visit(p, phone, wide, read) {
  const rows = [];
  for (const id of PAGES) {
    await setIdx(p, id === "taiex");
    await show(p, id, phone);
    if (wide === "spaced") { await spaced(p); await p.waitForTimeout(250); }
    rows.push([id, await p.evaluate(read, NOTE[id])]);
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
  // ---------- a computer: the strip and the panels' badges ----------
  if (PART === 1) console.log("\n[a computer: STAND-IN as live says it, the badge in the panels' heads with the page's sentence as its tooltip; no words anywhere and nothing of it on the strip (IDX-4b's words left out by its layout checks of 9 Dec 2026, rule 16)]");
  if (PART === 1) {
    const SIZES = [[1440, 900], [1366, 768], [1280, 720]].flatMap(([w, h]) => ["AUTO", "S", "M", "L", "XL"].flatMap((size) => [false, true].map((compact) => ({ w, h, size, compact }))));
    const MORE = [{ w: 1440, h: 900, size: "AUTO", compact: false, live: true }, { w: 1440, h: 900, size: "AUTO", compact: true, live: true }, { w: 1280, h: 720, size: "XL", compact: false, live: true }, { w: 1280, h: 720, size: "XL", compact: true, live: true },
      ...[[1440, 900, "AUTO", false], [1280, 720, "XL", false], [1440, 900, "AUTO", true]].flatMap(([w, h, size, compact]) => [{ w, h, size, compact, wide: "dejavu" }, { w, h, size, compact, wide: "spaced" }])];
    const all = [...SIZES, ...MORE];
    const out = await pool(all, 4, async (c) => {
      const { ctx, p, errs } = await ctxFor(b, { viewport: { width: c.w, height: c.h } }, { prefs: { size: c.size, compact: c.compact, v: 2 }, live: c.live, wide: c.wide });
      try {
        await p.goto(MOCK + "#equities/ixic", { waitUntil: "networkidle" }); await ready(p, false);
        const rows = await visit(p, false, c.wide, compIn), tx = await p.evaluate(taiexIn);
        const bad = [...rows.flatMap(([id, s]) => compBad(id, s).map((x) => `${id}: ${x}`)), ...taiexBad(tx, c.wide !== "spaced", TAIEX_MUST(c)).map((x) => `taiex's MOVERS: ${x}`)];
        return { rows, bad, errs, tx, strip: [...new Set(rows.map(([, s]) => s.strip))] };
      } finally { await ctx.close(); }
    });
    all.forEach((c, i) => { const r = out[i], where = `${c.w}x${c.h} ${c.size} ${c.compact ? "COMPACT" : "FULL"}${c.live ? ", INTRADAY" : ""}${c.wide === "dejavu" ? ", DejaVu Sans" : c.wide === "spaced" ? ", letters 0.5 px wider" : ""}`;
      ck(`${where}: the strip ${r.strip?.join("/") ?? "?"} px with nothing of STAND-IN; by page (STAND-IN in words, or –; live's badges drawn in the panels' heads, the sentence their tooltip) ${compLine(r.rows)}; TAIEX's MOVERS ends in its contribution line, ${r.tx ? (r.tx.shown ? "drawn on the head's one line" : "left out by the head") : "?"}${TAIEX_MUST(c) ? " (here it must be drawn)" : ""} (head ${r.tx?.h1} px, ${r.tx?.h0} without it)`, r.bad.length === 0 && r.errs.length === 0 && r.rows.length === PAGES.length, { bad: r.bad, errs: r.errs }); });
    // a page that is no stand-in draws no words and no badge; TAIEX's without `members` the same badge and no count
    const { ctx, p, errs } = await ctxFor(b, { viewport: { width: 1440, height: 900 } }, { prefs: { size: "AUTO", compact: false, v: 2 } });
    await p.goto(MOCK + "#equities/spx", { waitUntil: "networkidle" }); await ready(p, false);
    const plain = [];
    for (const id of ["topix", "nk225", "spx", "hsi"]) { await setIdx(p, false); await show(p, id, false); const s = await p.evaluate(compIn); plain.push([id, s.badges.length + s.outside + s.els + s.said.length]); }
    ck(`a page whose members are its own draws no STAND-IN words or badge (${plain.map(([id, n]) => `${id} ${n}`).join(", ")})`, plain.every(([, n]) => n === 0) && errs.length === 0, { plain, errs }); await ctx.close();
    const x = await ctxFor(b, { viewport: { width: 1440, height: 900 } }, { prefs: { size: "AUTO", compact: false, v: 2 }, members: false });
    await x.p.goto(MOCK + "#equities/spx", { waitUntil: "networkidle" }); await ready(x.p, false); await setIdx(x.p, true); await show(x.p, "taiex", false);
    const s0 = await x.p.evaluate(compIn), cnt0 = await x.p.evaluate(() => { const c = document.querySelector(".ix-cnt"); return c && c.getClientRects().length ? c.textContent : null; }), ml0 = await x.p.locator("#eq-members-src").innerText().catch(() => null), lw0 = listWordsBad(await allWords(x.p));
    ck(`TAIEX's page with a server from before IDX-1a-1 (no \`members\`): the badge's sentence "${s0.badges?.[0]}", no STAND-IN words (${compLine([["taiex", s0]])}), no count (${cnt0}), the members line "${ml0}"; "members" only in the designer's phrases and no "the index" for TWSE's list (${lw0.join("; ") || "none"})`, compBad("taiex", s0).length === 0 && cnt0 === null && ml0 === "members: TWSE Open Data, listed companies" && lw0.length === 0 && x.errs.length === 0, { bad: compBad("taiex", s0), cnt0, ml0, lw0, errs: x.errs }); await x.ctx.close();
  }

  // ---------- a phone: the sticky head ----------
  if (PART === 2) console.log("\n[a phone: STAND-IN as live says it, the badge after the as-of words under EQUITIES' title with the page's sentence as its tooltip, the head as tall as with live's as-of line, and no words; the classic layout's panels as a computer's]");
  if (PART === 2) {
    const PH = (w, h) => ({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices["iPhone 13"].userAgent });
    const cases = [["tab 430", PH(430, 932), "tab"], ["tab 393", PH(393, 852), "tab"], ["tab 390", PH(390, 844), "tab"], ["tab 320", PH(320, 568), "tab"], ["frame 430", PH(430, 932), "frame"], ["frame 393", PH(393, 852), "frame"], ["frame 390", PH(390, 844), "frame"], ["frame 320", PH(320, 568), "frame"], ["classic 390", PH(390, 844), "classic"], ["classic 320", PH(320, 568), "classic"]];
    const runs = [...cases.flatMap(([n, o, l]) => [{ n, o, l, live: false }, { n, o, l, live: true }]), ...cases.filter(([n]) => ["tab 390", "tab 320", "frame 393", "classic 320"].includes(n)).flatMap(([n, o, l]) => [{ n, o, l, wide: "dejavu" }, { n, o, l, wide: "spaced" }])];
    const out = await pool(runs, 4, async (r) => {
      const phone = r.l !== "classic", { ctx, p, errs } = await ctxFor(b, r.o, { live: r.live, wide: r.wide, frame: r.l === "frame", v2: phone ? "1" : "0" });
      try {
        await p.goto(MOCK + "#equities/ixic", { waitUntil: "networkidle" }); await ready(p, phone);
        const rows = await visit(p, phone, r.wide, phone ? phoneIn : compIn);
        const bad = rows.flatMap(([id, s]) => (phone ? phoneBad(id, s) : compBad(id, s)).map((x) => `${id}: ${x}`));
        // TAIEX's head no taller than the tallest of main's three stand-in pages as drawn here (each as main draws it,
        // held above), in the same layout and state (I4b4-L1; the scan below holds it against all seven at every width)
        const tx = rows.find(([id]) => id === "taiex")?.[1], peers = rows.filter(([id]) => id !== "taiex").map(([, s]) => s.drawn ?? 0);
        if (phone && (!tx || tx.none || tx.drawn > Math.max(...peers) + 0.5)) bad.push(`taiex: head ${tx?.drawn} px, the tallest of main's stand-in pages ${Math.max(...peers)} px`);
        return { rows, bad, errs, phone };
      } finally { await ctx.close(); }
    });
    runs.forEach((r, i) => { const x = out[i], where = `${r.n}${r.live ? ", INTRADAY" : r.wide ? "" : ", closed"}${r.wide === "dejavu" ? ", DejaVu Sans" : r.wide === "spaced" ? ", letters 0.5 px wider" : ""}`;
      ck(`${where}: by page ${x.phone === false ? `(the panels, as a computer's: STAND-IN in words or –; strip px, badges drawn) ${compLine(x.rows)}` : `(STAND-IN in words or –; live's badges in the as-of line; head px drawn and with live's as-of line) ${phoneLine(x.rows)}`}`, x.bad.length === 0 && x.errs.length === 0 && x.rows.length === PAGES.length, { bad: x.bad, errs: x.errs }); });
  }

  // ---------- TAIEX's phone head, at every width from 320 to 430 px (I4b4-L1) ----------
  // TAIEX's page (the preview account) has no page on main: its sticky head may be no taller than the tallest of
  // main's seven in the same layout and state. At each whole px from 320 to 430, in a browser's tab and the Home
  // Screen app's frame, closed and INTRADAY, in the page's faces, in DejaVu Sans and with letters 0.5 px wider, the
  // head as drawn, and TAIEX's own words with a long date, against main's seven as-of lines built in their place
  if (PART === 2) console.log("\n[a phone: TAIEX's sticky head no taller than the tallest of main's seven pages' (their as-of lines built in its place), at every width from 320 to 430 px]");
  if (PART === 2) { const ts = Date.now();
    const PH = { viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: devices["iPhone 13"].userAgent };
    const scans = ["tab", "frame"].flatMap((l) => [false, true].flatMap((live) => [null, "dejavu", "spaced"].map((wide) => ({ l, live, wide }))));
    const out = await pool(scans, 4, async (c) => {
      const { ctx, p, errs } = await ctxFor(b, PH, { live: c.live, wide: c.wide, frame: c.l === "frame", v2: "1" });
      try {
        await ctx.addInitScript(() => { try { localStorage.setItem("om_idx", "1"); } catch {} }); await p.goto(MOCK + "#equities/taiex", { waitUntil: "networkidle" }); await ready(p, true);
        if (c.wide === "spaced") { await spaced(p); await p.waitForTimeout(250); }
        const over = [], at = {}; let n = 0, words = null;
        for (let w = 320; w <= 430; w++) {
          await p.setViewportSize({ width: w, height: 932 });
          const s = await p.evaluate(taiexHeadIn, MAIN_FORMS); n++; words = s?.words ?? words;
          if (!s || s.bad || s.drawn > s.max + 0.5 || s.own > s.maxLong + 0.5 || Math.abs(s.back - s.drawn) > 0.5) over.push(`${w}: ${!s ? "no head" : s.bad ?? `drawn ${s.drawn} (main's tallest ${s.max}, ${s.top}); with a long date ${s.own} (main's ${s.maxLong})`}`);
          if (s && !s.bad && [320, 390, 393, 430].includes(w)) at[w] = `${s.drawn}/${s.max}`;
        }
        return { n, over, at, words, errs };
      } finally { await ctx.close(); }
    });
    scans.forEach((c, i) => { const r = out[i], where = `${c.l}, ${c.live ? "INTRADAY" : "closed"}${c.wide === "dejavu" ? ", DejaVu Sans" : c.wide === "spaced" ? ", letters 0.5 px wider" : ""}`;
      ck(`TAIEX's head (${where}; "${r.words}"), ${r.n} widths: no taller than main's tallest at any (head/main's tallest px: ${Object.entries(r.at ?? {}).map(([w, v]) => `${w} ${v}`).join(", ")}; ${r.over?.length ?? "?"} taller${r.over?.length ? `: ${r.over.slice(0, 6).join("; ")}${r.over.length > 6 ? " …" : ""}` : ""})`,
        !!r.n && r.n === 111 && r.over.length === 0 && r.errs.length === 0, { over: r.over?.slice(0, 20), bad: r.bad, errs: r.errs }); });
    console.log(`  (the scan: ${Math.round((Date.now() - ts) / 1000)} s)`);
  }

  // ---------- SHORT INTEREST: the reason where no per-name short data is read (D-R12), the figures where it is ----------
  if (PART === 1) {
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
  }

  // ---------- the switch ----------
  if (PART === 2) {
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
        for (const h of ["equities/taiex", "equities/topix", "equities/nk225", "equities/spx", "equities/ixic", "equities/kospi", "equities/hsi", "equities/sse", "market", "asset/%5ETWII", "asset/%5ETWII/data"]) { await p.evaluate((h) => { location.hash = h; }, h); await p.waitForTimeout(900); const t = await bodyText(p); const m = TWSE_LIST.exec(t) ?? FORBID.exec(t) ?? /contribution not shown|Contrib\./.exec(t); if (m) seen.push(`${h}: "${m[0]}"`); }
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
            count: T(document.querySelector(".mp-note.first .ix-cnt:not(.ix-no)")), note: T(document.querySelector(".mp-note.first")), members: [...document.querySelectorAll(".mp-sec")].map((s) => T(s.querySelector("h2"))).find((t) => /^Screener/i.test(t ?? "")) ?? null, badge: document.querySelector(".mp-head .mp-asof .badge.proxy")?.getAttribute("title") ?? null };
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
        const opt = await p.evaluate(() => document.querySelectorAll(".src-opt").length), said = (await allWords(p)).filter((w) => /contribution not shown|Contrib\./.test(w)).length;
        ck(`${where}: no contribution line on a phone (${opt} parts, ${said} texts)`, opt === 0 && said === 0, { opt, said });
        const s = await p.evaluate(phoneIn, NOTE.taiex);
        ck(`${where}: #equities/taiex is TAIEX's page (${v.secs.join(" · ")}); drivers ${v.drivers.join(", ")}; "${v.kdText}" → ${v.kd}; SCREENER "${v.note}" and its head "${v.members}"; STAND-IN's badge "${v.badge}" (${phoneLine([["taiex", s]])}); no licence, eligibility or "members" words (${bad ? bad[0] : "none"})`,
          eq.hash === "#equities/taiex" && v.secs[0] === "TAIEX" && v.secs.length === 9 && JSON.stringify(v.drivers) === JSON.stringify(PHONE_DRIVERS) && v.kd === "#asset/%5ETWII/data" && v.kdText === "^TWII · Key data, events, news ›"
          && /^\d+ of \d+ names · 40 of 41 TWSE listed companies priced/.test(v.note ?? "") && /members: TWSE Open Data$/.test(v.members ?? "") && v.badge === NOTE.taiex && phoneBad("taiex", s).length === 0 && !bad && errs.length === 0, { v, s: phoneBad("taiex", s), bad: bad?.[0], errs });
      } else {
        const tx = await p.evaluate(taiexIn), txBad = taiexBad(tx);
        ck(`${where}: TAIEX's MOVERS ends in "${(tx?.text ?? "").trim()}", ${tx?.shown ? "drawn on the head's one line" : "left out by the head"}, its tooltip "${(tx?.tip ?? "").slice(0, 60)}…"; MOVERS' head ${tx?.h1} px, ${tx?.h0} px without it (${txBad.join("; ") || "as W-10 has it"})`, txBad.length === 0, { tx, txBad });
        const s = await p.evaluate(compIn), ix = await state(p, false), ixBad = judge("taiex", ix, false, { mustLink: true, mustCount: true });
        ck(`${where}: #equities/taiex is TAIEX's page ("${v.head01}"); drivers ${v.drivers.join(", ")}; ${v.panels.map(([k, ok]) => `${k.slice(3)} ${ok ? "drawn" : "MISSING"}`).join(", ")}`,
          eq.hash === "#equities/taiex" && v.title === "TAIEX" && JSON.stringify(v.drivers) === JSON.stringify(["^SOX", "TWD=X", "NQ=F", "^KS11"]) && v.panels.every(([, ok]) => ok) && errs.length === 0, { v, errs });
        ck(`${where}: "${v.kdText}" → ${v.kd}; the count "${v.count}" ("${v.countTip}"); the members line "${v.members}"; FLOW "${(v.flow ?? "").slice(0, 80)}"; no STAND-IN words (${compLine([["taiex", s]])}); the badge "${v.badge}"; no licence, eligibility or "members" words (${bad ? bad[0] : "none"})`,
          v.kd === "#asset/%5ETWII/data" && v.kdText === "^TWII · KEY DATA · EVENTS · NEWS ↗" && v.count === "40 of 41 TWSE listed companies priced" && v.countTip === "Companies with a price from Yahoo Finance, of the list's 41"
          && new RegExp(`^members: TWSE Open Data, listed companies, dated ${DATE}$`).test(v.members ?? "") && /TWD/.test(v.flow ?? "") && (compact || /TWSE listed companies · TWD/.test(v.flow ?? "")) && !/TWSE( ·| constituents| names)/.test(`${v.flow} ${v.screener}`) && /TWSE listed companies · closes of/.test(v.screener ?? "") && v.badge === NOTE.taiex && compBad("taiex", s).length === 0 && ixBad.length === 0 && !bad,
          { v, s: compBad("taiex", s), ix: ixBad, bad: bad?.[0] });
      }
    } catch (e) { res.push([`${where}: TAIEX's page (${on ? "the preview account" : "everyone else"})`, false, String(e && e.message || e).split("\n")[0]]); } finally { await ctx.close(); }
    return res;
  });
  for (const on of [false, true]) {
    console.log(`\n[TAIEX's page: ${on ? "the preview account (the local copy's om_idx = \"1\")" : "everyone else (the switch off, as on main: an account outside the preview list, or nobody signed in)"}]`);
    SW.forEach((j, i) => { if (j.on === on) (Array.isArray(swOut[i]) ? swOut[i] : [[`${j.where}: TAIEX's page`, false, swOut[i]]]).forEach(([n, ok, d]) => ck(n, ok, d)); });
  }
  }
  console.log(`\n  (${Math.round((Date.now() - t0) / 1000)} s)`);
  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
