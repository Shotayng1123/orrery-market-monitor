// IDX-1a-3 (C/idx-workorder.md §3.3; the designer's §2.4 and §2.5): KEY DATA · EVENTS · NEWS one tap from every EQUITIES
// page, and "‹N› of ‹M› ‹list› priced", shown to everyone only where they cost no height (the owner's Q1 is open). Not a
// suite: e2e/instrument-pages.cjs (a computer, and the classic layout on a phone) and e2e/phone-equities.cjs (the phone
// layout, in a browser's tab and in the Home Screen app's frame) read every page through these at every size.
// What is measured, on the page as it is drawn, for the link in panel 01's head (computer) or the index section's head
// (phone), and for the count on the strip (computer) or in SCREENER's count line (phone):
//   - its box's height as drawn, in live's form (the part left out: `ix-no`, which the page itself sets where it does
//     not show it) and with the part shown; whether anything in the box is cut (a word past its box's edge);
//   - shown ⇒ no taller than live's form and nothing cut; left out ⇒ live's form exactly (the symbol, the PROXY badge
//     where it is drawn; "‹shown› of ‹N› names"), and only where showing it would have cost height or cut a word: the
//     page decides by measuring the room, never by a table of widths;
//   - the room left on the line with the part shown (px), for the report.
// Since IDX-4b also STAND-IN, which stays live's badge on both layouts (the words IDX-4b first drew made a head or the
// strip a line taller than live's for a frame; its layout checks of 9 Dec 2026, rule 16): on a phone, on the stand-in
// pages (NASDAQ COMP, KOSPI, SHANGHAI COMP; TAIEX behind its switch), one badge after the as-of words under EQUITIES'
// title, its tooltip the page's sentence, and no words; none on the other pages; nothing on the strip (a computer, and
// the classic layout), as live. e2e/standin-words.cjs holds the rest (the panels' badges, every size).
const IDS = ["topix", "nk225", "spx", "ixic", "kospi", "hsi", "sse"];
// the pages whose members are another list's (STAND-IN), TAIEX's behind its switch
const STAND = new Set(["ixic", "kospi", "sse", "taiex"]);
// their sentences, the badge's tooltip (lib/indices.ts statsNote)
const NOTE = {
  ixic: "The Nasdaq 100's members stand in for the Nasdaq Composite's, whose count is not read here.",
  kospi: "The KOSPI 200's members stand in for the KOSPI's, whose count is not read here.",
  sse: "The SSE 180's members stand in for the Shanghai Composite's, whose count is not read here.",
  taiex: "Companies from TWSE's list of listed companies (TWSE Open Data) stand in for TAIEX's members, whose count is not read here.",
};
const MAIN_LABELS = ["TOPIX", "NIKKEI 225", "S&P 500", "NASDAQ COMP", "KOSPI", "HANG SENG", "SHANGHAI COMP"];
// (TAIEX's page, behind its switch since IDX-4b: TWSE's list, whose rows are "TWSE listed companies", never "members")
const LIST = { topix: "TOPIX", nk225: "Nikkei 225", spx: "S&P 500", ixic: "Nasdaq 100", kospi: "KOSPI 200", hsi: "Hang Seng", sse: "SSE 180", ndx: "Nasdaq 100", taiex: "TWSE listed companies" };
const SYMBOL = { topix: "1306.T", nk225: "^N225", spx: "^GSPC", ixic: "^IXIC", kospi: "^KS11", hsi: "^HSI", sse: "000001.SS", ndx: "^NDX", taiex: "^TWII" };
const LABEL = { topix: "TOPIX", nk225: "NIKKEI 225", spx: "S&P 500", ixic: "NASDAQ COMP", kospi: "KOSPI", hsi: "HANG SENG", sse: "SHANGHAI COMP", ndx: "NASDAQ 100", taiex: "TAIEX" };
// as the Home Screen app opens the site (e2e/phone-frame.cjs, e2e/local-copy.cjs)
const HOME = () => { Object.defineProperty(Navigator.prototype, "standalone", { get: () => true, configurable: true }); const mm = window.matchMedia.bind(window);
  window.matchMedia = (q) => { const m = mm(q); return /display-mode:\s*standalone/.test(q) ? Object.create(m, { matches: { value: true }, media: { value: q }, addEventListener: { value() {} }, removeEventListener: { value() {} } }) : m; }; };
const DEJAVU = "*{font-family:'DejaVu Sans'!important}";
// a style in force before the page draws (an init script): the page's own first measure is made in that face, as
// GitHub's faces are in force there from the start
const FACE = (css) => { const put = () => { const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); }; if (document.head) put(); else document.addEventListener("DOMContentLoaded", put); };
// every element's own letter-spacing wider by 0.5 px (e2e/header-wide.cjs `spaced`), once per element: a page drawn
// after it (another index) is widened again on its new elements only
const spaced = (p) => p.evaluate(() => { const all = [...document.body.querySelectorAll("*")].filter((e) => e.style && !e.dataset.sp), was = all.map((e) => parseFloat(getComputedStyle(e).letterSpacing) || 0); all.forEach((e, i) => { e.style.setProperty("letter-spacing", (was[i] + 0.5) + "px", "important"); e.dataset.sp = "1"; }); });

// in the page: the two parts' state ("phone" is the phone layout's sections, else the computer's panels, also in the
// classic layout on a phone)
function inPage(phone) {
  const cutOf = (els) => els.filter(Boolean).some((e) => e.scrollWidth > e.clientWidth + 0.5);
  const words = (el) => (el ? el.innerText.replace(/\s+/g, " ").trim() : null);
  // the room on the part's line with it shown: the box's content width less every child's width on one line and the gaps
  const room = (box) => {
    const cs = getComputedStyle(box), inner = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const kids = [...box.children].filter((c) => c.getClientRects().length > 0);
    const nat = (el) => { const r = document.createRange(); r.selectNodeContents(el); const ws = [...el.querySelectorAll("*")].concat(el).map((e) => [e, e.style.whiteSpace]); ws.forEach(([e]) => e.style.setProperty("white-space", "nowrap")); const w = el.matches(".aux") ? r.getBoundingClientRect().width : Math.max(r.getBoundingClientRect().width, el.getBoundingClientRect().width); ws.forEach(([e, v]) => (v ? e.style.setProperty("white-space", v) : e.style.removeProperty("white-space"))); return w; };
    const z = box.getBoundingClientRect().width / (box.offsetWidth || 1);
    // (a margin is left out: the grey words' is the head's free room itself, "auto")
    return Math.round((inner - kids.reduce((a, c) => a + nat(c) / z, 0) - (kids.length - 1) * (parseFloat(cs.columnGap) || 0)) * 10) / 10;
  };
  const part = (wrap, box, cuts, roomOf) => {
    if (!wrap || !box) return null;
    const was = wrap.classList.contains("ix-no"), h = box.getBoundingClientRect().height;
    wrap.classList.add("ix-no"); const live = box.getBoundingClientRect().height, cutLive = cutOf(cuts), liveText = words(box);
    wrap.classList.remove("ix-no"); const withIt = box.getBoundingClientRect().height, cutWith = cutOf(cuts), text = words(wrap.querySelector("a") ?? wrap), spare = roomOf ? roomOf() : null;
    wrap.classList.toggle("ix-no", was);
    return { shown: !was, h: Math.round(h * 10) / 10, live: Math.round(live * 10) / 10, withIt: Math.round(withIt * 10) / 10, cutLive, cutWith, liveText, text, drawn: words(box), spare,
      href: wrap.querySelector("a")?.getAttribute("href") ?? null, tip: (wrap.querySelector("a") ?? wrap).getAttribute("title") };
  };
  if (phone) {
    const h2 = document.querySelector(".mp-sec > h2"), kd = h2?.querySelector(".ix-kd"), note = document.querySelector(".mp-note.first"), cnt = note?.querySelector(".ix-cnt");
    const a = kd?.querySelector("a"), r = a?.getBoundingClientRect();
    // the link's tap area: the points 21 px above and below the middle of its words open it
    const tap = a && r && r.width > 0 ? [-21, 0, 21].every((dy) => { const x = r.left + r.width / 2, y = r.top + r.height / 2 + dy, hit = document.elementFromPoint(x, y); return !!hit && (hit === a || a.contains(hit)); }) : null;
    // STAND-IN in the sticky head: its badges in the as-of line (live's: one, the line's last, drawn, the sentence its
    // tooltip), and any words (the line IDX-4b first drew there, ".si-ph": "STAND-IN for the index's members ›")
    const head = document.querySelector(".mp-head"), asof = head?.querySelector(".mp-asof"), sb = asof ? [...asof.querySelectorAll(".badge")].filter((x) => x.textContent === "STAND-IN") : [];
    const si = { n: sb.length, drawn: sb.filter((x) => x.getClientRects().length > 0).length, last: !!asof && sb.length > 0 && asof.lastChild === sb[sb.length - 1], tip: sb[0]?.getAttribute("title") ?? null,
      words: !!head?.querySelector(".si-ph, .si-line, #eq-standin-line") || /for the index's members|whose count is not read here/.test(head?.innerText ?? "") };
    return { title: h2?.querySelector("span")?.textContent ?? null, link: part(kd, h2, [h2?.querySelector(".aux"), h2?.firstElementChild], () => room(h2)), count: part(cnt, note, [note], null), si, tap, tapH: r ? Math.round(r.height) : null,
      noteLines: note ? Math.round(note.getBoundingClientRect().height / parseFloat(getComputedStyle(note).lineHeight)) : null, ox: document.documentElement.scrollWidth - innerWidth };
  }
  const head = document.querySelector('.panel[data-k="eq-index"] > .phead'), kd = head?.querySelector(".ix-kd"), strip = document.querySelector("#grid > .c12:not(.panel)"), cnt = strip?.querySelector(".ix-cnt");
  return { term: document.body.classList.contains("term"), title: head?.querySelector(".t")?.textContent ?? null, link: part(kd, head, [head?.querySelector(".aux"), head?.querySelector(".t")], () => room(head)),
    count: part(cnt, strip, [strip, cnt], () => { const c = cnt.getBoundingClientRect(), s = strip.getBoundingClientRect(); return Math.round((s.right - parseFloat(getComputedStyle(strip).paddingRight) - c.right) * 10) / 10; }),
    // the strip: live's, with nothing of STAND-IN on it (the words IDX-4b first drew there, "#eq-standin"), and no
    // words in any form beside live's picks, σ legend and count (the layout re-check's F2 of 9 Dec 2026)
    si: { words: !!strip?.querySelector("#eq-standin, .ix-si") || /STAND-IN|stand in/i.test(strip?.innerText ?? ""), text: strip?.innerText.replace(/\s+/g, " ").trim() ?? null,
      extra: strip ? (() => { const r = strip.cloneNode(true); r.querySelectorAll(".pick, .legend, .ix-cnt").forEach((e) => e.remove()); return r.textContent.replace(/\s+/g, " ").trim(); })() : null },
    ox: document.documentElement.scrollWidth - innerWidth };
}
const state = (p, phone) => p.evaluate(inPage, phone);

// open an index's page in the page already drawn (no reload) and wait for its statistics and the parts' first fit
async function show(p, id, phone) {
  await p.evaluate((id) => { location.hash = `equities/${id}`; }, id);
  await p.waitForFunction(([label, phone]) => { const t = phone ? document.querySelector(".mp-sec > h2 > span")?.textContent : document.querySelector('.panel[data-k="eq-index"] .phead .t')?.textContent; return t === label && !!document.querySelector(phone ? ".mp-note.first" : "#grid .panel[data-k='eq-screener'] table, #grid .panel[data-k='eq-screener'] .empty"); }, [LABEL[id], phone], { timeout: 8000 }).catch(() => undefined);
  await p.waitForTimeout(250);
}

// one page's verdict: the parts' state against the rule, and what must be shown where the room is plain
function judge(id, s, phone, { mustLink = false, mustCount = false, members = true } = {}) {
  const bad = [];
  const sym = SYMBOL[id], linkWords = phone ? `${sym} · Key data, events, news ›` : `${sym} · KEY DATA · EVENTS · NEWS ↗`, href = `#asset/${encodeURIComponent(sym)}/data`;
  const L = s.link, C = s.count;
  if (!L) bad.push("no link part");
  else {
    if (L.h > L.live + 0.5) bad.push(`head ${L.h} px drawn, ${L.live} px in live's form`);
    if (L.shown && (L.withIt > L.live + 0.5 || L.cutWith)) bad.push(`link shown though it costs ${Math.round((L.withIt - L.live) * 10) / 10} px or cuts a word`);
    if (!L.shown && L.withIt <= L.live + 0.5 && !L.cutWith) bad.push("link left out though it fits");
    if (L.shown && (L.text !== linkWords || L.href !== href)) bad.push(`link "${L.text}" ${L.href}`);
    if (!phone && L.shown && !/^Open .+'s own page: key data, events and news$/.test(L.tip ?? "")) bad.push(`tooltip "${L.tip}"`);
    // live's form is live's words: the title and the symbol (TOPIX's PROXY badge after it; a computer's 01 and CSV)
    const liveRe = phone ? new RegExp(`^${LABEL[id].replace(/[&]/g, "\\$&")} ${sym.replace(/[.^]/g, "\\$&")}$`) : new RegExp(`^(01 )?${LABEL[id].replace(/[&]/g, "\\$&")} ${sym.replace(/[.^]/g, "\\$&")}${id === "topix" ? " ?PROXY" : ""}( CSV)?$`);
    if (!liveRe.test(L.liveText ?? "") || (!L.shown && L.drawn !== L.liveText)) bad.push(`live's form "${L.liveText}", drawn "${L.drawn}"`);
    if (mustLink && !L.shown) bad.push("link not shown where the room is plain");
    if (phone && L.shown && s.tap !== true) bad.push(`tap area under 44 px (${s.tapH} px words)`);
  }
  if (members) {
    if (!C) bad.push("no count part");
    else {
      if (C.h > C.live + 0.5) bad.push(`count's box ${C.h} px drawn, ${C.live} px in live's form`);
      if (C.shown && (C.withIt > C.live + 0.5 || C.cutWith)) bad.push(`count shown though it costs ${Math.round((C.withIt - C.live) * 10) / 10} px or cuts`);
      if (!C.shown && C.withIt <= C.live + 0.5 && !C.cutWith) bad.push("count left out though it fits");
      const want = new RegExp(`^${phone ? "· " : ""}[\\d,]+ of [\\d,]+ ${LIST[id].replace(/[&]/g, "\\$&")}${id === "taiex" ? "" : " members"} priced$`);
      if (!want.test(C.text ?? "")) bad.push(`count "${C.text}"`);
      if (!phone && !new RegExp(`^${id === "taiex" ? "Companies" : "Members"} with a price from Yahoo Finance, of the list's [\\d,]+$`).test(C.tip ?? "")) bad.push(`count tooltip "${C.tip}"`);
      if (mustCount && !C.shown) bad.push("count not shown where the room is plain");
    }
  } else if (C && C.shown) bad.push("a count without `members`");
  // STAND-IN (IDX-4b): live's badge, never words. On a phone, on the stand-in pages, one badge after the as-of words,
  // drawn, the page's sentence its tooltip, and none on the other pages; on the strip (a computer, and the classic
  // layout) nothing, as live
  const S = s.si;
  if (!S) bad.push("STAND-IN not read");
  else if (!phone) { if (S.words) bad.push(`STAND-IN on the strip ("${S.text}"), where live has none`); if (S.extra) bad.push(`words on the strip beside live's picks, legend and count: "${S.extra.slice(0, 120)}"`); }
  else {
    if (S.words) bad.push("STAND-IN in words in the head, where live has its badge");
    if (STAND.has(id) ? S.n !== 1 || S.drawn !== 1 || !S.last || S.tip !== NOTE[id] : S.n !== 0) bad.push(`STAND-IN badges in the as-of line: ${S.n} (${S.drawn} drawn${S.n ? `, the line's last ${S.last}, tooltip "${S.tip}"` : ""})${STAND.has(id) ? "" : " on a page whose members are its own"}`);
  }
  if (s.ox > 0) bad.push(`${s.ox} px sideways`);
  return bad;
}
// one line of the report: each page, + where the part is shown, – where it is left out, with the room left in px
const one = (x) => (x ? `${x.shown ? "+" : "–"}${x.spare != null ? `(${x.spare})` : ""}` : "?");
const brief = (rows) => rows.map(([id, s]) => `${id} ${one(s.link)}/${one(s.count)}${s.si && s.si.n ? "/STAND-IN" : ""}`).join(" ");

module.exports = { IDS, MAIN_LABELS, LIST, SYMBOL, LABEL, NOTE, HOME, DEJAVU, FACE, spaced, state, show, judge, brief };
