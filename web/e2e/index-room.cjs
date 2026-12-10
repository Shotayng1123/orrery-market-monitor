// IDX-1a-3 on a computer (C/idx-workorder.md §3.3; the designer's §2.4 and §2.5): every EQUITIES page's panel 01 head
// gains "‹symbol› · KEY DATA · EVENTS · NEWS ↗", a link to the index's own instrument page (#asset/<symbol>/data), and
// its strip "‹N› of ‹M› ‹list› priced" after the period controls. While the owner's Q1 is open, each is shown only where
// it costs no height and cuts no word: no panel head and not the strip taller than live's, so no whole row leaves the
// first screen. Checked on the seven pages everyone sees, at 1440x900, 1366x768 and 1280x720, at text AUTO, S, M, L and
// XL, in the scrolling layout and the one-screen one (COMPACT); INTRADAY at 1440x900 AUTO and 1280x720 XL; and, at
// 1280x720 XL in both layouts and 1440x900 AUTO COMPACT, with every face DejaVu Sans and with every letter 0.5 px wider
// (GitHub's browser draws other faces than this machine's: a part shown here by a few px must still be judged there by
// the page's own measure). Each line names, page by page, where each part is shown (+) or left out (–), with the room
// left on its line in px (e2e/ixroom.cjs). At 1440x900 AUTO, where the room is plain, both are shown on every page. A
// server from before IDX-1a-1 (no `members`) draws no count. The phone layout's are e2e/phone-equities.cjs's.
// Four pages are drawn at once (each its own context), so that the suite stays within the runner's six minutes.
// Two suites run this file, as limit-chip.cjs's parts do (INDEX_ROOM_PART, since OFF-1, 10 Dec 2026): `index-room`,
// this file alone, the scrolling and the one-screen layouts at 1440x900 and 1366x768 (20 checks); `index-room-2`
// (e2e/index-room-2.cjs) those at 1280x720, INTRADAY, DejaVu Sans, the letters 0.5 px wider and the server from before
// IDX-1a-1 (21). With every layout in one suite it took 238 to 260 s of the runner's 360 on GitHub's slower runners of
// 10 Dec 2026 (main's run had 151 and 155 s), as it keeps three to four of four cores busy by itself (on the engineer's
// machine): its time grows with a runner's lack of CPU more than a lighter suite's (README.md, "Tests").
// Run from web/:  node e2e/run.cjs index-room   (the runner starts the servers this needs; see e2e/run.cjs)
const { chromium } = require("playwright");
const { IDS, DEJAVU, FACE, spaced, state, show, judge, brief } = require("./ixroom.cjs");
const { keepFaces } = require("./faces.cjs");   // the page's faces from Google once per process, not once per fresh context (CI-4)
const MOCK = "http://localhost:5179/orrery-market-monitor/";
// INDEX_ROOM_PART: this file run alone checks the layouts at 1440x900 and 1366x768 (the suite index-room); "2"
// (e2e/index-room-2.cjs) the rest
const PART = ({ 2: 2 })[process.env.INDEX_ROOM_PART] ?? 1;
let fails = 0; const ck = (name, ok, d) => { if (!ok) fails++; console.log(`  ${ok ? "✓" : "✗"} ${name}${ok ? "" : "  -> " + JSON.stringify(d).slice(0, 1500)}`); };
const SIZES = [[1440, 900], [1366, 768], [1280, 720]].flatMap(([w, h]) => ["AUTO", "S", "M", "L", "XL"].flatMap((size) => [false, true].map((compact) => ({ w, h, size, compact }))));
const MORE = [{ w: 1440, h: 900, size: "AUTO", compact: false, live: true }, { w: 1440, h: 900, size: "AUTO", compact: true, live: true }, { w: 1280, h: 720, size: "XL", compact: false, live: true }, { w: 1280, h: 720, size: "XL", compact: true, live: true },
  ...[[1280, 720, "XL", false], [1280, 720, "XL", true], [1440, 900, "AUTO", true]].flatMap(([w, h, size, compact]) => [{ w, h, size, compact, wide: "dejavu" }, { w, h, size, compact, wide: "spaced" }])];

async function one(b, c) {
  const ctx = await b.newContext({ viewport: { width: c.w, height: c.h } });
  await keepFaces(ctx);
  await ctx.addInitScript(([pr, live, members]) => { try { localStorage.setItem("om_prefs", JSON.stringify(pr)); if (live) localStorage.setItem("om_mock_live", "1"); if (!members) localStorage.setItem("om_mock_members", "0"); } catch {} }, [{ size: c.size, compact: c.compact, v: 2 }, !!c.live, c.members !== false]);
  if (c.wide === "dejavu") await ctx.addInitScript(FACE, DEJAVU);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
  try {
    await p.goto(MOCK + `#equities/${c.ids[0]}`, { waitUntil: "networkidle" }); await p.waitForSelector("#grid .panel[data-k='eq-screener'] table", { timeout: 15000 }).catch(() => undefined);
    await p.addStyleTag({ content: "#mockbar{display:none!important}" + "" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const rows = [], bad = []; let term = null;
    for (const id of c.ids) {
      await show(p, id, false);
      if (c.wide === "spaced") { await spaced(p); await p.waitForTimeout(250); }
      const s = await state(p, false); term = s.term;
      rows.push([id, s]); const why = judge(id, s, false, { mustLink: !!c.must, mustCount: !!c.must, members: c.members !== false }); if (why.length) bad.push(`${id}: ${why.join("; ")}`);
    }
    return { rows, bad, errs, term };
  } finally { await ctx.close(); }
}

(async () => { const b = await chromium.launch(); const t0 = Date.now();
  console.log("\n[IDX-1a-3 on a computer: the link in panel 01's head and the count on the strip, shown only where they cost no height and cut nothing (the owner's Q1 open); every page, size and layout]");
  const all = [...SIZES, ...MORE].map((c) => ({ ...c, ids: IDS, must: c.w === 1440 && c.size === "AUTO" && !c.live && !c.wide }));
  all.push({ w: 1440, h: 900, size: "AUTO", compact: false, ids: ["spx", "nk225"], members: false, must: true });
  // this part's layouts: part 1 the plain ones at 1440x900 and 1366x768, part 2 every other
  all.splice(0, all.length, ...all.filter((c) => (PART === 1) === (c.w !== 1280 && !c.live && !c.wide && c.members !== false)));
  const out = new Array(all.length); let next = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { for (let i = next++; i < all.length; i = next++) out[i] = await one(b, all[i]).catch((e) => ({ rows: [], bad: [String(e && e.message || e).split("\n")[0]], errs: [], term: null })); }));
  all.forEach((c, i) => {
    const r = out[i], where = `${c.w}x${c.h} ${c.size} ${c.compact ? "COMPACT" : "FULL"}${r.term === null ? "" : r.term ? " (one-screen)" : " (scrolling)"}${c.live ? ", INTRADAY" : ""}${c.wide === "dejavu" ? ", DejaVu Sans" : c.wide === "spaced" ? ", letters 0.5 px wider" : ""}`;
    if (c.members === false) ck(`${where}, a server from before IDX-1a-1 (no \`members\`): no count on the strip, the link as everywhere: ${brief(r.rows)}`, r.bad.length === 0 && r.errs.length === 0 && r.rows.length === 2 && r.rows.every(([, s]) => !s.count), { bad: r.bad, errs: r.errs });
    else ck(`${where}: link/count by page (+ shown, – left out; the room left on the line in px) ${brief(r.rows)}`, r.bad.length === 0 && r.errs.length === 0 && r.rows.length === IDS.length, { bad: r.bad, errs: r.errs });
  });
  console.log(`\n  (${all.length} layouts in ${Math.round((Date.now() - t0) / 1000)} s)`);
  await b.close(); console.log(fails ? `\n✗ ${fails} check(s) failed` : "\n✓ all checks passed"); process.exit(fails ? 1 : 0); })();
