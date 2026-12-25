// What README.md and supabase/README.md say, held to the repository (section [AK]). Run:  cd jobs && npx tsx ../sim/readme.test.ts
// Until 23 Nov 2026 these checks were a section of sim/logic.test.ts, which stops a deploy of the server (deploy-server's
// "Logic checks") and of the site (deploy-web's test) when it fails; no workflow ran that file when README.md alone
// changed, so a README-only change could merge with no check run and then stop the next deploy of both (the check of
// fix part 3 of the final review of pull request #50). So they are a file of their own, which only logic-tests runs, on
// a change to either README, to a browser suite (web/e2e) or to the code they name. Since the check of fix part 4 the
// three sentences of the two READMEs that the logic file still held to the code are held here too (the "personal use"
// paragraph, the two switches, the statement as supabase/README.md quotes it): sim/logic.test.ts reads neither README,
// and no sentence of either can stop a deploy. It reads files with Node's own fs and imports two files that import
// nothing (jobs/probes/lib.ts, web/src/lib/labels.ts; [ST] loads jobs/lib/statsrun.ts, which imports nothing
// either; [S9] imports web/src/lib/membersigma.ts, whose two imports, lib/fmt.ts and lib/time.ts, import nothing; [S10]
// web/src/lib/contrib.ts, whose three, lib/fmt.ts, lib/labels.ts and lib/time.ts, import nothing; [FL3] loads
// web/src/lib/prefs.ts, which imports nothing), so
// jobs/ alone installed is enough; and it runs web/e2e/run.cjs --list, which needs only Node's own modules
// and starts nothing (CI-3).
import { existsSync, mkdtempSync, readdirSync, readdirSync as readDir, readFileSync as readText, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { termsBar as gateBar } from "../jobs/probes/lib.ts";
import { MEMBERS_SOURCE, PERSONAL_USE_READ, PERSONAL_USE_TEXT } from "../web/src/lib/labels.ts";
import { memberSigmaTip } from "../web/src/lib/membersigma.ts";
import { LIMIT_TABLE } from "../supabase/functions/_shared/rules/pricelimit.ts";

let pass = 0, fail = 0;
const ck = (name: string, cond: boolean, detail?: unknown) => { if (cond) { pass++; console.log("  ✓ " + name); } else { fail++; console.log("  ✗ " + name + (detail !== undefined ? "  ->  " + JSON.stringify(detail) : "")); } };

console.log("\n[AK] what the README says of the checks is what the repository holds (WD-2, DP-3 and PL-3 of the final review of pull request #50)");
{
  // The README's sentences on the browser checks had fallen behind the suites: 43 suites where run.cjs listed 49, the
  // paper portfolio's "three suites" where there were seven, three suites named nowhere, a suite credited with checking
  // the "personal use" lines that does not, and the morning check's windows of before the one-screen floor moved.
  const readme = readText(new URL("../README.md", import.meta.url), "utf8"), e2e = (f: string) => readText(new URL(`../web/e2e/${f}`, import.meta.url), "utf8");
  const suites = [...e2e("run.cjs").matchAll(/\{ name: "([^"]+)", needs:/g)].map((m) => m[1]);
  const count = /\(`web\/e2e`, [\d,@]+ checks in (\d+) suites on/.exec(readme)?.[1], timed = /for the (\d+) suites and/.exec(readme)?.[1];
  const paperSaid = /The \*\*paper portfolio\*\*[^.]*? has (\w+) suites\s*\(([^)]*)\)/.exec(readme), words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen"];
  const paperNamed = paperSaid ? [...paperSaid[2].matchAll(/`([^`]+)`/g)].map((m) => m[1]).sort() : [], paperIs = suites.filter((n) => /portfolio|^pf-/.test(n)).sort();
  const unnamed = ["source-lines", "source-lines-fit", "stock-line", "pf-verdicts-forms", "pf-verdicts-settings", "header", "header-sizes", "header-wide"].filter((n) => !readme.includes(`\`${n}\``));
  const pu = /`([a-z-]+)`, `([a-z-]+)` and `([a-z-]+)` also check the "personal use" lines/.exec(readme), puSuites = pu ? [pu[1], pu[2], pu[3]] : [], puWrong = puSuites.filter((n) => !suites.includes(n) || !/puse|personal use/i.test(e2e(`${n}.cjs`)));
  ck(`the README counts the ${suites.length} suites of web/e2e/run.cjs (it says ${count} and ${timed}), names the paper portfolio's ${paperIs.length} (it says "${paperSaid?.[1]}": ${paperNamed.join(", ")}) and the suites it describes by name (${unnamed.length} missing), and credits with the "personal use" lines only suites that check them (${puSuites.join(", ")}; ${puWrong.length} that do not)`,
    Number(count) === suites.length && Number(timed) === suites.length && words.indexOf(paperSaid?.[1] ?? "") === paperIs.length && JSON.stringify(paperNamed) === JSON.stringify(paperIs) && unnamed.length === 0 && puSuites.length === 3 && puWrong.length === 0, { suites: suites.length, count, timed, paperNamed, paperIs, unnamed, puWrong });
  // the browser checks' total is counted from runs (no file holds it); the README gives it twice, and the two places
  // were updated one at a time by every slice that added checks (IDX-4b's integration, 9 Dec 2026): they must agree
  const total = /\(`web\/e2e`, ([\d,]+) checks in \d+ suites on/.exec(readme)?.[1], totalTimed = /for the \d+ suites and ([\d,]+) checks of/.exec(readme)?.[1];
  ck(`the README gives one total of browser checks in both its places (it says ${total} and ${totalTimed})`, !!total && total === totalTimed, { total, totalTimed });
  const morning = e2e("morning.cjs"), vp = (code: string) => (new RegExp(`${code}: \\{ vp: \\[(\\d+), (\\d+)\\]`).exec(morning) ?? []).slice(1, 3).join("×");
  const sentence = /\(the one-screen layout at its smallest window at AUTO, ([\d×]+),[^;]*text L and XL[^,]*, ([\d×]+) and ([\d×]+);/.exec(readme);
  ck(`the README names the windows the morning check runs the one-screen layout at (${sentence ? sentence.slice(1).join(", ") : "no such sentence"}; morning.cjs: ${["C4c", "C4L", "C4X"].map(vp).join(", ")})`, !!sentence && sentence[1] === vp("C4c") && sentence[2] === vp("C4L") && sentence[3] === vp("C4X"), { sentence: sentence?.[0], c4: ["C4c", "C4L", "C4X"].map(vp) });
  const jpx = readText(new URL("../jobs/probes/pf_jpx.ts", import.meta.url), "utf8");
  ck("the README says pf_jpx asks a page a JPX page links by name and prints nothing of it but its address, status and title when its own title names a list, figures or a report (it cannot know the title before asking: PL-3), and every page pf_jpx takes by a link's name is put to that test (the short-selling rule, the closing auction, the document on tick classes)",
    /a JPX page links by name, never one from memory; of a page taken by its link's name whose own title or first heading\s+names a list, figures or a report it prints the address, the status and the title and nothing else/.test(readme) && !/and whose own title or first heading does not name a list/.test(readme) && (jpx.match(/notRulePage\((?:p|c|d)\.html\)/g) ?? []).length === 3);
}
{
  // PL-1 and PL-2 of the same review and its check (23 Nov 2026): the README said the closed list "holds no verb, so that
  // no sentence of a page is printed however short", and that every unlimited ban holds a site's files
  const readme = readText(new URL("../README.md", import.meta.url), "utf8"), jpxRead = readText(new URL("../jobs/probes/jpx_read.ts", import.meta.url), "utf8");
  const listDef = /const LABEL_WORDS = new Set\(\(([\s\S]*?)\)\.split/.exec(jpxRead)?.[1] ?? "", inList = new Set(listDef.replace(/["+\n]/g, " ").split(/\s+/).filter(Boolean));
  const named = /some words of the list are verbs as well as nouns \(([^)]*)\)/.exec(readme.replace(/\s+/g, " "))?.[1].split(/,\s*/) ?? [];
  ck(`PL-1: the README no longer says the closed list holds no verb, and the words it names as verbs as well as nouns are the list's own (${named.join(", ")}; ${named.filter((w) => !inList.has(w)).length} not in jpx_read.ts LABEL_WORDS)`, !/holds no verb/.test(readme) && named.length >= 5 && named.every((w) => inList.has(w)), { named, missing: named.filter((w) => !inList.has(w)) });
  ck("PL-2: the README says which unlimited bans the gate still reads as none (a purpose named for one of the acts a single ban lists is read as the whole ban's)", /a purpose named for one of the acts a single ban lists is read as the whole ban's/.test(readme.replace(/\s+/g, " ")));
  // the check of fix part 4 (23 Nov 2026): the README's account of the gate was not exact both ways. Every whole
  // sentence it quotes as an example is put to the gate itself (jobs/probes/lib.ts, which imports nothing): those it
  // says are still read as none, or hold nothing, read none; those it says hold the files read as bars
  const flat = readme.replace(/\s+/g, " "), from = flat.indexOf("A sentence of two bans is read ban by ban"), gate = from >= 0 ? flat.slice(from, flat.indexOf("a page reached by a \"legal\" link", from)) : "";
  const quoted = (t: string): string[] => [...t.matchAll(/"([A-Z][^"]*?\.)"/g)].map((m) => m[1]);
  // a Japanese example is a sentence from 商用目的 to its 。: none where the README says it is still read as none or that
  // it holds nothing (since the check of fix part 5, 23 Nov 2026), else a bar
  const noneSpan = gate.slice(gate.indexOf("Still read as none"), gate.indexOf("The gate errs the other way"));
  const ja = [...gate.matchAll(/(商用目的[^）)\s]*?。)( holds nothing\b)?/g)], jaNone = new Set([...[...noneSpan.matchAll(/(商用目的[^）)\s]*?。)/g)].map((m) => m[1]), ...ja.filter((m) => m[2]).map((m) => m[1])]);
  const none = [...quoted(noneSpan), ...[...gate.matchAll(/"([A-Z][^"]*?\.)" (?:holds nothing|does not)\b/g)].map((m) => m[1]), ...jaNone];
  const bars = [...quoted(gate.slice(gate.indexOf("The gate errs the other way"))), ...[...gate.matchAll(/"([A-Z][^"]*?\.)" holds the files/g)].map((m) => m[1]), ...ja.map((m) => m[1]).filter((l) => !jaNone.has(l))];
  const misread = [...none.filter((l) => gateBar(l) !== null).map((l) => `none: ${l}`), ...bars.filter((l) => gateBar(l) === null).map((l) => `bar: ${l}`)];
  ck(`the README's examples of what the terms gate reads are what it reads: ${none.length} it quotes as none or holding nothing, ${bars.length} as holding the files (${misread.length} read otherwise)`, none.length >= 6 && bars.length >= 4 && misread.length === 0, { misread, none, bars });
}
{
  // V7-1 of the check of batch 7b (23 Nov 2026): the README said that "after an act, 「し、」 and 「、また」 join the acts of
  // one ban", but the gate parts 「、また」 after an act's 〜し, and 「し、」 after an act its closed list lacks, so that
  // such a single ban limited to commercial use is read as two and holds the files. The README's account of the joins
  // is held to that list (CLAUSE in jobs/probes/lib.ts, read as text) and to what the gate reads of the verifier's
  // sentences (five single limited bans it parts, two it joins) and of the acts and words the README names
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const clause = /^const CLAUSE = (\/.+\/i);$/m.exec(readText(new URL("../jobs/probes/lib.ts", import.meta.url), "utf8"))?.[1] ?? "";
  const listIn = (re: RegExp): string[] => re.exec(clause)?.[1].split("|") ?? [];
  const acts = listIn(/\(\?<=し\)\(\?<!\(\?:([^()]+)\)し\)、/), nouns = listIn(/\(\?<!\(\?:([^()]+)\)\)、\(\?=また\(\?!は\)/);
  const joins = /「し、」 joins the acts of one ban only after one of the (\d+) acts the gate lists \(([^)]*)\), 「、また」 only right after one of them \(([^)]*)\), and 「、または」 is "or" where no 「し、」 parts the sentence/.exec(flat);
  const parts = /elsewhere they part it as they part two bans, 「、また」 after an act's 〜し and 「し、」 after an act the list lacks \(([^)]*)\) among them, so that a single ban whose limit to commercial use is named before that mark is read as two, its second act without the limit, and holds the files \(([^)]*)\)/.exec(flat);
  const named = (joins?.[2] ?? "").split(/[,\s]+/).map((a) => a.replace(/し、$/, "")).filter((a) => a && a !== "…");
  const lacks = (parts?.[1] ?? "").split(/[,\s]+/).map((a) => a.replace(/し、$/, "")).filter((a) => a && a !== "…");
  const also = [...(parts?.[2] ?? "").matchAll(/「、([^」]+)」/g)].map((m) => m[1]).filter((w) => w !== "また");
  const S = (act: string, join: string): string => `商用目的で、本データを${act}${join}再配布することを禁止します。`;
  const parted = [...new Set([S("複製し", "、また"), S("複製し", "、また、"), S("転用し", "、または"), S("改編し", "、または"), S("取得し", "、または"), ...lacks.map((a) => S(`${a}し`, "、または")), ...also.map((w) => S("複製し", `、${w}`))])];
  const joined = [...new Set([S("複製し", "、または"), S("複製", "、また"), ...named.map((a) => S(`${a}し`, "、")), `商用目的での${joins?.[3] ?? "–"}を禁止します。`, ...also.map((w) => `商用目的での複製、${w}転載を禁止します。`)])];
  // parted too, but with the limit named after the mark, in the clause of the ban verb: such a line holds nothing
  const limitAfter = ["本データを転用し、商用目的で再配布することを禁止します。", "本データを複製し、また商用目的で再配布することを禁止します。"];
  const wrong = [...parted.filter((s) => gateBar(s) === null).map((s) => `none: ${s}`), ...[...joined, ...limitAfter].filter((s) => gateBar(s) !== null).map((s) => `bar: ${s}`)];
  ck(`V7-1: the README's account of the Japanese joins is the gate's: 「し、」 joins the acts of one ban only after one of the ${joins?.[1] ?? "–"} acts it lists (CLAUSE lists ${acts.length}; ${named.filter((a) => !acts.includes(a)).length} of the ${named.length} the README names are not among them), 「、また」 only right after one of them, and elsewhere both part a single ban, which then holds the files where its limit is named before the mark (after 複製し, and after the ${lacks.length} acts it names as lacking: ${lacks.filter((a) => acts.includes(a)).length} of them listed; 「、${also.join("」, 「、")}」 as 「、また」); ${parted.length} sentences it says are parted, ${joined.length} it says are joined and ${limitAfter.length} parted after their limit, put to the gate (${wrong.length} read otherwise)`,
    !!joins && !!parts && acts.length > 0 && JSON.stringify(acts) === JSON.stringify(nouns) && Number(joins[1]) === acts.length && named.length >= 2 && named.every((a) => acts.includes(a)) && lacks.length >= 2 && lacks.every((a) => !acts.includes(a)) && also.length === 3 && wrong.length === 0 && !/after an act, 「し、」 and 「、また」 join the acts of one ban/.test(flat),
    { joins: joins?.slice(1), parts: parts?.slice(1), acts: acts.length, nouns: nouns.length, named, lacks, also, wrong });
}

{
  // The few sentences of the two READMEs that sim/logic.test.ts held to the code until the check of fix part 4 (23 Nov
  // 2026): that file stops both deploys, so a word of a README could stop one. Here they are held all the same, on a
  // change to either README or to the code they name, before it merges (logic-tests); the logic file reads neither
  // README now.
  const readme = readText(new URL("../README.md", import.meta.url), "utf8"), sreadme = readText(new URL("../supabase/README.md", import.meta.url), "utf8");
  const sources = readme.slice(readme.indexOf("## Data sources"), readme.indexOf("\n## ", readme.indexOf("## Data sources") + 5)).replace(/\s+/g, " ");
  ck(`"personal use" (the owner's decision P4): the paragraph is in README.md's "Data sources" word for word ("${PERSONAL_USE_TEXT.slice(0, 60)}…"), with what is read today beside it (web/src/lib/labels.ts)`, sources.includes(PERSONAL_USE_TEXT) && sources.includes(PERSONAL_USE_READ), { text: sources.includes(PERSONAL_USE_TEXT), read: sources.includes(PERSONAL_USE_READ) });
  // IDX-1a-2 (1 Dec 2026): the Constituents row names every publisher SCREENER's members lines name (labels.ts), with
  // "(personal use)" on Nasdaq's list as on the Tokyo files and never on Wikipedia's or China Securities Index's; the
  // paragraph says SCREENER names them on every page
  const row = /^\| Constituents \| (.+) \|$/m.exec(readme)?.[1] ?? "", parts = row.split(/;\s*/);
  const ms = MEMBERS_SOURCE as Record<string, { short: string; personal?: boolean }>;
  const pubs = [...new Set(Object.values(ms).map((m) => m.short.replace(/^members: /, "")))];
  const missing = pubs.filter((x) => !row.includes(x)), part = (x: string) => parts.filter((t) => t.includes(x));
  const wrongPu = Object.values(ms).flatMap((m) => { const pub = m.short.replace(/^members: /, ""), ps = part(pub === "Nikkei" ? "Nikkei Inc." : pub); return m.personal ? (ps.some((t) => /\(personal use\)/.test(t)) ? [] : [`${pub}: no (personal use)`]) : ps.filter((t) => /personal use/.test(t)).map((t) => `${pub}: ${t}`); });
  ck(`IDX-1a-2: README.md's Constituents row names each members line's publisher (${pubs.join(", ")}; ${missing.length} missing), "(personal use)" where the line says it and nowhere else (${wrongPu.length} wrong), and "Data sources" says SCREENER names them on every EQUITIES page`, row !== "" && missing.length === 0 && wrongPu.length === 0 && /On every EQUITIES page, SCREENER's line names who\s+published the list's members/.test(readme), { row, missing, wrongPu });
  // B-2 of the slice's check: the README said "Heads, lines and tooltips name a list …, never its id" with only the
  // phone's head excepted, while a stock's line draws "SP500, NDX". The sentence is EQUITIES' alone and names every part
  // that keeps an id: the six whole lines of the statistics' heads and FLOW BY SECTOR's (L-B1), the phone's line under
  // the title (the owner's Q1), and a stock's line; the Nikkei 225's members line gives no date (B-1)
  {
    const at = readme.indexOf("**Who published each list's members**"), para = at < 0 ? "" : readme.slice(at, readme.indexOf("\n\n", at)).replace(/\s+/g, " ");
    const unscoped = readme.replace(/\s+/g, " ").split(/(?<=\.) /).filter((x) => /name a list\b/.test(x) && !/^On EQUITIES, /.test(x));
    ck(`B-2: README.md says lists are named for their ids on EQUITIES only (${unscoped.length} sentence(s) saying it of every screen), and names what keeps an id: the statistics' and FLOW's whole lines ("NDX constituents", "NDX · USD"), the phone's "SP500 names", a stock's line ("SP500, NDX"); B-1: the Nikkei 225's members line gives no date`,
      para !== "" && unscoped.length === 0 && /On EQUITIES, lines and tooltips name a list/.test(para) && /"NDX constituents · closes of/.test(para) && /"NDX · USD · turnover/.test(para) && /"SP500 names"/.test(para) && /A stock's line names its lists by their ids, as before \("SP500, NDX"\)/.test(para)
        && /The Nikkei 225's line, "members and weights: Nikkei Inc\., Nikkei 225 weights file", gives no date/.test(para) && !/\(Nikkei's, JPX's and China Securities Index's\)/.test(para), { unscoped, para: para.slice(0, 200) });
  }
  ck("README.md and supabase/README.md name the paper portfolio's two switches", /The paper portfolio's two switches/.test(readme) && /PAPER_ON_LIVE_SITE/.test(readme) && /PAPER_ON_SERVER/.test(readme) && /PAPER_ON_SERVER/.test(sreadme) && /PAPER_ON_LIVE_SITE/.test(sreadme));
  // the preview (slice 9, 23 Nov 2026): both READMEs say how the owner is added and removed, by the one repository
  // secret, and README.md names the page's three states where paper.ts does
  const paperTs = readText(new URL("../web/src/lib/paper.ts", import.meta.url), "utf8"), states = /export type PaperState = ("[a-z]+"(?: \| "[a-z]+")*);/.exec(paperTs)?.[1] ?? "";
  const howTo = (t: string) => /Settings › Secrets and variables › Actions ›\s+New\s+repository\s+secret\**,\s+name\s+`PF_PREVIEW_EMAILS`,\s+value\s+the\s+(?:account's\s+)?sign-in\s+email/.test(t) && /deploy-server[^.]*?\s+(?:run by hand )?(?:in mode `deploy`|with mode `deploy`)/.test(t) && /delete (?:the repository secret `PF_PREVIEW_EMAILS`|that secret)/.test(t);
  // and what the preview's first line says comes next is what the page's own sentence says (P-2.2, 30 Nov 2026: the
  // README still had "orders and fills" after orders were built)
  const previewTsx = readText(new URL("../web/src/components/pf/Preview.tsx", import.meta.url), "utf8"), next = /still being built: ([^.]+?) come next\./.exec(/PREVIEW_TEXT = "([^"]+)"/.exec(previewTsx)?.[1] ?? "")?.[1] ?? "";
  const saysNext = next.length > 10 && readme.replace(/\s+/g, " ").includes(`its rules are still being built (${next} come next)`);
  ck(`README.md and supabase/README.md say how the paper book's preview is given to an account and taken back (the repository secret PF_PREVIEW_EMAILS, then a server deploy), and README.md names the page's states as paper.ts does (${states}) and what the preview's line says comes next as the page says it ("${next}")`, howTo(readme) && howTo(sreadme) && states === '"off" | "preview" | "on"' && /\*\*off\*\*[\s\S]{0,400}\*\*preview\*\*[\s\S]{0,600}\*\*on\*\*/.test(readme) && saysNext, { states, readme: howTo(readme), sreadme: howTo(sreadme), next, saysNext });
  const sql = readText(new URL("../supabase/migrations/20261121000001_pf_store.sql", import.meta.url), "utf8");
  const seeded = /insert into consent_statements[^;]*?values\s*\(\s*1\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'/i.exec(sql), quoted = /^> "(Private notes, levels[^\n]*)"$/m.exec(sreadme)?.[1] ?? null;
  ck("supabase/README.md quotes the owner's record of the statement character for character as the migration seeds it, with \"☐ I agree\" after it (the engine's words against the seed: sim/logic.test.ts)", !!seeded && quoted === `${seeded[1].replace(/''/g, "'")} ☐ ${seeded[2]}`, { quoted, seeded: seeded?.slice(1) });
}

{
  // The check of slice 8 (23 Nov 2026), V8-2: GitHub's four browser jobs passed in both letter placements, but whether a
  // leg draws what the engineer's machine draws showed nowhere, since a job keeps web/e2e/.out only when it fails. Since
  // slice 10 each job prints the widths its suites measured (web/e2e/widths.cjs), and the README says how to print the
  // same block here. V8-1 and V8-3: two sentences said more than was measured (the browser started without the
  // launcher, and "every line" on whole px, where a line in a font of the machine itself is not).
  const readme = readText(new URL("../README.md", import.meta.url), "utf8"), flat = readme.replace(/\s+/g, " ");
  const widths = (() => { try { return readText(new URL("../web/e2e/widths.cjs", import.meta.url), "utf8"); } catch { return ""; } })(), wf = readText(new URL("../.github/workflows/deploy-web.yml", import.meta.url), "utf8");
  const watched = [...(/const WATCHED = \[([^\]]*)\]/.exec(widths)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]), max = /\bMAX = (\d+)/.exec(widths)?.[1] ?? "";
  const said = /\*\*The widths each job prints\.\*\*([^*]*)/.exec(flat)?.[1] ?? "", named = [...new Set([...said.matchAll(/`([a-z-]+)`/g)].map((m) => m[1]).filter((n) => watched.includes(n)))];
  const runs = (wf.match(/^ {8}run: node e2e\/widths\.cjs$/gm) ?? []).length, legs = (wf.match(/^ {6}(?:- | {2})run: node e2e\/run\.cjs --part=\d+$/gm) ?? []).length;
  const nWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  ck(`V8-2: the README says each of the ${nWords[legs] ?? legs} browser jobs prints, passed or failed, the widths of ${named.join(", ") || "no suite"} (web/e2e/widths.cjs watches ${watched.join(", ")}), at most ${max || "?"} lines a job, and how to print the same block from a local run (cd web && node e2e/widths.cjs); deploy-web.yml runs it ${runs} times, once in each of its ${legs} browser jobs`,
    watched.length === 3 && JSON.stringify(named) === JSON.stringify(watched) && max !== "" && said.includes(`at most ${max} lines`) && said.includes("`cd web && node e2e/widths.cjs`") && /passed or failed/.test(said) && runs === legs && legs === 8 && said.includes(`each of the ${nWords[legs]} jobs`), { watched, named, max, runs, legs, said: said.slice(0, 200) });
  ck("V8-1 and V8-3: the README says that the engineer's machine, its launcher left out, draws the page's faces on whole px as GitHub's runner does, a line in a font of the machine itself keeping its widths either way, and that with --font-render-hinting=full every line in the page's own faces (not every line) is on whole px",
    !/every line is then on whole px/.test(flat) && /every line in the page's own faces is then on whole px/.test(flat) && /without the launcher[^.]*? draws them on whole px/.test(flat), { full: /every line is then on whole px/.test(flat) });
}

{
  // CI-3 (8 Dec 2026): on 1 Dec 2026 deploy-web's test-2-installed ran out of its 30 minutes (run 46714674187) and the
  // site was not published; since then the browser suites run in three parts (four since CI-2, 23 Dec 2026: a 628 s
  // set-up in main's run 51274656399 would have taken every job of three parts over its 30 minutes, and limit-chip-5
  // took 334 s of its six minutes in CI-1's test-2). What the README says of the parts and of
  // GitHub's browser jobs is held to web/e2e/run.cjs's own listing (--list, which starts nothing) and to
  // deploy-web.yml's jobs: how many parts, the command that lists them, the part a suite added later runs in, how many
  // suites each part runs at once, which jobs run in which letter placement and how many a publish needs, and the
  // parts and jobs it names for the suites whose widths the jobs print.
  const readme = readText(new URL("../README.md", import.meta.url), "utf8"), flat = readme.replace(/\s+/g, " ");
  const runCjs = fileURLToPath(new URL("../web/e2e/run.cjs", import.meta.url)), runSrc = readText(runCjs, "utf8");
  const wf = readText(new URL("../.github/workflows/deploy-web.yml", import.meta.url), "utf8");
  const nWords = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  // a run.cjs without --list would start every suite instead of listing them: it is not started then
  const listed = runSrc.includes('"--list"') ? spawnSync(process.execPath, [runCjs, "--list"], { encoding: "utf8", timeout: 30e3, env: { ...process.env, E2E_PLACEMENT: "" } }) : null;
  const parts = [...(listed?.stdout ?? "").matchAll(/^part (\d+) \((\d+) suites?, (\w+) at once[^)]*\): (.*)$/gm)].map((m) => ({ part: Number(m[1]), atOnce: m[3], names: m[4].split(", ") }));
  const partOf = (n: string) => parts.find((p) => p.names.includes(n))?.part;
  const suites = [...runSrc.matchAll(/\{ name: "([^"]+)", needs:/g)].map((m) => m[1]);
  const inList = (k: string): string[] => { try { return JSON.parse(new RegExp(`const ${k} = (\\[[^\\]]*\\])`).exec(runSrc)?.[1] ?? "[]"); } catch { return []; } };
  const rest = [...new Set(suites.filter((n) => !inList("PART_ONE").includes(n) && !inList("PART_TWO").includes(n) && !inList("PART_THREE").includes(n)).map(partOf))];
  const said = /On GitHub the publish runs them in (.*?)\*\*The two letter placements\.\*\*/.exec(flat)?.[1] ?? "";
  const ruleSaid = /a suite added to the runner later runs in part (\d+)/.exec(said)?.[1];
  const lanes = /Parts (\d+), (\d+) and (\d+) run two suites at a time, part (\d+) three/.exec(said);
  ck(`CI-3: the README says the browser suites run on GitHub in ${nWords[parts.length] ?? parts.length} parts, as web/e2e/run.cjs --list lists them (${parts.map((p) => `part ${p.part}: ${p.names.length}, ${p.atOnce} at once`).join("; ") || "no listing"}), names the command that lists them, PART_ONE, PART_TWO and PART_THREE, the part a suite added later runs in (it says ${ruleSaid ?? "none"}; run.cjs puts the suites in neither list in ${rest.join(", ") || "none"}), and how many suites each part runs at once`,
    parts.length === 4 && said.startsWith(`${nWords[parts.length]} parts`) && said.includes("`node e2e/run.cjs --list`") && parts.every((p) => said.includes(`--part=${p.part}`)) && said.includes("`PART_ONE`") && said.includes("`PART_TWO`") && said.includes("`PART_THREE`")
    && rest.length === 1 && ruleSaid === String(rest[0]) && !!lanes && [lanes[1], lanes[2], lanes[3]].every((x) => parts.find((p) => String(p.part) === x)?.atOnce === "two") && parts.find((p) => String(p.part) === lanes[4])?.atOnce === "three" && /stops before it starts anything when a suite is in no part or in two/.test(said),
    { parts: parts.map((p) => [p.part, p.atOnce, p.names.length]), rest, ruleSaid, lanes: lanes?.slice(1), said: said.slice(0, 300), status: listed?.status ?? "no --list" });
  const legs = [...wf.matchAll(/^  ([\w-]+):\n((?:(?: {4}.*)?\n)+)/gm)].filter((m) => /^ {6}(?:- | {2})run: node e2e\/run\.cjs --part=\d+$/m.test(m[2])).map((m) => ({ name: m[1], part: Number(/--part=(\d+)/.exec(m[2])?.[1]), placement: /^ {10}E2E_PLACEMENT: (\S+)$/m.exec(m[2])?.[1] ?? "" }));
  const named = (pl: string) => legs.filter((j) => j.placement === pl).map((j) => `\`${j.name}\``), and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] ?? "");
  const n = nWords[legs.length] ?? String(legs.length), lp = partOf("letter-placement"), lpJobs = legs.filter((j) => j.part === lp).map((j) => `\`${j.name}\``);
  const widthsSaid = /`portfolio` \(part (\d+)\), `letter-placement` and `header` \(part (\d+)\)/.exec(flat);
  ck(`CI-3: the README names GitHub's ${legs.length} browser jobs as deploy-web.yml has them, ${and(named("github"))} in the browser's own placement and ${and(named("installed"))} with E2E_PLACEMENT=installed, "${n} jobs of \`deploy-web\`" with all ${n} needed for a publish; and the parts it gives portfolio, letter-placement and header (${widthsSaid ? `${widthsSaid[1]}, ${widthsSaid[2]}` : "none"}) and letter-placement's jobs (${and(lpJobs)}) are run.cjs's and deploy-web.yml's`,
    legs.length === 8 && said.includes(`${n} jobs of \`deploy-web\``) && said.includes(`all ${n} needed for a publish`) && said.includes(`${and(named("github"))} run in the browser's own placement`) && said.includes(`${and(named("installed"))} with \`E2E_PLACEMENT=installed\``)
    && !!widthsSaid && Number(widthsSaid[1]) === partOf("portfolio") && Number(widthsSaid[2]) === partOf("letter-placement") && partOf("header") === partOf("letter-placement")
    && flat.includes(`\`letter-placement\` (part ${lp}, so in ${and(lpJobs)})`) && flat.includes(`once these ${n} jobs pass`) && flat.includes(`All ${n} draw in the page's own faces`), { legs, widthsSaid: widthsSaid?.slice(1), lp, lpJobs });
  // CI-1 (23 Dec 2026): part 3's suites had grown to 1,310 to 1,634 s (the 66 browser jobs of 38b1ff9 to 31f81e1), and
  // a 212 s browser install had test-3 stopped at its 30 minutes (run 51408208476); four of its suites run in parts 1
  // and 2 since. The parts the README gives them are run.cjs's own listing's
  const ci1 = /Since CI-1 \(23 Dec 2026\) `stale-review`, `pf-refused` and `pf-ticket` run in part (\d+) and `sigma-moves` in part (\d+):/.exec(said);
  ck(`CI-1: the README gives stale-review, pf-refused and pf-ticket part ${ci1?.[1] ?? "none"} and sigma-moves part ${ci1?.[2] ?? "none"}, as run.cjs --list runs them (${["stale-review", "pf-refused", "pf-ticket", "sigma-moves"].map((x) => `${x} ${partOf(x) ?? "none"}`).join(", ")})`,
    !!ci1 && ["stale-review", "pf-refused", "pf-ticket"].every((x) => String(partOf(x)) === ci1[1]) && String(partOf("sigma-moves")) === ci1[2], { ci1: ci1?.slice(1) });
  // CI-2 (23 Dec 2026): a fourth part. The 17 suites the README says CI-2 moved into part 4 are each in run.cjs's part
  // 4, each under the part CI-1's listing ran it in (c42b633's `run.cjs --list`, recorded here: a part named wrongly or
  // two lists swapped fails), and limit-chip-8, the second half of limit-chip-5's checks, is the last suite part 2 runs
  // (CI-2's review: a check of part 4's whole list and of the last entry of SUITES failed a suite added later)
  const CI2_FROM: Record<string, number> = {
    accounts: 1, dropdowns: 1, "layout-guard-closed": 1, "pf-verdicts-forms": 1, "phone-first": 1, "phone-market": 1, "portfolio-fixes": 1, "source-lines-fit": 1, "stock-page": 1,
    "instrument-pages": 2, "limit-chip": 2, "limit-chip-5": 2, "page-top": 2,
    "header-sizes": 3, "limit-chip-7": 3, "phone-frame": 3, "source-lines": 3,
  };
  const ci2 = /Part 3 is the runner's `PART_THREE`, and CI-2 moved (\w+) suites into part (\d+): (.*?) from part 1, (.*?) from part 2, and (.*?) from part 3; `limit-chip-8` runs in part (\d+), last; every other suite stays in its part\./.exec(said);
  const named2 = (x: string | undefined) => [...(x ?? "").matchAll(/`([a-z0-9-]+)`/g)].map((m) => m[1]);
  const ci2From = ci2 ? [named2(ci2[3]), named2(ci2[4]), named2(ci2[5])] : [[], [], []], ci2All = ci2From.flat(), p4 = parts.find((p) => String(p.part) === ci2?.[2])?.names ?? [];
  const p2 = parts.find((p) => String(p.part) === ci2?.[6])?.names ?? [], wrongFrom = ci2From.flatMap((xs, i) => xs.filter((x) => CI2_FROM[x] !== i + 1));
  const recorded = Object.keys(CI2_FROM), notNamed = recorded.filter((x) => !ci2All.includes(x)), notRecorded = ci2All.filter((x) => !(x in CI2_FROM));
  ck(`CI-2: the README says CI-2 moved ${ci2?.[1] ?? "none"} suites into part ${ci2?.[2] ?? "none"} and names ${ci2All.length} (of ${recorded.length} recorded: not named ${notNamed.join(", ") || "none"}; named but not recorded ${notRecorded.join(", ") || "none"}), each in run.cjs --list's part 4 (elsewhere: ${ci2All.filter((x) => !p4.includes(x)).join(", ") || "none"}), under the part CI-1 ran it in (wrongly placed: ${wrongFrom.join(", ") || "none"}), and limit-chip-8 in part ${ci2?.[6] ?? "none"} (run.cjs: ${partOf("limit-chip-8") ?? "none"}), the last suite that part runs (${p2[p2.length - 1] ?? "none"})`,
    !!ci2 && Number(ci2[1]) === recorded.length && ci2All.length === recorded.length && notNamed.length === 0 && notRecorded.length === 0 && ci2[2] === "4" && ci2All.every((x) => p4.includes(x))
    && wrongFrom.length === 0 && ci2From.every((xs) => xs.length > 0) && String(partOf("limit-chip-8")) === ci2[6] && p2[p2.length - 1] === "limit-chip-8" && partOf("limit-chip-5") === 4, { ci2: ci2?.slice(1, 3), wrongFrom, notNamed, notRecorded });
  // CI-7 (24 Dec 2026): main's publish run 51484701013 lost test-4 to a 20-minute browser install (1,197 s of apt's
  // downloads at 18.5 kB/s), and since then each browser job keeps the .deb files in GitHub's cache. What the README says
  // of it is deploy-web.yml's: how many jobs carry it (all of the browser jobs: one without it fails here), the folder apt
  // is given and the file that gives it, GitHub's two cache actions and their minutes, the key's form, partial/, and
  // Playwright's command, unchanged
  const ci7 = /Since CI-7 \(24 Dec 2026\)(.*?)Each job keeps its 30 minutes\./.exec(said)?.[1] ?? "";
  const bodies7 = [...wf.matchAll(/^  ([\w-]+):\n((?:(?: {4}.*)?\n)+)/gm)].filter((m) => /^ {6}(?:- | {2})run: node e2e\/run\.cjs --part=\d+$/m.test(m[2]));
  const carry = bodies7.filter((m) => /^ {6}- id: debs-key$/m.test(m[2]) && /^ {8}uses: actions\/cache\/restore@v4$/m.test(m[2]) && m[2].includes("xargs -r mv -t partial < restored.txt") && /^ {6}- id: debs-used$/m.test(m[2])
    && /^ {8}uses: actions\/cache\/save@v4$/m.test(m[2]) && /^ {6}- run: npx playwright install --with-deps chromium$/m.test(m[2])).map((m) => m[1]);
  const folder = /Dir::Cache::Archives "([^"]+)\/"/.exec(wf)?.[1] ?? "", conf = /\| sudo tee (\/etc\/apt\/apt\.conf\.d\/\S+)$/m.exec(wf)?.[1] ?? "";
  const mins = [...wf.matchAll(/^ {8}uses: actions\/cache\/(?:restore|save)@v4\n {8}timeout-minutes: (\d+)$/gm)].map((m) => m[1]);
  const keyForm = wf.includes(`echo "key=playwright-debs-$ImageOS-$RUNNER_ARCH-$ImageVersion-pw$(node -p "require('playwright-core/package.json').version")-" >> "$GITHUB_OUTPUT"`);
  ck(`CI-7: the README says each of the ${nWords[carry.length] ?? carry.length} jobs keeps the .deb files in GitHub's cache (${carry.length} of deploy-web.yml's ${bodies7.length} browser jobs carry it${bodies7.length > carry.length ? `; not ${bodies7.map((m) => m[1]).filter((n) => !carry.includes(n)).join(", ")}` : ""}): apt given ${folder || "no folder"} by ${conf || "no file"}, actions/cache/restore@v4 and actions/cache/save@v4 with ${[...new Set(mins)].join(", ") || "no"} minutes each, the key playwright-debs-<ImageOS>-<arch>-<ImageVersion>-pw<Playwright's version>- (else playwright-debs-<ImageOS>-<arch>-), partial/, and Playwright's command as before`,
    ci7 !== "" && bodies7.length === 8 && carry.length === bodies7.length && ci7.includes(`each of the ${nWords[carry.length]} jobs writes \`${conf}\``) && conf !== "" && folder === "/var/tmp/playwright-debs" && ci7.includes(`folder \`${folder}\``)
    && ci7.includes("`actions/cache/restore@v4`") && ci7.includes("`actions/cache/save@v4`") && mins.length === 2 * carry.length && mins.every((m) => m === "2") && ci7.includes("given 2 minutes each")
    && keyForm && ci7.includes("`playwright-debs-<ImageOS>-<arch>-<ImageVersion>-pw<Playwright's version>-`") && ci7.includes("(else under `playwright-debs-<ImageOS>-<arch>-`,") && ci7.includes("into its `partial/`") && ci7.includes("`npx playwright install --with-deps chromium`"),
    { carry, folder, conf, mins, keyForm, ci7: ci7.slice(0, 160) });
}

{
  // T-2 of the check of IDX-0e (24 Nov 2026): the README's entry for ix_terms names the addresses the probe asks, in its
  // order, its budget of requests and the Crawl-delay over which it holds a host's pages, and no check held them to the
  // file. The file is read as text, as V7-1 reads CLAUSE (run as the program, its last line awaits the run, so it is not
  // imported here): FIXED's addresses as its F("…") entries write them, BUDGET and CRAWL_MAX_S
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " "), src = readText(new URL("../jobs/probes/ix_terms.ts", import.meta.url), "utf8");
  const list = /^export const FIXED: readonly Fixed\[\] = \[$([\s\S]*?)^\];$/m.exec(src)?.[1] ?? "";
  const fixed = [...list.matchAll(/\bF\("([^"]+)", "[a-z]+"\)/g)].map((m) => m[1]), entries = (list.match(/\bF\(/g) ?? []).length;
  const budget = /^export const BUDGET = (\d+);$/m.exec(src)?.[1] ?? "", crawl = /\bCRAWL_MAX_S = (\d+)[,;]/.exec(src)?.[1] ?? "";
  const from = flat.indexOf("- `ix_terms` (IDX-0e"), next = flat.indexOf("- `ix_sox` (IDX-0e2", from), to = next > from ? next : flat.indexOf("Since 21 Nov 2026 (the paper portfolio's second run of probes", from), entry = from >= 0 && to > from ? flat.slice(from, to) : "";
  const order = /It asks these (\d+) addresses, all https, in this order: (.*?)\. Each host's `robots\.txt` comes first/.exec(entry), said: string[] = [];
  let host = "";
  for (const [, t] of (order?.[2] ?? "").matchAll(/`([^`]+)`/g)) { if (t.startsWith("/")) said.push(`https://${host}${t}`); else host = t; }
  const most = /\bAt most (\d+) requests: an address that answered 429\b/.exec(entry)?.[1] ?? "", outOf = /\bthen the requests made out of (\d+)\./.exec(entry)?.[1] ?? "", over = /\ba Crawl-delay over (\d+) s holds the host's pages\b/.exec(entry)?.[1] ?? "";
  const misplaced = fixed.filter((u, i) => said[i] !== u).length;
  ck(`T-2 of the check of IDX-0e: the README's entry for ix_terms names the ${fixed.length} addresses of FIXED in jobs/probes/ix_terms.ts in its order ("these ${order?.[1] ?? "–"} addresses", ${said.length} named, ${misplaced} not in their place), its budget, BUDGET = ${budget || "–"} ("At most ${most || "–"} requests", "out of ${outOf || "–"}"), and CRAWL_MAX_S = ${crawl || "–"} ("a Crawl-delay over ${over || "–"} s holds the host's pages")`,
    fixed.length > 0 && fixed.length === entries && fixed.every((u) => u.startsWith("https://")) && JSON.stringify(said) === JSON.stringify(fixed) && Number(order?.[1]) === fixed.length
      && budget !== "" && most === budget && outOf === budget && crawl !== "" && over === crawl, { fixed, said, budget, most, outOf, crawl, over });

  // B-1 and T-1 of the check of IDX-0e2 (24 Nov 2026): the entry said "(13 addresses in a budget of 14: a run asks one
  // address again at most)", which is false where a page is not asked, since each such page leaves the budget a place
  // more (a robots.txt that redirected to itself was followed 5 times after four pages held). The sentence that
  // replaces it is held to the file's constants: FIXED's count and BUDGET (one place to spare), REDIRECTS_MAX, and the
  // pages that must go unasked before that many redirects are followed (sim/logic.test.ts [AR] runs those worlds)
  const max = /^export const REDIRECTS_MAX = (\d+);$/m.exec(src)?.[1] ?? "", spare = Number(budget) - fixed.length;
  const hops = /\ba 3xx is followed only to that same address \([^)]*\), at most (\d+) times, each only where the budget keeps a place for every address still to come\b/.exec(entry)?.[1] ?? "";
  const room = /\((\d+) addresses in a budget of (\d+): one place to spare, and one more for each page not asked before the address asked again; so a `robots\.txt` that redirects to itself every time is followed (\d+) times only where (\d+) pages or more before it were not asked, and at most once where every page before it was asked\)/.exec(entry);
  ck(`B-1 of the check of IDX-0e2: the README's entry for ix_terms says how far the budget lets a run ask again, as the file's constants give it ("${room ? `${room[1]} addresses in a budget of ${room[2]}: one place to spare … followed ${room[3]} times only where ${room[4]} pages or more before it were not asked` : "–"}"; FIXED ${fixed.length}, BUDGET ${budget || "–"}, REDIRECTS_MAX ${max || "–"}, "at most ${hops || "–"} times"), and no longer that a run asks one address again at most`,
    !!room && spare === 1 && Number(room[1]) === fixed.length && room[2] === budget && max !== "" && room[3] === max && Number(room[4]) === Number(max) - spare && hops === max && !/a run asks one address again at most/.test(entry), { room: room?.slice(1), fixed: fixed.length, budget, max, hops });
}

{
  // IDX-0e2 (24 Nov 2026): the README's entry for ix_sox, held to jobs/probes/ix_sox.ts as T-2 holds ix_terms' (the file
  // read as text): the addresses it asks, in its order, its budget of requests, the form of a ticker it prints, and the
  // owner's release its log's first lines state
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " "), src = (() => { try { return readText(new URL("../jobs/probes/ix_sox.ts", import.meta.url), "utf8"); } catch { return ""; } })();
  const list = /^export const FIXED: readonly Fixed\[\] = \[$([\s\S]*?)^\];$/m.exec(src)?.[1] ?? "";
  const fixed = [...list.matchAll(/\bF\("([^"]+)", "[a-z]+"\)/g)].map((m) => m[1]), entries = (list.match(/\bF\(/g) ?? []).length;
  const budget = /^export const BUDGET = (\d+);$/m.exec(src)?.[1] ?? "", ticker = /^export const TICKER = \/(.+)\/;$/m.exec(src)?.[1] ?? "";
  // (since IDX-0f the entries of ix_giw and ix_twse follow ix_sox's: its entry ends where theirs begin, and `to` is
  // still the paragraph on robots.txt after the list)
  const from = flat.indexOf("- `ix_sox` (IDX-0e2"), to = flat.indexOf("Since 21 Nov 2026 (the paper portfolio's second run of probes", from), next = flat.indexOf("- `ix_giw` (IDX-0f", from), entry = from >= 0 && to > from ? flat.slice(from, next > from && next < to ? next : to) : "";
  const order = /It asks these (\d+) addresses, all https, in this order: (.*?)\. Its `robots\.txt` comes first/.exec(entry), said: string[] = [];
  let host = "";
  for (const [, t] of (order?.[2] ?? "").matchAll(/`([^`]+)`/g)) { if (t.startsWith("/")) said.push(`https://${host}${t}`); else host = t; }
  const most = /\bAt most (\d+) requests: an address that answered 429\b/.exec(entry)?.[1] ?? "", outOf = /\bthen the requests made out of (\d+)\./.exec(entry)?.[1] ?? "";
  ck(`IDX-0e2: the README's entry for ix_sox names the ${fixed.length} addresses of FIXED in jobs/probes/ix_sox.ts in its order ("these ${order?.[1] ?? "–"} addresses", ${said.length} named), its budget, BUDGET = ${budget || "–"} ("At most ${most || "–"} requests", "out of ${outOf || "–"}"), the form of a ticker it prints (TICKER = /${ticker || "–"}/) and the owner's release of 24 Nov 2026`,
    fixed.length > 0 && fixed.length === entries && fixed.every((u) => u.startsWith("https://")) && JSON.stringify(said) === JSON.stringify(fixed) && Number(order?.[1]) === fixed.length
      && budget !== "" && most === budget && outOf === budget && ticker !== "" && entry.includes(`\`${ticker}\``) && /released by the owner on 24 Nov 2026/.test(entry) && /personal use/.test(entry), { fixed, said, budget, most, outOf, ticker });

  // IDX-0e3 (24 Nov 2026): the owner's release of ix_sox's two lists despite robots.txt (24 Nov 2026, about 13:30 UTC).
  // The README's entry for ix_sox gives the switch with the value jobs/probes/ix_sox.ts has, and the two lines the log
  // prints as the file prints them; and the paragraph that says a probe does not ask a path robots.txt holds names
  // this exception, while the switch is true
  const value = /^export const OWNER_RELEASED_DESPITE_ROBOTS = (true|false);$/m.exec(src)?.[1] ?? "";
  const release = /\bsay`(the owner released these two addresses despite robots\.txt \(24 Nov 2026, personal use\))`;/.exec(src)?.[1] ?? "";
  const perList = /say` {2}\$\{f\.url\}: (robots\.txt disallows it; asked by the owner's release)`;/.exec(src)?.[1] ?? "";
  const para = flat.slice(to, to + 600), excepted = /does not ask a path that file holds \(one exception, the owner's: since IDX-0e3 `ix_sox` asks its two Nasdaq lists although a `robots\.txt` that was read disallows them, as its entry says\)/.test(para);
  ck(`IDX-0e3: the README's entry for ix_sox gives the owner's release as the file has it (OWNER_RELEASED_DESPITE_ROBOTS = ${value || "–"}), of 24 Nov 2026, about 13:30 UTC, and the two lines its log prints ("${perList || "–"}"; "${release || "–"}"); the paragraph on robots.txt names the exception${value === "true" ? "" : " only while it is true"}`,
    value !== "" && entry.includes(`\`OWNER_RELEASED_DESPITE_ROBOTS = ${value}\``) && /24 Nov 2026, about 13:30 UTC/.test(entry) && release !== "" && entry.includes(`"${release}"`) && perList !== "" && entry.includes(`"${perList}"`) && excepted === (value === "true"),
    { value, release, perList, excepted });
}

{
  // IDX-0f (30 Nov 2026): the README's entries for ix_giw and ix_twse, held to jobs/probes/ix_giw.ts and
  // jobs/probes/ix_twse.ts as the entries above are held to theirs (the files read as text): the addresses each asks, in
  // its order, its budgets, the forms and the most of what it prints, its own lists, the owner's release, and the
  // number of worlds sim/logic.test.ts runs each in ([AW], [AX]: the number each section's own check holds; [AV] and [AW] until the merge of main's P-2.4a, whose section took [AV])
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " "), read = (p: string): string => { try { return readText(new URL(p, import.meta.url), "utf8"); } catch { return ""; } };
  const giw = read("../jobs/probes/ix_giw.ts"), twse = read("../jobs/probes/ix_twse.ts"), logic = read("./logic.test.ts"), lib = read("../jobs/probes/lib.ts"), lock = read("../jobs/deno.lock");
  const fixedOf = (src: string): { fixed: string[]; entries: number } => { const list = /^export const FIXED: readonly Fixed\[\] = \[$([\s\S]*?)^\];$/m.exec(src)?.[1] ?? ""; return { fixed: [...list.matchAll(/\bF\("([^"]+)", "[a-z]+"\)/g)].map((m) => m[1]), entries: (list.match(/\bF\(/g) ?? []).length }; };
  const num = (src: string, name: string): string => new RegExp(`\\b${name} = (\\d+)[,;]`).exec(src)?.[1] ?? "", re = (src: string, name: string): string => new RegExp(`^export const ${name} = /(.+)/u?;$`, "m").exec(src)?.[1] ?? "";
  const saidOf = (entry: string): { n: string; said: string[] } => {
    const order = /It asks these (\d+) addresses, all https, in this order: (.*?)\. Its `robots\.txt` comes first/.exec(entry), said: string[] = [];
    let host = "";
    for (const [, t] of (order?.[2] ?? "").matchAll(/`([^`]+)`/g)) { if (t.startsWith("/")) said.push(`https://${host}${t}`); else host = t; }
    return { n: order?.[1] ?? "", said };
  };
  const words = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"], units = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  const word = (n: number): string => (n >= 20 && n < 100 ? `${words[Math.floor(n / 10) - 2]}${n % 10 ? `-${units[n % 10]}` : ""}` : String(n));
  const worlds = (tag: string, counter: string): number => Number(new RegExp(`ck\\(\`\\[${tag}\\] ran the probe in \\$\\{${counter}\\} worlds \\(the README says ([a-z-]+)\\)\`, ${counter} === (\\d+),`).exec(logic)?.[2] ?? NaN);
  const since = flat.indexOf("Since 21 Nov 2026 (the paper portfolio's second run of probes"), gFrom = flat.indexOf("- `ix_giw` (IDX-0f"), tFrom = flat.indexOf("- `ix_twse` (IDX-0f", gFrom);
  const gEntry = gFrom >= 0 && tFrom > gFrom ? flat.slice(gFrom, tFrom) : "", tEntry = tFrom >= 0 && since > tFrom ? flat.slice(tFrom, since) : "";

  const g = fixedOf(giw), gSaid = saidOf(gEntry), gBudget = num(giw, "export const BUDGET"), gPages = g.fixed.filter((u) => !u.endsWith("/robots.txt")).length;
  const ticker = re(giw, "TICKER"), members = num(giw, "export const MEMBERS_MIN"), symbols = num(giw, "export const SYMBOLS_MAX"), login = [...(/^export const LOGIN: [^\n]*\n([\s\S]*?)^\];$/m.exec(giw)?.[1] ?? "").matchAll(/\{ w: "([^"]+)", re: /g)].map((m) => m[1]);
  const gWorlds = worlds("AW", "gWorlds"), rMax = num(giw, "export const ROBOTS_ASKS_MAX"), pMax = num(giw, "export const PAGE_ASKS_MAX");
  ck(`IDX-0f: the README's entry for ix_giw names the ${g.fixed.length} addresses of FIXED in jobs/probes/ix_giw.ts in its order ("these ${gSaid.n || "–"} addresses", ${gSaid.said.length} named), its budget, BUDGET = ${gBudget || "–"}, of which ${rMax || "–"} to robots.txt and ${pMax || "–"} to page addresses (S1 of round 3), the ${gPages} pages a run reads at most, the form of a ticker it prints (TICKER = /${ticker || "–"}/), the ${members || "–"} symbols that make a list, the ${symbols || "–"} it prints at most, its ${login.length} login words in the file's order, and the owner's release of 24 Nov 2026; and the README says the logic checks run it in ${word(gWorlds)} worlds, as [AV] holds (${gWorlds})`,
    g.fixed.length > 0 && g.fixed.length === g.entries && g.fixed.every((u) => u.startsWith("https://")) && JSON.stringify(gSaid.said) === JSON.stringify(g.fixed) && Number(gSaid.n) === g.fixed.length
      && gBudget !== "" && rMax !== "" && pMax !== "" && Number(rMax) + Number(pMax) === Number(gBudget) && Number(pMax) === gPages && gEntry.includes(`At most ${gBudget} requests: at most ${rMax} to \`robots.txt\` (one that answered 429, only where the site asked for no longer wait, or that redirected to itself, is asked once more, after 10 s; no Crawl-delay is known before the file is read) and at most ${pMax} to page addresses, each page once`)
      && giw.includes(`say\`At most ${gBudget} requests: at most ${rMax} to robots.txt (one that answered 429, or that redirected to itself, is asked once more, after 10 s; no Crawl-delay is known before the file is read) and at most ${pMax} to page addresses, each page once.\`;`) && giw.includes("if (ra !== null && !(/^\\d{1,9}$/.test(ra) && Number(ra) <= RETRY_MS / 1000)) return { ...g, again: \"wait\" };") && giw.includes("await io.wait(RETRY_MS);") && /^const GAP_MS = 3_000, RETRY_MS = 10_000,/m.test(giw)
      && gEntry.includes(`Then the requests made out of ${gBudget}, with those to \`robots.txt\` out of ${rMax} and to page addresses out of ${pMax}.`) && giw.includes("say`requests made: ${run.made} of ${BUDGET} (to robots.txt: ${run.requests.robots} of ${ROBOTS_ASKS_MAX}; to page addresses: ${run.requests.pages} of ${PAGE_ASKS_MAX})`;") && gPages === 3 && gEntry.includes(`at most ${gPages} page reads`) && gEntry.includes(`so a run reads ${gPages} pages at most`)
      && ticker !== "" && gEntry.includes(`\`${ticker}\``) && members !== "" && gEntry.includes(`SOX's list found (${members} or more symbols`) && gEntry.includes(`a column of ${members} or more numbers`) && symbols !== "" && gEntry.includes(`the symbols themselves (${symbols} at most;`)
      && login.length === 8 && gEntry.includes(`(log in, ${login.slice(1).join(", ")})`) && login[0] === "log in" && /released by the owner on 24 Nov 2026/.test(gEntry) && /personal use/.test(gEntry) && /no account is created/.test(gEntry) && /There is no release despite `robots\.txt` for this probe/.test(gEntry)
      && Number.isFinite(gWorlds) && flat.includes(`section [AW], since IDX-0f, 30 Nov 2026: \`ix_giw\` run offline in ${word(gWorlds)} worlds`)
      // the other counts the README states of [AW], as that section's own check holds them
      && logic.includes("(the README says twenty-five spellings and three texts, sixteen ways, 22 pages, 48 texts and 27)`, FIRSTS.length === 22 && SPELL.length === 25 && UNSPELL.length === 3 && G_OUT.length === 16 && READS.length === 22 && PWT.length === 48 && MRT.length === 27,")
      && flat.includes("twenty-five spellings of the pattern") && flat.includes("and three texts that are no pattern") && flat.includes("a `robots.txt` answering sixteen ways") && flat.includes("the page reader held alone in 22 pages and 15 values of a cell, the password pattern in 48 texts and the meta refresh in 27"), { fixed: g.fixed, said: gSaid.said, gBudget, gPages, ticker, members, symbols, login, gWorlds });

  const t = fixedOf(twse), tSaid = saidOf(tEntry), tBudget = num(twse, "export const BUDGET"), yBudget = num(twse, "export const YAHOO_BUDGET"), key = /^export const DATASET_KEY = "([^"]+)";$/m.exec(twse)?.[1] ?? "";
  const counts = /^export const QUOTE_N = (\d+), SPARK_N = (\d+), CLOSES_MIN = (\d+);$/m.exec(twse), pathKey = re(twse, "PATH_KEY"), keyName = re(twse, "KEY_NAME"), pathsMax = num(twse, "export const PATHS_MAX"), keysMax = num(twse, "export const KEYS_MAX"), rowsMax = num(twse, "export const ROWS_MAX"), firstName = /^export const CODE_NAMES: readonly string\[\] = \["([^"]+)"/m.exec(twse)?.[1] ?? "";
  const tWorlds = worlds("AX", "tWorlds"), named = [...lib.matchAll(/import\("(npm:[^"]+)"\)/g)].map((m) => m[1]), locked = named.filter((s) => lock.includes(`"${/@[^@]*$/.test(s.slice(4)) ? s : `${s}@*`}": `));
  ck(`IDX-0f: the README's entry for ix_twse names the ${t.fixed.length} addresses of FIXED in jobs/probes/ix_twse.ts in its order ("these ${tSaid.n || "–"} addresses", ${tSaid.said.length} named), its budgets, BUDGET = ${tBudget || "–"} and YAHOO_BUDGET = ${yBudget || "–"}, the dataset's key (${key || "–"}), what Yahoo is asked (${counts?.slice(1).join(", ") ?? "–"}) and through which helpers, the forms of a path key and a key name it prints and the most of each (${pathsMax || "–"}, ${keysMax || "–"}), the most rows it reads (${rowsMax || "–"}), the first name of the company code's key (${firstName || "–"}), and the owner's release of 24 Nov 2026; jobs/deno.lock holds the ${named.length} packages lib.ts names (${locked.length}); and the README says the logic checks run it in ${word(tWorlds)} worlds, as [AW] holds (${tWorlds})`,
    t.fixed.length > 0 && t.fixed.length === t.entries && t.fixed.every((u) => u.startsWith("https://")) && JSON.stringify(tSaid.said) === JSON.stringify(t.fixed) && Number(tSaid.n) === t.fixed.length
      && tBudget !== "" && yBudget !== "" && new RegExp(`\\bAt most ${tBudget} requests to TWSE: an address that answered 429\\b`).test(tEntry) && tEntry.includes(`At most ${yBudget} requests to Yahoo:`) && tEntry.includes(`makes no request once ${yBudget} are made`) && tEntry.includes(`then the requests made out of ${tBudget} to TWSE and out of ${yBudget} to Yahoo.`)
      && key !== "" && tEntry.includes(`hold exactly the key \`${key}\``) && t.fixed[2] === `https://openapi.twse.com.tw/v1${key}` && !!counts && tEntry.includes(`one quote of the first ${counts[1]} four-digit codes, each as \`<code>.TW\``) && tEntry.includes(`spark of the first ${counts[2]} of them`) && tEntry.includes(`how many have ${counts[3]} closes or more`)
      && pathKey !== "" && tEntry.includes(`(\`${pathKey}\`, ${pathsMax} at most;`) && keyName !== "" && tEntry.includes(`(\`${keyName}\`: letters, digits, CJK and underscores; ${keysMax} keys at most;`) && firstName !== "" && tEntry.includes(`by its name, ${firstName} first`) && rowsMax !== "" && tEntry.includes(`its rows (${Number(rowsMax).toLocaleString("en-US")} at most are read)`)
      && /^import \{ yahooSession \} from "\.\/lib\.ts";$/m.test(twse) && /^import \{ num, quotes, sparkOf, yget \} from "\.\/yahoo_lib\.ts";$/m.test(twse) && tEntry.includes("(`yahooSession` of `jobs/probes/lib.ts`; `quotes`, `yget` and `sparkOf` of `jobs/probes/yahoo_lib.ts`)")
      && /released by the owner on 24 Nov 2026/.test(tEntry) && /credited and marked STAND-IN/.test(tEntry) && /there is no release despite `robots\.txt` for this probe/.test(tEntry) && named.length === 3 && locked.length === named.length && /`jobs\/deno\.lock` holds the packages `lib\.ts` names \(fflate, unpdf\) since IDX-0f/.test(tEntry)
      && Number.isFinite(tWorlds) && flat.includes(`section [AX], since IDX-0f: \`ix_twse\` run offline in ${word(tWorlds)} worlds`), { fixed: t.fixed, said: tSaid.said, tBudget, yBudget, key, counts: counts?.slice(1), pathKey, keyName, pathsMax, keysMax, rowsMax, firstName, named, locked, tWorlds });

  // IDX-0f's check (30 Nov 2026): three things the entries had wrong, each held to the file's own line. ix_giw says
  // "behind a login: yes" only where a page has a password field or answered 401, and "unknown" where a page only
  // links to or names a login; ix_twse's gate follows no redirect whatever its target, and its line of counts is the
  // one the entry names, label by label; a path key is printed only where it holds no "//" and no ".." segment
  const yLine = /say`( {2}answers of 429: [^`]+)`;/.exec(twse)?.[1] ?? "", yLabels = [...yLine.matchAll(/(?:^ {2}|; )([^;:]+): \$\{y\.[a-zA-Z]+\}/g)].map((m) => m[1]);
  const yMissing = yLabels.filter((l) => !tEntry.includes(l.replace(/^requests |^other requests /, "")));
  ck(`IDX-0f's check: the README's entry for ix_giw says "behind a login: yes" as jobs/probes/ix_giw.ts decides it (the password pattern or a 401, not a login word alone, and not a 403, which reads "unknown") and "unknown" for a page that only links to or names a login; its entry for ix_twse says no redirect is followed whatever its target, as the gate has it (every request refused while a redirect stands; an address a redirect named not asked afterwards; the order cookie, crumb, quote, spark), names the ${yLabels.length} counts of the file's Yahoo line (${yMissing.length} missing), and says a path key is printed only with no "//" and no ".." segment, as plainPath() has it`,
    giw.includes('run.login = run.found !== null ? "no" : run.stop === "password" || (run.stop === "refused" && refusal === 401) ? "yes" : run.stop === null && naming === 0 && read.length === PAGES ? "no" : "unknown";') && giw.includes("link to or name a login, and none asks for one") && gEntry.includes("yes (no list was read, and the last page asked holds the password pattern or answered 401)")
      && gEntry.includes("or the last page asked answered 403, a refusal that stops the reading as a login does and does not say that a login would open the page") && giw.includes("a refusal stops the reading as a login does, and does not say that a login would open the page)") && gEntry.includes("only links to or names a login") && !gEntry.includes("holds a login word or a password field, or answered 401")
      && twse.includes("if (stands) { y.refused++; throw new Error(\"not asked\"); }") && twse.includes("if (to !== null && named.has(to)) { y.named++; throw new Error(\"not asked\"); }") && /const ORDER: readonly Kind\[\] = \["cookie", "crumb", "quote", "spark"\];/.test(twse)
      && tEntry.includes("No redirect is followed, whatever its target") && tEntry.includes("in the order cookie, crumb, quote, spark") && !tEntry.includes("so a redirect is never followed") && yLabels.length === 7 && yMissing.length === 0
      && twse.includes('export const plainPath = (k: string): boolean => PATH_KEY.test(k) && !k.includes("//") && !k.split("/").includes("..");') && tEntry.includes("no `//` and no `..` segment"), { yLabels, yMissing });

  // Round 2 of IDX-0f (30 Nov 2026; the orchestrator's rulings R1 to R6 after the three checks of that day): the run on
  // Nasdaq's site is scarce (3 page reads), so ix_giw stops at a login and at the list, and one log tells a table drawn
  // by script from one that is not there; a public log's caps; ix_twse compares a Location without its fragment and
  // says the helpers' pace. Each sentence the entries gained is held to the file's own line or constant
  // Round 3 of IDX-0f (30 Nov 2026; the orchestrator's rulings S1 to S7 after check/IDX0/g-adversary.md and
  // g-correctness.md, which replace round 2's R1): the sentences on when the next page is asked and on every stop are
  // the log's header's own, word for word; the two tests are the file's; a page is asked once
  const header = giw.split("\n").filter((l) => /^ {4}say`[A-Z=]/.test(l)).map((l) => l.trim().replace(/^say`/, "").replace(/`;$/, "")).join(" ");
  const S1 = [
    "only after a page whose whole body was read as text, that holds no password pattern and names no other address in a meta refresh or a Refresh header, and on which no list was read.",
    "Everything else ends the reading, and the summary names the stop with the count of pages asked: the list (28 or more symbols) read on a page; an answer of 401 or of 403 (a refusal is read as a login; its body is not read); any answer of 3xx (not followed); a meta refresh in the page's text, or a Refresh header, to another address (compared without the fragment; one with no address or to the page's own address is none; one whose address the probe could not read counts as to another); an answer of 429 (a page is never asked a second time: the owner's \"at most 3 page reads\" is read as at most 3 requests to page addresses in all); no answer; a body that could not be read whole as text (over 4 MB, a type that is not text such as a PDF, an image or JSON, or bytes that do not decode); and the password pattern in the body.",
    "A login word alone (a link named \"Log in\") does not stop the reading.",
    "For every status but 401, 403, 429 and 3xx (200, 203, 404, 410, 5xx and the rest) the body is read, up to 4 MB, when it is typed HTML or text or carries no Content-Type, and the two tests are applied to it; the list, the counts and the symbols are read only from an answer of 200 typed HTML.",
    "The password pattern is \"type\", \"=\" and \"password\" in that order, in any letter case, with optional white space between them and an optional quote of either kind before \"password\"",
    "the test is of the page's text and may stop where a browser shows no field (a script that sets",
    "cript element is read to its first closing tag (the double-escaped form is not followed, so what a browser still holds as script there is read as the page); a noscript element's text counts as visible text; an empty comment written",
    "is a closed comment.",
  ];
  const pattern = /^export const PASSWORD = \/(.+)\/i;$/m.exec(giw)?.[1] ?? "", inLoop = /for \(const k of go\) \{([\s\S]*?)\n {4}\}\n {4}\/\/ the summary/.exec(giw)?.[1] ?? "";
  ck(`IDX-0f round 3, S1 and S2: the README's entry for ix_giw says when the next page is asked and names every stop in the words of the log's header (${S1.length} passages, each in both); the password pattern is the file's (/${pattern || "–"}/i), a test of the text with its references decoded (hasPassword), and so is the meta refresh, whose three answers the log prints; and the file stops so: a 401, a 403 or a 429 without its body read, a redirect, no answer, a body not read whole as text, then the list, else the pattern, else a refresh to another address; a page is asked once, and a page after a stop is not asked`,
    S1.every((x) => gEntry.includes(x) && header.includes(x)) && gEntry.includes("an empty comment written `<!-->` or `<!--->` is a closed comment") && header.includes("an empty comment written <!--> or <!---> is a closed comment")
      && pattern !== "" && gEntry.includes(`(\`${pattern}\`)`) && giw.includes("    if (PASSWORD.test(t)) return true;") && giw.includes("password: hasPassword(html)") && !/type === "password"/.test(giw)
      && giw.includes('export type Refresh = "no" | "to itself or with no address" | "to another address";') && gEntry.includes('"a meta refresh or a Refresh header: no", "to itself or with no address" or "to another address", never the address') && giw.includes("a meta refresh or a Refresh header: ${t.refresh}`;") && gEntry.includes("A Refresh header, which a meta refresh stands for, is read the same way, its value as a content value.") && giw.includes('header === null ? "no" : refreshTo(header, f.url))') && giw.includes('refreshes.set(f.url, r.headers.get("refresh"));')
      && gEntry.includes("for the password pattern up to four times over, since an iframe's srcdoc is decoded again as the frame's page") && /^const REFS_PASSES = 4;$/m.test(giw) && giw.includes("const next = pass < REFS_PASSES ? refs(t) : t;") && header.includes("(up to four times over: an iframe's srcdoc is decoded again)") && gEntry.includes("(4,096 characters back at most)") && /^const REFRESH_BACK = 4096;$/m.test(giw)
      && gEntry.includes("by its byte-order mark, else by the charset its Content-Type names, else by the one a meta names in its first 4,096 bytes (UTF-16 there is read as UTF-8, as a browser does), else as UTF-8") && giw.includes('new TextDecoder(cs.toLowerCase(), { fatal: true }).decode(b)') && gEntry.includes("each test is made again on the body with each of its bytes read as one character") && giw.includes("password: hasPassword(text) || hasPassword(bytewise), refresh: worse(worse(metaRefresh(text, f.url), metaRefresh(bytewise, f.url)),") && header.includes("as decoded and again with each of its bytes read as one character") && /PAGE_CAP = 4 \* 1024 \* 1024/.test(giw)
      && giw.includes("if (robots ? robotsFate(r.status) !== \"file\" : r.status === 401 || r.status === 403 || r.status === 429) {") && giw.includes("textual = robots || untyped || type === \"html\" || type === \"text\";")
      && inLoop.includes('if (g.kind === "none") {') && inLoop.includes('run.stop = "none"; continue; }') && inLoop.includes('run.stop = "redirect"; continue;') && inLoop.includes('run.stop = g.status === 429 ? "429" : "refused"; continue; }') && (inLoop.match(/run\.stop = "unread"; continue; \}/g) ?? []).length === 3
      && inLoop.includes('}, p = g.status === 200 && g.type === "html" ? readPage(text) : null;') && inLoop.includes('if (isList(p)) run.stop = "list"; else if (t.password) run.stop = "password"; else if (t.refresh === "to another address") run.stop = "refresh";')
      && /if \(run\.stop === "list"\) \{ say`[^`]*: not asked [^`]*`; continue; \}\n\s*if \(run\.stop !== null\) \{ say`[^`]*: not asked [^`]*`; continue; \}\n\s*if \(before\) await io\.wait\(gap\);\n\s*before = true;\n\s*const g = await once\(f\);/.test(giw) && (giw.match(/await once\(f\)/g) ?? []).length === 1 && (giw.match(/\bonce\(rf\)/g) ?? []).length === 2
      && gEntry.includes("how many of the 3 pages were asked and why the reading stopped") && (giw.match(/say`pages asked: \$\{run\.asked\} of 3; /g) ?? []).length === 10 && gEntry.includes('"none of the N pages read"') && giw.includes("none of the ${tested.length} pages read carries the list, holds the password pattern or names another address in a meta refresh or a Refresh header")
      // what follows from a stop for the summary: a redirect and a meta refresh are "unknown", never "yes"
      && gEntry.includes("or it redirected or names another address in a meta refresh or a Refresh header, which is not followed, so that what it leads to is not read") && !gEntry.includes("is asked twice") && !giw.includes("is asked twice"),
    { inEntry: S1.map((x) => gEntry.includes(x)), inHeader: S1.map((x) => header.includes(x)), pattern });
  const wordsList = [...(/^export const WORDS: [^\n]*\n([\s\S]*?)^\];$/m.exec(giw)?.[1] ?? "").matchAll(/\{ w: "([^"]+)", re: /g)].map((m) => m[1]), tMin = num(giw, "export const SCRIPT_TICKERS_MIN"), wMin = num(giw, "export const SCRIPT_WORDS_MIN");
  const summary = (/say`== Summary`;([\s\S]*?)\n {2}\} catch \{/.exec(giw)?.[1] ?? "").split("\n").map((l) => /say`([^:`$]+?)(?::| found \()/.exec(l)?.[1] ?? "").filter((x) => x !== "");
  ck(`IDX-0f round 2, R2: the README's entry for ix_giw names the probe's ${wordsList.length} words for the list in the file's order (${wordsList.join(", ")}), says the counts a page's scripts and JSON give are printed and no string of them, the two conditions of "the list may be drawn by script: yes", printed apart (${tMin || "–"} distinct strings of a ticker's form; "weight" or "constituent" ${wMin || "–"} time), as the file's summary line, holdsRows() and namesList() have them, "no" and "not known" as the file decides them (S3 of round 3: "no" only where no page read has a script element with a src), the login line's three endings, the counts of S4 (words in tags without link addresses, rows that hold a td, cells with a token in brackets, strings between escaped quotes), and the summary's five lines (${[...new Set(summary)].join("; ")})`,
    wordsList.length === 6 && gEntry.includes(`(${wordsList.join(", ")})`) && tMin !== "" && wMin !== "" && gEntry.includes(`pages whose scripts or JSON hold ${tMin} or more distinct strings of a ticker's form (quoted, or between escaped quotes), and pages whose scripts name "weight" or "constituent" ${wMin} time or more`)
      && giw.includes(`pages whose scripts or JSON hold ${tMin} or more distinct strings of a ticker's form: \${rows}; pages whose scripts name "weight" or "constituent" ${wMin} time or more: \${names})`)
      && giw.includes("export const holdsRows = (p: PageRead): boolean => p.quoted.scriptsDistinct >= SCRIPT_TICKERS_MIN || p.quoted.jsonDistinct >= SCRIPT_TICKERS_MIN || p.quoted.escapedDistinct >= SCRIPT_TICKERS_MIN;") && giw.includes("export const namesList = (p: PageRead): boolean => (p.words.scripts.weight ?? 0) + (p.words.scripts.constituent ?? 0) >= SCRIPT_WORDS_MIN;")
      && gEntry.includes("no where the list was read in a table, or where no page read for the list meets either or has a script element with a src; not known where no page was read for the list, or where neither condition is met and a page read has a script element with a src") && giw.includes('run.script = run.found !== null ? "no" : read.length === 0 ? "not known" : rows + names > 0 ? "yes" : srcs > 0 ? "not known" : "no";')
      && gEntry.includes(`("script elements with a src on the pages read: N; a script's file is never asked")`) && giw.includes("(script elements with a src on the pages read: ${srcs}; a script's file is never asked)`;")
      && gEntry.includes(`the login line says "the list is not in these pages' HTML" in place of "the list is not on these pages"; under "yes" it says that no table of these pages carries the list; and where a page holds ${members} or more cells with a token in brackets it says so`)
      && giw.includes(`run.script === "no" ? "the list is not on these pages" : run.script === "not known" ? "the list is not in these pages' HTML" : "no table of these pages carries the list"`) && giw.includes("read.some((u) => some(u, (p) => p.bracketed.distinct >= MEMBERS_MIN))")
      && gEntry.includes("in the tags outside scripts (the names and values of attributes: ids, classes, data- attributes; the values of href, src, action and formaction left out)") && giw.includes("(?:href|src|action|formaction)") && giw.includes("const bare = tag.replace(LINKS, \" \");")
      && gEntry.includes("those of them that hold a `td`") && giw.includes("maxRowsTd: largest.filter((r) => r.some((c) => c.td)).length") && gEntry.includes("the cells that hold a token of a ticker's form in brackets (the shape \"Name (NVDA)\": counted, never printed)") && giw.includes("const b = c.head ? null : BRACKETED.exec(c.text);")
      && gEntry.includes("counted apart, the strings of a ticker's form between escaped quotes inside its scripts") && giw.includes("{ quotedEscaped++; inEscaped.add(m[2]); }")
      && gEntry.includes("Then a summary of five lines") && JSON.stringify([...new Set(summary)]) === JSON.stringify(["pages asked", "SOX's list", "behind a login", "weights", "the list may be drawn by script"]) && gEntry.includes("those with a src (no address is printed)") && gEntry.includes("each with the count of distinct ones (none is printed)") && gEntry.includes("a string of a script or of JSON")
      && gEntry.includes("those with no row and the rows of the largest whether or not it holds a ticker") && gEntry.includes("whether it has a noscript element") && gEntry.includes("weight not after \"font\"") && giw.includes('{ w: "weight", re: /(?<!font-?)weight/gi }'),
    { wordsList, tMin, wMin, summary: [...new Set(summary)] });
  const tick = ticker === "" ? null : new RegExp(ticker), nest = num(giw, "export const NEST_MAX");
  ck(`IDX-0f round 2, R3 and R4: the README's entry for ix_giw says which cells are read (a td, or a th outside the first row; a th in the first row unless it says scope="row"), that a cell with a symbol and a name gives its first piece between two tags of a ticker's form, and of a name in capitals what the file does (S5 of round 3: a name of several words with no tag between them gives none; a one-word name of six capitals or fewer, or a first word in a tag of its own, is of a ticker's form and is read as a symbol), with that case in the logic checks, that a nested table is read on its own, and what is counted and not printed (header-like cells; values longer or with a second dot; symbols over ${symbols}), as the file has each; and the form it prints keeps BRK.B and takes no second dot and no seventh letter`,
    gEntry.includes("A cell is a `td`, or a `th` outside the table's first row (a `th` in the first row is a heading, unless it says `scope=\"row\"`)") && giw.includes('head: name === "th" && top.rows.length === 0 && !/\\sscope\\s*=\\s*["\']?row\\b/i.test(')
      && gEntry.includes("gives its first piece between two tags that is of a ticker's form (`NVDA<br>Name`, or a symbol in a link followed by text)") && gEntry.includes("A name of several words with no tag between them gives none; a one-word name of six capitals or fewer, or a first word in a tag of its own, is of a ticker's form and is read as a symbol;") && !gEntry.includes("never printed as a symbol") && !giw.includes("is no symbol)")
      && header.includes("a name of several words with no tag between them gives none, while a one-word name of six capitals or fewer, or a first word in a tag of its own, is of a ticker's form.")
      && logic.includes('"<table><tr><td>NVIDIA CORP</td><td>1.5</td></tr><tr><td>NVIDIA</td><td>1.5</td></tr><tr><td><b>INTEL</b> Corporation Inc</td><td>1.0</td></tr><tr><td>QUALCOMM</td><td>1.0</td></tr></table>", (p) => JSON.stringify(p.list?.symbols) === JSON.stringify(["NVIDIA", "INTEL"]) && p.list?.others === 1 && p.list.like === 1]') && giw.includes("sym = TICKER.test(text) ? text : t.cell.runs.find((r) => TICKER.test(r)) ?? null")
      && gEntry.includes("a table nested in a cell is read on its own, and its outer table goes on after it") && nest !== "" && giw.includes("const marks = [...h.matchAll(/<(\\/?)(table|tr|t[dh])\\b/gi)], stack: Open[] = []")
      && gEntry.includes("header-like (a cell of a ticker's form in a row whose other cells hold no number") && giw.includes("lone: digits - (/\\d/.test(c.text) ? 1 : 0) === 0") && gEntry.includes("the values of a ticker's letters that are longer or hold a second dot (counted, not printed)") && gEntry.includes("one dot at most, so BRK.B stays")
      && !!tick && tick.test("BRK.B") && tick.test("NVDA") && !tick.test("A.B.C") && !tick.test("ABCDEFG") && !tick.test("AB.CD") && giw.includes("ok.slice(0, SYMBOLS_MAX)"), { ticker, nest, symbols });
  const ylib = read("../jobs/probes/yahoo_lib.ts"), PACE = "0.8 s between the cookie's request and the crumb's, none after the crumb's, 1.2 s after the quote's and after the spark's", pk = pathKey === "" ? null : new RegExp(pathKey);
  ck(`IDX-0f round 2, R4 and R5: the README's entry for ix_twse says a path key is printed in 60 characters at most (PATH_KEY) and ${pathsMax} of them at most, that the first ${keysMax} key names are read, that a Location is compared without its fragment and, since round 3 (S6), without a user and password before its host (as the gate's sent() drops them), that the line counts "answers of 3xx", and the pace of the Yahoo helpers, accepted as theirs, as the log's header says it and as lib.ts (800 ms) and yahoo_lib.ts (GAP = 1200) have it`,
    pathsMax === "200" && keysMax === "40" && tEntry.includes("so a key of 60 characters at most") && !!pk && pk.test(`/${"a".repeat(59)}`) && !pk.test(`/${"a".repeat(60)}`)
      && tEntry.includes("the address a Location names is compared without its fragment, which no request sends") && tEntry.includes("and since round 3 of that day without a user and password before its host") && twse.includes('const x = new URL(u, base); x.hash = ""; x.username = ""; x.password = ""; return x.href;') && twse.includes("(compared without its fragment and without a user and password before its host)")
      && tEntry.includes("the answers of 3xx (a redirect, or a 300 with no Location)") && !tEntry.includes("answers that redirected") && !twse.includes("answers that redirected")
      && tEntry.includes(PACE) && twse.includes(`(${PACE})`) && tEntry.includes("which is not this probe's 3 s and was accepted as theirs on 30 Nov 2026") && tEntry.includes("a 429 asked again once 5 s after that") && lib.includes("await pause(800);") && /^export const GAP = 1200;$/m.test(ylib) && ylib.includes("await pause(5000)"),
    { pathsMax, keysMax, pace: [tEntry.includes(PACE), twse.includes(`(${PACE})`)] });

  // The hold (30 Nov 2026): round 3's re-check found the stop rule not strict in constructed cases, and ix_giw is on
  // hold in this slice: not run, and back as IDX-0g, one page a run. The README's entry says so before it says anything
  // else of the probe, in these sentences, held to the file: its constant, its one line and its program's first
  // statement. Lifting the hold in the file without rewriting the entry fails here, and so does the reverse.
  const heldValue = /^export const HELD: boolean = (true|false);$/m.exec(giw)?.[1] ?? "", heldLine = /^export const HELD_LINE = "([^"\n]+)";$/m.exec(giw)?.[1] ?? "";
  const HOLD = [
    "- `ix_giw` (IDX-0f; run with runtime `deno`): **on hold since 30 Nov 2026, and it has not been run.**",
    "The re-check of that day made two findings in its stop rule: in cases a server would have to construct on purpose, a page on which a browser shows a password field, or a page with a meta refresh to another address, could be followed by a further page, where the owner's release has the reading stop at a login.",
    `While \`HELD\` is \`true\` in \`jobs/probes/ix_giw.ts\`, a run of the program makes no request of any kind, not to \`robots.txt\` either, sets no timer, prints one line ("${heldLine}") and ends with exit 0; \`HELD\` is a constant of the file, which no input of the workflow, no argument and no variable of the environment sets.`,
    "With runtime `deno` the public log may first show Deno's own download of the npm packages the jobs use, before the program starts: that is the runtime's, as for every Deno probe, not the probe's.",
    "The probe returns as a new slice, IDX-0g, which asks `robots.txt` and one page a run, the log of each run read before a later run asks a further page.",
    "What follows is the probe as it was reviewed: what a run does once the hold is lifted, and what the logic checks still run offline (section [AW]). SOX's members from Nasdaq's index site, Global Index Watch, released by the owner on 24 Nov 2026",
  ];
  const holdAt = HOLD.map((s) => gEntry.indexOf(s)), inOrder = holdAt.every((at, i) => at >= 0 && (i === 0 ? at === 0 : at > holdAt[i - 1]));
  ck(`IDX-0f, the hold: the README's entry for ix_giw begins with the hold, in ${HOLD.length} passages in their order: on hold since 30 Nov 2026 and not run; why, in one sentence; what a run does while HELD is ${heldValue || "–"} in jobs/probes/ix_giw.ts (no request, the file's one line, quoted word for word, exit 0); what returns as IDX-0g; and that the rest of the entry is the probe as reviewed. The file has them so: the constant, the line, and a program whose first statement is the hold. The list of the four probes says the third asks nothing while it is on hold, and the README names the logic checks' three runs of the program`,
    heldValue === "true" && heldLine !== "" && inOrder && /on hold since 30 Nov 2026/.test(heldLine) && /Nothing was asked/.test(heldLine)
      && giw.endsWith("export async function program(io: Io = defaultIo()): Promise<GiwRun | null> {\n  if (HELD) { io.print(HELD_LINE); return null; }\n  return ixGiw(io);\n}\nif (asProgram()) await program();\n")
      && flat.includes("the third, `ix_giw`, is on hold since that day and asks nothing while it is, as its entry says; the fourth then asks Yahoo through the probe helpers, as its entry says):")
      && flat.includes("and, since the hold of 30 Nov 2026, the program itself on a stand-in fetch that would answer every address, through its own function and as the program in a process of its own: no request, no timer, the hold's one line and exit 0, while a copy of the file with `HELD` false, run the same way, asks `robots.txt` first and then the Weighting page), and TAIEX's stand-in list")
      && logic.includes("ck(`the hold is what stops it: a copy of the file with HELD false and nothing else changed") && logic.includes("ck(`the hold, as the program (node with tsx, as the workflow's node runtime runs it) on the same stand-in:") && logic.includes("ck(`the hold, through the program's own function on a stand-in fetch that would answer every address:")
      && flat.includes("and since the hold of 30 Nov 2026 the sentences that say `ix_giw` is on hold, since when and why, what a run does while it is and what returns as IDX-0g, held to the file's constant, its one line and its program"),
    { heldValue, heldLine: heldLine.slice(0, 60), holdAt });

  // the list's first line counts its entries, and the paragraph on robots.txt after it names as many
  const entriesSaid = (flat.slice(flat.indexOf("Four probes ask a fixed list of addresses"), since).match(/(?:^| )- `ix_[a-z]+` \(IDX-0/g) ?? []).length;
  ck(`IDX-0f: the README's list of the probes that ask a fixed list says "Four probes" and holds ${entriesSaid} entries, and the paragraph on robots.txt after it says "the four probes above read theirs as their entries say"`,
    flat.includes("Four probes ask a fixed list of addresses and nothing else") && entriesSaid === 4 && flat.slice(since, since + 1400).includes("the four probes above read theirs as their entries say"), { entriesSaid });
}

console.log("\n[AY] P-2.4b (30 Nov 2026): what the READMEs say of how often the paper book's bars reader asks the source, held to the code's own figures (the ledger's P24-R1 and P24-V5)");
{
  // P24-R1: "at most once per name in ten minutes on one server instance" was false for a failed read, then past 20
  // names, and was taken out (829c684). It returns stating the 20, and every figure of the sentence is read here from
  // the constants of supabase/functions/_shared/pfbars.ts and pf/route.ts (as text: this file imports no server file)
  const code = readText(new URL("../supabase/functions/_shared/pfbars.ts", import.meta.url), "utf8"), route = readText(new URL("../supabase/functions/_shared/pf/route.ts", import.meta.url), "utf8");
  const c = /^export const MEMO_NAMES = (\d+), MEMO_MS = (\d+) \* 60e3, FAILED_MS = 60e3, READ_LIMIT_MS = (\d+);$/m.exec(code), wait = /^export const BARS_WAIT_MS = (\d+);$/m.exec(route)?.[1] ?? "";
  const uses = /if \(mine\.size > MEMO_NAMES\)/.test(code) && /const mine = memo\.get\(account\)/.test(code) && /\.failed \? FAILED_MS : MEMO_MS/.test(code) && /read\(symbol, RANGE, "1d", \{ limitMs: READ_LIMIT_MS \}\)/.test(code) && /deps\.barsWaitMs \?\? BARS_WAIT_MS/.test(route);
  const [names, mins, limit] = c ? [c[1], c[2], String(Number(c[3]) / 1000)] : ["?", "?", "?"], secs = wait ? String(Number(wait) / 1000) : "?";
  const flatOf = (f: string) => readText(new URL(f, import.meta.url), "utf8").replace(/\s+/g, " ");
  const main = flatOf("../README.md"), sup = flatOf("../supabase/README.md");
  // (P-2.5 gamma's second fix round, PM A's A9 and the designer's D11 flag: the keep is each account's own)
  const keeps = (t: string) => t.includes(`a server instance keeps, for each account, its ${names} newest reads, one a name, a read that worked for ${mins} minutes and one that failed for 1 minute`.replace(/^a/, t === main ? "a" : "A")) && t.includes(`the read of an account's ${Number(names) + 1}st name drops that account's oldest, and that name is asked again at its next look, whatever its read's age`) && t.includes(`two accounts that look at one name within ${mins} minutes ask twice where before they asked once`) && /so no bound holds across instances, nor on how many accounts' reads an instance keeps within \d+ minutes/.test(t) && !/a server instance keeps its \d+ newest reads/i.test(t);
  const waits = (t: string) => t.includes(`Each request waits at most ${limit} seconds for a host's answer, and the ticket and SEND wait`) && t.includes(`for the read at most ${secs} seconds`);
  const gone = [main, sup].filter((t) => /at most once per name in ten minutes/.test(t)).length;
  ck(`P24-R1 and P24-V5: both READMEs say what the daily reader keeps, with the code's figures (${names} names, ${mins} minutes, 1 minute after a failure; a 21st name drops the oldest; no bound across instances), that each request waits at most ${limit} s a host and the ticket and SEND at most ${secs} s, and neither says the old bound (${gone})`,
    !!c && wait !== "" && uses && keeps(main) && keeps(sup) && waits(main) && waits(sup) && gone === 0, { c: c?.slice(1), wait, uses, main: [keeps(main), waits(main)], sup: [keeps(sup), waits(sup)], gone });
  ck("and that the minute reader keeps nothing between runs and is called by nothing yet, as its file says", /The minute reader keeps nothing between runs: what it read is in the table/.test(main) && /It keeps nothing between runs: what it read is in the\s?table/.test(sup) && /The minute reader keeps nothing between runs: what it read is in the table\./.test(code.replace(/\n\/\/ /g, " ")) && /Nothing calls it yet/.test(main) && /is called by no route and no job yet/.test(sup));
  // P-2.4b's check (check/P24b vs, [2]): the table's owner who disables a trigger removed rows, and a superuser who set
  // the prune's setting by hand removed rows over 30 days old. The READMEs said a bar inside 30 days could not be
  // removed even by the database's owner, that a TRUNCATE was refused to the owner too, and that a row is removed only
  // by the prune: false. They now say what sim/sql/pf-bars-1m.test.cjs measures, the two exceptions included
  const sql = readText(new URL("./sql/pf-bars-1m.test.cjs", import.meta.url), "utf8");
  const measured = /alter table \$\{T\} disable trigger pf_bars_1m_guard/.test(sql) && /alter table \$\{D\} disable trigger pf_bars_daily_whole/.test(sql) && /the superuser who sets the prune's own setting by hand removes a bar over 30 days old/.test(sql) && /update \$\{T\} set v = 5`\), await refused\(d2, `truncate \$\{T\}/.test(sql);
  const falseSaid = [main, sup].flatMap((t) => ["even by the database's owner", "to the database's owner too", "removed only by the nightly prune", "removed only inside the prune", "a row is never changed, and it is removed", "A row is never changed; it is removed", "a minute is stored once and never changed"].filter((p) => t.includes(p)));
  const plain = (t: string) => /A plain UPDATE, DELETE or TRUNCATE of the table is refused to the API's roles, to a superuser and to the table's owner, and so is a TRUNCATE of `pf_bars_daily` from this file on/.test(t)
    && /The walls do not stop the table's owner, who can disable a trigger and then remove rows or truncate either bars table, as on any table, nor a superuser who sets the prune's own setting by hand, who can then remove the rows over 30 days old/.test(t);
  const tested = /a plain UPDATE, DELETE or TRUNCATE of the table refused to a superuser and to the role that applied the files, the tables' owner, and a TRUNCATE of the daily bars' too; a bar inside 30 days refused even with the prune's own setting set by hand; and what the walls do not stop, measured too: the tables' owner who disables a trigger removes rows and truncates the daily bars, and a superuser who sets that setting by hand removes the rows over 30 days old/.test(main);
  ck(`P-2.4b: the READMEs say who cannot remove a one-minute bar and who can, as the SQL check measures it (${measured}); none says the owner cannot (${JSON.stringify(falseSaid)})`,
    measured && falseSaid.length === 0 && plain(main) && plain(sup) && tested, { measured, falseSaid, main: plain(main), sup: plain(sup), tested });
}

console.log("\n[AZ] L-3b (30 Nov 2026): what the README says KEY DATA's Daily limits line does to NEWS on a computer, held to the page checks' measurements (the ledger's L3b-T1; the second re-check's R2-B1)");
{
  // The paragraph said "moves NEWS down 30 to 35 px" and named 1,920 x 1,080 with text XL, where the row moves NEWS 47.45
  // px, and said NEWS's first headline at 1,440 x 900 with text M is whole on the live site, which holds as installed
  // only. These are measurements of a browser, not figures of the code, so they are written here as the page checks
  // took them (7203.T at 10:50 JST, the head with and without the line; 6758.T and 7182.T alike): the move, NEWS's
  // head and first headline whole in the first view without the line and with it, and whole KEY DATA rows in view
  // without and with it, as installed (i) and with GitHub's letter placement (g). Sources: the L-3b second re-check's
  // news.cjs (re2/out/news-inst.txt, news-gh.txt) for the move, the head and the headline; whole rows from the first
  // re-check's m1 (re/out/m1-installed.txt, m1-github.txt) and, at 1,440 x 900, the page check (verify-pages.md, R-3).
  type W = [boolean, boolean];
  const M: { view: string; moved: number; head: { i: W; g: W }; first: { i: W; g: W }; rows: { i: [number, number]; g: [number, number] } }[] = [
    { view: "1,366 x 768 with text S", moved: 30.23, head: { i: [true, true], g: [true, true] }, first: { i: [true, false], g: [true, false] }, rows: { i: [27, 28], g: [27, 28] } },
    { view: "1,280 x 720", moved: 31.99, head: { i: [true, false], g: [true, false] }, first: { i: [false, false], g: [false, false] }, rows: { i: [24, 25], g: [25, 26] } },
    { view: "1,440 x 900", moved: 34.02, head: { i: [true, true], g: [true, true] }, first: { i: [true, true], g: [true, true] }, rows: { i: [22, 23], g: [22, 23] } },
    { view: "1,440 x 900 with text M", moved: 35.44, head: { i: [true, true], g: [true, true] }, first: { i: [true, false], g: [false, false] }, rows: { i: [22, 23], g: [22, 23] } },
    { view: "1,920 x 1,080 with text XL", moved: 47.45, head: { i: [true, false], g: [true, false] }, first: { i: [false, false], g: [false, false] }, rows: { i: [24, 25], g: [25, 26] } },
  ];
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const at = flat.indexOf("In the scrolling layout on a computer the row moves NEWS down"), para = at < 0 ? "" : flat.slice(at, flat.indexOf("That is the owner's card (R-3, L3b-T1)", at));
  const range = /moves NEWS down (\d+) to (\d+) px at the (\w+) sizes measured \(([^)]*), the same in both letter placements\)/.exec(para);
  const said = range ? range[4].split(", ").map((s) => /^(\d+\.\d\d) at (.+)$/.exec(s)).map((m) => (m ? [Number(m[1]), m[2]] as [number, string] : [NaN, ""] as [number, string])) : [];
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven"], lo = Math.min(...M.map((m) => m.moved)), hi = Math.max(...M.map((m) => m.moved));
  const figures = !!range && Number(range[1]) === Math.floor(lo) && Number(range[2]) === Math.ceil(hi) && words.indexOf(range[3]) === M.length
    && said.length === M.length && said.every(([px, view], k) => M[k].view === view && M[k].moved === px);
  const leaves = (w: W) => w[0] && !w[1];
  const head = M.filter((m) => leaves(m.head.i) && leaves(m.head.g)).map((m) => m.view), headElse = M.filter((m) => leaves(m.head.i) !== leaves(m.head.g));
  const firstBoth = M.filter((m) => leaves(m.first.i) && leaves(m.first.g)).map((m) => m.view), firstInst = M.filter((m) => leaves(m.first.i) && !m.first.g[0]).map((m) => m.view);
  const firstElse = M.filter((m) => leaves(m.first.g) && !leaves(m.first.i));
  const named = [...head, ...firstBoth, ...firstInst], oneMore = M.filter((m) => named.includes(m.view)).every((m) => m.rows.i[1] === m.rows.i[0] + 1 && m.rows.g[1] === m.rows.g[0] + 1);
  const views = head.length === 2 && firstBoth.length === 1 && firstInst.length === 1 && headElse.length === 0 && firstElse.length === 0
    && para.includes(`: at ${head[0]} its panel head leaves the first view, and so does it at ${head[1]}; at ${firstBoth[0]} its first headline, whole on the live site, does, and so does it at ${firstInst[0]} as installed (with GitHub's letter placement that headline is not whole on the live site either); each of these views shows one more KEY DATA row whole.`);
  ck(`L3b-T1: the README's paragraph says the row moves NEWS down ${range ? `${range[1]} to ${range[2]}` : "–"} px at the ${M.length} sizes measured, each with its figure (measured ${lo} to ${hi}), names the views where NEWS's head leaves the first view (${head.join("; ")}), where its first headline, whole on the live site, does (${firstBoth.join("; ")}; as installed only: ${firstInst.join("; ")}), and that each of them shows one more KEY DATA row whole (${oneMore})`,
    figures && views && oneMore, { range: range?.slice(1, 4), said, head, firstBoth, firstInst, oneMore, para: para.slice(0, 160) });
}

console.log("\n[BA] L-3c (30 Nov 2026): what the README and Help say of WATCHLIST's LIMIT UP / LIMIT DOWN chip, held to the code and to the page check's sizes");
{
  // The chip came back to WATCHLIST in slice L-3c after R-2 of L-3 (a row a line taller at 1,280 x 720, text L and XL).
  // Where it shows depends on the room a row leaves it, a measurement of a browser: the README names the sizes where
  // e2e/limit-chip.cjs [6] requires it to show (its `shownAt`), the sizes where it does not, and the room measured there
  // as installed (the engineer's m3 of L-3c: 19.2 px left on the symbol's line for a chip of 84.1 at 1,280 x 720 with text
  // XL; 14.5 for 73.1 with text L, where GitHub's letter placement puts the name on two lines and the chip shows). The
  // code: RowLimit's three forms, the one-screen layout's line the only place where the name gives way, the classic phone
  // layout without it; Help says the same, and no longer that the chip is nowhere on WATCHLIST.
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " "), suite = readText(new URL("../web/e2e/limit-chip.cjs", import.meta.url), "utf8");
  const chip = readText(new URL("../web/src/components/LimitChip.tsx", import.meta.url), "utf8"), wl = readText(new URL("../web/src/views/Watchlist.tsx", import.meta.url), "utf8"), wlp = readText(new URL("../web/src/views/WatchlistPhone.tsx", import.meta.url), "utf8");
  const css = readText(new URL("../web/src/styles/tokens.css", import.meta.url), "utf8"), help = readText(new URL("../web/src/components/Help.tsx", import.meta.url), "utf8").replace(/\s+/g, " ");
  const shownAt = (/const shownAt = new Set\(\[([^\]]*)\]\)/.exec(suite)?.[1] ?? "").split(",").map((x) => x.trim().replace(/^"|"$/g, "")).filter(Boolean);
  const at = flat.indexOf("On **WATCHLIST** (since L-3c"), para = at < 0 ? "" : flat.slice(at, flat.indexOf("KEY DATA's **Daily limits** line", at));
  const want = "In the local copy at 10:50 JST the chip shows on 7203.T's row at 1,440 x 900 at every text size, at 1,280 x 720 with text AUTO, S and M, at 1,179 x 540 and in the one-screen layout at 1,440 x 900, 1,280 x 720 and 1,179 x 540; at 1,280 x 720 with text XL the row has no room for it (19.2 px left on the symbol's line for a chip of 84.1, as installed), and so with text L where the name stands on one line (14.5 px for 73.1, as installed; with GitHub's letter placement the name already takes two lines there, and the chip shows on the second).";
  const sizes = JSON.stringify(shownAt) === JSON.stringify(["1440x900", "1280x720", "1179x540", "one-screen 1440x900", "one-screen 1280x720", "one-screen 1179x540"]);
  const forms = /form: "after" \| "line" \| "phone"/.test(chip) && /form="line"/.test(wl) && /form="after"/.test(wl) && /form="phone"/.test(wlp) && /useLimitChip\(\) && !usePhone\(\)/.test(wl);
  const ellipsis = /\.wl1>\.lnk\{[^}]*text-overflow:ellipsis/.test(css) && !/\.wl-at[^{]*\{[^}]*ellipsis/.test(css) && /table\.wlT td\.nm\.lim1>\.wl1\{/.test(css);
  const words = para.includes(want) && para.includes("the name never gives way there") && para.includes("the name giving way with an ellipsis and the symbol whole (the owner's answer of 24 Nov 2026)") && !para.includes("as in MOVERS") && para.includes("The classic phone layout draws none.") && para.includes("measured in at 390 and 320 px wide, in a browser's tab and in the frame");
  const helpOk = help.includes("On WATCHLIST it stands after the name's symbol on a computer, in the scrolling layout where the row has room for it beside the whole name, and in the one-screen layout on the name's line, the name shortened with an ellipsis") && help.includes("The classic layout on a phone shows no chip.") && !/not yet in the one-screen one/.test(help);
  ck(`L-3c: the README's WATCHLIST paragraph names where the page check requires the chip (${shownAt.join("; ")}) and where it has no room, as measured, says the name gives way in the one-screen layout only and the classic phone layout draws none (${words}); the code has RowLimit's three forms (${forms}) and the ellipsis on the one-screen line alone (${ellipsis}); Help says the same (${helpOk})`,
    sizes && words && forms && ellipsis && helpOk, { shownAt, words, forms, ellipsis, helpOk, para: para.slice(0, 200) });
  // The page verifier's L3c-B1 and its words finding: under the price the phone's line leaves the chip 21.3 px, short of
  // the 44 a phone's tap needs, so the chip there takes no tap of its own (a tap on it opens the stock page, whose chip
  // has the card); and its short form is ▲ LIMIT or ▼ LIMIT by its side, never ▲ LIMIT alone. The README, Help, the
  // suite's description of itself, RowLimit and the style sheet say and do the same.
  const rowAt = chip.indexOf("export function RowLimit"), row = rowAt < 0 ? "" : chip.slice(rowAt);
  const noTap = row !== "" && !/\btap=/.test(row) && !/\.mp-lim>\.badge\.lim\.tap/.test(css);
  const phoneWords = para.includes("the short form, ▲ LIMIT or ▼ LIMIT, stands under the price") && para.includes("It takes no tap of its own") && !/a tap on it opens its card/.test(para)
    && flat.includes("the short form under the price inside the line's height, no tap of its own: a tap on it and one on the price open the stock page, its head with the chip")
    && help.includes("as ▲ LIMIT or ▼ LIMIT, with no tap of its own: a tap on it, as anywhere on the row, opens the stock page, whose chip has the card") && !/as ▲ LIMIT\./.test(help) && !/tap it on a phone\)/.test(help);
  ck(`L-3c (L3c-B1 and the words finding): WATCHLIST's phone chip takes no tap of its own in the code and the style sheet (${noTap}); the README, its list of the checks and Help say so, and name both forms, ▲ LIMIT or ▼ LIMIT (${phoneWords})`, noTap && phoneWords, { noTap, phoneWords });
}

console.log("\n[BM] L-4 (1 Dec 2026): what the README and Help say of EQUITIES' LIMIT UP / LIMIT DOWN chip, held to the code and to the page check's sizes");
{
  // EQUITIES draws the chip of `index_stats`'s rows (slice L-4), each where it fits (components/LimitChip.tsx RowLimit):
  // MOVERS and the sector drawer on a line over the name, only beside the whole name (the PM's B-1 of L-4: the owner
  // allowed the ellipsis on one-screen WATCHLIST only), the measure taking the page's zoom for the cell's paddings (the
  // page verifier's L4-P1); SCREENER's Last cell beside the price
  // (no room at any size e2e/limit-chip.cjs [7] checks, as installed); the filters where the filter line keeps its height;
  // the hover card from the server's `asset` answer; the phone's lines under the price's figures, and the phone's SCREENER
  // its "Limit" pick (the PM's F1-1 of L-4), only where it adds no line to the picks with any choice (L-4 fix 3: GitHub's
  // test-2 of PR #85, at 320 px in the page's own faces); the classic phone
  // layout none. The README names where the page check requires MOVERS' chip (its `mvShownAt`), says the Last cell's
  // room as measured and where the filters and the phone's pick are not shown; Help says where it stands.
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " "), suite = readText(new URL("../web/e2e/limit-chip.cjs", import.meta.url), "utf8");
  const chip = readText(new URL("../web/src/components/LimitChip.tsx", import.meta.url), "utf8"), eq = readText(new URL("../web/src/views/Equities.tsx", import.meta.url), "utf8"), eqp = readText(new URL("../web/src/views/EquitiesPhone.tsx", import.meta.url), "utf8");
  const css = readText(new URL("../web/src/styles/tokens.css", import.meta.url), "utf8"), pick = readText(new URL("../web/src/components/Pick.tsx", import.meta.url), "utf8");
  const drawer = readText(new URL("../web/src/components/SectorDrawer.tsx", import.meta.url), "utf8"), card = readText(new URL("../web/src/components/CompanyCard.tsx", import.meta.url), "utf8"), api = readText(new URL("../supabase/functions/api/index.ts", import.meta.url), "utf8");
  const help = readText(new URL("../web/src/components/Help.tsx", import.meta.url), "utf8").replace(/\s+/g, " "), sup = readText(new URL("../supabase/README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const mvShownAt = (/const mvShownAt = new Set\(\[([^\]]*)\]\)/.exec(suite)?.[1] ?? "").split(",").map((x) => x.trim().replace(/^"|"$/g, "")).filter(Boolean);
  const at = flat.indexOf("On **EQUITIES** (since L-4"), para = at < 0 ? "" : flat.slice(at, flat.indexOf("KEY DATA's **Daily limits** line", at));
  const sizes = mvShownAt.length === 15 && ["1440x900 XL", "1280x720 XL", "1179x540", "one-screen 1179x540"].every((x) => mvShownAt.includes(x));
  const words = para.includes("shows on 7203.T's MOVERS row at every size checked: 1,440 x 900 and 1,280 x 720 at every text size, 1,179 x 540 and the one-screen layout")
    && para.includes("only where the whole name has room beside the chip") && !para.includes("first seven letters") && para.includes("in the local copy it has none at any size checked (5.1 to 23.5 px beside 7203.T's price, as installed, for a chip of 55 to 84)")
    && para.includes("at 1,440 x 900 with text XL (in either layout) and at 1,366 x 768 and 1,280 x 720 with text L and XL they would take it onto one more line, and are not shown there")
    && para.includes("In the phone layout SCREENER has the same filter as one more pick, **Limit** (Any, Up, Down), shown only where it adds no line to the picks whichever choice is made")
    && para.includes("where that line has room for the pick as wide as with Down, its widest choice") && para.includes("where the pick has no room it is not shown (no box and no space) and filters nothing")
    && para.includes("In the local copy it shows at 430 and 390 px and not at 320") && para.includes("with the picks' letters forced wide it goes at every width checked") && !para.includes("onto a third line while it is chosen") && para.includes("The classic phone layout draws none.") && para.includes("hangs 1 px under the price's figures") && para.includes("in the local copy at 430 and 390 px, not at 320")
    && para.includes("always on the price's own line: where that line has no room for it the card widens by what it needs") && para.includes("is never taller for it") && !para.includes("one line taller");
  const code = /form: "after" \| "line" \| "phone" \| "num"/.test(chip) && /z = cell\.offsetWidth > 0 \? q\.width \/ cell\.offsetWidth : 1/.test(chip) && /left = q\.left \+ z \* \(/.test(chip) && /right = q\.right - z \* \(/.test(chip)
    && /rg\.selectNodeContents\(nm\)/.test(chip) && !/Math\.min\(7,/.test(chip) && /id="mp-lim-pick"/.test(eqp) && /r\.lim\?\.side === side/.test(eqp) && /form="line" name=\{r\.name\}/.test(eq) && /form="num"/.test(eq) && /form="phone"/.test(eqp) && /form="line"/.test(drawer) && /return on && !phone;/.test(eq)
    && /useFitsLine\(bar, jpLim\)/.test(eq) && /limOn && d\.lim && <> <LimitChip/.test(card) && /lim-nw/.test(card) && /const W = 300 \+ grow, H = 330;/.test(card) && /limitFactsFor\(symbol\)/.test(api) && /\.\.\.\(lim \? \{ lim \} : \{\}\) \};/.test(api);
  // the phone's pick: measured as the computer's filters are, with its widest choice, hidden by the style sheet where it
  // does not fit and then filtering nothing; the page check holds it in the page's faces and with the letters forced wide
  const pickOk = /useFitsLine\(picks, jpLim, \{ wide: true, dep: /.test(eqp) && /side = jpLim && fits !== false \? limSide : ""/.test(eqp) && /options=\{LIM_PICKS\} widest /.test(eqp)
    && /data-wide=\{widest \?/.test(pick) && /\.mp-picks\.lim-no>#mp-lim-pick\{display:none\}/.test(css) && /\.lim-wide \.val\[data-wide\]::after\{content:attr\(data-wide\)/.test(css)
    && /addEventListener\?\.\("loadingdone", later\)/.test(chip) && /if \(wide\) el\.classList\.add\("lim-wide"\)/.test(chip)
    && /\[7g2\] the picks' letters forced wide/.test(suite) && /\["the Home Screen frame, 320x568"/.test(suite) && /\["320x640", P320, false, false\]/.test(suite);
  const helpOk = help.includes("On EQUITIES it stands at the end of the name in MOVERS and in a sector's list, where the whole name has room beside it") && !help.includes("in a sector's list, the name shortened") && help.includes("in the layout made for phones its pick Limit (Any, Up, Down) does the same, where the picks have room for it without one more line") && help.includes("in SCREENER's Last cell where the cell has room for it beside the price") && help.includes("in the layout made for phones it stands under the price of the movers' and the screener's lines as ▲ LIMIT or ▼ LIMIT, with no tap of its own");
  const supOk = sup.includes("since L-4 `asset` (the hover card's answer) sends the same `lim` for its own quote") && sup.includes("since L-4, `index_stats`'s (EQUITIES' MOVERS, SCREENER, its filters and the sector drawer)") && !/and ignores `index_stats`'s/.test(sup);
  ck(`L-4: the README's EQUITIES paragraph names where the page check requires MOVERS' chip (${mvShownAt.length} sizes: ${sizes}), the Last cell's room as measured and where the filters and the phone's Limit pick are not shown (${words}); the code draws MOVERS, the drawer, SCREENER, the phone's lines and the hover card by RowLimit's forms, none in the classic layout, and the server's asset route sends \`lim\` (${code}); the phone's Limit pick only where it fits with its widest choice, measured again when faces load, and the page check holds it with the letters forced wide (${pickOk}); Help (${helpOk}) and supabase/README.md (${supOk}) say the same`,
    sizes && words && code && pickOk && helpOk && supOk, { mvShownAt, words, code, pickOk, helpOk, supOk, para: para.slice(0, 200) });
}

console.log("\n[BG] P-2.5 S1 (30 Nov 2026) and the engine hold (1 Dec 2026): what the READMEs say of where fills are kept, of who may book them, and of the engine's file held out, held to the migrations and to the SQL check that measures them");
{
  const flatOf = (f: string) => readText(new URL(f, import.meta.url), "utf8").replace(/\s+/g, " ");
  const main = flatOf("../README.md"), sup = flatOf("../supabase/README.md");
  const mig = (f: string) => { try { return readText(new URL(`../supabase/migrations/${f}`, import.meta.url), "utf8"); } catch { return ""; } };
  const runs = (sql: string) => sql.replace(/^\s*--.*$/gm, "");
  const fillSql = mig("20261201000001_pf_fill_log.sql"), heldSql = runs(mig("20261201000002_pf_fill_book_held.sql")), fillTest = readText(new URL("./sql/pf-fills.test.cjs", import.meta.url), "utf8");
  // what calls the store file's fills part: nothing yet (the routes read fills from R1)
  const fnDir = new URL("../supabase/functions/", import.meta.url), callers: string[] = [];
  const walk = (u: URL, rel: string) => { for (const f of readDir(u, { withFileTypes: true })) { const at = new URL(f.name + (f.isDirectory() ? "/" : ""), u); if (f.isDirectory()) walk(at, `${rel}${f.name}/`); else if (/\.ts$/.test(f.name) && `${rel}${f.name}` !== "_shared/pfstore.ts" && /\bsqlFills\b/.test(readText(at, "utf8"))) callers.push(`${rel}${f.name}`); } };
  walk(fnDir, "");
  const fns = [...["pf_fill_list", "pf_fill_sums"].filter((f) => new RegExp(`create or replace function ${f}\\(p_account text`).test(fillSql)), ...(/create or replace function pf_fill_book\(p_run uuid, p_id uuid, p_fills jsonb\)/.test(fillSql) ? ["pf_fill_book"] : [])];
  const counted = /before\.tables === 10 && before\.functions === 23/.test(fillTest) && /t\.tables === before\.tables \+ 1/.test(fillTest) && /t\.functions === before\.functions \+ 3/.test(fillTest) && /t\.policies === t\.tables/.test(fillTest);
  const guard = /create trigger pf_fill_log_guard before update or delete on pf_fill_log for each row execute function pf_guard_append\(\)/.test(fillSql) && /create trigger pf_fill_log_whole before truncate on pf_fill_log for each statement execute function pf_guard_append\(\)/.test(fillSql)
    && /alter table \$\{T\} disable trigger pf_fill_log_guard; delete from \$\{T\}/.test(fillTest) && /the tables' owner is refused an update, a delete and a TRUNCATE by the guard/.test(fillTest);
  // the held file, and what the SQL check measures of it: the hole on the fills' file alone (one fill, one event), then the server's role refused
  const held = /if owner <> me then execute format\('set local role %I', owner\); end if;\s+revoke execute on function pf_fill_book\(uuid, uuid, jsonb\) from service_role;\s+if owner <> me then execute format\('set local role %I', me\); end if;/.test(heldSql)
    && /rolname in \('anon', 'authenticated', 'service_role'\) and has_function_privilege\(r\.oid, 'pf_fill_book\(uuid, uuid, jsonb\)', 'execute'\)\) then\s+raise exception/.test(heldSql);
  const measured = /hole === "booked 1" && holeFills === 1 && holeEvents === 1/.test(fillTest) && /hole2 === "booked 1" && had === 1 && \/permission denied for function pf_fill_book\/\.test\(hole2after\) && svcExec === false/.test(fillTest)
    && /\[\["pf_fill_book", false\], \["pf_fill_list", true\], \["pf_fill_sums", true\]\]/.test(fillTest) && /\/permission denied for function pf_fill_book\/\.test\(hj\)/.test(fillTest) && /const bookAs = /.test(fillTest)
    && /\/permission denied for function pf_fill_book\/\.test\(bare \?\? ""\) && ni === true && given === true && taken === false/.test(fillTest);
  const gone = !existsSync(new URL("../supabase/migrations/20261201000002_pf_engine.sql", import.meta.url)) && !existsSync(new URL("./sql/pf-engine.test.cjs", import.meta.url));
  const said = [
    "`pf_selftest` counts them without a change: one table and three functions more than before the file, with a policy on each table where the second wall is in force",
    "An UPDATE, a DELETE or a TRUNCATE of the table is refused by the store's own guard, to a superuser and to the table's owner too", "The walls do not stop the table's owner, who can disable the guard and then remove rows, as on any table",
    "so no fill carries a mark that costs were not built", "`_shared/pfstore.ts` is the one file that names the two reads, and nothing calls them yet; no file of the server, the jobs or the workflows names `pf_fill_book`",
    "it is the engine's: it takes the engine's run and the book's id and books only where the table `pf_engine_beat` holds a fresh claim of that run; it finds the book's account from the book only where it can read the book: where the second wall is in force, only where the session has set that account itself, since the engine's read policy was to come with the engine's file; no role of the API may call it since the next file",
    "the server's role may call these two and nobody else",
    "stopped at the deploy of 1 Dec 2026 (deploy-server run 46543552484) on its own guard (\"pf_engine: an API role may read net.http_request_queue, where the run's token would wait; nothing of this file is applied\")",
    "a session of the server's role that ran its own SQL, made a temporary `pf_engine_beat` holding its run's hash and set the book's account booked a fill and its \"partly filled\" event",
    "The fills' file's head says that until the engine's file is applied `pf_fill_book` books nothing; that sentence of an applied file is wrong, and the file cannot be changed",
    "It was never applied, so its version is free and this file takes it", "This file takes the server's role's EXECUTE on `pf_fill_book`, as the function's owner",
    "so no role of the API may call it (that session is then refused", "and it stops whole if a role of the API can still call it",
    "After this file the database has the fills' table and no role of the API can book a fill into it until the engine returns; the SQL check holds that", "Not checked: whether any way into the hosted project gives a session that runs its own SQL as the server's role",
  ].filter((x) => !sup.includes(x));
  const mainSaid = ["an UPDATE, DELETE or TRUNCATE refused to a superuser and to the table's owner, and what the walls do not stop measured too: the owner who disables the guard removes rows",
    "on that file alone a session of the server's role that makes a temporary `pf_engine_beat` holding its run's hash and sets the book's account books a fill and its event",
    "after `20261201000002_pf_fill_book_held.sql` (applied twice) the server's role may not call `pf_fill_book`, that session is refused and nothing is written, while `pf_fill_list` and `pf_fill_sums` stay its",
    "and applies too for a role that may act as the functions' owner without holding its rights, where a bare revoke is refused",
    "the file stopped at the deploy of 1 Dec 2026 on its own guard, was never applied, and returns as a slice of its own; until then no role of the API can book a fill",
    "booked as the database's owner with the engine's claim stood in"].filter((x) => !main.includes(x));
  const stale = [/until that file is applied it books nothing/, /The fill engine's door/, /pf-engine\.test\.cjs/, /monitor_pf_wake/, /x-pf-run/, /only a run of the engine books/, /as the engine's door below says/, /pf_fill_book_shut/, /booking shut/, /deploy of 30 Nov 2026/, /finds the account from the book,/].filter((r) => r.test(sup) || r.test(main)).map(String);
  ck(`S1 and the engine hold: the READMEs' account of the fills' table is the migration's and its check's: its two reads take the account first and its booking the engine's run and the book's id (${fns.join(", ")}); the counts (one table and three functions more than before it) are the SQL check's; the guard refuses an UPDATE, a DELETE and a TRUNCATE and its owner can disable it, both measured; no column or line writes a mark "costs were not built"; nothing calls the store file's fills part (${callers.join(", ") || "none"}); the held file takes the server's role's EXECUTE on pf_fill_book as its owner and stops if a role of the API can still call it (${held}), and the hole before it and the refusal after it are measured (${measured}); the engine's file and its check are out of the repository (${gone}); not said: ${JSON.stringify([...said, ...mainSaid])}; older words left: ${JSON.stringify(stale)}`,
    fns.length === 3 && counted && guard && !/costs were not built/.test(runs(fillSql)) && callers.length === 0 && held && measured && gone && said.length === 0 && mainSaid.length === 0 && stale.length === 0, { fns, counted, guard, callers, held, measured, gone, said, mainSaid, stale });
}

console.log("\n[IX] IDX-1a-1 (30 Nov 2026): what the READMEs say of Yahoo's 429s in the list jobs' lines, of stats-topix's public log and of index_stats' `members` is what the code writes");
{
  const flat = (t: string) => t.replace(/\s+/g, " ");
  const main = flat(readText(new URL("../README.md", import.meta.url), "utf8")), sup = flat(readText(new URL("../supabase/README.md", import.meta.url), "utf8"));
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const yahoo = src("supabase/functions/_shared/yahoo.ts"), istats = src("supabase/functions/_shared/istats.ts"), daily = src("supabase/functions/daily/index.ts"), deno = src("jobs/stats_deno.ts"), relay = src("jobs/relay_deno.ts");
  const members = src("supabase/functions/_shared/members.ts"), api = src("supabase/functions/api/index.ts");
  const para = main.slice(main.indexOf("**Yahoo's 429s in the list jobs' lines**"), main.indexOf("### When a closed market opens"));
  // the words the README quotes, made by the code's own templates (yahoo.ts tallyTail and tallyFailure, as istats and daily call them)
  const tailTpl = /export const tallyTail = \(t: Tally\): string => `, Yahoo 429s \$\{t\.n429\}`;/.test(yahoo), failTpl = /new Error\(`\$\{what\}: Yahoo answered 429 \(\$\{t\.n429\}\)`\)/.test(yahoo);
  const quotesNote = /tallyFailure\("quotes", t, e\)/.test(istats), keeps = /: e instanceof Error \? e : new Error\(String\(e\)\);/.test(yahoo);
  // the jobs it names: the server's daily frame logs `daily:<job>`, stats_deno `stats-actions:` and `mflow-actions:`, the relay `relay:<job>:<list>`
  const named = ["`daily:stats`", "`daily:flow`", "`daily:mflow`", "`daily:sectors`", "`stats-actions:*`", "`mflow-actions:*`"].filter((j) => !para.includes(j));
  const jobs = /case "sectors": detail = await sectorsJob\(/.test(daily) && /case "stats": [^\n]*computeIndexStats\(idx\)/.test(daily) && /case "mflow": [^\n]*computeMoneyFlow\(idx\)/.test(daily) && /case "flow": [^\n]*refreshQuotes\(idx\)/.test(daily) && /logRun\(`daily:\$\{job\}`, true, detail, t0\)/.test(daily)
    && /let job = `stats-actions:\$\{idx\}`;[\s\S]*await logRun\(job, true, detail, t0\);[\s\S]*job = `mflow-actions:\$\{idx\}`;[\s\S]*await logRun\(job, true, d2, t0\);/.test(deno) && /computeIndexStats\(j\.idx as IndexId\) : await refreshQuotes\(j\.idx as IndexId\)/.test(relay);
  const said = para.includes('ends with the count, ", Yahoo 429s 0"') && para.includes('in fixed words in place of the error, "quotes: Yahoo answered 429 (1)"') && para.includes("any other failure keeps its own error, as before")
    && para.includes('a list that fails prints "‹list›: failed", and the message goes to `job_runs`, which the public key cannot read');
  const prints = /console\.error\(`\$\{idx\}: failed`\);/.test(deno) && /logRun\(job, false, msg, t0\);/.test(deno);
  ck(`README: the list jobs' 429 count, the failure note and stats-topix's log are as the code writes them (templates ${tailTpl && failTpl}, quotes' note ${quotesNote}, other failures kept ${keeps}; jobs named and run so: ${named.length ? `missing ${named.join(", ")}` : "all"} ${jobs}; stats_deno ${prints})`,
    para.length > 0 && said && tailTpl && failTpl && quotesNote && keeps && named.length === 0 && jobs && prints, { para: para.slice(0, 120) });
  // supabase/README.md: the new field and the alert scan's note
  const field = sup.includes("the answer carries a new field, `members: { n, asOf }`, the number of rows `constituents` keeps for the list and the newest `as_of` among them")
    && sup.includes("or null where the list has no rows or either read fails") && sup.includes('a flow run whose alert scan fails is noted ", alerts failed" without the error\'s own message');
  const code = /export interface Members \{ n: number; asOf: string \| null \}/.test(members) && /select\("symbol", \{ count: "exact", head: true \}\)\.eq\("idx", idx\)/.test(members) && /select\("as_of"\)\.eq\("idx", idx\)\.order\("as_of", \{ ascending: false \}\)\.limit\(1\)/.test(members)
    && /c\.count <= 0\) return null;/.test(members) && /shorts, rows, members \};/.test(api) && /alertNote = ", alerts failed";/.test(istats);
  ck(`supabase/README.md: index_stats' \`members\` and the alert scan's note are as the code sends and writes them (words ${field}, code ${code})`, field && code);
  // the two verifiers of 30 Nov (19:10-19:40 UTC): four sentences that were false in a case each measured
  // (1) fixed words only where a Yahoo read fails: every tallyFailure wraps a spark, quotes or profiles read, and any
  // other throw (breadth_history's write, for one) reaches the daily frame, which logs the error's own message
  const calls = (s: string) => (s.match(/tallyFailure\(/g) ?? []).length, wraps = (s: string) => (s.match(/\b(?:spark|quotes|profiles)\([^;\n]*?\)\.catch\(\(e\) => \{ throw tallyFailure\("(?:spark|quotes|profiles)", t, e\); \}\)/g) ?? []).length;
  const onlyReads = calls(istats) === 2 && wraps(istats) === 2 && calls(daily) === 1 && wraps(daily) === 1 && /const msg = e instanceof Error \? e\.message : String\(e\);\s*await logRun\(`daily:\$\{job\}`, false, msg, t0\);/.test(daily);
  const readSaid = para.includes('A run that fails on a Yahoo read after Yahoo answered 429 in that run says so in fixed words in place of the error') && !para.includes("A run that fails after Yahoo answered 429");
  ck(`README: fixed words only where a Yahoo read fails after a 429; a run that meets a 429 and then fails otherwise keeps its own error (words ${readSaid}, code ${onlyReads}: tallyFailure calls ${calls(istats)}+${calls(daily)}, on a read ${wraps(istats)}+${wraps(daily)})`, readSaid && onlyReads);
  // (2) a run that stands down while the relay writes prices returns before the job: no Yahoo request, no count
  const relayShared = src("supabase/functions/_shared/relay.ts");
  const stands = /detail = `stood down: prices are coming through GitHub \(run \$\{relay\.run \?\? "\?"\}\); this job runs there`;\s*await logRun\(`daily:\$\{job\}`, true, detail, t0\);\s*return /.test(daily)
    && /export const RELAY_JOBS: readonly RelayJob\[\] = \["flow", "mflow", "stats", "history"\];/.test(relayShared);
  const standSaid = para.includes('A run of `daily:stats`, `daily:flow` or `daily:mflow` that stands down while the relay writes prices asks Yahoo nothing, and its detail ("stood down: …") carries no count')
    && sup.includes("bar a run that stands down while the relay writes prices, which asks Yahoo nothing");
  ck(`READMEs: a run that stands down while the relay writes carries no count (words ${standSaid}, code ${stands})`, standSaid && stands);
  // (3) `n` is the rows held: the constituents job deletes the names that left only after its read and write went
  // through; a failed read or write leaves the rows from before (the catch notes "ERR" and deletes nothing)
  const keepsOld = /\.from\("constituents"\)\.upsert\(part, \{ onConflict: "idx,symbol" \}\); if \(error\) throw new Error\(error\.message\); \}[\s\S]{0,700}?if \(gone\.length\) await db\.from\("constituents"\)\.delete\(\)\.eq\("idx", name\)\.in\("symbol", gone\);[\s\S]{0,400}?\} catch \(e\) \{\s*(?:if \(name !== "TWSE"\) \{ )?parts\.push\(`\$\{name\} ERR/.test(daily);
  const nSaid = !sup.includes("so `n` is today's list") && !members.includes("the count is today's list")
    && sup.includes("on a day the list's read or write fails, the rows from before stay (a write that stops part way leaves the rows it wrote beside them). So `n` counts the rows held, which need not be today's list, and `asOf` is the newest date among them");
  ck(`supabase/README.md: \`members.n\` is the rows held, not today's list on a day the list's read fails (words ${nSaid}, code ${keepsOld})`, nSaid && keepsOld);
  // (4) job_runs: the public key reads none of it (row-level security, no policy in any migration), and the live check
  // prints none of its messages in its public log on GitHub (LIVECHECK-LOG, 30 Nov 2026): the detail through `plain`, an
  // allow-list, and "(message in job_runs)" where a message stood; only the walls' look prints the database's message
  const migs = (() => { try { return readdirSync(new URL("../supabase/migrations/", import.meta.url)).filter((f) => f.endsWith(".sql")).map((f) => src(`supabase/migrations/${f}`)); } catch { return [] as string[]; } })();
  const sealed = migs.length > 0 && /unnest\(array\[[^\]]*'job_runs'[^\]]*\]\) loop\s*execute format\('alter table %I enable row level security', t\);/.test(src("supabase/migrations/20261107000001_init.sql"))
    && !migs.some((m) => /\bpolicy\b[^;]*\bjob_runs\b|\bjob_runs\b[^;]*disable row level security/i.test(m));
  const lc = src("jobs/live_check.ts");
  const liveCheck = /day = rs\.filter\(\(r\) => now - Date\.parse\(r\.at\) < 86400e3\), bad = day\.filter\(\(r\) => !r\.ok\);/.test(lc) && /; last failure \$\{utc\(bad\[0\]\.at\)\}: \$\{plain\(bad\[0\]\.detail, job, bad\[0\]\.ok\)\}/.test(lc)
    && /\$\{plain\(r\.detail, r\.job, r\.ok\)\}/.test(lc) && /\$\{plain\(stood\[0\]\.detail, stood\[0\]\.job, stood\[0\]\.ok\)\}/.test(lc) && /plain\(r\.detail, "tick", r\.ok\)\.replace\(/.test(lc) && /gap = ` \(message in \$\{where\}\)`/.test(lc) && /last ok \$\{age\(r\.last_ok\)\} \(message in source_status\)`/.test(lc)
    && /const HIDDEN = "message not printed: this log is public";/.test(lc) && !/\.message\b/.test(lc) && !/\.(?:detail|last_error|answer) \?\? ""/.test(lc) && !/console\.error\(e\)/.test(lc)
    && /pf_selftest could not be run: \$\{r\.error\.message\}/.test(src("jobs/lib/pfwalls.ts")) && src("sim/logic.test.ts").includes("[BO] LIVECHECK-LOG")
    && /await hushed\(\(\) => instrumentPage\(/.test(lc) && /await hushed\(\(\) => feedFor\(/.test(lc) && /of the server code's reads failed \(\$\{HIDDEN\}\)/.test(lc);
  const pubSaid = !para.includes("which is not public") && !para.includes("prints the first 160 characters")
    && para.includes("The live check (`jobs/live_check.ts`) prints no such message in its public log on GitHub either (since 30 Nov 2026): of each job's last failure in the past 24 hours, the relay's lines, the server's last stand-down and the minute job's Sunday lines it prints the time, ok or FAILED, the counts and the fixed words the jobs' own code writes")
    && para.includes('and "(message in job_runs)" where a message stood; of a failing source, "(message in source_status)"; of GitHub\'s answers, the status; of an error in its own reads, at most a code or the error\'s kind, and of the server\'s own code that it runs (part `stock`), how many of its reads failed, each with "message not printed: this log is public". The walls\' look (part `pf`) prints the database\'s message when the look cannot be made, as before.');
  ck(`README: job_runs is closed to the public key, and the live check prints none of its messages publicly, only counts, times, ok/FAILED and the jobs' fixed words (words ${pubSaid}, closed ${sealed}, live check ${liveCheck})`, pubSaid && sealed && liveCheck);
  // (5) LC-N2: the workflow's own words on the part "token" say what it prints: GitHub's status, not its answer
  const lcw = src(".github/workflows/live-check.yml"), lcwSaid = !/prints GitHub's answer/.test(lcw) && lcw.includes("prints the HTTP status GitHub answered with, never its answer (this log is public)");
  const tokenPart = /GitHub answered \$\{[^}]*\} after/.test(lc) && /GitHub's answer is kept in the database; not printed: this log is public/.test(lc);
  ck(`live-check.yml: the part "token" prints GitHub's status, not its answer, as its comment says (words ${lcwSaid}, code ${tokenPart})`, lcwSaid && tokenPart);
}

console.log("\n[BB] ledger I1-F1 (30 Nov 2026): what README.md says of feed-relay's public log is what jobs/relay_deno.ts prints and writes");
{
  const main = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };
  const relay = src("jobs/relay_deno.ts"), tick = src("supabase/functions/_shared/tick.ts"), alerts = src("supabase/functions/_shared/alerts.ts");
  const para = main.slice(main.indexOf("**Yahoo's 429s in the list jobs' lines**"), main.indexOf("### When a closed market opens"));
  const said = para.includes('Nor does `feed-relay` (`jobs/relay_deno.ts`), the second path for prices: a minute that fails prints "failed", a constituent job that fails "‹job› ‹list› failed", the tick\'s note ", futures not read" or ", alerts failed", and a relay that gives up "gave up after eight failed minutes in a row", while `job_runs` keeps each message as before')
    && para.includes("a shift that cannot write its end, or a run its output, says so in fixed words and stops with exit code 1, as before") && para.includes('the alert scan\'s closing quotes print "alerts: closing quotes failed", on the server too')
    && para.includes("`sim/logic.test.ts` [IX], [BL] and [BO] and `sim/readme.test.ts` hold these sentences");
  // the words, as the code prints them; the messages, as it writes them to job_runs (logRun)
  const prints = /step = `failed: \$\{msg\(e\)\}`; said = "failed";/.test(relay) && /notes\.push\(`\$\{what\} failed: \$\{msg\(e\)\}`\); said\.push\(`\$\{what\} failed`\);/.test(relay) && /what = `\$\{j\.job\}\$\{j\.idx \? " " \+ j\.idx : ""\}`/.test(relay)
    && /outcome = `gave up after eight failed minutes in a row: \$\{msg\(e\)\}`; outSaid = "gave up after eight failed minutes in a row";/.test(relay) && /console\.log\(`\$\{now\.toISOString\(\)\.slice\(11, 19\)\} \$\{said \?\? step\}`\);/.test(relay) && /console\.log\(outSaid \?\? outcome\);/.test(relay)
    && /await logRun\(name, false, msg\(e\), t\);/.test(relay) && /await logRun\("relay", ok, step, t0\);/.test(relay) && /await logRun\("relay", !gaveUp, outcome, started\);/.test(relay) && /step = `\$\{head\}\$\{note\}\$\{jobs\.note\}; \$\{view\}`; said = `\$\{head\}\$\{tickSaid\}\$\{jobs\.said\}; \$\{view\}`;/.test(relay);
  const tickWords = /futSaid = ", futures not read";/.test(tick) && /said \+= ", alerts failed";/.test(tick) && /note \+= `, alerts failed: \$\{e instanceof Error \? e\.message : e\}`;/.test(tick);
  const stops = (relay.match(/Deno\.exit\(1\);/g) ?? []).length === 2 && /catch \{ console\.error\(`end of this shift \(\$\{SHIFT_MIN\} minutes\): the relay's end could not be written, so it stops here \(exit code 1\)`\); Deno\.exit\(1\); \}/.test(relay) && /catch \{ console\.error\("GITHUB_OUTPUT could not be written \(exit code 1\)"\); Deno\.exit\(1\); \}/.test(relay);
  const closing = /catch \{ console\.log\("alerts: closing quotes failed"\); \}/.test(alerts) && !/console\.[a-z]+\([^;]*(?:\.message|String\(e\))/.test(alerts);
  const quiet = [...relay.matchAll(/console\.(?:log|error|warn|info)\(([^;]*?)\);/g)].map((m) => m[1]).filter((p) => /\bmsg\(|\.message\b|String\(e\)|\$\{e\}/.test(p)).length === 0;
  ck(`README: feed-relay prints fixed words where an error has a message, keeps the message in job_runs, and stops with exit code 1 where it did (words ${said}, relay ${prints}, tick ${tickWords}, stops ${stops}, closing quotes ${closing}, no print of a message ${quiet})`, said && prints && tickWords && stops && closing && quiet, { para: para.slice(0, 80) });
}

console.log("\n[BC] P-2.5 F2 (30 Nov 2026): what the READMEs say of a session's one figure (PM A's A1 and A6), of who can remove a stored daily bar (the ledger's P24b-F1b) and of a slow read (P24b-N3)");
{
  const flatOf = (f: string) => readText(new URL(f, import.meta.url), "utf8").replace(/\s+/g, " ");
  const main = flatOf("../README.md"), sup = flatOf("../supabase/README.md");
  // A1's and A6's done-when: the sentences of before are gone from both
  const gone = ["not yet fixed once for a session", "is not fixed once yet", "a held name keeps the figures it was stored with", "a held name's days keep the figures", "A ticket that only looks at a name not held stores nothing", "after a split a stored name reads low by the ratio"];
  const left = [main, sup].flatMap((t, i) => gone.filter((p) => t.includes(p)).map((p) => `${i ? "supabase/README.md" : "README.md"}: ${p}`));
  ck(`neither README says what F2 makes false (${JSON.stringify(left)}); both say that a ticket that only looks at a name not held stores no bars, that the average is worked from the read for every name and the stored bars enter none, and README.md says how a session's one figure is fixed, kept and marked provisional before`,
    left.length === 0 && /A ticket that only looks at a name not held stores no bars/.test(main) && /A ticket that only looks at a name not held stores no bars/.test(sup) && /the stored daily bars enter none/.test(main) && /the stored bars enter none/.test(sup)
      && /an account's figure for a session is worked once, at that account's first read of the name made in that session that holds a daily bar dated that session/.test(main) && /never worked again for that account: every later line and order of the account in the session reads it, also where the source has since restated its figures/.test(main) && /marked in its record as provisional \(the line does not say "provisional" yet; a provisional figure carries no time\)/.test(main), left);
  // P24b-F1b: the older sentences on the daily bars said a bar is never changed or removed; P-2.4b measured that the
  // table's owner who disables a trigger removes rows (sim/sql/pf-bars-1m.test.cjs)
  const never = ["a bar is stored once and is never changed or removed", "A stored bar is never changed or removed", "a row is never changed or removed (a trigger of its own)"].filter((p) => main.includes(p) || sup.includes(p));
  ck(`P24b-F1b: no README says a stored daily bar is never changed or removed (${JSON.stringify(never)}); both say a plain change, removal or TRUNCATE is refused to every role, the owner's included, and that the table's owner who disables a trigger, or a superuser, can remove rows`,
    never.length === 0 && /A plain change, removal or TRUNCATE of a stored bar is refused to every role, the table's owner's included; the table's owner who disables a trigger, or a superuser, can remove rows/.test(main)
      && /a plain change, removal or TRUNCATE of a row is refused to every role, the table's owner's included \(a trigger of its own; the TRUNCATE from `20261130000002_pf_bars_1m\.sql` on\); the table's owner who disables a trigger, or a superuser, can remove rows/.test(sup), never);
  // P24b-N3: the ticket answers a slow read when its 4 seconds are up, and SEND's refusal is a failed read's, not the ticket's line
  const route = readText(new URL("../supabase/functions/_shared/pf/route.ts", import.meta.url), "utf8"), adtv = readText(new URL("../supabase/functions/_shared/pf/adtv.ts", import.meta.url), "utf8");
  const secs = Number(/^export const BARS_WAIT_MS = (\d+);$/m.exec(route)?.[1] ?? "0") / 1000;
  ck(`P24b-N3: README.md says the ticket answers a slow read when its ${secs} seconds are up (not "at once") and that SEND is refused as for a read that failed (not "in the same words": its words are noOrderWords', not the line's)`,
    !/answers at once with its print/.test(main) && !/SEND is refused in the same words/.test(main) && main.includes(`the ticket answers when its ${secs} seconds are up with its print and its size`) && /SEND is refused as for a read that failed/.test(main) && /its daily bars could not be read/.test(adtv) && /the name's daily bars could not be read\)/.test(adtv));
}

console.log("\n[BD] P-2.5 F3 (30 Nov 2026): what README.md and Help say of the ceiling on an order's size (PM A's A5), as P-2.5 gamma's two checks measured it");
{
  const flatOf = (f: string) => readText(new URL(f, import.meta.url), "utf8").replace(/\s+/g, " ");
  const main = flatOf("../README.md"), sup = flatOf("../supabase/README.md"), help = flatOf("../web/src/components/Help.tsx"), checks = flatOf("../supabase/functions/_shared/pf/checks.ts");
  // G1: a refused SEND stores the session's figure (volumeOf runs before the blocks; sim/logic.test.ts [BD] measures it)
  ck(`README.md does not say a refused SEND "places and stores nothing (no order, no bar)"; it says it places nothing and stores no order and no bar, the session's figure being stored as by any look`,
    !/places and stores nothing \(no order, no bar\)/.test(main) && /it places nothing and stores no order and no bar \(the session's figure is stored as by any look\)/.test(main));
  // B-1: the long limits bind a buy that leaves the position long, the short limits a short that leaves it short (A5, points 1 and 4)
  ck(`README.md says which limit binds by what the order leaves ("One name, long" where a buy leaves it long, "One name, short" where a short leaves it short), and that an order that brings the position nearer zero meets neither block`,
    !/"One name, long" \(a buy\)/.test(main) && /may not be above "One name, long" where a buy leaves it long, or "One name, short" where a short leaves it short/.test(main) && /A buy that leaves the position short or at zero, or a short that leaves it long or at zero, brings it nearer zero and meets neither block/.test(main) && /long = i\.side === "buy"/.test(checks) && /if \(long \? after <= 0 : after >= 0\) return out;/.test(checks));
  // G3: two SENDs at the same moment are checked one after the other (the database's own check)
  const mig = existsSync(new URL("../supabase/migrations/20261130000004_pf_order_within.sql", import.meta.url));
  ck(`README.md says two SENDs at the same moment are checked one after the other, by the database's own check (the file is there: ${mig}); supabase/README.md describes the file`,
    mig && /Two SENDs at the same moment \(two tickets\) are checked one after the other: the database places an order only while the book's working orders in the name are those it was checked against \(migration `20261130000004_pf_order_within\.sql`\)/.test(main) && /\*\*The ceiling held at the moment of placing\*\* \(`20261130000004_pf_order_within\.sql`/.test(sup) && /\*\*26 functions\*\* after this file/.test(sup));
  // G2: Help names the case in which the one-name check is not made (checks.ts: no value in the book's currency, no block)
  ck(`Help's Order ticket row names the case in which the One name limit is not checked, as README.md's "Not known" does and as checks.ts does it`,
    /Where the name's currency is not the book's and no USD\/JPY rate is held, the One name limit is not checked\./.test(help) && /where the name's currency is not the book's and no USD\/JPY rate is held, the one-name check is not made/.test(main) && /if \(one1 && value != null && i\.capital > 0\)/.test(checks));
}

console.log("\n[BE] P-2.5 gamma's second fix round (30 Nov 2026): what the READMEs and Help say of each account's own figure (PM A's A9, A11; the designer's D11) and of the ceiling's words (D7, D8, D9)");
{
  const flatOf = (f: string) => readText(new URL(f, import.meta.url), "utf8").replace(/\s+/g, " ");
  const main = flatOf("../README.md"), sup = flatOf("../supabase/README.md"), help = flatOf("../web/src/components/Help.tsx"), checks = flatOf("../supabase/functions/_shared/pf/checks.ts");
  const mig = flatOf("../supabase/migrations/20261130000003_pf_session_facts.sql"), ticket = flatOf("../web/src/components/pf/Ticket.tsx"), route = flatOf("../supabase/functions/_shared/pf/route.ts");
  const size = flatOf("../supabase/functions/_shared/pf/size.ts");
  // A9, point 3: "stores no bars" becomes "stores the account's own figure for the session"; no README says the figures are market data or one for every account
  const old = ["the session's one figure is stored for every name alike", "a session's one figure is fixed and stored for every name alike", "Market data only, for every name alike, held or not (A6), with no account", "at the first look in the session whoever makes it", "neither takes an account and none lists the names held. `_shared/pfstore.ts` is the one file that names them. A row is written once"].filter((x) => main.includes(x) || sup.includes(x));
  ck(`A9: both READMEs say a look stores the account's own figure for the session, each account's figure its own row that no answer of another account reads; none says what A9 made false (${JSON.stringify(old)}); the migration's table carries the account and its door names it`,
    old.length === 0 && /it stores the account's own figure for the session/.test(main) && /It stores the account's own figure for the session/.test(sup) && /Each account's figure for a session is its own row; no answer reads another account's row or its time/.test(main) && /no answer reads another account's row or its time/.test(sup)
      && /account text not null references accounts\(email\) on delete cascade/.test(mig) && /pf_sessfact_get\(p_account text, p_symbol text, p_session date\)/.test(mig), old);
  // D11, point 7 (the part gamma draws) and A11: fixed for an account at its own first read; the time answered is that read's, never with a provisional figure
  ck("D11 and A11: README.md says the figure is fixed for an account at that account's first read that holds the session's own daily bar and stays the same for that account for the whole session, that the answers carry the time of the account's read that fixed it, and that a provisional figure carries none",
    /So it is fixed for an account at that account's first read that holds the session's own daily bar and stays the same for that account for the whole session\./.test(main) && /carry the time of the account's read that fixed it \(`readAt`; the page does not show it yet\)/.test(main) && /a provisional figure carries no time/.test(main) && /readAt: row\.at/.test(flatOf("../supabase/functions/_shared/pf/adtv.ts")));
  // D7: rounded down, as many decimals as it takes (up to four), "more than" beyond
  ck("D7: README.md says a block's figure after the order is rounded down, with as many decimals as it takes to read above the limit (up to four; beyond, \"more than\" the limit), so it never reads equal to its limit; checks.ts prints it so",
    main.includes(`A block's figure after the order is rounded down, with as many decimals as it takes to read above the limit (up to four; beyond, "more than" the limit), so it never reads equal to its limit`) && /for \(let d = 1; d <= 4; d\+\+\)/.test(checks) && /more than \$\{one\(one1\.pct\)\}/.test(checks));
  // D8: "Not a size", tested before the lot; (gamma round 2's B-2) a figure that is not a whole number above zero keeps
  // the ticket's own words, so the README may not say every size outside the bound is "Not a size"
  ck("D8: README.md says a whole number of shares above 9,007,199,254,740,991, the most the Monitor keeps exactly, is \"Not a size\", tested before the ceiling's checks and, typed, before it is rounded to a lot, and that a figure that is not a whole number above zero keeps the ticket's own words (size.ts's); it no longer says a size that is not a whole number up to the bound is refused as \"Not a size\"; no README says \"the engineer's bound\"; the route and the page test the typed figure first",
    main.includes(`A whole number of shares above 9,007,199,254,740,991, the most the Monitor keeps exactly, is "Not a size", tested before the ceiling's checks and, typed, before it is rounded to a lot; a figure that is not a whole number above zero keeps the ticket's own words ("Shares are whole numbers: 1.5 is not one.", "Enter a figure above zero.").`)
      && !main.includes("A size that is not a whole number of shares up to 9,007,199,254,740,991") && !/the engineer's bound/.test(main + sup + help)
      && size.includes("text: `Shares are whole numbers: ${v} is not one.`") && size.includes('"Enter a figure above zero."')
      && /if \(typedNotSize\(by, value\)\) return no\(400, NOT_A_SIZE\); const \{ f, q, t, print, fx \} = await priced/.test(route) && /const notSize = !!inst && value\.trim\(\) !== "" && typedNotSize\(way, num\);/.test(ticket));
  // D9: every block that holds, the size's first, then the rate's; (gamma round 2's B-2) a name with no average says only
  // that, and a figure that cannot be sized says why under the size, not in the block
  ck("D9: README.md says the ticket's block names every rule the order breaks, the size's before the rate's, that a name with no average says only that and a figure that cannot be sized says why under the size, and the server's 400 the first it meets; Help's Order ticket row says the block says the rate too where it is outside 5 to 20",
    main.includes(`The ticket's block names every rule the order breaks, the size's ("Not a size" or the ceiling's) before the rate's; a name with no average says only that, and a figure that cannot be sized says why under the size instead. The server's 400 names the first it meets.`)
      && !main.includes("The ticket's block names every rule the order breaks, the size's before the rate's; the server's 400")
      && help.includes("nothing overrides it. Where the rate is outside 5 to 20 as well, the block says that too.") && /\[\.\.\.over, \.\.\.\(r8\.ok \? \[\] : \[r8\.text\]\)\]\.join\(" "\)/.test(ticket)
      && /vol\.state !== "ok" \? noOrderWords\(vol\)/.test(ticket) && /!sized\.ok \? <p className="pf-err" id="pf-t-why">/.test(ticket));
  // D15 and D16 (D/p25-rulings3.md; gamma round 2's B-1): the block and Send are asked for in one view on the five frames
  const frame = flatOf("../web/e2e/phone-frame.cjs");
  ck("D16: README.md's Home Screen frame sentence says that with the ceiling's block above Send the block and Send are put whole in one view on all five screens, and phone-frame [7] asks it at the five frames",
    main.includes("on a 320-px phone with START's longest sentence too, with the ceiling's block above Send, the block and Send put whole in one view on all five screens,")
      && /const FIVE = \[\[430, 932\], \[393, 852\], \[390, 844\], \[375, 667\], \[320, 568\]\]/.test(frame) && /oneView\(/.test(frame));
}

console.log("\n[BI] P-2.5 gamma merged (30 Nov 2026) and epsilon (1 Dec 2026), and the engine hold (1 Dec 2026): every count supabase/README.md gives of the paper book's store after the session figures', the ceiling's, the fills' and the held file is the merged database's, held to the SQL checks that measure each file, to the files' order and to the walls step's own line");
{
  const sup = readText(new URL("../supabase/README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const sqlTest = (f: string) => { try { return readText(new URL(`./sql/${f}`, import.meta.url), "utf8"); } catch { return ""; } };
  const para = (from: string, to: string) => { const i = sup.indexOf(from); return i < 0 ? "" : sup.slice(i, sup.indexOf(to, i + from.length)); };
  const factsP = para("- **Session figures** (`20261130000003_pf_session_facts.sql`", "- **The ceiling held at the moment of placing**"), withinP = para("- **The ceiling held at the moment of placing** (`20261130000004_pf_order_within.sql`", "- **Fills**");
  const s1p = para("- **Fills** (`20261201000001_pf_fill_log.sql`", "- **The fills' booking held**"), heldP = para("- **The fills' booking held** (`20261201000002_pf_fill_book_held.sql`", "The welcome email still says");
  // the files in the order a database applies them: the four of 30 Nov and 1 Dec are the last four that make a table, a
  // function or a policy, in this order (since L-5, 1 Dec 2026, a file after them may only add columns: the alerts' limit,
  // 20261201000003_alerts_limit.sql, makes none, so these counts stand; since IDX-4a-2, 8 Dec 2026, a later file may also
  // redefine a function an earlier file made, as 20261208000001_idx_twse.sql redefines monitor_install_cron: one more
  // definition of a function the database has, no function more; 20261210000001_member_sigma.sql, IDX-2σa, adds columns
  // only)
  const names = (() => { try { return readdirSync(new URL("../supabase/migrations/", import.meta.url)).filter((f) => f.endsWith(".sql")).sort(); } catch { return [] as string[]; } })();
  const FOUR = ["20261130000003_pf_session_facts.sql", "20261130000004_pf_order_within.sql", "20261201000001_pf_fill_log.sql", "20261201000002_pf_fill_book_held.sql"], from4 = names.indexOf(FOUR[0]);
  const sqlOf = (f: string) => readText(new URL(`../supabase/migrations/${f}`, import.meta.url), "utf8").replace(/--.*$/gm, ""), fnRe = /\bcreate\s+(?:or\s+replace\s+)?function\s+(?:public\.)?([a-z_0-9]+)\s*\(/gi;
  const madeBefore = (f: string, fn: string) => names.slice(0, names.indexOf(f)).some((g) => [...sqlOf(g).matchAll(fnRe)].some((m) => m[1].toLowerCase() === fn.toLowerCase()));
  const makes = (f: string) => /\bcreate\s+(or\s+replace\s+)?(table|policy)\b/i.test(sqlOf(f)) || [...sqlOf(f).matchAll(fnRe)].some((m) => !madeBefore(f, m[1]));
  const order = from4 >= 0 && JSON.stringify(names.slice(from4, from4 + 4)) === JSON.stringify(FOUR) && names.slice(from4 + 4).every((f) => !makes(f));
  // what each file's SQL check measures: the session figures' 11 tables and 25 functions (a policy on each); the ceiling's 26
  // functions, tables and policies as before; the fills' one table and three functions more (a policy on each table);
  // the held file changes none of the counts (pf_selftest's counts the same before it and after it, on each kind of database)
  const facts = sqlTest("pf-session-facts.test.cjs"), within = sqlTest("pf-order-within.test.cjs"), fills = sqlTest("pf-fills.test.cjs");
  const m = { facts: /t\.policies === t\.tables/.test(facts) && /t\.tables === 11 && t\.functions === 25/.test(facts),
    within: /t\.functions === 26/.test(within) && /t\.tables === before\.tables && t\.policies === before\.policies/.test(within),
    fills: /t\.tables === before\.tables \+ 1/.test(fills) && /t\.policies === t\.tables/.test(fills) && /t\.functions === before\.functions \+ 3/.test(fills),
    held: /t\.tables === t1\.tables && t\.functions === t1\.functions && t\.policies === t1\.policies/.test(fills) && /counts\(preHeld\) === counts\(postHeld\)/.test(fills) && /counts\(preHeld2\) === counts\(postHeld2\)/.test(fills) };
  // the README's own figures for the two files of 30 Nov, then the totals the merged database has after the fills' file
  const fx = /`pf_selftest` counts them without a change: \*\*(\d+) tables, (\d+) functions\*\* after this file \(the guard runs as its caller and is not counted; (\d+) policies where the second wall is in force\)/.exec(factsP);
  const wx = /`pf_selftest` counts it without a change: \*\*(\d+) functions\*\* after this file/.exec(withinP);
  const T0 = Number(fx?.[1]), F0 = Number(wx?.[1]), P0 = Number(fx?.[3]);
  const s1 = { t: T0 + 1, f: F0 + 3, p: P0 + 1 };
  const walls = readText(new URL("../jobs/lib/pfwalls.ts", import.meta.url), "utf8");
  const line = /`  the second wall is in force: all \$\{n\("functions"\)\} functions run as the role the policies bind \(a policy on \$\{n\("policies"\)\} of \$\{n\("tables"\)\} tables\), and through/.test(walls);
  const s1Said = s1p.includes(`With every file before it applied in order, the session figures' and the ceiling's of 30 Nov among them, that is **${s1.t} tables, ${s1.f} functions** after this file (${s1.p} policies where the second wall is in force).`);
  const heldSaid = heldP.includes("It makes, replaces and removes no function, table, column, row or policy, so `pf_selftest`'s counts after it are the fills' file's, and the walls step says \"a policy on n of n tables\" as before.")
    && heldP.includes(`then this file twice: \`pf_selftest\` ok, **${s1.t} tables, ${s1.p} policies, ${s1.f} functions** before it and after it.`);
  const counts = (t: string) => t.match(/\d+ tables|\d+ functions|\d+ policies|\d+ and \d+ on a database|of \d+ tables/g) ?? [];
  const only = JSON.stringify(counts(s1p)) === JSON.stringify([`${s1.t} tables`, `${s1.f} functions`, `${s1.p} policies`]) && JSON.stringify(counts(heldP)) === JSON.stringify([`${s1.t} tables`, `${s1.p} policies`, `${s1.f} functions`]);
  ck(`the merged database's counts: ${T0} tables, ${F0} functions and ${P0} policies before the fills' file (the session figures' and the ceiling's paragraphs, measured by their SQL checks: ${m.facts}, ${m.within}); ${s1.t} tables, ${s1.f} functions, ${s1.p} policies after it (+1, +3, a policy on each table: ${m.fills}); the same after the held file (${m.held}); the files in that order (${order}); the walls step's line says "all n functions ... (a policy on n of m tables)" (${line}); the paragraphs say these and no other total (${s1Said}, ${heldSaid}, ${only})`,
    !!fx && !!wx && T0 === 11 && F0 === 26 && P0 === 11 && m.facts && m.within && m.fills && m.held && order && line && s1Said && heldSaid && only, { T0, F0, P0, m, order, line, s1Said, heldSaid, s1: counts(s1p), held: counts(heldP) });
}

console.log("\n[BP] L-5 (1 Dec 2026): what supabase/README.md and README.md say of a stock alert at a daily limit, held to the code and to the checks that measure it");
{
  // the switch as the code has it, the alert's words and the one more notification's tag as the code writes them, the
  // columns as the migration makes them, and the checks the READMEs name as the ones that run
  const flat = (u: string) => { try { return readText(new URL(u, import.meta.url), "utf8").replace(/\s+/g, " "); } catch { return ""; } };
  const sup = flat("../supabase/README.md"), main = flat("../README.md"), al = flat("../supabase/functions/_shared/alertlimit.ts"), pr = flat("../supabase/functions/_shared/pushrules.ts");
  const mig = flat("../supabase/migrations/20261201000003_alerts_limit.sql"), pkg = flat("../sim/sql/package.json"), logic = flat("../sim/logic.test.ts");
  const para = sup.slice(sup.indexOf("## A stock alert at a daily limit"), sup.indexOf("## Changing the shared sign-in password"));
  const offCode = /export const LIMIT_ALERTS = false;/.test(al), offSaid = para.includes("`LIMIT_ALERTS` in `_shared/alertlimit.ts` is false on the live site: every message and every notification is as before");
  const words = /export const limitWords = \(l: AlertLim\): string => ` · LIMIT \$\{l\.lim === "up" \? "UP" : "DOWN"\} \$\{l\.lim_price\.toLocaleString\("en-US", \{ maximumFractionDigits: 1 \}\)\}`;/.test(al) && para.includes('"Rakuten Bank down 17% intraday · LIMIT DOWN 5,000"');
  const tag = /\$\{a\.limOffer && a\.lim \? `-lim-\$\{a\.lim\}` : ""\}/.test(pr) && para.includes("`alert-<id>-lim-<side>`") && para.includes("`alerts.pushed_lim`: `down`, `up`, `down,up`");
  const cols = ["lim", "lim_price", "pushed_lim"].every((c) => new RegExp(`add column if not exists ${c} `).test(mig) && para.includes(`\`alerts.${c}\``));
  const checks = para.includes("section [BP]") && para.includes("`sim/sql/alerts-limit.test.cjs`") && pkg.includes("node alerts-limit.test.cjs") && logic.includes('console.log("\\n[BP] L-5 (1 Dec 2026)') && main.includes("a stock alert at a daily limit (section [BP], since L-5") && main.includes("(`alerts-limit.test.cjs`, L-5:");
  // the page's part: where the chip stands (in the list of alerts at the end of the message on a computer, after the
  // figure on a phone, none in the classic layout), as Alerts.tsx draws it and e2e/limit-chip-6.cjs measures it, in
  // README.md and Help; never on the alert line, which is live's on every layout (the flow's rule 16: a second B on the
  // line's chip, L5-W1 and L5r-P1, sent the line back to live's behaviour), with nothing left in the component or the
  // style sheet that served the line's chip; the stand-in's figures as lib/mock.ts gives them; the suite's checks as many
  // as the README says
  const ui = flat("../web/src/components/Alerts.tsx"), help = flat("../web/src/components/Help.tsx"), mock = flat("../web/src/lib/mock.ts"), suite = flat("../web/e2e/limit-chip-6.cjs"), css = flat("../web/src/styles/tokens.css");
  const ap = main.slice(main.indexOf("On the **alerts** (since L-5, 1 Dec 2026, behind the same switch)"), main.indexOf("KEY DATA's **Daily limits** line (since L-3b"));
  const placed = /\{isSigma\(r\) && r\.note && <small className="alnote">\{r\.note\}<\/small>\}\{deskLim && r\.pct != null && chip\(r\)\}<\/td>/.test(ui) && /deskLim = limOn && !phone && !phoneScreen/.test(ui) && /\{limOn && v != null && chip\(r, true\)\}<\/span>/.test(ui)
    && ap.includes("carries the chip in the list of alerts that the alert line opens") && ap.includes("On a computer the chip stands in the list at the end of the alert's message, never beside its figure") && ap.includes("The classic phone layout draws none.")
    && help.includes("carries the chip too, in the list of alerts the alert line opens and never on the line itself: on a computer at the end of the alert's message, and in the layout made for phones as ▼ LIMIT or ▲ LIMIT after the figure, in either only where the row has room for it") && suite.includes("lc[0].inMsg && lc[0].lastChild");
  // the line: no chip drawn in it, and no part of the machinery that changed it for the chip (the scrolling layout's
  // fitLimDesk, --limw and a-nolim, the chip as a part of the one-screen fit, the resize watcher, the list placed after
  // the fit), in Alerts.tsx and tokens.css; README.md and Help say so; the suite holds the line, new and seen, to live's
  // (the list's own measure, useListChips, finds the list's chips by their class: it is read apart, below)
  const lcFrom = ui.indexOf("function useListChips("), lcTo = ui.indexOf("/** Alerts: the latest one as a single line"), lcFn = lcFrom > 0 && lcTo > lcFrom ? ui.slice(lcFrom, lcTo) : "";
  const uiLine = lcFn ? ui.replace(lcFn, "") : ui;
  const lineLive = !/chip\(latest\)/.test(ui) && !/fitLimDesk|fitLim|--limw|a-nolim|"\.badge\.lim"|\.one \.badge\.lim|\bresized\b/.test(uiLine) && !/a-nolim|--limw|#alerts \.alrt \.one \.badge\.lim|#alerts \.alrt \.one \.core \.badge\.lim/.test(css)
    && (ui.match(/\bchip\(r/g) ?? []).length === 2 && !/fitLimDesk|a-nolim|--limw/.test(main) && !/fitLimDesk|a-nolim|--limw/.test(help)
    && ap.includes("The alert line itself has no chip on any layout and is the live site's") && !help.includes("on the alert line after the figure")
    && suite.includes("sameLine(on.line, off.line)") && suite.includes("sameLine(on.seen, off.seen)") && suite.includes("on.line.html === off.line.html && on.seen.html === off.seen.html") && suite.includes("sameHeader(on.line, off.line) && sameHeader(on.seen, off.seen)");
  const standin = /pct: \(2756 \/ 3456 - 1\) \* 100, price: 2756, msg: `\$\{name \?\? "KIOXIA HOLDINGS CORP\."\} down 20% intraday`, lim: \{ side: "down", price: 2756 \}/.test(mock) && /const name = mockNameSet\(a\.symbol\);/.test(mock) && ap.includes("(2,756 on a base of 3,456, −20.3%;");
  // limit-chip-6's checks: [8a] 14 computer screens of 6 and the card; [8e] the same 14 of 2; [8b] 3 phone screens of 2
  // and [8e] of 1 there; [8f] 6 screens of 2; [8c] 2 classic of 1; [8d] the switch off
  const n = (suite.match(/\bck\(/g) ?? []).length, perScreen = 14, said = /L-5's new suite `limit-chip-6` \((\d+) as installed\)/.exec(main)?.[1];
  const count = n === 7 + 2 + 3 + 2 + 1 + 1 && Number(said) === perScreen * 6 + 1 + perScreen * 2 + 3 * (2 + 1) + 6 * 2 + 2 + 1 && main.includes(`(${said} as installed), the chip on a stock alert in the list of alerts and the alert line as the live site's, 43 of its checks for the list's chip only where it adds no line to its row`);
  ck(`README.md and Help say where the alert's chip stands, in the list of alerts, as Alerts.tsx draws it and limit-chip-6 measures it (${placed}), and that the alert line has none and is the live site's, with nothing left that served the line's chip (${lineLive}); the stand-in's figures as lib/mock.ts gives them (${standin}), and limit-chip-6's checks as many as the README says (${said}: ${perScreen} computer screens of 6 checks and the card and of 2 with a long name, 3 phone screens of 3, 6 of 2 with letters forced wide, 2 classic of 1 and the switch off; ${n} checks written: ${count})`, placed && lineLive && standin && count, { placed, lineLive, standin, n, said });
  // L5c-P1 (the page verifier's, on 44c12c2): beside a long name the list's full form took a line of its own and every
  // row under it moved. The list's chips are drawn only where each adds no line to its row: Alerts.tsx measures them
  // (every chip out of the layout, then each in turn, kept only where every row keeps its height and place, the list,
  // its table and its columns their sizes, and the chip stands within its cell's width), again when faces finish loading,
  // when the list's words change and in the frame after a size changes (rows, the list, a phone chip's line), and hides
  // the rest with no box (tokens.css); README.md and Help say so; limit-chip-6 holds every chip to the rule worked out
  // from the page, with a long name at the limit and with letters forced wide, and every row to the switch off
  const lc = lcFn;
  const measured = !!lc && lc.includes('for (const c of chips) c.dataset.limFit = "no";') && lc.includes('c.dataset.limFit = inside(c) && same(sig(), base) ? "yes" : "no";')
    && lc.includes("for (const r of rowsOf()) ro.observe(r);") && lc.includes('d.querySelectorAll<HTMLElement>(".nw-meta > *")') && lc.includes("requestAnimationFrame(") && lc.includes('fonts?.addEventListener?.("loadingdone", later); void fonts?.ready.then(later);')
    && /useListChips\(drop, listKey\);/.test(ui) && ui.includes('<div className="aldrop ph" ref={drop}>') && ui.includes('<div className="aldrop" ref={drop}>') && css.includes('.aldrop .badge.lim[data-lim-fit="no"]{display:none}');
  const said5c = ap.includes("Either form is drawn only where it adds no line to its row and moves no row, as every other limit chip") && ap.includes("(the page verifier's L5c-P1)") && ap.includes("elsewhere it is not drawn, with no box, and the row is as with the switch off")
    && ap.includes("never on a timer, and not at all while the list is closed") && !ap.includes("at the message's end no row of the list is taller") && !ap.includes("no row taller (390")
    && help.includes("in either only where the row has room for it: no row of the list is taller for it or moves, and a row without room shows none.");
  const held = ["[8e] a computer: a long name at its limit", "[8f] letters forced wide", "ruled(on.fits)", "ruled(late[0].fits) && sameRows(late[0].list, late[1].list)", "ruled(fresh[0].fits) && sameRows(fresh[0].list, fresh[1].list)", "!fit.drawn && fit.slack < 0 && ruled(on.fits) && sameRows(on.list, off.list)", "window.__werr"].every((x) => suite.includes(x));
  ck(`L5c-P1: the list's chip only where it adds no line to its row, as Alerts.tsx measures it and tokens.css hides it (${measured}), README.md and Help say so (${said5c}), and limit-chip-6 holds it with a long name at the limit and letters forced wide (${held})`, measured && said5c && held, { measured, said5c, held });
  // Help's paragraph (the page verifier's L5-W2): what it says of a stock's own chip (it stands where the last trade is at
  // a limit; its card gives the trade's time in both zones, the limits and their base) is said of that chip only, before
  // the alert's; the alert's chip has its own clause, true of its card as lib/limit.ts alertLimCard writes it (the limit,
  // JPX's credit, the prices' source and delay; no time, zones, pair of limits or base)
  const lim = flat("../web/src/lib/limit.ts"), ac = lim.slice(lim.indexOf("export function alertLimCard("), lim.indexOf("/** Why the day's limits are not known"));
  const iStock = help.indexOf("Its card (hover over it, or on a phone tap it in its page's head) gives the trade's price and time in SGT and in Tokyo's time"), iAlert = help.indexOf("A stock alert whose session's low or high reached a daily limit carries the chip too");
  const stockOnly = help.includes("shows a stock's own chip (on its page, its rows and its lists) only where its last trade equals one of them") && !help.includes("shows the chip only where the last trade equals one of them") && iStock > 0 && iAlert > iStock;
  const alertClause = help.includes("An alert's chip means that the session's low or high reached the limit, not that the last trade is there: the alert keeps it for its session, as it keeps its figure, and the stock may have left the limit since. Its card (hover over it on a computer) names that limit, with JPX's credit and the prices' source and delay.")
    && /\$\{yen\(l\.price\)\} JPY`/.test(ac) && ac.includes("LIMIT_CREDIT,") && ac.includes(`"Yahoo Finance's prices, about 20 min late",`) && !/bothZones|limitsBase|limitsRange|fmtStamp|fmtWhen/.test(ac);
  ck(`Help says what it says of a stock's own chip and its card of that chip only, before the alert's (${stockOnly}), and gives the alert's chip a clause of its own, true of its card (${alertClause})`, stockOnly && alertClause, { stockOnly, alertClause, iStock, iAlert });
  // "a limit is never under 14% of its base" holds for bases under 71.4 million yen only (PM A's spec §4.1; A-L5-B2): by
  // JPX's table as the module holds it, every band below 50 million yen gives 14% or more at its top, and the last, ±10
  // million from 50 million yen, gives under 14% above 71,428,571 yen; the README and [BP]'s comment say the bound
  const bands = LIMIT_TABLE.filter((x) => x.below !== null).every((x) => x.width / (x.below as number) >= 0.14), lastBand = LIMIT_TABLE.find((x) => x.below === null);
  const bound = lastBand ? lastBand.width / 0.14 : 0, BOUND = "(a limit is never under 14% of its base for any base under 71.4 million yen)";
  const boundSaid = Math.floor(bound / 1e5) / 10 === 71.4 && para.includes(BOUND) && !para.includes("(a limit is never under 14% of its base)") && logic.includes(BOUND.replace(/^\(/, "").replace(/\)$/, ""));
  ck(`supabase/README.md and [BP]'s comment bound "a limit is never under 14% of its base" as JPX's table does (every band under 50 million yen ${bands ? "at 14% or more" : "NOT at 14% or more"}; the last under 14% from ${Math.round(bound).toLocaleString("en-US")} yen): ${boundSaid}`, bands && boundSaid, { bands, bound });
  ck(`supabase/README.md says the switch is off as the code has it (${offCode}, ${offSaid}), the alert's words and the one more notification's tag and marks as the code writes them (${words}, ${tag}), the three columns as the migration adds them (${cols}), and README.md and it name the checks that run ([BP], alerts-limit.test.cjs: ${checks})`, offCode && offSaid && words && tag && cols && checks, { offCode, offSaid, words, tag, cols, checks });
}

console.log("\n[I3] IDX-1a-3 (1 Dec 2026): the README's two sentences on NASDAQ 100's page and #asset/<symbol>/data, each held by its checks");
{
  const readme = readText(new URL("../README.md", import.meta.url), "utf8"), e2e = (f: string) => readText(new URL(`../web/e2e/${f}`, import.meta.url), "utf8");
  const idx = readText(new URL("../web/src/lib/indices.ts", import.meta.url), "utf8"), app = readText(new URL("../web/src/App.tsx", import.meta.url), "utf8"), logic = readText(new URL("./logic.test.ts", import.meta.url), "utf8");
  const flat = readme.replace(/\s+/g, " ");
  const A = "NASDAQ 100's own EQUITIES page, on the Nasdaq 100's list, is shown to the preview account only until it is switched on", B = "`#asset/<symbol>/data` opens an index's instrument page, from the link on its EQUITIES page";
  // (a): the switch is off in the code (an empty list), and both suites draw the page with it off and on
  const off = /^export const INDEX_PAGES_FOR_EVERYONE: ReadonlyArray<"ndx" \| "taiex"> = \[\];$/m.test(idx), ip = e2e("instrument-pages.cjs"), pe = e2e("phone-equities.cjs");
  const aHeld = /for \(const on of \[false, true\]\)/.test(ip) && /localStorage\.setItem\("om_idx", on \? "1" : "0"\)/.test(ip) && /#equities\/ndx/.test(ip) && /localStorage\.setItem\("om_idx", "1"\)/.test(pe) && /JSON\.stringify\(MAIN_LABELS\)/.test(pe) && /"om_idx"/.test(idx);
  ck(`(a) "${A}": in the README (${flat.includes(A)}); the switch empty in web/src/lib/indices.ts (${off}); instrument-pages and phone-equities draw it with the switch off and on (${aHeld})`, flat.includes(A) && off && aHeld, { off, aHeld });
  // (b): the address is parsed apart from the one sent on (indices.ts assetRoute, App.tsx), the logic file checks the parse,
  // and instrument-pages opens it from the link and directly
  const bHeld = /if \(data\) return \{ symbol, equities: null \};/.test(idx) && /const r = assetRoute\(rest\);/.test(app) && /route\?\.\(\["%5ENDX", "data"\]\)/.test(logic) && /#asset\/%5ENDX\/data/.test(ip) && /#asset\/%5EN225\/data/.test(ip);
  ck(`(b) "${B}": in the README (${flat.includes(B)}); parsed in indices.ts and App.tsx, checked by sim/logic.test.ts's parse and instrument-pages (${bHeld})`, flat.includes(B) && bHeld, { bHeld });
}

console.log("\n[LQ] the live check's part \"429s\" (8 Dec 2026): what README.md and live-check.yml say of it is what jobs/live_check.ts and jobs/lib/yahoo429.ts do");
{
  const flat = (t: string) => t.replace(/\s+/g, " ");
  const main = flat(readText(new URL("../README.md", import.meta.url), "utf8"));
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const lc = src("jobs/live_check.ts"), q = src("jobs/lib/yahoo429.ts"), wf = src(".github/workflows/live-check.yml");
  const para = main.slice(main.indexOf("**The live check's part `429s`**"), main.indexOf("### When a closed market opens"));
  // (1) by name only, the jobs asked for on the server, the days and the pages
  const byName = /if \(ONLY\.includes\("429s"\)\) await part\("429s", /.test(lc) && /429s = Yahoo's 429 answers per list job and UTC day, the last 15 days \(by name only\)/.test(wf);
  const read = /\.from\("job_runs"\)\.select\("job,at,ok,detail"\)\.in\("job", asked\)\.gte\("at", from\)\.order\("id", \{ ascending: true \}\)\.range\(at, at \+ PAGE_429 - 1\)/.test(lc) && /const asked = jobs429\(LISTS\), from = new Date\(since429\(now\)\)\.toISOString\(\)/.test(lc)
    && /export const DAYS_429 = 15, PAGE_429 = 1000, PAGES_429 = 20;/.test(q) && /"daily:stats", "daily:flow", "daily:mflow", "daily:sectors",/.test(q) && /if \(!page\.length\) break;/.test(lc);
  const readSaid = para.includes("(asked for by name only: Actions › live-check with `only` = `429s`)") && para.includes("It asks the database for the runs of the list jobs and `daily:sectors` alone (never the minute job's), over the last 15 UTC days with today's so far, in pages of 1,000 rows.");
  ck(`README: the part "429s" is asked for by name only and reads the list jobs' and daily:sectors' runs alone, 15 UTC days, in pages of 1,000 (words ${readSaid}, code ${byName && read})`, readSaid && byName && read);
  // (2) what it prints, and the count read from the two clauses only, no count never 0
  const clauses = /const TAIL = \/, Yahoo 429s \(\\d\{1,6\}\)\$\/, NOTE_LIST = \/\^\(\?:spark\|quotes\): Yahoo answered 429 \\\(\(\\d\{1,6\}\)\\\)\$\/, NOTE_SECTORS = \/\^profiles: Yahoo answered 429 \\\(\(\\d\{1,6\}\)\\\)\$\/;/.test(q)
    && /const m = \(ok \? TAIL : job === "daily:sectors" \? NOTE_SECTORS : NOTE_LIST\)\.exec\(detail\);/.test(q) && /no run carries a count, so the 429s of this day are not known/.test(q) && /if \(!c\) return weekday\(d\) \? `\$\{head\}no runs` : null;/.test(q);
  const printSaid = para.includes("For each job it prints one line per UTC weekday, and a Saturday or Sunday only when a run happened on it: the runs, how many carry a count, the sum of the 429s, the most in one run and the failed runs. Then, for each job and each list, it prints the daily sums of the last five full weekdays with counts and the largest of them.")
    && para.includes("It reads a count only from the two clauses above: the end of a run's detail, and a failed run's whole note. A run with neither has no count, and that is never read as 0") && para.includes("A weekday whose runs carry no count says its 429s are not known.");
  ck(`README: what the part prints per job and weekday and per list, and its count read from the two clauses only, never 0 for none (words ${printSaid}, code ${clauses})`, printSaid && clauses);
  // (3) a run's list, and nothing of a detail printed
  const lists = /\^\(\?:relay:\(\?:stats\|flow\|mflow\)\|\(\?:stats\|mflow\)-actions\):/.test(q) && /!\/\^daily:\(\?:stats\|flow\|mflow\)\$\/\.test\(job\)/.test(q) && /no list named \(every run of daily:sectors; a failed or stood-down run of daily:stats, daily:flow or daily:mflow\)/.test(q)
    && !/\.detail\b/.test(lc.slice(lc.indexOf('part("429s"'), lc.indexOf('part("counts"'))) && !/console\.[a-z]+\(/.test(q);
  const listSaid = para.includes("A run names its list by its job's name, or, for `daily:stats`, `daily:flow` and `daily:mflow`, by the start of a detail that went through (\"SP500: …\"). A failed or stood-down run of those three, and every run of `daily:sectors`, names none: their 429s are summed under \"no list named\".")
    && para.includes("The part prints fixed words, the jobs' and lists' names, UTC dates and numbers, never a detail. `sim/logic.test.ts` [LQ] and `sim/readme.test.ts` [LQ] hold these sentences.") && src("sim/logic.test.ts").includes("[LQ] the live check's part");
  ck(`README: a run's list by its job's name or a daily list job's head, "no list named" for the rest, and no detail printed (words ${listSaid}, code ${lists})`, listSaid && lists);
}

console.log("\n[BQ] A7 (8 Dec 2026): what README.md says of KEY DATA's average daily volume and value (60d), held to the code that works it and the words the page says");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " "), code = (f: string) => readText(new URL(f, import.meta.url), "utf8");
  const stats = code("../supabase/functions/_shared/stockstats.ts"), stock = code("../supabase/functions/_shared/stock.ts"), adtv = code("../supabase/functions/_shared/pf/adtv.ts"), words = code("../web/src/lib/stock.ts"), size = code("../supabase/functions/_shared/pf/size.ts");
  // (a New York name's days to cover are Yahoo's reported figure, stock.ts: only a Tokyo name's short interest is in days of it)
  const row = /\| Average daily volume and value \(60d\), and Volume today's per cent of it and a Tokyo name's short interest in days of it \| ([^|]+) \|/.exec(flat)?.[1] ?? "";
  const said = row.startsWith("For a Tokyo or New York name, the order ticket's figure by the ticket's rule (since 2026-12-08: `keyVolume` in `_shared/stockstats.ts`, over the ticket's reader of the same daily bars, `_shared/pfbars.ts`, by `_shared/pf/adtv.ts`): the 60 sessions of the exchange before the session an order sent now first works in, by the holiday calendar.")
    && row.includes("A session with no volume counts 0, one missing from the feed is left out and counted, and the feed's newest bar is not counted yet; 20 to 59 sessions give their mean with the count, and under 20 there is none.")
    && row.includes("The value is over the same sessions, each session's volume times its close.") && row.includes("The row's tooltip says how many of the 60 sessions, to which day and the last counted (on a phone, a tap on the label opens it).")
    && row.includes("The 20-day figures, and the 60-day ones of a name listed elsewhere, are the mean of the most recent days with a trade before the latest bar, a day with no trade skipped, as before")
    && flat.includes("| 52-week range, volatility, beta, largest fall | Worked out from the same bars |") && !flat.includes("largest fall, average daily volume and value |");
  // the code it names: keyVolume over barsOf by adtvOf for a Tokyo or New York name (pf/size.ts venueOfSymbol), the value over the same sessions, the old rule for the rest
  const held = /export function keyVolume\(/.test(stats) && /adtvOf\(venue, session,/.test(stats) && /keyVolume\(venue, new Date\(\), read \? barsOf\(read, venue\) : null, hol\)/.test(stock) && /: avgTurnover\(own, 60\)/.test(stock) && /const d20 = avgTurnover\(own, 20\)/.test(stock)
    && /export const ADTV_SESSIONS = 60, ADTV_MIN = 20;/.test(adtv) && /if \(\/\^\[0-9\]\[0-9A-Z\]\{3\}\\\.T\$\/\.test\(s\)\) return "TSE";/.test(size)
    && words.includes("each session's volume times its close") && words.includes('"a session with no volume counts 0"') && words.includes("the last counted ") && words.includes("a day with no trade is skipped");
  // the suite the README describes: the cases, both phones and both layouts, the faces, the server of before
  const kv = existsSync(new URL("../web/e2e/key-volume.cjs", import.meta.url)) ? code("../web/e2e/key-volume.cjs") : "", para = flat.slice(flat.indexOf("`key-volume` (A7, 8 Dec 2026"), flat.indexOf("gets the old rule's words.") + 26);
  const suite = para.length > 100 && ['"9997.T", TOKYO_OPEN, 7.6e6', "57 of 60 sessions to 23 Nov 2026", "59 of 60 sessions to 24 Nov 2026", '"9998.T", TOKYO_OPEN, 2.4e6', '"9999.T", TOKYO_OPEN, null', '"asset/BMW.DE"', '["iPhone 13", "1"], ["iPhone SE (3rd gen)", "1"], ["iPhone 13", "0"]', "font-family:\"DejaVu Sans\"!important", "letter-spacing:0.5px!important", 'q.get("action") === "stock"'].every((x) => kv.includes(x))
    && kv.includes("m.target >= 44") && para.includes("adds no line and moves no row, yet is 44 px tall on the screen, in this machine's fonts, in DejaVu Sans and with every letter 0.5 px wider") && para.includes("(three sessions of none, 7.6m; three missing, \"57 of 60\"; after a close, \"59 of 60\"")
    // (C's check of A7: each claim of the paragraph held to what the suite does; R6, R7 and the under-20 case after a close)
    && para.includes("and none under 20, in session and after a close, where the ended session is named as not counted yet") && kv.includes('"9999.T", TOKYO_AFTER, null') && kv.includes("24 Nov not counted yet (the feed's newest bar); 48 not in the feed")
    && para.includes("a name listed elsewhere keeps the old rule and says so") && /"asset\/BMW\.DE"[\s\S]{0,400}vol\.title === OLD && val\?\.title === OLD_VALUE/.test(kv)
    && para.includes("on an iPhone 13 and an SE in the phone layout, and on an iPhone 13 in the classic one, a tap on the label opens the words and Volume today's per cent is of the same figure")
    && kv.includes(`.click({ timeout: 4000 })`) && kv.includes("c.paras[0] === words") && kv.includes("% of avg \\(60d\\)/.exec(tt)") && kv.includes('["7203.T", "9997.T", "9998.T", "9999.T"].includes(c[0])');
  ck(`README.md describes \`key-volume\` as the suite has it (${suite})`, suite, { para: para.slice(0, 120) });
  ck(`README.md's row of KEY DATA's average daily volume and value (60d) says the ticket's rule and what the tooltip and the phone's card say (${!!row && said}), as stockstats.ts, stock.ts, pf/adtv.ts and the page's words have it (${held})`, said && held, { row: row.slice(0, 160) });
  // supabase/README.md's stock-page section: the route reads the holiday rows too (C's check of A7), as api/index.ts,
  // stockstats.ts keyVolume, sessions.ts and the page's words have it
  const sflat = code("../supabase/README.md").replace(/\s+/g, " "), api = code("../supabase/functions/api/index.ts"), sess = code("../supabase/functions/_shared/sessions.ts");
  const sSaid = sflat.includes("Since 8 Dec 2026 (A7) the route also reads Tokyo's and New York's holiday rows from `sessions_cal`, as the order ticket does (`heldHolidays` in `api/index.ts`), for KEY DATA's 60-day volume and value of a Tokyo or New York name (`keyVolume` in `_shared/stockstats.ts`, the ticket's rule; checked in `sim/logic.test.ts` [BQ]).")
    && sflat.includes("(the sources' rows run through 2027-12-31, `HOLIDAY_SOURCES` in `_shared/sessions.ts`), those two figures are not worked out: the page shows a dash and its words say the holiday calendar is not held.");
  const sHeld = /case "stock": return json\(req, await stockPage\(q\("symbol"\) \?\? "", \{ holidays: heldHolidays \}\)\);/.test(api) && /async function heldHolidays\(\)[\s\S]{0,400}db\.from\("sessions_cal"\)/.test(api)
    && [...sess.matchAll(/(TSE|NYSE): \{ publisher: "[^"]+", page: "[^"]+", read: "[^"]+", through: "([0-9-]+)" \}/g)].map((m) => m[2]).join() === "2027-12-31,2027-12-31"
    && /if \(!session \|\| !days\) return \{ rule: "x3", state: "calendar", shares: null, value: null \};/.test(stats) && words.includes("Not worked out: the holiday calendar is not held for the exchange's 60 sessions");
  ck(`supabase/README.md says the stock route reads the holiday rows for KEY DATA's 60-day figures and what the page shows without them (${sSaid}), as api/index.ts, sessions.ts, stockstats.ts and the page's words have it (${sHeld})`, sSaid && sHeld);
}

console.log("\n[L6] L-6 (8 Dec 2026): what README.md, supabase/README.md and Help say of the paper book's order ticket at a daily limit, held to the code and to the page check");
{
  // the chip after the ticket's last price and PM A's one amber line (A/limit-chip-spec.md §4.4): the README's example is
  // the words _shared/pf/size.ts limitWarning writes (sim/logic.test.ts [L6] holds them exactly), the sides the fill rule's
  // (pf/fills.ts), never a refusal (SEND as before, the size on the print); Help's sentence is drawn only with the switch
  // on, in the "Order ticket" row; supabase/README.md says what pf_ticket sends and from what
  const flat = (u: string) => { try { return readText(new URL(u, import.meta.url), "utf8").replace(/\s+/g, " "); } catch { return ""; } };
  const main = flat("../README.md"), sup = flat("../supabase/README.md"), help = flat("../web/src/components/Help.tsx"), size = flat("../supabase/functions/_shared/pf/size.ts");
  const route = flat("../supabase/functions/_shared/pf/route.ts"), api = flat("../supabase/functions/api/index.ts"), ticket = flat("../web/src/components/pf/Ticket.tsx"), suite = flat("../web/e2e/limit-chip-7.cjs"), run = flat("../web/e2e/run.cjs");
  const at = main.indexOf("On the paper book's **order ticket** (since L-6, 8 Dec 2026"), para = at >= 0 ? main.slice(at, main.indexOf("KEY DATA's **Daily limits** line", at)) : "";
  const EX = "\"At LIMIT UP 3,487.0 JPY (24 Nov 09:30 SGT print): while the price stays locked there, a paper buy does not fill (the paper book's fill rule).\"";
  const words = para.includes(EX) && size.includes("export function limitWarning(side: Side, lim: PrintLim | null | undefined): string | null")
    && size.includes("`At LIMIT ${up ? \"UP\" : \"DOWN\"} ${tenths(lim.price)} JPY (${timeSgt(lim.at ?? \"\")} SGT print): while the price stays locked there, a paper ${LIM_NOUN[side]} does not fill (the paper book's fill rule).`");
  const sides = para.includes("on a buy or a cover while the print is at LIMIT UP, on a sale or a short while it is at LIMIT DOWN") && /buy: "buy", sell: "sale", short: "short", cover: "cover"/.test(size)
    && /up \? side === "buy" \|\| side === "cover" : side === "sell" \|\| side === "short"/.test(size) && size.includes("if (!lim || lim.closed) return null;");
  const never = para.includes("The ticket warns and never refuses: SEND is as it was and the order is sized on the print as before") && ticket.includes('<div className="pf-t-lines warn" id="pf-t-limit">{limitWarning(side, pxLim)}</div>')
    && !/limitWarning[^;]*disabled|disabled=\{[^}]*pxLim\b/.test(ticket) && !/canSend = [^;]*pxLim/.test(ticket);
  const chip = para.includes("the same chip, card and words as the stock page's (`LimitChip`") && /\{inst\.ccy\}\{pxLim \? <> <LimitChip lim=\{pxLim\} tap=\{phone\} baseDay=\{limBaseDay\(pxLim\)\} \/><\/> : null\}/.test(ticket)
    && ticket.includes("const pxLim = useLimitChip() ? print?.lim ?? null : null;");
  const short = para.includes("The ticket shows no short-selling price restriction, so a short's line names none");
  // where the line stands (the L-6 check's LV-1): at the ticket's foot, after SEND (or the order it accepted) and the
  // note, so that the size field, SEND and the note stand where they stand without it, as on the live site; and what the
  // ticket says after the session (L6-A-B1)
  const at6 = (k: string) => ticket.indexOf(k), under = para.includes("At the ticket's foot, after SEND (or the order it accepted) and the note under it, stands PM A's one amber line")
    && para.includes("The amber line stands at the ticket's foot, so that the size field, SEND and the note under SEND stand where they stand without it, as on the live site")
    && at6('id="pf-t-send"') > 0 && at6('id="pf-t-done"') > 0 && at6('id="pf-t-note"') > Math.max(at6('id="pf-t-send"'), at6('id="pf-t-done"')) && at6('id="pf-t-limit"') > at6('id="pf-t-note"')
    && suite.includes("[8g] A's line at the ticket's foot") && /Math\.abs\(m\.send\.dy\) <= 0\.5 && Math\.abs\(m\.val\.dy\) <= 0\.5 && Math\.abs\(m\.note\.dy\) <= 0\.5/.test(suite);
  const after = para.includes("After the session the chip's card reads closed at the limit and there is no line: the next session has limits of its own.")
    && /closed at LIMIT UP \\\(ストップ高\\\) · 24 Nov · \/\.test\(s\.chip\.title/.test(suite) && suite.includes("s.warn === null");
  const ckd = para.includes("`e2e/limit-chip-7.cjs`") && run.includes('{ name: "limit-chip-7", needs:') && ["[8] a computer", "[8b] at LIMIT DOWN", "[8c] off the limit", "[8d] the switch off", "[8e] the line with the chip", "[8f] a phone"].every((m) => suite.includes(m))
    && main.includes("`limit-chip-6`, `limit-chip-7` and `limit-chip-8`");
  ck(`README.md says what the ticket draws at a daily limit: the words as size.ts writes them (${words}), the sides as the fill rule's (${sides}), never a refusal (${never}), the chip as the stock page's (${chip}), no short-selling restriction named (${short}), the line at the ticket's foot and the size field, SEND and the note where they stand without it (${under}), the chip's card closed and no line after the session (${after}), the check that holds it (${ckd})`, words && sides && never && chip && short && under && after && ckd, { words, sides, never, chip, short, under, after, ckd, para: para.slice(0, 160) });
  const HS = "Where a Tokyo name's last trade is at its daily price limit, the line of the last price carries the LIMIT UP or LIMIT DOWN chip after the price, as on the stock page, and at the ticket's foot, after SEND and the note under it, one amber line on a buy or a cover at LIMIT UP, or on a sale or a short at LIMIT DOWN: while the price stays locked there, a paper order on that side does not fill. The ticket never refuses the order for it and sizes it on the last price as before; after the session the chip's card reads closed at the limit and there is no amber line.";
  const helpSaid = help.includes(`const TICKET_LIMIT = "${HS}";`) && /r\[0\] === "Order ticket" \? \[r\[0\], `\$\{r\[1\]\} \$\{TICKET_LIMIT\}`\]/.test(help) && /limit && x\.title === "Portfolio"|limit \? [^:]*TICKET_LIMIT/.test(help);
  ck(`Help's "Order ticket" row says it, with the switch on only (${helpSaid})`, helpSaid, { helpSaid });
  const lp = sup.slice(sup.indexOf("## The limit chip's inputs"), sup.indexOf("## A stock alert at a daily limit"));
  const supSaid = lp.includes("Since L-6 `pf_ticket` sends `lim` on its `print` (side, price, base, width, at, closed) while a Tokyo print is at its limit, by the same rule for the ticket's own quote (`ticketPrint` in `_shared/rules/limitrow.ts`, `ticketLimit` in `api/index.ts`")
    && lp.includes("a server that cannot work it out in 2 s, or whose read fails, sends the print without it") && /const LIMIT_WAIT_MS = 2_000;/.test(route) && /limit\?: \(symbol: string, q: TicketQuote\) => Promise<PrintLim \| null>;/.test(route) && /limit: ticketLimit/.test(api);
  ck(`supabase/README.md says what pf_ticket sends at a limit and how long it waits, as the route and the server have it (${supSaid})`, supSaid, { supSaid });
}

console.log("\n[SP] IDX-4a-1 (8 Dec 2026): what README.md says of the list kept off the screens is what the readers with no list filter do, held to the code and to sim/logic.test.ts [SP]");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const api = src("supabase/functions/api/index.ts"), stock = src("supabase/functions/_shared/stock.ts"), news = src("supabase/functions/_shared/newsalerts.ts"), alerts = src("supabase/functions/_shared/alerts.ts");
  const note = src("jobs/morning_note.ts"), weekly = src("jobs/weekly_strategy.ts"), logic = src("sim/logic.test.ts");
  const S = [
    "**A list kept off the screens** (since 8 Dec 2026, IDX-4a-1). The readers behind these screens, notes and alerts that take the rows of every list at once leave out the list `TWSE` (TWSE's listed companies, read daily and priced on weekdays since IDX-4a-2; on no screen of everyone's yet, EQUITIES included, and since IDX-4b on TAIEX's EQUITIES page for the preview account only):",
    "NEWS › Results calendar, the news alerts' companies and the names of NEWS' tickers, search, WATCHLIST, a stock's page and its card, the name of a watched stock's alert, and the name tags of the Morning Note and the Weekly Strategy.",
    "So until index slice IDX-10 no row of that list reaches them, and a watched Taiwan stock's alert keeps the name it has today. On the seven lists each answers as it did, with the same requests but for that one filter (since TIE-1 below, three of them also order by the list last, and the results calendar and the news alerts' companies take a name in two lists from its first list in `NAME_ORDER`).",
    "`sim/logic.test.ts` [SP] measures it in a stand-in world, and `sim/readme.test.ts` [SP] holds these sentences to the code.",
  ];
  const said = S.map((s) => flat.includes(s));
  // each reader the sentences name, as written: its whole query, from the table to the end of the chain, leaves TWSE's
  // rows out and asks nothing else (a filter added after another, as after search's .or( or the calendar's .gte(, fails
  // here too), and the readers that name their lists are as before. A second read of a reader is no change to a chain:
  // sim/logic.test.ts [SP] holds each reader's requests, their count included, to main's. Since TIE-1 (9 Dec 2026) three
  // of them, the results calendar, WATCHLIST and the news alerts' companies, end their order with the list (section [TIE])
  const N = 'neq\\("idx", "TWSE"\\)';
  const code: Array<[string, boolean]> = [
    ["the results calendar", new RegExp(`selectAll<EarnRow>\\(\\(\\) => db\\.from\\("constituent_stats"\\)\\.select\\("idx,symbol,name,sector,mcap,earnings_at,earnings_est"\\)\\.${N}\\.gte\\("earnings_at", from\\)\\.lte\\("earnings_at", to\\)\\.order\\("earnings_at"\\)\\.order\\("symbol"\\)\\.order\\("idx"\\)\\);\\n`).test(api)],
    ["search", new RegExp(`\\n    db\\.from\\("constituents"\\)\\.select\\("symbol,name,name_en,sector,idx"\\)\\.${N}\\.or\\("symbol\\.ilike\\." \\+ like \\+ ",name\\.ilike\\." \\+ like \\+ ",name_en\\.ilike\\." \\+ like\\)\\.limit\\(12\\),\\n`).test(api)],
    ["WATCHLIST", new RegExp(`selectCols<StatLike & LimitStat>\\(\\(cols\\) => db\\.from\\("constituent_stats"\\)\\.select\\(cols\\)\\.in\\("symbol", syms\\)\\.${N}\\.order\\("symbol"\\)\\.order\\("idx"\\), \\[`).test(api)],
    // (since DB-R1, 11 Dec 2026, through dbRead: a failed read is the route's error, not a card with no lists)
    ["the stock page's card", new RegExp(`const \\{ data: con \\} = await dbRead\\(db\\.from\\("constituents"\\)\\.select\\("idx,sector,gics_industry,gics_source"\\)\\.eq\\("symbol", symbol\\)\\.${N}\\.limit\\(5\\)\\);`).test(api)],
    ["the stock page", new RegExp(`\\n    db\\.from\\("constituents"\\)\\.select\\("idx,sector,gics_industry,gics_source"\\)\\.eq\\("symbol", symbol\\)\\.${N}\\.limit\\(5\\),`).test(stock)],
    ["the news alerts' companies", new RegExp(`selectAll<\\{ idx: string; symbol: string; name: string; mcap: number \\| null \\}>\\(\\(\\) => db\\.from\\("constituent_stats"\\)\\.select\\("idx,symbol,name,mcap"\\)\\.${N}\\.order\\("symbol"\\)\\.order\\("idx"\\)\\);\\n`).test(news) && /^export const CCY: Record<string, keyof Fx \| "USD"> = \{ SP500: "USD", NDX: "USD", NK225: "JPY", TOPIX: "JPY", KOSPI200: "KRW", HSI: "HKD", SSE180: "CNY" \};$/m.test(news)],
    ["a watched stock's alert name", new RegExp(`const \\{ data: named \\} = await db\\.from\\("constituents"\\)\\.select\\("symbol,name,name_en"\\)\\.in\\("symbol", extra\\.map\\(\\(w\\) => w\\.symbol\\)\\)\\.${N};\\n`).test(alerts) && /^const WIDE_MARKET: Record<string, MarketId> = \{ TOPIX: "TSE", NDX: "NYSE", KOSPI200: "KRX", HSI: "HKEX", SSE180: "SSE" \};$/m.test(alerts)],
    ["the Morning Note's name tags", new RegExp(`selectAll<\\{ symbol: string \\}>\\(\\(\\) => sb\\.from\\("constituents"\\)\\.select\\("symbol"\\)\\.${N}\\.order\\("symbol"\\)\\)\\)\\.map\\(\\(r\\) => r\\.symbol\\)\\);\\n`).test(note)],
    ["the Weekly Strategy's name tags", new RegExp(`selectAll<\\{ symbol: string \\}>\\(\\(\\) => sb\\.from\\("constituents"\\)\\.select\\("symbol"\\)\\.${N}\\.order\\("symbol"\\)\\)\\) out\\.add\\(r\\.symbol\\);\\n`).test(weekly)],
  ];
  const n = [api, stock, news, alerts, note, weekly].reduce((a, t) => a + (t.match(/\.neq\("idx", "TWSE"\)/g) ?? []).length, 0);
  // who reads TWSE's open data: since IDX-4a-2 the daily constituents job (_shared/constituents.ts, its two addresses on
  // openapi.twse.com.tw) besides the probes (jobs/probes/); no other file of the server, of jobs/ or of a workflow, and
  // no page of twse.com.tw itself (the owner: its own pages are never read)
  const readers: string[] = [];
  const look = (u: URL, rel: string) => { for (const f of readDir(u, { withFileTypes: true })) { if (f.name === "node_modules" || (rel === "jobs/" && f.name === "probes")) continue; const at = new URL(f.name + (f.isDirectory() ? "/" : ""), u); if (f.isDirectory()) look(at, `${rel}${f.name}/`); else if (/\.(ts|yml|sql)$/.test(f.name) && /twse\.com\.tw/.test(readText(at, "utf8"))) readers.push(`${rel}${f.name}`); } };
  for (const d of ["supabase/", "jobs/", ".github/workflows/"]) look(new URL(`../${d}`, import.meta.url), d);
  const consts = src("supabase/functions/_shared/constituents.ts"), twAddr = [...new Set(consts.match(/https?:\/\/[^\s"'`]*twse\.com\.tw[^\s"'`]*/g) ?? [])];
  ck(`README: the list kept off the screens, in ${S.length} sentences (${said.map((x, i) => `${i + 1} ${x}`).join(", ")}), and one job reads TWSE's open data (${readers.length} file${readers.length === 1 ? "" : "s"} outside jobs/probes/ name twse.com.tw${readers.length ? `: ${readers.join(", ")}` : ""}; its addresses ${twAddr.join(" ") || "none"})`,
    said.every(Boolean) && JSON.stringify(readers) === JSON.stringify(["supabase/functions/_shared/constituents.ts"]) && JSON.stringify(twAddr) === JSON.stringify(["https://openapi.twse.com.tw/robots.txt", "https://openapi.twse.com.tw/v1/opendata/t187ap03_L"]), { missing: S.filter((_, i) => !said[i]), readers, twAddr });
  ck(`the code: each reader the README names leaves TWSE's rows out, its whole query as before but for that filter and, in three, the list last in its order (${code.map(([k, v]) => `${k} ${v}`).join("; ")}; ${n} such filters in all), news alerts' currencies and the wide lists' alerts as before; and sim/logic.test.ts [SP] measures them (${logic.includes("[SP] IDX-4a-1, TWSE's list on no screen yet")})`,
    code.every(([, v]) => v) && n === 9 && logic.includes("[SP] IDX-4a-1, TWSE's list on no screen yet"), code.filter(([, v]) => !v).map(([k]) => k));
}

console.log("\n[TIE] TIE-1 (9 Dec 2026): what README.md says of a name in two lists, read whole, held to the code, sim/sql/tie-order.test.cjs and sim/logic.test.ts [TIE]");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const api = src("supabase/functions/api/index.ts"), news = src("supabase/functions/_shared/newsalerts.ts"), row = src("supabase/functions/_shared/watchrow.ts");
  const logic = src("sim/logic.test.ts"), sql = src("sim/sql/package.json"), tie = src("sim/sql/tie-order.test.cjs");
  const S = [
    "**A name in two lists, read whole** (since 9 Dec 2026, TIE-1). The readers that take every list's rows in pages of 1,000 order them by a unique key, the list last: NEWS › Results calendar by results date, symbol and list; the news alerts' companies (and with them the names of NEWS' tickers) and WATCHLIST by symbol and list. So where a page ends between a name's two rows, each still comes back once (a row written, moved by a new value of its order or deleted between the reads of two pages can still be missed or read twice: no order prevents that).",
    "Until then they ordered by date and symbol, or by symbol alone, and a name in two lists (the Nikkei 225 and TOPIX) whose two rows fell either side of a page's end could come back as one row twice and the other not at all: its lists then lacked one, and NEWS' ticker chips could lose the Nikkei 225's one-word name with its row (a headline that called the company by that word alone then got no chip for it).",
    "The results calendar's row for such a name now takes its name, sector, market cap and date (with Yahoo's conf./est. mark on it) from its row in the first of its lists in `NAME_ORDER` (the S&P 500, the Nikkei 225, the Nasdaq-100, TOPIX, …), as WATCHLIST names it: the Nikkei 225's before TOPIX's, the S&P 500's before the Nasdaq-100's (until then the row read first: the earlier date, and on one date whichever row the database returned first), and with that size whether it passes the USD 10bn+ filter.",
    "Its tooltip lists the lists in that order, \"NK225, TOPIX\" and \"SP500, NDX\", and the publishers it credits after them in the same order, \"(Nikkei, JPX · personal use)\" (until then in the order read).",
    "The news alerts' companies and the names on NEWS' ticker chips take the name the same way, and a company's size there is the larger of its rows', as before; so where a name's two rows are named differently, the headlines that match it, the news alerts they raise and its chips follow the first list's name.",
    "Nothing else on a screen changes. WATCHLIST reads the rows it read before (a watchlist's rows, 400 at most, are one page) and names a name as before; only where a name's two rows hold the same close date and the same quote time, or none, are its figures now those of the row whose list comes first in alphabetical order (NDX's, NK225's), where they were whichever row the database returned first.",
    // the checks' paragraph (sim/sql) and supabase/README.md's WATCHLIST, on the same change
    "read by the results calendar, the news alerts' companies and WATCHLIST as written: each row once, a name's lists all there and in `NAME_ORDER`, its name (and on the calendar its sector, size and date, with Yahoo's conf./est. mark on it) its first list's.",
  ];
  const supa = readText(new URL("../supabase/README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const supaS = "since TIE-1, 9 Dec 2026, it reads them by symbol and then list, a unique order, so where a page of 1,000 ends between a name's two rows each still comes back once; a watchlist's rows, 400 at most, are one page, so it reads the rows it read before, and only where a name's two rows hold the same close date and the same quote time, or none, are its figures now those of the row whose list comes first in alphabetical order (NDX's, NK225's), where they were whichever row the database returned first).";
  const said = S.map((s) => flat.includes(s));
  // the code the sentences describe: the three orders (their whole chains are [SP]'s), the calendar and the companies
  // taking a name's row and lists by NAME_ORDER, NAME_ORDER in the order the sentence gives, and the two checks run
  const fn = (t: string, head: string) => { const i = t.indexOf(head); return i < 0 ? "" : t.slice(i, t.indexOf("\n}\n", i)); };
  const earn = fn(api, "async function earnings(days: number) {"), uni = fn(news, "export async function loadUniverse(");
  const facts: Array<[string, boolean]> = [
    ["the calendar by results date, symbol and list", /\.order\("earnings_at"\)\.order\("symbol"\)\.order\("idx"\)\);/.test(earn)],
    ["its row and lists by NAME_ORDER, Yahoo's mark the row's", /oneRowPerName\(rows\)\.map\(\(\{ row: r, idxs \}\) =>/.test(earn) && /indices: idxs, mcapUsd, at: r\.earnings_at, estimate: r\.earnings_est \?\? null \};/.test(earn)],
    ["WATCHLIST's figures: the newest close, then quote, the first read on a tie", /if \(!o \|\| r\.d > o\.d \|\| \(r\.d === o\.d && \(r\.q_time \?\? ""\) > \(o\.q_time \?\? ""\)\)\) by\.set\(r\.symbol, r\);/.test(row)],
    ["the companies by symbol and list", /\.order\("symbol"\)\.order\("idx"\)\);/.test(uni)],
    ["their name and lists by NAME_ORDER, the larger size", /oneRowPerName\(rows\)\.map\(/.test(uni) && /name: r\.name, short: shortName\(r\.name\), mcapUsd: size\.get\(r\.symbol\) \?\? null, idxs/.test(uni)],
    ["WATCHLIST by symbol and list", /\.in\("symbol", syms\)\.neq\("idx", "TWSE"\)\.order\("symbol"\)\.order\("idx"\), \[/.test(api)],
    ["NAME_ORDER: the S&P 500, the Nikkei 225, the Nasdaq-100, TOPIX first", /export const NAME_ORDER = \["SP500", "NK225", "NDX", "TOPIX", /.test(row)],
    ["the database check run by npm test", /&& node --experimental-strip-types tie-order\.test\.cjs(?:"| &&)/.test(sql) && tie.includes("NAME_ORDER")],
    ["sim/logic.test.ts [TIE]", logic.includes("[TIE] TIE-1 (9 Dec 2026")],
  ];
  ck(`README: a name in two lists, read whole, in ${S.length} sentences (${said.map((x, i) => `${i + 1} ${x}`).join(", ")}), and supabase/README.md's WATCHLIST (${supa.includes(supaS)}); the code (${facts.map(([k, v]) => `${k} ${v}`).join("; ")})`,
    said.every(Boolean) && supa.includes(supaS) && facts.every(([, v]) => v), { missing: S.filter((_, i) => !said[i]), supa: supa.includes(supaS), code: facts.filter(([, v]) => !v).map(([k]) => k) });

  // What a unique order does, in every word written about it (the screens check of TIE-1's first build, B1): it does not
  // stop a page of 1,000 from ending between a name's two rows; it makes each of them come back once when one does. So
  // no README, no file of the server or the jobs and no check claims that the order keeps the two rows on one page (its
  // lines read as one, comment marks taken out). And where the code and the checks name what the calendar's row takes from
  // the row of its first list, they name Yahoo's mark with the name, sector, size and date (B2)
  const flatSrc = (t: string) => t.replace(/\n\s*(?:\/\/+|\*+(?!\/)|#)?[ \t]*/g, " ").replace(/\s+/g, " ");
  const files: string[] = ["README.md", "supabase/README.md"];
  const walk = (rel: string): void => {
    for (const f of (readDir(new URL(`../${rel}`, import.meta.url), { withFileTypes: true }) as unknown as Array<{ name: string; isDirectory: () => boolean }>)) {
      if (f.name === "node_modules") continue;
      if (f.isDirectory()) walk(`${rel}${f.name}/`); else if (/\.(ts|tsx|cjs|mjs|js|md)$/.test(f.name)) files.push(`${rel}${f.name}`);
    }
  };
  walk("supabase/functions/"); walk("jobs/"); walk("sim/");
  const cannot = new RegExp(["(?:cannot|can't|can not|could not|no page(?: boundary)? can) (?:split|straddle)", "cannot be (?:split|straddled)"].join("|"), "gi");
  const said2 = files.flatMap((f) => { const t = flatSrc(src(f)); return [...t.matchAll(cannot)].map((m) => `${f}: "…${t.slice(Math.max(0, m.index! - 60), m.index! + 60).trim()}…"`); });
  const tieHead = tie.slice(0, tie.indexOf("const { PGlite }")), mark = "conf./est. mark";
  const named: Array<[string, boolean]> = [
    ["watchrow.ts oneRowPerName", flatSrc(row).includes("which gives it its name (and on the results calendar its sector, size and date, with Yahoo's conf./est. mark on it)")],
    ["api/index.ts earnings", flatSrc(earn).includes("its name, sector, size and date (with Yahoo's conf./est. mark on it) are its row's in the list first in NAME_ORDER")],
    ["tie-order.test.cjs", flatSrc(tieHead).includes(`its name, sector, market cap and date (with Yahoo's ${mark} on it) from the first of them`)],
  ];
  ck(`no word says a unique order stops a page from splitting a name's two rows (${files.length} files read: ${said2.length} say so${said2.length ? ": " + said2.join("; ") : ""}); the calendar row's Yahoo mark named with its name, sector, size and date (${named.map(([k, v]) => `${k} ${v}`).join("; ")})`,
    files.length >= 150 && said2.length === 0 && named.every(([, v]) => v), { said2, named: named.filter(([, v]) => !v).map(([k]) => k) });
}

console.log("\n[TW] IDX-4a-2 (8 Dec 2026): what README.md and supabase/README.md say of TWSE's listed companies, read daily and priced, held to the code, the migration and sim/logic.test.ts [TW]; the requests a weekday worked out from the code");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " "), supa = readText(new URL("../supabase/README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const consts = src("supabase/functions/_shared/constituents.ts"), daily = src("supabase/functions/daily/index.ts"), yahoo = src("supabase/functions/_shared/yahoo.ts"), relay = src("supabase/functions/_shared/relay.ts");
  const live = src("jobs/live_check.ts"), wf = src(".github/workflows/stats-topix.yml"), logic = src("sim/logic.test.ts"), istats = src("supabase/functions/_shared/istats.ts");
  const MIG = "supabase/migrations/20261208000001_idx_twse.sql", mig = src(MIG);
  const migs = (() => { try { return readdirSync(new URL("../supabase/migrations/", import.meta.url)).filter((f) => f.endsWith(".sql")).sort(); } catch { return [] as string[]; } })();
  const num = (re: RegExp, t: string): number => Number(re.exec(t)?.[1] ?? NaN);
  // (a) the credit, in the Data sources table's Constituents row
  const A = "TWSE's listed companies: TWSE Open Data (`t187ap03_L`), read daily with the owner's go-ahead of 24 Nov 2026; its licence page was not read; a STAND-IN for TAIEX's members";
  const row = flat.slice(flat.indexOf("| Constituents |"), flat.indexOf("|", flat.indexOf("| Constituents |") + 17) + 1);
  ck(`README (a): the Constituents row of the data sources credits TWSE Open Data as a STAND-IN for TAIEX's members ("${A}"), and the code reads that dataset (${/export const TWSE_LIST = "https:\/\/openapi\.twse\.com\.tw\/v1\/opendata\/t187ap03_L";/.test(consts)})`,
    row.includes(A + " |") && /export const TWSE_LIST = "https:\/\/openapi\.twse\.com\.tw\/v1\/opendata\/t187ap03_L";/.test(consts) && /a STAND-IN for TAIEX's members/.test(consts), row.slice(0, 200));
  // (e) robots.txt first, no redirect: the code's two requests, in order, each redirect "manual", no fetchText
  const fn = consts.slice(consts.indexOf("export async function fetchTwse("), consts.indexOf("\n}\n", consts.indexOf("export async function fetchTwse(")));
  const reqs = [...fn.matchAll(/io\.fetch\((TWSE_[A-Z]+), \{ redirect: "(\w+)"/g)].map((m) => `${m[1]} ${m[2]}`);
  const E = "The daily read asks `openapi.twse.com.tw/robots.txt` first and follows no redirect.";
  const ms = (k: string) => num(new RegExp(`${k} = (\\d+)`), consts), floor = num(/export const TWSE_FLOOR = (\d+);/, consts);
  const E2 = `a 4xx other than 429 is no file; a 429, a 5xx, a redirect, no answer in ${ms("TWSE_ROBOTS_MS") / 1000} s, a file that is not text, a rule that disallows the list and a Crawl-delay over ${ms("TWSE_CRAWL_MAX_S")} s each mean no read that day. The list is asked once, ${ms("TWSE_GAP_MS") / 1000} s later (or the Crawl-delay's), and refused when it answers anything but a 2xx, is not JSON rows, holds fewer than ${floor.toLocaleString("en-US")} four-digit codes or more than one date.`;
  ck(`README (e): "${E}" and its refusals in the code's own figures ("…${E2.slice(0, 90)}…"): fetchTwse asks ${reqs.join(", then ")}, as those two addresses (${/export const TWSE_ROBOTS = "https:\/\/openapi\.twse\.com\.tw\/robots\.txt";/.test(consts)}), and calls no fetchText (which follows redirects)`,
    flat.includes(E) && flat.includes(E2) && JSON.stringify(reqs) === JSON.stringify(["TWSE_ROBOTS manual", "TWSE_LIST manual"]) && (fn.match(/io\.fetch\(/g) ?? []).length === 2 && !/fetchText\(/.test(fn) && /export const TWSE_ROBOTS = "https:\/\/openapi\.twse\.com\.tw\/robots\.txt";/.test(consts)
      && floor === 1038 && ms("TWSE_ROBOTS_MS") === 15000 && ms("TWSE_LIST_MS") === 30000 && ms("TWSE_CRAWL_MAX_S") === 30 && ms("TWSE_GAP_MS") === 3000 && logic.includes("robots.txt first and obeyed, no redirect followed"), { reqs, floor, said: [flat.includes(E), flat.includes(E2)] });
  // (c) no alert of its own, DATA HEALTH as every list job, a refusal is a note and the run stays ok
  const C = ["TWSE's list raises no alert of its own, and its rows are not on NEWS, WATCHLIST, search or the stock page yet; a watched Taiwan stock is alerted as before, under the name it had.",
    "Its two jobs count in DATA HEALTH as every list job does; a refused read is a note in the constituents job's detail and its run stays ok."];
  const katch = daily.slice(daily.indexOf("    } catch (e) {\n      if (name !== \"TWSE\")"), daily.indexOf("return parts.join(\"; \");", daily.indexOf("    } catch (e) {\n      if (name !== \"TWSE\")")));
  const twJobs = [...mig.matchAll(/cron\.schedule\('([a-z-]+)',\s*'[^']+',\s*\$c\$select monitor_call\('daily', 'job=[a-z]+&idx=TWSE[^']*'\)\$c\$\)/g)].map((m) => m[1]);
  ck(`README (c): "${C[0]}" "${C[1]}": in the code a refusal of TWSE's is caught, written as a note and never thrown (${katch !== "" && !/\bthrow\b/.test(katch)}); its two jobs are the migration's (${[...new Set(twJobs)].join(", ")}); no alert reads TWSE's rows (the [SP] filters; the news alerts' currencies name none), and sim/logic.test.ts [TW] measures the run and DATA HEALTH's tooltip after each refusal`,
    C.every((c) => flat.includes(c)) && katch !== "" && !/\bthrow\b/.test(katch) && katch.includes('sourceErr(`constituents:${name}`, note)') && JSON.stringify([...new Set(twJobs)]) === JSON.stringify(["monitor-flow-twse", "monitor-sectors-twse"])
      && !/TWSE/.test(/^export const CCY[^\n]*$/m.exec(src("supabase/functions/_shared/newsalerts.ts"))?.[0] ?? "TWSE") && logic.includes("DATA HEALTH, measured: after a read its tooltip says"), { said: C.map((c) => flat.includes(c)), twJobs });
  // (b) supabase/README.md: the schedules as the migration sets them
  const cronOf = (name: string): string => new RegExp(`perform cron\\.schedule\\('${name}',\\s*'([^']+)'`).exec(mig)?.[1] ?? "";
  const argOf = (name: string): string => new RegExp(`perform cron\\.schedule\\('${name}',\\s*'[^']+',\\s*\\$c\\$select monitor_call\\('daily', '([^']+)'\\)`).exec(mig)?.[1] ?? "";
  const body = mig.slice(mig.indexOf("function monitor_install_cron"), mig.indexOf("end $$", mig.indexOf("function monitor_install_cron"))), nSched = (body.match(/perform cron\.schedule\(/g) ?? []).length;
  const B = `- TWSE's listed companies (IDX-4a-2, \`20261208000001_idx_twse.sql\`): the constituents job (\`monitor-constituents\`, \`${cronOf("monitor-constituents")}\`) reads the list \`TWSE\` with the others, robots.txt first; \`monitor-flow-twse\` (\`${cronOf("monitor-flow-twse")}\`, \`${argOf("monitor-flow-twse")}\`) pulls its quotes on weekdays while Taipei trades, and \`monitor-sectors-twse\` (\`${cronOf("monitor-sectors-twse")}\`, \`${argOf("monitor-sectors-twse")}\`) names its sectors and English names after the shared \`monitor-sectors\` (\`${cronOf("monitor-sectors")}\`), which leaves its rows out. The installer (\`monitor_install_cron\`) sets ${nSched} schedules. TWSE's statistics and money flow run on GitHub with TOPIX's (\`stats-topix\`). No screen shows the list to everyone yet (IDX-10); since IDX-4b TAIEX's EQUITIES page shows it to the preview account.`;
  ck(`supabase/README.md (b): the schedules as the migration sets them (${["monitor-constituents", "monitor-flow-twse", "monitor-sectors-twse", "monitor-sectors"].map((n) => `${n} "${cronOf(n)}"`).join(", ")}; ${nSched} in the installer), the newest migration (${migs.at(-1)}, IDX-2σa's since 10 Dec 2026, which adds columns only), and the relay's line for TWSE's flow the same (${/name: "monitor-flow-twse", cron: "11,31,51 1-5 \* \* 1-5", job: "flow", idx: "TWSE"/.test(relay)})`,
    supa.includes(B) && cronOf("monitor-flow-twse") === "11,31,51 1-5 * * 1-5" && argOf("monitor-flow-twse") === "job=flow&idx=TWSE" && argOf("monitor-sectors-twse") === "job=sectors&idx=TWSE&limit=400" && nSched === 47 && migs.includes("20261208000001_idx_twse.sql") && migs.at(-1) === "20261210000001_member_sigma.sql"
      && /name: "monitor-flow-twse", cron: "11,31,51 1-5 \* \* 1-5", job: "flow", idx: "TWSE"/.test(relay), { has: supa.includes(B), nSched, newest: migs.at(-1) });
  // the live check's two parts, as supabase/README.md and README.md say them
  const marks = live.slice(live.indexOf('part("marks"'), live.indexOf('part("', live.indexOf('part("marks"') + 5));
  // (I4br-W1: TAIEX's EQUITIES page has shown TWSE's list to the preview account since IDX-4b: no screen of everyone's)
  const M1 = "request (not TWSE's list, which no screen of everyone's shows yet and, since IDX-4b, TAIEX's EQUITIES page shows to the preview account: its rows are left out of this part, and a watched Taiwan stock is asked now as a name on no list); counts only.";
  const M2 = "booked closes and today's quotes, and TWSE's list (counts, times, and three of its symbols with their prices), which no screen of everyone's shows yet and, since IDX-4b, TAIEX's EQUITIES page shows to the preview account, the alerts";
  ck(`supabase/README.md: the live check's part marks leaves TWSE's list out (the code: ${(marks.match(/\.neq\("idx", "TWSE"\)/g) ?? []).length} such filter) and its part equities prints it as any list; README.md says so, and that a flow detail counts its quotes in TWD (the live check's words list has the clause: ${live.includes("in TWD")})`,
    supa.includes(M1) && supa.includes(M2) && (marks.match(/\.neq\("idx", "TWSE"\)/g) ?? []).length === 1 && flat.includes("The live check's part `marks` leaves the list out; its part `equities` prints the list's counts and times as for any list.") && live.includes("in TWD"), { M1: supa.includes(M1), M2: supa.includes(M2) });
  // LC-σ (IDX-3c, 11 Dec 2026): the live check's EQUITIES part counts each list's usable σ, as supabase/README.md says
  const M3 = "Since IDX-3c (11 Dec 2026) its EQUITIES part also says, for each list, how many rows carry a usable σ to their close (`n63` ≥ 60 and `sd63` > 0, as `usableSd` reads them) and to the close before (`n63x`, `sd63x`), each with the newest day those windows end (`to63`, `to63x`), in a read of its own: on a database from before IDX-2σa it says \"σ columns not in the database\" and every other line as before.";
  ck(`supabase/README.md: the live check's EQUITIES part counts each list's usable σ to its close and to the close before, with the newest days, and says "σ columns not in the database" where they are not (the code: ${/select\("idx,n63,sd63,to63,n63x,sd63x,to63x"\)/.test(live)}, ${/usableSd\(r\.sd63, r\.n63\)/.test(live) && /usableSd\(r\.sd63x, r\.n63x\)/.test(live)}, ${live.includes('"  σ columns not in the database"')})`,
    supa.includes(M3) && /select\("idx,n63,sd63,to63,n63x,sd63x,to63x"\)/.test(live) && /usableSd\(r\.sd63, r\.n63\)/.test(live) && /usableSd\(r\.sd63x, r\.n63x\)/.test(live) && live.includes('"  σ columns not in the database"') && /SIGMA_MIN = 60\b/.test(src("supabase/functions/_shared/sigma.ts")), { M3: supa.includes(M3) });
  // (the re-check of slice 10) a σ line is printed per list of the σ read's own rows, and "no rows" where the part's first
  // read has none: with no rows at all, no σ count (sim/logic.test.ts runs it so)
  const M4 = "Only a list with rows gets a σ line: where the table has no rows at all, the part says \"no rows\" and no σ count.";
  const sgPart = live.slice(live.indexOf("// LC-σ (IDX-3c"), live.indexOf('await part("alerts"'));
  const perList = /for \(const r of sg\) \{ const a = lists\.get\(r\.idx\) \?\? \[\]; a\.push\(r\); lists\.set\(r\.idx, a\); \}/.test(sgPart) && /for \(const \[idx, rs\] of \[\.\.\.lists\]\.sort\(\)\) \{/.test(sgPart) && live.includes('if (!by.size) console.log("  no rows");');
  ck(`supabase/README.md: "${M4}" (${supa.includes(M4)}): the live check prints a σ line for each list of the σ read's rows and "no rows" where the first read has none (${perList})`, supa.includes(M4) && perList, { M4: supa.includes(M4), perList });
  // LC-IDX2 (11 Dec 2026): the live check's EQUITIES part prints NDX's caps and shares of five fixed symbols and each
  // list's rows with no sector, from its own first read; README.md and supabase/README.md say so, held to the code that
  // stores what is printed (constituents.ts, istats.ts), the FLOW figure it follows (api/index.ts, Equities.tsx) and
  // sim/logic.test.ts LC-IDX2, which runs the part
  const M5 = "Since LC-IDX2 (11 Dec 2026) that part also prints, from its own first read, each list's rows with no sector (FLOW BY SECTOR's \"Other\") and their share of the list's turnover, and for NDX the caps as stored (Yahoo's `mcap`, US$ bn) and the shares of the caps in Nasdaq's list as stored (`weight`, which Contrib. uses) of GOOG, GOOGL, MSFT, AAPL and NVDA, each with its sum over the list's rows that carry one and the share of it GOOG and GOOGL take together.";
  const M6 = "Since LC-IDX2 (11 Dec 2026) it also says, from the part's first read (four more columns, no request of its own), how many of each list's rows have no sector, which FLOW BY SECTOR groups as \"Other\", and their share of the list's turnover, the figure FLOW sums; and for NDX, for five symbols fixed in the code (GOOG, GOOGL, MSFT, AAPL, NVDA), the caps as stored (`mcap`, Yahoo's, in US$ bn) and the shares of the caps in Nasdaq's list as stored (`weight`, each line's cap over the caps of the list, from which Contrib. and \"5 largest by cap share\" work out each company's share, counting it once: Nasdaq's caps themselves are not stored), a dash where a row has none, each sum over the list's rows that carry one, and the share GOOG and GOOGL take of it together.";
  const api = src("supabase/functions/api/index.ts"), eqView = src("web/src/views/Equities.tsx");
  const ixCode = /\bconst IDX2_FIVE = \["GOOG", "GOOGL", "MSFT", "AAPL", "NVDA"\] as const;/.test(live) && live.includes('select("idx,symbol,d,q_time,q_price,q_prev,quote_at,mcap,weight,sector,turnover,name")') && live.includes(' rows with no sector (FLOW\'s "Other"), ') && live.includes(" of the list's turnover") && live.includes("NDX caps (US$ bn, as stored: Yahoo's, mcap): ") && live.includes("NDX shares of the caps in Nasdaq's list (%, as stored: weight, which Contrib. uses): ");
  const ixStored = /weight: total \? \(caps\[i\] \/ total\) \* 100 : null/.test(consts) && /weight: c\.weight,/.test(istats) && /mcap: x\.marketCap,/.test(istats) && /turnover: x\.volume != null \? x\.volume \* px : null/.test(istats) && /const k = r\.sector \?\? "Other";/.test(api + src("supabase/functions/_shared/rules/company.ts")) && /const total = xs\.reduce\(\(a, x\) => a \+ \(x\.turnover \?\? 0\), 0\);/.test(eqView);
  ck(`README.md and supabase/README.md: the live check's EQUITIES part prints each list's rows with no sector and their share of the turnover, and NDX's caps (Yahoo's mcap) and shares in Nasdaq's list (weight) of five fixed symbols (said: ${flat.includes(M5)}, ${supa.includes(M6)}; the code: ${ixCode}; what is stored and what FLOW sums: ${ixStored}; sim/logic.test.ts runs it: ${logic.includes("LC-IDX2 (C1)")})`,
    flat.includes(M5) && supa.includes(M6) && ixCode && ixStored && logic.includes("LC-IDX2 (C1)") && logic.includes("LC-IDX2 keeps DB-R1's rules"), { M5: flat.includes(M5), M6: supa.includes(M6), ixCode, ixStored });
  // C1-FIX (R14, 11 Dec 2026): the same part prints each list's companies of two or more lines by R1 and NDX's GOOG and
  // GOOGL, from the stored name its first read now takes (never printed); both READMEs say so, held to the code (the
  // import of the shared rule, the name the page is sent, the fixed words) and to sim/logic.test.ts, which runs the part
  const M7 = "Since C1-FIX (11 Dec 2026) the same read also takes each row's stored name (`name`, the name the page is sent), read and never printed, and the part says for each list how many companies have two or more share lines by the rule the page and the server share (`_shared/rules/company.ts` R1) and how many lines they hold (\"NDX companies with two or more lines: 1 (2 lines)\"), and for NDX whether GOOG and GOOGL are one company (\"one company\", \"two companies\" or \"not both in the list\").";
  const M8 = "Since C1-FIX (11 Dec 2026) the same read also takes each row's stored name (`constituent_stats.name`, the name `index_stats` sends the page, on which R1 of `_shared/rules/company.ts` decides which lines are one company), read and never printed; from it the part says, for each list, how many companies R1 finds with two or more lines and how many lines they hold, and for NDX whether GOOG and GOOGL are one company (\"one company\", \"two companies\" or \"not both in the list\"): counts and fixed words only.";
  const c1Code = { rule: live.includes('import { companiesOf } from "../supabase/functions/_shared/rules/company.ts";') && live.includes('typeof r.name === "string" ? r.name : null'), words: live.includes(" companies with two or more lines: ") && live.includes("(${many.reduce((a, c) => a + c.length, 0)} lines)") && live.includes('"not both in the list" : one ? "one company" : "two companies"'), sent: /const COLS = "symbol,name,sector,/.test(api) && /name: c\.name_en \?\? c\.name,/.test(istats) };
  ck(`README.md and supabase/README.md: the live check's EQUITIES part prints each list's companies of two or more lines by R1 and the lines they hold, and whether NDX's GOOG and GOOGL are one company, from the stored name, read and never printed (said: ${flat.includes(M7)}, ${supa.includes(M8)}; the code: ${Object.entries(c1Code).map(([k, v]) => `${k} ${v}`).join(", ")}; sim/logic.test.ts runs it: ${logic.includes("C1-FIX (R14): the part \"equities\" prints")})`,
    flat.includes(M7) && supa.includes(M8) && Object.values(c1Code).every(Boolean) && logic.includes("C1-FIX (R14): the part \"equities\" prints"), { M7: flat.includes(M7), M8: supa.includes(M8), c1Code });
  // Taipei's dates, the TWD count, the sectors run: README.md's words held to istats.ts and daily/index.ts
  ck(`README: "A close of a \`.TW\` stock is dated by Taipei's day, and so is its money flow", and each flow detail counts the priced quotes in TWD: istats.ts dates .TW by Asia/Taipei (${/\.TW\$\/\.test\(symbol\) \? localDate\("Asia\/Taipei"/.test(istats)}) and writes the clause for TWSE alone (${/if \(idx !== "TWSE"\) return "";/.test(istats)}); the shared sectors run leaves TWSE's rows out (${/else q = q\.neq\("idx", "TWSE"\);/.test(daily)})`,
    flat.includes("A close of a `.TW` stock is dated by Taipei's day, and so is its money flow.") && flat.includes('each detail with how many of the priced quotes are in TWD ("1090 of 1090 in TWD")') && /\.TW\$\/\.test\(symbol\) \? localDate\("Asia\/Taipei"/.test(istats) && /if \(idx !== "TWSE"\) return "";/.test(istats) && /else q = q\.neq\("idx", "TWSE"\);/.test(daily)
      && flat.includes("`stats-topix` works out its statistics and money flow after TOPIX's") && /\|\| 'TOPIX TWSE' \}\} --mflow\$\{\{ github\.event_name == 'schedule' && ' --if-missing' \|\| '' \}\}$/m.test(wf) && /default: "TOPIX TWSE"/.test(wf));
  // (d) the requests a weekday, worked out from the code: the batch sizes of yahoo.ts, the flow's schedule, 1,092 names
  const batchOf = (f: string): number => num(/for \(let i = 0; i < symbols\.length; i \+= (\d+)\) \{\n {4}const batch = symbols\.slice\(i, i \+ \d+\);/, yahoo.slice(yahoo.indexOf(`export async function ${f}(`)));
  const sparkN = batchOf("spark"), quoteN = batchOf("quotes");
  const cronF = cronOf("monitor-flow-twse").split(" "), field = (f: string, lo: number, hi: number): number => f.split(",").reduce((a, p) => { const m = /^(\d+)-(\d+)$/.exec(p); return a + (m ? Number(m[2]) - Number(m[1]) + 1 : p === "*" ? hi - lo + 1 : 1); }, 0);
  const runs = cronF.length === 5 && cronF[2] === "*" && cronF[3] === "*" && cronF[4] === "1-5" ? field(cronF[0], 0, 59) * field(cronF[1], 0, 23) : NaN;
  const N = 1092, sLimit = num(/limit=(\d+)/, argOf("monitor-sectors-twse")), ceil = (a: number, b: number) => Math.ceil(a / b);
  const stats = ceil(N, sparkN) + ceil(N, quoteN), mflow = ceil(N, quoteN), flow = runs * ceil(N, quoteN), total = stats + mflow + flow, crumbs = 2 * runs, prof = sLimit + 2 + ceil(sLimit, quoteN);
  const D = [
    `| statistics (\`stats-topix\`, the run that does TWSE's part): ${ceil(N, sparkN)} spark requests and ${ceil(N, quoteN)} quote requests | ${stats} |`, `| money flow (\`stats-topix --mflow\`, the same run): ${mflow} quote requests | ${mflow} |`,
    `| flow (\`monitor-flow-twse\`): ${runs} runs × ${ceil(N, quoteN)} quote requests | ${flow} |`, `| **Yahoo, total** | **${total}** |`,
    `| Yahoo's cookie and crumb: 2 each time a run holds none younger than 25 minutes (each flow run; \`stats-topix\` each 25 minutes) | at most ${crumbs}, and 2 for each 25 minutes of TWSE's part of \`stats-topix\` |`,
    `| profiles and names (\`monitor-sectors-twse\`, every day): a profile request for each name without a sector and a quote request for each 100 without an English name, of ${sLimit} names at most, and its cookie and crumb | at most ${prof} a day until every name has a sector (about three days), then at most 3 while a name has no English name |`,
    `| TWSE (\`monitor-constituents\`, every day): robots.txt, then the list | ${(fn.match(/io\.fetch\(/g) ?? []).length} |`];
  const P = `The requests TWSE's list adds, worked out from the code (the batch sizes in \`_shared/yahoo.ts\`: ${sparkN} names a spark request, ${quoteN} a quote request; the schedules in \`20261208000001_idx_twse.sql\`), for ${N.toLocaleString("en-US")} names:`;
  const crumbAge = num(/Date\.now\(\) - crumbCache\.at < (\d+) \* 60e3/, yahoo);
  ck(`README (d): the requests a weekday, worked out from the code: ${N} names in spark batches of ${sparkN} and quote batches of ${quoteN} (yahoo.ts), the flow ${runs} times a weekday ("${cronOf("monitor-flow-twse")}"), sectors of ${sLimit} names a day: statistics ${stats}, money flow ${mflow}, flow ${flow}, Yahoo ${total}; cookie and crumb at most ${crumbs} (kept ${crumbAge} minutes); profiles at most ${prof}; TWSE ${(fn.match(/io\.fetch\(/g) ?? []).length} (${D.filter((d) => !flat.includes(d)).length} of ${D.length} rows not in the table)`,
    flat.includes(P) && D.every((d) => flat.includes(d)) && sparkN === 20 && quoteN === 100 && runs === 15 && total === 242 && crumbAge === 25 && flat.includes(`(about ${N.toLocaleString("en-US")} of 1,098 rows on 29 Nov 2026`) && flat.includes(`pulled ${runs} times while Taipei trades`),
    { missing: D.filter((d) => !flat.includes(d)), P: flat.includes(P), sparkN, quoteN, runs, sLimit });
  ck(`README: the paragraph names its checks ("\`sim/logic.test.ts\` [TW] runs the jobs in a stand-in world and \`sim/readme.test.ts\` [TW] holds these sentences and the table below to the code"), and both sections exist`,
    flat.includes("`sim/logic.test.ts` [TW] runs the jobs in a stand-in world and `sim/readme.test.ts` [TW] holds these sentences and the table below to the code.") && logic.includes('console.log("\\n[TW] IDX-4a-2'));
}

console.log("\n[I4b] IDX-4b (9 Dec 2026, C/idx-workorder.md §3.5): the README's sentences (a), (b) and (c) on STAND-IN (live's badge on both layouts, in no words: rule 16), SHORT INTEREST's reason and TAIEX's page, each held to the check or the code that makes it true; Help's STAND-IN row; the licence page's try of IDX-4c in the probe entry");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const run = src("web/e2e/run.cjs"), sw = src("web/e2e/standin-words.cjs"), pe = src("web/e2e/phone-equities.cjs"), room = src("web/e2e/ixroom.cjs"), lc = src("web/e2e/local-copy.cjs"), logic = src("sim/logic.test.ts");
  const idx = src("web/src/lib/indices.ts"), daily = src("supabase/functions/daily/index.ts"), cons = src("supabase/functions/_shared/constituents.ts");
  // (a), since IDX-4b's third round: STAND-IN is live's badge on both layouts and said in no words. The words IDX-4b
  // first drew had a second blocking finding on each layout (rule 16: the computer's strip, I4b2-L1 after I4b-strip;
  // the phone's line under the title, I4b3-L1 after I4b2-L2), so both went back to live's behaviour: the phone's head
  // and the computer's badge are main's, and no file of the page draws or exports the words. TAIEX's page for the
  // preview account only
  const A = "STAND-IN stays live's badge on both layouts in this slice and is said in no words: after the as-of words under EQUITIES' title on a phone and in the panels' heads on a computer, its tooltip the index's note (\"The KOSPI 200's members stand in for the KOSPI's, whose count is not read here.\").";
  const A1 = "Words for it, a second line under a phone's title and a computer's strip, were tried and left out: in the layout checks of 9 Dec 2026 they drew the head or the strip taller than live's for a frame. TAIEX's page, built on TWSE's listed companies, is shown to the preview account only until it is switched on.";
  const eq = src("web/src/views/Equities.tsx"), ph = src("web/src/views/EquitiesPhone.tsx"), labels = src("web/src/lib/labels.ts"), css = src("web/src/styles/tokens.css");
  const BADGE = '<span className="badge proxy" title={sp.statsNote}>STAND-IN</span>';   // (since STALE-2's review the page of the statistics' own list, `sp`)
  // (since ERR-2's review the as-of words give way to the statistics' failure, in warn colour, as MARKETS' and RATES' heads)
  const phHead = ph.includes(`<Screen title={TAB.equities} subBelow sub={<>{of || (emptyOf(st) === "answered" ? "" : emptyOf(st) === "failed" ? <span className="warn">{st.error}</span> : "loading…")}{sp.statsNote && ${BADGE}}</>}`);
  const eqBadge = eq.includes(`const standIn = sp.statsNote ? ${BADGE} : null;`) && (eq.match(/\{standIn\}/g) ?? []).length >= 5;
  const stripLine = eq.includes('<div className="c12">{toggle}<PeriodBar period={period} onPeriod={setPeriod} sigmaWindow={sigmaWindow} onSigmaWindow={setSigmaWindow} />{s && <PricedCount idx={s.idx} rows={s.rows} members={s.members} />}</div>');
  const allWeb = (d: string): string[] => readdirSync(new URL(`../web/src/${d}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? allWeb(`${d}${e.name}/`) : /\.(ts|tsx|css)$/.test(e.name) ? [src(`web/src/${d}${e.name}`)] : []));
  const WORDS = /standInNote|standInLong|standInShort|STAND_IN_PHONE|STAND_IN_SHEET|StripStandIn|PhoneStandIn|\bsi-(?:ph|line|badge)\b|\bix-si\b|eq-standin|for the index's members|stand in for the index's\b/g;
  const wordsLeft = [...new Set(allWeb("").flatMap((t) => t.match(WORDS) ?? []))], siFile = readdirSync(new URL("../web/src/components/", import.meta.url)).filter((n) => /^StandIn\./.test(n));
  const NOTES = { kospi: "The KOSPI 200's members stand in for the KOSPI's, whose count is not read here.", taiex: "Companies from TWSE's list of listed companies (TWSE Open Data) stand in for TAIEX's members, whose count is not read here." };
  const notesOk = Object.entries(NOTES).every(([id, n]) => idx.includes(`{ id: "${id}", `) && new RegExp(`\\{ id: "${id}", [^\\n]*statsNote: "${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(idx));
  const TW = "its STAND-IN badge's tooltip says \"Companies from TWSE's list of listed companies (TWSE Open Data) stand in for TAIEX's members, whose count is not read here.\"";
  const pages = /const BEHIND_SWITCH[^=]*= \[([^\]]*)\]/.exec(idx)?.[1] ?? "", everyone = /export const INDEX_PAGES_FOR_EVERYONE[^=]*= \[([^\]]*)\]/.exec(idx)?.[1];
  const oldSaid = ["STAND-IN is said in words", "for the index's members ›", "the phone's line is drawn only where", "in every frame drawn", "‹M› companies from TWSE's list"].filter((x) => flat.includes(x));
  ck(`README (a): "${A.slice(0, 70)}…": the phone's head is main's, the as-of words then the badge titled the index's note (${phHead}); the computer's badge main's, in the panels' heads (${eqBadge}), and the strip main's (${stripLine}); no words for STAND-IN left in web/src (${wordsLeft.join(", ") || "none"}; StandIn files ${siFile.join(", ") || "none"}); KOSPI's and TAIEX's notes the sentences the README quotes (${notesOk}); no sentence of the words left (${oldSaid.join("; ") || "none"}); TAIEX behind the switch (BEHIND_SWITCH [${pages}], INDEX_PAGES_FOR_EVERYONE [${everyone}])`,
    flat.includes(A) && flat.includes(A1) && flat.includes(TW) && phHead && eqBadge && stripLine && wordsLeft.length === 0 && siFile.length === 0 && notesOk && oldSaid.length === 0 && !/\.si-/.test(css) && !/STAND_IN_|standIn/.test(labels)
      && /"taiex"/.test(pages) && everyone === "" && /\{ id: "taiex", label: "TAIEX", symbol: "\^TWII", stats: "TWSE"/.test(idx), { a: flat.includes(A), a1: flat.includes(A1), tw: flat.includes(TW), phHead, eqBadge, stripLine, wordsLeft, siFile, notesOk, oldSaid });
  // (a)'s checks: standin-words on both layouts at every size, closed and INTRADAY, in both letters' tries; phone-equities
  // (the phone's badge and tooltip on every page, through ixroom's judge) and index-room (nothing of STAND-IN on the strip)
  // (since the layout re-check of 9 Dec 2026: the classic layout at 390 and 320 only, as its cases are; the strip with
  // nothing beside live's picks, σ legend and count, in either suite (its F2); TAIEX's head against main's tallest at
  // every width, I4b4-L1)
  const A2 = "`e2e/standin-words.cjs` holds that NASDAQ COMP, KOSPI, SHANGHAI COMP and TAIEX say STAND-IN with live's badge only, its tooltip the index's note, and that a phone's head is as tall as main's as-of line draws it, on a computer at 1,440 x 900, 1,366 x 768 and 1,280 x 720 with text AUTO, S, M, L and XL, scrolling and one-screen, and on phones 430, 393, 390 and 320 px wide in a browser's tab and the Home Screen app (the classic layout at 390 and 320), with the market closed and INTRADAY, some of these also in DejaVu Sans and with letters 0.5 px wider; that the strip holds nothing beside live's picks, σ legend and count; and that TAIEX's head on a phone is no taller than the tallest of main's pages' in the same layout and state, at those widths and at every whole px from 320 to 430. `e2e/phone-equities.cjs` holds the phone's badge and its tooltip on every page, and `e2e/index-room.cjs` nothing on a computer's strip beside live's picks, σ legend and count.";
  const SW_CASES = 'const cases = [["tab 430", PH(430, 932), "tab"], ["tab 393", PH(393, 852), "tab"], ["tab 390", PH(390, 844), "tab"], ["tab 320", PH(320, 568), "tab"], ["frame 430", PH(430, 932), "frame"], ["frame 393", PH(393, 852), "frame"], ["frame 390", PH(390, 844), "frame"], ["frame 320", PH(320, 568), "frame"], ["classic 390", PH(390, 844), "classic"], ["classic 320", PH(320, 568), "classic"]];';
  const windows = sw.includes('const SIZES = [[1440, 900], [1366, 768], [1280, 720]].flatMap(([w, h]) => ["AUTO", "S", "M", "L", "XL"].flatMap((size) => [false, true].map((compact) => ({ w, h, size, compact }))));') && sw.includes(SW_CASES)
    && sw.includes("cases.flatMap(([n, o, l]) => [{ n, o, l, live: false }, { n, o, l, live: true }])") && /wide: "dejavu"/.test(sw) && /wide: "spaced"/.test(sw);
  const judged = /if \(s\.tip !== NOTE\[id\]\) bad\.push/.test(sw) && /head \$\{s\.drawn\} px drawn, \$\{s\.main\} px with live's as-of line/.test(sw) && /s\.badges\.every\(\(t\) => t === NOTE\[id\]\)/.test(sw) && /const wordsBad = /.test(sw);
  // the strip's other words (both suites), and TAIEX's head against main's seven as-of lines at every width
  const EXTRA = 'rest.querySelectorAll(".pick, .legend, .ix-cnt").forEach((e) => e.remove());';
  const extraOk = sw.includes(EXTRA) && /if \(s\.stripExtra\) bad\.push/.test(sw) && room.includes('r.querySelectorAll(".pick, .legend, .ix-cnt").forEach((e) => e.remove());') && /if \(S\.extra\) bad\.push/.test(room);
  const taiexScan = sw.includes('const MAIN_FORMS = [["TOPIX", false], ["NK225", false], ["SP500", false], ["NDX", true], ["KOSPI200", true], ["HSI", false], ["SSE180", true]];') && sw.includes("for (let w = 320; w <= 430; w++) {")
    && sw.includes('const scans = ["tab", "frame"].flatMap((l) => [false, true].flatMap((live) => [null, "dejavu", "spaced"].map((wide) => ({ l, live, wide }))));') && /s\.drawn > s\.max \+ 0\.5 \|\| s\.own > s\.maxLong \+ 0\.5/.test(sw) && /tx\.drawn > Math\.max\(\.\.\.peers\) \+ 0\.5/.test(sw);
  const roomOk = /const STAND = new Set\(\["ixic", "kospi", "sse", "taiex"\]\)/.test(room) && /S\.tip !== NOTE\[id\]/.test(room) && /else if \(!phone\) \{ if \(S\.words\) bad\.push\(`STAND-IN on the strip/.test(room) && /if \(S\.words\) bad\.push\("STAND-IN in words in the head/.test(room);
  const ir = src("web/e2e/index-room.cjs");
  // since IDX-4b's fix round (PR #101's run 48410824028: standin-words and index-room, side by side in part 3, both
  // stopped at six minutes on both tries) the file's checks are two suites, as limit-chip.cjs's are: standin-words, the
  // file alone (STAND-IN on a computer, SHORT INTEREST), and standin-words-2 (STAND-IN on a phone, TAIEX's head at every
  // width, the switch), each of its five sections in one of the two and none in neither
  const sw2 = src("web/e2e/standin-words-2.cjs"), gates = (n: number) => (sw.match(new RegExp(`^  if \\(PART === ${n}\\) (?:\\{|console\\.log\\()`, "gm")) ?? []).length;
  const split = run.includes('{ name: "standin-words-2", needs: ["mock"] }') && /^process\.env\.STANDIN_WORDS_PART = "2";\nrequire\("\.\/standin-words\.cjs"\);$/m.test(sw2)
    && sw.includes("const PART = ({ 2: 2 })[process.env.STANDIN_WORDS_PART] ?? 1;") && gates(1) === 3 && gates(2) === 5;
  ck(`README (a)'s checks: "${A2.slice(0, 70)}…": standin-words in run.cjs (${run.includes('{ name: "standin-words", needs: ["mock"] }')}) and, since its fix round, its second half standin-words-2, which runs the same file's other sections (${split}: ${gates(1)} gated to the first, ${gates(2)} to the second, headings included), its pages, windows and phones (${windows}), the badge, its tooltip, the head against main's form and the words judged (${judged}); the strip's other words judged in both suites (${extraOk}); TAIEX's head against main's seven at every width from 320 to 430 and against the stand-in pages as drawn (${taiexScan}); phone-equities and index-room judge by ixroom, which fails words in the head or on the strip and a badge whose tooltip is not the note (${roomOk})`,
    flat.includes(A2) && run.includes('{ name: "standin-words", needs: ["mock"] }') && split && /const PAGES = \["ixic", "kospi", "sse", "taiex"\];/.test(sw) && windows && judged && extraOk && taiexScan && roomOk && /require\("\.\/ixroom\.cjs"\)/.test(pe) && /judge\(id, s, phone/.test(pe) && /require\("\.\/ixroom\.cjs"\)/.test(ir) && /judge\(id, s, false/.test(ir),
    { a2: flat.includes(A2), split, gates: [gates(1), gates(2)], windows, judged, extraOk, taiexScan, roomOk });
  // I4b4-L1 (the layout re-check of 9 Dec 2026): TAIEX's line under EQUITIES' title on a phone keeps the list's id, as
  // every page's does there while the owner's Q1 is open, with no "names" after it (§3.5, A-10); its name there drew
  // that head a line taller than every page of live's at most phone widths. Held to the phone's code (both forms of the
  // line build on listWords) and to standin-words' scan above
  const TH = "Under EQUITIES' title on a phone its line keeps the list's id, as every page's does there while the owner decides: \"TWSE · closes of ‹d›\", with no \"names\" after it; its name, \"TWSE listed companies\", drew that head a line taller than every page of live's at most phone widths (the layout check of 9 Dec 2026).";
  const ID_LINE = flat.includes("and on a phone the line under EQUITIES' title (\"SP500 names\")");
  const phList = ph.includes('const listWords = s ? (s.idx === "TWSE" ? s.idx : `${s.idx} names`) : "";') && ph.includes("{listWords} · 1D at {fmtStamp(s.live.asOf)}") && ph.includes("`${listWords} · closes of ${fmtDate(s.asOf)}`");
  ck(`README: "${TH.slice(0, 90)}…": the phone's line builds on listWords, TWSE's id alone and every other list's "‹id› names", closed and INTRADAY (${phList}); the README's older sentence that the phone keeps the id there (${ID_LINE}); standin-words' scan (${taiexScan})`,
    flat.includes(TH) && phList && ID_LINE && taiexScan && !/indexName\(s\.idx\)/.test(ph), { th: flat.includes(TH), phList, ID_LINE, taiexScan });
  // (b): the sectors job names TWSE's sectors from Yahoo's classification mapped to GICS names (GICS_MAP, whose comment
  // says so); the list's own code, 産業別, goes to sector_local only (the reader's comment: "not shown"); no page reads
  // sector_local, and no file reads the codes' names
  const B = "Its sectors are Yahoo's, mapped to GICS names; TWSE's own industry codes are kept but not shown, their names not read.";
  const webSrc = (d: string): string[] => readdirSync(new URL(`../web/src/${d}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? webSrc(`${d}${e.name}/`) : /\.(ts|tsx)$/.test(e.name) ? [src(`web/src/${d}${e.name}`)] : []));
  const shown = webSrc("").filter((t) => /sector_local/.test(t)).length;
  const named = ["supabase/functions/api/index.ts", "supabase/functions/daily/index.ts", "supabase/functions/_shared/constituents.ts", "jobs/stats_topix.ts"].filter((f) => (src(f).match(/產業別/g) ?? []).length > (f.endsWith("constituents.ts") ? 2 : 0));
  ck(`README (b): "${B}": GICS_MAP is "Yahoo's (Morningstar) sectors mapped to the 11 GICS sector names" and names every list's but the S&P 500's sector (${/if \(r\.idx !== "SP500"\) upd\.sector = gs;/.test(daily)}); the constituents job keeps 產業別 in sector_local only (${/sector_local: r\.sector,/.test(daily)}; its comment "${/產業別 as the sector code \(stored in sector_local only:\s*\n?\s*\*?\s*not shown\)/.test(cons) ? "stored in sector_local only: not shown" : "not found"}"); no file of the page reads sector_local (${shown}) and no reader reads the codes' names (${named.join(", ") || "none"})`,
    flat.includes(B) && /\/\*\* Yahoo's \(Morningstar\) sectors mapped to the 11 GICS sector names\. \*\/\nconst GICS_MAP: Record<string, string> = \{/.test(daily) && /if \(r\.idx !== "SP500"\) upd\.sector = gs;/.test(daily) && /sector_local: r\.sector,/.test(daily)
      && /產業別 as the sector code \(stored in sector_local only:\s*\n?\s*\*?\s*not shown\)/.test(cons) && /sector: text\(x\["產業別"\]\) \|\| null/.test(cons) && shown === 0 && named.length === 0, { b: flat.includes(B), shown, named });
  // (c): the source line's claims (§0.1): the logic file's check of the files the page is built from, and the local
  // copy's of the site as published
  // (I4b-W2 (i): the code, its comments left out: the logic file strips them before it searches every file of web/src)
  const C = "Its source line credits TWSE Open Data and claims no licence: neither the code the page is built from (its comments left out) nor the site as published hold \"OGDL\", \"Open Government Data\", or a licence word, \"personal use\" or an eligibility clause near TWSE or TAIEX (`sim/logic.test.ts` [I4b] and `e2e/local-copy.cjs`).";
  ck(`README (c): "${C.slice(0, 80)}…": sim/logic.test.ts [I4b] searches every file of web/src, its comments left out (${/const FILES = webFiles\(""\);/.test(logic) && /const code = \(t: string\) => t\.replace\(\/\\\/\\\*/.test(logic)}; ${/ck\(`§0\.1 \(README \(c\)\)/.test(logic)}) and e2e/local-copy.cjs the built script (${/the site as published credits TWSE's list as "TWSE Open Data"/.test(lc)}), each for OGDL, Open Government Data and a licence word near TWSE`,
    flat.includes(C) && !flat.includes("neither the files the page is built from") && /const FILES = webFiles\(""\);/.test(logic) && /const code = \(t: string\) => t\.replace\(\/\\\/\\\*/.test(logic) && /ck\(`§0\.1 \(README \(c\)\)/.test(logic) && /OGDL\|Open Government Data\|政府資料開放/.test(logic) && /licen\[cs\]\|personal use\|full-delivery\|suspended\|eligib/.test(logic) && /the site as published credits TWSE's list as "TWSE Open Data"/.test(lc) && /OGDL\|Open Government Data\|政府資料開放/.test(lc) && /licen\[cs\]\|personal use\|eligib/.test(lc), { c: flat.includes(C) });
  // the probe entry: IDX-4c's tries of 30 Nov and 9 Dec 2026 (the orchestrator's runs of ix_terms, logs C/probes/
  // ix_terms_mon30.log and the run of 9 Dec; the same answers both times; nothing changes while TAIEX is NOT READ)
  const T = "Tried again for IDX-4c on 30 Nov 2026 (run 46488139714) and on 9 Dec 2026 (run 48193627405), with the same answers both times: `data.gov.tw`'s `robots.txt` answered 500 again (complete disallow: neither licence page was asked), `openapi.twse.com.tw`'s answered 404 (no file) and `swagger.json` 200, with no `info.license` and no operation naming the licence, in 10 of 14 requests: TAIEX NOT READ, so nothing changed.";
  const entry = flat.slice(flat.indexOf("- `ix_terms` (IDX-0e;"), flat.indexOf("- `ix_sox` (IDX-0e2;"));
  ck(`README: ix_terms' entry dates the licence page's tries of IDX-4c ("${T.slice(0, 80)}…"), and the constituents row still says the licence page was not read`, entry.includes(T) && flat.includes("its licence page was not read; a STAND-IN for TAIEX's members |"), { inEntry: entry.includes(T) });
  // I4b-W2 (iii): the older sentence on the STAND-IN notes, which since IDX-4b also covers TAIEX's (TWSE's list is not
  // established as narrower): each page's note says another list's rows stand in for the index's, whose count is not read
  const S3 = "The STAND-IN notes say another list's members stand in for the index's, \"whose count is not read here\".";
  const notes = [...idx.matchAll(/statsNote: "([^"]+)"/g)].map((m) => m[1]);
  ck(`README: "${S3}" (not "the narrower list"): each of the ${notes.length} notes in lib/indices.ts says another list stands in for the index's members or for the index's, whose count is not read here`,
    flat.includes(S3) && !flat.includes("the members of the narrower list") && notes.length === 4 && notes.every((n) => /^(The [^.]+'s members|Companies from TWSE's list [^.]+\)) stand in for (the )?[^.,]+'s( members)?, whose count is not read here\.$/.test(n)), { s3: flat.includes(S3), notes });
  // Help's STAND-IN row (slice 5; the verifier's TEST GAP, F2): the three pages only, TAIEX's clause comes in slice 11;
  // since IDX-4b's third round the designer's first sentence of W-11 alone (no words on screen to point to: rule 16)
  const help = src("web/src/components/Help.tsx").replace(/\s+/g, " ");
  const H = '["STAND-IN", "Another list\'s members stand in for an index\'s own, which the Monitor does not read: the Nasdaq 100\'s for the Nasdaq Composite, the KOSPI 200\'s for the KOSPI and the SSE 180\'s for the Shanghai Composite."]';
  const row = /\["STAND-IN", "[^"]*"\]/.exec(help)?.[0] ?? "";
  ck(`Help's STAND-IN row names the three pages only, NASDAQ COMP, KOSPI and SHANGHAI COMP (TAIEX's clause comes with its switch, slice 11): "${row.slice(14, 120)}…"`, row === H && !/TAIEX|TWSE|Taiwan/.test(row), { row });
  // I4br-W1 (the words re-check of 9 Dec 2026): TAIEX's EQUITIES page has shown TWSE's list to the preview account
  // since IDX-4b, so no sentence may say that no screen shows it ("which no screen shows yet", "no screen shows", "on
  // no screen", "shown on no screen", "not on any screen", "nowhere on screen", "shown nowhere", "not shown anywhere")
  // unless it says everyone's screens: "no screen of everyone's …" or "no screen shows the list to everyone …". Both
  // READMEs, and every string web/src draws (its code with the comments left out, as sim/logic.test.ts [I4b] reads
  // it); a sentence is about the list where it names TWSE, Taiwan, TAIEX or "the list" (the paper book's "no screen
  // that shows one account's book to another" and the preview's "no screens' file" are not)
  const NO_SCREEN = /\bno screens?\b|\bnot (?:shown |drawn )?on any screens?\b|\bnowhere on (?:the )?screens?\b|\b(?:shown|drawn) nowhere\b|\bnot (?:shown|drawn) anywhere\b/gi;
  const everyones = (t: string): boolean => /^no screens? of everyone's\b/i.test(t) || /^no screens? shows? (?:it|the list|TWSE's list) to everyone\b/i.test(t);
  const sentence = (t: string, i: number): string => { const before = t.slice(Math.max(0, i - 300), i), after = t.slice(i, i + 200), b = [...before.matchAll(/[.!?] (?=[A-Z*`"(])/g)].pop(), e = /[.!?] (?=[A-Z*`"(])/.exec(after); return before.slice(b ? b.index + 2 : 0) + (e ? after.slice(0, e.index + 1) : after); };
  const ofList = /TWSE|Taiwan|TAIEX|\.TW\b|\bthe list\b/i;
  const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
  const webNamed = (d: string): Array<[string, string]> => readdirSync(new URL(`../web/src/${d}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? webNamed(`${d}${e.name}/`) : /\.(ts|tsx)$/.test(e.name) ? [[`web/src/${d}${e.name}`, strip(src(`web/src/${d}${e.name}`))] as [string, string]] : []));
  const texts: Array<[string, string]> = [["README.md", src("README.md")], ["supabase/README.md", src("supabase/README.md")], ...webNamed("")];
  const said = texts.flatMap(([f, t]) => { const ft = t.replace(/\s+/g, " "); return [...ft.matchAll(NO_SCREEN)].filter((m) => ofList.test(sentence(ft, m.index))).map((m) => ({ f, at: ft.slice(m.index, m.index + 70), ok: everyones(ft.slice(m.index)) })); });
  const unq = said.filter((x) => !x.ok);
  ck(`no sentence of README.md, supabase/README.md or web/src's strings says no screen shows TWSE's list unless it says everyone's (I4br-W1; ${texts.length} files read): ${said.map((x) => `${x.f} "${x.at.slice(0, 40)}…" ${x.ok ? "everyone's" : "UNQUALIFIED"}`).join("; ") || "none"}`,
    unq.length === 0 && said.length > 0 && texts.length > 100 && texts.every(([, t]) => t.length > 0), { unqualified: unq });
}

console.log("\n[ST] ST-1 (8 Dec 2026): what README.md says of TOPIX's and TWSE's statistics on GitHub (since the merge with IDX-4a-2) is what stats-topix.yml, jobs/stats_deno.ts and jobs/lib/statsrun.ts do, and what the workflow's and statsrun.ts's comments say of it");
{
  const flat = (t: string) => t.replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const main = flat(src("README.md")), wf = src(".github/workflows/stats-topix.yml"), job = src("jobs/stats_deno.ts"), istats = src("supabase/functions/_shared/istats.ts");
  const from = main.indexOf("**TOPIX's and TWSE's statistics on GitHub**"), para = from >= 0 ? main.slice(from, main.indexOf("### When a closed market opens", from)) : "";
  // statsrun.ts imports nothing: loaded here as it is, to put the README's cases to it
  let SR: { DUE_UTC_MIN: number; dayStart: (ms: number) => number; causeOf: (e: unknown) => string; CAUSES: readonly string[] } | null = null;
  try { SR = createRequire(import.meta.url)("../jobs/lib/statsrun.ts"); } catch { /* the checks say so */ }
  const day = (at: string) => (SR ? new Date(SR.dayStart(Date.parse(at))).toISOString() : "");
  // the merge with IDX-4a-2 (8 Dec 2026): the run names TOPIX, then TWSE, unless others are typed, and the job works the
  // named lists in turn, reading job_runs for each list's two parts inside its loop; a failed list does not end the loop
  // (no break: the catch logs it, sets the exit code and the next list goes on); Tokyo closes at 15:30 there (06:30 UTC)
  // and Taipei at 13:30 there (05:30 UTC) in the session table, so 07:40 UTC is 70 and 130 minutes after them
  const sess = src("supabase/functions/_shared/sessions.ts"), loop = job.indexOf("for (const idx of idxs) {");
  const perList = loop > 0 && job.indexOf("doneSince([`stats-actions:${idx}`, `mflow-actions:${idx}`], since)") > loop && job.includes('const idxs = (args.length ? args : ["TOPIX"]) as IndexId[];')
    && wf.includes("jobs/stats_deno.ts ${{ github.event.inputs.indices || 'TOPIX TWSE' }} --mflow") && /^ {8}default: "TOPIX TWSE"$/m.test(wf);
  const goesOn = loop > 0 && !/\bbreak\b|\breturn\b/.test(job.slice(loop)) && /await logRun\(job, false, msg, t0\);\n {4}Deno\.exitCode = 1;\n {2}\}\n\}\s*$/.test(job);
  const at = (iso: string, tz: string) => { try { return new Date(iso).toLocaleTimeString("en-GB", { timeZone: tz, hour12: false }); } catch { return ""; } };
  const closes = sess.includes('{ id: "TSE", name: "Tokyo", tz: "Asia/Tokyo", sessions: [[hm(9), hm(11, 30)], [hm(12, 30), hm(15, 30)]]') && sess.includes('{ id: "TWSE", name: "Taipei", tz: "Asia/Taipei", sessions: [[hm(9), hm(13, 30)]]')
    && at("2026-12-08T06:30:00Z", "Asia/Tokyo") === "15:30:00" && at("2026-12-08T05:30:00Z", "Asia/Taipei") === "13:30:00" && !!SR && SR.DUE_UTC_MIN - (6 * 60 + 30) === 70 && SR.DUE_UTC_MIN - (5 * 60 + 30) === 130;
  // a part left out: the run asks Yahoo nothing for a list whose two parts are logged (it goes on to the next list before
  // any work); a read of job_runs that fails or throws gives null, said in fixed words, and both parts are done
  const skip = job.includes("if (!stats && !mflow) { console.log(`${idx}: already written since ${new Date(since).toISOString()}: nothing to do`); continue; }")
    && job.indexOf("continue; }") < job.indexOf("await computeIndexStats(");
  const unread = job.includes("if (done === null) console.log(`${idx}: today's runs could not be read, so the work is done again`);") && job.includes("return error ? null : new Set(") && job.includes("} catch { return null; }")
    && job.includes("const stats = !mflowOnly && !done?.has(`stats-actions:${idx}`), mflow = wantFlow && !done?.has(`mflow-actions:${idx}`);");
  // a part is logged as gone through only after its own work; a failure is logged not ok under the part's name
  const okAfter = job.indexOf("const detail = await computeIndexStats(idx, ") >= 0 && job.indexOf("await logRun(job, true, detail, t0);") > job.indexOf("const detail = await computeIndexStats(idx, ")
    && job.includes("if (mflow) { const d2 = await computeMoneyFlow(idx, (s) => console.log(\"  \" + s)); console.log(`mflow ${d2}`); await logRun(job, true, d2, t0); }") && job.includes("await logRun(job, false, msg, t0);");
  // (1) a scheduled run not before 07:40 UTC; a run started by hand at once, both parts, no read of job_runs (fix round,
  // ST1-B2: the sentence said "not before 07:40" of every run); asked for three times each weekday at the README's hours
  const crons = [...wf.matchAll(/^ {4}- cron: "([^"]+)"$/gm)].map((m) => m[1]), hours = crons.map((c) => /^(\d+) (\d+) \* \* 1-5$/.exec(c)).map((m) => (m ? `${m[2].padStart(2, "0")}:${m[1].padStart(2, "0")}` : "?"));
  const due = !!SR && SR.DUE_UTC_MIN === 7 * 60 + 40 && wf.includes('target=$(date -u -d "today 07:40" +%s)') && /^ {4}timeout-minutes: 360$/m.test(wf);
  // by hand: the workflow is named stats-topix and has workflow_dispatch (TOPIX TWSE by default, since IDX-4a-2); the wait is on a scheduled run
  // only; the run line passes --mflow always and --if-missing on a scheduled run only (so a hand run does both parts and
  // reads nothing of job_runs); a hand run's concurrency group is its own run id, so nothing holds it
  const byHand = /^name: stats-topix$/m.test(wf) && /^ {2}workflow_dispatch:\n {4}inputs:\n {6}indices:\n {8}description: [^\n]+\n {8}default: "TOPIX TWSE"$/m.test(wf)
    && /- name: Wait until 07:40 UTC\n {8}id: wait\n {8}if: github\.event_name == 'schedule'\n/.test(wf) && wf.includes("jobs/stats_deno.ts ${{ github.event.inputs.indices || 'TOPIX TWSE' }} --mflow${{ github.event_name == 'schedule' && ' --if-missing' || '' }}")
    && /^ {2}group: stats-topix-\$\{\{ github\.event_name == 'schedule' && 'schedule' \|\| github\.run_id \}\}$/m.test(wf) && job.includes("const since = dayStart(Date.now()), done = ifMissing ? await doneSince(");
  const timesSaid = para.includes("A scheduled run of `stats-topix` works out the statistics and money flow of TOPIX, then of TWSE's listed companies (since IDX-4a-2), on GitHub not before 07:40 UTC (16:40 in Tokyo, after the close; Taipei closes at 05:30 UTC); a run started by hand (Actions › stats-topix › Run workflow) goes at once, does both parts of each list it names (`TOPIX TWSE` unless others are typed) and does not read `job_runs`.")
    && !para.includes("works out TOPIX's statistics and money flow on GitHub") && !main.includes("**TOPIX's statistics on GitHub**") && perList && closes
    && para.includes("of the weekdays from 16 Nov to 8 Dec 2026, three had no TOPIX statistics") && para.includes(`so the run is asked for three times each weekday, at ${hours.slice(0, -1).join(", ")} and ${hours[hours.length - 1]} UTC.`);
  ck(`README: a scheduled run not before 07:40 UTC works out TOPIX, then TWSE's listed companies (Taipei's close 05:30 UTC); a run started by hand at once with both parts of each list it names (TOPIX TWSE unless typed) and no read of job_runs; asked for three times each weekday at the workflow's hours (${hours.join(", ")}; words ${timesSaid}, code ${due}, by hand ${byHand}, lists in turn ${perList}, closes ${closes})`, timesSaid && due && byHand && crons.length === 3, { crons });
  // (2) what a scheduled run reads first, the parts by name, since the last weekday's 07:40 UTC, a holiday a weekday
  const read = /db\.from\("job_runs"\)\.select\("job"\)\.in\("job", names\)\.eq\("ok", true\)\.gte\("at", new Date\(since\)\.toISOString\(\)\)/.test(job)
    && job.includes("doneSince([`stats-actions:${idx}`, `mflow-actions:${idx}`], since)") && job.includes("const since = dayStart(Date.now()), done = ifMissing ?")
    && wf.includes("jobs/stats_deno.ts ${{ github.event.inputs.indices || 'TOPIX TWSE' }} --mflow${{ github.event_name == 'schedule' && ' --if-missing' || '' }}");
  // each part left out is said (fix round: money flow done and the statistics not was left out without a word)
  const fixed = job.includes("console.log(`${idx}: already written since ${new Date(since).toISOString()}: nothing to do`)") && job.includes("console.log(`${idx}: statistics already written since ${new Date(since).toISOString()}: money flow only`)")
    && job.includes("else if (!mflow && wantFlow) console.log(`${idx}: money flow already written since ${new Date(since).toISOString()}: statistics only`)");
  const days = [day("2026-12-08T13:08:12Z"), day("2026-12-05T10:00:00Z"), day("2026-12-07T05:00:00Z"), day("2026-11-23T10:41:10Z"), day("2026-11-23T13:00:00Z")];
  const daysOk = JSON.stringify(days) === JSON.stringify(["2026-12-08T07:40:00.000Z", "2026-12-04T07:40:00.000Z", "2026-12-04T07:40:00.000Z", "2026-11-23T07:40:00.000Z", "2026-11-23T07:40:00.000Z"]) && !!SR && SR.dayStart.length === 1;
  const readSaid = para.includes("Any other scheduled run first reads `job_runs` for each list in turn: a part of that list (`stats-actions:‹list›`, `mflow-actions:‹list›`) that went through since the last weekday's 07:40 UTC is not done again, and the run says so in fixed words.")
    && para.includes("So a later run asks Yahoo nothing for a list whose two parts went through, and does again only a part that failed or that no run reached; a run that cannot read `job_runs` says \"‹list›: today's runs could not be read, so the work is done again\" and does both parts of that list.")
    && para.includes("A holiday in Tokyo or Taipei counts as a weekday: its first run works the statistics out again, as every run on a holiday did before, and the later ones do not.")
    && !para.includes("(`stats-actions:TOPIX`, `mflow-actions:TOPIX`)") && !para.includes("A Tokyo holiday counts as a weekday");
  ck(`README: a scheduled run first reads job_runs for each list in turn, for its two parts done since the last weekday's 07:40 UTC (the same day for every list: dayStart takes the time alone), asks Yahoo nothing for a list whose two parts went through, does both when job_runs cannot be read, and a holiday in Tokyo or Taipei is a weekday (words ${readSaid}, code ${read && fixed}, per list ${perList}, skip ${skip}, unread ${unread}, logged after the work ${okAfter}, days ${days.map((d) => d.slice(0, 16)).join(", ")})`, readSaid && read && fixed && perList && skip && unread && okAfter && daysOk, { days });
  // (3) a start whose wait would last 6 h or more, the job's limit, stops at once with a fixed note (fix round, ST1-B1:
  // the stop was at 5 h 30 min, and the words said such a start used to be cancelled, which was false from 01:41:19 to
  // 02:09:59 UTC; sim/logic.test.ts [ST] runs the step against live's on those starts)
  const early = wf.includes('if [ $((target - now)) -ge 21600 ]; then echo "too early: the wait until 07:40 UTC would last 6 h or more, the job\'s limit, so the statistics are left to a later run"; echo "go=false" >> "$GITHUB_OUTPUT"; exit 0; fi')
    && (wf.match(/^ {8}if: steps\.wait\.outputs\.go != 'false'$/gm) ?? []).length === 3 && /^ {4}timeout-minutes: 360$/m.test(wf) && 21600 === 360 * 60;
  const earlySaid = para.includes("A scheduled run that starts so early that its wait for 07:40 UTC would last 6 h or more, the job's limit, stops at once with a fixed note and leaves the day to a later run (3 Dec's run, which started at 00:21 UTC, waited six hours and was cancelled at the limit).")
    && !/5 h 30 min|used to be cancelled/.test(para) && !/5 h 30 min|19800|19,800/.test(wf);
  ck(`README: a start whose wait would last 6 h or more, the job's limit, stops at once with a fixed note (words ${earlySaid}, code ${early})`, earlySaid && early);
  // (4) a failure's cause in fixed words, the five of statsrun.ts in its order; the message to job_runs only
  const quoted = /the cause in fixed words alone: ((?:"[^"]+", )*"[^"]+" or "[^"]+") \(a read the database refused is "other"\); the message itself still goes to `job_runs` only, and the next list is still worked out \(the run then ends as failed\)\./.exec(para)?.[1] ?? "";
  const listed = [...quoted.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const cause = /console\.error\(`\$\{idx\}: failed`\);\n {4}console\.error\(`\$\{idx\}: cause: \$\{causeOf\(e\)\}`\);\n {4}await logRun\(job, false, msg, t0\);/.test(job)
    && !!SR && JSON.stringify(listed) === JSON.stringify(SR.CAUSES) && SR.causeOf(new Error("permission denied for table constituents")) === "other" && SR.causeOf(new Error("constituent_stats: permission denied")) === "a database write failed";
  const causeSaid = para.includes("A list that fails prints, on the line after \"‹list›: failed\", \"‹list›: cause: \" and the cause in fixed words alone:");
  ck(`README: a list that fails prints its cause on the next line in fixed words, the ${listed.length} statsrun.ts names in its order (${listed.join("; ")}), a refused read "other", and the next list still goes on, the run ending as failed (words ${causeSaid}, code ${cause}, goes on ${goesOn})`, causeSaid && cause && goesOn, { listed });
  // (5) a missed day filled by the next run that goes through: the newest close and the whole three-year breadth history
  const fill = /const sinceBreadth = new Date\(Date\.now\(\) - 3\.1 \* 365\.25 \* 86400e3\)/.test(istats) && /for \(const part of chunk\(bh, 1000\)\) \{ const \{ error: be \} = await db\.from\("breadth_history"\)\.upsert\(part, \{ onConflict: "idx,d" \}\)/.test(istats);
  const fillSaid = para.includes("A missed day is filled by the next run that goes through: it books the newest close and writes the whole three-year breadth history again.")
    && para.includes("`sim/logic.test.ts` [ST] and `sim/readme.test.ts` [ST] hold these sentences.") && src("sim/logic.test.ts").includes("[ST] ST-1 (8 Dec 2026)");
  ck(`README: a missed day is filled by the next run that goes through, the breadth history written whole (words ${fillSaid}, code ${fill})`, fillSaid && fill);
  // (6) scheduled runs one at a time, a newer held run taking an older one's place, which GitHub shows as cancelled
  const oneAtATime = /^concurrency:\n {2}group: stats-topix-\$\{\{ github\.event_name == 'schedule' && 'schedule' \|\| github\.run_id \}\}\n {2}cancel-in-progress: false$/m.test(wf);
  const oneSaid = para.includes("Scheduled runs go one at a time: while one runs, the next is held, and a newer one takes the held one's place, which GitHub marks as cancelled (grey in the Actions list).");
  ck(`README: scheduled runs go one at a time, a newer held run taking the held one's place, shown as cancelled (words ${oneSaid}, code ${oneAtATime})`, oneSaid && oneAtATime);
  // (7) the merge with IDX-4a-2 (8 Dec 2026): the table of the requests TWSE's list adds counts each part of stats-topix
  // once (55 + 11 and 11 for 1,092 names: [TW] (d) works them out from yahoo.ts); the sentence after it says when a
  // weekday asks for more, as the code does it: three scheduled runs, a later one leaving out a part logged as gone
  // through (logged only after the part's work), a failed part logged not ok and done again from its start by the next
  // scheduled run that gets to its work, a run that cannot read job_runs or started by hand doing both parts
  const rows = main.includes("| statistics (`stats-topix`, the run that does TWSE's part): 55 spark requests and 11 quote requests | 66 |") && main.includes("| money flow (`stats-topix --mflow`, the same run): 11 quote requests | 11 |")
    && !main.includes("| statistics (`stats-topix`): ") && !main.includes("| money flow (`stats-topix --mflow`): ");
  const after = main.includes("`stats-topix` is asked for three times each weekday (since ST-1), and the table counts each of its parts once: a later scheduled run that weekday asks Yahoo nothing for a part of TWSE's that `job_runs` logs as gone through since 07:40 UTC. A part that failed is not logged so, and a later scheduled run that weekday that gets to its work asks for it again, from its start; a scheduled run that cannot read `job_runs`, and a run started by hand, ask for both parts whatever was logged. Such a weekday asks for more: each such run asks again for the parts it does, 66 and 11 requests for both, as the table counts them.")
    && main.indexOf("| TWSE (`monitor-constituents`, every day): robots.txt, then the list |") < main.indexOf("`stats-topix` is asked for three times each weekday (since ST-1)");
  const fresh = /const detail = await computeIndexStats\(idx, \(s\) => console\.log\("  " \+ s\)\);/.test(job) && /await computeMoneyFlow\(idx, \(s\) => console\.log\("  " \+ s\)\)/.test(job);
  ck(`README: the table of TWSE's requests counts each part of stats-topix once (the run that does TWSE's part, the same run for money flow), and the sentence after it says when a weekday asks for more, as the code does (words ${rows && after}, three runs ${crons.length === 3}, per list ${perList}, skip ${skip}, logged after the work ${okAfter}, unread ${unread}, by hand ${byHand}, a part done from its start ${fresh})`,
    rows && after && crons.length === 3 && perList && skip && okAfter && unread && byHand && fresh);
  // (8) the workflow's own comments, held as README's are: TWSE's part is in the scheduled run, so the edge before which a
  // start after 01:40 UTC may still be cancelled (the wait stops at 6 h alone, the job's limit 360 minutes, so a start a
  // little after 01:40 waits under 6 h and its work comes on top) is not the 01:41:20 of TOPIX alone but later by TWSE's
  // part, as measured on GitHub; each list's parts read in turn; a hand run both parts of each list it names; Taipei's
  // close before a scheduled run's work
  const wfSaid = flat(wf.slice(0, wf.indexOf("\non:")).split("\n").map((l) => l.replace(/^#\s*/, "")).join(" "));
  const W = [
    "A start after 01:40 UTC waits as before ST-1, and one so soon after 01:40 that its wait and the rest of the job together pass six hours may still be cancelled at the limit, as before.",
    "The job's time outside the wait was 24 to 79 s in the 15 scheduled runs of 16 Nov-8 Dec 2026 that worked or failed, all of TOPIX alone (so starts before about 01:41:20 then); TWSE's part (since IDX-4a-2) adds its own time, which moves that edge later by as much: on GitHub it took 23 s in one hand run of TWSE alone (9 Dec 2026, run 48199469389, its step \"Statistics and money flow\"; to about 01:41:43) and 33 s in the first scheduled run of both lists (9 Dec 2026, run 48327632873, from TOPIX's last line in its log to TWSE's; to about 01:41:53), whose time outside the wait, 93 s, is above the 24 to 79 s of TOPIX alone, as a run of both lists;",
    "a scheduled run passes --if-missing: for each list in turn, a part job_runs logs as done since the day's 07:40 UTC (stats-actions:<list>, mflow-actions:<list>; a holiday counts as a weekday) is not done again (jobs/lib/statsrun.ts), so a later run works only on the parts an earlier one did not get through (on all of them when it cannot read job_runs);",
    "scheduled runs go one at a time (concurrency), so two runs that waited for the same 07:40 do not both do a part;",
    "--if-missing: it goes at once and does both parts of each list it names, as before ST-1.",
    "Taipei closes at 05:30 UTC, before a scheduled run works (07:40 UTC at the earliest); a run started by hand goes at once, even while Taipei trades."];
  const wfGone = ["one that starts before about 01:41:20 may still be cancelled", "so a later run works only when an earlier one did not", "do not both work;", "it goes at once and does both parts, as before", "before the run's first step ends", "(a Tokyo holiday counts as a weekday)", "not yet measured"].filter((s) => wfSaid.includes(s));
  const edge = early && Date.parse("2026-12-08T07:40:00Z") - 21600e3 === Date.parse("2026-12-08T01:40:00Z") && Date.parse("2026-12-08T01:40:00Z") + 80e3 === Date.parse("2026-12-08T01:41:20Z");
  // TWSE's part as GitHub measured it on 9 Dec 2026 (its run, job and step times and the job's log, read with gh api): the
  // hand run 48199469389 of TWSE alone, step "Statistics and money flow" 00:49:50 to 00:50:13; the first scheduled run of
  // both lists, 48327632873, TOPIX's last line ("mflow TOPIX") at 14:45:46.4046 and TWSE's ("mflow TWSE") at 14:46:19.3095
  // in its log, its job 14:44:54 to 14:46:28 and its wait step 14:44:55 to 14:44:56 (it started after 07:40: no wait).
  // Each moves the edge (07:40 less 6 h, plus 80 s) later by as much
  const secs = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 1e3;
  const hand = secs("2026-12-09T00:49:50Z", "2026-12-09T00:50:13Z"), both = Math.round(secs("2026-12-09T14:45:46.404Z", "2026-12-09T14:46:19.309Z"));
  const bothOut = secs("2026-12-09T14:44:54Z", "2026-12-09T14:46:28Z") - secs("2026-12-09T14:44:55Z", "2026-12-09T14:44:56Z");
  const moved = hand === 23 && both === 33 && bothOut === 93 && bothOut > 79
    && Date.parse("2026-12-08T01:41:20Z") + hand * 1e3 === Date.parse("2026-12-08T01:41:43Z") && Date.parse("2026-12-08T01:41:20Z") + both * 1e3 === Date.parse("2026-12-08T01:41:53Z");
  ck(`stats-topix.yml's comments: TWSE's part moves the edge of a start that may still be cancelled later than TOPIX's 01:41:20 (07:40 less 6 h, plus 80 s: ${edge}), by ${hand} s (one hand run of TWSE alone) and ${both} s (the first scheduled run of both lists, ${bothOut} s outside the wait) as measured on GitHub on 9 Dec 2026, to 01:41:43 and 01:41:53 (${moved}), parts read per list, a hand run both parts of each list it names, Taipei's close before 07:40 (${W.filter((w) => !wfSaid.includes(w)).length} of ${W.length} sentences missing, ${wfGone.length} old ones left; per list ${perList}, unread ${unread}, by hand ${byHand}, closes ${closes})`,
    W.every((w) => wfSaid.includes(w)) && wfGone.length === 0 && edge && moved && perList && unread && byHand && closes && due, { missing: W.filter((w) => !wfSaid.includes(w)), wfGone });
  // (9) statsrun.ts's own comments: the read per list, the two closes, one day of work for every list (dayStart takes the
  // time alone) and a holiday of either market a weekday
  const srSaid = flat(src("jobs/lib/statsrun.ts").split("\n").map((l) => l.replace(/^\s*(?:\/\/|\/\*\*|\*\/|\*)\s?/, "").replace(/\s*\*\/\s*$/, "")).join(" "));
  const S = [
    "each scheduled run first reads job_runs for each list in turn (TOPIX, then TWSE's listed companies since IDX-4a-2): a part of that list already done since the day's 07:40 UTC is not done again.",
    "The earliest the work may start: 07:40 UTC, 16:40 in Tokyo, an hour and ten minutes after Tokyo's close (two hours and ten minutes after Taipei's, 05:30 UTC).",
    "The start of the day of work a run at `nowMs` belongs to: the latest 07:40 UTC on a Monday to Friday at or before it, the same for every list. A holiday of a list's market (Tokyo's for TOPIX, Taipei's for TWSE's list) counts as a weekday like any other: its first run works that list's statistics out again (no new close is booked; the quotes are read again), as every run on a holiday did before, and the later runs that day do not."];
  const srGone = ["reads job_runs: a part already done", "an hour and ten minutes after the close.", "A Tokyo holiday counts as a weekday"].filter((s) => srSaid.includes(s));
  ck(`jobs/lib/statsrun.ts's comments: job_runs read for each list in turn, 07:40 UTC 70 minutes after Tokyo's close and 130 after Taipei's, the same day of work for every list, a holiday of either market a weekday (${S.filter((s) => !srSaid.includes(s)).length} of ${S.length} sentences missing, ${srGone.length} old ones left; per list ${perList}, closes ${closes}, one parameter ${!!SR && SR.dayStart.length === 1}, days ${daysOk})`,
    S.every((s) => srSaid.includes(s)) && srGone.length === 0 && perList && closes && daysOk, { missing: S.filter((s) => !srSaid.includes(s)), srGone });
}

{
  // OFF-1 (10 Dec 2026): index-room took 238 to 260 s of a suite's 360 on GitHub's slower runners that day (main's run
  // 48345681979: 151 and 155 s), and its 41 checks are two suites since, as limit-chip.cjs's and standin-words.cjs's
  // are: index-room, the file alone (1440x900 and 1366x768), and index-room-2 in part 1 (the rest). What the README says
  // of the split is held to the file: each of the file's layouts in exactly one half, the halves' counts as the README
  // gives them, and index-room-2 run by the runner in another part than index-room.
  const readme = readText(new URL("../README.md", import.meta.url), "utf8"), flat = readme.replace(/\s+/g, " ");
  const src = (f: string) => { try { return readText(new URL(`../web/e2e/${f}`, import.meta.url), "utf8"); } catch { return ""; } };
  const ir = src("index-room.cjs"), ir2 = src("index-room-2.cjs"), run = src("run.cjs");
  let halves: number[] = [];
  try {
    const sizes = /^const SIZES = (.*);$/m.exec(ir)?.[1] ?? "", more = /^const MORE = (\[[\s\S]*?\]\)\]);$/m.exec(ir)?.[1] ?? "", keep = /all\.filter\(\(c\) => (\(PART === 1\) === \([^\n]*\))\)\);$/m.exec(ir)?.[1] ?? "";
    const layouts = (part: number): number => {
      const all = new Function(`const SIZES = ${sizes}; const MORE = ${more}; const all = [...SIZES, ...MORE].map((c) => ({ ...c })); all.push({ w: 1440, h: 900, size: "AUTO", compact: false, members: false }); return all;`)() as Array<Record<string, unknown>>;
      return all.filter(new Function("PART", `return (c) => ${keep};`)(part) as (c: Record<string, unknown>) => boolean).length;
    };
    halves = sizes && more && keep ? [layouts(1), layouts(2)] : [];
  } catch { halves = []; }
  const PART_ONE = /^const PART_ONE = (\[[^\]]*\]);$/m.exec(run)?.[1] ?? "[]";
  const wired = ir.includes("const PART = ({ 2: 2 })[process.env.INDEX_ROOM_PART] ?? 1;") && /^process\.env\.INDEX_ROOM_PART = "2";\nrequire\("\.\/index-room\.cjs"\);$/m.test(ir2)
    && run.includes('{ name: "index-room-2", needs: ["mock"] }') && JSON.parse(PART_ONE).includes("index-room-2") && !JSON.parse(PART_ONE).includes("index-room");
  ck(`OFF-1: index-room's 41 checks are two suites, index-room-2 run in part 1 and index-room in part 3 (${wired}); the file's layouts split ${halves.join(" and ")}, ${halves.reduce((a, b) => a + b, 0)} in all, as the README gives them`,
    wired && halves.length === 2 && halves[0] + halves[1] === 41 && flat.includes(`\`index-room\` (${halves[0]}) and \`index-room-2\` (${halves[1]})`), { wired, halves });
  // OFF-5 (20 Dec 2026): layout-guard took 259 to 354 s of a suite's 360 on GitHub from 11 to 20 Dec, and in #116's run its
  // first try was stopped at 360 s; its checks are two suites since, as index-room's are: layout-guard, the file alone
  // (every screen at every size, the alert list, the statements' walks, the proofs), and layout-guard-2 in part 2
  // (EQUITIES' MOVERS of IDX-2σb and IDX-3c). Held here: the file's parts wired as the README says, each MOVERS block and
  // the part-2 exit behind its gate, and the README's counts of the halves (the browser runs print them)
  const lg = src("layout-guard.cjs"), lg2 = src("layout-guard-2.cjs");
  const partsOf = (n: string): string[] => { try { return JSON.parse(new RegExp(`^const ${n} = (\\[[^\\]]*\\]);$`, "m").exec(run)?.[1] ?? "[]"); } catch { return []; } };
  const p1 = partsOf("PART_ONE"), p2 = partsOf("PART_TWO");
  const wired5 = lg.includes("const PART = ({ 2: 2 })[process.env.LAYOUT_GUARD_PART] ?? 1;") && /^process\.env\.LAYOUT_GUARD_PART = "2";\nrequire\("\.\/layout-guard\.cjs"\);$/m.test(lg2)
    && run.includes('{ name: "layout-guard-2", needs: ["mock"] }') && p1.includes("layout-guard") && !p1.includes("layout-guard-2") && p2.includes("layout-guard-2");
  // each MOVERS block's heading and its opening line both behind the gate (the review of OFF-5: with only the headings held,
  // a block opened by a bare "{" again would run in both halves and this check still pass)
  const movers = (tag: string) => new RegExp(`\\n  if \\(PART === 2\\) console\\.log\\("\\\\n\\[${tag}[^\\n]*\\n  if \\(PART === 2\\) \\{\\n`).test(lg);
  const gated = [lg.includes("  if (PART === 1) for (const s of SIZES) {"), movers("IDX-2σb: EQUITIES' MOVERS"), movers("IDX-3c: NASDAQ 100's MOVERS"), lg.includes("  if (PART === 2) { await b.close();")];
  ck(`OFF-5: layout-guard's checks are two suites, layout-guard in part 1 and layout-guard-2 in part 2 (${wired5}); the sizes, each MOVERS block and the part-2 exit behind their gates (${gated.join(", ")}); the README gives the halves as 160 and 76`,
    wired5 && gated.every(Boolean) && flat.includes("`layout-guard` (160) and `layout-guard-2` (76)"), { wired5, gated, p1: p1.length, p2: p2.length });
}

console.log("\n[MS] IDX-2σa (10 Dec 2026): what supabase/README.md and README.md say of each index member's σ, held to the migration, sigma.ts, the statistics job, EQUITIES' route and sim/sql/member-sigma.test.cjs");
{
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const flat = (t: string) => t.replace(/\s+/g, " "), supa = flat(src("supabase/README.md")), readme = flat(src("README.md"));
  const FILE = "20261210000001_member_sigma.sql", mig = src(`supabase/migrations/${FILE}`), sig = src("supabase/functions/_shared/sigma.ts"), ist = src("supabase/functions/_shared/istats.ts");
  const api = src("supabase/functions/api/index.ts"), deno = src("jobs/stats_deno.ts"), pkg = src("sim/sql/package.json"), test = src("sim/sql/member-sigma.test.cjs");
  const cols = [...mig.matchAll(/^alter table constituent_stats add column if not exists ([a-z0-9]+) /gm)].map((m) => m[1]);
  const named = /export const MEMBER_SIGMA_COLS = \[([^\]]*)\] as const;/.exec(sig)?.[1]?.split(",").map((x) => x.trim().replace(/"/g, "")) ?? [];
  const min = Number(/export const SIGMA_N = 63, SIGMA_MIN = (\d+);/.exec(sig)?.[1] ?? NaN);
  const NOT = ", σ not stored: the database has no σ columns";
  const code = {
    cols: JSON.stringify(cols) === JSON.stringify(["sd63", "n63", "from63", "to63", "sd63x", "n63x", "from63x", "to63x"]) && JSON.stringify(named) === JSON.stringify(cols),
    rule: /export function memberSigma\(closes: Array<\{ d: string; close: number \}>\): MemberSigma \{\n {2}const s = sigmaStats\(closes, "price"\);/.test(sig),
    job: /\.\.\.memberSigma\(closes\.map\(\(x\) => \(\{ d: x\.d, close: x\.v \}\)\)\)/.test(ist) && ist.includes(`"${NOT}"`) && /^import \{ computeIndexStats, computeMoneyFlow \} from "\.\.\/supabase\/functions\/_shared\/istats\.ts";$/m.test(deno),
    route: /MEMBER_SIGMA_COLS\.join\(","\)/.test(api.slice(api.indexOf("async function indexStats("), api.indexOf("async function breadthHistory("))),
    test: pkg.includes("node --experimental-strip-types member-sigma.test.cjs") && test.includes(`const FILE = "${FILE}"`),
    // the migration's own comment on from63 says what this README says (sigma.ts sigmaStats: from is the 64th close back)
    from63: /^alter table constituent_stats add column if not exists from63 +date; +-- the window's first close \(none where the job holds fewer than 64 closes\)$/m.test(mig),
  };
  const S = [
    `- Each index member's σ (IDX-2σa, \`${FILE}\`): \`constituent_stats\` gains eight columns, nullable and with no default, under the names \`fn_table_stats\` gives the market table's: \`sd63\`, \`n63\`, \`from63\` and \`to63\`, the σ of the daily changes in per cent over the 63 sessions that end at the row's booked close \`d\`, the changes counted in it and its first and last close (\`from63\` none where the job holds fewer than 64 closes); and \`sd63x\`, \`n63x\`, \`from63x\` and \`to63x\`, the same for the 63 that end at the close before \`d\`.`,
    `The statistics job (\`computeIndexStats\`, which \`jobs/stats_deno.ts\` runs for TOPIX and TWSE's list on GitHub) works them out from the daily closes it already pulls, with \`_shared/sigma.ts\` \`memberSigma\` (\`sigmaStats\` on a price), a Taipei name's closes dated by its Taipei session as it books them, and makes no request more; a window of fewer than ${min} changes is stored all the same, and \`usableSd\` takes no σ from it.`,
    "The flow job's writes leave them as they are. `index_stats` sends the eight on each member row (MOVERS' rows too) under the same names, so a row is a `StatX` for `tableLastSession` and `usableSd(sd63, n63)` reads it as it stands; no screen reads them yet.",
    `On a database from before the file the job writes every other column, and its detail says so in words before the 429 count ("${NOT}"); the route answers without the eight. A server from before writes and reads none of them: a row it books then keeps a σ worked out for an earlier close, whose \`to63\` is not the row's \`d\`.`,
  ];
  const R = "And since 10 Dec 2026 (IDX-2σa, `member-sigma.test.cjs`) each index member's σ: every migration file applied in order and the σ file twice, adding eight columns and changing no row; the statistics job's and EQUITIES' route's own code run against it, each member's two windows `sigmaStats` on the closes the job pulled (booked after a close, and at their quotes during a session), at 59, 60 and 61 changes, with too few closes, for a Taipei name dated by its session and for a list of 1,201 names written in three parts of 500 rows; on the new database no request to Yahoo or to the database that the job of before did not make, and a write it refuses for any reason but a missing column stops the job as before; and rule S three ways.";
  ck(`supabase/README.md says what the eight columns hold, who writes them and what reads them, in the code's own names and figures (${S.filter((x) => supa.includes(x)).length} of ${S.length} sentences; the migration's columns ${cols.join(",") || "none"}, SIGMA_MIN ${min}; the code: ${Object.entries(code).map(([k, v]) => `${k} ${v}`).join(", ")}), and README.md names the database check (${readme.includes(R)})`,
    S.every((x) => supa.includes(x)) && readme.includes(R) && min === 60 && Object.values(code).every(Boolean), { missing: S.filter((x) => !supa.includes(x)).map((x) => x.slice(0, 80)), readme: readme.includes(R), code });
}

console.log("\n[S9] IDX-2σb (11 Dec 2026; C/idx-workorder.md §6.3 slice 9, the re-check's R1, R2 and R3 and I2br-W2): what README.md says of the 1D σ column in MOVERS and SCREENER, held to layout-guard's places, the page's tooltip, the order of the columns and the stylesheet's widths");
{
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const readme = src("README.md").replace(/\s+/g, " "), guard = src("web/e2e/layout-guard.cjs"), eq = src("web/src/views/Equities.tsx"), css = src("web/src/styles/tokens.css"), seed = src("supabase/migrations/20261107000002_seed.sql");
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"];
  // R1 (a plant of the re-check: a place of the guard's sentence changed, and every check passed): the sentence names the
  // guard's own places of the 1D σ block (its PLACES: window, text size, layout and whether the column is drawn), each
  // as it is, and no more; written place by place, it no longer reads as every window at every size (the re-check's
  // nine combinations), and 1179×540 is the least window that draws the one-screen layout at AUTO (said so)
  const gFrom = guard.indexOf("[IDX-2σb: EQUITIES' MOVERS"), ga = guard.indexOf("const PLACES = [", gFrom), gz = guard.indexOf("];", ga);
  let places: Array<[string, [number, number], { size: string; compact: boolean }, boolean]> = [];
  try { places = gFrom > 0 && ga > gFrom && gz > ga ? (new Function(`return ${guard.slice(ga + "const PLACES = ".length, gz + 1)}`))() : []; } catch { places = []; }
  const key = (oneScreen: boolean, size: string, w: string, col: boolean) => `${oneScreen ? "one-screen " : ""}${size === "AUTO" ? "AUTO" : `text ${size}`} ${w} ${col ? "drawn" : "none"}`;
  const want = places.map(([, [w, h], p, col]) => key(p.compact, p.size, `${w}×${h}`, col)).sort();
  const s0 = readme.indexOf("And since IDX-2σb (11 Dec 2026) it opens EQUITIES' MOVERS and SCREENER"), s1 = readme.indexOf("It also cuts, clips and covers", s0), said = s0 > 0 && s1 > s0 ? readme.slice(s0, s1) : "";
  const yesAt = said.indexOf("Where it draws it,"), noAt = said.indexOf("Where it does not,");
  const read = (part: string, col: boolean) => [...part.matchAll(/(in the one-screen layout )?at (AUTO|text (?:S|M|L|XL)) at ((?:\d{3,4}×\d{3,4}(?: \([^)]*\))?(?:,? and |, )?)+)/g)].flatMap((m) => [...m[3].matchAll(/\d{3,4}×\d{3,4}/g)].map((x) => key(!!m[1], m[2].replace("text ", ""), x[0], col)));
  const got = yesAt > 0 && noAt > yesAt ? [...read(said.slice(yesAt, noAt), true), ...read(said.slice(noAt), false)].sort() : [];
  const count = /with the widest figures the lists see \(`om_mock_wide`\) at (\w+) places, each of which says whether MOVERS draws the 1D σ column there/.exec(said)?.[1];
  const least = said.includes("1179×540 (the least window that draws that layout at AUTO)") && !readme.includes("(the least window that draws it)");
  ck(`R1: README's sentence on the guard names its ${places.length} places of the 1D σ block (it says "${count} places"), each with its window, text size, layout and whether the column is drawn, place by place (${got.length} named: ${got.join("; ") || "none"}); 1179×540 "the least window that draws that layout at AUTO" (${least})`,
    places.length >= 10 && JSON.stringify(got) === JSON.stringify(want) && words.indexOf(count ?? "") === places.length && least, { missing: want.filter((x) => !got.includes(x)), extra: got.filter((x) => !want.includes(x)), count });
  // R2 (a plant of the re-check: the example window's dates changed, and every check passed): the tooltip README quotes
  // is the page's own words (lib/membersigma.ts memberSigmaTip) for its dates, and its count is the changes between
  // them: a New York member's closes are NYSE's sessions, weekdays but the exchange's holidays (the seed's)
  const ex = /The cell's tooltip names the changes it is measured against, "(\d+) changes, (\d{1,2} \w{3} \d{4})–(\d{1,2} \w{3} \d{4})" \(a New York member's\), or "([^"]+)" where the window's first close is not stored, and says why a dash is one \("([^"]+)"; "([^"]+)"\)/.exec(readme);
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const iso = (s: string) => { const m = /^(\d{1,2}) (\w{3}) (\d{4})$/.exec(s); return m && MON.includes(m[2]) ? new Date(Date.UTC(+m[3], MON.indexOf(m[2]), +m[1])).toISOString().slice(0, 10) : ""; };
  const hol = new Set([...seed.matchAll(/\('NYSE', '(\d{4}-\d\d-\d\d)', '(?:[^']|'')*', false\)/g)].map((m) => m[1]));
  const from = ex ? iso(ex[2]) : "", to = ex ? iso(ex[3]) : "", n = ex ? Number(ex[1]) : NaN;
  let closes = 0; const off: string[] = [];
  if (from && to) for (let t = Date.parse(`${from}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 86400e3) { const d = new Date(t), day = d.toISOString().slice(0, 10); if (d.getUTCDay() === 0 || d.getUTCDay() === 6) continue; if (hol.has(day)) { off.push(day); continue; } closes++; }
  const tip = ex ? memberSigmaTip({ d: to, z1d: 1, zN: n, zFrom: from, zTo: to }) : "", short = memberSigmaTip({ d: to || "2026-12-10", z1d: 1, zN: 61, zFrom: null, zTo: to || "2026-12-10" });
  const dash59 = memberSigmaTip({ d: to || "2026-12-10", z1d: null, zN: 59 }), dashNone = memberSigmaTip({ d: to || "2026-12-10", z1d: null, zN: null });
  ck(`R2: README's example tooltip "${ex ? `${ex[1]} changes, ${ex[2]}–${ex[3]}` : "?"}" (a New York member's) is the page's own words for it ("${tip}"), and ${closes} NYSE sessions from ${from || "?"} to ${to || "?"} (the seed's ${hol.size} holidays; ${off.join(", ") || "none"} in it) are ${closes - 1} changes; its fallback "${ex?.[4]}" and the dashes' "${ex?.[5]}" and "${ex?.[6]}" are the page's ("${short}", "${dash59}", "${dashNone}")`,
    !!ex && hol.size >= 10 && `${ex[1]} changes, ${ex[2]}–${ex[3]}` === tip && closes - 1 === n && ex[4] === short && ex[5] === dash59 && ex[6] === dashNone, { ex: ex?.slice(1), tip, closes, short, dash59, dashNone });
  // R3 (a plant of the re-check: MOVERS and SCREENER swapped in the sentence, and every check passed): where each table
  // draws the column, as Equities.tsx draws it, head and cell
  const ord = /MOVERS draws it after (\w+) in both lists, SCREENER after (\w+), sortable, on a computer only/.exec(readme);
  const FIELD: Record<string, string> = { LAST: "close", "1D": "pct1d", "1W": "pct1w" }, esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const mvHead = !!ord && new RegExp(`>${esc(ord[1])}</th>\\s*\\{sigOn && <th className="c-sg"`).test(eq), mvCell = !!ord && !!FIELD[ord[1]] && new RegExp(`\\{fmtPct\\(r\\.${FIELD[ord[1]]}, 1\\)\\}</td>\\{sigOn && <td className=\\{\`num c-sg `).test(eq);
  const scHead = !!ord && !!FIELD[ord[2]] && new RegExp(`\\{th\\("${FIELD[ord[2]]}", "${esc(ord[2])}"\\)\\}\\{sigOn && th\\("z1d", `).test(eq), scCell = !!ord && !!FIELD[ord[2]] && new RegExp(`\\{cell\\(r\\.${FIELD[ord[2]]}, \\d+\\)\\}\\{sigOn && <td className=\\{\`num \\$\\{signCls\\(r\\.z1d, 1\\)\\}\``).test(eq);
  ck(`R3: README says MOVERS draws the column after ${ord?.[1]} and SCREENER after ${ord?.[2]}; Equities.tsx draws MOVERS' head and cell after ${ord?.[1]}'s (${mvHead}, ${mvCell}) and SCREENER's after ${ord?.[2]}'s (${scHead}, ${scCell})`,
    !!ord && mvHead && mvCell && scHead && scCell, ord?.slice(1));
  // I2br-W2: the widths README gives, from which MOVERS draws the column, and the shares there, are the stylesheet's
  const thr = /MOVERS draws it only where a list has room for the widest figures the lists see .*?: from (\d+) CSS px \(a list that leaves SECTOR out: from (\d+) to 560 px\); in COMPACT's scrolling layout (\d+) and (\d+); in the one-screen layout (\d+) and every narrow list\./.exec(readme);
  const lo = (sel: string, narrow: boolean) => Number((narrow ? new RegExp(`@container \\((\\d+)px <= width <= 560px\\)\\{${esc(sel)} table\\.mvT\\.eqmv\\.sg\\{`) : new RegExp(`@container \\(width >= (\\d+)px\\)\\{${esc(sel)} table\\.mvT\\.eqmv\\.sg\\{`)).exec(css)?.[1] ?? NaN);
  const termNarrow = /@container \(width <= 560px\)\{body\.term table\.mvT\.eqmv\.sg\{--sg-on:table-cell;/.test(css);
  const cssTh = [lo("body:not(.cmp)", false), lo("body:not(.cmp)", true), lo("body.cmp:not(.term)", false), lo("body.cmp:not(.term)", true), lo("body.term", false)];
  const shr = /There its room comes from LAST, 1D and 1W in proportion to their widest figures \(LAST ([\d.]+)%, 1D ([\d.]+)%, 1W ([\d.]+)%, 1D σ ([\d.]+)% beside NAME (\d+)% and SECTOR (\d+)%; NAME ([\d.]+)% where SECTOR is left out\)/.exec(readme);
  const wideDecl = /@container \(width >= \d+px\)\{body:not\(\.cmp\) table\.mvT\.eqmv\.sg\{([^}]*)\}\}/.exec(css)?.[1] ?? "", narrowDecl = /@container \(\d+px <= width <= 560px\)\{body:not\(\.cmp\) table\.mvT\.eqmv\.sg\{([^}]*)\}\}/.exec(css)?.[1] ?? "";
  const v = (decl: string, k: string) => parseFloat(new RegExp(`${k}:([\\d.]+)%`).exec(decl)?.[1] ?? "NaN");
  const live = /table\.mvT\.eqmv th\.c-nm\{width:(\d+)%\} table\.mvT\.eqmv th\.c-sec\{width:(\d+)%\}/.exec(css);
  const cssSh = [v(wideDecl, "--sg-px"), v(wideDecl, "--sg-1d"), v(wideDecl, "--sg-1w"), v(wideDecl, "--sg-sg"), Number(live?.[1]), Number(live?.[2]), v(narrowDecl, "--sg-nm")];
  ck(`I2br-W2: README's widths from which MOVERS draws the column (${thr ? thr.slice(1).join(", ") : "none"}) are tokens.css's (${cssTh.join(", ")}; the one-screen layout's narrow rule has no least width: ${termNarrow}), and its shares (${shr ? shr.slice(1).join(" · ") : "none"}) the stylesheet's (${cssSh.join(" · ")})`,
    !!thr && thr.slice(1).map(Number).every((x, i) => x === cssTh[i]) && termNarrow && !!shr && shr.slice(1).map(Number).every((x, i) => x === cssSh[i]), { thr: thr?.slice(1), cssTh, shr: shr?.slice(1), cssSh });
}

console.log("\n[S10] IDX-3c (11 Dec 2026; C/idx-workorder.md §6.3 slice 10, the designer's W-10 rev 1): what README.md says of NASDAQ 100's Contrib. in MOVERS, held to layout-guard's places, the page's words and rule (web/src/lib/contrib.ts) and the stylesheet's widths");
{
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const readme = src("README.md").replace(/\s+/g, " "), guard = src("web/e2e/layout-guard.cjs"), css = src("web/src/styles/tokens.css");
  let CB: Record<string, unknown> = {}; try { CB = createRequire(import.meta.url)("../web/src/lib/contrib.ts") as Record<string, unknown>; } catch { CB = {}; }   // as [ST] loads statsrun.ts
  const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  // the guard's sentence: its places of the Contrib. block, each with its window, text size, layout and whether the column
  // is drawn with 1D σ in the answer and without it, place by place, and its count
  const gFrom = guard.indexOf("[IDX-3c: NASDAQ 100's MOVERS"), ga = guard.indexOf("const PLACES = [", gFrom), gz = guard.indexOf("];", ga);
  let places: Array<[string, [number, number], { size: string; compact: boolean }, boolean, boolean]> = [];
  try { places = gFrom > 0 && ga > gFrom && gz > ga ? (new Function(`return ${guard.slice(ga + "const PLACES = ".length, gz + 1)}`))() : []; } catch { places = []; }
  const key = (oneScreen: boolean, size: string, w: string, kind: string) => `${oneScreen ? "one-screen " : ""}${size === "AUTO" ? "AUTO" : `text ${size}`} ${w} ${kind}`;
  const kindOf = (sg: boolean, no: boolean) => (sg && no ? "both" : no ? "without" : sg ? "with" : "neither");
  const want = places.map(([, [w, h], p, sg, no]) => key(p.compact, p.size, `${w}×${h}`, kindOf(sg, no))).sort();
  const s0 = readme.indexOf("And since IDX-3c (11 Dec 2026) it opens NASDAQ 100's MOVERS"), s1 = readme.indexOf("Where it draws it,", s0), said = s0 > 0 && s1 > s0 ? readme.slice(s0, s1) : "";
  const parts: Array<[string, string]> = [["With both ", "both"], ["without 1D σ only ", "without"], ["at neither ", "neither"]];
  const read = (part: string, kind: string) => [...part.matchAll(/(in the one-screen layout )?at (AUTO|text (?:S|M|L|XL)) at ((?:\d{3,4}×\d{3,4}(?: \([^)]*\))?(?:,? and |, )?)+)/g)].flatMap((m) => [...m[3].matchAll(/\d{3,4}×\d{3,4}/g)].map((x) => key(!!m[1], m[2].replace("text ", ""), x[0], kind)));
  const cuts = parts.map(([w]) => said.indexOf(w));
  const got = cuts.every((c, i) => c > 0 && (i === 0 || c > cuts[i - 1])) ? parts.flatMap(([, kind], i) => read(said.slice(cuts[i], cuts[i + 1] ?? said.length).replace(/^With both |^without 1D σ only |^at neither /, "at "), kind)).sort() : [];
  const count = /at (\w+) places, each of which says whether MOVERS draws Contrib\. there with 1D σ in the answer and without it/.exec(said)?.[1];
  ck(`README's sentence on the guard names its ${places.length} places of the Contrib. block (it says "${count} places"), each with its window, text size, layout and whether the column is drawn with 1D σ and without it (${got.length} named: ${got.join("; ") || "none"})`,
    places.length >= 9 && JSON.stringify(got) === JSON.stringify(want) && words.indexOf(count ?? "") === places.length, { missing: want.filter((x) => !got.includes(x)), extra: got.filter((x) => !want.includes(x)), count });
  // the widths the data sources' row gives are the stylesheet's
  const thr = /beside 1D σ from (\d+) CSS px \(COMPACT's scrolling layout (\d+); the one-screen layout (\d+), and narrow lists from (\d+) to 560\), without it from (\d+) \(narrow lists from (\d+) to 560\), in COMPACT's scrolling layout (\d+) \((\d+)\) and in the one-screen layout (\d+) \((\d+)\)\./.exec(readme);
  const lo = (sel: string, cb: string, narrow: boolean) => Number((narrow ? new RegExp(`@container \\((\\d+)px <= width <= 560px\\)\\{${sel} \\.mvwrap\\.cb${cb} table\\.mvT\\.eqmv\\{`) : new RegExp(`@container \\(width >= (\\d+)px\\)\\{${sel} \\.mvwrap\\.cb${cb} table\\.mvT\\.eqmv\\{`)).exec(css)?.[1] ?? NaN);
  const S = "body:not\\(\\.cmp\\)", C = "body\\.cmp:not\\(\\.term\\)", T = "body\\.term", WITH = "\\.cbs", WO = ":not\\(\\.cbs\\)";
  const cssTh = [lo(S, WITH, false), lo(C, WITH, false), lo(T, WITH, false), lo(T, WITH, true), lo(S, WO, false), lo(S, WO, true), lo(C, WO, false), lo(C, WO, true), lo(T, WO, false), lo(T, WO, true)];
  const noNarrow = !new RegExp(`<= 560px\\)\\{${S} \\.mvwrap\\.cb${WITH} `).test(css) && !new RegExp(`<= 560px\\)\\{${C} \\.mvwrap\\.cb${WITH} `).test(css);
  // "only where the answer carries no 1D σ": the list's class `.cbs`, under which the wider thresholds hold, is set by
  // whether the answer carries 1D σ (Equities.tsx `sigOn`, lib/membersigma.ts hasMemberSigma), not by whether 1D σ is drawn
  const eqx = src("web/src/views/Equities.tsx"), cbsBySig = eqx.includes('<div className={`mvwrap${cbOn ? (sigOn ? " cb cbs" : " cb") : ""}`}>') && eqx.includes("const sigOn = useMemberSigma(s?.rows ?? []);") && /export const useMemberSigma = \(rows: StatRow\[\]\): boolean => drawsMemberSigma\(usePhone\(\), rows\);/.test(eqx);
  ck(`the data sources' row's widths for Contrib. (${thr ? thr.slice(1).join(", ") : "none"}) are tokens.css's (${cssTh.join(", ")}); with 1D σ no narrow rule in the scrolling layouts (${noNarrow}); "at AUTO in the scrolling layout, whose lists are 720 CSS px …, it is drawn only where the answer carries no 1D σ": ${cssTh[0]} > 720 ≥ ${cssTh[4]}, the wider rule the list's when the answer carries 1D σ (${cbsBySig})`,
    !!thr && thr.slice(1).map(Number).every((x, i) => x === cssTh[i]) && noNarrow && cssTh[0] > 720 && cssTh[4] <= 720 && cbsBySig && readme.includes("so at AUTO in the scrolling layout, whose lists are 720 CSS px on windows of 1,350 to 2,700 px, it is drawn only where the answer carries no 1D σ"), { thr: thr?.slice(1), cssTh, cbsBySig });
  // the words the row quotes are the page's: the caption, a cell and its tooltip (Ruling 1's example), the head's part
  // (Ruling 2's example, worked out by the page's rule on a list whose five largest add to it), TAIEX's line
  type Cell = { text: string; tip: string };
  const cell = typeof CB.contribCell === "function" ? (CB.contribCell as (r: object, by: Map<string, object>) => Cell)({ symbol: "AAA", weight: 8.53, pct1d: 2.04 }, new Map()) : null;
  const AS = "2026-12-10", rows = [["AAA", 30, 1], ["BBB", 20, 1], ["CCC", 15, 1], ["DDD", 12, 1], ["EEE", 10, 0.7], ["FFF", 6, -2], ["GGG", 4, 3], ["HHH", 3, 0.5]].map(([symbol, weight, pct1d]) => ({ symbol, weight, pct1d, d: AS, close: 100 }));
  const five = typeof CB.fiveOf === "function" ? (CB.fiveOf as (f: object) => { shown: boolean; text?: string })({ page: "ndx", phone: false, asOf: AS, live: null, rows, members: { n: 8 }, index: { lastAt: `${AS}T00:00:00Z`, pct: { d1: 1.2 } } }) : null;
  const q = {
    caption: readme.includes(`headed "${String(CB.CONTRIB)}", its mark and unit in each list's caption ("Top 15 by 1D · ${String(CB.CONTRIB_CAPTION)}")`),
    cell: !!cell && readme.includes(`a cell "${cell.text}", "-0.05", or "0.00" with no sign where it rounds to zero, its tooltip "${cell.tip}"`),
    part: !!five?.text && readme.includes(`MOVERS' head adds, after its line, "${five.text}"`),
    taiex: readme.includes(`TAIEX's MOVERS says after its STAND-IN badge "${String(CB.TAIEX_PART)}"`),
    dash: readme.includes("a dash where Nasdaq's list gives no market cap the Monitor can read for the member") && String(CB.CONTRIB_DASH_TIP) === "Nasdaq's list gives no market cap the Monitor can read for it",
  };
  ck(`the words the data sources' row quotes are the page's (lib/contrib.ts): ${Object.entries(q).map(([k, v]) => `${k} ${v}`).join(", ")}`, Object.values(q).every(Boolean), { q, cell, five });
  // the row's own facts, held to the page's rule (the re-check of slice 10, G2 and G3): the least move of the Nasdaq 100
  // the part waits for is contrib.ts's FIVE_MIN as MARKETS writes a 1D (two decimals), the line the page draws it at; and
  // the five are the rows with the largest shares, never the largest moves (a list whose largest moves are its smallest
  // shares)
  type Fv = { shown: boolean; five?: Array<{ symbol: string }> };
  const fiveAt = (rs: object[], d1: number): Fv | null => (typeof CB.fiveOf === "function" ? (CB.fiveOf as (f: object) => Fv)({ page: "ndx", phone: false, asOf: AS, live: null, rows: rs, members: { n: rs.length }, index: { lastAt: `${AS}T00:00:00Z`, pct: { d1 } } }) : null);
  const fmin = typeof CB.FIVE_MIN === "number" ? `${(CB.FIVE_MIN as number).toFixed(2)}%` : "", below = typeof CB.FIVE_MIN === "number" ? (CB.FIVE_MIN as number) - 0.0051 : NaN;
  const at = { min: fiveAt(rows, Number(CB.FIVE_MIN))?.shown === true, under: fiveAt(rows, below)?.shown === false, minNeg: fiveAt(rows, -Number(CB.FIVE_MIN))?.shown === true };
  const moved = [["AAA", 30, 0.1], ["BBB", 20, -0.2], ["CCC", 15, 0.3], ["DDD", 12, 0.2], ["EEE", 10, 0.1], ["FFF", 6, -4], ["GGG", 4, 5], ["HHH", 3, 3]].map(([symbol, weight, pct1d]) => ({ symbol, weight, pct1d, d: AS, close: 100 }));
  const took = (fiveAt(moved, 1.2)?.five ?? []).map((r) => r.symbol).join(","), byMove = [...moved].sort((a, b) => Math.abs(b.pct1d as number) - Math.abs(a.pct1d as number)).slice(0, 5).map((r) => r.symbol).join(",");
  ck(`the data sources' row's facts are the page's rule: "its 1D as shown is ${fmin || "?"} or more either way" (FIVE_MIN ${String(CB.FIVE_MIN)}: drawn at ±${fmin}, not at ${below.toFixed(4)}%, ${JSON.stringify(at)}); "the five companies with the largest shares, each counted once" (the page takes ${took || "none"}, the largest shares, not the largest moves ${byMove})`,
    !!fmin && readme.includes(`its 1D as shown is ${fmin} or more either way`) && at.min && at.under && at.minNeg && readme.includes("the five companies with the largest shares, each counted once, their contributions added") && took === "AAA,BBB,CCC,DDD,EEE" && byMove !== took, { fmin, at, took, byMove });
}

console.log("\n[DBR] DB-R1 (11 Dec 2026): every route of the api function, asked where every read of the database fails, answers the fixed words or is one supabase/README.md names as read apart, with its reason; the parts it says are read apart are so in the code");
{
  const sup = readText(new URL("../supabase/README.md", import.meta.url), "utf8"), logic = readText(new URL("./logic.test.ts", import.meta.url), "utf8");
  const src = (f: string) => readText(new URL(`../supabase/functions/${f}`, import.meta.url), "utf8");
  const api = src("api/index.ts"), paging = src("_shared/paging.ts"), table = src("_shared/tablecore.ts"), stock = src("_shared/stock.ts"), route = src("_shared/pf/route.ts"), tickTs = src("_shared/tick.ts");
  const fn = (t: string, head: string) => { const i = t.indexOf(head); return i < 0 ? "" : t.slice(i, t.indexOf("\n}\n", i)); };
  const bullet = /\n- Since DB-R1 \(11 Dec 2026\) the `api` routes [^\n]*/.exec(sup)?.[0] ?? "";
  const words = /export const DB_UNREAD = "([^"]+)";/.exec(paging)?.[1] ?? "";
  const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const list = new RegExp(`answer 500 with the fixed words "${esc(words)}": ((?:\`[a-z_]+\`, )+\`[a-z_]+\` and \`[a-z_]+\`), and the account check of every signed-in route`).exec(bullet)?.[1] ?? "";
  const named = [...list.matchAll(/`([a-z_]+)`/g)].map((m) => m[1]);
  // the read-apart routes, each group of names with its reason in brackets after it
  const apartText = /The other routes are read apart, each as on main: (.*?)\. `sim\/readme\.test\.ts` \[DBR\] asks every route/.exec(bullet)?.[1] ?? "";
  const reasons = new Map<string, string>();
  for (const m of apartText.matchAll(/((?:`[A-Za-z_]+`(?:, | and )?)+) \(([^()]+)\)/g)) for (const n of m[1].matchAll(/`([A-Za-z_]+)`/g)) reasons.set(n[1], m[2].trim());
  // 1. every action the function knows: its own dispatch (Deno.serve's `action === "…"` and `case "…":`) and the paper
  // portfolio's PF_ACTIONS; those before the token is verified are asked with no account read allowed
  const serve = api.slice(api.indexOf("Deno.serve("), api.indexOf("\n});\n", api.indexOf("Deno.serve(")));
  const preAuth = serve.slice(0, serve.indexOf("verifyToken("));
  const own = [...new Set([...serve.matchAll(/action === "([a-z_]+)"/g), ...serve.matchAll(/case "([a-z_]+)":/g)].map((m) => m[1]))];
  const pf = [...(/export const PF_ACTIONS = \[([^\]]*)\]/.exec(route)?.[1] ?? "").matchAll(/"([a-z_]+)"/g)].map((m) => m[1]);
  const actions = [...own, ...pf.filter((a) => !own.includes(a))];
  // 2. each asked through the function's own handler, in the stand-in world of sim/logic.test.ts [DBR] (its two files,
  // read from it), where every request to the database fails with the statement timeout (57014), but the signed-in
  // routes' account check (the first read of an account), which answers. The routes that take a body are given one;
  // an address is put together at run time ("{addr}")
  const PRE = /const DBR_PRE = String\.raw`([^`]*)`;/.exec(logic)?.[1] ?? "", PROGRAM = /const DBR_PROGRAM = String\.raw`([^`]*)`;/.exec(logic)?.[1] ?? "";
  const USER = "standin-reader-1", MGR = "standin-manager-1", SENT = "ZqDBRXs";
  const ACC = (id: string, role = "user") => ({ email: id, status: "active", role, must_change: false, tokens_after: "2026-01-01T00:00:00Z", created_at: "2026-01-01T00:00:00Z", pw_salt: "00", pw_iter: 1, pw_hash: "00", logins: 0 });
  const PUSH = { endpoint: "https://fcm.googleapis.com/fcm/send/standin" }, DEVICE = { ...PUSH, p256dh: "standinkey", auth: "standinauth", scope: "all" };
  const ASK: Record<string, { qs?: string; method?: string; body?: unknown; user?: string; env?: Record<string, string> }> = {
    login: { method: "POST", body: { email: "{addr}", password: "standin-password-1" } }, signup: { method: "POST", body: { email: "{addr}", password: "standin-password-1" } },
    signup_start: { method: "POST", body: { email: "{addr}" }, env: { RESEND_API_KEY: "standin-key", MAIL_FROM: "{addr}" } }, signup_verify: { method: "POST", body: { email: "{addr}", code: "123456" } },
    signup_finish: { method: "POST", body: { email: "{addr}", code: "123456", password: "standin-password-1" } }, report_put: { method: "POST", body: { kind: "note", title: "standin", md: "standin" } },
    change_password: { method: "POST", body: { current: "standin-wrong-1", next: "standin-password-2" } }, admin_users: { user: MGR }, admin_set: { method: "POST", user: MGR, body: { email: "{addr}", op: "approve" } }, mail_test: { method: "POST", user: MGR, body: {} },
    series: { qs: "symbol=%5EN225&range=12M" }, asset: { qs: "symbol=AAPL&lite=1" }, stock: { qs: "symbol=AAPL" }, report: { qs: "id=1" }, search: { qs: "q=standin" }, curve: { qs: "country=US" },
    push_state: { method: "POST", body: PUSH }, push_sub: { method: "POST", body: DEVICE }, push_unsub: { method: "POST", body: PUSH }, push_test: { method: "POST", body: PUSH }, watch_set: { method: "POST", body: { symbol: "MSFT", on: true } },
  };
  const cases = actions.map((a) => { const k = ASK[a] ?? {}; return { key: a, qs: `action=${a}${k.qs ? "&" + k.qs : ""}${pf.includes(a) ? "&id=1" : ""}`, ...(k.method ? { method: k.method } : {}), ...(k.body !== undefined ? { body: k.body } : {}), user: k.user ?? USER,
    env: { ...(k.env ?? {}), ...(pf.includes(a) ? { PF_PREVIEW_EMAILS: USER } : {}) }, tables: { accounts: [ACC(USER), ACC(MGR, "manager")] }, failAll: "57014", allow: preAuth.includes(`"${a}"`) ? [] : ["GET accounts@1"] }; });
  // (Yahoo, stood in, knows the one stock asked for, so the routes that read it go on to the database)
  const world = { at: "2026-12-11T12:10:00Z", user: USER, cases, tick: [], quotes: { AAPL: { regularMarketPrice: 230, regularMarketPreviousClose: 228, currency: "USD", quoteType: "EQUITY", longName: "Apple Inc.", fullExchangeName: "NasdaqGS", regularMarketTime: Date.parse("2026-12-11T12:00:00Z") / 1000, marketCap: 3.5e12, regularMarketVolume: 1e7 } } };
  type Ans = { status?: number; body?: unknown; threw?: string };
  let ran: { status: number | null; out: Record<string, Ans>; said: string[]; err: string } = { status: null, out: {}, said: [], err: "" };
  const tmp = mkdtempSync(joinPath(tmpdir(), "orrery-dbr-routes-"));
  try {
    writeFileSync(joinPath(tmp, "pre.cjs"), PRE); writeFileSync(joinPath(tmp, "program.mjs"), PROGRAM); writeFileSync(joinPath(tmp, "empty.cjs"), "module.exports = {};\n"); writeFileSync(joinPath(tmp, "world.json"), JSON.stringify(world));
    const r = spawnSync(process.execPath, ["--require", joinPath(tmp, "pre.cjs"), "--import", "tsx", joinPath(tmp, "program.mjs")], { cwd: fileURLToPath(new URL("../jobs/", import.meta.url)), encoding: "utf8", timeout: 180e3,
      env: { ...process.env, DBR_WORLD: joinPath(tmp, "world.json"), DBR_STUBS: tmp, DBR_SEEN: joinPath(tmp, "seen.json"), DBR_ROOT: fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "") } });
    try { ran = { status: r.status, err: (r.stderr || "").slice(0, 800), ...(JSON.parse(readText(joinPath(tmp, "seen.json"), "utf8")) as { out: Record<string, Ans>; said: string[] }) }; } catch { ran = { status: r.status, out: {}, said: [], err: (r.stderr || "").slice(0, 800) }; }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  const unread = actions.filter((a) => ran.out[a]?.status === 500 && JSON.stringify(ran.out[a]?.body) === JSON.stringify({ error: words }));
  const apart = actions.filter((a) => !unread.includes(a)), why = (a: string) => reasons.get(a) ?? (pf.includes(a) ? reasons.get("PF_ACTIONS") : undefined);
  const answered = actions.every((a) => typeof ran.out[a]?.status === "number");
  ck(`the world ran with no network and every one of the function's ${actions.length} routes answered (${own.length} of its own dispatch, ${pf.length} of PF_ACTIONS; exit ${ran.status})`,
    !!PRE && !!PROGRAM && ran.status === 0 && ran.said.length === 0 && actions.length > 50 && answered, { status: ran.status, err: ran.err, said: ran.said, missing: actions.filter((a) => typeof ran.out[a]?.status !== "number").map((a) => [a, ran.out[a]?.threw]) });
  ck(`the README's routes that answer 500 with its words ("${words}") are the ${unread.length} that do so where every read fails (it names ${named.length})`,
    !!words && named.length > 20 && JSON.stringify([...named].sort()) === JSON.stringify([...unread].sort()), { notSo: named.filter((r) => !unread.includes(r)).map((r) => [r, ran.out[r]?.status, JSON.stringify(ran.out[r]?.body ?? ran.out[r]?.threw).slice(0, 80)]), notNamed: unread.filter((r) => !named.includes(r)) });
  const noReason = apart.filter((a) => !why(a)), strayApart = [...reasons.keys()].filter((n) => n !== "PF_ACTIONS" && !apart.includes(n));
  ck(`each of the other ${apart.length} routes is named in its list of routes read apart, with its reason (${apart.length - noReason.length} of ${apart.length}), and it names no route that is not one of them or that answers the words`,
    apart.length > 0 && noReason.length === 0 && strayApart.length === 0 && reasons.has("PF_ACTIONS"), { noReason: noReason.map((a) => [a, ran.out[a]?.status, JSON.stringify(ran.out[a]?.body ?? ran.out[a]?.threw).slice(0, 80)]), strayApart });
  const leak = actions.filter((a) => JSON.stringify(ran.out[a]?.body ?? "").includes(SENT));
  ck(`no route's answer carries the database's message, the stock page's NEWS included since DB-W1 (20 Dec 2026), which its reason says (${leak.join(", ") || "none"})`, leak.length === 0 && /NEWS saying which of the two was not read, since DB-W1 in the page's words and until then in the database's own/.test(why("stock") ?? ""), leak);
  // DB-W1 (20 Dec 2026): the routes the README names as answering a failed write with the write's words are those whose
  // writes sim/logic.test.ts [DBR] makes fail (its WRITES), the words are the server's, and the one route it says still
  // answers the database's own message (report_put) is the only answer in these files that does
  {
    const w1 = /\n- Since DB-W1 \(20 Dec 2026\) [^\n]*/.exec(sup)?.[0] ?? "";
    const wWords = /export const DB_UNWRITTEN = "([^"]+)";/.exec(paging)?.[1] ?? "";
    const wList = /, never with the database's own message: (.*?)\. Their other writes stay best effort, as before/.exec(w1)?.[1] ?? "";
    const wNamed = [...new Set([...wList.matchAll(/`([a-z_]+)`/g)].map((m) => m[1]))].sort();
    const wBlock = /const WRITES: Array<Case & \{ at: string \}> = \[([\s\S]*?)\n    \];/.exec(logic)?.[1] ?? "";
    const wCases = [...new Set([...wBlock.matchAll(/qs: "action=([a-z_]+)"/g)].map((m) => m[1]))].sort();
    ck(`DB-W1: the README's routes whose failed write answers "${wWords}" are the ${wCases.length} whose writes sim/logic.test.ts [DBR] makes fail (it names ${wNamed.length}: ${wNamed.join(", ")})`,
      !!wWords && w1.includes(`"${wWords}"`) && wCases.length >= 8 && JSON.stringify(wNamed) === JSON.stringify(wCases), { wNamed, wCases, words: wWords });
    const raw = /\{ error: [A-Za-z]+\.message \}/g, files = ["api/index.ts", "_shared/accounts.ts", "_shared/push.ts", "_shared/pagefeed.ts", "_shared/stock.ts"];
    const left = files.flatMap((f) => [...src(f).matchAll(raw)].map(() => f)), put = fn(api, "async function reportPut(req: Request): Promise<Response> {");
    ck(`DB-W1: the one answer of these files still with the database's message is report_put's, which the README names (${left.join(", ")})`,
      left.length === 1 && left[0] === "api/index.ts" && /\{ error: error\.message \}/.test(put) && w1.includes("`report_put` still answers its one caller, the research desk, behind its secret, with the database's own message"), left);
  }
  ck(`the sign-in form shows the fixed words while the database cannot be read, not "Wrong email or password" (login answers ${ran.out.login?.status}), and the README says so`,
    unread.includes("login") && bullet.includes(`While the database cannot be read, the sign-in form shows these words, not "Wrong email or password"`), { login: ran.out.login, said: bullet.includes("the sign-in form shows these words") });
  // 3. the parts still read apart, and the market table's stuck rows
  const srch = fn(api, "async function search(qs: string) {"), tick = fn(api, "async function tickerNames(): Promise<Map<string, string>> {");
  // the minute's count of them (_shared/tick.ts), and the live check's clause that prints it (jobs/live_check.ts)
  const count = /const unreadNote = table\.unread \? `([^`$]+)\$\{table\.unread\}([^`$]+)` : "";/.exec(tickTs);
  const clause = count?.[1] && count?.[2] ? `${count[1].replace(/^, /, "")}3${count[2]}` : "";
  const apartFacts = {
    search: /\n    db\.from\("instruments"\)\.select\("symbol,name,cls"\)/.test(srch) && !srch.includes("dbRead") && srch.includes("if (!rows.length) sourceFailed(\"search\")(e);") && why("search") === "its read of the Monitor's own names is best effort beside Yahoo's, none where it fails",
    chips: tick.includes("await loadUniverse().catch(() => null);") && bullet.includes("the company names on a headline's chips (its symbol where they cannot be read)"),
    table: table.includes("const failed = e1 ?? e2 ?? e3 ?? e4 ?? e5 ?? e6;\n  if (failed) throw new DbFailure(failed);") && table.includes("  if (error) throw new DbFailure(error);\n  const h: Holidays = {};") && bullet.includes("(its instruments, quotes, anchors, statistics, futures' records or holiday rows), `tick` stores no table"),
    stock: !stock.includes("DbFailure") && !stock.includes("dbRead") && stock.includes("catch (e) { console.log(`stock: ${what}:`, noAddress(e instanceof Error ? e.message : String(e))); return fallback; }") && /lose the true fresh Yahoo price, performance and chart/.test(why("stock") ?? ""),
    // (DB-R1's third fix round: the last session is lost for every such row, the 1D only where the quote is not newer, and
    // `unread` counts them all; the logic file's [DBR] runs a row of each kind, a newer quote's move raising its alert)
    stuck: table.includes("} catch { prevRows = []; prevUnread = true; }") && /const unread = p === "d1" && !useQuote && prevUnread/.test(table) && !!clause
      && table.includes("const before = p === \"d1\" && !useQuote && a?.last_d && a.d1_d === a.last_d ? prevBy.get(i.symbol) : undefined;") && table.includes("tableLastSession(a as AnchorLite | undefined, prevBy.get(i.symbol),")
      && table.includes("...(prevUnread ? { unread: stuck.length } : {})")
      && bullet.includes(`the table is built and stored, and each of those rows has its last session unknown (the page draws no last-session line for it); one whose quote is not newer than that close also has its 1D and its 1D in σ unknown (the page shows a dash, and no alert is raised from it), while one whose quote is newer keeps its 1D from that quote, its 1D in σ and its alerts, as when the read answers; the answer counts every such row (\`unread\`), and so do the minute's note and the relay's line ("${clause}")`)
      && readText(new URL("../jobs/live_check.ts", import.meta.url), "utf8").includes(`\`${count?.[1] ?? "?"}\${C6}${count?.[2] ?? "?"}\``),
  };
  ck(`the parts it says are read apart are so, and the table it says is not stored is built only from reads that answered, but a stuck row's earlier close, which marks the row's last session unknown, and its 1D where its quote is not newer: ${Object.entries(apartFacts).map(([k, v]) => `${k} ${v}`).join(", ")}`, Object.values(apartFacts).every(Boolean), { apartFacts, clause });
  // 4. Help's "No new prices" (the designer's words, DB-R1's second fix round): DATA ✕ without the red bar is the page's
  // own check not made. The health route answers ok: true whenever it answers; the page marks DATA ✕ where its ask of
  // health failed (an error answer, no connection), and takes the feed's reading, so the bar, away then
  const help = readText(new URL("../web/src/components/Help.tsx", import.meta.url), "utf8"), app = readText(new URL("../web/src/App.tsx", import.meta.url), "utf8");
  const HELP = " DATA ✕ without the red bar: the Monitor could not make its own check (no connection to its server, its database could not be read, or another fault on the server), so it cannot say whether new prices are arriving.";
  const helpFacts = { help: help.includes(`The source has stopped sending; the figures on screen are as of the time the bar gives.${HELP}"]`), okAlways: /\n  return \{\n    ok: true,\n/.test(fn(api, "async function health() {")),
    // (since OPEN-1, 20 Dec 2026, the catch first marks an error answer as an answer; it still marks every failure so)
    caught: /\} catch \(e\) \{[^}]*?\n\s*setHealthErr\(e instanceof Error \? e\.message : String\(e\)\); feedFrom\(null\); noHolidays\(\);/.test(app), bad: app.includes(`healthErr ? "bad" : !health ? "unk" : feedStopped ? "bad"`) };
  ck(`Help's "No new prices" says what DATA ✕ without the red bar means, and the page draws it so: ${Object.entries(helpFacts).map(([k, v]) => `${k} ${v}`).join(", ")}`, Object.values(helpFacts).every(Boolean), helpFacts);
  // ERR-1 (21 Dec 2026): the README's routes whose failed read of Yahoo Finance answers 502 with its fixed words are
  // those that do so where every request to Yahoo but its cookie's and its crumb's gets no answer (so the quote's
  // request, crumb and all, is made and fails) and the database answers; no route's answer carries an address or a crumb
  console.log("\n[ERR] ERR-1 (21 Dec 2026): every route of the api function, asked where Yahoo Finance cannot be read, answers its fixed words or what it answered before, never an address or a crumb; supabase/README.md's list of the routes that answer 502 is theirs");
  {
    const fault = src("_shared/fault.ts"), push = src("_shared/push.ts"), pfw = src("_shared/pf/words.ts");
    const e1 = /\n- Since ERR-1 \(21 Dec 2026\) [^\n]*/.exec(sup)?.[0] ?? "";
    const yWords = /export const SOURCE_UNREAD = "([^"]+)";/.exec(fault)?.[1] ?? "", pWords = /export const PUSH_UNREACHED = "([^"]+)";/.exec(push)?.[1] ?? "", fWords = /export const SERVER_FAULT = "([^"]+)";/.exec(pfw)?.[1] ?? "";
    const yList = new RegExp(`the routes whose read of Yahoo Finance fails answer 502 "${esc(yWords)}" \\(\`_shared/fault\\.ts\` SOURCE_UNREAD, SourceFailure\\): ((?:\`[a-z_]+\`, )*\`[a-z_]+\` and \`[a-z_]+\`);`).exec(e1)?.[1] ?? "";
    const yNamed = [...yList.matchAll(/`([a-z_]+)`/g)].map((m) => m[1]).sort();
    const yCases = actions.map((a) => { const k = ASK[a] ?? {}; return { key: a, qs: `action=${a}${k.qs ? "&" + k.qs : ""}${pf.includes(a) ? "&id=1" : ""}`, ...(k.method ? { method: k.method } : {}), ...(k.body !== undefined ? { body: k.body } : {}), user: k.user ?? USER,
      env: { ...(k.env ?? {}), ...(pf.includes(a) ? { PF_PREVIEW_EMAILS: USER } : {}) }, tables: { accounts: [ACC(USER), ACC(MGR, "manager")], watchlists: [{ user_id: USER, symbol: "AAPL", name: null }] }, yahoo: "all-but-crumb" }; });
    let yRan: { status: number | null; out: Record<string, Ans>; said: string[]; err: string } = { status: null, out: {}, said: [], err: "" };
    const yTmp = mkdtempSync(joinPath(tmpdir(), "orrery-err-routes-"));
    try {
      writeFileSync(joinPath(yTmp, "pre.cjs"), PRE); writeFileSync(joinPath(yTmp, "program.mjs"), PROGRAM); writeFileSync(joinPath(yTmp, "empty.cjs"), "module.exports = {};\n"); writeFileSync(joinPath(yTmp, "world.json"), JSON.stringify({ ...world, cases: yCases }));
      const r = spawnSync(process.execPath, ["--require", joinPath(yTmp, "pre.cjs"), "--import", "tsx", joinPath(yTmp, "program.mjs")], { cwd: fileURLToPath(new URL("../jobs/", import.meta.url)), encoding: "utf8", timeout: 180e3,
        env: { ...process.env, DBR_WORLD: joinPath(yTmp, "world.json"), DBR_STUBS: yTmp, DBR_SEEN: joinPath(yTmp, "seen.json"), DBR_ROOT: fileURLToPath(new URL("../", import.meta.url)).replace(/\/$/, "") } });
      try { yRan = { status: r.status, err: (r.stderr || "").slice(0, 800), ...(JSON.parse(readText(joinPath(yTmp, "seen.json"), "utf8")) as { out: Record<string, Ans>; said: string[] }) }; } catch { yRan = { status: r.status, out: {}, said: [], err: (r.stderr || "").slice(0, 800) }; }
    } finally { rmSync(yTmp, { recursive: true, force: true }); }
    const yAsked = (a: string) => (yRan.out[a] as { asked?: string[] } | undefined)?.asked ?? [];
    const y502 = actions.filter((a) => yRan.out[a]?.status === 502 && JSON.stringify(yRan.out[a]?.body) === JSON.stringify({ error: yWords })).sort();
    ck(`ERR-1: the world ran with no network and every one of the function's ${actions.length} routes answered, the stock page's ask of Yahoo made and failing (exit ${yRan.status})`,
      yRan.status === 0 && yRan.said.length === 0 && actions.every((a) => typeof yRan.out[a]?.status === "number") && yAsked("stock").includes("OUT query2.finance.yahoo.com"), { status: yRan.status, err: yRan.err, said: yRan.said, missing: actions.filter((a) => typeof yRan.out[a]?.status !== "number") });
    ck(`ERR-1: the README's routes that answer 502 "${yWords}" are the ${y502.length} that do so where Yahoo cannot be read (it names ${yNamed.length}: ${yNamed.join(", ")})`,
      !!yWords && yNamed.length >= 3 && JSON.stringify(yNamed) === JSON.stringify(y502), { yNamed, y502, other5xx: actions.filter((a) => (yRan.out[a]?.status ?? 0) >= 500 && !y502.includes(a)).map((a) => [a, yRan.out[a]?.status, JSON.stringify(yRan.out[a]?.body).slice(0, 80)]) });
    const yLeak = actions.filter((a) => /crumb=|standin-crumb|yahoo\.com|https?:\/\/|error sending request/.test(JSON.stringify(yRan.out[a]?.body ?? "")));
    ck(`ERR-1: no route's answer carries an address, a crumb or the failure's own words where Yahoo cannot be read (${yLeak.join(", ") || "none"})`, yLeak.length === 0 && actions.every((a) => !!yRan.out[a]), yLeak.map((a) => [a, JSON.stringify(yRan.out[a]?.body).slice(0, 120)]));
    ck(`ERR-1: the README's words for SEND A TEST and for the server's own fault are the code's ("${pWords}"; "${fWords}"), and it names the checks`,
      !!pWords && !!fWords && e1.includes(`\`push_test\` answers 502 "${pWords}"`) && e1.includes(`any other fault answers 500 "${fWords}"`) && e1.includes("`sim/logic.test.ts` [ERR] measures each answer") && /\n {6}const E: ErrCase\[\] = \[/.test(logic), { pWords, fWords, has: !!e1 });
  }
}

console.log("\n[FAIL1] FAIL-1 (22 Dec 2026): what supabase/README.md and README.md say of the answers that hid a failure (the stock page's parts read from Yahoo Finance, the stored reasons, the search, a watchlist row's quote, the day's EDINET DB count), held to the code, the page's words and the checks that measure them");
{
  const raw = (f: string): string => { try { return readText(new URL(f, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const sup = raw("../supabase/README.md"), readme = raw("../README.md").replace(/\s+/g, " ");
  const bullet = /\n- Since FAIL-1 \(22 Dec 2026\) [^\n]*/.exec(sup)?.[0] ?? "";
  const stock = raw("../supabase/functions/_shared/stock.ts"), lib = raw("../web/src/lib/stock.ts"), edinet = raw("../supabase/functions/_shared/edinet.ts"), api = raw("../supabase/functions/api/index.ts"), wrow = raw("../supabase/functions/_shared/watchrow.ts"), fault = raw("../supabase/functions/_shared/fault.ts");
  const logic = raw("./logic.test.ts"), suite = raw("../web/e2e/failed-titles.cjs");
  // the page's words, as lib/stock.ts makes them
  const yTip = /export const YAHOO_NOT_READ_TIP = \(what: string\): string => `\$\{what\} ([^`$]+)`;/.exec(lib)?.[1] ?? null, dbTip = /export const NOT_READ_TIP = \(what: string\): string => `\$\{what\} ([^`$]+)`;/.exec(lib)?.[1] ?? null;
  const Y = (what: string) => (yTip ? `${what} ${yTip}` : "(no YAHOO_NOT_READ_TIP)"), D = (what: string) => (dbTip ? `${what} ${dbTip}` : "(no NOT_READ_TIP)");
  // 1. the stock page's parts: the README's names in the code's order, after DB-R2a's, and the page's words
  const order = /export const UNREAD_ORDER: Unread\[\] = \[([^\]]*)\];/.exec(stock)?.[1].replace(/"/g, "").split(", ") ?? [];
  const parts = order.join(",") === "lists,short,limits,size,history,bench,interest" && stock.includes('if (failed.has(symbol)) unread.add("history");') && stock.includes('if (benchmarks.some((b) => failed.has(b.symbol))) unread.add("bench");')
    && stock.includes('\n    if (failed.has("keystats")) unread.add("interest");') && stock.includes("const noted = <T>(p: Promise<T>, what: string): Promise<T> => p.catch((e) => { if (!noSuchChart(e)) failed.add(what); throw e; });")
    && fault.includes("export const noSuchChart = (e: unknown): boolean => /HTTP 404|No data found|delisted|no result/i.test(") && api.includes("if (!(await isInstrument(symbol)) && noSuchChart(e)) return json(req, { error: \"unknown symbol\" }, 404);");
  const saidParts = bullet.includes("is named in `unread`, after DB-R2a's parts, as `history` (") && bullet.includes(" or `bench` (a benchmark's: its row in PERFORMANCE and its beta), and a read of Yahoo's key statistics that fails, for a name outside Japan, as `interest` (its short interest; until then \"No short data\", or beside a FINRA share that share alone, as if Yahoo had none)")
    && bullet.includes("never where Yahoo says it holds none for the symbol (a 404, \"No data found\", delisted or no result: `_shared/fault.ts` noSuchChart, the series route's test of an unknown symbol)");
  const words = [`"${Y("The price history")}"`].every((w) => bullet.includes(w) && readme.includes(w)) && lib.includes('m.status === "unread" ? NOT_READ_TIP("The reason")') && bullet.includes(`"${D("The reason")}"`)
    && raw("../web/src/views/Asset.tsx").includes('<Empty title="Big moves not read">{YAHOO_NOT_READ_TIP("The price history")}</Empty>') && raw("../web/src/views/AssetPhone.tsx").includes('<Empty title="Big moves not read">{YAHOO_NOT_READ_TIP("The price history")}</Empty>')
    && raw("../web/src/views/Asset.tsx").includes('{isUnread(d, "interest") && <div className="mut finnote" id="st-short-unread">{YAHOO_NOT_READ_TIP("The short interest")}</div>}') && raw("../web/src/views/AssetPhone.tsx").includes('{isUnread(d, "interest") && <p className="mp-note in" id="st-short-unread">{YAHOO_NOT_READ_TIP("The short interest")}</p>}')
    && bullet.includes("\"not read\" on KEY DATA's Short interest (beside a FINRA share, a line under it)")
    && raw("../web/src/views/Watchlist.tsx").includes('title={YAHOO_NOT_READ_TIP("Its quote")}>{NOT_READ}</span>') && bullet.includes("\"Its quote could not be read from Yahoo Finance; …\"") && Y("Its quote").startsWith("Its quote could not be read from Yahoo Finance; ");
  ck(`FAIL-1: supabase/README.md names the stock page's parts read from Yahoo Finance in \`unread\` (history, bench, interest) as stock.ts sends them, after DB-R2a's, and Yahoo's "no such chart" as none (${saidParts}; the code: ${parts}), and the page's words it and README.md quote are lib/stock.ts's ("${Y("The price history")}"; ${words})`, saidParts && parts && words, { saidParts, parts, words, order, yTip });
  // 2. the queue of reasons, and the stored reasons' read
  const queue = stock.includes("if (queue.length < QUEUE_PER_VIEW && !benchUnread) {") && stock.includes("unread, benchmarks.length > 0 && failed.has(benchmarks[0].symbol))") && stock.includes('const off = !!error && (error.code === "PGRST205" || error.code === "42P01" || missingColumn(error));')
    && stock.includes('if (error) return { ...m, text, status: off ? "off" : "unread", cause: null, sources: [] };');
  const saidQueue = bullet.includes("While the benchmark's history cannot be read no big move is put on the queue of reasons (`move_causes`)") && bullet.includes("it is queued at the page's next update with the benchmark read, and shown meanwhile as being looked up, as before.")
    && bullet.includes("Where the read of the stored reasons fails each move's reason is `unread` and nothing is queued, \"off\" (reasons not looked up on this server) only where the store is not there (no table, or one from before its columns: PGRST205, 42P01, 42703, PGRST204)");
  ck(`FAIL-1: what supabase/README.md says of the queue while a benchmark is not read and of the stored reasons not read is stock.ts's (${saidQueue}; ${queue})`, saidQueue && queue, { saidQueue, queue });
  // 3. the search: its 502 (in ERR-1's list, which [ERR] above holds to the answers) and README.md's sentence
  const search = api.includes("if (!rows.length) sourceFailed(\"search\")(e);") && bullet.includes("`search`: a failed read of Yahoo's search that leaves no name, none of the Monitor's own found either, answers 502 \"Yahoo Finance could not be read\"")
    && sup.includes("`asset`, `search`, `series` and `stock`; `search` since FAIL-1 (above), and only where it finds no name of the Monitor's own;") && readme.includes("since FAIL-1, 22 Dec 2026, the server answers a search whose read of Yahoo Finance failed, with no name of the Monitor's own found, as one that could not be looked up, 502 \"Yahoo Finance could not be read\"");
  // 4. a watchlist row's quote
  const watch = api.includes("return watchRowFromQuote(w.symbol, w.name, q, quoteFailed);") && api.includes("const qBy = missing.length ? await quotes(missing).catch(() => { quoteFailed = true;") && wrow.includes("...(unread && !q ? { unread: true as const } : {}),")
    && bullet.includes("`watch_list`: a failed read of Yahoo's quotes marks each row it leaves without figures `unread` (`watchRowFromQuote` in `_shared/watchrow.ts`;");
  ck(`FAIL-1: what the READMEs say of the search that could not be made and of a watchlist row whose quote was not read is the api's (search ${search}; watch_list ${watch})`, search && watch, { search, watch });
  // 5. the day's EDINET DB count: refused where it cannot be read or stored; the log's words are the code's
  const unc = /export const EDB_UNCOUNTED = "([^"]+)";/.exec(edinet)?.[1] ?? "";
  const spend = edinet.includes('const used = typeof stored === "number" && stored >= 0 ? stored : NaN;') && edinet.includes("if (error || !Number.isFinite(used)) throw new Error(EDB_UNCOUNTED);") && edinet.includes("if (unstored) throw new Error(EDB_UNCOUNTED);") && stock.includes('note = m === EDB_NO_KEY || m === EDB_USED_UP ? m : "EDINET DB could not be read";');
  const saidSpend = bullet.includes("EDINET DB is not asked where the day's count of its requests cannot be read (or is not a number) or the new count cannot be stored (`spend` in `_shared/edinet.ts`)") && !!unc && bullet.includes(`and the log "${unc}", never the database's message.`)
    && sup.replace(/\s+/g, " ").includes("Where the day's count cannot be read or the new count cannot be stored, EDINET DB is not asked (since FAIL-1, 22 Dec 2026: a failed read counted from 0 and stored that over the day's count)");
  ck(`FAIL-1: supabase/README.md says EDINET DB is not asked where the day's count cannot be read or stored, and gives the log's words ("${unc}"), as edinet.ts spend has it (${saidSpend}; ${spend})`, saidSpend && spend, { saidSpend, spend, unc });
  // 6. the checks it names: the logic file's section, its measure of before (85 used: 4 after one page), and the suite's
  const named = logic.includes('console.log("\\n[FAIL1] FAIL-1 (22 Dec 2026)') && logic.includes('"EDINET DB: 85 used, the count\'s read failing once"') && bullet.includes("(85 used: 4 after one page, measured in sim/logic.test.ts [FAIL1])")
    && bullet.includes("`sim/logic.test.ts` [FAIL1] asks each in a stand-in world, and `web/e2e/failed-titles.cjs` draws the stock page's and WATCHLIST's words on a computer and on a phone.") && suite.includes("// 3. FAIL-1 (22 Dec 2026)") && suite.includes("const Y = (what) => `${what} " + (yTip ?? "?") + "`;")
    && readme.includes("FAIL-1's 8 more in `failed-titles` for the stock page's and WATCHLIST's parts whose read of Yahoo Finance failed, each part by its own flag since its review (5,787,")
    && /`stale-review` \(\d+\) [^()]*\(5,779 in 79 suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\), and FAIL-1's 8 more/.test(readme) && (suite.match(/\n    ck\(`SW1-[147]: /g) ?? []).length === 3;
  ck(`FAIL-1: the checks the READMEs name are there, the suite's words the page's (${named})`, named, { named });
  // 7. its review: the 決算短信 and the quarters, read apart, stop where the count could not be read or the share is used up;
  // a share that is not a number is 90; an address out of the log to the next space (the bullet held to the code and the checks)
  const rvCode = edinet.includes("if (m === EDB_UNCOUNTED || m === EDB_USED_UP) throw e;") && edinet.includes('b = raw === "" ? 90 : Number(raw); return Number.isFinite(b) && b >= 0 ? b : 90;') && edinet.includes("if (used + n > dailyBudget()) return false;") && !/(?<![A-Z_])DAILY_BUDGET/.test(edinet)
    && fault.includes('s.replace(/https?:\\/\\/\\S+/g, (u) => "(address)" + (/[)\\]:;,.]*$/.exec(u)?.[0] ?? ""))');
  const rvSaid = bullet.includes("Since its review the 決算短信 and the single quarters, each read apart from the annual statements, do the same where the day's count could not be read or the day's share is used up at their request")
    && bullet.includes("the day's share is 90 where `EDINETDB_DAILY_BUDGET` is not a number of 0 or more") && bullet.includes("an address is taken out of the log up to the next space, whatever it holds (`noAddress` in `_shared/fault.ts`");
  const rvChecks = ["SW1-8 (its review): the day's first request", "SW1-8 (its review): the count failing, or the share used up, at the 決算短信's or the quarters' request", "SW1-8 (its review): a share set to what is not a number", "SW1-2 (its review): a search whose words hold a \")\""].every((t) => logic.includes(t)) && suite.includes("each flag draws its own part alone");
  ck(`FAIL-1's review: supabase/README.md says the 決算短信 and the quarters stop where the count could not be read or the share is used up, a share that is not a number is 90, and an address leaves the log to the next space (${rvSaid}), as edinet.ts and fault.ts have it (${rvCode}), and the checks are there (${rvChecks})`, rvSaid && rvCode && rvChecks, { rvSaid, rvCode, rvChecks });
}

console.log("\n[CACHE] CACHE-1 (21 Dec 2026): what supabase/README.md says of how long the hover card keeps Yahoo's statements, a failed read included, held to statementsFor, the stock page's finFor and sim/logic.test.ts [CACHE]");
{
  const sup = readText(new URL("../supabase/README.md", import.meta.url), "utf8").replace(/\s+/g, " "), code = (f: string): string => { try { return readText(new URL(f, import.meta.url), "utf8"); } catch { return ""; } };
  const assets = code("../supabase/functions/_shared/assets.ts"), stock = code("../supabase/functions/_shared/stock.ts"), logic = code("./logic.test.ts");
  // the code's two lives (a week, an hour), the failure told by its source, and the stock page's own hour and week (a day
  // where it has a fuller source to ask again, a Tokyo name's)
  const m = /const STMT_TTL = 7 \* 86400e3, STMT_RETRY = (\d+)e3;/.exec(assets), hour = m ? Number(m[1]) === 3600 : false;
  const held = hour && assets.includes("if (data && Date.now() - Date.parse(data.fetched_at) < ((data.payload as Statements | null)?.source == null ? STMT_RETRY : STMT_TTL)) return data.payload as Statements;")
    && /const FIN_TTL = 7 \* 86400e3, FIN_RETRY = 86400e3;/.test(stock) && stock.includes("ttl = Math.min(ttl, 3600e3);") && stock.includes('note = [note, "Yahoo Finance has no statements for this name"]') && stock.includes("fin = await yahooStatements(symbol, currency); if (primary) ttl = FIN_RETRY;");
  const bullet = /- Since CACHE-1 \(21 Dec 2026\) [^\n]*/.exec(readText(new URL("../supabase/README.md", import.meta.url), "utf8"))?.[0] ?? "";
  const said = bullet.startsWith("- Since CACHE-1 (21 Dec 2026) the hover card keeps a failed read of Yahoo's statements an hour, as the stock page keeps its own (`finFor` in `_shared/stock.ts`), not a week.")
    && bullet.includes("(`statementsFor` in `_shared/assets.ts`): a week where Yahoo answered, with statements or with none for the name") && bullet.includes("and an hour where Yahoo could not be read, the row's `source` being null.")
    && bullet.includes("The row holds no life of its own: rows stored before are read by what they hold") && bullet.includes("`sim/logic.test.ts` [CACHE] asks the card") && bullet.includes("a week too for a name with no fuller source, and a day for a Tokyo name")
    && sup.includes("The hover card reads the same store and otherwise Yahoo, whose answer it keeps under `stmt:SYMBOL`: a week where Yahoo answered, with statements or with none for the name, and an hour where Yahoo could not be read, as the stock page keeps its own failed read")
    && sup.includes("a week for a name read from Yahoo, a day when Yahoo had to stand in for EDINET DB, an hour where Yahoo could not be read.")
    && sup.includes("and within 7 days for the hover card's (since CACHE-1's deploy, at their next read: above).") && !sup.includes("and within 7 days for the hover card's. ");
  // the checks it names: the section, and its cases of an hour, of 59 minutes and of a week
  // (the review of CACHE-1: the bullet had said the card kept the failure while its stock page had the statements again;
  // the card shows the stock page's statements first, whenever that page holds some, so it said so only where it held none)
  const fin2First = assets.indexOf("if (fin && (fin.annual.periods.length || fin.quarterly.periods.length)) return legacyStatements(fin);"), ownRow = assets.indexOf("const key = `stmt:${symbol}`;");
  const before = fin2First > 0 && ownRow > fin2First && bullet.includes("for up to seven days where its stock page held no statements for it (the card shows the stock page's statements first, whenever that page holds some") && !bullet.includes("while its stock page had the statements again within the hour");
  const named = logic.includes('console.log("\\n[CACHE] CACHE-1 (21 Dec 2026)') && ["a failure an hour old, Yahoo answering again", "a failure an hour old, Yahoo still not read", "a failure 59 minutes old, Yahoo answering again", "statements 6 days 23 hours old, Yahoo not read", "none for the name, 6 days 23 hours old, Yahoo answering a line now", "statements 7 days old, Yahoo answering"].every((k) => logic.includes(`key: "${k}"`));
  ck(`CACHE-1: supabase/README.md says the hover card keeps Yahoo's answer a week and a failed read an hour, as the stock page does, rows of before read by what they hold (${said}), as assets.ts statementsFor and stock.ts finFor have it (${held}), says what it was before as the card read it, the stock page's statements first (${before}), and names the checks that measure it (${named})`, said && held && before && named, { bullet: bullet.slice(0, 160) });
}

console.log("\n[C1F] C1-FIX (11 Dec 2026): what README.md and supabase/README.md say of a company with two share classes in a list, counted once in Contrib., \"5 largest by cap share\", SECTOR PERFORMANCE, HEAT MAP and the sector drawer, held to the one rule (supabase/functions/_shared/rules/company.ts) and the page's words");
{
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const flat = src("README.md").replace(/\s+/g, " "), supa = src("supabase/README.md").replace(/\s+/g, " "), rule = src("supabase/functions/_shared/rules/company.ts"), api = src("supabase/functions/api/index.ts");
  const e2eHead = src("web/e2e/sigma-moves.cjs").split("\n").filter((l) => l.startsWith("//")).join(" ").replace(/\/\/ ?/g, " ").replace(/\s+/g, " ");
  let CB: Record<string, unknown> = {}, CL: Record<string, unknown> = {};
  try { CB = createRequire(import.meta.url)("../web/src/lib/contrib.ts") as Record<string, unknown>; } catch { CB = {}; }
  try { CL = createRequire(import.meta.url)("../web/src/lib/classes.ts") as Record<string, unknown>; } catch { CL = {}; }
  // the worked example (the live check of 11 Dec 2026: GOOG 8.35, GOOGL 8.46, MSFT 8.28; the list's sum 100.00), run
  // through the page's own rule
  const AS = "2026-12-10", row = (symbol: string, name: string, weight: number, pct1d: number, turnover: number) => ({ symbol, name, weight, pct1d, turnover, mcap: 3e12, d: AS, close: 100 });
  const rows = [row("GOOGL", "Alphabet Inc.", 8.46, 1.02, 6e9), row("GOOG", "Alphabet Inc. Class C Capital Stock", 8.35, 0.98, 4e9), row("MSFT", "Microsoft Corporation", 8.28, 2.04, 8e9), row("REST", "The Rest", 100 - 8.46 - 8.35 - 8.28, 0.5, 1e9)];
  type Cell = { text: string; tip: string };
  const merge = typeof CL.mergeClasses === "function" ? (CL.mergeClasses as (r: object[]) => Array<{ symbol: string; classes?: string[] }>)(rows.map((r) => ({ ...r }))) : [];
  const by = new Map(rows.map((r) => [r.symbol, r])), cell = (sym: string): Cell | null => { const r = merge.find((x) => x.symbol === sym); return r && typeof CB.contribCell === "function" ? (CB.contribCell as (r: object, by: Map<string, object>) => Cell)(r, by) : null; };
  const g = cell("GOOGL"), m = cell("MSFT");
  const said = {
    share: flat.includes("its 1D times its company's share of the market caps in Nasdaq's list, each company once (worked out from `weight`, each line's cap over the caps of the list, `_shared/constituents.ts`: since C1-FIX, 11 Dec 2026, a company with two share classes in the list, GOOG and GOOGL, counts once, at the larger of its classes' caps, in its share and in the caps it is a share of; before, at both; the page reads the priced lines alone, so a company whose other class has no price counts as one of a single class, its share over caps that still hold the other class's, and where any member of the list has no price the head's tooltip does not say that each company counts once), over 100,"),
    // C1F-1: the head's tooltip as the page draws it, run through the page's own code: the sentence on each company
    // counted once with every member priced, left out with one member unpriced
    held: typeof CB.contribTip === "function" && typeof CB.CONTRIB_ONCE === "string" && (CB.contribTip as (r: object[], m: object | null) => string)(rows, { n: rows.length }) === CB.CONTRIB_TIP && !(CB.contribTip as (r: object[], m: object | null) => string)(rows, { n: rows.length + 1 }).includes(CB.CONTRIB_ONCE as string),
    one: !!m && m.tip === "9.03% of the market caps in Nasdaq's list (each company once) × 1D +2.04%" && flat.includes(`and where the list holds a company of two share classes "${m.tip}"`),
    merged: !!g && flat.includes(`A row MOVERS merges from the share classes of one company is that company once: its share times the 1D on the row (the class MOVERS shows: the more traded, then the larger by cap), the other class's 1D named, never added; its tooltip "${g.tip}" (the live check's shares of 11 Dec 2026, GOOG's 8.35% and GOOGL's 8.46% beside MSFT's 8.28%).`),
    five: flat.includes("the five companies with the largest shares, each counted once, their contributions added"),
  };
  ck(`README's Contrib. row says the page's rule, each company once, with the worked example run through the page's own code (${Object.entries(said).map(([k, v]) => `${k} ${v}`).join(", ")}; the merged row "${g?.text}", "${g?.tip}")`, Object.values(said).every(Boolean) && g?.text === "+0.09", { said, g, m });
  const SECT = "Since C1-FIX (11 Dec 2026) SECTOR PERFORMANCE counts a company with two share classes in a list (GOOG and GOOGL) once, on both layouts: in Wt % (Nasdaq's caps), in Mkt cap % (Yahoo Finance's) and in the weights of its sectors' moves, which FLOW BY SECTOR's 1D % shows too, at the larger of its classes' caps and with the move of the line MOVERS shows for it; where the list holds such a company, the tooltips of SECTOR PERFORMANCE, Wt % and Mkt cap % say so, and Help says so on both layouts. Before, each class counted with its own cap, so a company whose classes each carry its whole cap (Alphabet's in Nasdaq's list, by the live check of 11 Dec 2026) counted twice. Nikkei's published weights are each line's own and are added as before, each line with its own move. The server works these out as it answers (`_shared/rules/company.ts` `sectorsOf`); `weight` and `mcap` are stored line by line, as before, and the rows the answer sends are as before. HEAT MAP, the sector drawer and MOVERS show one row per company, at the larger of its classes' caps; SCREENER keeps one row per line.";
  const code = { sectorsOf: /export function sectorsOf</.test(rule), nk: /export const PUBLISHED_WEIGHTS: ReadonlyArray<string> = \["NK225"\];/.test(rule), api: /const sectors = sectorsOf\(idx, rows\);/.test(api) };
  ck(`README says SECTOR PERFORMANCE counts each company once, and how (${flat.includes(SECT)}; the code: ${Object.entries(code).map(([k, v]) => `${k} ${v}`).join(", ")}); the weight column's sentence says it too (${flat.includes("on NASDAQ COMP each sector's share of the market caps in Nasdaq's list, a company with two share classes in the list counted once (not the Nasdaq 100's own weights")})`,
    flat.includes(SECT) && Object.values(code).every(Boolean) && flat.includes("on NASDAQ COMP each sector's share of the market caps in Nasdaq's list, a company with two share classes in the list counted once (not the Nasdaq 100's own weights"), code);
  const SUPA = "Since C1-FIX (11 Dec 2026) `index_stats`' `sectors` count a company with two share classes in a list (GOOG and GOOGL, `_shared/rules/company.ts` R1) once, in its sector and in the list's total, at the larger of its classes' caps: in a sector's `weight` (NDX's shares of the caps in Nasdaq's list, over the caps with the other classes taken out), its `mcapShare` (Yahoo's caps) and the weights of its moves (`pct1d` to `pct12m`, each company with the move of the line MOVERS shows for it); Nikkei's published weights are each line's own and are added as before. `n`, `above200`, the turnover and the flows are each line's, as before. The rows the answer sends are as before (each line's `weight` and `mcap` as stored), with no new field and no migration; a list with no company of two lines gets the answer it got before, byte for byte; a page of before shows the new figures under its own words.";
  ck(`supabase/README.md says index_stats' sectors count each company once, with the rows as before, no new field and no migration (${supa.includes(SUPA)})`, supa.includes(SUPA));
  const E = "each cell against its company's share, counted once, and its row's 1D, a dash, a merged row as one company, the head's five largest companies drawn and held back by each condition";
  ck(`README's list of the browser checks and sigma-moves' own head say what it checks of Contrib. now (${flat.includes(E)}, ${e2eHead.includes(E)})`, flat.includes(E) && e2eHead.includes(E));
}

console.log("\n[STALE] STALE-1 (21 Dec 2026): the README's words for the request the data on hand answers, and for the paper book's list whose read the server refused, are the code's");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const useApi = readText(new URL("../web/src/lib/useApi.ts", import.meta.url), "utf8"), orders = readText(new URL("../web/src/components/pf/Orders.tsx", import.meta.url), "utf8");
  const suiteAt = new URL("../web/e2e/stale-switch.cjs", import.meta.url), suite = existsSync(suiteAt) ? readText(suiteAt, "utf8") : "", run = readText(new URL("../web/e2e/run.cjs", import.meta.url), "utf8");
  const reviewAt = new URL("../web/e2e/stale-review.cjs", import.meta.url), review = existsSync(reviewAt) ? readText(reviewAt, "utf8") : "";
  // the request: `for` in the page's state, set with each answer and kept copy, and the bar's part only for data of the request asked now
  const code = { field: /for\?: string \| null[;}]/.test(useApi), answer: useApi.includes("set({ data: d, for: mine,"), bar: useApi.includes("(own && state.for !== req) ? null"), key: useApi.includes("mine = keepKey(null, action, params)") };
  ck(`STALE-1: the README says a panel's data on hand counts as the answer of the request it answers, \`for\` in web/src/lib/useApi.ts, keyed as the kept copies are, without \`v\` (${flat.includes("`for` in `web/src/lib/useApi.ts`, the request's action and parameters as the kept copies are keyed, without `v`")}), as the code has it (${Object.entries(code).map(([k, v]) => `${k} ${v}`).join(", ")}), and names the suite that checks it, which run.cjs runs (${flat.includes("`stale-switch`")}, ${run.includes('{ name: "stale-switch", needs: ["standin"] }')})`,
    flat.includes("`for` in `web/src/lib/useApi.ts`, the request's action and parameters as the kept copies are keyed, without `v`") && Object.values(code).every(Boolean) && flat.includes("`stale-switch`") && run.includes('{ name: "stale-switch", needs: ["standin"] }'), code);
  // the line over a list whose read the server refused, quoted by the README as ORDERS draws it and as the suites read it:
  // since the review of STALE-1 its second sentence gives the time where the list is what this device last read
  // (`stale-review` reads that form whole)
  const said = /"(Not updated: your orders could not be read again) \(…\)\. (The list is as of its last read\.)", with RETRY, [^"]*(?:"Offline"[^"]*)?"… (The list is what this device last read, as of) <time>\."/.exec(flat);
  ck(`STALE-1: the README quotes the line ORDERS draws over a list whose read the server refused (${said ? `"${said[1]} (…). ${said[2]}", and where the list is what this device last read "… ${said[3]} <time>."` : "no such sentence"}), as components/pf/Orders.tsx draws it with the server's words, and the suites check it`,
    !!said && orders.includes(`${said[1]} ({serverWords(list.error)}). {list.keptAt != null ? <>${said[3]} {fmtStamp(new Date(list.keptAt))}.</> : "${said[2]}"} <button`) && suite.includes(said[1]) && review.includes(`${said[3]} \${STAMP}`), { said: said?.[0] });
  // the review of STALE-1: a 404 is the server's answer that there is no such thing, never stood in for by a kept copy
  const nf = { none: useApi.includes("none = error != null && missing"), own: useApi.includes("s.for === mine && !((none || wasGone) && s.keptAt != null)"), kept: useApi.includes(": kept && !none && !wasGone ?") };
  ck(`STALE-1's review: the README says a 404 is never stood in for by a kept copy (${flat.includes("a 404, the server's answer that there is no such thing, is never stood in for by a kept copy")}), as web/src/lib/useApi.ts has it (${Object.entries(nf).map(([k, v]) => `${k} ${v}`).join(", ")}), and the suite checks a removed piece read before (${suite.includes("removed since (404)")})`,
    flat.includes("a 404, the server's answer that there is no such thing, is never stood in for by a kept copy") && Object.values(nf).every(Boolean) && suite.includes("removed since (404)"), nf);
  // and one order's page takes the cancel's answer as WORKING ORDERS does, while its read is on its way: a read of it the
  // server refused says so in the order's place, as before (the README said CANCELLED for both, the review of STALE-1)
  const oneSaid = { onItsWay: flat.includes("while its own page's read is on its way that page shows it CANCELLED with no CANCEL"), refused: flat.includes(`where that page's read is refused, it says so in the order's place, "The order could not be read: …", with no state and no CANCEL, as before`) };
  const oneCode = { answer: orders.includes("o1 = ready ? now(ready.order) : null"), words: orders.includes("refused: (w) => `The order could not be read: ${w}.`"), place: orders.includes('!o1 || refusedOne ? (one.error ? <p className="pf-err" id="pf-o-error">{oneError(one.error)}</p>'), head: orders.includes("const head = o1 && !refusedOne ?") };
  ck(`STALE-1's review: the README says one order's page shows an order whose cancel the server answered CANCELLED with no CANCEL while its read is on its way (${oneSaid.onItsWay}), and where that read is refused says so in the order's place, "The order could not be read: …", with no state and no CANCEL (${oneSaid.refused}), as components/pf/Orders.tsx draws it (${Object.entries(oneCode).map(([k, v]) => `${k} ${v}`).join(", ")}), and the suite checks it (${suite.includes("the order's own page: CANCEL there")})`,
    Object.values(oneSaid).every(Boolean) && Object.values(oneCode).every(Boolean) && suite.includes("the order's own page: CANCEL there"), { oneSaid, oneCode });
  // the review of STALE-1 (21 Dec 2026): what it changed, said by the README as the code has it and as its suite,
  // `stale-review`, checks it (its labels, which the README's measured times are)
  const src = (f: string) => readText(new URL(`../web/src/${f}`, import.meta.url), "utf8");
  const card = src("components/CompanyCard.tsx"), pfLib = src("lib/pf.ts"), pfCss = src("styles/pf.css"), bars = src("components/FootBars.tsx");
  const keepLib = src("lib/keep.ts"), bookPage = src("components/pf/Book.tsx"), books = src("views/Portfolio.tsx"), logic = readText(new URL("./logic.test.ts", import.meta.url), "utf8");
  // F1: `own`, passed by RESEARCH's report and note (both layouts) and the stock page (both layouts), and by no other call
  // (every call of useApi is on one line: one that is not is named, so that none passes `own` unseen)
  const calls: string[] = [], split: string[] = [];
  const walk = (dir: URL, rel: string) => { for (const e of readdirSync(dir, { withFileTypes: true })) { if (e.isDirectory()) walk(new URL(`${e.name}/`, dir), `${rel}${e.name}/`); else if (/\.tsx?$/.test(e.name) && `${rel}${e.name}` !== "lib/useApi.ts") readText(new URL(e.name, dir), "utf8").split("\n").forEach((l) => { if (/\buseApi</.test(l)) { if (!/\);/.test(l.slice(l.indexOf("useApi<")))) split.push(`${rel}${e.name}`); if (/, true\);/.test(l)) calls.push(`${rel}${e.name}`); } }); } };
  walk(new URL("../web/src/", import.meta.url), "");
  const ownCalls = calls.sort().join(", "), ownWant = "views/Asset.tsx, views/AssetPhone.tsx, views/Research.tsx, views/Research.tsx, views/ResearchPhone.tsx, views/ResearchPhone.tsx";
  const f1 = { own: flat.includes("a screen that draws only the answer of the request asked now, RESEARCH's report and note and the stock page, says so to `useApi` (`own`, its fourth argument), and only there has data of another request no part in the bar"), research: flat.includes("the bar no longer dates report 1, 0.4 s and 2.4 s on (STALE-1's own fix, which no check held: it fails on main)"), drawn: flat.includes("a panel that draws the earlier answer until the new one lands keeps that answer's part in the bar as it is drawn, whatever request it answers"), news: flat.includes(`NEWS drew All's kept headlines under US Equities with no bar, and now keeps "Slow connection. Data from <time>." or "The Monitor's database could not be read. Data from <time>." over them, 0.5 s and 2.3 s on`) };
  const f1Code = { arg: useApi.includes("tick: number, own = false): ApiState<T>"), bar: useApi.includes("(own && state.for !== req) ? null"), words: bars.includes(`db: "The Monitor's database could not be read."`) && bars.includes(`slow: "Slow connection."`) };
  const f1Suite = { news: review.includes("0.5 s and 2.3 s on, All's headlines still drawn") && review.includes("and the bar still dating them"), research: review.includes("0.4 s and 2.4 s on") && review.includes("and no bar dating report 1's data") };
  ck(`STALE-1's review (F1): the README says only a screen that draws its own request's answer alone, RESEARCH's report and note and the stock page, passes \`own\` and takes data of another request out of the bar, and that a panel drawing the earlier answer keeps its part in the bar, NEWS's (${Object.entries(f1).map(([k, v]) => `${k} ${v}`).join(", ")}), as web/src/lib/useApi.ts has it and the bar words it (${Object.entries(f1Code).map(([k, v]) => `${k} ${v}`).join(", ")}), the calls that pass it are those (${ownCalls}${split.length ? `; on more than one line: ${split.join(", ")}` : ""}), and the suite checks both with the times the README gives (${Object.entries(f1Suite).map(([k, v]) => `${k} ${v}`).join(", ")})`,
    Object.values(f1).every(Boolean) && Object.values(f1Code).every(Boolean) && ownCalls === ownWant && split.length === 0 && Object.values(f1Suite).every(Boolean), { f1, f1Code, ownCalls, split, f1Suite });
  // F2: a panel's own last answers where the device keeps nothing, as many as MEM_MAX
  const memSaid = /where this device keeps nothing \(no IndexedDB: some private windows, or the site's data blocked\), a panel's own last (\d+) answers, held in memory by the request as the kept copies are keyed, with the sign-in \(`mem` in `web\/src\/lib\/useApi\.ts`\), stand in for its kept copies, where report 1, gone back to after report 2 with its read refused, said "Not read", and is now drawn under the database's bar/.exec(flat);
  const memMax = /const MEM_MAX = (\d+);/.exec(useApi)?.[1];
  // (since the re-check of the review: only the answers the device could not keep, `keepPut` saying whether it kept one,
  // where each panel held its last 16 answers in every browser; the logic check holds it, report 1 kept and its copy gone)
  const f2Only = flat.includes("and since its re-check, 22 Dec 2026, the memory holds only the answers this device could not keep (`keepPut` in `web/src/lib/keep.ts` says whether it kept one: no IndexedDB, or an answer too large), where each panel held its last 16 answers in every browser, a chart tile one series a period (its logic check: report 1 answered and kept, its kept copy then gone from the device, report 2 refused, then report 1 again, refused: no report)");
  const f2Code = { max: memMax != null, kept: useApi.includes("const kept = (kk ? await keepGet<T>(kk) : null) ?? (m ? { data: m.data as T, at: m.at } : null);"), key: useApi.includes("const m = kk ? mem.current.get(kk) : undefined;") && useApi.includes("kk = NOT_KEPT.has(action) ? null : keepKey(tokenId(asked), action, params)"), held: useApi.includes("void keepPut(kk, d).then((ok) => { const mm = mem.current; mm.delete(kk); if (ok) return; mm.set(kk, { data: d, at }); if (mm.size > MEM_MAX) mm.delete(mm.keys().next().value as string);"), put: keepLib.includes("export function keepPut(key: string, data: unknown): Promise<boolean> {") && keepLib.includes("if (!db) return res(false);") && keepLib.includes("t.oncomplete = () => res(true);") };
  const f2Logic = logic.includes("and only the answers this device could not keep: report 1 answered and kept on the device") && logic.includes("the panel's memory holding none of it");
  ck(`STALE-1's review (F2): the README says where this device keeps nothing a panel's own last ${memSaid?.[1] ?? "(no such sentence)"} answers stand in for its kept copies, keyed as they are, with the sign-in, and since its re-check only the answers the device could not keep (${f2Only}), as web/src/lib/useApi.ts holds them through lib/keep.ts's keepPut (MEM_MAX ${memMax}; ${Object.entries(f2Code).map(([k, v]) => `${k} ${v}`).join(", ")}), the suite checks report 1 gone back to with IndexedDB throwing (${review.includes("IndexedDB throwing") && review.includes("report 1 still drawn")}), and the logic checks report 1 kept, its copy gone, with no report from the memory (${f2Logic})`,
    !!memSaid && memSaid[1] === memMax && f2Only && Object.values(f2Code).every(Boolean) && review.includes("IndexedDB throwing") && review.includes("report 1 still drawn") && f2Logic, { memSaid: memSaid?.[1], memMax, f2Only, f2Code, f2Logic });
  // F3: the hover card
  const f3 = flat.includes("the hover card holds for the visit only a fresh answer, where it held the slow wait's kept copy, so that an answer 3 s after the card was shown never replaced it while the card stayed open, and a card moved straight to another name begins afresh, where it drew and held the last name's figures as the new one's and never read that name");
  const f3Code = { fresh: card.includes("if (a.data && a.keptAt == null) cache.set(symbol, a.data);"), name: card.includes("<CardBody key={st.symbol} symbol={st.symbol}") };
  const f3Suite = review.includes("answered 3 s after the card is shown") && review.includes("once answered, the card still open, the answer") && review.includes("then moved straight to MSFT");
  ck(`STALE-1's review (F3): the README says the hover card holds only a fresh answer for the visit and begins afresh on another name (${f3}), as components/CompanyCard.tsx has it (${Object.entries(f3Code).map(([k, v]) => `${k} ${v}`).join(", ")}), and the suite checks both, with the answer 3 s away (${f3Suite})`,
    f3 && Object.values(f3Code).every(Boolean) && f3Suite, f3Code);
  // F4: WORKING ORDERS' hold, from a line over the lists that comes or goes as from a change of the rows
  const f4 = { list: flat.includes(`WORKING ORDERS' hold (1.2 s) starts too when a line over the lists comes or goes, where "Not updated", coming 2.2 s after a cancel's answer, and on main "Not cancelled" too, put the next order's CANCEL, live, under the press`),
    measured: flat.includes(`and since its re-checks every line over the lists that comes or goes holds them, each change anew for 1.2 s: the markets line, going as Tokyo opens at the page's next drawing, and the book's own "Offline" line, going as the book's read lands 3 s after the list's, put the next order's CANCEL, live, under the press (on main too), and a second line going 1 s after the first found the rows live less than 0.2 s after it (the hold as the re-check first wrote it, measured where the CANCELs stood); a computer's drawer beside the lists, which ORDERS' own lines do not move, is held only for the book's line above them all, where the connection's return held its CANCEL for 1.2 s; and where no line comes or goes nothing is held, where the hold as first measured held one order's Cancel on a phone as its page loaded, and still rows at a drawing after the window had moved them`),
    orders: flat.includes(`from a cancel's answer and from each change of the rows drawn or of the lines over them, each change anew: "Offline", "Not updated", the line a cancel or the lost connection puts there and the markets line as a market opens (they stand over the lists and, on a phone, over one order's page; a computer's drawer stands beside them, and is not held for them), and the book's own line above them all, which moves the drawer too`) };
  const msgLine = "(msg || (net.offline && working.length > 0))";
  // (the final review of STALE-1: the hold is told by the lines drawn, `over`, ORDERS' own and the markets line, each change
  // holding anew; and by the book's line above the page, `above`, which holds the drawer too. The re-check's measure of
  // where the CANCELs stood is gone)
  const f4Code = { hold: orders.includes("const HOLD_MS = 1200;"), ids: orders.includes("const ids = working.map((o) => o.id).join();") && !orders.includes("offsetParent"),
    over: orders.includes(`const over = [keptList && "kept", refusedList && "refused", ${msgLine} && "msg", waiting.map((x) => x.v).join()].filter(Boolean).join("|");`) && orders.includes("if (overDrawn !== over) { setOverDrawn(over); if (drawn) setShift(true); }") && orders.includes("useEffect(() => { if (!shift) return; const t = setTimeout(() => setShift(false), HOLD_MS); return () => clearTimeout(t); }, [shift, over]);"),
    above: orders.includes("if (aboveDrawn !== above) { setAboveDrawn(above); if (drawn) setHold(true); }") && orders.includes("useEffect(() => { if (!hold) return; const t = setTimeout(() => setHold(false), HOLD_MS); return () => clearTimeout(t); }, [hold, ids, above]);") && bookPage.includes("const refused = !!book.error && book.error.status !== 0;") && bookPage.includes(`above={refused ? "refused" : book.keptAt != null ? "kept" : ""}`),
    drawer: orders.includes(`disabled={off || busy != null || hold || (shift && (phone || id !== "pf-o-cancel"))}`) && orders.includes(`{cancelBtn(o1, "pf-o-cancel")}`),
    lines: orders.includes(`{keptList && <p className="pf-mut pf-kept" id="pf-orders-kept">`) && orders.includes(`{refusedList && <p className="pf-msg pf-stale" id="pf-orders-stale"`) && orders.includes(`{${msgLine} && <p className="pf-msg" id="pf-orders-msg"`) && orders.includes(`<div className="pf-msg pf-orders-markets" id="pf-orders-markets">`) && bookPage.includes(`<p className="pf-mut pf-kept" id="pf-kept">Offline: what this device last read`) };
  const f4Suite = { lines: review.includes("the list's re-read refused 2.2 s on") && review.includes("refused by the server (500)") && review.includes("cancels no other order"),
    markets: review.includes("working in Tokyo, closed, its opening") && review.includes("the page drawn again: the line gone") && review.includes("a press there cancels no order"),
    book: review.includes("the connection back, the list answered at once and the book 3 s on"),
    drawer: review.includes("the drawer's CANCEL ${l1.drawer} where it stood") && review.includes("sends a cancel of order 1") && review.includes("the lists' CANCELs ${l1.rows"),
    anew: review.includes("0.4 s after the second, ${u1} where order 2's CANCEL stood between them"), still: review.includes("none held for a move no line made") && review.includes("held\" : \"live\"} as it is drawn, and a tap at once sends its cancel") };
  ck(`STALE-1's review (F4): the README says WORKING ORDERS' hold starts too when a line over the lists comes or goes, and since its re-checks from any line over the lists, each change anew, a computer's drawer only for the book's line, and nothing where no line came or went (${Object.entries(f4).map(([k, v]) => `${k} ${v}`).join(", ")}), as components/pf/Orders.tsx tells the lines it draws and the book's line above them (components/pf/Book.tsx) (${Object.entries(f4Code).map(([k, v]) => `${k} ${v}`).join(", ")}), and the suite checks "Not updated" 2.2 s on and "Not cancelled", the markets line and the book's line going, the drawer, two lines going 1 s apart, and still rows on a resize and one order's page opened on a phone (${Object.entries(f4Suite).map(([k, v]) => `${k} ${v}`).join(", ")})`,
    Object.values(f4).every(Boolean) && Object.values(f4Code).every(Boolean) && Object.values(f4Suite).every(Boolean), { f4, f4Code, f4Suite });
  // F5 and the line's condition: "Not updated" a refusal's line alone, over a list kept on this device too
  const f5 = { list: flat.includes(`"Not updated" is a refusal's line, never a lost connection's; and a list kept on this device (read with no answer, under "Offline") that the server then refused to read again stands under "Not updated" alone, with the time this device read it, CANCEL live and the bar giving the refusal's reason, where it stood under "Offline" as well, with CANCEL held, and the bar said "Slow connection" over a server that answers`), orders: flat.includes(`in place of "Offline" (since the review of STALE-1, where both lines stood), with CANCEL live, as the server that refused the read answers a cancel and checks it itself, and the bar giving the refusal's reason, the database's or the server's, where it said "Slow connection"`) };
  const f5Code = { refused: orders.includes("const refusedList = !!(d && list.error && list.error.status !== 0), keptList = list.keptAt != null && !refusedList;"), live: orders.includes("const off = net.offline || keptList;"), bar: pfLib.includes(`const why = s.error && s.error.status !== 0 && s.error.status !== 401 ? (s.error.message === DB_UNREAD ? "db" : "server") : "slow";`) && pfLib.includes("keptShown(id.current, keptOn, why)") };
  const f5Suite = review.includes(`and no "Not updated" line, which is a refusal's`) && review.includes(`no "Offline" line`) && review.includes("the bar ${q2(l1.bar)}, and CANCEL");
  ck(`STALE-1's review (F5): the README says "Not updated" is a refusal's line, never a lost connection's, and over a list kept on this device stands alone, CANCEL live, the bar giving the refusal's reason (${Object.entries(f5).map(([k, v]) => `${k} ${v}`).join(", ")}), as components/pf/Orders.tsx and web/src/lib/pf.ts have it (${Object.entries(f5Code).map(([k, v]) => `${k} ${v}`).join(", ")}), and the suite checks it with no connection and then refused (${f5Suite})`,
    Object.values(f5).every(Boolean) && Object.values(f5Code).every(Boolean) && f5Suite, { f5, f5Code });
  // R1 (the re-check of the review): the book's page and the list of books, a kept copy the server then refused to read
  // again: "Not updated", with RETRY, where "Offline" stood over the server's refusal, as ORDERS' list (F5)
  const r1 = /and since its re-check the book's page and the list of books the same, on a computer and on a phone: a kept copy that the server then refused to read again says "(Not updated: this portfolio could not be read again) \(…\)\. (It is what this device last read, as of) <time>\." and "(Not updated: your paper portfolios could not be read again) \(…\)\. (The list is what this device last read, as of) <time>\.", each with RETRY and the time this device read it, where it said "Offline" over a server that answers \(on main too\)/.exec(flat);
  const r1Orders = !!r1 && flat.includes(`the book's page and the list of books the same (since the re-check of STALE-1's review, 22 Dec 2026, where "Offline" stood over the server's refusal): a kept copy that the server then refused to read again says "${r1[1]} (…). ${r1[2]} <time>." and "${r1[3]} (…). ${r1[4]} <time>.", each with RETRY`);
  // (since PF-R1, 22 Dec 2026, the same line stands over a fresh answer refused, its second sentence then "… as of its last
  // read.": the kept copy's sentence is its first branch)
  const r1Code = !r1 ? {} : { book: bookPage.includes("const refused = !!book.error && book.error.status !== 0;") && bookPage.includes(`<p className="pf-msg pf-stale" id="pf-stale" role="status">${r1[1]} ({serverWords(book.error)}). {book.keptAt != null ? <>${r1[2]} {fmtStamp(new Date(book.keptAt))}.</> : `),
    list: books.includes("const keptLine = (list: Read<ListAnswer>): ReactNode => (list.error && list.error.status !== 0") && books.includes(`<p className="pf-msg pf-stale" id="pf-stale" role="status">${r1[3]} ({serverWords(list.error)}). {list.keptAt != null ? <>${r1[4]} {fmtStamp(new Date(list.keptAt))}.</> : `) };
  const r1Suite = !!r1 && review.includes(`^${r1[1]} \\\\(the Monitor's database could not be read\\\\)\\\\. ${r1[2]} \${STAMP}\\\\. RETRY$`) && review.includes(`^${r1[3]} \\\\(the Monitor's database could not be read\\\\)\\\\. ${r1[4]} \${STAMP}\\\\. RETRY$`) && review.includes("the connection back and the read refused (500)") && review.includes(`no "Offline" line`) && review.includes("for (const [layout, opts, q] of [DESK, PHONE]) {\n    console.log(`\\n[10 the book's page and the list of books");
  ck(`STALE-1's re-check (R1): the README says the book's page and the list of books, a kept copy the server then refused to read again, say "Not updated" with RETRY, not "Offline" (${r1 ? `"${r1[1]} (…). ${r1[2]} <time>." and "${r1[3]} (…). ${r1[4]} <time>."` : "no such sentence"}; under ORDERS too: ${r1Orders}), as components/pf/Book.tsx and views/Portfolio.tsx draw them with the server's words (${Object.entries(r1Code).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}), and the suite checks both, word for word, on a computer and on a phone (${r1Suite})`,
    !!r1 && r1Orders && Object.values(r1Code).length === 2 && Object.values(r1Code).every(Boolean) && r1Suite, { r1: r1?.slice(1), r1Orders, r1Code, r1Suite });
  // F6: one order's page, the cancel by you under its acceptance
  const f6 = { list: flat.includes(`one order's page lists "Cancelled <time> · by you" under its acceptance where the cancel's answer stands for its read, where it said CANCELLED over lines that said only Accepted`), orders: flat.includes(`CANCELLED with no CANCEL, "Cancelled <time> · by you" under its acceptance (since the review of STALE-1, where its lines said only that it was accepted)`) };
  const f6Code = orders.includes(`[...ready.events, { kind: "cancelled" as const, by: "account", at: o1.cancelledAt }]`) && orders.includes(`cancelled: "Cancelled"`) && orders.includes(`· by {e.by === "account" ? "you" : e.by}`);
  ck(`STALE-1's review (F6): the README says one order's page lists the cancel by you under its acceptance where the cancel's answer stands for its read (${Object.entries(f6).map(([k, v]) => `${k} ${v}`).join(", ")}), as components/pf/Orders.tsx draws it (${f6Code}), and the suite checks it (${review.includes("what happened to it the cancel by you after its acceptance")})`,
    Object.values(f6).every(Boolean) && f6Code && review.includes("what happened to it the cancel by you after its acceptance"), f6);
  // F7: "Not updated"'s RETRY, a phone's 44-px tap
  const f7 = flat.includes(`"Not updated"'s RETRY is a tap of 44 x 44 px on a phone, where it was 45.1 x 19.6 px`);
  const f7Code = pfCss.includes("body.pv2 .pf-stale .pf-link,.pfp .pf-stale .pf-link{display:inline-flex;align-items:center;min-height:44px;min-width:44px}");
  ck(`STALE-1's review (F7): the README says "Not updated"'s RETRY is a 44 x 44 px tap on a phone (${f7}), as web/src/styles/pf.css makes it (${f7Code}), and the suite measures it (${review.includes("is a tap of 44 x 44 px or more")})`,
    f7 && f7Code && review.includes("is a tap of 44 x 44 px or more"));
  // the suite in the README's lists: the history of the total, its last entry's total the head's, and the untimed run
  // the final review of STALE-1: a list of books kept on this device whose next read is the paper switch off (404) speaks,
  // where it said "loading…" (useRead kept the copy's time with no rows); the book's "Not updated" line on a phone where its
  // "Offline" line stood
  const fin = { list: flat.includes(`and since its final review a list of books shown from this device's copy whose next read is the server's paper switch off (404) says "Your paper portfolios could not be read: Paper portfolios are not available yet. Nothing in them has changed." with RETRY, where it said "loading…" for as long as it stood (on main too)`),
    phone: flat.includes(`and on a phone the book's "Not updated" line stands where its "Offline" line stood, 16 px from the left and 12 px under the tab row, where it sat 8 px from the left, 4 px under it`) };
  const finCode = { drop: pfLib.includes(`const drop = err.status === 404 || action === "pf_order"; return kept ? { data: kept.data, error: err, loading: false, keptAt: kept.at } : { data: drop ? null : x.data, error: err, loading: false, keptAt: drop ? null : x.keptAt };`),
    reader: src("views/Portfolio.tsx").includes("const readError = (list: Read<ListAnswer>): ReactNode => (list.error && list.keptAt == null") && src("views/Portfolio.tsx").includes("Your paper portfolios could not be read: {serverWords(list.error)}. Nothing in them has changed."),
    margin: pfCss.includes(".pfp>.pf-err,.pfp>.pf-mut,.pfp>.pf-stale{margin:12px 8px 0}") };
  const finSuite = review.includes("the connection back and the list answered 404, the paper switch off") && review.includes(`"Your paper portfolios could not be read: Paper portfolios are not available yet. Nothing in them has changed. RETRY"`) && review.includes("where the \"Offline\" line stood`");
  ck(`STALE-1's final review: the README says a list of books kept on this device whose next read is the paper switch off says so with RETRY, and the book's "Not updated" line on a phone stands where its "Offline" line stood (${Object.entries(fin).map(([k, v]) => `${k} ${v}`).join(", ")}), as web/src/lib/pf.ts, views/Portfolio.tsx and styles/pf.css have it (${Object.entries(finCode).map(([k, v]) => `${k} ${v}`).join(", ")}), and the suite checks both (${finSuite})`,
    Object.values(fin).every(Boolean) && Object.values(finCode).every(Boolean) && finSuite, { fin, finCode, finSuite });

  const head = /\(`web\/e2e`, ([\d,]+) checks in (\d+) suites on/.exec(flat), last = /`stale-switch` \(\d+\) [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\), and the review of STALE-1's new suite `stale-review` \((\d+)\) [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\)/.exec(flat);
  const n = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  // (since ERR-2, 22 Dec 2026, its entry is not the last: [ERR2] below holds the head's total to the newest one)
  const sums = !!head && !!last && n(last[1]) + n(last[3]) === n(last[4]) && n(last[2]) + 1 === n(last[5]);
  const untimed = /STALE-1's `stale-switch` and its review's `stale-review` (?:and [^.;]*? )?together is not timed/.test(flat);
  ck(`STALE-1's review: the README's history of the browser checks adds \`stale-review\` (${last ? `${last[3]}: ${last[1]} in ${last[2]} suites to ${last[4]} in ${last[5]}` : "no such entry"}; the head gives ${head ? `${head[1]} in ${head[2]}` : "none"}), names it among the suites not timed in one run (${untimed}), and run.cjs runs it (${run.includes('{ name: "stale-review", needs: ["standin"] }')})`,
    sums && untimed && run.includes('{ name: "stale-review", needs: ["standin"] }'), { head: head?.slice(1), last: last?.slice(1) });
}

console.log("\n[ERR2] ERR-2 (22 Dec 2026): the README's words for a box with nothing to draw over a failed read or one on its way are the code's");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " "), web = (f: string): string => { try { return readText(new URL(`../web/${f}`, import.meta.url), "utf8"); } catch { return ""; } };
  const failed = web("src/lib/failed.ts"), panel = web("src/components/Panel.tsx"), suite = web("e2e/empty-titles.cjs"), run = web("e2e/run.cjs");
  // every page file that draws such a box: a box drawn with a read's failure under its own words for no data ("No
  // headlines" over "the Monitor's database could not be read") is left only where the README leaves it to the owner
  const files = ["src/views/Equities.tsx", "src/views/EquitiesPhone.tsx", "src/views/RatesFx.tsx", "src/views/RatesPhone.tsx", "src/views/Market.tsx", "src/views/MarketPhone.tsx", "src/views/News.tsx", "src/views/NewsPhone.tsx",
    "src/components/Earnings.tsx", "src/views/Watchlist.tsx", "src/views/WatchlistPhone.tsx", "src/views/Research.tsx", "src/views/ResearchPhone.tsx"];
  const plain = files.flatMap((f) => [...web(f).matchAll(/<Empty title=("[^"]*"|\{[^}]*\})>\{[\w.]*?(\w+)\.error \?\?/g)].map((m) => `${f.split("/").pop()}: ${m[1]}`));
  const owners = ['"No calendar loaded"', '"No policy rates loaded"'];
  const said = {
    rule: flat.includes(`say ERR-1's "Not read" over the answer's words where the read failed with nothing on hand, and "Loading", with no line, while it is on its way`),
    kept: flat.includes("a box whose read answered with nothing for it keeps its own words"),
    owner: flat.includes(`ECONOMIC CALENDAR and the policy rates' table say "Loading" while they wait and keep "No calendar loaded" and "No policy rates loaded" over a failure, which say nothing false, until the owner rules on them`),
    where: flat.includes("`ReadEmpty` in `web/src/components/Panel.tsx`, by `emptyOf` in `web/src/lib/failed.ts`"),
  };
  const code = { emptyOf: failed.includes(`export const emptyOf = (s: ReadState): "answered" | "failed" | "loading" => (s.data != null && !s.other ? "answered" : s.error && (!s.loading || s.retry) ? "failed" : "loading");`)
      && failed.includes("loading: out.some((r) => r.loading && !(r.error && r.retry))") && failed.includes("const out = rs.filter((r) => r.data == null || r.other)") && web("src/lib/useApi.ts").includes("retry: s.error != null && s.errFor === mine") && web("src/lib/useApi.ts").includes("retry: state.error != null && state.errFor === req, other: state.data != null && state.for !== req") && web("src/lib/useApi.ts").includes("other: s.data != null && s.for !== mine"),
    box: panel.includes(`return k === "failed" ? <Empty title={failedTitle(read)}>{read.error}</Empty> : k === "loading" ? <Empty title={wait} /> : <Empty title={title}>{children}</Empty>;`) };
  // the history of the total: the stale-review entry, FAIL-1's after it (merged first), then this one, its sum the head's
  const head = /\(`web\/e2e`, ([\d,]+) checks in (\d+) suites on/.exec(flat), all = /`stale-review` \(\d+\) [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\), and FAIL-1's (\d+) more in `failed-titles` [^()]*\(([\d,]+), counted on the engineer's machine; GitHub's letter placement counts 2 more\), and ERR-2's new suite `empty-titles` \((\d+)\) [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\)/.exec(flat);
  const n = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  // (last: stale-review's suites, then this entry's count, total and suites, as the check's words give them)
  const last = all ? [all[0], all[1], all[2], all[5], all[6], all[7]] : null;
  // (since STALE-2 its entry is not the last: [STALE2] holds the head's total to the newest one; the suites are this entry's)
  // (since STALE-2's ninth check its suites are not the head's either: [STALE2] holds the chain from this entry's 80 to
  // the head's 81)
  const sums = !!head && !!all && n(all[1]) + n(all[3]) === n(all[4]) && n(all[4]) + n(all[5]) === n(all[6]) && n(all[2]) + 1 === n(all[7]) && suite.length > 0;
  ck(`ERR-2: the README says a box with nothing to draw says "Not read" over a failed read and "Loading" while it is on its way, keeps its own words over an answer with none, and leaves two titles to the owner (${Object.entries(said).map(([k, v]) => `${k} ${v}`).join(", ")}), as lib/failed.ts and components/Panel.tsx draw it (${Object.entries(code).map(([k, v]) => `${k} ${v}`).join(", ")}); no other box draws a read's failure under its own words (${plain.filter((x) => !owners.some((o) => x.endsWith(o))).join("; ") || "none"}); its history adds \`empty-titles\` (${last ? `${last[3]}: ${last[1]} in ${last[2]} suites to ${last[4]} in ${last[5]}` : "no such entry"}), the head's total (${head ? `${head[1]} in ${head[2]}` : "none"}), and run.cjs runs it`,
    Object.values(said).every(Boolean) && Object.values(code).every(Boolean) && plain.length === 4 && plain.every((x) => owners.some((o) => x.endsWith(o))) && sums
      && /and its review's `stale-review` and FAIL-1's checks in `failed-titles` and ERR-2's `empty-titles` (?:and [^.;]*? )?together is not timed/.test(flat) && run.includes('{ name: "empty-titles", needs: ["standin"] }'), { said, code, plain, head: head?.slice(1), last: last?.slice(1) });
}

console.log("\n[STALE2] STALE-2 (22 Dec 2026): what README.md says of a 404 asked again slowly and of EQUITIES' count and currency while another index's statistics are on their way, held to the code and to stale-review-2");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " "), web = (f: string): string => { try { return readText(new URL(`../web/${f}`, import.meta.url), "utf8"); } catch { return ""; } };
  const api = web("src/lib/useApi.ts"), eq = web("src/views/Equities.tsx"), eqp = web("src/views/EquitiesPhone.tsx"), suite = web("e2e/stale-review-2.cjs"), run = web("e2e/run.cjs");
  const said = { kept: flat.includes(`and since STALE-2 (22 Dec 2026) asked again, its answer slow or failing, whatever the panel drew between, as well, where the slow wait drew its kept copy over "Not found" until the 404 came back, at each minute's ask again, and a failure after it, or after another piece drawn, drew it under its dated bar (on main too; a failure then says "Not read" over its words). Whether there is such a thing goes by the newest answered ask of it, so a late answer of an abandoned ask changes nothing, and a 404 that is the newest answer also removes the request's kept copy from the device, as a deleted book's: no other panel, RESEARCH opened again nor a reload draws it, and a kept copy of it already on screen goes when it lands, in every panel of the request on the page (RESEARCH opened again while it was on its way, an ask the panel left), and a panel asking that request now takes the newest answer of an ask it left as its own ask's: a 404 as its own would be (an answer of it on hand stays, under the server's error with its time, as through any refused refresh, and the panel is asked again at the app's refresh), an answer drawn fresh, the server serving again where the panel was refused (drawn so, or its refusal landed and not yet drawn, no ask of it on its way since), with no ask again for it by that panel or the one answered when the server is said to serve again (at the connection's own return a panel whose last ask got no answer asks again, as NET-2 has it), a failure still being drawn from the device's read stepping aside for it, and held in the panel's memory where the device keeps nothing, as its own answer is (STALE-2's final checks: they drew the removed piece under "No connection. Data from <its time>", and the answer stayed off screen until the app's next refresh, on main too)`),
    eq: flat.includes("EQUITIES the last index's statistics, named since STALE-2 by their own list, the strip's count, the currency, the members' credit, SECTOR PERFORMANCE's tooltip, HEAT MAP's size words, the STAND-IN badge and a sector's drawer, MARKET BREADTH's history drawn only where it is of that list, with MOVERS' contribution drawn only over the page's own list, where they named the new index over the last one's figures, on main too") };
  const code = { kept: api.includes(": kept && !none && !wasGone ?") && api.includes("wasGone = !!kk && goneKeys.has(kk)") && api.includes("if (kk && e instanceof ApiError && e.status === 404 && settle(kk, n)) {")
      && api.includes("keepDel(kk); mem.current.delete(kk);") && api.includes("const newest = !!kk && settle(kk, n); if (newest) goneKeys.delete(kk!);") && api.includes("if (kk && newest && getToken() === asked) void keepPut(kk, d)")
      && api.includes("s.data != null && s.for === mine && !((none || wasGone) && s.keptAt != null) ?") && api.includes(": s.data != null && loading && !(wasGone && s.for === mine && s.keptAt != null) ?")
      && /\nconst settled = new Map<string, number>\(\), goneKeys = new Set<string>\(\);\n/.test(api) && /\nconst hearers = new Set<\(h: Heard\) => boolean>\(\);\n/.test(api)
      && api.includes("if (getToken() === asked) tell({ kk, mine, gone: true, error: e.message, src: alive ? id.current : undefined });") && api.includes("const over = kk && newest && getToken() === asked ? tell({ kk, mine, gone: false, d, at, src: alive ? id.current : undefined }) : false;")
      && api.includes("if (h.src === id.current) return false;") && api.includes("if (h.kk === cur.current) {") && api.includes('const why = { error: h.error ?? "not found", refused: "server" as const, missing: true, errFor: h.mine };')
      && api.includes("set((s) => ({ ...s, data: h.d as T, for: h.mine, error: null, keptAt: null,") && (api.match(/refusalOver\(\)/g) ?? []).length === 1 && api.includes("if (was || over) refusalOver();")
      && api.includes("const tell = (h: Heard): boolean => { let refused = false; for (const f of [...hearers]) if (f(h)) refused = true; return refused; };")
      && api.includes("const refused = wasRefused.current || (refusedLast.current && !onItsWay.current);") && api.includes("        return refused;")
      && api.includes("if (h.gone) set((s) => (s.for === h.mine && s.keptAt != null ?") && api.includes("    cur.current = kk;") && (api.match(/src: alive \? id\.current : undefined/g) ?? []).length === 3
      && api.includes("failed.current = false; refusedLast.current = false; wasRefused.current = false; waiting.current = false;") && api.includes("tell({ kk, mine, gone: false, d, at, unkept: true, src: alive ? id.current : undefined });")
      && api.includes("if (h.unkept) { if (h.kk === cur.current) { const mm = mem.current;")
      && api.includes("  const heard = useRef(0);") && api.includes("      if (h.kk === cur.current) {\n        heard.current++;") && api.includes("if (since != null && heard.current !== since) { set((s) => (s.loading ? { ...s, loading: false } : s)); return; }")
      && api.includes("e instanceof ApiError && e.status === 404, heard.current);")
      // (the panel answered: its own state settled, then the page told, then the server said to serve again: STALE-2's
      // fifth and sixth checks)
      && [api.indexOf("const was = alive && wasRefused.current;"), api.indexOf("if (alive) { wasRefused.current = false; waiting.current = false; }"), api.indexOf("const over = kk && newest && getToken() === asked ? tell({ kk, mine, gone: false, d, at, src: alive ? id.current : undefined }) : false;"), api.indexOf("if (was || over) refusalOver();")].every((x, i, a) => x > 0 && (i === 0 || x > a[i - 1]))
      // (the scopes: goneKeys, settled and the listeners at module level, none of them again in the hook: STALE-2's fourth check)
      && !/\b(?:const|let) (?:hearers|tell|goneKeys|settled)\b/.test(api.slice(api.indexOf("export function useApi"))) && api.includes("hearers.add(f); return () => { hearers.delete(f); };"),
    eq: eq.includes("<PricedCount idx={s.idx} rows={s.rows}") && eq.includes("const sx = s?.idx ?? ix.stats, own = sx === ix.stats,") && eq.includes("const ccy = CCY[sx] ?? \"\";") && eqp.includes("const ccy = CCY[sx] ?? \"\";")
      && eq.includes("const mSrc = MEMBERS_SOURCE[sx]") && eq.includes("sectorsTip(sx, here)") && eq.includes("const standIn = sp.statsNote ?") && eq.includes("<SectorDrawer title={sp.label}") && eq.includes("const cbOn = own && drawsContrib(") && eq.includes("const five = s && own ? fiveOf(")
      && eq.includes('jp={sx === "NK225" || sx === "TOPIX"}') && eq.includes("s && own && drawsTaiexPart(") && eq.includes('(sx === "NDX" ? "cap share in Nasdaq\'s list" : "index weight")')
      && eqp.includes("{sp.statsNote && <span") && eqp.includes("full={membersCard(sx,")
      && [eq, eqp].every((c) => c.includes('const hist = bh.data && bh.for === keepKey(null, "breadth_history", { idx: sx, days: 1100 }) ? bh.data.rows : [];') && !c.includes("bh.data?.rows")) };
  const checks = suite.includes("asked again by the app's refresh, its 404 2.5 s away") && suite.includes("then the S&P 500 picked, its statistics on their way") && suite.includes("then NASDAQ COMP picked, its statistics on their way")
    && suite.includes("a phone's Screener card opened while NASDAQ COMP's statistics are on their way") && suite.includes("NASDAQ COMP picked, its statistics on their way: \"${h1}\"") && suite.includes("Back, NIKKEI 225's statistics on their way")
    && suite.includes("MARKETS, then RESEARCH again with no answer") && suite.includes("the page reloaded with no answer") && suite.includes("the first ask's 404 lands: ${said(v2)}")
    && suite.includes("MARKETS, then RESEARCH again, refused at once") && suite.includes("the left ask's answer lands: the new text") && suite.includes("its statistics on their way, its history answered")
    && suite.includes("its 404 3 s away: drawn ${JSON.stringify(seq)}") && suite.includes('!!document.querySelector(".brchart .uplot")')
    && suite.includes("report 1 asked again ${again} time(s)") && suite.includes("the site's data blocked, report 2 read") && suite.includes("the US curve asked by both panels")
    && suite.includes('await ratesUS("17b ') && suite.includes('await ratesUS("17c ') && suite.includes('await ratesUS("17d ') && suite.includes("[17e RATES & FX's two US curve panels, one refused and the other answered 30 ms later") && suite.includes("[17f RATES & FX, POLICY RATES refused over its kept copy") && suite.includes("[17g RESEARCH refused once, a kept copy drawn since, an answer heard");
  const head = /\(`web\/e2e`, ([\d,]+) checks in (\d+) suites on/.exec(flat), last = /`empty-titles` \(\d+\) [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\), and STALE-2's (\d+) more, a suite of their own since its ninth check, `stale-review-2`, [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\)/.exec(flat);
  const n = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  // (since its ninth check a suite of their own: one suite more, in part 2 after layout-guard-2)
  const sums = !!head && !!last && n(last[1]) + n(last[3]) === n(last[4]) && n(last[2]) + 1 === n(last[5])   /* (since PF-R its entry is not the last: [PF-R] holds the head) */
    && run.includes('{ name: "stale-review-2", needs: ["standin"] },') && /const PART_TWO = \[[^\]]*"stale-review-2"/.test(run)
    && flat.includes("Since STALE-2's ninth check (22 Dec 2026) its checks are a suite of their own, `stale-review-2` (30), in part 2 after `layout-guard-2`");
  ck(`STALE-2: the README says a 404 asked again slowly keeps "Not found" and EQUITIES names the statistics it draws by their own list (${Object.entries(said).map(([k, v]) => `${k} ${v}`).join(", ")}), as useApi.ts and the EQUITIES views have it (${Object.entries(code).map(([k, v]) => `${k} ${v}`).join(", ")}), stale-review-2 checks both (${checks}), and its history adds them to the total before it (${last ? `${last[1]} + ${last[3]} = ${last[4]} in ${last[5]}` : "no such entry"}; PF-R's entry, after it, holds the head, ${head ? `${head[1]} in ${head[2]}` : "none"})`,
    Object.values(said).every(Boolean) && Object.values(code).every(Boolean) && checks && sums, { said, code, checks, head: head?.slice(1), last: last?.slice(1) });
}

console.log("\n[PF-R] PF-R (22 Dec 2026): the README's words for the paper book's reads that the server refuses over a fresh answer, asked again as a panel's, and one order's read that answers it cancelled, are the code's and its suite's");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string) => readText(new URL(`../web/src/${f}`, import.meta.url), "utf8");
  const pfLib = src("lib/pf.ts"), bookPage = src("components/pf/Book.tsx"), books = src("views/Portfolio.tsx"), orders = src("components/pf/Orders.tsx"), help = src("components/Help.tsx");
  const suiteAt = new URL("../web/e2e/pf-refused.cjs", import.meta.url), suite = existsSync(suiteAt) ? readText(suiteAt, "utf8") : "";
  const run = readText(new URL("../web/e2e/run.cjs", import.meta.url), "utf8"), feed = readText(new URL("../web/e2e/stale-feed.cjs", import.meta.url), "utf8");
  const esc = (x: string) => x.replace(/[.()]/g, (c) => `\\${c}`);
  // PF-R1: the lines over a fresh answer whose next read the server refused, as the book's page and the list of books draw
  // them (the kept copy's branch is STALE-1's R1 above), and as the suite reads them whole
  const said = /a fresh answer whose next read the server refused says so too, "(Not updated: this portfolio could not be read again) \(…\)\. (It is as of its last read\.)" and "(Not updated: your paper portfolios could not be read again) \(…\)\. (The list is as of its last read\.)", with RETRY, where nothing said so/.exec(flat);
  const lines = !said ? {} : {
    book: bookPage.includes(`const kept = refused\n    ? <p className="pf-msg pf-stale" id="pf-stale" role="status">${said[1]} ({serverWords(book.error)}). {book.keptAt != null ? <>It is what this device last read, as of {fmtStamp(new Date(book.keptAt))}.</> : "${said[2]}"} <button type="button" className="pf-link" onClick={book.reload}>RETRY</button></p>`),
    list: books.includes(`(list.error && list.error.status !== 0\n  ? <p className="pf-msg pf-stale" id="pf-stale" role="status">${said[3]} ({serverWords(list.error)}). {list.keptAt != null ? <>The list is what this device last read, as of {fmtStamp(new Date(list.keptAt))}.</> : "${said[4]}"} <button type="button" className="pf-link" onClick={list.reload}>RETRY</button></p>`),
    // (the book's line, coming over ORDERS, holds WORKING ORDERS as its other lines do: the review of PF-R, whose check fails
    // where ORDERS is told nothing of it)
    above: bookPage.includes(`above={refused ? "refused" : book.keptAt != null ? "kept" : ""}`) && flat.includes("(the book's, coming over ORDERS, holds WORKING ORDERS for 1.2 s as its other lines do)") && suite.includes("[8 WORKING ORDERS: the book's line over a fresh answer, coming under a press") && suite.includes("!/ live$/.test(u1) && st.cancels.length === 0"),
    suite: suite.includes(`/^${esc(said[1])} \\(the Monitor's database could not be read\\)\\. ${esc(said[2])} RETRY$/`) && suite.includes(`/^${esc(said[3])} \\(the Monitor's database could not be read\\)\\. ${esc(said[4])} RETRY$/`) };
  ck(`PF-R1: the README quotes the lines over a fresh answer whose next read the server refused (${said ? `"${said[1]} (…). ${said[2]}" and "${said[3]} (…). ${said[4]}"` : "no such sentence"}), as components/pf/Book.tsx and views/Portfolio.tsx draw them with the server's words, the book's above ORDERS too, and the suite reads them whole (${Object.entries(lines).map(([k, v]) => `${k} ${v}`).join(", ") || "none"})`,
    !!said && Object.values(lines).length === 4 && Object.values(lines).every(Boolean), { said: said?.slice(1), lines });
  // PF-R1: the bar, the refusal's reason with the answer's time, for each read with a fresh answer on screen; Help's sentence
  // that said the bar did not show it gone (the bar does), and stale-feed's check of Help reading it gone
  const bar = { said: flat.includes("and the bar gives the refusal's reason with the time of the answer on screen, for the book, the list of books, the new portfolio's form and ORDERS' list, as a panel's (DB-R2b)") && flat.includes("and the bar gives the refusal's reason with that answer's time, for the new portfolio's form and ORDERS' list as well"),
    code: pfLib.includes(`const keptOn = s.data == null ? null : s.keptAt ?? (why !== "slow" ? gotAt : null);`) && pfLib.includes("setGotAt(Date.now());") && pfLib.includes("keptShown(id.current, keptOn, why)"),
    help: !help.includes("is not shown by this bar") && feed.includes("&& !conn.text.includes(pfLine)"),
    suite: ["dated as the book's answer", "dated as the list's answer", "dated as the facts' answer"].every((x) => suite.includes(x)) };
  ck(`PF-R1: the README says the bar gives a refusal over a fresh answer of the book, the list of books, the form and ORDERS' list with that answer's time, as web/src/lib/pf.ts has it, Help no longer says the bar does not show it, and the suite dates the bar so (${Object.entries(bar).map(([k, v]) => `${k} ${v}`).join(", ")})`, Object.values(bar).every(Boolean), bar);
  // PF-R2: asked again as a panel's: at each refresh, none while on its way, where another refused part is answered (its
  // count unmoved), never at the connection's return; an answer after a refusal sets the others asking (refusalOver)
  const again = { said: flat.includes("a paper read the server refused asks again at each of the page's refreshes, none while it is on its way, and where another part the server refused is answered, as a panel's, never at the connection's return (NET-2b)") && flat.includes("whatever its own rhythm, and since PF-R, 22 Dec 2026, the paper book's reads too, which waited for RETRY or their own turn, five refreshes"),
    refresh: pfLib.includes("useEffect(() => { const f = () => { if (refusedLast.current && !onItsWay.current) setAgain((n) => n + 1); }; window.addEventListener(REFRESH_EVENT, f);"),
    back: pfLib.includes("if (!onItsWay.current && (none.current || (refusedLast.current && !conn))) setAgain((n) => n + 1);") && pfLib.includes("const conn = backsSoFar() !== backsSeen.current;"),
    set: pfLib.includes("refusedLast.current = err.status !== 0 && err.status !== 401;") && pfLib.includes("if (was) refusalOver();"),
    suite: ["a refresh while that read is on its way", "a return of the connection with no refresh", "ORDERS' RETRY pressed: the book asked again"].every((x) => suite.includes(x)) };
  ck(`PF-R2: the README says a paper read the server refused asks again at each refresh, none while it is on its way, where another refused part is answered, never at the connection's return, as web/src/lib/pf.ts useRead has it, and the suite checks each (${Object.entries(again).map(([k, v]) => `${k} ${v}`).join(", ")})`, Object.values(again).every(Boolean), again);
  // PF-R3: one order's read that answers it cancelled is its state in WORKING ORDERS, as a cancel's answer
  // (and where no order's page is open, the lost cancel's line, "This page shows the order's state once the server answers",
  // is kept at the next refresh after the server serves the list again: PF-R2's ask again, no new words)
  const r3 = { said: flat.includes("and one order's read that answers it cancelled takes it out of WORKING ORDERS, as a cancel's answer does") && flat.includes("and where no order's page is open the lists show it at the next refresh after the server serves the list again, as the lost cancel's line says they will"),
    code: orders.includes(`const oneGone = one.data?.order.state === "cancelled" ? one.data.order : null;`) && orders.includes("if (oneGone && !gone[`${book.id}:${oneGone.id}`]) setGone((g) => ({ ...g, [`${book.id}:${oneGone.id}`]: oneGone }));"),
    lost: orders.includes(`offline: "No answer from the server: the cancel may not have been made. This page shows the order's state once the server answers."`),
    suite: suite.includes("the order's own read answering CANCELLED") && suite.includes(`w === "1 live" && log === "2 cancelled, 1 working"`) && suite.includes("the app's next refresh reads it"),
    // (PF-R's review: a deleted book forgotten once at its 404 asked again; the list's lines on a phone; the owner's items)
    review: flat.includes("a deleted book's 404, asked again at each refresh, forgets it once, not again each minute") && flat.includes("left to the owner: holding CANCEL while a read is refused, the lost cancel's line's words, a line on NEW PAPER PORTFOLIO, and a guard against identical notes saved twice")
      && src("lib/pf.ts").includes("&& forgot.current !== q.id) { forgot.current = q.id; forgetBook(q.id); }") && src("styles/pf.css").includes(".mp>.pf-stale,.mp>.pf-kept{margin:12px 8px 0}")
      && src("styles/pf.css").includes(".mp>.pf-kept{font-size:12.5px}") && src("views/Portfolio.tsx").includes("if (!rows.length) return <NoBook phone={phone} state={null} line={keptLine(list)} />;")
      && flat.includes("an account with no book gets the list's line too, over the starts, where it had the bar's part and no line (its re-check)") && suite.includes("no book, the list's empty answer read") };
  ck(`PF-R3: the README says one order's read that answers it cancelled takes it out of WORKING ORDERS, as components/pf/Orders.tsx has it, and the suite checks it beside a computer's drawer and on a phone back from the order's page, and the lost cancel's line kept at the next refresh (${Object.entries(r3).map(([k, v]) => `${k} ${v}`).join(", ")})`, Object.values(r3).every(Boolean), r3);
  // the suite in the README's lists: the history of the total, its entry's total the head's, and the untimed run
  // (since STALE-2 merged first, its entry, `stale-review-2`, comes before this one; this entry is the last and holds the head)
  const head = /\(`web\/e2e`, ([\d,]+) checks in (\d+) suites on/.exec(flat), entry = /a suite of their own since its ninth check, `stale-review-2`, [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\), and PF-R's new suite `pf-refused` \((\d+)\) [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\)/.exec(flat);
  const n = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  // (since PHONE-1, 23 Dec 2026, an entry follows it, which starts from its total and ends at the head's: [PH1])
  const followed = !!entry && flat.includes(`(${entry[4]} in ${entry[5]} suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and PHONE-1's new suite \`phone-back\``);
  const sums = !!head && !!entry && n(entry[1]) + n(entry[3]) === n(entry[4]) && n(entry[2]) + 1 === n(entry[5]) && followed;
  // (since FOLLOW-1, 23 Dec 2026, the sentence names its checks after PHONE-1's suite)
  const untimed = /and STALE-2's `stale-review-2` and PF-R's `pf-refused` and PHONE-1's `phone-back` (?:and [^.;]*? )?together is not timed/.test(flat);
  ck(`PF-R: the README's history of the browser checks adds \`pf-refused\` (${entry ? `${entry[3]}: ${entry[1]} in ${entry[2]} suites to ${entry[4]} in ${entry[5]}` : "no such entry"}), followed by PHONE-1's entry from that total (${followed}; the head ${head ? `${head[1]} in ${head[2]}` : "none"}), names it among the suites not timed in one run (${untimed}), and run.cjs runs it (${run.includes('{ name: "pf-refused", needs: ["standin"] }')})`,
    sums && untimed && run.includes('{ name: "pf-refused", needs: ["standin"] }'), { head: head?.slice(1), entry: entry?.slice(1) });
}

console.log("\n[PH1] PHONE-1 (22 Dec 2026): a name's page's own \"‹ Back\", NEWS's, EQUITIES' and WATCHLIST's lists kept after Back, and a phone's 44-px taps, as README.md says, held to the page's code and to the suite");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const bare = (t: string): string => t.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");   // the code without its comments
  const webFiles = (d: string): string[] => readdirSync(new URL(`../web/src/${d}`, import.meta.url), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? webFiles(`${d}${e.name}/`) : /\.(ts|tsx)$/.test(e.name) ? [`${d}${e.name}`] : []));
  const nav = src("web/src/lib/nav.ts"), run = src("web/e2e/run.cjs"), suite = src("web/e2e/phone-back.cjs"), css = src("web/src/styles/tokens.css");
  // (1) PH-BACK-1: "‹ Back" by the entry's own state, never by history.length (a sheet, Help and a tab visited and left
  // count in it: as its window's first entry it did nothing, and after another site's page it left the Monitor)
  const BACK = `A name's page's own "‹ Back" goes back to the Monitor's entry the page was opened from, which the entry's state names, also after the page is loaded again or its address entered again, and past the entries a sheet, Help and the tour leave on it, and opens MARKETS where it names none (the window's first entry, one after another site's page, one a new load of the page begins on)`;
  const byLength = webFiles("").filter((f) => /history\.length/.test(bare(src(`web/src/${f}`))));
  const navOk = nav.includes('const n = backBy();\n  if (n != null) { try { history.go(-n); return; } catch { /* no history: MARKETS below */ } }\n  location.hash = "market";') && nav.includes("current = stamp(current);") && nav.includes("...(from ? { [FROM]: from, ...(steps > 0 ? { [STEPS]: steps } : {}) } : {})") && nav.includes('const KEY = "omNav", FROM = "omNavFrom", STEPS = "omNavSteps"')
    // (PHONE-1's review: past the same page's entries an address entered again makes, and past a sheet's, Help's and the
    // player's, which carry the page's state; the address entered again names the entry the one before it named)
    && nav.includes("return 1 + steps + (s.omSheet === true ? 1 : 0) + (s.omTour === true ? 1 : 0);") && nav.includes("current = curFrom ? stamp(curFrom, curBy) : stamp();") && nav.includes("const ui = entryUi.get(current); if (ui) entryUi.set(key, { ...ui }); else entryUi.delete(key);") && nav.includes("if (scroller()) { leftAt.set(current, holdAt ?? pageScroll()); leftAt.delete(key); }") && nav.includes("stopHold = end; holdAt = y;")
    && src("web/src/components/Sheet.tsx").includes("entry = true; navPushed();") && src("web/src/components/Tour.tsx").includes('[KEY]: true }, ""); navPushed();')
    && flat.includes("also after the page is loaded again or its address entered again, and past the entries a sheet, Help and the tour leave on it, and opens MARKETS where it names none");
  const pages = ["AssetPhone", "InstrumentPhone", "AssetPhoneLegacy"].filter((v) => { const t = src(`web/src/views/${v}.tsx`); return t.includes('import { navBack } from "../lib/nav";') && t.includes('className="mp-back" onClick={navBack}'); });
  ck(`PH-BACK-1: the README says "${BACK.slice(0, 80)}…" (${flat.includes(BACK)}); lib/nav.ts names the entry each new entry was made from and goes back only from such an entry, else to MARKETS (${navOk}); the stock page, an instrument's and the page for a server from before use it (${pages.join(", ") || "none"}); no file of the page decides by history.length (${byLength.join(", ") || "none"})`,
    flat.includes(BACK) && navOk && pages.length === 3 && byLength.length === 0, { back: flat.includes(BACK), navOk, pages, byLength });
  // (2) PH-BACK-2: the phone's NEWS, EQUITIES and WATCHLIST keep their lists' state with the entry (lib/nav.ts
  // useEntryState), as MARKETS and RATES & FX keep their open row; and an entry that comes on screen while the view
  // stays drawn (EQUITIES' Index pick, Back and Forward between two indices) keeps what the view shows
  const KEEP = "a phone's NEWS, EQUITIES and WATCHLIST picks and the rows they show as they were left (since PHONE-1, 22 Dec 2026)";
  const CARRY = "EQUITIES' also on another index its Index pick took them to, as they stood on the screen, a screener sector that index has not reading All there";
  const carried = nav.includes("const at = useRef(current);\n  useLayoutEffect(() => { if (at.current === current) return; at.current = current; if (current) entryUi.set(current, { ...(entryUi.get(current) ?? {}), [name]: v }); });");
  const names = (f: string): string[] => [...bare(src(`web/src/views/${f}.tsx`)).matchAll(/useEntryState(?:<[^>]*>)?\("([^"]+)"/g)].map((m) => m[1]);
  const want: Record<string, string[]> = {
    NewsPhone: ["news.type", "news.impact", "news.scope", "news.ccy", "news.region", "news.big", "news.category", "news.shown"],
    EquitiesPhone: ["scr.q", "scr.sector", "scr.above200", "scr.nearHi", "scr.nearLo", "scr.sort", "scr.desc", "scr.shown", "scr.limit", "eq.period", "eq.window", "eq.open"],
    WatchlistPhone: ["watch.period"],
  };
  const kept = Object.entries(want).map(([f, w]) => ({ f, ok: JSON.stringify(names(f).sort()) === JSON.stringify([...w].sort()) }));
  const noPlain = !/\buseState\b/.test(bare(src("web/src/views/NewsPhone.tsx"))) && !/\buseState\b/.test(bare(src("web/src/views/EquitiesPhone.tsx"))) && !/useState<Key>/.test(src("web/src/views/WatchlistPhone.tsx"));
  ck(`PH-BACK-2: the README says lib/nav.ts keeps "${KEEP}" (${flat.includes(KEEP)}), "${CARRY}" (${flat.includes(CARRY)}), and each view keeps them with useEntryState (${kept.map((k) => `${k.f} ${k.ok}`).join(", ")}), none of them in a plain useState (${noPlain}), which writes what is shown to an entry that comes on screen while the view stays drawn (${carried})`,
    flat.includes(KEEP) && flat.includes(CARRY) && kept.every((k) => k.ok) && noPlain && carried && src("web/src/views/EquitiesPhone.tsx").includes('const sec = sectors.includes(sector) ? sector : "All";') && src("web/src/views/EquitiesPhone.tsx").includes('useEffect(() => { if (!sectors.includes(sector)) setSector("All"); }, [sectors]);'), { keep: flat.includes(KEEP), carry: flat.includes(CARRY), carried, kept, names: Object.keys(want).map(names) });
  // (3) PH-TAP-MENU and PH-TAP-SRC: the README's phone rule, 44 x 44 px, for the menu's chips, Help's CLOSE and a piece's
  // sources, in rules of the phone layout and of a phone's RESEARCH piece only (a computer's are as they were)
  const TAPS = "and 44 x 44 px or more to the finger for each chip of the phone's menu, Help's CLOSE and each source of an opened RESEARCH piece, a computer's as they were";
  const rules = {
    menu: css.includes("body.pv2 #topbar .bmq .chip-sm,body.pv2 #topbar .bmq .chip{font-size:13px;line-height:20px;letter-spacing:.04em;padding:11px 13px;margin:0;border-radius:9px;min-height:44px}") && css.includes("body.pv2 #topbar .bmq #help-ctl{min-width:44px}"),
    close: css.includes("body.pv2 .helphead .chip-sm{font-size:13px;line-height:20px;padding:11px 13px;border-radius:9px;min-width:44px;min-height:44px;text-align:center}"),
    sources: css.includes(".mp-doc .src li>a{display:flex;align-items:center;min-height:44px;padding:4px 0}") && css.includes("@media print{.mp-doc .src li{margin:0 0 8px}.mp-doc .src li>a{display:inline;min-height:0;padding:0}}"),
  };
  ck(`PH-TAP-MENU, PH-TAP-SRC: the README says the suite holds "${TAPS.slice(4, 90)}…" (${flat.includes(TAPS)}), as web/src/styles/tokens.css draws them (${Object.entries(rules).map(([k, v]) => `${k} ${v}`).join(", ")}), and the suite measures them (${suite.includes('const CHIPS = ["#nxt", "#hlth", "#help-ctl", "#ntf-ctl", "#a2hs", "#pv2-off", "#userchip"];') && suite.includes('const big = (x) => !x.none && x.w >= 43.9 && x.h >= 43.9;') && suite.includes("const midOk = (x) => Math.abs(x.mid) <= 1.3;")})`,
    flat.includes(TAPS) && Object.values(rules).every(Boolean) && suite.includes('const CHIPS = ["#nxt", "#hlth", "#help-ctl", "#ntf-ctl", "#a2hs", "#pv2-off", "#userchip"];') && suite.includes("const big = (x) => !x.none && x.w >= 43.9 && x.h >= 43.9;") && suite.includes("const midOk = (x) => Math.abs(x.mid) <= 1.3;"), rules);
  // (4) the suite in the README's lists: the history of the total, from PF-R's to the head's, and the untimed run
  const head = /\(`web\/e2e`, ([\d,]+) checks in (\d+) suites on/.exec(flat), last = /PF-R's new suite `pf-refused` \(\d+\) [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\), and PHONE-1's new suite `phone-back` \((\d+)\) [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\)/.exec(flat);
  const n = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  // (since FOLLOW-1, 23 Dec 2026, an entry follows it, which starts from its total and ends at the head's: [FL1])
  const followed = !!last && flat.includes(`(${last[4]} in ${last[5]} suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and FOLLOW-1's `);
  const sums = !!head && !!last && n(last[1]) + n(last[3]) === n(last[4]) && n(last[2]) + 1 === n(last[5]) && followed;
  const untimed = /and PHONE-1's `phone-back` (?:and [^.;]*? )?together is not timed/.test(flat);
  const listed = run.includes('{ name: "phone-back", needs: ["mock", "standin"] }'), checks = (suite.match(/\bck\(`/g) ?? []).length;
  ck(`PHONE-1: the README's history of the browser checks adds \`phone-back\` (${last ? `${last[3]}: ${last[1]} in ${last[2]} suites to ${last[4]} in ${last[5]}` : "no such entry"}), followed by FOLLOW-1's entry from that total (${followed}; the head ${head ? `${head[1]} in ${head[2]}` : "none"}), names it among the suites not timed in one run (${untimed}), describes it by name (${flat.includes("(`phone-back`: a name's page's own")}), and run.cjs runs it (${listed})`,
    sums && untimed && flat.includes("(`phone-back`: a name's page's own") && listed && checks > 0, { head: head?.slice(1), last: last?.slice(1), checks });
}

console.log("\n[FL1] FOLLOW-1 (23 Dec 2026): three faults main had, left by the reviews of PF-R and PHONE-1 (a deleted book's 404 taking a list that does not name it, ECONOMIC CALENDAR's title where the picks leave no event, and an entry left during the frame's hold), as README.md says, held to the page's code and to the suites");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const pf = src("web/src/lib/pf.ts"), keep = src("web/src/lib/keep.ts"), nav = src("web/src/lib/nav.ts"), refused = src("web/e2e/pf-refused.cjs"), accounts = src("web/e2e/portfolio-accounts.cjs");
  // (1) a deleted book's 404 (and DELETE) takes the kept copies that name the book, not every copy that might: the list's
  // where it has the book's row, the form's as on main, the list's judged and removed in one transaction on the
  // device (a list answered meanwhile is judged as itself)
  const book = {
    said: flat.includes("and since FOLLOW-1, 23 Dec 2026, takes the list of books' kept copy only where it has the book's row, with its own and the form's, as on main") && flat.includes("while the list of books answered just before its 404, already without it, is kept (since FOLLOW-1, 23 Dec 2026;")
      && flat.includes("while the form's facts go with the 404, as on main, from memory at once whether the device's store answers or not (FOLLOW-1's review)"),
    // (its review: the form's copy by its fit with the list kept, not by one name; memory judged at once)
    // (its closing check: the form's copy goes as on main; only the list's is judged, by the book's row)
    code: pf.includes('drop(keepKey(who, "pf_get", { id })); drop(keepKey(who, "pf_orders", { id })); drop(keepKey(who, "pf_form", {}));')
      && pf.includes("if (ml && hasBook(ml.data)) inTab.delete(lk);") && pf.includes("void keepDelIf<ListAnswer>(lk, hasBook);") && !pf.includes("formFits")
      && pf.includes(".then((r) => { forgetBook(id); return r; });") && !pf.includes('drop(keepKey(who, "pf_list", {}))'),
    keep: keep.includes("const t = db.transaction(STORE, \"readwrite\"), st = t.objectStore(STORE), rq = st.get(key);") && keep.includes("if (named) { gone = v!.data; st.delete(key); }"),
    suites: refused.includes("[10 a deleted book: the list's answer without it, landing before the book's 404") && refused.includes(`seq === "pf_list 200, pf_get 404"`) && accounts.includes(`left.join() === "pf_list"`) && accounts.includes(`seq.indexOf("pf_get 404") > seq.lastIndexOf("pf_list 200")`) && accounts.includes(`left.join() === "pf_list" && form1 == null`)
      && accounts.includes("IDBFactory.prototype.open = function () { return {}; };"),
  };
  ck(`FOLLOW-1 (a deleted book): the README says its 404 takes the list of books' copy only where it has the book's row, the list answered just before it kept, and the form's facts as on main (${book.said}); web/src/lib/pf.ts forgetBook judges the list's copy by the book's row and drops the form's as main did (${book.code}), lib/keep.ts reads and removes in one transaction (${book.keep}), and pf-refused and portfolio-accounts check it (${book.suites})`, Object.values(book).every(Boolean), book);
  // (2) ECONOMIC CALENDAR read with events none of which the picks leave: its own words, on both layouts, as the README
  // quotes them; the note's "no upcoming events in the feed yet" of the feed; the failure's title left to the owner (ERR-2)
  const cal = /ECONOMIC CALENDAR, read with events none of which the picks leave, says "([^"]+)" over "([^"]+)", and its note says the feed has no upcoming events only where it has none/.exec(flat);
  const views = ["web/src/views/News.tsx", "web/src/views/NewsPhone.tsx"].filter((f) => { const t = src(f); return !!cal && t.includes(`cal.data?.rows.length ? <Empty title="${cal[1]}">${cal[2]}</Empty> : emptyOf(cal) === "loading" ? <Empty title="Loading" /> : <Empty title="No calendar loaded">{cal.error ?? "The calendar sync runs every hour."}</Empty>`) && t.includes("const upcoming = (cal.data?.rows ?? []).some((e) => Date.parse(e.at) > Date.now());"); });
  const calSuite = src("web/e2e/empty-titles.cjs");
  const calChecked = !!cal && calSuite.includes("[FOLLOW-1: the economic calendar, its events none of which the picks leave") && calSuite.includes(`[[cal, 0, "${cal[1]}", "${cal[2]}"]]`) && calSuite.includes("!/no upcoming events/.test(cad.note)")
    // (its review: the note where the feed has no event ahead, and a phone's note, "1 event", scrolling only over a list;
    // since FOLLOW-2, 23 Dec 2026, its scroll words only where the box scrolls, and its count once the calendar is read: [FL2])
    && calSuite.includes("[FOLLOW-1: the economic calendar, no event ahead in its feed") && calSuite.includes("/^1 event · /.test(all.note")
    && src("web/src/views/NewsPhone.tsx").includes('${events.length} ${events.length === 1 ? "event" : "events"}')
    && flat.includes('a phone\'s note says "1 event" for one (FOLLOW-1\'s review; on main too)');
  ck(`FOLLOW-1 (ECONOMIC CALENDAR): the README quotes ${cal ? `"${cal[1]}" over "${cal[2]}"` : "no such words"}, as both layouts draw them where the picks leave no event of a calendar with rows, with the note's feed read from the feed (${views.map((f) => f.split("/").pop()).join(", ") || "neither"}), and empty-titles checks them (${calChecked})`, !!cal && views.length === 2 && calChecked, { cal: cal?.slice(1), views, calChecked });
  // (3) in the frame, an entry left while Back's hold still waits for its list keeps the hold's place, by a Back by a change
  // of address (navChanged) and by the bar's tab (navLeaving) as by a jump within the same address (navPopped, PHONE-1)
  const hold = {
    said: flat.includes("an entry left while Back's hold still waits for its list keeps the place the hold puts it at, whatever leaves it (since FOLLOW-1, 23 Dec 2026:") && flat.includes("and one left then by a Back to a name's page, by the bar's MARKETS clicked with no touch before it or by a name's page opened then (since FOLLOW-1, 23 Dec 2026; on main too)"),
    code: nav.includes("export function navLeaving(hash: string): void { const at = holdAt; stopHold?.(); leaving = hash !== location.hash && scroller() ? at ?? pageScroll() : null; }")
      && nav.includes("const at = holdAt;   // (read before the hold ends, which forgets it)\n  stopHold?.();") && nav.includes("const k = keyOf(), framed = scroller() != null, left = leaving ?? (framed ? at : null);"),
    suite: src("web/e2e/phone-back.cjs").includes('for (const how of ["back", "bar", "new"]) {') && src("web/e2e/phone-back.cjs").includes("Math.abs(back - leftE3) <= 4"),
  };
  ck(`FOLLOW-1 (the frame's hold): the README says an entry left while Back's hold waits for its list keeps the hold's place, whatever leaves it (${hold.said}); web/src/lib/nav.ts reads the hold's place before ending it in navLeaving and navChanged (${hold.code}); phone-back checks a Back, the bar and a new entry (${hold.suite})`, Object.values(hold).every(Boolean), hold);
  // (4) the history of the total: FOLLOW-1's entry after PHONE-1's, its parts adding to its count, no suite added; the
  // untimed run names its checks
  // (since FOLLOW-2, 23 Dec 2026, an entry follows it, which starts from its total and ends at the head's, and the whole
  // run's count is held there: [FL2])
  const head = /\(`web\/e2e`, ([\d,]+) checks in (\d+) suites on/.exec(flat);
  const last = /PHONE-1's new suite `phone-back` \(\d+\) [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\), and FOLLOW-1's (\d+) more, (\d+) in `pf-refused` and (\d+) in `portfolio-accounts` [^()]*?, (\d+) in `empty-titles` [^()]*?, and (\d+) in `phone-back` [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\)/.exec(flat);
  const n = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  const followed = !!last && flat.includes(`(${last[8]} in ${last[9]} suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and FOLLOW-2's `);
  const sums = !!head && !!last && n(last[1]) + n(last[3]) === n(last[8]) && n(last[4]) + n(last[5]) + n(last[6]) + n(last[7]) === n(last[3]) && last[2] === last[9] && followed;
  const untimed = /and PHONE-1's `phone-back` and FOLLOW-1's checks in `pf-refused`, `portfolio-accounts`, `empty-titles` and `phone-back` (?:and [^.;]*? )?together is not timed/.test(flat);
  ck(`FOLLOW-1: the README's history of the browser checks adds its ${last ? `${last[3]} (${last[4]} + ${last[5]} + ${last[6]} + ${last[7]}): ${last[1]} in ${last[2]} suites to ${last[8]} in ${last[9]}` : "entry: none such"}, followed by FOLLOW-2's entry from that total (${followed}; the head ${head ? `${head[1]} in ${head[2]}` : "none"}), and names its checks among those not timed in one run (${untimed})`,
    sums && untimed, { head: head?.slice(1), last: last?.slice(1) });
}

console.log("\n[FL2] FOLLOW-2 (23 Dec 2026): three faults main had, left by the reviews of FOLLOW-1 (a phone's calendar note speaking of scrolling over a box that does not scroll and counting events not yet read, a list of books' answer landing after a deleted book's 404 kept with its row, and a browser tab's second Back near the top), and the faults of its review, as README.md says, held to the page's code and to the suites");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const news = src("web/src/views/NewsPhone.tsx"), cap = src("web/src/lib/useRowCap.ts"), pf = src("web/src/lib/pf.ts"), nav = src("web/src/lib/nav.ts");
  const titles = src("web/e2e/empty-titles.cjs"), refused = src("web/e2e/pf-refused.cjs"), accounts = src("web/e2e/portfolio-accounts.cjs"), top = src("web/e2e/page-top.cjs"), tabTop = src("web/e2e/tab-top.cjs");
  // (1) a phone's calendar note: the scroll words only where the box scrolls (measured as useRowCap sizes it), the count
  // only once the calendar is read; empty-titles' 1, 9 on one day, 9 over three days and 14, and the read held and cut
  // (and from its review: 10 on one day, the box's boundary; the words drawn in the frame the box is sized in, flushed
  // from the observer, a resize and the media query; the results calendar's count only once its dates are read)
  const note = {
    said: flat.includes("speaks of scrolling inside the box only where the box scrolls, more events than it shows at once, and gives the count of events only once the calendar is read (since FOLLOW-2, 23 Dec 2026;")
      && flat.includes("the scroll words drawn in the frame the box is sized in (since FOLLOW-2's review, 23 Dec 2026:") && flat.includes("and a phone's note under the results calendar gives its count of companies only once its dates are read (since FOLLOW-2's review, 23 Dec 2026;"),
    code: cap.includes("return el.scrollHeight > el.clientHeight + 4;") && cap.includes("fit?.(size());") && cap.includes("const apply = () => { const s = size(); if (fit) flushSync(() => fit(s)); };") && cap.includes("new ResizeObserver(apply)")
      && cap.includes("export function useRowCapScrolls(") && news.includes('const scrolls = useRowCapScrolls(box, SHOWN, ".ev-row", ".ev-day", [events.length > 0]);')
      && news.includes('{note}{scrolls ? " · scroll inside the box for more" : ""}') && news.includes("const calNote = [cal.data ? `${events.length} ${events.length === 1 ? \"event\" : \"events\"}` : \"\",") && !news.includes('{events.length ? " · scroll inside the box for more" : ""}')
      && news.includes('<span id="ern-note">{ern.data ? `${companies.length} companies over three weeks · ` : ""}{RESULTS_NOTE} · {MARKS_NOTE}</span>'),
    suite: titles.includes("[FOLLOW-2: the economic calendar's note, its scroll words only over a box that scrolls and its count once read") && titles.includes("whole(s1) && whole(s10) && whole(s9) && said(s1, 1) && said(s10, 10) && said(s9, 9)") && titles.includes("scrolls(s14) && said(s14, 14)")
      && titles.includes('!/\\bevents?\\b/.test(n1 ?? "") && !/\\bevents?\\b/.test(n2 ?? "")') && titles.includes('/^1 event · /.test(all.note ?? "") && !/scroll inside/.test(all.note ?? "")')
      && titles.includes("painted.some((x) => x[2]) && painted.some((x) => !x[2]) && off.length === 0") && titles.includes('!/compan(y|ies) over/.test(e ?? "")')
      && titles.includes("n3 > 0 && (e3 ?? \"\").startsWith(`${n3} companies over three weeks · Yahoo Finance · each company's day in its own market · `)"),
  };
  ck(`FOLLOW-2 (the calendar's note): the README says a phone's note speaks of scrolling only where the box scrolls, in the frame the box is sized in, and counts events once the calendar is read, and the results calendar companies once its dates are read (${note.said}); web/src/lib/useRowCap.ts measures the box as it sizes it, drawn at once from its observer, and NewsPhone.tsx says so by it (${note.code}); empty-titles checks a box shown whole up to ten events on one day, one that scrolls, every frame painted over the picks, and both reads held and cut (${note.suite})`, Object.values(note).every(Boolean), note);
  // (2) a list of books' answer that lands with the row of a book the page has seen gone is not kept (PF-R2's "forgets it
  // once" stands for the book's and the form's copies); pf-refused on both layouts, portfolio-accounts on the device
  const list = {
    said: flat.includes("and since FOLLOW-2, 23 Dec 2026, a list of books' answer that lands with the row of a book the page has seen gone (deleted here, or answered 404) is not kept, in memory or on the device")
      && flat.includes("and the list's answer read before the deletion, the book's row in it, that lands after the 404, or after a DELETE made here and ALL PORTFOLIOS' own read without the book, is not kept (since FOLLOW-2, 23 Dec 2026;")
      // (and from its review: the book's own answer to a read asked before the book went, not kept, nor taken for the book back)
      && flat.includes("and the book's own answer, or its orders', to a read asked before the book went is not kept either, nor taken for the book being back (since FOLLOW-2's review, 23 Dec 2026:"),
    code: pf.includes("gone.set(`${who}|${id}`, asks);") && pf.includes("if (kk && getToken() === asked && !before && !(action === \"pf_list\" && namesGone(tokenId(asked), d as ListAnswer))) hold(kk, d);")
      && pf.includes("const n = ++asks, its = (action === \"pf_get\" || action === \"pf_orders\") && typeof q.id === \"string\" ? `${tokenId(asked)}|${q.id}` : null;")
      && pf.includes("const went = its == null ? undefined : gone.get(its), before = went != null && n <= went;") && pf.includes("if (action === \"pf_get\" && went != null && !before) gone.delete(its!);")
      && pf.includes("&& forgot.current !== q.id) { forgot.current = q.id; forgetBook(q.id); }"),
    suites: refused.includes("[11 a deleted book: the list's answer with it, read before the deletion, landing after the book's 404") && refused.includes(`seq === "pf_get 404, pf_list 200" && gone && rows.length === 0`)
      && accounts.includes(`seq.indexOf("pf_list 200") > seq.lastIndexOf("pf_get 404") && left.length === 0`)
      // (and a book deleted here, its page's list read before DELETE landing after ALL PORTFOLIOS' own: FOLLOW-2's review)
      && accounts.includes(`seq.lastIndexOf("pf_list 200 (read before)") > seq.indexOf("pf_list 200") && !!list && Array.isArray(list.rows) && list.rows.length === 0`)
      // (and the book's own answer read before a DELETE made here, landing before the list's or after it: FOLLOW-2's review)
      && accounts.includes(`for (const [remember, first] of [[true, "pf_get"], [false, "pf_list"]]) {`) && accounts.includes(`all.rows.length === 0 && all.intro && /^Offline: what this device last read/.test(all.kept ?? "") && one.kept == null && !one.named`),
  };
  ck(`FOLLOW-2 (a list landing after a deleted book's 404): the README says a list of books' answer with the row of a book the page has seen gone is not kept, nor the book's own answer read before it went (${list.said}); web/src/lib/pf.ts keeps the books seen gone, each for its account with the number of the last read asked by then, until it answers a read asked after, and keeps no list that names one nor the book's answer read before, the 404 still forgetting the book once (${list.code}); pf-refused and portfolio-accounts check it in memory and on the device, after a 404 and after a DELETE made here, the book's answer landing before the list's and after it (${list.suites})`, Object.values(list).every(Boolean), list);
  // (3) outside the frame, an entry a page that opens at its top was opened from keeps its place again as a Back or Forward
  // leaves it, read on popstate; no other entry's place is read or kept there
  const back = {
    said: flat.includes("each time it is gone back to, also after a Forward to the page opened from it (since FOLLOW-2, 23 Dec 2026: outside the Home Screen app's frame, in a browser's tab on a phone or a computer, the first Back alone held it,"),
    code: nav.includes("popped = key != null && current && opener.has(current) && !scroller() ? { key: current, y: holdAt ?? pageScroll() } : null;")
      && nav.includes("else if (!framed && current && current !== k && opener.has(current) && was?.key === current) leftAt.set(current, was.y);") && nav.includes("if (top) opener.add(current); else opener.delete(current);"),
    suite: top.includes("[FOLLOW-2: in a browser's tab, Back, Forward and Back again: the list where it stood each time]") && top.includes('seen.every(([w, h, at]) => (w === "Forward" ? h === opened.hash && at === 0 : h === list && near(at, y)))')
      && top.includes('mid?.[0] === "#news" && mid[1] < y - 100 && away === opened && back[0] === "#news" && near(back[1], y)')
      // (and where the reader moved the list after Back: a place kept from the name's opening and never used up passed the
      // rest: FOLLOW-2's review)
      && top.includes("again[1][1] === list && near(again[1][2], moved[1])")
      // (and from its review: a Back from the list to the entry before it, and Forward again, also once the reader moved it;
      // and on a computer a key that opens a tab from such a list reads nothing of the page's place: tab-top [6])
      && top.includes('lands(first, y) === "news,MARKETS,news,name,news"') && top.includes('lands(then, moved[1]) === "MARKETS,news,name,news"')
      && tabTop.includes("Gold's page opened from it and Back (MARKETS at ${y1}), the keys 4, 1 and 6") && tabTop.includes("y0 > 0 && near(y1, y0, 2) && seen.every((s) => s.view === s.to && s.reads === 0 && s.writes === 0)"),
  };
  ck(`FOLLOW-2 (a tab's second Back): the README says Back returns the page to where it stood each time, also after a Forward (${back.said}); web/src/lib/nav.ts keeps such an entry's place again as a Back or Forward leaves it, read on the popstate of a Back or Forward only (${back.code}); page-top checks it on a phone and a computer, where the reader moved the list, a Forward made during Back's hold and a Back to the entry before the list, and tab-top a key from such a list reading nothing (${back.suite})`, Object.values(back).every(Boolean), back);
  // (4) the history of the total: FOLLOW-2's entry after FOLLOW-1's, its parts adding to its count and its total the head's,
  // no suite added; the untimed run names its checks, and the whole run's count is the head's (since its review, a part
  // in `tab-top` too)
  // (since CI-2, 23 Dec 2026, an entry follows it, which starts from its total and ends at the head's, and the whole
  // run's count is held there: [CI2])
  const head = /\(`web\/e2e`, ([\d,]+) checks in (\d+) suites on/.exec(flat);
  const last = /FOLLOW-1's (?:\d+) more, [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\), and FOLLOW-2's (\d+) more, (\d+) in `pf-refused` and (\d+) in `portfolio-accounts` [^()]*?, (\d+) in `empty-titles` [^()]*?, (\d+) in `page-top` [^()]*?, and (\d+) in `tab-top` [^()]*\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\)/.exec(flat);
  const n = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  const followed = !!last && flat.includes(`(${last[9]} in ${last[10]} suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and CI-2's `);
  const sums = !!head && !!last && n(last[1]) + n(last[3]) === n(last[9]) && n(last[4]) + n(last[5]) + n(last[6]) + n(last[7]) + n(last[8]) === n(last[3]) && last[2] === last[10] && followed;
  const untimed = /and FOLLOW-2's in `pf-refused`, `portfolio-accounts`, `empty-titles`, `page-top` and `tab-top` (?:and [^.;]*? )?together is not timed/.test(flat);
  ck(`FOLLOW-2: the README's history of the browser checks adds its ${last ? `${last[3]} (${last[4]} + ${last[5]} + ${last[6]} + ${last[7]} + ${last[8]}): ${last[1]} in ${last[2]} suites to ${last[9]} in ${last[10]}` : "entry: none such"}, followed by CI-2's entry from that total (${followed}; the head ${head ? `${head[1]} in ${head[2]}` : "none"}), and names its checks among those not timed in one run (${untimed})`,
    sums && untimed, { head: head?.slice(1), last: last?.slice(1) });
}

console.log("\n[CI2] CI-2 (23 Dec 2026): limit-chip-5's checks two suites, limit-chip-5 and limit-chip-8, with no check added or left out, as README.md says, held to e2e/limit-chip.cjs's sections and to the README's history of the total");
{
  // limit-chip-5 took 207 to 334 s of a suite's six minutes in GitHub's part-2 jobs of 23 Dec 2026 (334 s in CI-1's
  // test-2), where a first try stopped at six minutes is tried again at once; its sections are two suites since, as
  // limit-chip's, layout-guard's and index-room's are: limit-chip-5 runs [7], [7b] and [7c] (EQUITIES on a computer),
  // limit-chip-8 [7d], [7f], [7g] and [7e]. Held here: the two files wired to limit-chip.cjs, each section's heading
  // inside its own suite's gate and none in the other's, the README's counts of the halves adding to L-4's checks of
  // limit-chip-5 as the README's history gives them (148, 21 and 9), and the history's CI-2 entry from FOLLOW-2's total
  // to the head's
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const lc = src("web/e2e/limit-chip.cjs"), lc5 = src("web/e2e/limit-chip-5.cjs"), lc8 = src("web/e2e/limit-chip-8.cjs"), run = src("web/e2e/run.cjs");
  const wired = lc.includes("const PART = ({ 2: 2, 3: 3, 4: 4, 5: 5, 8: 8 })[process.env.LIMIT_CHIP_PART] ?? 1;")
    && /^process\.env\.LIMIT_CHIP_PART = "5";\nrequire\("\.\/limit-chip\.cjs"\);$/m.test(lc5) && /^process\.env\.LIMIT_CHIP_PART = "8";\nrequire\("\.\/limit-chip\.cjs"\);$/m.test(lc8)
    && run.includes('{ name: "limit-chip-5", needs: ["mock"] }') && run.includes('{ name: "limit-chip-8", needs: ["mock"] }');
  // each part's block: from its gate to the next gate at the same depth (or the file's last section)
  const at5 = lc.indexOf("\n    if (PART === 5) {\n"), at8 = lc.indexOf("\n    if (PART === 8) {\n"), end = lc.indexOf("\n  } finally { await b.close(); }", at8);
  const heads = (from: number, to: number) => (from < 0 || to < from ? [] : [...lc.slice(from, to).matchAll(/console\.log\("\\n\[(7[a-z]?)\] /g)].map((m) => m[1]));
  const in5 = heads(at5, at8), in8 = heads(at8, end);
  const sections = JSON.stringify(in5) === JSON.stringify(["7", "7b", "7c"]) && JSON.stringify(in8) === JSON.stringify(["7d", "7f", "7g", "7e"]) && at5 > 0 && at8 > at5 && end > at8
    && (lc.match(/console\.log\("\\n\[7[a-z]?\] /g) ?? []).length === 7;
  const halves = /CI-2's split of `limit-chip-5` in two, `limit-chip-5` \((\d+)\) and `limit-chip-8` \((\d+)\), with no check added or left out/.exec(flat);
  const l4 = /L-4's new suite `limit-chip-5` \((\d+) as installed\), EQUITIES' chip, and (\d+) more in it from L-4's fix, [^()]*? and (\d+) more in it from L-4's fix 3,/.exec(flat);
  const n = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  const adds = !!halves && !!l4 && n(halves[1]) + n(halves[2]) === n(l4[1]) + n(l4[2]) + n(l4[3]) && flat.includes(`\`limit-chip-5\` (${halves?.[1]}: EQUITIES on a computer`) && flat.includes(`\`limit-chip-8\` (${halves?.[2]}: EQUITIES on a phone's screen`);
  ck(`CI-2: limit-chip-5's sections are two suites (${wired}): limit-chip-5 runs ${in5.map((x) => `[${x}]`).join(", ")} and limit-chip-8 ${in8.map((x) => `[${x}]`).join(", ")}, each in its own gate (${sections}); the README gives them ${halves ? `${halves[1]} and ${halves[2]}` : "no counts"} checks, L-4's ${l4 ? `${l4[1]} + ${l4[2]} + ${l4[3]}` : "none"} (${adds})`,
    wired && sections && adds, { wired, in5, in8, halves: halves?.slice(1), l4: l4?.slice(1) });
  // the history of the total: CI-2's entry after FOLLOW-2's, no check added, one suite more, its total the head's; the
  // untimed run names it, and the whole run's count is the head's
  // (since FOLLOW-3, 24 Dec 2026, an entry follows it, which starts from its total and ends at the head's, the suites
  // the head's and run.cjs's still: [FL3])
  const head = /\(`web\/e2e`, ([\d,]+) checks in (\d+) suites on/.exec(flat);
  const last = /reading nothing of the page's place \(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\), and CI-2's split of `limit-chip-5` in two, `limit-chip-5` \((\d+)\) and `limit-chip-8` \((\d+)\), with no check added or left out \(([\d,]+) in (\d+) suites, [^;()]*; GitHub's letter placement counts 2 more\), and FOLLOW-3's /.exec(flat);
  const whole = /\(the whole run for the (\d+) suites and ([\d,]+) checks of P-2\.1,/.exec(flat), untimed = /and FOLLOW-2's in [^.;]*? and CI-2's split of `limit-chip-5` (?:and [^.;]*? )?together is not timed/.test(flat);
  const runSuites = [...run.matchAll(/\{ name: "([^"]+)", needs:/g)].length;
  const sums = !!head && !!last && n(last[1]) === n(last[5]) && n(last[6]) === n(last[2]) + 1 && n(last[3]) + n(last[4]) === n(l4?.[1]) + n(l4?.[2]) + n(l4?.[3]) && last[6] === head[2] && n(head[2]) === runSuites;
  ck(`CI-2: the README's history of the browser checks moves ${last ? `${last[3]} + ${last[4]} checks into two suites: ${last[1]} in ${last[2]} suites to ${last[5]} in ${last[6]}` : "entry: none such"}, followed by FOLLOW-3's entry, the suites the head gives (${head ? `${head[1]} in ${head[2]}` : "none"}; run.cjs has ${runSuites} suites), the whole run's count the head's (${whole ? `${whole[2]} in ${whole[1]}` : "none"}), and names the split among the checks not timed in one run (${untimed})`,
    sums && !!whole && whole[1] === head?.[2] && whole[2] === head?.[1] && untimed, { head: head?.slice(1), last: last?.slice(1), whole: whole?.slice(1) });
}

console.log("\n[FL3] FOLLOW-3 (24 Dec 2026): no count, nor any word that says there is none, over a read on its way or failed with nothing on hand (a computer's RESULTS CALENDAR, which FOLLOW-2's review left, and the heads, lines and lists like it the sweep of 24 Dec 2026 found), each count kept over a re-read, and from its review UPD at the newest payload's arrival, as README.md says, held to the page's code and to the suites");
{
  const flat = readText(new URL("../README.md", import.meta.url), "utf8").replace(/\s+/g, " ");
  const src = (f: string): string => { try { return readText(new URL(`../${f}`, import.meta.url), "utf8"); } catch { return ""; } };   // a file not there fails its check, not the file
  const w = (f: string) => src(`web/src/${f}`), titles = src("web/e2e/empty-titles.cjs"), dates = src("web/e2e/results-dates.cjs"), run = src("web/e2e/run.cjs");
  // (1) the README: a computer's RESULTS CALENDAR and the classic phone layout's, every other head, line and list by name,
  // each count given once its read has answered and kept while it is read again and where that read is refused
  // (FOLLOW-3's review, 24 Dec 2026: the dash is one figure wide, so "keeps the note's length" is no longer said; UPD is
  // the newest payload's arrival, no longer health's alone)
  const said = {
    results: flat.includes(`a computer's RESULTS CALENDAR said "0 companies" there until FOLLOW-3;`) && flat.includes(`until then), and so does a computer's RESULTS CALENDAR beside its picks, and the classic phone layout's, a dash in its place until then, "– companies · Yahoo Finance · …" (since FOLLOW-3, 24 Dec 2026, \`results-dates\`;`)
      && !flat.includes(`a computer's RESULTS CALENDAR still says "0 companies"`) && !flat.includes("so that the note keeps its length")
      && flat.includes(`on a computer and in the classic phone layout the count of companies beside the calendar's picks only once its dates are read, never beside "Loading results dates" or "Not read", where a dash stands in its place and the picks' row, with the stand-in's 43 companies, is as tall as once read, and kept while they are read again and where that read is refused, since FOLLOW-3, 24 Dec 2026)`),
    rest: flat.includes("nor does any other head, line or list give a count, or say there is none, over a read on its way or failed with nothing on hand, and a computer's UPD gives no time until a payload has landed (since FOLLOW-3, 24 Dec 2026, `empty-titles`;")
      && flat.includes("each count is given once its read has answered, a count of none too, and kept while it is read again and where that read is refused, the data on hand;")
      && flat.includes(`a kind with nothing listed cannot be picked, as before, and says "(to be added)" only once both reads have answered;`)
      && flat.includes("and UPD gives the arrival of the newest payload of the visit, whichever request it answered, and is kept over a refresh where none lands") && !flat.includes("UPD is set only when health's answer lands")
      && flat.includes(`RESEARCH's count is "– of –" until both reads have answered, and a phone's "– of – pieces", the line kept so that the list under it does not move, at the sizes given below (left out,`),
  };
  // (2) the code: each count from its read's data on hand, whatever is on its way or has failed since (a read asked again
  // over data on hand, or refused over it, keeps it); a chart head's period and MY NAMES' "times in SGT" stay; UPD from
  // the arrival of an answer api() reads whole with an ok status and a body that parses as JSON (the parse before
  // landed(): the second re-check of FOLLOW-3's review, 24 Dec 2026), and from nothing App.tsx sets; the alert line's
  // list's two heads with a dash for the count, "Last – alerts", until the alerts are read (since the fourth re-check of
  // FOLLOW-3's review, 24 Dec 2026, where both left the count out with no dash), and no head that leaves it out
  const market = w("views/Market.tsx"), rates = w("views/RatesFx.tsx"), ratesP = w("views/RatesPhone.tsx"), research = w("views/Research.tsx"), researchP = w("views/ResearchPhone.tsx"), alerts = w("components/Alerts.tsx"), app = w("App.tsx");
  const api = w("lib/api.ts"), net = w("lib/net.ts"), topbar = w("components/Topbar.tsx");
  const code = {
    results: w("components/Earnings.tsx").includes('{e.data ? rows.length : "–"} companies · {RESULTS_NOTE} · {MARKS_NOTE}</span>'),
    charts: market.includes("aux={read.data != null ? `${rows.length} panels · ${period}` : period}") && rates.includes("aux={table.data ? `${fx.length} panels · ${period}` : period}") && rates.includes("aux={table.data ? `${rates.length} panels · ${period}` : period}"),
    lists: ratesP.includes('aux={table.data ? `${fx.length} pairs` : ""}') && ratesP.includes('aux={table.data ? `${rates.length} instruments` : ""}')
      && w("views/Equities.tsx").includes('aux={table.data ? `${support.length} of 4` : ""}') && w("views/EquitiesPhone.tsx").includes('aux={table.data ? `${support.length} of 4` : ""}')
      && w("views/Watchlist.tsx").includes('aux={<>{list.data ? <>{rows.length} name{rows.length === 1 ? "" : "s"}{sources ? ` · ${sources}` : ""} · </> : ""}times in SGT</>}'),
    research: research.includes("const read = list.data != null;") && research.includes('(read ? `${shown} of ${listed}` : "– of –")') && research.includes('<span className="cnt">{countOf(shown.length, items.length, read)}</span>') && research.includes("label: has(k) || !read ? k : `${k} (to be added)`, disabled: !has(k)")
      && researchP.includes("const list = allRead(reports, notes), read = list.data != null;") && researchP.includes("sub={`${countOf(shown.length, items.length, read)} pieces`}") && [research, researchP].every((f) => f.includes("options={kindOptions(has, read)}")),
    alerts: (alerts.match(/`Last \$\{a\.data \? rows\.length : "–"\} alerts · times in SGT[` ]/g) ?? []).length === 2 && !/a\.data \? `Last /.test(alerts) && (alerts.match(/a\.data \? <div className="empty">\{NONE_YET\}<\/div> : <ReadEmpty read=\{a\} title=\{NONE_YET\} \/>/g) ?? []).length === 2,
    curves: market.includes('{emptyOf(read) === "loading" ? "loading…" : read.error ?? "no curve yet"}') && !market.includes('{err ?? "no curve yet"}'),
    upd: /\n {2}let body: unknown = null;\n {2}try \{ body = text \? JSON\.parse\(text\) : null; \} catch \{ throw new ApiError\(r\.status, `Bad response \(\$\{r\.status\}\)`\); \}\n {2}if \(!r\.ok\) throw new ApiError\([^\n]*\);\n {2}if \(text\) landed\(arrived\);[^\n]*\n {2}return body as T;/.test(api) && (api.match(/landed\(/g) ?? []).length === 1
      && net.includes("export function landed(at: number): void { if (landedAt != null && at <= landedAt) return; landedAt = at; window.dispatchEvent(new Event(LANDED)); }") && net.includes("export function useLanded(): number | null {")
      && topbar.includes("const landedAt = useLanded();") && topbar.includes('title="When the last payload landed, Singapore time">{landedAt != null ? `UPD ${fmtWhen(landedAt)} SGT` : ""}</span>')
      && !/updatedAt/.test(app) && !/updatedAt/.test(topbar),
    updSaid: net.replace(/\n\/\/ /g, " ").includes("A payload is an answer to api() (lib/api.ts), read whole with an ok status and a body that parses as JSON: health, every panel's read, the account's own record (`me`), the watchlist's, the paper book's and the notifications' reads and writes, search, and the manager's list of accounts.")
      && src("sim/logic.test.ts").includes("landed: FOLLOW-3's review, 24 Dec 2026, which api() calls at an ok answer with a body that parses as JSON, for the header's UPD, not drawn here)"),
  };
  // (3) the suites: empty-titles for each head, line and list over a read held and failed, its re-reads and the counts
  // once read with none, and from the review UPD with health refused or cut while the table lands, and kept over a refresh
  // where nothing lands, and the curve tiles once read with none; results-dates for a computer's RESULTS CALENDAR and the
  // classic phone layout's, and the re-read
  // (since the third re-check of FOLLOW-3's review, 24 Dec 2026: empty-titles' heading of FOLLOW-3's checks with UPD apart
  // from the counts, as the README's history entry has it, where UPD stood under "no count, nor any word that says there
  // is none", and on main it gave a time with nothing landed)
  // (since the fourth re-check of FOLLOW-3's review, 24 Dec 2026: the alert line's list's head with its dash, on its way
  // and refused, on a computer and on a phone, and as tall, with the box under it where it stood, on its way, refused
  // and once read, on a computer, in the classic phone layout at 320, 390 and 412 px and in a phone's new layout at 260,
  // 280 and 390 px: `alertHead`, where no check held the head's height, and one that left the count out passed)
  const suites = {
    titles: titles.includes("[FOLLOW-3: the alert line's list, its read on its way and then refused") && titles.includes("[FOLLOW-3: the header's UPD where no answer has landed")
      && titles.includes("[FOLLOW-3: MARKETS' yield curve tiles under an answered table, their reads on their way and then refused") && titles.includes("its count kept while read again and over a refused re-read")
      && titles.includes("same(h1[drivers], [\"\"]) && same(h2[drivers], [\"\"])") && titles.includes('gs.every((h) => same(h1[h], ["12M"]) && same(h2[h], ["12M"]))') && titles.includes('same(h1[names], ["times in SGT"]) && same(h2[names], ["times in SGT"])')
      && titles.includes("ready(v0) && a1 > 0 && barred && same(v1, v0) && a2 > 0 && same(v2, v0)") && titles.includes('u1.chip === "DATA ✕" && u1b.upd === "" && a2 && u2.chip === "DATA ✕" && u2.upd === ""')
      && titles.includes('const UNCOUNTED = { cnt: "– of –", sub: "– of – pieces" };') && titles.includes("g1 != null && g1 > 0 && g1 === g2")
      && titles.includes("[FOLLOW-3: the alert line's list, its alerts read with none") && titles.includes('/^Last 0 alerts · times in SGT · /.test(l.head) && l.title === null && l.line === "No excessive moves recorded yet."'),
    // (the alert line's list's head with a dash for its count while the alerts are on their way and refused, and as tall
    // then as once read: on a computer, in the classic phone layout at 320, 390 and 412 px and in a phone's new layout at
    // 260, 280 and 390 px; the fourth re-check of FOLLOW-3's review, 24 Dec 2026)
    alertHead: titles.includes("const rules = pc ? /^Last – alerts · times in SGT · stock ±5% intraday \\(large companies\\) or ±7% · index ±3% · σ moves from 2\\.5σ · buybacks and guidance \\(USD 5bn\\+ companies\\) · M&A \\(USD 1bn\\+\\)$/ : /^Last – alerts · times in SGT$/;")
      && titles.includes("[l1, l2].every((l) => rules.test(l.head) && !/\\d+ alerts/.test(l.head) && !/Last 0/.test(l.head) && l.rows === 0)") && !titles.includes("/^times in SGT\\b/")
      && titles.includes("headAt.held = l1; headAt.refused = l2;") && titles.includes("const { held: h1, refused: h2 } = headAt, tall = [h1, h2, l].map((x) => x?.hh), tops = [h1, h2, l].map((x) => x?.top);")
      && titles.includes("!!h1 && !!h2 && !!l && h1.hh > 0 && tall.every((x) => x === h1.hh) && h1.top > 0 && tops.every((x) => x === h1.top) && errs.length === 0")
      && titles.includes('const PHONES = [["the classic phone layout (?phone=old)", "?phone=old", [320, 390, 412], { rows: [] }, / · stock ±5% intraday \\(large companies\\) or ±7% · /],')
      && titles.includes('["a phone\'s new layout (?phone=new)", "?phone=new", [260, 280, 390], { rows: S.alerts.slice(0, 5) }, /^Last [–\\d]+ alerts · times in SGT$/]];')
      && titles.includes("const PH = { viewport: { width: WIDE[0], height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, seen = {}, cerrs = [], n = answer.rows.length;")
      && titles.includes('await page(b, PH, qq, "#market", { hold: ["alerts"], fail: { alerts: how } });') && titles.includes('for (const [k, how] of [["refused", DB], ["read", (r) => J(r, 200, answer)]]) {')
      && titles.includes("all.length === 4 && all.every((x) => !!x && rules.test(x.head)) && h.hh > 0 && all.every((x) => x.hh === h.hh && x.top === h.top)")
      && titles.includes('was.every((x) => x.head.startsWith("Last – alerts · times in SGT") && x.rows === 0) && v.read.head.startsWith(`Last ${n} alerts · times in SGT`) && v.read.rows === n')
      && titles.includes('v["refused: on its way"].title === "Loading" && v["read: on its way"].title === "Loading" && v.refused.title === "Not read" && v.refused.line === DB_UNREAD')
      && titles.includes('(n ? v.read.title === null && v.read.line === null : v.read.title === null && v.read.line === "No excessive moves recorded yet.") && cerrs.length === 0')
      && titles.includes("hh: m ? r2(m.getBoundingClientRect().height) : null, top: m?.nextElementSibling ? r2(m.nextElementSibling.getBoundingClientRect().top - d.getBoundingClientRect().top) : null"),
    heading: titles.replace(/\n\s*\/\/\s*/g, " ").includes("12. FOLLOW-3 (24 Dec 2026; on main too): no count, nor any word that says there is none, over a read on its way or failed with nothing on hand (the checks of 1, 3, 4, 6, 7 and the ERR-2's review's RESEARCH above, and results-dates for a computer's RESULTS CALENDAR), and no time in a computer's UPD until a payload has landed; here (a) the alert line's list,")
      && titles.replace(/\n\s*\/\/\s*/g, " ").includes("(c) on a computer, the header's UPD, \"When the last payload landed\", where health's read got no connection and then the server's error with every other read held: it said \"UPD 13:58 SGT\", no payload having landed;"),
    review: titles.includes("[FOLLOW-3's review: the header's UPD, the newest payload's time whichever request it answered, health ${start === \"cut\" ? \"with no connection\" : \"refused\"} from the start, ${layout}]") && titles.includes('for (const start of ["cut", "500"])')
      && titles.includes("tables > 0 && u1.chip === \"DATA ✕\" && u1.upd === upd(T1)") && titles.includes("a2 && u2.chip === \"DATA ✕\" && u2.upd === upd(T1 + 2 * MIN)") && titles.includes("a4 && u4.upd === upd(T1 + 4 * MIN) && u4.chip === \"DATA ✕\"")
      && titles.includes("[FOLLOW-3's review: MARKETS' yield curve tiles under an answered table, their reads on their way and then answered with none, ${layout}]") && titles.includes('same(t1, ["loading…", "loading…"]) && same(t2, NO_CURVE) && same(t3, NO_CURVE) && errs.length === 0, { t1, t2, t3, errs });')
      && titles.includes('      if (start === "500") {\n        const a2 = await later(T1 + 2 * MIN)'),
    dates: dates.includes("[FOLLOW-3: NEWS › Results calendar, ${lay}: its count of companies once its dates are read;") && dates.includes('v1.title === "Loading results dates" && bare(v1.note) && v2.title === "Not read"')
      && dates.includes("a3 && v5.rows === v3b.rows && counted(v5, v3b.rows)") && dates.includes('"the classic phone layout (?phone=old)"') && dates.includes('(phone ? "?phone=old" : "")')
      && dates.includes("const bare = (n) => /^– companies · Yahoo Finance · ") && dates.includes("v1.row > 0 && v1.row === v3b.row && v2b.row === v3b.row"),
  };
  ck(`FOLLOW-3: the README says no count is given over a read on its way or failed, a computer's RESULTS CALENDAR among them, each kept over a re-read, and UPD at the newest payload's arrival (${Object.entries(said).map(([k, v]) => `${k} ${v}`).join(", ")}); the page's code draws each from its read's data on hand, and UPD from api()'s answers read whole with a body that parses as JSON (${Object.entries(code).map(([k, v]) => `${k} ${v}`).join(", ")}); empty-titles and results-dates have the checks (${Object.entries(suites).map(([k, v]) => `${k} ${v}`).join(", ")})`,
    [said, code, suites].every((o) => Object.values(o).every(Boolean)), { said, code, suites });
  // (4) FOLLOW-3's review (24 Dec 2026): the README's other FOLLOW-3 sentences, each as written, which nothing held (a
  // sentence deleted, or a figure changed, passed every check): the alert line's list and the curve tiles, a chart head's
  // period, RESEARCH's count line, main's words, the forms of an unknown count by layout, the payloads UPD counts and how
  // FOLLOW-3 first set UPD, and the history entry's list; and the figures of the list's move and of the picks' row, the
  // same as the code's comments give them
  // (since the re-check of FOLLOW-3's review, 24 Dec 2026: the move by size, which grows with the page's zoom, each
  // figure over its size's zoom by lib/prefs.ts's autoZoom the same within 0.15 px in each layout (the classic layout's
  // and a computer's, COMPACT's scrolling layout's, the one-screen layout's), and where each zoom stops as prefs.ts stops
  // it, where "8 to 20 px" held only at the sizes sampled; what FOLLOW-3 and its review said; the list of
  // counts the picks' row was measured with, the same as Earnings.tsx's comment gives it, and the counts the classic
  // row grows with; a computer's widths with the count left out, every px, and their count; the results-dates comment's
  // figures the README's; empty-titles' comment's figures of the move the README's; and whose measures the README's and
  // Earnings.tsx's parentheses name)
  // (since the second re-check of FOLLOW-3's review, 24 Dec 2026: each figure of the move the value measured, rounded,
  // where the 0.15 px a unit of zoom let a figure 0.1 to 0.3 px wrong through if written alike in the README and
  // Research.tsx; the zoom put to prefs.ts's own autoZoom, loaded, where its source was matched as written, so that the
  // same rule written otherwise failed; the stand-in's count the figures were measured with, 45 pieces, and the text
  // size and COMPACT they were measured at, as the README gives them for the move, the count line and the picks' row;
  // the move's sentence from "left out" on, in the README and in Research.tsx; empty-titles' comment as written, which
  // now gives no figure of the move but countOf's; and, measured again in the same round, the move larger with the zoom
  // in each layout, not across them, where a phone's new layout, drawn at a zoom of 1, moved 8.3 px and the classic
  // layout at 0.88 14.0, its zoom applyPrefs's, loaded; a phone's head shorter, where it was two lines shorter from 240
  // to 254 px wide with 45 pieces, not one; the 18.1 px in a phone's new layout, where the classic layout did not move;
  // and the list in the one-screen layout less than 0.1 px lower, 0.02 to 0.06 px at each of the 38 widths, where its
  // tops rounded to 0.1 px had differed at 32)
  // (since the third re-check of FOLLOW-3's review, 24 Dec 2026: the classic layout 14.0 px up to 720 px wide, upright
  // or on its side, and on its side from 721 px as on a computer, its zoom applyPrefs's, loaded, where "on its side as
  // on a computer" covered a phone up to 720 px wide on its side, which moved 14.0 px at 0.88, as upright; UPD apart
  // from the counts in the README's sentence and its history entry (and in empty-titles' heading, held in (3)), where on
  // main it gave a time with nothing landed, not a count; and the results note's figures each the value measured, where
  // a figure written alike in the README and Earnings.tsx passed. Tied to the values measured: the move's figures
  // (MEASURED), the stand-in's 45 pieces, and the results note's widths swept, 300 to 500 px and 721 to 1,920 (201 and
  // 1,200, each its span), its 55 widths, 390 px among them, where results-dates checks it, a computer's 54, 727 to 780,
  // the 16 px, the counts the row was measured with, 143 and 956 among them, 335 to 340 px, 115.4 and 131.4 px
  // (NOTE_MEASURED). Tied to prefs.ts's code, loaded: the zoom of each size (autoZoom and applyPrefs). Held as written:
  // the sentences below, the 18.1 px among them. Tied only between files: what FOLLOW-3 and its review said, 12 to 15
  // and 8 to 20, the same in the README, Research.tsx and empty-titles; and in (7) CI-2's replayed times, the same in the
  // README, run.cjs and deploy-web.yml, which no check held on main)
  // (since the fourth re-check of FOLLOW-3's review, 24 Dec 2026: the alert line's list's sentence with its head's dash,
  // its forms by layout, what FOLLOW-3 first did and the sizes measured, and the comments of Alerts.tsx and empty-titles
  // on it, held as written (`alertCurve`, `alertSaid`); and the classic layout's zoom at every height that draws it, each
  // px (`classicSide`), and lib/prefs.ts's autoZoom for a computer at eight widths at every height from 300 to 2,400 px,
  // each px (`pcTall`), where a few heights were tried)
  // (since the fifth re-check of FOLLOW-3's review, 25 Dec 2026: those sentences and comments as rewritten, held as
  // written; `pcTall` the zoom applyPrefs sets, the page's zoom and its --z, at every width from 720 to 2,800 px and
  // every height from 300 to 2,400 px, each px, where autoZoom alone at eight widths let a zoom by the height in
  // applyPrefs, or in autoZoom at another width, pass; and `setZoom`, which `classicSide` and `phoneAt1` read, the
  // page's zoom and its --z alike, where --z alone was read)
  const flatOf = (t: string) => t.replace(/\n\s*(?:\*|\/\/)\s*/g, " ").replace(/\s+/g, " "), earnC = flatOf(w("components/Earnings.tsx")), resC = flatOf(research);
  const N = (m: RegExpExecArray | null, from = 1) => (m ? m.slice(from).join(" / ") : "none");
  const MOVE = (why: string) => String.raw`in each layout by more the larger the page's zoom${why}, with the stand-in's (\d+) pieces at text AUTO: with COMPACT off ([\d.]+) px in a phone's new layout 240 to 254 px wide, ([\d.]+) from 255 to 350 and ([\d.]+) wider, on its side too, at a zoom of 1, ([\d.]+) in the classic layout up to 720 px wide, upright or on its side, and on its side from 721 px as on a computer, on a computer ([\d.]+) up to 1,350 px wide, ([\d.]+) at 1,920, ([\d.]+) at 2,560 and ([\d.]+) from 2,700, where its zoom stops at ([\d.]+), and with COMPACT on, in its scrolling layout ([\d.]+) up to 1,350 px wide and ([\d.]+) from 2,700, and in the one-screen layout ([\d.]+) at 1,280 x 720, ([\d.]+) at 1,440 x 900, ([\d.]+) at 1,920 x 1,080, ([\d.]+) at 2,560 x 1,440, ([\d.]+) at 3,840 x 2,160 and ([\d.]+) from 4,320 x 2,400, where its zoom stops at ([\d.]+)`;
  const SAID = String.raw`FOLLOW-3 said (\d+) to (\d+), and its review (\d+) to (\d+) at the sizes it measured`;
  const rMove = new RegExp(`\\(left out, the search row on a computer and a phone's head under the title were shorter, and the list moved as the reads landed, ${MOVE("")}; ${SAID}; its re-check measured it by size, 24 Dec 2026\\)`).exec(flat);
  const cMove = new RegExp(`Left out, the count's line went, the search row on a computer and the screen's head on a phone shorter, and the list stood higher until both reads had answered, ${MOVE(String.raw` \(lib\/prefs\.ts autoZoom\)`)} \\(FOLLOW-3's review and its re-check, 24 Dec 2026; ${SAID}\\)`).exec(resC);
  // (the move as FOLLOW-3's review's re-check measured it, 24 Dec 2026, on the stand-in with its 45 pieces and the count
  // left out, both reads held and then answered, at text AUTO, COMPACT off but in COMPACT's two layouts: how far the
  // list's top moved, in px, unrounded, by MOVE's group that gives it; the README's figure is each rounded to 0.1, so a
  // figure changed in the README and Research.tsx alike fails until it is measured again and its value changed here. The
  // stand-in's count is the README's "6 of 6" and "39 of 39")
  const PIECES = 45;
  const MEASURED: Array<[number, number]> = [[2, 26.406], [3, 8.281], [4, 12.484], [5, 14.047], [6, 14.359], [7, 20.406], [8, 27.219], [9, 28.703],
    [11, 12.875], [12, 25.734], [13, 11.906], [14, 13.234], [15, 17.641], [16, 23.563], [17, 35.344], [18, 39.734]];
  const stand = /the stand-in's six weekly reports "(\d+) of \d+" and a phone's "\d+ of \d+ pieces", Weekly listed, and its notes "(\d+) of \d+"/.exec(flat);
  const asMeasured = !!rMove && MEASURED.every(([k, v]) => rMove[k] === v.toFixed(1)) && rMove[1] === String(PIECES) && !!stand && Number(stand[1]) + Number(stand[2]) === PIECES;
  // (the zoom of each size the README names: lib/prefs.ts's own autoZoom, which imports nothing, loaded as [ST] loads
  // statsrun.ts and put to a window of that size, rounded to 0.001 as applyPrefs rounds it: a phone's classic layout up to
  // 720 px and a computer's scrolling layout by the width, the one-screen layout by the width and the height. The phone's
  // new layout is drawn at a zoom of 1, as the README says (applyPrefs, put to a phone's window at text AUTO with COMPACT
  // off, the zoom it sets read back). Each move measured over its size's zoom is the same within 0.03 px in each layout,
  // the classic layout's and a computer's, COMPACT's scrolling layout's, the one-screen layout's; and the README's
  // "where its zoom stops" and the sizes it gives at each stop are autoZoom's)
  const pure = !/^\s*(?:import|export\s[^\n]*\sfrom)\s/m.test(w("lib/prefs.ts")) && src("sim/readme.test.ts").split("\nimport ")[0].replace(/\n\/\/ /g, " ").includes("[FL3] loads web/src/lib/prefs.ts, which imports nothing)");   // (the file's head)
  let PZ: { autoZoom?: (term: boolean) => number; applyPrefs?: (p: { size: string; compact: boolean }, full: boolean, phoneApp?: boolean) => boolean } = {}; try { PZ = createRequire(import.meta.url)("../web/src/lib/prefs.ts") as typeof PZ; } catch { PZ = {}; }
  const nm = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  const r3 = (v: number) => Math.round(v * 1000) / 1000, G = globalThis as { window?: unknown };
  const zoomAt = (x: number, y: number, term: boolean): number => {
    if (typeof PZ.autoZoom !== "function") return NaN;
    const was = G.window; G.window = { innerWidth: x, innerHeight: y };
    try { return r3(PZ.autoZoom(term)); } catch { return NaN; } finally { if (was === undefined) delete G.window; else G.window = was; }
  };
  const zPc = (x: number) => zoomAt(x, 900, false), zOne = (x: number, y: number) => zoomAt(x, y, true), FAR = 100000;
  // (setZoom: the zoom applyPrefs sets, its --z where the page's own zoom, <body>'s style.zoom, is the same and NaN where
  // it is not; since the fifth re-check of FOLLOW-3's review, 25 Dec 2026, where --z alone was read)
  const setZoom = (x: number, y: number, phoneApp: boolean): number => {
    if (typeof PZ.applyPrefs !== "function") return NaN;
    const D = globalThis as { document?: unknown }, was = [G.window, D.document], got: Record<string, string> = {}, sty = { setProperty: (k: string, v: string) => { got[k] = v; }, zoom: "" };
    G.window = { innerWidth: x, innerHeight: y }; D.document = { body: { style: sty, classList: { toggle: () => false } } };
    try { PZ.applyPrefs({ size: "AUTO", compact: false }, false, phoneApp); const z = Number(got["--z"]); return Number(sty.zoom) === z ? z : NaN; } catch { return NaN; }
    finally { if (was[0] === undefined) delete G.window; else G.window = was[0]; if (was[1] === undefined) delete D.document; else D.document = was[1]; }
  };
  const phoneAt1 = [[240, 844], [254, 844], [255, 844], [350, 844], [351, 844], [720, 844], [844, 390]].every(([x, y]) => setZoom(x, y, true) === 1);
  // (the classic layout, which applyPrefs zooms as a computer's scrolling layout, by the width alone: on its side up to
  // 720 px wide at the zoom it has upright, the 14.0's, and from 721 px at a computer's zoom for the same width, the
  // 14.4's from 721 to 1,350 px and a computer's wider; the third re-check of FOLLOW-3's review, 24 Dec 2026)
  // (since the fourth re-check of FOLLOW-3's review, 24 Dec 2026: at every size that draws the layout, each px, where
  // the widths past 720 px were tried 390 to 500 px high and those up to 720 px 320 to 720 px high, so that a zoom by
  // the height too, for a phone on its side 342 to 380 px high or one upright 915 to 932 px high, passed: every width
  // from 240 to 720 px, upright or on its side, 300 to 1,600 px high (a tall phone upright, 430 x 932 and 412 x 915,
  // among them), and every width from 721 to 2,800 px on its side, 300 to 540 px high, the heights at which a touch
  // screen draws it there (lib/phone.ts: max-height 540px; 750 x 342, 740 x 360, 812 x 375, 863 x 360 and 814 x 380
  // among them), where a zoom on its side from 1,401 to 1,899 px wide also passed. A computer's zoom, zPc, is autoZoom's
  // at 900 px high, where its moves were measured)
  // (`pcTall`, since the fifth re-check of FOLLOW-3's review, 25 Dec 2026: the zoom applyPrefs sets, the page's zoom
  // and its --z alike, text AUTO with COMPACT off, outside a phone's new layout, is zPc's for the same width at every
  // width from 720 to 2,800 px and every height from 300 to 2,400 px, each px, 720 px the classic layout's widest;
  // where it held autoZoom alone, at 720, 721, 1,350, 1,351, 1,920, 2,560, 2,699 and 2,700 px. `zoomEvery` calls
  // applyPrefs as setZoom does, with the window and the page stubbed once for all the windows of the grid rather than
  // once for each)
  const each = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const classicSide = each(240, 720).every((x) => each(300, 1600).every((y) => setZoom(x, y, false) === zPc(720)))
    && each(721, 2800).every((x) => { const z = zPc(x); return each(300, 540).every((y) => setZoom(x, y, false) === z); })
    && setZoom(721, 400, false) === zPc(1350) && setZoom(720, 400, false) !== setZoom(721, 400, false);
  const zoomEvery = (xs: number[], ys: number[], want: (x: number) => number): boolean => {
    if (typeof PZ.applyPrefs !== "function") return false;
    const wants = xs.map(want), D = globalThis as { document?: unknown }, was = [G.window, D.document], got: Record<string, string> = {}, win = { innerWidth: 0, innerHeight: 0 };
    const sty = { setProperty: (k: string, v: string) => { got[k] = v; }, zoom: "" };
    G.window = win; D.document = { body: { style: sty, classList: { toggle: () => false } } };
    try {
      for (let i = 0; i < xs.length; i++) { win.innerWidth = xs[i];
        for (const y of ys) { win.innerHeight = y; got["--z"] = sty.zoom = ""; PZ.applyPrefs({ size: "AUTO", compact: false }, false, false);
          if (Number(got["--z"]) !== wants[i] || Number(sty.zoom) !== wants[i]) return false; } }
      return xs.length > 0 && ys.length > 0;
    } catch { return false; }
    finally { if (was[0] === undefined) delete G.window; else G.window = was[0]; if (was[1] === undefined) delete D.document; else D.document = was[1]; }
  };
  const pcTall = zoomEvery(each(720, 2800), each(300, 2400), zPc);
  const layouts: Array<[string, Array<[number, number]>]> = [   // a layout, and each of its groups with its size's zoom
    ["on a computer and in the classic layout", [[5, zPc(720)], [6, zPc(1350)], [7, zPc(1920)], [8, zPc(2560)], [9, zPc(2700)]]],
    ["in COMPACT's scrolling layout", [[11, zPc(1350)], [12, zPc(2700)]]],
    ["in the one-screen layout", [[13, zOne(1280, 720)], [14, zOne(1440, 900)], [15, zOne(1920, 1080)], [16, zOne(2560, 1440)], [17, zOne(3840, 2160)], [18, zOne(4320, 2400)]]],
  ];
  const measured = (k: number) => MEASURED.find(([g]) => g === k)?.[1] ?? NaN;
  const perZoom = (a: Array<[number, number]>) => a.map(([k, z]) => measured(k) / z);
  const spread = (v: number[]) => Math.max(...v) - Math.min(...v);
  const zoomed = !!rMove && pure && phoneAt1 && classicSide && pcTall && layouts.every(([, a]) => a.every(([, z]) => z > 0) && spread(perZoom(a)) <= 0.03)
    && rMove[10] === String(zPc(FAR)) && zPc(2700) === zPc(FAR) && zPc(2699) < zPc(FAR) && zPc(1350) === zPc(721) && zPc(1351) > zPc(1350) && zPc(720) !== zPc(721)
    && rMove[19] === String(zOne(FAR, FAR)) && zOne(4320, 2400) === zOne(FAR, FAR) && zOne(4319, 2400) < zOne(FAR, FAR) && zOne(4320, 2399) < zOne(FAR, FAR);
  const zoomSay = layouts.map(([l, a]) => `${l} ${perZoom(a).map((v) => v.toFixed(2)).join(", ")}`).join(", ") + ` px at a zoom of 1; a phone's new layout at a zoom of 1 (${phoneAt1}); the classic layout at every height that draws it, at its upright zoom up to 720 px and on its side a computer's from 721 (${classicSide}); the page's zoom at every width from 720 to 2,800 px and every height from 300 to 2,400 px a computer's at 900 px high (${pcTall})`;
  // (empty-titles' comment points to countOf for the move by size, and gives what FOLLOW-3 and its review said)
  const tMove = !!rMove && flatOf(titles).includes(`(FOLLOW-3, 24 Dec 2026: RESEARCH's count keeps its line while both reads are on their way, "– of –", so the list under it does not move when they land here (Research.tsx's countOf gives the other sizes measured, and where it still moved): left out, the search row and a phone's head were shorter until then, and the list stood higher, in each layout by more the larger the page's zoom (countOf gives it by size, as FOLLOW-3's review and its re-check measured it, 24 Dec 2026; FOLLOW-3 said ${rMove[20]} to ${rMove[21]}, and its review ${rMove[22]} to ${rMove[23]} at the sizes it measured))`);
  const rNote = /left out, with the stand-in's \d+ companies at text AUTO with COMPACT off, the classic layout's note was a line shorter until the dates came at (\d+) of the (\d+) widths from (\d+) to (\d+) px \((\d+) px among them\), and a computer's at (\d+) of the ([\d,]+) from (\d+) to ([\d,]+) px, every px from (\d+) to (\d+), and the list under it moved (\d+) px when they did\); the dash is one figure wide, so the note keeps its length for a count of one figure and is one or two characters longer once read for a count of two or three \(FOLLOW-3 said the dash kept the note's length; its review measured it, 24 Dec 2026\): at text AUTO with COMPACT off, with ([\d, and]+) companies the picks' row is as tall while the dates are on their way as once read at every 8 px from 760 to 1,920 px on a computer and every px from 300 to 500 px in the classic layout, but for ([\d, and]+) there at (\d+) to (\d+) px, where the note takes one more line once read and the row grows from ([\d.]+) to ([\d.]+) px, as on main/.exec(flat);
  const cNote = /Measured at text AUTO with COMPACT off, the picks' row is as tall while the dates are on their way as once read, with ([\d, and]+) companies, at every 8 px from 760 to 1,920 px on a computer, and with ([\d, and]+) at every px from 300 to 500 px in the classic phone layout; with ([\d, or]+) the classic layout's note takes one more line once read at (\d+) to (\d+) px wide, and the row grows from ([\d.]+) to ([\d.]+) px, as on main \("0 companies" there\)\. With the count left out \(the stand-in's \d+ companies, text AUTO, COMPACT off\) the classic layout's note was a line shorter until the dates came at (\d+) of those (\d+) widths \((\d+) px among them\), and a computer's at (\d+) of the ([\d,]+) from (\d+) to ([\d,]+) px, every px from (\d+) to (\d+) \(FOLLOW-3's review and its re-check, 24 Dec 2026\), and the list stood (\d+) px higher there/.exec(earnC);
  const left = (m: RegExpExecArray | null, a: number[]) => (m ? a.map((k) => m[k]).join(" / ") : "none");
  // (a list of counts as written, "5, 43, 95, 143 and 956", "143 or 956": its figures in order)
  const counts = (x?: string) => (x ?? "").trim().split(/,\s+|\s+(?:and|or)\s+/).filter(Boolean);
  const rAll = counts(rNote?.[13]), rBut = counts(rNote?.[14]), cAll = counts(cNote?.[1]), cClassic = counts(cNote?.[2]), cBut = counts(cNote?.[3]);
  // (the count the note was measured with left out, the stand-in's, among those the row was measured with)
  const co = [/left out, with the stand-in's (\d+) companies at text AUTO with COMPACT off, the classic layout's note/.exec(flat)?.[1], /With the count left out \(the stand-in's (\d+) companies, text AUTO, COMPACT off\)/.exec(earnC)?.[1], /the picks' row, with the stand-in's (\d+) companies, is as tall/.exec(flat)?.[1]];
  const companies = !!co[0] && co.every((x) => x === co[0]) && rAll.includes(co[0]);
  const lists = rAll.length > 0 && rBut.length > 0 && JSON.stringify(rAll) === JSON.stringify(cAll) && JSON.stringify(rBut) === JSON.stringify(cBut)
    && rBut.every((k) => rAll.includes(k)) && JSON.stringify(cClassic) === JSON.stringify(rAll.filter((k) => !rBut.includes(k)));
  // (the widths' counts their ranges: every px)
  const span = (a?: string, b?: string) => nm(b) - nm(a) + 1;
  const widths = !!rNote && span(rNote[3], rNote[4]) === nm(rNote[2]) && span(rNote[8], rNote[9]) === nm(rNote[7]) && span(rNote[10], rNote[11]) === nm(rNote[6]) && nm(rNote[8]) <= nm(rNote[10]) && nm(rNote[11]) <= nm(rNote[9]);
  // (results-dates' comment: the classic layout's width it checks, among the README's, and where the row grows)
  const rdC = flatOf(dates), rdSaid = !!rNote && rdC.includes(`the classic layout's note was a line shorter here, at ${rNote[5]} px, and the list under it stood ${rNote[12]} px higher until the dates came;`)
    && rdC.includes(`and at ${rNote[15]} to ${rNote[16]} px wide the classic layout's row one line taller, as on main`);
  // (the results note as FOLLOW-3's review and its re-check measured it on the stand-in, 24 Dec 2026, and the fix of its
  // third re-check again, there with the classic layout 844 px high and a computer 900 px high, at text AUTO with
  // COMPACT off, the dates' read held and then answered: with the count left out and the stand-in's 43 companies, the
  // widths swept, every px, each run of widths where the note was a line shorter until the dates came, and how far the
  // list under it moved there, in px, unrounded, and in the classic layout the width results-dates checks it at, one of
  // them (its PHONE, an iPhone 13, 390 px wide); with the dash, the counts the picks' row was measured with, those it grew
  // with once read in the classic layout, where, and its height before and after, in px, unrounded. The README's figures
  // are these, counted or rounded, so a figure changed in the README and Earnings.tsx alike fails until it is measured
  // again and its value changed here)
  const NOTE_MEASURED = {
    classic: { swept: [300, 500], runs: [[308, 334], [381, 400], [493, 500]], moved: 15.938, at: 390 },
    computer: { swept: [721, 1920], runs: [[727, 780]], moved: 16.313 },
    row: { counts: [5, 43, 95, 143, 956], grew: [143, 956], runs: [[335, 340]], from: 115.44, to: 131.38 },
  };
  const NM = NOTE_MEASURED, runsN = (r: number[][]) => r.reduce((t, [a, b]) => t + b - a + 1, 0), among = (r: number[][], x: number) => r.some(([a, b]) => a <= x && x <= b);
  const sweptAs = (w: { swept: number[]; runs: number[][] }, from?: string, to?: string) => nm(from) === w.swept[0] && nm(to) === w.swept[1] && w.runs.every(([a, b]) => w.swept[0] <= a && b <= w.swept[1]);
  const noteMeasured = !!rNote && nm(rNote[1]) === runsN(NM.classic.runs) && sweptAs(NM.classic, rNote[3], rNote[4]) && nm(rNote[5]) === NM.classic.at && among(NM.classic.runs, NM.classic.at)
    && dates.includes('const DESK = { viewport: { width: 1440, height: 900 } }, PHONE = devices["iPhone 13"];')
    && nm(rNote[6]) === runsN(NM.computer.runs) && sweptAs(NM.computer, rNote[8], rNote[9]) && NM.computer.runs.length === 1 && rNote[10] === String(NM.computer.runs[0][0]) && rNote[11] === String(NM.computer.runs[0][1])
    && [NM.classic.moved, NM.computer.moved].every((v) => Math.round(v) === nm(rNote[12]))
    && JSON.stringify(rAll) === JSON.stringify(NM.row.counts.map(String)) && JSON.stringify(rBut) === JSON.stringify(NM.row.grew.map(String))
    && NM.row.runs.length === 1 && rNote[15] === String(NM.row.runs[0][0]) && rNote[16] === String(NM.row.runs[0][1]) && rNote[17] === NM.row.from.toFixed(1) && rNote[18] === NM.row.to.toFixed(1);
  const figures = !!rMove && !!cMove && N(rMove) === N(cMove) && asMeasured && zoomed && tMove && companies && !!rNote && !!cNote && left(rNote, [1, 2, 5, 6, 7, 8, 9, 10, 11, 12]) === left(cNote, [8, 9, 10, 11, 12, 13, 14, 15, 16, 17])
    && left(rNote, [15, 16, 17, 18]) === left(cNote, [4, 5, 6, 7]) && lists && widths && rdSaid && noteMeasured;
  const sentences = {
    alertCurve: flat.includes(`the alert line's list says "Loading", or "Not read" over its read's words, as a box does, under a head with a dash for its count until its read has answered, "Last – alerts · times in SGT · …" on a computer and in the classic phone layout and "Last – alerts · times in SGT" in a phone's new layout and the Home Screen frame, so that the list under it does not move when the alerts are read (since the fourth re-check of FOLLOW-3's review, 24 Dec 2026: as FOLLOW-3 was first written the head left the count out until then, with no dash, and was shorter at some widths, so that the list under it moved when the alerts came, at text AUTO with COMPACT off, as installed: in the classic layout, where the head is a computer's over a list 79% of the window wide and wraps over two to seven lines, a line shorter, 12.1 px, at 184 of the 481 widths from 240 to 720 px, 844 px high (240 to 246, 269 to 290, 320 to 356, 401 to 459 and 593 to 651 px), read with none, 5, 12 or 50 alerts, and in a phone's new layout and the Home Screen frame, where the head is never less than the 44 px of its "Notifications…", 22.0 px from 240 to 269 px, where its words took two lines against four once read, and 5.5 px from 270 to 284 px, one line against three, read with 5, 12 or 50, and from 285 px, where they took one line fewer or as many, not at all; on main the head said "Last 0 alerts" there and kept its height): at text AUTO with COMPACT off, as installed, the head is as tall, and the box under it where it stood, while the alerts are on their way and once their read is refused as once read with none, 5, 12 or 50 (with 12 and 50, a character longer than with the dash, its words took one more line only in a phone's new layout and the Home Screen frame from 393 to 400 px, inside the head's 44 px), at every px from 240 to 720 px, 844 px high, in the classic layout and, with 5, 12 or 50, in a phone's new layout and the Home Screen frame (read with none, a phone draws no alert line), and every 8 px from 760 to 1,920 px, 900 px high, on a computer, and as tall as main's head in each of those states at each of those sizes, but for the table of the alerts once read in the classic layout, which stands below the head's "Notifications…" and so 7.7 px lower than "Loading" at 137 of those widths with 5 alerts and 139 with 12 or 50, the two more at 695 and 696 px, where a count of two figures takes "Notifications…" a line down, under the head's words, as on main, and for the list as a whole on a computer from 762 px wide, whose alert line, once it says more than "loading…", goes to the header's next row and takes the list 35.2 px down with it, as on main, up to a width set by the line's words: with the stand-in's 5, 12 or 50 alerts to 997 px while it says "NEW ALERT" over the newest, raised minutes before, and to 964 px once it says "ALERT", the same alerts two hours older, the newest raised that day in both, with none to 820 px and refused to 779 px (every px near each end, every 8 px between); with GitHub's letter placement, measured the same way, the head is as tall, and the box under it where it stood, in each state at each of those sizes, but for the table of the alerts, 7.7 px lower than "Loading" in the classic layout at 136 of those widths with 5 alerts and 138 with 12 or 50 (the two more at 694 and 695 px) and 9.7 px lower on a computer at 1,664 px, where "Notifications…" stands on a third line (at every px near it, from 1,659 to 1,665 px with 5, 12 or 50 alerts, and from 1,666 to 1,668 px with 12 or 50, where a count of two figures takes it there, 9.7 to 9.8 px), and for the list as a whole, which moves from 765 px to 1,002 px while the line says "NEW ALERT" and to 969 px once it says "ALERT", with none to 824 px and refused to 782 px, each as on main; the curve tiles say "loading…", as a chart's tile beside them, and "no curve yet" once read with none, on both layouts; and UPD`),
    period: flat.includes(`a chart head keeps its period and MY NAMES "times in SGT"; RESEARCH's count`),
    countLine: flat.includes(`the count stands on a line of its own, under the search box on a computer and in the classic layout and under the title in a phone's new layout and the Home Screen frame, and that line is as tall once read with 5, 45 and 150 pieces as with the dash, at text AUTO, with COMPACT off at every px from 300 to 500 px in a phone's new layout and in the classic layout and every 8 px from 760 to 1,920 px on a computer, with COMPACT on every 20 px from 1,180 to 1,920 px in the one-screen layout, 760 px high (where the list is less than 0.1 px lower once read, with each count), and with COMPACT off at every px from 255 to 299 px in a phone's new layout with 45 pieces; in a phone's new layout 240 to 254 px wide, with COMPACT off, the list stood 18.1 px lower once read with 45 pieces than under the dash (FOLLOW-3's re-check, 24 Dec 2026);`)
      && resC.includes(`the title in a phone's new layout), and that line keeps its height: measured at text AUTO with 5, 45 and 150 pieces ("150 of 150" four characters longer than "– of –"), the list does not move as the reads land, with COMPACT off at every px from 300 to 500 px in a phone's new layout and in the classic layout and every 8 px from 760 to 1,920 px on a computer, with COMPACT on every 20 px from 1,180 to 1,920 px in the one-screen layout, 760 px high (the list less than 0.1 px lower once read, with each count), and with COMPACT off at every px from 255 to 299 px in a phone's new layout with 45 pieces; in a phone's new layout 240 to 254 px wide, with COMPACT off, the list stood 18.1 px lower once read with 45 pieces than under the dash (FOLLOW-3's re-check, 24 Dec 2026). Left out, the count's line went,`),
    onMain: flat.includes(`on main too: EQUITIES' DRIVERS "0 of 4", RATES & FX's FX CHARTS and YIELD CHARTS and MARKETS' four chart groups "0 panels · 12M", a phone's FX and Rates "0 pairs" and "0 instruments", WATCHLIST's MY NAMES "0 names · times in SGT" with names on the list, RESEARCH's "0 of 0" and a phone's "0 of 0 pieces", with every kind in its Kind pick "(to be added)", while neither read had listed a piece (both on their way or failed, or one read with none and the other on its way or failed), and with one read listed and the other on its way or failed that read's count alone, with every kind it did not list "(to be added)": the stand-in's six weekly reports "6 of 6" and a phone's "6 of 6 pieces", Weekly listed, and its notes "39 of 39", Daily listed, the alert line's list "Last 0 alerts" over "No excessive moves recorded yet.", and MARKETS' yield curve tiles "no curve yet" while their reads were on their way; and a computer's UPD, "When the last payload landed", gave a time where health got no connection or the server's error and nothing had landed)`),
    forms: flat.includes(`a computer's RESULTS CALENDAR said "0 companies" there until FOLLOW-3; in the new layout and the Home Screen frame the note, under the list, reads "Yahoo Finance · …" until then), and so does a computer's RESULTS CALENDAR beside its picks, and the classic phone layout's, a dash in its place until then, "– companies · Yahoo Finance · …"`)
      && flat.includes(`a phone's RESEARCH says "– of – pieces" under its title while its reads are on their way and where they failed, where a phone's MARKETS, EQUITIES, RATES & FX and WATCHLIST say "loading…" and then their read's failure (NEWS says "times in SGT" throughout), the owner to rule which form they keep;`),
    updWhy: flat.includes("and UPD gives the arrival of the newest payload of the visit, whichever request it answered, and is kept over a refresh where none lands (since FOLLOW-3's review, 24 Dec 2026: as FOLLOW-3 was first written it was set only when health's answer landed, and stood blank, or at an older time, beside a market table that had landed where health was refused or cut): a payload is an answer to `api()`"),
    payload: flat.includes("a payload is an answer to `api()` (`web/src/lib/api.ts`) read whole with an ok status and a body that parses as JSON: health, every panel's read, the account's own record (`me`), the watchlist's, the paper book's and the notifications' reads and writes, search, and the manager's list of accounts; not a refusal (a 404's too), an answer cut off or none, nor a kept copy drawn without a connection, nor an answer to `post()` or `authInfo()` there, the sign-in screens' requests (a sign-in, a sign-up and the question of how an account is opened), a new password, and the manager's approve, enable, disable, reset and test email, which answer the person's action with its outcome (a token, a sent email, a temporary password);"),
    // (the fourth re-check of FOLLOW-3's review, 24 Dec 2026: the comments of Alerts.tsx and empty-titles on the alert
    // line's list's head, as written, the last two since its critic)
    alertSaid: flatOf(alerts).includes(`Until then a dash stands for the count, "Last – alerts", as RESEARCH's "– of –", so that the head keeps its height when the alerts are read, at each size README.md gives; there, at some widths, a count of two figures still takes the head's "Notifications…" a line down, under its words, and the table of the alerts with it, as on main, and README.md names them (the fourth re-check of FOLLOW-3's review, 24 Dec 2026: as FOLLOW-3 was first written the count was left out with no dash, and the head was shorter at some widths, so the list moved when they came, at text AUTO with COMPACT off, as installed, 12.1 px in the classic phone layout, which draws a computer's head over a list 79% of the window wide, where its words took a line fewer, at 184 of the 481 widths from 240 to 720 px, and 22.0 or 5.5 px in a phone's new layout from 240 to 284 px, where they took two lines fewer).`)
      && flatOf(titles).includes(`(since the fourth re-check of FOLLOW-3's review, 24 Dec 2026: the list's head with a dash for its count while the alerts are on their way and where their read failed, "Last – alerts · times in SGT · …" on a computer and in the classic phone layout and "Last – alerts · times in SGT" on a phone, as RESEARCH's "– of –", so that the list under it does not move when they are read. As FOLLOW-3 was first written the head left the count out there with no dash, and was shorter at some widths, at text AUTO with COMPACT off, as installed: in the classic layout, where it is a computer's head over a list 79% of the window wide, a line shorter at 184 of the 481 widths from 240 to 720 px, 844 px high, 320 and 412 px among them, where the list moved 12.1 px when the alerts came, and in a phone's new layout from 240 to 284 px, where its words took two lines fewer and the list moved 22.0 px up to 269 px and 5.5 px from 270 px; at 390 px it did not move in either. Below, on a computer at this size, in the classic layout at 320, 390 and 412 px and in a phone's new layout at 260, 280 and 390 px: the head's height, and the top of what stands under it, the same while the alerts are on their way, once refused and once read, with none, or with five in a phone's new layout, which draws no alert line when none is read)`)
      && flatOf(titles).includes(`the alert line's list as it stands open: its head's words (without "Notifications…"), and the box under it; with its head's height and the top of what stands under the head, from the list's top, in px to 0.01 (the fourth re-check of FOLLOW-3's review)`)
      && flatOf(titles).includes(`(and in the classic phone layout, a computer's head over a list 79% of the window wide, and in a phone's new layout: in each, one page whose alerts are refused and one whose alerts are read, with none in the classic layout and with five in the new one, which draws no alert line when none is read; each held first, and the page resized to each width while the list is open)`),
    history: /and FOLLOW-3's \d+ more, \d+ in `empty-titles` for no count, and no word that says there is none, over a read on its way or failed with nothing on hand \(EQUITIES' DRIVERS, RATES & FX's chart panels and a phone's lists, MARKETS' chart groups and yield curve tiles, WATCHLIST's MY NAMES, RESEARCH's count, a dash for each figure with its line kept, and Kind pick, and the alert line's list, a dash for its count with its head kept\), each count kept while its read is asked again and where that read is refused, and each drawn once read with none, and for no time in a computer's UPD until a payload has landed, and from its review MARKETS' yield curve tiles once read with none, on both layouts, and UPD at the newest payload's arrival whichever request it answered, with health refused or cut from the start and refused on a later refresh, and kept over a refresh where nothing lands, and from its fourth re-check the alert line's list's head as tall while its alerts are on their way and refused as once read, on a computer, in the classic phone layout at 320, 390 and 412 px and in a phone's new layout at 260, 280 and 390 px, and \d+ in `results-dates` for a computer's and the classic phone layout's RESULTS CALENDAR, its count of companies only once its dates are read, a dash in its place until then with the picks' row as tall as once read with the stand-in's 43 companies, kept while they are read again and where that read is refused \(/.test(flat),
  };
  ck(`FOLLOW-3's review: the README's FOLLOW-3 sentences as written (${Object.entries(sentences).map(([k, v]) => `${k} ${v}`).join(", ")}); RESEARCH's move with the count left out as the README gives it (${N(rMove)} px) and Research.tsx's comment (${N(cMove)}), each figure the value measured with the stand-in's ${PIECES} pieces, rounded (${asMeasured}), each measure over its size's zoom by prefs.ts's autoZoom, loaded (it imports nothing: ${pure}; ${zoomSay}: ${zoomed}), and empty-titles' comment (${tMove}); the results note left out, a line shorter, and the classic row's growth with a count of three figures, as the README gives them (${left(rNote, [1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17, 18])}), Earnings.tsx's comment (${left(cNote, [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 4, 5, 6, 7])}) and results-dates' (${rdSaid}), the widths every px (${widths}), and each figure the value measured, counted or rounded (${noteMeasured}); the count it was left out with, the stand-in's (${co.join(" / ")}: ${companies}); the counts measured, ${rAll.join(", ") || "none"}, growing with ${rBut.join(", ") || "none"}, as Earnings.tsx gives them (${cAll.join(", ") || "none"}; ${cClassic.join(", ") || "none"} in the classic layout, ${cBut.join(", ") || "none"} growing: ${lists}); the same (${figures})`,
    Object.values(sentences).every(Boolean) && figures, { sentences, rMove: rMove?.slice(1), cMove: cMove?.slice(1), asMeasured, zoomed, tMove, co, rNote: rNote?.slice(1), cNote: cNote?.slice(1), lists, widths, rdSaid, noteMeasured });
  // (5) the history of the total: FOLLOW-3's entry after CI-2's, its parts adding to its count and its total the head's,
  // no suite added; the untimed run names its checks, the whole run's count is the head's, and the timing note names the
  // two suites in the parts run.cjs puts them in
  const head = /\(`web\/e2e`, ([\d,]+) checks in (\d+) suites on/.exec(flat);
  const last = /with no check added or left out \(([\d,]+) in (\d+) suites, [^;()]*; GitHub's letter placement counts 2 more\), and FOLLOW-3's (\d+) more, (\d+) in `empty-titles` [^;]*?, and (\d+) in `results-dates` [^;]*?\(([\d,]+) in (\d+) suites, counted on the engineer's machine; GitHub's letter placement counts 2 more\)\)/.exec(flat);
  const n = (x?: string) => Number((x ?? "").replace(/,/g, ""));
  const runSuites = [...run.matchAll(/\{ name: "([^"]+)", needs:/g)].length, part = (k: string) => (new RegExp(`const ${k} = \\[([^\\]]*)\\]`).exec(run)?.[1] ?? "");
  const whole = /\(the whole run for the (\d+) suites and ([\d,]+) checks of P-2\.1,/.exec(flat);
  const sums = !!head && !!last && n(last[1]) + n(last[3]) === n(last[6]) && n(last[4]) + n(last[5]) === n(last[3]) && last[2] === last[7] && last[6] === head[1] && last[7] === head[2] && n(head[2]) === runSuites && !!whole && whole[1] === head[2] && whole[2] === head[1];
  const untimed = /and CI-2's split of `limit-chip-5` and FOLLOW-3's checks in `empty-titles` and `results-dates` (?:and [^.;]*? )?together is not timed/.test(flat);
  const parts = !!last && flat.includes(`FOLLOW-3 (24 Dec 2026) adds ${last[4]} checks to \`empty-titles\` (part 3) and ${last[5]} to \`results-dates\` (part 1)`) && part("PART_THREE").includes('"empty-titles"') && part("PART_ONE").includes('"results-dates"');
  // (since the fourth re-check of FOLLOW-3's review, 24 Dec 2026: empty-titles' count the timing note's 42 of FOLLOW-3
  // and its review and its 7 of the fourth re-check, and those 7 the suite's, one on a computer and one at each width of
  // each phone layout it opens, where the entry's counts and the total changed alike passed)
  const before4 = /`empty-titles` took \d+ to \d+ s with the (\d+) of FOLLOW-3 and its review/.exec(flat), with4 = /With the (\d+) of the fourth re-check of FOLLOW-3's review/.exec(flat);
  const widths4 = [...titles.matchAll(/\["[^"]+", "\?phone=(?:old|new)", \[([\d, ]+)\], \{ rows: /g)].flatMap((m) => m[1].split(/,\s*/));
  const counted = !!last && !!before4 && !!with4 && n(last[4]) === n(before4[1]) + n(with4[1]) && n(with4[1]) === 1 + widths4.length && widths4.length > 0;
  ck(`FOLLOW-3: the README's history of the browser checks adds its ${last ? `${last[3]} (${last[4]} + ${last[5]}): ${last[1]} in ${last[2]} suites to ${last[6]} in ${last[7]}` : "entry: none such"}, the head's (${head ? `${head[1]} in ${head[2]}` : "none"}; run.cjs has ${runSuites} suites) and the whole run's (${whole ? `${whole[2]} in ${whole[1]}` : "none"}), names its checks among those not timed in one run (${untimed}), and its timing note gives the two suites the parts run.cjs runs them in (${parts}); empty-titles' ${last?.[4] ?? "none"} the note's ${before4?.[1] ?? "none"} and the fourth re-check's ${with4?.[1] ?? "none"}, one on a computer and one at each of the suite's ${widths4.length} phone widths (${counted})`,
    sums && untimed && parts && counted, { head: head?.slice(1), last: last?.slice(1), whole: whole?.slice(1), untimed, parts, counted, before4: before4?.[1], with4: with4?.[1], widths4 });
  // (6) FOLLOW-3's review: the timing note, which nothing held, as written: the two suites' times on this machine, GitHub's
  // runs' and the parts' margins by CI-2's replay; run.cjs's comment giving empty-titles' times (main's, FOLLOW-3's first
  // and now) inside the note's ranges, and CI-2's paragraph giving FOLLOW-3's margins as the note does
  // (since the re-check of FOLLOW-3's review, 24 Dec 2026: run.cjs's times with FOLLOW-3's first checks and with its
  // review's are the note's medians, rounded, and the comment names the review's checks)
  const timesSaid = "On a four-core machine, one suite at a time against a copy's own dev server, `empty-titles` took 170 to 171 s with the 42 of FOLLOW-3 and its review (161 to 163 s with FOLLOW-3's first 36, 1c28d7f's; 117 to 118 s without, main's), `results-dates` 34 to 36 s (21 s); every check passed. With the 7 of the fourth re-check of FOLLOW-3's review, on a four-core machine in the same way, `empty-titles` took 180 to 182 s in three runs, and 170 s in two without them (9a7d08e's); every check passed.";
  const githubSaid = "On GitHub, PR #140's run 51563008366 of 1c28d7f (24 Dec) took 172 s (`test-3-installed`) and 178 s (`test-3`) for `empty-titles` with FOLLOW-3's first 36, and 36 s (`test-installed`) and 40 s (`test`) for `results-dates`, where main's publish run 51518486063 of 3e26a62 earlier that day took 117 and 130 s, and 22 and 21 s: 55 and 48 s more, and 14 and 19 s. Neither is near its six minutes.";
  const marginsSaid = "By CI-2's replay above (each suite's slowest time, and its median, in the jobs of 23 Dec it reads, in the runner's order and lanes), with `empty-titles` 55 s longer, GitHub's most, and 8 s more for the 6 checks of FOLLOW-3's review (this machine's medians, 170.2 against 162.2 s) and 10 s more for the 7 of its fourth re-check (the medians of those runs, 180.3 against 169.9 s), and `results-dates` 19 s, part 1 takes 1,021 s of suites and part 3 1,114 s, so a job with the 628 s set-up has 0.9 to 1.6 min to spare at the slowest (2.8 to 4.1 min by the medians), with 302 s 6.3 to 7.1 min and with up to 70 s 10.2 to 10.9 min; with up to 70 s a suite's first try stopped at its six minutes takes a job to 25.8 min at most at the slowest (29.7 min with 302 s; with the 628 s set-up it would not fit, as before).";
  const asWritten = { times: flat.includes(timesSaid), github: flat.includes(githubSaid), margins: flat.includes(marginsSaid) };
  const local = /`empty-titles` took (\d+)(?: to (\d+))? s with the 42 of FOLLOW-3 and its review \((\d+) to (\d+) s with FOLLOW-3's first 36, 1c28d7f's; (\d+)(?: to (\d+))? s without, main's\)/.exec(flat);
  // (the fourth re-check of FOLLOW-3's review, 24 Dec 2026: empty-titles with its 7 checks and without them, on a
  // four-core machine, and the medians the replay adds; run.cjs's comment gives the time with them, the median rounded)
  const local4 = /With the 7 of the fourth re-check of FOLLOW-3's review, on a four-core machine in the same way, `empty-titles` took (\d+) to (\d+) s in three runs, and (\d+) s in two without them \(9a7d08e's\)/.exec(flat);
  const medians4 = /and (\d+) s more for the 7 of its fourth re-check \(the medians of those runs, ([\d.]+) against ([\d.]+) s\)/.exec(flat);
  const runC = /(\d+) s with FOLLOW-1's and FOLLOW-2's checks, (\d+) s with FOLLOW-3's, 24 Dec 2026: no count over a read on its way or failed, each count kept over a re-read; and (\d+) s with FOLLOW-3's and its review's, 24 Dec 2026: UPD at the newest payload's arrival, the curve tiles once read with none; and (\d+) s with the fourth re-check of its review's, 24 Dec 2026: the alert line's list's head as tall as once read\)/.exec(flatOf(run));
  const medians = /\(this machine's medians, ([\d.]+) against ([\d.]+) s\)/.exec(flat);
  const within = (x: string | undefined, lo: string | undefined, hi: string | undefined) => x != null && lo != null && n(lo) <= n(x) && n(x) <= n(hi ?? lo);
  const tied = !!local && !!runC && within(runC[3], local[1], local[2]) && within(runC[2], local[3], local[4]) && within(runC[1], local[5], local[6])
    && !!medians && n(runC[3]) === Math.round(n(medians[1])) && n(runC[2]) === Math.round(n(medians[2]))
    && !!local4 && !!medians4 && within(runC[4], local4[1], local4[2]) && n(runC[4]) === Math.round(n(medians4[2])) && within(medians4[2], local4[1], local4[2])
    && Math.round(n(medians4[3])) === n(local4[3]) && n(medians4[1]) === Math.round(n(medians4[2]) - n(medians4[3]));
  const pointer = /Since FOLLOW-3 and its review, by the same replay, ([\d.]+) to ([\d.]+) min to spare at the slowest with the 628 s set-up, and with up to 70 s ([\d.]+) min at most with a stopped first try \(below\)\./.exec(flat);
  const note = /so a job with the 628 s set-up has ([\d.]+) to ([\d.]+) min to spare at the slowest .*? takes a job to ([\d.]+) min at most at the slowest \(/.exec(flat);
  const same3 = !!pointer && !!note && pointer.slice(1).join(" / ") === note.slice(1).join(" / ");
  ck(`FOLLOW-3's review: the README's timing note as written (${Object.entries(asWritten).map(([k, v]) => `${k} ${v}`).join(", ")}); run.cjs's comment gives empty-titles ${runC ? `${runC[1]} s without FOLLOW-3, ${runC[2]} s with its first 36 and ${runC[3]} s now` : "no times"}, inside the note's ${local ? `${local[5]}${local[6] ? ` to ${local[6]}` : ""}, ${local[3]} to ${local[4]} and ${local[1]}${local[2] ? ` to ${local[2]}` : ""} s` : "none"}, the last two the note's medians, rounded (${medians ? `${medians[1]} and ${medians[2]} s` : "none"}): ${tied}; CI-2's paragraph gives FOLLOW-3's margins (${pointer ? pointer.slice(1).join(" / ") : "none"}) as the note does (${note ? note.slice(1).join(" / ") : "none"}: ${same3})`,
    Object.values(asWritten).every(Boolean) && tied && same3, { asWritten, local: local?.slice(1), runC: runC?.slice(1), pointer: pointer?.slice(1), note: note?.slice(1), medians: medians?.slice(1) });
  // (7) the re-check of FOLLOW-3's review (24 Dec 2026): CI-2's replayed parts and margins, which the README, run.cjs and
  // deploy-web.yml still gave in the present tense beside FOLLOW-3's longer part 1 and part 3: each in the past tense, the
  // same in the three (the parts by the slowest times, the medians and each run's own times), and beside them FOLLOW-3's
  // as its timing note gives them
  const wfC = readText(new URL("../.github/workflows/deploy-web.yml", import.meta.url), "utf8").replace(/\n\s*#\s*/g, " ").replace(/\s+/g, " ");
  const ci2R = /By the same times the four parts took ([\d,]+) s, ([\d,]+) s, ([\d,]+) s and ([\d,]+) s of suites \(part 1 has the logic checks after them, 52 to 75 s; since FOLLOW-3 and its review, by the same replay, part 1 takes ([\d,]+) s and part 3 ([\d,]+) s, below\), ([\d,]+), ([\d,]+), ([\d,]+) and ([\d,]+) s by the medians, and ([\d,]+) to ([\d,]+) s, ([\d,]+) to ([\d,]+) s, ([\d,]+) to ([\d,]+) s and ([\d,]+) to ([\d,]+) s by each run's own times\. A job with the 628 s set-up then had ([\d.]+) to ([\d.]+) min to spare at the slowest \(3\.5 to 4\.1 min by the medians\), with 302 s ([\d.]+) to ([\d.]+) min and with up to 70 s ([\d.]+) to ([\d.]+) min; with up to 70 s, a suite's first try stopped at its six minutes took a job to ([\d.]+) min at most at the slowest \(([\d.]+) min with 302 s;/.exec(flat);
  const ci2C = /By the same replay the four parts took ([\d,]+), ([\d,]+), ([\d,]+) and ([\d,]+) s of suites at the slowest \(part 1 has test's logic checks after them, 52 to 75 s\), ([\d,]+), ([\d,]+), ([\d,]+) and ([\d,]+) s by the medians, and ([\d,]+) to ([\d,]+), ([\d,]+) to ([\d,]+), ([\d,]+) to ([\d,]+) and ([\d,]+) to ([\d,]+) s by each run's own times: a job with the 628 s set-up had ([\d.]+) to ([\d.]+) min to spare at the slowest, with 302 s ([\d.]+) to ([\d.]+) min, with up to 70 s ([\d.]+) to ([\d.]+) min, and with up to 70 s a suite's first try stopped at its six minutes took a job to ([\d.]+) min at most \(([\d.]+) min with 302 s\)\. Since FOLLOW-3 and its review \(24 Dec 2026: empty-titles and results-dates longer\), by the same replay, part 1 takes ([\d,]+) s and part 3 ([\d,]+) s at the slowest, so a job with the 628 s set-up has ([\d.]+) to ([\d.]+) min to spare at the slowest, and with up to 70 s a suite's first try stopped at its six minutes takes a job to ([\d.]+) min at most \(([\d.]+) min with 302 s; README\.md, "Tests", gives FOLLOW-3's times\)/.exec(flatOf(run));
  const ci2W = /by those times the four parts' suites took ([\d,]+) to ([\d,]+) s, and since FOLLOW-3 and its review \(24 Dec 2026\) by the same replay ([\d,]+) to ([\d,]+) s \(README\.md, "Tests", and run\.cjs say how\)/.exec(wfC);
  const f3 = /part 1 takes ([\d,]+) s of suites and part 3 ([\d,]+) s, so a job with the 628 s set-up has ([\d.]+) to ([\d.]+) min to spare at the slowest .*? takes a job to ([\d.]+) min at most at the slowest \(([\d.]+) min with 302 s;/.exec(flat);
  const ci2Same = !!ci2R && !!ci2C && left(ci2R, [1, 2, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26]) === left(ci2C, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]);
  const f3Same = !!f3 && !!ci2R && !!ci2C && left(ci2R, [5, 6]) === left(f3, [1, 2]) && left(ci2C, [25, 26, 27, 28, 29, 30]) === left(f3, [1, 2, 3, 4, 5, 6]);
  const range = (a: string[]) => `${Math.min(...a.map(n)).toLocaleString("en-US")} / ${Math.max(...a.map(n)).toLocaleString("en-US")}`;
  const ci2Parts = ci2R ? [ci2R[1], ci2R[2], ci2R[3], ci2R[4]] : [], f3Parts = ci2R && f3 ? [f3[1], ci2R[2], f3[2], ci2R[4]] : [];
  const wfSame = !!ci2W && ci2Parts.length === 4 && f3Parts.length === 4 && left(ci2W, [1, 2]) === range(ci2Parts) && left(ci2W, [3, 4]) === range(f3Parts);
  const tense = !flat.includes("By the same times the four parts take") && !run.includes("the four parts take 1,") && !wfC.includes("suites take 1,0");
  // (since the second re-check of FOLLOW-3's review, 24 Dec 2026: CI-2's bound on any four parts and its rules, which
  // followed FOLLOW-3's times in the present tense, "by those times", in the past tense by CI-2's times, as written in the
  // README and in run.cjs)
  const best = {
    readme: flat.includes("No four parts did much better by CI-2's times: the suites outside the built site's lane took 8,369 s, so with part 1's logic checks the longest job took at least about 1,068 s of suites and checks (a search with every suite free to move found 1,069 s at best, with 37 suites or more moved). The rules held by those times: the built site's suites, `letter-placement` and `header` in part 2 and `portfolio` in part 1 (part 4, as part 3, holds none of the suites whose widths the jobs print); `standin-words` and `index-room-2` in part 1, `index-room-2` after `header-wide`, starting 77 to 216 s after `standin-words` has ended when `standin-words` takes both its six minutes (212 to 288 s when its second try passes in its time); `index-room` and `standin-words-2` in part 3, `standin-words-2` second to last (after `limit-chip-6` there now), starting 122 to 303 s after `index-room`'s two six-minute tries; `layout-guard-2` 30 to 49 s after `phone-equities` has ended; `index-room-2` now 101 to 125 s after `header-wide` has started (21 to 70 s with CI-1's parts); `stale-review`, `pf-refused` and `pf-ticket` still in part 1 and `sigma-moves` in part 2."),
    run: flatOf(run).includes("No four parts did much better by CI-2's times: the suites outside the built site's lane took 8,369 s, so with part 1's logic checks the longest job took at least about 1,068 s of suites and checks (a search with every suite free to move found 1,069 s at best, with 37 suites or more moved). The rules held by those times: the built site's suites, letter-placement and header in part 2 and portfolio in part 1 (part 4, as part 3, holds none of the suites whose widths the jobs print, and its jobs say so in one line); standin-words and index-room-2 in part 1, index-room-2 after header-wide, starting 77 to 216 s after standin-words ends when standin-words takes both its six minutes (212 to 288 s when its second try passes in its time); index-room and standin-words-2 in part 3, standin-words-2 second to last (after limit-chip-6 now: limit-chip-7 runs in part 4), starting 122 to 303 s after index-room's two six-minute tries; layout-guard-2 30 to 49 s after phone-equities ends; index-room-2 now 101 to 125 s after header-wide starts (21 to 70 s with CI-1's parts)."),
    tense: ![flat, flatOf(run)].some((t) => t.includes("No four parts do much better") || t.includes("The rules hold by those times")),
  };
  ck(`the re-check of FOLLOW-3's review: CI-2's four parts in the past tense (${tense}), and its bound on any four parts and its rules by CI-2's times, as written (README ${best.readme}, run.cjs ${best.run}, past tense ${best.tense}), ${ci2R ? `${left(ci2R, [1, 2, 3, 4])} s, ${left(ci2R, [11, 12, 13, 14, 15, 16, 17, 18])} s by each run's own times, ${left(ci2R, [19, 20])} min to spare with the 628 s set-up and ${ci2R[25]} min with a stopped first try` : "none"} in the README, the same in run.cjs (${ci2Same}) and deploy-web.yml's ${ci2W ? `${ci2W[1]} to ${ci2W[2]} s` : "none"} (${wfSame}); since FOLLOW-3, part 1 and part 3 ${ci2R ? `${ci2R[5]} and ${ci2R[6]} s` : "none"} in the README's CI-2 paragraph and ${ci2C ? `${left(ci2C, [25, 26])} s, ${left(ci2C, [27, 28])} min and ${ci2C[29]} min` : "none"} in run.cjs, as FOLLOW-3's note gives them (${f3 ? left(f3, [1, 2, 3, 4, 5, 6]) : "none"}: ${f3Same}), deploy-web.yml's ${ci2W ? `${ci2W[3]} to ${ci2W[4]} s` : "none"}`,
    tense && Object.values(best).every(Boolean) && ci2Same && f3Same && wfSame, { tense, best, ci2R: ci2R?.slice(1), ci2C: ci2C?.slice(1), ci2W: ci2W?.slice(1), f3: f3?.slice(1) });
}

console.log("\n" + (fail ? `✗ ${fail} failed, ${pass} passed` : `✓ all ${pass} passed`) + "\n");
process.exit(fail ? 1 : 0);
