// SOX's members from Nasdaq's index site, Global Index Watch (IDX-0f, 30 Nov 2026). A probe for the source-probe
// workflow (probe = ix_giw, runtime = deno), whose log is public. Released by the owner on 24 Nov 2026, about 14:00 UTC
// ("Yes, check Nasdaq's index site"; owner-decisions, "SOX and TAIEX sources after the probes"), after ix_sox's run
// 45407902107 found no SOX list on Nasdaq's list endpoint: Global Index Watch may be read for SOX's members on the same
// personal-use basis, at most 3 page reads; where the list needs a login or is not there, the reading stops and SOX
// keeps its own page; no account is created. Before a SOX list is built (IDX-1), it asks whether one of three pages of
// that site carries SOX's constituents as a table, with weights, without a login. The run on that site is scarce (3
// page reads), so one log has to settle as much as it can: where no list is read it also says, in counts, whether the
// page's scripts may draw one (round 2 of IDX-0f, 30 Nov 2026, the orchestrator's rulings R1 to R4).
//
// (1) The requests: indexes.nasdaqomx.com's robots.txt first, read by ix_terms' rules (RFC 9309 §2.3.1: a 2xx is the
//     file, read when it is text and not an HTML page; a 3xx is followed only to this same address, at most 5 times,
//     each while the budget keeps a place for every address still to come; a 4xx but 429 means no file, so every path
//     is allowed; a 429, a 5xx, no answer and an unreadable file mean complete disallow). The probe names no product of
//     its own (it sends the Monitor's User-Agent, as the server's read would), so a page is asked only when the group
//     for every reader ("*") allows its path and so does each group for a product that User-Agent names (Mozilla,
//     AppleWebKit, Chrome, Safari) where the file has one. No release despite robots.txt exists for this probe: a page
//     the file disallows is not asked, nor is any when the file was not read or asks for more than 30 s between
//     requests. Then, where allowed, the three pages of FIXED, in its order, 3 s apart, or the Crawl-delay where it is
//     longer, until the reading stops. The three are SOX's Weighting, Overview and Breakdown pages: the plan's address
//     is the Overview page, which the earlier, unmerged probe (ix_lists, branch s-IDX0c) also took and which it only
//     searched for links that name weights or constituents; no better-evidenced address for the table is written
//     anywhere in the repository, so the page named for weights is asked first.
//     The probe stops at a login: after a page that answers 401, or holds a password field, or redirects, and on which
//     no list was read, no further page is asked (the owner's "stop", read strictly). A page on which the list
//     (MEMBERS_MIN symbols or more) is read also ends the reading: the other pages are not asked (fewer reads is
//     better). A login word alone (a link named "Log in") does not stop the reading.
//     Every request is a GET with redirect "manual": no redirect is followed (the log says only that the answer
//     redirected, to the same host or another), no cookie is sent, no form is submitted, no link of a page is read or
//     followed, and no export or download address is built. At most 5 requests (BUDGET): an address that answered 429
//     is asked once more after 10 s, where the site asks for no longer wait, and a robots.txt that redirected to
//     itself is asked again after 10 s, each only while the budget keeps a place for every address still to come. So a
//     run reads 3 pages at most; a page that answered 429 and is asked once more is asked twice.
// (2) The reading: a page is read when it answered 200 as HTML. Its visible text is its text without scripts, styles,
//     templates and comments, with the alt, title, placeholder and aria-label attributes and the words on its buttons.
//     Of it: its count of characters; the login words of LOGIN it holds, each with its count, and whether the page has
//     a password field. Then counts that tell a table drawn by script from one that is not there: its script elements
//     (outside comments), those with a src, its forms, whether it has a noscript element; the quoted strings of a
//     ticker's form inside its script elements, and those that stand as a value in JSON elsewhere in the page (after
//     one of [ , : { and before one of , ] } :, entities decoded), each as a count and a count of distinct values; and
//     how often each of the probe's six words for the list (WORDS) stands in the visible text and inside the script
//     elements (their tags, so a src's address too, and their contents).
//     Its tables: each from its <table to its </table, a table inside a cell read on its own (its text, where it is
//     NEST_MAX characters or fewer, is also its cell's); those with no row; the rows of the largest. A cell is a td, or
//     a th outside the table's first row (a th in the first row is a heading, unless it says scope="row"). A cell's
//     symbol is its whole text where that is of a ticker's form (TICKER), else the first piece of it between two tags
//     that is (NVDA<br>Name; a symbol in a link followed by a name); a cell of several words with no tag between them
//     gives none (a name in capitals is no symbol). Of the table whose one column has the most distinct symbols: its
//     rows, the cells with a symbol in that column, the symbols themselves where another cell of their row holds a
//     number (any digit), the "header-like" ones where none does (counted, not printed: SYMBOL over a column), the
//     values of a ticker's letters that are longer or hold a second dot (LIKE: counted), the other values (counted),
//     and whether a column of numbers with a decimal point or a % exists, with the cells and the sum of the one that
//     sums nearest 100 (a weight column sums to about 100); and whether a date-shaped token (digits and separators)
//     stands within 40 characters after "as of", "trade date" or "date", or in a field named for a date.
//     Then a summary: how many of the 3 pages were asked and why the reading stopped; the list found (MEMBERS_MIN
//     distinct cells of a ticker's form or more in one column of one table, the header-like among them) yes or no;
//     behind a login yes, no or unknown; weights yes or no; and whether the list may be drawn by script. Behind a login
//     is "yes" only where no list was read and a page asks for a login: it has a password field, or answered 401. A
//     login word alone does not make it so (a public page that links to a login in its menu and draws its table by
//     script holds one): with no list read that is "unknown", and the line says that a page links to or names a login
//     and none asks for one. "no" where the list was read, or the three pages were read and hold neither a login word
//     nor a password field; "unknown" too where a page redirected (not followed: what it leads to is not read) or was
//     not read (a page not asked, not answered or refused says nothing of a login). The list may be drawn by script:
//     "yes" where no list was read and, on a page that was read, the scripts or the JSON hold SCRIPT_TICKERS_MIN
//     distinct quoted strings of a ticker's form or more, or the scripts hold "weight" or "constituent"
//     SCRIPT_WORDS_MIN times or more; "no" where the list was read in a table or no page read has either; "not known"
//     where no page was read.
// (3) The log: the addresses of FIXED, status numbers, the type as html, pdf, json, text or other, counts of bytes and
//     characters, yes or no, counts, the login words and the six words of the probe's own lists, symbols of a ticker's
//     form (SYMBOLS_MAX a page at most, the rest counted), a sum to two places, and date tokens of digits and
//     separators. Every line goes through say(), which prints a string only when it is one of the probe's own and
//     writes "(withheld)" for any other; a symbol is printed only through tickers(), a date only through dates().
//     Never a title, a sentence, a header's value, a link or an address from an answer, a cookie, a server's date, a
//     company's name, a cell that is no ticker, a string from a script or from JSON, or an error's message.
import { capped, REDIRECTS_MAX, robotsAllows, robotsEnd, robotsFate, robotsRules, ROBOTS_SAYS, typeOf, whereTo, type Fixed, type TypeClass } from "./ix_terms.ts";

const F = (url: string, kind: "robots" | "html"): Fixed => { const u = new URL(url); return { url, host: u.host, path: u.pathname, kind }; };
/** Every address this probe asks, in its order, and nothing else. */
export const FIXED: readonly Fixed[] = [
  F("https://indexes.nasdaqomx.com/robots.txt", "robots"),
  F("https://indexes.nasdaqomx.com/Index/Weighting/SOX", "html"),
  F("https://indexes.nasdaqomx.com/Index/Overview/SOX", "html"),
  F("https://indexes.nasdaqomx.com/Index/Breakdown/SOX", "html"),
];
/** The most requests one run makes: the four, and one more. */
export const BUDGET = 5;
const GAP_MS = 3_000, RETRY_MS = 10_000, CRAWL_MAX_S = 30, TIMEOUT_MS = 30_000, ROBOTS_CAP = 512 * 1024, PAGE_CAP = 4 * 1024 * 1024;
const HOST = FIXED[0].host, PAGES = FIXED.length - 1;
/** The Monitor's User-Agent: BROWSER_UA in supabase/functions/_shared/http.ts, which fetchText sends (the logic checks
 *  hold the two equal). */
export const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const PAGE_HEADERS: Readonly<Record<string, string>> = { "user-agent": UA, accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1" };
const ROBOTS_HEADERS: Readonly<Record<string, string>> = { "user-agent": UA, accept: "text/plain,*/*;q=0.1" };
/** The groups of robots.txt a path must pass: the one for every reader, and one for each product the User-Agent names. */
const TOKENS: readonly string[] = ["*", ...new Set([...UA.matchAll(/([A-Za-z][A-Za-z_-]*)\/\d/g)].map((m) => m[1].toLowerCase()))];
/** A public ticker's form, with one dot at most (BRK.B): the only form of a member's symbol the log prints. */
export const TICKER = /^[A-Z][A-Z0-9]{0,5}(\.[A-Z])?$/;
/** A value of a ticker's letters that is not of its form (longer, or with a second dot): counted, never printed. */
export const LIKE = /^[A-Z][A-Z0-9.]{1,15}$/;
/** SOX has 30 members (Nasdaq's methodology): a list is one only with this many symbols or more (the plan, §2.1). */
export const MEMBERS_MIN = 28;
/** The most symbols a page's line prints (the rest are counted): the list has 30, and the log is public. */
export const SYMBOLS_MAX = 40;
/** The probe's own words for the list, each counted in a page's visible text and inside its scripts: SOX in capitals,
 *  the others in any case and as part of a longer word too (Weighting, getConstituents, encodeURIComponent); weight
 *  not where it follows "font" (font-weight, fontWeight: a style, which names no list). */
export const WORDS: ReadonlyArray<{ readonly w: string; readonly re: RegExp }> = [
  { w: "SOX", re: /SOX/g }, { w: "weight", re: /(?<!font-?)weight/gi }, { w: "constituent", re: /constituent/gi }, { w: "component", re: /component/gi }, { w: "symbol", re: /symbol/gi }, { w: "ticker", re: /ticker/gi },
];
/** "The list may be drawn by script" is yes where no list was read and a page's scripts (or the JSON elsewhere in it)
 *  hold this many distinct quoted strings of a ticker's form or more (the list itself), or its scripts hold the words
 *  "weight" or "constituent", the two that name the list, this many times or more in all. */
export const SCRIPT_TICKERS_MIN = 28;
export const SCRIPT_WORDS_MIN = 1;
/** A table inside a cell: its text is its cell's too where it is this many characters or fewer (a symbol set in a
 *  table of its own); a longer one stands in its cell as a mark that is no symbol. */
export const NEST_MAX = 64;
/** The login words: each a word of the probe's own, the only thing of it the log prints, and its pattern. */
export const LOGIN: ReadonlyArray<{ readonly w: string; readonly re: RegExp }> = [
  { w: "log in", re: /\blog\s+in\b/gi }, { w: "login", re: /\blogin\b/gi }, { w: "sign in", re: /\bsign\s+in\b/gi }, { w: "sign-in", re: /\bsign-in\b/gi },
  { w: "subscribe", re: /\bsubscribe\b/gi }, { w: "subscription", re: /\bsubscriptions?\b/gi }, { w: "register", re: /\bregister\b/gi }, { w: "password", re: /\bpassword\b/gi },
];
const LOGIN_WORDS: ReadonlySet<string> = new Set(LOGIN.map((e) => e.w));
/** A date as digits and separators (11/27/2026, 2026-11-27, 27.11.2026): the only form of a date the log prints. */
export const DATE = /^\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4}$/;
const DATE_NEAR = /\b(?:as of|trade date|date)\b[^0-9]{0,40}(\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4})(?![\d/.-])/gi;
/** A number with a decimal point or a %: 8.12, 8.12%, 1,234.5, .5, 12%. */
const DECIMAL = /^[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)?(?:\.\d+)?\s*%?$/;

// ---- a page's text and tables ----
const NAMED: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string): string => s.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]{2,8}));/gi, (m: string, d?: string, x?: string, n?: string) => {
  if (n !== undefined) return NAMED[n.toLowerCase()] ?? m;
  const c = d !== undefined ? Number(d) : parseInt(x ?? "", 16);
  return c > 0 && c <= 0x10ffff && (c < 0xd800 || c > 0xdfff) ? String.fromCodePoint(c) : " ";
});
const clean = (s: string): string => s.normalize("NFKC").replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, "").replace(/\s+/g, " ").trim();
/** A page without its comments and without its scripts, styles and templates (each from its opening tag to its closing
 *  one, or to the page's end), and its script elements apart (each whole, from its opening tag), with how many of them
 *  have a src: in time in proportion to the page's length. */
const apart = (html: string): { rest: string; scripts: string[]; withSrc: number } => {
  const open = /<!--|<(script|style|template)\b/gi, scripts: string[] = [];
  let rest = "", at = 0, withSrc = 0;
  for (;;) {
    open.lastIndex = at;
    const m = open.exec(html);
    if (m === null) return { rest: rest + html.slice(at), scripts, withSrc };
    rest += `${html.slice(at, m.index)} `;
    if (m[1] === undefined) { const end = html.indexOf("-->", m.index + 4); if (end < 0) return { rest, scripts, withSrc }; at = end + 3; continue; }
    const close = new RegExp(`</${m[1]}\\b`, "gi");
    close.lastIndex = open.lastIndex;
    const gt = close.exec(html) === null ? -1 : html.indexOf(">", close.lastIndex);
    if (m[1].toLowerCase() === "script") {
      const el = html.slice(m.index, gt < 0 ? html.length : gt + 1), tag = el.indexOf(">");
      scripts.push(el);
      if (tag > 0 && /\ssrc\s*=/i.test(el.slice(0, Math.min(tag, 4096)))) withSrc++;
    }
    if (gt < 0) return { rest, scripts, withSrc };
    at = gt + 1;
  }
};
/** Inline elements, which a browser draws with no space of their own ("<b>A</b>B" is one word on the screen). */
const INLINE = /^<\/?(?:a|abbr|b|bdi|bdo|cite|code|data|dfn|em|font|i|kbd|mark|q|s|samp|small|span|strike|strong|sub|sup|time|tt|u|var|wbr)\b/i;
/** The text between a piece's tags (glued across an inline tag, spaced across any other), the tags themselves (each
 *  from a "<" to the next ">") and the runs of text between two tags, in time in proportion to its length. */
const pieces = (h: string): { text: string; tags: string[]; runs: string[] } => {
  const text: string[] = [], tags: string[] = [], runs: string[] = [];
  for (let at = 0; ;) {
    const lt = h.indexOf("<", at), gt = lt < 0 ? -1 : h.indexOf(">", lt + 1);
    if (gt < 0) { text.push(h.slice(at)); runs.push(h.slice(at)); break; }
    const tag = h.slice(lt, gt + 1);
    text.push(h.slice(at, lt), INLINE.test(tag) ? "" : " "); runs.push(h.slice(at, lt)); tags.push(tag); at = gt + 1;
  }
  return { text: text.join(""), tags, runs };
};
const decimal = (s: string): number | null => {
  if (!/\d/.test(s) || !/[.%]/.test(s) || !DECIMAL.test(s)) return null;
  const v = Number(s.replace(/[,%\s]/g, ""));
  return Number.isFinite(v) ? v : null;
};
export interface PageRead {
  chars: number; login: Record<string, number>; password: boolean;
  /** Script elements outside comments, those with a src, forms, and whether the page has a noscript element. */
  scripts: number; scriptsSrc: number; forms: number; noscript: boolean;
  /** Quoted strings of a ticker's form: inside the script elements, and as a value in JSON elsewhere in the page. */
  quoted: { scripts: number; scriptsDistinct: number; json: number; jsonDistinct: number };
  /** How often each of WORDS stands in the visible text and inside the script elements. */
  words: { text: Record<string, number>; scripts: Record<string, number> };
  /** Tables, those with no row, and the rows of the one with the most. */
  tables: number; emptyTables: number; maxRows: number;
  /** Of the table whose one column has the most distinct cells of a ticker's form; null where no table has one. cells:
   *  the cells with a symbol in that column; symbols: the distinct ones in a row where another cell holds a digit;
   *  headerLike: the distinct others (no digit in the rest of their row); like: values of LIKE's form; others: the rest. */
  list: { rows: number; cells: number; symbols: string[]; headerLike: number; like: number; others: number; numeric: { columns: number; cells: number; sum: number } | null } | null;
  dates: string[];
}
interface Cell { head: boolean; text: string; sym: string | null }
/** A page's tables, in the order they open: each a list of rows of cells. One pass over the table, tr, td and th tags
 *  with the open tables on a stack, so a table inside a cell is read on its own and its outer table goes on after it;
 *  a tag is read to the first ">" before the next of those tags (an unclosed one holds no text). In time in proportion
 *  to the page's length: a nested table hands its cell NEST_MAX characters at most. */
const tablesOf = (h: string): Cell[][][] => {
  type Open = { at: number; rows: Cell[][]; row: Cell[] | null; cell: { head: boolean; parts: string[]; runs: string[] } | null; chars: number; texts: string[] };
  const marks = [...h.matchAll(/<(\/?)(table|tr|t[dh])\b/gi)], stack: Open[] = [], done: Cell[][][] = [];
  const endCell = (t: Open): void => {
    if (t.cell === null) return;
    const text = clean(t.cell.parts.join(" ")), sym = TICKER.test(text) ? text : t.cell.runs.find((r) => TICKER.test(r)) ?? null;
    (t.row ??= []).push({ head: t.cell.head, text, sym });
    if (t.chars <= NEST_MAX) { t.chars += text.length + 1; t.texts.push(text); }
    t.cell = null;
  };
  const endRow = (t: Open): void => { endCell(t); if (t.row !== null) { t.rows.push(t.row); t.row = null; } };
  const endTable = (): void => {
    const t = stack.pop();
    if (t === undefined) return;
    endRow(t);
    done[t.at] = t.rows;
    const into = stack[stack.length - 1]?.cell ?? null;
    if (into === null) return;
    if (t.chars <= NEST_MAX) { into.parts.push(...t.texts); into.runs.push(...t.texts); } else into.parts.push("[table]");
  };
  let opened = 0;
  marks.forEach((m, i) => {
    const from = m.index ?? 0, region = h.slice(from, marks[i + 1]?.index ?? h.length), gt = region.indexOf(">"), name = m[2].toLowerCase();
    let top: Open | undefined = stack[stack.length - 1];
    if (m[1] === "/") {
      if (name === "table") endTable();
      else if (top !== undefined) { if (name === "tr") endRow(top); else endCell(top); }
    } else if (name === "table") stack.push({ at: opened++, rows: [], row: null, cell: null, chars: 0, texts: [] });
    else if (top !== undefined) {
      if (name === "tr") { endRow(top); top.row = []; }
      else { endCell(top); top.row ??= []; top.cell = { head: name === "th" && top.rows.length === 0 && !/\sscope\s*=\s*["']?row\b/i.test(region.slice(0, gt < 0 ? 0 : Math.min(gt, 4096))), parts: [], runs: [] }; }
    }
    top = stack[stack.length - 1];
    if (gt < 0 || top === undefined || top.cell === null) return;
    const p = pieces(region.slice(gt + 1));
    top.cell.parts.push(decode(p.text));
    for (const r of p.runs) { const t = clean(decode(r)); if (t !== "") top.cell.runs.push(t); }
  });
  while (stack.length > 0) endTable();
  return done;
};
/** A page read as (2) says (for the log and the logic checks; of it the log prints counts, the probe's own words,
 *  symbols of a ticker's form and date tokens alone). */
export function readPage(html: string): PageRead {
  const split = apart(html), h = split.rest, whole = pieces(h);
  const extra: string[] = [], fieldDates: string[] = [];
  let password = false;
  // a tag's attributes: alt, title, placeholder and aria-label are words a reader is shown, a button's value is the
  // word on it, and a field named for a date may hold one; a tag over 4,096 characters is not read for them
  for (const tag of whole.tags) {
    if (tag.length > 4096 || !/^<[a-z]/i.test(tag)) continue;
    const input = /^<input\b/i.test(tag), type = input ? (/\stype\s*=\s*["']?([a-z-]+)/i.exec(tag)?.[1] ?? "text").toLowerCase() : "";
    if (type === "password") password = true;
    for (const a of tag.matchAll(/\s(alt|title|placeholder|aria-label|value)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const name = a[1].toLowerCase(), v = clean(decode(a[2] ?? a[3] ?? a[4] ?? ""));
      if (name !== "value") extra.push(v);
      else if (input && (type === "submit" || type === "button")) extra.push(v);
      else if (input && /date/i.test(tag.replace(a[0], " ")) && DATE.test(v)) fieldDates.push(v);
    }
  }
  const text = clean(`${decode(whole.text)} ${extra.filter((x) => x !== "").join(" ")}`);
  const login: Record<string, number> = {};
  for (const e of LOGIN) { const n = [...text.matchAll(e.re)].length; if (n > 0) login[e.w] = n; }
  const dates = [...new Set([...[...text.matchAll(DATE_NEAR)].map((m) => m[1]), ...fieldDates].filter((d) => DATE.test(d)))].slice(0, 3);
  // what tells a table drawn by script from one that is not there: counts alone. A quoted string of a ticker's form
  // inside a script element; and outside them one that stands as a value in JSON (in an attribute or in the text)
  const count = (t: string, re: RegExp): number => (t.match(re) ?? []).length;
  const wordsIn = (t: string): Record<string, number> => Object.fromEntries(WORDS.map((e) => [e.w, count(t, e.re)]));
  const inScripts = new Set<string>(), inJson = new Set<string>(), scriptWords: Record<string, number> = Object.fromEntries(WORDS.map((e) => [e.w, 0]));
  let quotedScripts = 0, quotedJson = 0;
  for (const el of split.scripts) {
    for (const m of el.matchAll(/(["'])([A-Z][A-Z0-9]{0,5}(?:\.[A-Z])?)\1/g)) { quotedScripts++; inScripts.add(m[2]); }
    for (const e of WORDS) scriptWords[e.w] += count(el, e.re);
  }
  for (const m of decode(h).matchAll(/(?<=[[,:{]\s{0,8})(["'])([A-Z][A-Z0-9]{0,5}(?:\.[A-Z])?)\1(?=\s{0,8}[,\]}:])/g)) { quotedJson++; inJson.add(m[2]); }
  const tables = tablesOf(h);
  let list: PageRead["list"] = null, most = 0;
  for (const rows of tables) {
    // the data cells by column, in one pass over the cells (a table of ragged rows costs no more than its cells): a
    // td, or a th that is no heading; `lone` where no other cell of the row holds a digit
    const cols: Array<Array<{ c: Cell; lone: boolean }>> = [];
    for (const r of rows) {
      const digits = r.filter((c) => /\d/.test(c.text)).length;
      r.forEach((c, k) => { if (!c.head) (cols[k] ??= []).push({ c, lone: digits - (/\d/.test(c.text) ? 1 : 0) === 0 }); });
    }
    let best = -1, distinct = 0;
    cols.forEach((col, k) => { const n = new Set(col.filter((v) => v.c.sym !== null).map((v) => v.c.sym)).size; if (n > distinct) { distinct = n; best = k; } });
    if (best < 0 || distinct <= most) continue;
    most = distinct;
    const col = cols[best], withSym = col.filter((v) => v.c.sym !== null), numeric: Array<{ cells: number; sum: number }> = [];
    cols.forEach((c, k) => {
      const vals = k === best ? [] : c.map((v) => decimal(v.c.text)).filter((v): v is number => v !== null);
      if (vals.length > 0 && vals.length * 2 >= withSym.length) numeric.push({ cells: vals.length, sum: vals.reduce((x, y) => x + y, 0) });
    });
    numeric.sort((x, y) => Math.abs(x.sum - 100) - Math.abs(y.sum - 100));
    const symbols = [...new Set(withSym.filter((v) => !v.lone).map((v) => v.c.sym as string))];
    list = {
      rows: rows.length, cells: withSym.length, symbols, headerLike: distinct - symbols.length,
      like: col.filter((v) => v.c.sym === null && LIKE.test(v.c.text)).length, others: col.filter((v) => v.c.sym === null && v.c.text !== "" && !LIKE.test(v.c.text)).length,
      numeric: numeric.length > 0 ? { columns: numeric.length, ...numeric[0] } : null,
    };
  }
  return {
    chars: [...text].length, login, password, scripts: split.scripts.length, scriptsSrc: split.withSrc, forms: count(h, /<form\b/gi), noscript: /<noscript\b/i.test(h),
    quoted: { scripts: quotedScripts, scriptsDistinct: inScripts.size, json: quotedJson, jsonDistinct: inJson.size }, words: { text: wordsIn(text), scripts: scriptWords },
    tables: tables.length, emptyTables: tables.filter((t) => t.length === 0).length, maxRows: tables.reduce((n, t) => Math.max(n, t.length), 0), list, dates,
  };
}
/** The cells of a ticker's form a page's list holds: its symbols and its header-like cells (distinct). */
export const members = (p: PageRead | null): number => (p === null || p.list === null ? 0 : p.list.symbols.length + p.list.headerLike);
/** Whether a page's list is SOX's (MEMBERS_MIN such cells or more), and whether it carries weights: a column of that
 *  many numbers or more that sums to about 100 (99 to 101), or to about 1 where the weights are fractions (0.99 to 1.01). */
export const isList = (p: PageRead | null): boolean => members(p) >= MEMBERS_MIN;
export const hasWeights = (p: PageRead | null): boolean => {
  const n = isList(p) ? p?.list?.numeric ?? null : null;
  return n !== null && n.cells >= MEMBERS_MIN && ((n.sum >= 99 && n.sum <= 101) || (n.sum >= 0.99 && n.sum <= 1.01));
};
/** A page asks for a login where it has a password field; it only names one where it holds a login word of LOGIN (a
 *  link in a menu does that), which says nothing of whether the list needs one. */
const asksLogin = (p: PageRead): boolean => p.password;
const namesLogin = (p: PageRead): boolean => Object.keys(p.login).length > 0;
/** Whether a page's scripts may draw the list: they, or the JSON elsewhere in the page, hold SCRIPT_TICKERS_MIN
 *  distinct quoted strings of a ticker's form or more, or the scripts hold "weight" or "constituent" SCRIPT_WORDS_MIN
 *  times or more. */
export const mayDraw = (p: PageRead): boolean => p.quoted.scriptsDistinct >= SCRIPT_TICKERS_MIN || p.quoted.jsonDistinct >= SCRIPT_TICKERS_MIN || (p.words.scripts.weight ?? 0) + (p.words.scripts.constituent ?? 0) >= SCRIPT_WORDS_MIN;

// ---- the log: say() prints the probe's own strings, numbers and yes or no; tickers() a symbol, dates() a date ----
type Safe = { readonly safe: string };
const SAID: ReadonlySet<string> = new Set([UA, HOST, ...FIXED.map((f) => f.url), ...Object.values(ROBOTS_SAYS), "html", "pdf", "json", "text", "other", "the same host", "another host", "NOT READ", "10 s", "its crawl-delay", "yes", "no", "unknown", "not known"]);
const tickers = (list: string[]): Safe => { const ok = list.filter((t) => TICKER.test(t)); return { safe: `${ok.slice(0, SYMBOLS_MAX).join(", ") || "none"}${ok.length > SYMBOLS_MAX ? `; not printed (over ${SYMBOLS_MAX}): ${ok.length - SYMBOLS_MAX}` : ""}` }; };
const dates = (list: string[]): Safe => ({ safe: list.filter((d) => DATE.test(d)).join(", ") || "none" });
const words = (r: Record<string, number>): Safe => ({ safe: Object.entries(r).filter(([w]) => LOGIN_WORDS.has(w)).map(([w, n]) => `${w} (${Math.round(n)})`).join(", ") || "none" });
/** The six words of WORDS, each with its count (a number alone is taken from the page). */
const counts = (r: Record<string, number>): Safe => ({ safe: WORDS.map((e) => `${e.w} (${Math.round(Number(r[e.w]) || 0)})`).join(", ") });
const places2 = (x: number): Safe => ({ safe: Number.isFinite(x) ? x.toFixed(2) : "–" });
type Say = (parts: TemplateStringsArray, ...vals: Array<string | number | boolean | Safe>) => void;
const sayer = (print: (line: string) => void): Say => (parts, ...vals) => {
  let s = parts[0];
  vals.forEach((v, k) => {
    s += typeof v === "number" ? (Number.isFinite(v) ? String(Math.round(v)) : "–") : typeof v === "boolean" ? (v ? "yes" : "no") : typeof v === "string" ? (SAID.has(v) ? v : "(withheld)") : v.safe;
    s += parts[k + 1];
  });
  print(s);
};

// ---- the run ----
type Got =
  | { kind: "budget" }
  | { kind: "none" }
  | { kind: "redirect"; status: number; target: boolean; sameHost: boolean; samePath: boolean; self: boolean }
  | { kind: "status"; status: number; retryAfter: string | null; again?: "wait" | "budget" }
  | { kind: "ok"; status: number; type: TypeClass; n: number; over: boolean; bytes: Uint8Array };
export interface Io {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  print: (line: string) => void;
  wait: (ms: number) => Promise<void>;
}
/** asked: the pages asked (3 at most); stop: why the reading stopped before the pages still to come (the list was read; a
 *  page answered 401, holds a password field or redirected, and no list was read on it), null where it did not. */
export interface GiwRun { made: number; robots: "file" | "none" | "disallow"; pages: Record<string, PageRead | null>; statuses: Record<string, number | null>; asked: number; stop: "list" | "401" | "password" | "redirect" | null; found: string | null; login: "yes" | "no" | "unknown"; weights: boolean; script: "yes" | "no" | "not known" }
const drop = async (r: Response): Promise<void> => { try { await r.body?.cancel(); } catch { /* already gone */ } };
const textOf = (b: Uint8Array, contentType: string): string => {
  const head = new TextDecoder("latin1").decode(b.subarray(0, 4096));
  const cs = (/charset\s*=\s*["']?([\w.:-]+)/i.exec(contentType)?.[1] ?? /<meta\b[^>]*charset\s*=\s*["']?([\w.:-]+)/i.exec(head)?.[1] ?? "utf-8").toLowerCase();
  try { return new TextDecoder(cs).decode(b); } catch { return new TextDecoder("utf-8").decode(b); }
};

/** The probe: asks FIXED as (1) says, reads as (2) and prints as (3); returns what it found (for the logic checks). */
export async function ixGiw(io: Io): Promise<GiwRun> {
  const run: GiwRun = { made: 0, robots: "disallow", pages: {}, statuses: {}, asked: 0, stop: null, found: null, login: "unknown", weights: false, script: "not known" };
  for (const f of FIXED) if (f.kind === "html") { run.pages[f.url] = null; run.statuses[f.url] = null; }
  const say = sayer(io.print), types = new Map<string, string>();
  let before = false;

  const once = async (f: Fixed): Promise<Got> => {
    if (!FIXED.includes(f) || run.made >= BUDGET) return { kind: "budget" };
    run.made++;
    let r: Response;
    try { r = await io.fetch(f.url, { method: "GET", redirect: "manual", headers: { ...(f.kind === "robots" ? ROBOTS_HEADERS : PAGE_HEADERS) }, signal: AbortSignal.timeout(TIMEOUT_MS) }); } catch { return { kind: "none" }; }
    try {
      if (r.type === "opaqueredirect" || (r.status >= 300 && r.status < 400)) { const to = whereTo(r.headers.get("location"), f); await drop(r); return { kind: "redirect", status: r.status, ...to }; }
      if (f.kind === "robots" ? robotsFate(r.status) !== "file" : r.status !== 200) { const retryAfter = r.headers.get("retry-after"); await drop(r); return { kind: "status", status: r.status, retryAfter }; }
      const contentType = r.headers.get("content-type");
      types.set(f.url, contentType ?? "");
      return { kind: "ok", status: r.status, type: typeOf(contentType), ...(await capped(r, f.kind === "robots" ? ROBOTS_CAP : PAGE_CAP)) };
    } catch { return { kind: "none" }; }
  };
  /** Whether one request more for the address at k leaves a place for every address of FIXED after it. */
  const kept = (k: number): boolean => run.made + 1 + (FIXED.length - 1 - k) <= BUDGET;
  /** One address of FIXED, `gap` ms after the last request (all are on one host); a 429 asked once more as (1) says. */
  const ask = async (k: number, gap: number): Promise<Got> => {
    const f = FIXED[k];
    if (before) await io.wait(gap);
    before = true;
    const g = await once(f);
    if (g.kind !== "status" || g.status !== 429) return g;
    const ra = g.retryAfter === null ? null : g.retryAfter.trim();
    if (ra !== null && !(/^\d{1,9}$/.test(ra) && Number(ra) <= RETRY_MS / 1000)) return { ...g, again: "wait" };
    if (!kept(k)) return { ...g, again: "budget" };
    const wait = Math.max(RETRY_MS, gap);
    say`GET ${f.url}: 429. Asked once more after ${wait === RETRY_MS ? "10 s" : "its crawl-delay"}.`;
    await io.wait(wait);
    return once(f);
  };
  /** The answer's part of a GET line, for anything but an answer that was read. */
  const answered = (f: Fixed, g: Got, end: string): void => {
    if (g.kind === "budget") say`${f.url}: not asked (the budget of 5 requests is spent). ${end}`;
    else if (g.kind === "none") say`GET ${f.url}: no answer (an error of the network or no answer within 30 s). ${end}`;
    else if (g.kind === "redirect") {
      if (!g.target) say`GET ${f.url}: ${g.status}, redirected: yes (not followed), with no target address. ${end}`;
      else say`GET ${f.url}: ${g.status}, redirected: yes (not followed), to ${g.sameHost ? "the same host" : "another host"}. ${end}`;
    } else if (g.kind === "status") {
      if (g.again === "wait") say`GET ${f.url}: 429. Not asked again: the site asks for a wait given as a date or longer than 10 s. ${end}`;
      else if (g.again === "budget") say`GET ${f.url}: 429. Not asked again: the budget of 5 has no place left (one is kept for every address still to come). ${end}`;
      else say`GET ${f.url}: ${g.status}. ${end}`;
    } else if (g.over) say`GET ${f.url}: ${g.status}, ${g.type}, over ${f.kind === "robots" ? ROBOTS_CAP : PAGE_CAP} bytes (more than this probe reads). ${end}`;
    else say`GET ${f.url}: ${g.status}, ${g.type}, ${g.n} bytes. ${end}: html was expected`;
  };

  try {
    say`== ix_giw (IDX-0f, 30 Nov 2026): SOX's members from Nasdaq's index site, Global Index Watch (indexes.nasdaqomx.com)`;
    say`Released by the owner on 24 Nov 2026: Global Index Watch may be read for SOX's members for personal use, at most 3 page reads; where the list needs a login or is not there the reading stops, and no account is created.`;
    say`The probe stops at a login: after a page that answers 401, or holds a password field, or redirects, and on which no list was read, no further page is asked. A page on which the list (28 or more symbols) is read also ends the reading: the other pages are not asked. A login word alone (a link named "Log in") does not stop the reading.`;
    say`Its robots.txt first, read by RFC 9309 §2.3.1 (a 4xx other than 429: no file, every path allowed; a 5xx or no answer: complete disallow) and, stricter than the RFC, a 429 as complete disallow too, for every reader and for each product of the User-Agent; then only the pages it allows (no release despite robots.txt), 3 s apart, or its Crawl-delay where that is longer. No redirect is followed, no cookie is sent, no form is submitted, no link is read and no export or download address is built; no other address is asked.`;
    say`At most 5 requests: an address that answered 429, or a robots.txt that redirected to itself, is asked once more, after 10 s, while the budget keeps a place for every address still to come. So 3 pages at most are read; a page that answered 429 and is asked once more is asked twice.`;
    say`Printed: these addresses, status numbers, the type (html, pdf, json, text or other), counts of bytes and characters, yes or no, counts, the login words and the six words for the list of the probe's own lists, symbols of a ticker's form (40 a page at most, one dot at most), a sum to two places and date tokens of digits and separators. Nothing else of an answer: of a script or of JSON in a page, counts alone.`;
    say`User-Agent: ${UA}`;
    say``;
    say`== ${HOST}`;
    const rf = FIXED[0];
    let rg = await ask(0, GAP_MS);
    for (let hop = 1; rg.kind === "redirect" && rg.self && hop <= REDIRECTS_MAX && kept(0); hop++) {
      say`GET ${rf.url}: ${rg.status}, redirected to this same address (https, this host, the path /robots.txt, no query): asked again after 10 s, redirect ${hop} of at most 5 followed`;
      rg = await ask(0, RETRY_MS);
    }
    let allows: ((path: string) => boolean) | null = null, delay = 0;
    if (rg.kind === "ok" && !rg.over && rg.type === "text") {
      const txt = new TextDecoder("utf-8").decode(rg.bytes);
      if (/^\s*<|<html[\s>]|<!doctype/i.test(txt.slice(0, 2048))) say`GET ${rf.url}: ${rg.status}, text, ${rg.n} bytes. robots.txt read: no (an HTML page in its place): complete disallow`;
      else {
        const groups = TOKENS.map((t) => robotsRules(txt, t));
        allows = (path) => groups.every((g) => robotsAllows(g.rules, path));
        delay = Math.max(0, ...groups.map((g) => g.delay ?? 0));
        run.robots = "file";
        say`GET ${rf.url}: ${rg.status}, text, ${rg.n} bytes. robots.txt read: yes; a group for every reader: ${groups[0].own}; a group for a product its User-Agent names: ${groups.slice(1).some((g) => g.own)}; a crawl-delay over 3 s: ${delay > 3}`;
      }
    } else if (rg.kind === "ok" && !rg.over) say`GET ${rf.url}: ${rg.status}, ${rg.type}, ${rg.n} bytes. robots.txt read: no (it is not text): complete disallow`;
    else if (rg.kind === "status" && robotsFate(rg.status) === "none") { allows = () => true; run.robots = "none"; say`GET ${rf.url}: ${rg.status}. ${ROBOTS_SAYS.none}`; }
    else answered(rf, rg, robotsEnd(rg));
    const slow = delay > CRAWL_MAX_S, gap = Math.max(GAP_MS, Math.round(delay * 1000));
    const go = FIXED.map((_f, k) => k).slice(1).filter((k) => {
      const f = FIXED[k];
      if (allows === null) { say`  ${f.url}: not asked (this host's robots.txt was not read)`; return false; }
      if (run.robots === "none") { say`  ${f.url}: no robots.txt, so every path is allowed: yes`; return true; }
      if (slow) { say`  ${f.url}: not asked (robots.txt asks for more than 30 s between requests)`; return false; }
      if (!allows(f.path)) { say`  ${f.url}: not asked (robots.txt disallows it)`; return false; }
      say`  ${f.url}: robots.txt allows it: yes`;
      return true;
    });
    for (const k of go) {
      const f = FIXED[k];
      if (run.stop === "list") { say`  ${f.url}: not asked (the list was read on a page before it, which ends the reading)`; continue; }
      if (run.stop !== null) { say`  ${f.url}: not asked (the reading stopped on a page before it, as the summary says)`; continue; }
      const g = await ask(k, gap);
      if (g.kind !== "budget") run.asked++;
      run.statuses[f.url] = g.kind === "ok" || g.kind === "status" || g.kind === "redirect" ? g.status : null;
      if (g.kind !== "ok" || g.over || g.type !== "html") {
        answered(f, g, "NOT READ");
        // the owner's "stop": a redirect (not followed, so what it leads to is not read) and a 401 end the reading
        if (g.kind === "redirect") run.stop = "redirect"; else if (g.kind === "status" && g.status === 401) run.stop = "401";
        continue;
      }
      const p = readPage(textOf(g.bytes, types.get(f.url) ?? ""));
      run.pages[f.url] = p;
      say`GET ${f.url}: 200, html, ${g.n} bytes, ${p.chars} characters of visible text; redirected: no`;
      say`  login words of the probe's list in the visible text: ${words(p.login)}; a password field: ${p.password}`;
      say`  script elements: ${p.scripts}; with a src (counted, no address printed): ${p.scriptsSrc}; forms: ${p.forms}; a noscript element: ${p.noscript}`;
      say`  quoted strings of a ticker's form (counted, never printed): inside scripts: ${p.quoted.scripts}, distinct: ${p.quoted.scriptsDistinct}; in JSON elsewhere in the page: ${p.quoted.json}, distinct: ${p.quoted.jsonDistinct}`;
      say`  the probe's words for the list in the visible text: ${counts(p.words.text)}`;
      say`  the probe's words for the list inside scripts: ${counts(p.words.scripts)}`;
      say`  tables: ${p.tables}; with no row: ${p.emptyTables}; rows of the largest table (whether or not it holds a ticker): ${p.maxRows}`;
      if (p.list === null) say`  a table with a cell of a ticker's form: no`;
      else {
        say`  the table whose one column has the most distinct cells of a ticker's form: ${p.list.rows} rows; in that column: ${p.list.cells} such cells, other values: ${p.list.others}`;
        say`  symbols of a ticker's form (${p.list.symbols.length}): ${tickers(p.list.symbols)}`;
        say`  counted, not printed: header-like (a cell of a ticker's form in a row whose other cells hold no number): ${p.list.headerLike}; of a ticker's letters but longer or with a second dot: ${p.list.like}`;
        if (p.list.numeric === null) say`  a column of numbers with a decimal point or %: no`;
        else say`  a column of numbers with a decimal point or %: yes (${p.list.numeric.columns}); the one that sums nearest 100: ${p.list.numeric.cells} numeric cells, sum ${places2(p.list.numeric.sum)}`;
      }
      if (p.dates.length > 0) say`  a date-shaped token near "as of", "trade date" or "date", or in a field named for a date: yes: ${dates(p.dates)}`;
      else say`  a date-shaped token near "as of", "trade date" or "date", or in a field named for a date: no`;
      if (isList(p)) run.stop = "list"; else if (asksLogin(p)) run.stop = "password";
    }
    // the summary: the first page that carries the list with weights, else the first that carries the list (one at
    // most, since a page with the list ends the reading)
    const urls = FIXED.slice(1).map((f) => f.url), read = urls.filter((u) => run.pages[u] !== null);
    run.found = urls.find((u) => hasWeights(run.pages[u])) ?? urls.find((u) => isList(run.pages[u])) ?? null;
    run.weights = run.found !== null && hasWeights(run.pages[run.found]);
    const most = read.reduce((n, u) => Math.max(n, members(run.pages[u])), 0);
    const naming = read.filter((u) => { const p = run.pages[u]; return p !== null && namesLogin(p); }).length;
    const drawing = read.filter((u) => { const p = run.pages[u]; return p !== null && mayDraw(p); }).length;
    run.login = run.found !== null ? "no" : run.stop === "password" || run.stop === "401" ? "yes" : run.stop === null && naming === 0 && read.length === PAGES ? "no" : "unknown";
    run.script = run.found !== null ? "no" : read.length === 0 ? "not known" : drawing > 0 ? "yes" : "no";
    say``;
    say`== Summary`;
    if (go.length === 0) say`pages asked: ${run.asked} of 3; no page could be asked (robots.txt, above)`;
    else if (run.stop === "list") say`pages asked: ${run.asked} of 3; the reading stopped at the page that carries the list: a page on which the list is read ends the reading, and the pages after it are not asked`;
    else if (run.stop === "password") say`pages asked: ${run.asked} of 3; the reading stopped at a login: the last page asked holds a password field, and no list was read on it; no further page is asked`;
    else if (run.stop === "401") say`pages asked: ${run.asked} of 3; the reading stopped at a login: the last page asked answered 401; no further page is asked`;
    else if (run.stop === "redirect") say`pages asked: ${run.asked} of 3; the reading stopped as at a login: the last page asked redirected (not followed, so what it leads to is not read); no further page is asked`;
    else say`pages asked: ${run.asked} of 3; the reading did not stop early: none of them carries the list, answered 401, holds a password field or redirected (pages robots.txt holds: ${PAGES - go.length})`;
    const fp = run.found === null ? null : run.pages[run.found] ?? null;
    if (run.found !== null) say`SOX's list found (28 or more symbols of a ticker's form in one column of one table): yes, on ${run.found}: ${members(fp)} symbols (header-like among them, counted and not printed: ${fp?.list?.headerLike ?? 0})`;
    else say`SOX's list found (28 or more symbols of a ticker's form in one column of one table): no (pages read: ${read.length} of 3; the most symbols on one: ${most})`;
    if (run.found !== null) say`behind a login: ${run.login} (the list was read without one)`;
    else if (run.stop === "password") say`behind a login: ${run.login} (no list was read, and the last page asked has a password field)`;
    else if (run.stop === "401") say`behind a login: ${run.login} (no list was read, and the last page asked answered 401)`;
    else if (run.stop === "redirect") say`behind a login: ${run.login} (no list was read, and the last page asked redirected: a redirect is not followed, so whether it leads to a login is not read)`;
    else if (run.login === "no") say`behind a login: ${run.login} (the three pages were read, and none holds a login word or a password field: the list is not on these pages)`;
    else if (naming > 0) say`behind a login: ${run.login} (no list was read; ${naming} of the ${read.length} pages read link to or name a login, and none asks for one: no password field, and no page answered 401; pages not read: ${PAGES - read.length})`;
    else say`behind a login: ${run.login} (no list was read, and ${PAGES - read.length} of the 3 pages were not read: a page not asked, not answered or refused says nothing of a login)`;
    const n = fp?.list?.numeric ?? null;
    if (run.weights && n !== null) say`weights: yes (a column of ${n.cells} numbers that sums to ${places2(n.sum)})`;
    else say`weights: no (no list was read with a column of 28 or more numbers that sums to about 100, or to about 1)`;
    if (run.found !== null) say`the list may be drawn by script: ${run.script} (it was read in a table)`;
    else if (read.length === 0) say`the list may be drawn by script: ${run.script} (no list was read, and no page was read)`;
    else say`the list may be drawn by script: ${run.script} (no list was read; pages read whose scripts, or whose JSON, hold 28 or more distinct quoted strings of a ticker's form, or whose scripts hold "weight" or "constituent" 1 time or more: ${drawing} of ${read.length})`;
  } catch {
    say`the probe stopped on an error of its own (its message is not printed)`;
  }
  say`requests made: ${run.made} of ${BUDGET}`;
  return run;
}

/** The console's own writer, taken when the file loads. */
const writeLine: (line: string) => void = console.log.bind(console);
const defaultIo = (): Io => ({
  fetch: (url, init) => globalThis.fetch(url, init),
  print: (line) => { writeLine(line); },
  wait: (ms) => new Promise<void>((done) => { setTimeout(done, ms); }),
});
/** Run as the program (deno run probes/ix_giw.ts, or tsx), never when a file loads it (the logic checks). */
const asProgram = (): boolean => {
  const main = (import.meta as ImportMeta & { main?: boolean }).main;
  if (typeof main === "boolean") return main;
  const arg = (globalThis as { process?: { argv?: string[] } }).process?.argv?.[1];
  return typeof arg === "string" && arg !== "" && decodeURIComponent(import.meta.url).endsWith(`/${arg.replace(/\\/g, "/").replace(/^(?:\.\/)+/, "").replace(/^\/+/, "")}`);
};
if (asProgram()) await ixGiw(defaultIo());
