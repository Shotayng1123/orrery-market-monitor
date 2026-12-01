// A stock's line on its chart's head, whose name, sector and industry may be of any length (section [10] of
// source-lines.cjs until the check of fix part 4, 23 Nov 2026, moved here and widened; EQUITIES' heads, its section
// [9], are the suite source-lines-fit: each suite stays under three minutes). On the local copy (5179), six tabs
// (`om_paper` "0"); every page sets its clock (`om_mock_now`), so nothing here depends on the hour or the day. Lengths
// are CSS px of the page's own layout.
//   [10] a Tokyo stock's line: its memberships' credit on the line ("(Nikkei, JPX · personal use)", WD-6), and, for
//       real-world names, sectors and industries and for far longer ones, at the least window of each text size and the
//       windows where the credit made the line too long for its head (N1 of the check of fix part 4: "… · Yah…", at
//       worst "… (Nikkei, JPX · …"), in both letter placements: nothing of the line cut or drawn off its head; the
//       symbol, the memberships, their credit, "personal use" and Yahoo Finance always drawn whole in it; the industry
//       left out before the sector and the sector before the exchange; the whole line its tooltip, and a title cut only
//       where it is wider than its head's whole line, with the whole name as its own; in the scrolling layout and the
//       classic phone layout (where the computer's page is drawn on a touch screen) the credit adds at most one line
//       to the head; a US stock outside the Nasdaq 100 carries no credit; "personal use" opens Help at its paragraph; in the classic
//       phone layout, names of 37 to 51 characters at 320 and 390 px: the line on a row of its own under a title that
//       leaves it less room than its longest part, every part that is never left out whole inside the window and the
//       panel (N5-1 of the check of fix part 5: it ran off the screen)
//   [11] a Nasdaq 100 member's line credits Nasdaq's list, "(Nasdaq · personal use)" (IDX-1c, 1 Dec 2026: the owner's
//       decision of 24 Nov 2026; the designer's §2.1 and D-R13 of the review of the index pages' work order), the
//       local copy's NVDA and real-world names, industries and sectors as the constituents' lists give them, at 1440x900,
//       1366x768 and 1280x720 at every text size and the least window of each, with the one-screen setting (where the
//       window is too small for that layout at a size, the scrolling one is drawn), and in the classic phone layout at
//       430, 390 and 320 px, in both letter placements and in a wide face: the credit and "personal use" whole in the
//       head, nothing of the line cut or off its head, the symbol, the memberships and Yahoo Finance never left out;
//       each line against the same line without the credit (live's): in the one-screen layout the head and the chart
//       not one px taller or shorter, and NVDA's parts all on view where live's are; in a layout that wraps the line the
//       credit costs the head at most one line, as a Tokyo stock's does, the chart no shorter; a stock outside the
//       Nasdaq 100 (JPMorgan's, in the S&P 500 alone) drawn as live draws it, with no credit. The room the credit leaves
//       and where it costs a part or a line are printed with each window
// It must pass as installed and GitHub's way (letters on whole px).
// Run from web/:  node e2e/run.cjs stock-line   (the runner starts the server this needs; see e2e/run.cjs)
const { chromium, devices } = require("playwright");
const MOCK = "http://localhost:5179/orrery-market-monitor/";
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 2400)}`); };
const TOKYO_OPEN = "2026-11-24T02:00:00Z";   // Tue 24 Nov 10:00 SGT, Tokyo open
const DEJAVU = "*{font-family:'DejaVu Sans'!important}";
const label = (w, h, size) => `${w}x${h}${size !== "AUTO" ? ` ${size}` : ""}`;
const settle = async (p, ms = 250) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(ms); };
const frames = (p) => p.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
// a face put in by the check comes with no font event (a page's own web face sends "loadingdone", on which the fit runs
// again): a resize, on which the fit runs too, has every source line fitted in the face now drawn
const face = async (p, css) => { if (!css) return; await p.addStyleTag({ content: css }); await p.evaluate(() => window.dispatchEvent(new Event("resize"))); await settle(p, 300); };


(async () => {
  const b = await chromium.launch();
  try {
    // N1 of the check of fix part 4: WD-6's credit made a Tokyo stock's line longer than its head at the least window of
    // each text size, for longer real names, and the head cut it with an ellipsis (the check read the local copy's short
    // name at two windows). The line now leaves out its descriptive parts first (Panel `auxDrop`): the industry, then the
    // sector, then the exchange, and only then takes the head's second line; the symbol, the memberships, their credit,
    // "personal use" and Yahoo Finance are never left out. Names, sectors and industries are put in with `om_mock_names`
    // (lib/mockStock.ts): real-world ones as their sources would give them, and far longer ones.
    console.log("\n[10] a Tokyo stock's line: its credit on the line, nothing of it cut, its sources never left out, whatever the length of its name, sector and industry (WD-6, N1)");
    {
      const X = (n, w) => w.repeat(Math.ceil(n / w.length)).slice(0, n).trim();
      const NAMES = [
        ["7203.T", "Toyota Motor Corporation", "Consumer Discretionary", "Auto Manufacturers"],
        ["8035.T", "Tokyo Electron Limited", "Information Technology", "Semiconductor Equipment & Materials"],
        ["6857.T", "Advantest Corporation", "Information Technology", "Semiconductor Equipment & Materials"],
        ["7974.T", "Nintendo Co., Ltd.", "Communication Services", "Electronic Gaming & Multimedia"],
        ["8766.T", "Tokio Marine Holdings, Inc.", "Financials", "Insurance - Property & Casualty"],
        ["6301.T", "Komatsu Ltd.", "Industrials", "Farm & Heavy Construction Machinery"],
        ["8306.T", "Mitsubishi UFJ Financial Group, Inc.", "Financials", "Banks - Diversified"],
        ["6501.T", "Hitachi, Ltd.", "Industrials", "Specialty Industrial Machinery"],
        ["4063.T", "Shin-Etsu Chemical Co., Ltd.", "Materials", "Specialty Chemicals"],
        ["9433.T", "KDDI Corporation", "Communication Services", "Telecom Services"],
        ["9501.T", "Tokyo Electric Power Company Holdings, Incorporated", "Utilities", "Utilities - Regulated Electric"],
        // far longer than any real one: the name; the sector and industry; all three; all three absurd
        ["9991.T", "Nippon Stand-in Holdings, a Registered Name Far Longer Than Any Listed Company's, Written Out", "Information Technology", "Semiconductor Equipment & Materials"],
        ["9992.T", "Tokyo Electron Limited", "A Stand-in Sector Whose Name Runs Far Longer Than Any GICS Sector's Name", "A Stand-in Industry Whose Name Runs Far Longer Than Any Industry a Source Gives It"],
        ["9993.T", "Nippon Stand-in Holdings, a Registered Name Far Longer Than Any Listed Company's, Written Out in Full for the Checks", "A Stand-in Sector Whose Name Runs Far Longer Than Any GICS Sector's", "A Stand-in Industry Whose Name Runs Far Longer Than Any Industry a Source Gives, for the Checks of the Line"],
        ["9994.T", X(400, "Absurdly Long Name "), X(300, "Absurd Sector "), X(300, "Absurd Industry ")],
      ];
      const names = Object.fromEntries(NAMES.map(([s, n, se, i]) => [s, [n, se, i]]));
      // the head as it was before the credit (dfd0970): the whole line, no part left out, and no credit
      const BEFORE = "#st-members-by{display:none!important}.phead .aux.src-fit [data-drop]{display:inline!important}";
      const opening = async (ctx, prefs, extra = {}) => { await ctx.addInitScript(([at, prefs, names, extra]) => { try { localStorage.setItem("om_mock_now", at); if (prefs) localStorage.setItem("om_prefs", JSON.stringify(prefs)); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); localStorage.setItem("om_mock_names", JSON.stringify(names)); for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v); } catch {} }, [TOKYO_OPEN, prefs, names, extra]); };
      // the line as drawn: each of its parts (on view or left out), whether it lies whole inside the head, the form
      const line = (p) => p.evaluate(() => {
        const hd = document.querySelector(".panel[data-k='st-chart'] > .phead"), a = hd?.querySelector(":scope > .aux"), t = hd?.querySelector(":scope > .t");
        if (!hd || !a) return null;
        const R = (e) => e.getBoundingClientRect(), hr = R(hd), z = Number(document.body.style.zoom) || 1;
        const shown = (e) => { if (!e || !e.getClientRects().length) return false; for (let x = e; x && x !== a; x = x.parentElement) if (getComputedStyle(x).display === "none") return false; return true; };
        const inHead = (e) => { if (!shown(e)) return false; const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()].filter((r) => r.width > 0.5); return rs.length > 0 && rs.every((r) => r.left >= hr.left - 0.5 && r.right <= hr.right + 0.5 && r.top >= hr.top - 0.5 && r.bottom <= hr.bottom + 0.5); };
        const long = a.querySelector(":scope > .src-long") ?? a, cs = getComputedStyle(a), lcs = getComputedStyle(long), rg = document.createRange(); rg.selectNodeContents(long);
        const need = rg.getBoundingClientRect().width, box = R(a).width - (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) * z;
        const parts = [...long.querySelectorAll(".sp")].map((e) => ({ text: e.textContent.replace(/\s+/g, " ").trim(), drop: e.closest("[data-drop]")?.dataset.drop ?? null, on: shown(e), whole: inHead(e) }));
        const by = document.querySelector("#st-members-by"), pu = by?.querySelector(".puse");
        const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.45;
        return { term: document.body.classList.contains("term"), symbol: document.querySelector(".panel[data-k='st-chart'] .phead .aux .src-long > .sp")?.textContent ?? "", parts, by: by ? by.textContent.replace(/\s+/g, " ").trim() : null, byWhole: inHead(by), puWhole: pu ? inHead(pu) : null, tip: a.title, whole: (long.textContent ?? "").replace(/\s+/g, " ").trim(),
          cut: ((lcs.whiteSpace === "nowrap" || cs.whiteSpace === "nowrap") && !a.classList.contains("wrap") && need > box + 0.01) || a.scrollWidth > a.clientWidth + 0.5, form: ["d1", "d2", "d3"].find((c) => a.classList.contains(c)) ?? "whole", second: a.classList.contains("wrap"),
          titleCut: !!t && t.scrollWidth > t.clientWidth + 0.5, titleTip: t?.title ?? "", title: t?.textContent ?? "", headH: hr.height / z, line: lh, sideways: document.documentElement.scrollWidth - innerWidth,
          // on the head's second line (one-screen layout), whether the next part left out would still fit that line on
          // one line: the line takes back what its second line has room for (the designer's verdict on fix part 5)
          canTakeBack: (() => {
            const lv = ["d1", "d2", "d3"].find((c) => a.classList.contains(c));
            if (!document.body.classList.contains("term") || !a.classList.contains("wrap") || !lv) return false;
            const lower = [...new Set([...long.querySelectorAll("[data-drop]")].map((e) => Number(e.dataset.drop)))].filter((n) => n < Number(lv[1])).sort(), to = lower.length ? lower[lower.length - 1] : 0;
            a.classList.remove(lv); if (to) a.classList.add(`d${to}`);
            const ws = [a.style.whiteSpace, long.style.whiteSpace]; a.style.whiteSpace = "nowrap"; long.style.whiteSpace = "nowrap";
            const r2 = document.createRange(); r2.selectNodeContents(long); const fits = r2.getBoundingClientRect().width <= R(a).width - (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) * z;
            [a.style.whiteSpace, long.style.whiteSpace] = ws; if (to) a.classList.remove(`d${to}`); a.classList.add(lv);
            return fits;
          })(),
          // a title may be cut only where it alone is wider than its head's whole line (beside the CSV button, where drawn)
          titleTooWide: !!t && t.clientWidth > 0 && (() => { const hs = getComputedStyle(hd), csv = hd.querySelector(":scope > .csvbtn"), cw = csv && csv.getClientRects().length ? R(csv).width + (parseFloat(hs.columnGap) || 0) * z : 0; return R(t).width * (t.scrollWidth / t.clientWidth) > hr.width - (parseFloat(hs.paddingLeft) + parseFloat(hs.paddingRight)) * z - cw + 0.5; })() };
      });
      // the rule, on one line as read: every part that may never go drawn whole in the head; the parts left out in order;
      // the whole line the tooltip; a title cut only where it alone is wider than its head's line, its tooltip whole
      const against = (r, sym, name) => {
        if (!r) return ["no line"];
        const w = [], keep = r.parts.filter((x) => x.drop === null), gone = r.parts.filter((x) => !x.on).map((x) => Number(x.drop));
        if (r.cut) w.push("cut");
        if (r.sideways > 0) w.push(`sideways ${r.sideways}`);
        for (const x of keep) if (!x.whole) w.push(`"${x.text}" not whole in its head`);
        if (r.by !== "(Nikkei, JPX · personal use)" || !r.byWhole || r.puWhole !== true) w.push(`credit ${JSON.stringify(r.by)} whole ${r.byWhole}, personal use ${r.puWhole}`);
        if (!keep.some((x) => x.text === "Yahoo Finance") || !keep.some((x) => x.text === sym) || !keep.some((x) => /^NK225, TOPIX$/.test(x.text))) w.push("a source part missing");
        for (const n of gone) if (r.parts.some((x) => x.drop !== null && Number(x.drop) < n && x.on)) w.push(`part ${n} left out before a lower one`);
        const unstar = (x) => x.replace(/^[☆★]\s*/, "");
        if (unstar(r.tip) !== unstar(r.whole) || !r.tip.includes(names[sym]?.[1] ?? "") || !r.tip.includes("Yahoo Finance")) w.push(`tooltip is not the whole line: "${r.tip}"`);
        if (r.titleCut && r.titleTip !== name.toUpperCase().trim() && r.titleTip !== name.trim()) w.push("title cut, tooltip not whole");
        if (r.titleCut && !r.titleTooWide) w.push("a title that fits its head's line cut");
        if (r.canTakeBack) w.push(`on the second line with ${r.form}, though the next part left out fits there`);
        return w;
      };
      const WINDOWS = [[1179, 540, "AUTO"], [1114, 540, "S"], [1310, 560, "M"], [1507, 644, "L"], [1769, 756, "XL"], [1179, 800, "AUTO"], [1114, 800, "S"]];
      for (const [w, h, size, css] of [...WINDOWS.map((x) => [...x, ""]), [1179, 540, "AUTO", DEJAVU]]) {
        const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        await opening(ctx, { size, compact: true, v: 2 });
        const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
        await p.goto(`${MOCK}#asset/7203.T`, { waitUntil: "networkidle" }); await p.waitForSelector(".panel[data-k='st-chart'] .phead .aux", { timeout: 20000 });
        await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p); await face(p, css);
        const seen = [], bad = [];
        for (const [sym, name] of NAMES) {
          await p.evaluate((s) => { location.hash = `asset/${s}`; }, sym);
          await p.waitForFunction((s) => (document.querySelector(".panel[data-k='st-chart'] .phead .aux")?.textContent ?? "").includes(` ${s}`), sym, { timeout: 10000 }).catch(() => {});
          await frames(p); await p.waitForTimeout(60); await frames(p);
          const r = await line(p), why = against(r, sym, name);
          seen.push(`${sym} ${r?.form ?? "?"}${r?.second ? "+second line" : ""}${r?.titleCut ? " (title cut)" : ""}`);
          if (why.length) bad.push({ sym, why, r: r && { form: r.form, second: r.second, parts: r.parts.filter((x) => !x.whole).map((x) => x.text) } });
        }
        const forms = {}; for (const s of seen) { const f = s.split(" ")[1]; forms[f] = (forms[f] ?? 0) + 1; }
        ck(`${label(w, h, size)}${css ? " in DejaVu Sans" : ""}: ${NAMES.length} Tokyo stocks' lines (${Object.entries(forms).map(([f, n]) => `${f} ${n}`).join(", ")}): none cut or off its head; the symbol, "NK225, TOPIX", "(Nikkei, JPX · personal use)" and "Yahoo Finance" whole in every head; parts left out in order; the whole line the tooltip`, bad.length === 0 && errs.length === 0, { bad, seen, errs });
        await ctx.close();
      }

      // the local copy's own two stocks, in both computer layouts: the credit drawn, "personal use" opening Help; a US
      // stock's line credits Nasdaq's list where it is in the Nasdaq 100 (IDX-1c), and carries none outside it (JPM, put
      // in the S&P 500 alone with `om_mock_indices`); in the scrolling layout the credit adds at most one line to its head
      for (const [w, h, size, compact] of [[1440, 900, "AUTO", true], [1179, 800, "AUTO", true], [1440, 900, "AUTO", false], [1280, 720, "AUTO", false], [1024, 768, "AUTO", false]]) {
        const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        await opening(ctx, { size, compact, v: 2 }, { om_mock_indices: JSON.stringify({ JPM: ["SP500"] }) });
        const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
        const read = async (sym) => { await p.goto(`${MOCK}#asset/${sym}`, { waitUntil: "networkidle" }); await p.waitForSelector(".panel[data-k='st-chart'] .phead .aux", { timeout: 20000 }); await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p, 300); return line(p); };
        const us = await read("NVDA"), out = await read("JPM"), jp = await read("7203.T");
        const tip = await p.evaluate(() => document.querySelector("#st-members-by")?.getAttribute("title") ?? "");
        const without = await p.addStyleTag({ content: BEFORE }); await frames(p); await p.waitForTimeout(150);
        const bare = await line(p); await without.evaluate((e) => e.remove()); await frames(p); await p.waitForTimeout(150);
        if (await p.locator("#st-members-by .puse").count()) { await p.locator("#st-members-by .puse").click(); await p.waitForTimeout(350); }
        const helpAt = await p.evaluate(() => !!document.querySelector("#help-personal-use.at"));
        const added = jp && bare ? Math.round((jp.headH - bare.headH) * 10) / 10 : null;
        ck(`${label(w, h, size)} ${compact ? "one-screen" : "scrolling"}: 7203.T reads "${jp?.whole}", the credit "${jp?.by}" drawn whole in its head, "personal use" opening Help at its paragraph (${helpAt}); the credit adds ${added} px to the head (a line is ${jp ? Math.round(jp.line * 10) / 10 : "?"}); NVDA (S&P 500, Nasdaq 100) credits Nasdaq's list, "${us?.by}", whole ("${us?.whole}"); JPM (S&P 500 alone: Wikipedia's list) carries none ("${out?.whole}")`,
          !!jp && jp.by === "(Nikkei, JPX · personal use)" && jp.byWhole && jp.puWhole === true && !jp.cut && helpAt && /Nikkei Inc\., its weights file/.test(tip) && /list of TSE-listed issues/.test(tip) && added !== null && added <= jp.line + 1 && !!us && us.by === "(Nasdaq · personal use)" && us.byWhole && us.puWhole === true && !us.cut && !!out && out.by === null && !out.cut && / · SP500 · Yahoo Finance$/.test(out.whole) && errs.length === 0, { jp, us, out, helpAt, added, errs });
        await ctx.close();
      }

      // the classic phone layout (the computer's page on a phone, CLASSIC LAYOUT): a touch screen, where the credit is
      // why it is drawn (WD-6); it adds at most one line to the head (it added two, the check of fix part 4: 83 to 125 px)
      const heights = [];
      for (const [w, h] of [[390, 844], [375, 667], [360, 800]]) {
        const ctx = await b.newContext({ ...devices["iPhone 13"], viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        await opening(ctx, null, { om_phone_v2: "0" });
        const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
        await p.goto(`${MOCK}#asset/7203.T`, { waitUntil: "networkidle" }); await p.waitForSelector(".panel[data-k='st-chart'] .phead .aux", { timeout: 20000 });
        await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p, 300);
        const jp = await line(p);
        const without = await p.addStyleTag({ content: BEFORE }); await frames(p); await p.waitForTimeout(150);
        const bare = await line(p); await without.evaluate((e) => e.remove());
        const added = jp && bare ? Math.round((jp.headH - bare.headH) * 10) / 10 : null;
        heights.push(`${w} px: ${jp ? Math.round(jp.headH) : "?"} px (${bare ? Math.round(bare.headH) : "?"} with the whole line and no credit)`);
        ck(`the classic phone layout at ${w} px: the credit "${jp?.by}" drawn whole in its head, "personal use" whole; the head ${jp ? Math.round(jp.headH) : "?"} px (${jp?.parts.filter((x) => !x.on).map((x) => x.text).join(", ") || "nothing"} left out), ${added} px more than the whole line without the credit (at most a line, ${jp ? Math.round(jp.line * 10) / 10 : "?"} px); no sideways scroll`,
          !!jp && jp.by === "(Nikkei, JPX · personal use)" && jp.byWhole && jp.puWhole === true && added !== null && added <= jp.line + 1 && jp.sideways <= 0 && errs.length === 0, { jp, bare, errs });
        await ctx.close();
      }
      console.log(`    the stock's head in the classic phone layout: ${heights.join("; ")}`);

      // N5-1 of the check of fix part 5: in the classic phone layout a long name (about 31 characters at 320 px, 42 at
      // 390) left the line next to no room beside the title, and the line, drawn as a block, ran off the panel and the
      // screen ("Yahoo Finance", the credit and "personal use" with it; 7203.T's 24 characters never showed it). Where
      // the title leaves it less room than its longest part, the line takes a row of its own under the title, the
      // head's whole width, and flows there as text. Real-world names of 37 to 51 characters, in both letter placements
      // and once in a wide face: the symbol, the memberships, their credit, "personal use" and Yahoo Finance each lie
      // whole inside the window, the panel and the head; no sideways scroll
      const LONGER = [
        ["9501.T", "Tokyo Electric Power Company Holdings, Incorporated", "Utilities", "Utilities - Regulated Electric"],
        ["9503.T", "The Kansai Electric Power Company, Incorporated", "Utilities", "Utilities - Regulated Electric"],
        ["9509.T", "Hokkaido Electric Power Company, Incorporated", "Utilities", "Utilities - Regulated Electric"],
        ["9506.T", "Tohoku Electric Power Company, Incorporated", "Utilities", "Utilities - Regulated Electric"],
        ["9432.T", "Nippon Telegraph and Telephone Corporation", "Communication Services", "Telecom Services"],
        ["9502.T", "Chubu Electric Power Company, Incorporated", "Utilities", "Utilities - Regulated Electric"],
        ["8316.T", "Sumitomo Mitsui Financial Group, Inc.", "Financials", "Banks - Diversified"],
        ["4502.T", "Takeda Pharmaceutical Company Limited", "Health Care", "Drug Manufacturers - Specialty & Generic"],
      ];
      const longer = Object.fromEntries(LONGER.map(([s, n, se, i]) => [s, [n, se, i]]));
      // each part that is never left out, and "personal use", as a person sees it: every rect of its text inside the
      // window, the panel and the head
      const seen = (p) => p.evaluate(() => {
        const pn = document.querySelector(".panel[data-k='st-chart']"), hd = pn?.querySelector(":scope > .phead"), a = hd?.querySelector(":scope > .aux");
        if (!pn || !hd || !a) return null;
        const R = (e) => e.getBoundingClientRect(), hr = R(hd), pr = R(pn), z = Number(document.body.style.zoom) || 1;
        const left = Math.max(hr.left, pr.left, 0), right = Math.min(hr.right, pr.right, innerWidth);
        const whole = (e) => { if (!e || !e.getClientRects().length) return false; const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()].filter((r) => r.width > 0.5); return rs.length > 0 && rs.every((r) => r.left >= left - 0.5 && r.right <= right + 0.5 && r.top >= hr.top - 0.5 && r.bottom <= hr.bottom + 0.5); };
        const keep = [...a.querySelectorAll(":scope > .src-long .sp")].filter((e) => !e.closest("[data-drop]") && !e.parentElement.closest(".sp"));
        const parts = keep.map((e) => ({ text: e.textContent.replace(/\s+/g, " ").trim(), whole: whole(e) }));
        const pu = a.querySelector("#st-members-by .puse"), t = hd.querySelector(":scope > .t");
        // N6-1 of the check of fix part 6: on its own row the line breaks only between its parts, unless a part alone is
        // wider than the row; every part on view, the descriptive ones too
        const lh = parseFloat(getComputedStyle(a).lineHeight) || 14, row = R(a).width;
        const split = [...a.querySelectorAll(":scope > .src-long .sp")].filter((e) => !e.parentElement.closest(".sp") && e.getClientRects().length).filter((e) => {
          const rg = document.createRange(); rg.selectNodeContents(e); const rs = [...rg.getClientRects()].filter((r) => r.width > 0.5);
          if (!rs.length) return false; const t0 = Math.min(...rs.map((r) => r.top));
          return rs.some((r) => r.top > t0 + lh / 2) && rs.reduce((x, r) => x + r.width, 0) <= row + 0.5;
        }).map((e) => e.textContent.replace(/\s+/g, " ").trim());
        // the title: never past the panel's edge or the window's; cut only with an ellipsis, the whole name its tooltip
        const ts = t ? getComputedStyle(t) : null, tcut = !!t && t.scrollWidth > t.clientWidth + 0.5;
        const titleOk = !!t && R(t).right <= Math.min(pr.right, innerWidth) + 0.5 && (!tcut || (ts.textOverflow === "ellipsis" && /clip|hidden/.test(ts.overflowX) && t.title === t.textContent.trim()));
        return { split, titleOk, titleCut: tcut, parts, pu: whole(pu), form: (["d1", "d2", "d3"].find((c) => a.classList.contains(c)) ?? "whole") + (a.classList.contains("wrap") ? "+own row" : ""), headH: Math.round((hr.height / z) * 10) / 10, title: t?.textContent ?? "", sideways: document.documentElement.scrollWidth - innerWidth };
      });
      for (const [w, h, css] of [[320, 568, ""], [390, 844, ""], [320, 568, DEJAVU], [390, 844, DEJAVU]]) {
        const ctx = await b.newContext({ ...devices["iPhone 13"], viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        await ctx.addInitScript(([at, names]) => { try { localStorage.setItem("om_mock_now", at); localStorage.setItem("om_a2hs_hide", "1"); localStorage.setItem("om_paper", "0"); localStorage.setItem("om_phone_v2", "0"); localStorage.setItem("om_mock_names", JSON.stringify(names)); } catch {} }, [TOKYO_OPEN, longer]);
        const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
        // attached, not visible: a line that a title leaves no room has no size (as at 2d28d6e), and that is a failed check, not a stop
        await p.goto(`${MOCK}#asset/${LONGER[0][0]}`, { waitUntil: "networkidle" }); await p.waitForSelector(".panel[data-k='st-chart'] .phead .aux", { state: "attached", timeout: 20000 });
        await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p, 300); await face(p, css);
        const got = [], bad = [];
        for (const [sym, name] of LONGER) {
          await p.evaluate((s) => { location.hash = `asset/${s}`; }, sym);
          await p.waitForFunction(([s, nm]) => (document.querySelector(".panel[data-k='st-chart'] .phead .aux")?.textContent ?? "").includes(` ${s}`) && (document.querySelector(".panel[data-k='st-chart'] .phead .t")?.textContent ?? "") === nm.toUpperCase(), [sym, name], { timeout: 10000 }).catch(() => {});
          await frames(p); await p.waitForTimeout(60); await frames(p);
          const r = await seen(p);
          got.push(`${sym} (${name.length}) ${r ? `${r.form} ${r.headH} px${r.titleCut ? " title cut" : ""}` : "?"}`);
          const miss = r ? r.parts.filter((x) => !x.whole).map((x) => x.text) : ["no line"];
          const need = r ? ["Yahoo Finance", sym, "NK225, TOPIX", "(Nikkei, JPX · personal use)"].filter((x) => !r.parts.some((y) => y.text === x)) : [];
          if (!r || miss.length || need.length || !r.pu || r.sideways > 0 || r.title !== name.toUpperCase() || r.split.length || !r.titleOk) bad.push({ sym, miss, need, pu: r?.pu, sideways: r?.sideways, title: r?.title, split: r?.split, titleOk: r?.titleOk });
        }
        ck(`the classic phone layout at ${w} px${css ? " in DejaVu Sans" : ""}: ${LONGER.length} Tokyo stocks of 37 to 51 characters (${got.join("; ")}): the symbol, "NK225, TOPIX", "(Nikkei, JPX · personal use)", "personal use" and "Yahoo Finance" each whole inside the window, the panel and the head; no part split over two lines; a title wider than its row ends with an ellipsis inside the panel, its tooltip whole (${got.filter((x) => / title cut/.test(x)).length} cut); no sideways scroll`, bad.length === 0 && errs.length === 0, { bad, got, errs });
        await ctx.close();
      }

      // [11] IDX-1c (1 Dec 2026): a Nasdaq 100 member's line credits Nasdaq's list, "(Nasdaq · personal use)" (the owner's
      // decision of 24 Nov 2026: Nasdaq's list "as personal use"; the designer's §2.1 and D-R13). Until then a US stock's
      // line named its NDX membership with no credit. The page is for everyone (no switch): a stock outside the Nasdaq 100
      // is drawn as live draws it. Each line is read as drawn, then with the credit taken out and the line fitted again,
      // which is live's line (MembersBy drew nothing for NDX there): in the one-screen layout, where the head's height and
      // the chart's are fixed, the credit may take no height from either; in a layout that wraps the line it costs at most
      // one line, as a Tokyo stock's does (README, "Data sources"). Real-world names, sectors and industries as the
      // constituents' lists give them (the longest GICS sub-industry, PACCAR's, among them), put in with `om_mock_names`
      // and `om_mock_indices` (lib/mockStock.ts); CCEP is in the Nasdaq 100 alone.
      console.log("\n[11] a Nasdaq 100 member's line credits Nasdaq's list, \"(Nasdaq · personal use)\": whole, never cut, no height taken in the one-screen layout; a stock outside the Nasdaq 100 as live (IDX-1c)");
      {
        const US = [
          ["NVDA", null, null, null, null],
          ["CTSH", "Cognizant Technology Solutions Corporation", "Information Technology", "IT Consulting & Other Services", ["SP500", "NDX"]],
          ["PCAR", "PACCAR Inc", "Industrials", "Construction Machinery & Heavy Transportation Equipment", ["SP500", "NDX"]],
          ["AMAT", "Applied Materials, Inc.", "Information Technology", "Semiconductor Materials & Equipment", ["SP500", "NDX"]],
          ["CCEP", "Coca-Cola Europacific Partners PLC", "Consumer Staples", "Beverages - Non-Alcoholic", ["NDX"]],
          ["JPM", "JPMorgan Chase & Co.", "Financials", "Diversified Banks", ["SP500"]],
        ];
        const extra = { om_mock_names: JSON.stringify(Object.fromEntries(US.filter((x) => x[1]).map(([s, n, se, i]) => [s, [n, se, i]]))), om_mock_indices: JSON.stringify(Object.fromEntries(US.filter((x) => x[4]).map(([s, , , , i]) => [s, i]))) };
        const HIDE = "#st-members-by{display:none!important}";
        const refit = async (p) => { await p.evaluate(() => window.dispatchEvent(new Event("resize"))); await frames(p); await p.waitForTimeout(60); await frames(p); };
        // the room the line leaves on its head's line (the whole line, drawn on one line, against the head's room), the
        // chart's height, and the parts on view
        const more = (p) => p.evaluate(() => {
          const a = document.querySelector(".panel[data-k='st-chart'] > .phead > .aux"), long = a?.querySelector(":scope > .src-long"); if (!a || !long) return null;
          const cs = getComputedStyle(a), z = Number(document.body.style.zoom) || 1, ws = [a.style.whiteSpace, long.style.whiteSpace]; a.style.whiteSpace = "nowrap"; long.style.whiteSpace = "nowrap";
          const rg = document.createRange(); rg.selectNodeContents(long); const need = rg.getBoundingClientRect().width; [a.style.whiteSpace, long.style.whiteSpace] = ws;
          const cv = document.querySelector(".panel[data-k='st-chart'] canvas");
          return { spare: Math.round(a.getBoundingClientRect().width - (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) * z - need), chartH: cv ? Math.round(cv.getBoundingClientRect().height * 10) / 10 : null, panelH: Math.round(document.querySelector(".panel[data-k='st-chart']").getBoundingClientRect().height * 10) / 10 };
        });
        const check = (r, l, sym, members, term) => {
          const w = [], ndx = members.includes("NDX"), keep = r.parts.filter((x) => x.drop === null), gone = r.parts.filter((x) => !x.on).map((x) => Number(x.drop));
          if (r.cut) w.push("cut");
          if (r.sideways > 0) w.push(`sideways ${r.sideways}`);
          for (const x of keep) if (!x.whole) w.push(`"${x.text}" not whole in its head`);
          if (!keep.some((x) => x.text === sym) || !keep.some((x) => x.text === members.join(", ")) || !keep.some((x) => x.text === "Yahoo Finance")) w.push("a part that is never left out missing");
          for (const n of gone) if (r.parts.some((x) => x.drop !== null && Number(x.drop) < n && x.on)) w.push(`part ${n} left out before a lower one`);
          const unstar = (x) => x.replace(/^[☆★]\s*/, "");
          if (unstar(r.tip) !== unstar(r.whole)) w.push(`tooltip is not the whole line: "${r.tip}"`);
          if (ndx) {
            if (r.by !== "(Nasdaq · personal use)" || !r.byWhole || r.puWhole !== true) w.push(`credit ${JSON.stringify(r.by)} whole ${r.byWhole}, personal use ${r.puWhole}`);
            if (term && (Math.abs(r.headH - l.headH) > 0.5 || r.chartH !== l.chartH)) w.push(`the head ${l.headH} -> ${r.headH} px, the chart ${l.chartH} -> ${r.chartH} px in the one-screen layout`);
            if (!term && (r.headH - l.headH > r.line + 1 || (r.chartH ?? 0) < (l.chartH ?? 0) - 0.5)) w.push(`the head ${l.headH} -> ${r.headH} px (more than a line), the chart ${l.chartH} -> ${r.chartH} px`);
            if (sym === "NVDA" && term && r.parts.some((x, i) => !x.on && l.parts[i]?.on)) w.push(`NVDA's ${r.parts.filter((x, i) => !x.on && l.parts[i]?.on).map((x) => `"${x.text}"`).join(", ")} left out, on view on live's line`);
          } else if (r.by !== null || r.whole !== l.whole || r.form !== l.form || Math.abs(r.headH - l.headH) > 0.5 || r.chartH !== l.chartH) w.push(`not live's line: "${r.whole}" ${r.form} ${r.headH} px against "${l.whole}" ${l.form} ${l.headH} px`);
          return w;
        };
        const sweep = async (p, term0) => {
          const bad = [], notes = [];
          for (const [sym, , , , ix] of US) {
            const members = ix ?? ["SP500", "NDX"];
            await p.evaluate((s) => { location.hash = `asset/${s}`; }, sym);
            await p.waitForFunction((s) => (document.querySelector(".panel[data-k='st-chart'] .phead .aux")?.textContent ?? "").includes(` ${s}`), sym, { timeout: 10000 }).catch(() => {});
            await frames(p); await p.waitForTimeout(80); await frames(p);
            const r = await line(p), rm = await more(p);
            const st = await p.addStyleTag({ content: HIDE }); await refit(p);
            const l = await line(p), lm = await more(p); await st.evaluate((e) => e.remove()); await refit(p);
            if (!r || !l || !rm || !lm) { bad.push({ sym, why: ["no line"] }); continue; }
            const term = term0 ?? r.term, why = check({ ...r, chartH: rm.chartH }, { ...l, chartH: lm.chartH }, sym, members, term);
            const lost = r.parts.filter((x, i) => !x.on && l.parts[i]?.on).map((x) => x.text);
            // the one-screen layout: the room left on the head's line, or the form the line took; a layout that wraps the
            // line: whether the credit cost the head a line; either way, the parts left out where live's line shows them
            const grew = Math.round((r.headH - l.headH) * 10) / 10;
            notes.push(`${sym} ${!members.includes("NDX") ? "as live" : `${term ? (rm.spare >= 0 ? `${rm.spare} px to spare` : `${r.form}${r.second ? "+second line" : ""}`) : grew > 0.5 ? `a line more (+${grew} px)` : "no line more"}${lost.length ? ` (left out: ${lost.join(", ")})` : ""}`}`);
            if (why.length) bad.push({ sym, why });
          }
          return { bad, notes };
        };
        const WIN = [];
        for (const [w, h] of [[1440, 900], [1366, 768], [1280, 720]]) for (const size of ["AUTO", "S", "M", "L", "XL"]) WIN.push([w, h, size, ""]);
        WIN.push([1179, 540, "AUTO", ""], [1114, 540, "S", ""], [1310, 560, "M", ""], [1507, 644, "L", ""], [1769, 756, "XL", ""], [1179, 540, "AUTO", DEJAVU], [1440, 900, "L", DEJAVU]);
        for (const [w, h, size, css] of WIN) {
          const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
          await opening(ctx, { size, compact: true, v: 2 }, extra);
          const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
          await p.goto(`${MOCK}#asset/NVDA`, { waitUntil: "networkidle" }); await p.waitForSelector(".panel[data-k='st-chart'] .phead .aux", { timeout: 20000 });
          await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p); await face(p, css);
          const term = await p.evaluate(() => document.body.classList.contains("term"));
          const { bad, notes } = await sweep(p, null);
          ck(`${label(w, h, size)}${css ? " in DejaVu Sans" : ""}, ${term ? "the one-screen layout" : "the scrolling layout (the window is under the one-screen layout's least at this size)"}: ${notes.join("; ")}; the credit and "personal use" whole, nothing cut, ${term ? "the head and the chart as live's" : "at most a line more in the head, the chart as live's"}; JPM's line as live's`, bad.length === 0 && errs.length === 0, { bad, errs });
          await ctx.close();
        }
        // the classic phone layout: the computer's page on a phone's screen (a layout that wraps the line)
        for (const [w, h, css] of [[430, 932, ""], [390, 844, ""], [320, 568, ""], [320, 568, DEJAVU]]) {
          const ctx = await b.newContext({ ...devices["iPhone 13"], viewport: { width: w, height: h }, deviceScaleFactor: 1 });
          await opening(ctx, null, { ...extra, om_phone_v2: "0" });
          const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
          await p.goto(`${MOCK}#asset/NVDA`, { waitUntil: "networkidle" }); await p.waitForSelector(".panel[data-k='st-chart'] .phead .aux", { state: "attached", timeout: 20000 });
          await p.addStyleTag({ content: "#mockbar{display:none!important}" }); await settle(p, 300); await face(p, css);
          const { bad, notes } = await sweep(p, false);
          ck(`the classic phone layout at ${w} px${css ? " in DejaVu Sans" : ""}: ${notes.join("; ")}; the credit and "personal use" whole inside the window and the head, nothing cut, no sideways scroll, at most a line more in the head; JPM's line as live's`, bad.length === 0 && errs.length === 0, { bad, errs });
          await ctx.close();
        }
      }
    }
  } finally { await b.close(); }
  console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed");
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
