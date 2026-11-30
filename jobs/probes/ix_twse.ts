// TAIEX's stand-in list from TWSE's open API (IDX-0f, 30 Nov 2026). A probe for the source-probe workflow (probe =
// ix_twse, runtime = deno), whose log is public. Released by the owner on 24 Nov 2026, about 14:00 UTC ("Go ahead on
// the search evidence"; owner-decisions, "SOX and TAIEX sources after the probes"): TWSE's listed-companies data may be
// read from its open API (openapi.twse.com.tw), credited and marked STAND-IN, although the licence page (data.gov.tw)
// could not be read and swagger.json names no licence (ix_terms' run 45402587747). Before a TAIEX page is built
// (IDX-4), it asks whether the listed-companies dataset is where third-party code says it is, what its rows carry, and
// whether Yahoo prices its codes as <code>.TW.
//
// (1) The requests to TWSE: openapi.twse.com.tw's robots.txt first, read by ix_terms' rules (RFC 9309 §2.3.1: a 2xx is
//     the file, read when it is text and not an HTML page; a 3xx is followed only to this same address, at most 5
//     times, each while the budget keeps a place for every address still to come; a 4xx but 429 means no file, so
//     every path is allowed; a 429, a 5xx, no answer and an unreadable file mean complete disallow), for every reader
//     ("*") and for each product the Monitor's User-Agent names, which the probe sends. No release despite robots.txt
//     exists for this probe. Then, where allowed, /v1/swagger.json, and then the dataset /v1/opendata/t187ap03_L, but
//     only when swagger.json's paths hold exactly the key DATASET_KEY (the dataset's path below the /v1 the
//     description is served under) and the description gives no other base than /v1: else the log says "not in
//     swagger" with the count of path keys that contain "t187ap03", and the dataset is not asked. 3 s apart, or the
//     Crawl-delay where it is longer (one over 30 s holds both). Every request is a GET with redirect "manual": no
//     redirect is followed and no address is built. At most 4 requests to TWSE (BUDGET): an address that answered 429
//     is asked once more after 10 s, where the site asks for no longer wait, and a robots.txt that redirected to
//     itself is asked again after 10 s, each only while the budget keeps a place for every address still to come.
// (2) The requests to Yahoo Finance (unofficial), only when the dataset was read and holds a four-digit code: through
//     the repository's probe helpers alone (lib.ts' yahooSession; yahoo_lib.ts' quotes, yget and sparkOf), at their
//     own pace, which is not this probe's 3 s and which the orchestrator accepted on 30 Nov 2026 (the helpers are not
//     changed for a probe): 0.8 s between the session's two requests, no wait after the crumb's request, 1.2 s
//     after the quote's and after the spark's, and a 429 asked again once 5 s after that: the session (2 requests),
//     one quote of the first QUOTE_N four-digit codes, each as <code>.TW, and one 5-year daily spark of the first
//     SPARK_N of them. At
//     most 5 requests (YAHOO_BUDGET): while the helpers run, fetch is this probe's own gate, which lets through only
//     those four addresses, each with redirect "manual", in the order cookie, crumb, quote, spark, the cookie's and
//     the crumb's once and the quote's and the spark's a second time only after a 429, counts the 429s and makes no
//     request once 5 are made (so a second 429's retry may go unasked). No redirect is followed, whatever its target.
//     The helpers would follow one themselves (lib.ts' look() reads Location and asks again), and a target that is one
//     of the four addresses would pass a gate that only knew addresses (the check of 30 Nov 2026 found exactly that),
//     so the gate counts every answer of 3xx (with a Location or without) and then refuses every request, to any
//     address, until this probe begins its next step (the session, the quote, the spark); and an address a redirect
//     named is not asked afterwards in the run, since from outside that request could not be told from the redirect
//     followed (a quote that redirects to the spark's address leaves the spark unasked). The address a Location names
//     is compared without its fragment, which no request sends (the re-check of 30 Nov 2026, F2: the spark's address
//     with "#x" after it is the spark's address), and without a user and password before its host (round 3 of that
//     day, S6: the spark's address with "u:p@" before its host is the spark's address). The gate reads Location for that alone; the log gives counts.
//     The helpers print an address, a content type and the first characters of an answer that is
//     not JSON; the console is silent while they run, so none of that reaches the log. The session's cookie and crumb
//     are never printed.
// (3) The reading. swagger.json: the count of its path keys, the keys that are plain paths (plainPath(): of PATH_KEY's
//     form, with no "//" and no ".." segment, so that none reads as an address, //host/path, or climbs; the others are
//     counted; PATHS_MAX are printed at most, and a key over 60 characters is one of the others), whether
//     DATASET_KEY is one, and whether its base is /v1. The dataset: whether it is a JSON list, its
//     rows (the first ROWS_MAX are read), the first row's key names (KEY_NAME: letters, digits, CJK and underscores, 40 characters at most; the
//     others are counted; the first KEYS_MAX keys are read), for each key how many rows have a non-empty value, the
//     company code's key (one of
//     CODE_NAMES, else the key whose values are four digits in the most rows, each value once) and how many rows'
//     codes are four digits, of another shape or empty, the distinct values, with their counts, of every key whose
//     values are all one or two digits (industry codes), and the least and the greatest value of every key whose
//     values are all 7 or 8 digits and each a date (ROC or Gregorian). No company's name is printed. Yahoo: whether the
//     quote answered, how many symbols it returned, how many carry a price and how many a market cap; whether the
//     spark answered and how many symbols have CLOSES_MIN closes or more; the 429s, the answers of 3xx, the
//     redirects followed (a request sent next to the address one named: none, by (2)) and the requests not made.
// (4) The log: the addresses of FIXED, status numbers, the type as html, pdf, json, text or other, bytes, yes or no,
//     counts, and the values (3) names, each printed only in its own form (a path key through pathKeys(), a key name
//     through keyName(), digits through digits()). Every line goes through say(), which prints a string only when it
//     is one of the probe's own and writes "(withheld)" for any other. Never a title, a sentence, a header's value, a
//     cookie, a crumb, a server's date, a company's name, an address from an answer, or an error's message.
import { capped, REDIRECTS_MAX, robotsAllows, robotsEnd, robotsFate, robotsRules, ROBOTS_SAYS, typeOf, whereTo, type Fixed, type TypeClass } from "./ix_terms.ts";
import { yahooSession } from "./lib.ts";
import { num, quotes, sparkOf, yget } from "./yahoo_lib.ts";

const F = (url: string, kind: "robots" | "json"): Fixed => { const u = new URL(url); return { url, host: u.host, path: u.pathname, kind }; };
/** Every address this probe asks of TWSE, in its order, and nothing else. */
export const FIXED: readonly Fixed[] = [
  F("https://openapi.twse.com.tw/robots.txt", "robots"),
  F("https://openapi.twse.com.tw/v1/swagger.json", "json"),
  F("https://openapi.twse.com.tw/v1/opendata/t187ap03_L", "json"),
];
/** The most requests one run makes to TWSE: the three, and one more. */
export const BUDGET = 4;
/** The most requests one run makes to Yahoo: the session's two, the quote, the spark, and one more. */
export const YAHOO_BUDGET = 5;
const GAP_MS = 3_000, RETRY_MS = 10_000, CRAWL_MAX_S = 30, TIMEOUT_MS = 30_000, ROBOTS_CAP = 512 * 1024, JSON_CAP = 16 * 1024 * 1024;
const HOST = FIXED[0].host, SWAGGER = FIXED[1], DATASET = FIXED[2];
/** The Monitor's User-Agent: BROWSER_UA in supabase/functions/_shared/http.ts, which fetchText sends (the logic checks
 *  hold the two equal, and the probe helpers' own to both). */
export const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const JSON_HEADERS: Readonly<Record<string, string>> = { "user-agent": UA, accept: "application/json,*/*;q=0.1" };
const ROBOTS_HEADERS: Readonly<Record<string, string>> = { "user-agent": UA, accept: "text/plain,*/*;q=0.1" };
/** The groups of robots.txt a path must pass: the one for every reader, and one for each product the User-Agent names. */
const TOKENS: readonly string[] = ["*", ...new Set([...UA.matchAll(/([A-Za-z][A-Za-z_-]*)\/\d/g)].map((m) => m[1].toLowerCase()))];
/** The dataset's key in swagger.json's paths: its path below the /v1 that the description is served under. */
export const DATASET_KEY = "/opendata/t187ap03_L";
const BASE = DATASET.path.slice(0, DATASET.path.length - DATASET_KEY.length);
/** A path key's form: a plain path of 60 characters at most. The most of them the log prints (the log is public). */
export const PATH_KEY = /^\/[A-Za-z0-9_/.-]{1,59}$/;
export const PATHS_MAX = 200;
/** A path key the log prints: of PATH_KEY's form, with no "//" (a key that begins so reads as an address, //host/path)
 *  and no ".." segment. Any other key is counted, not printed. */
export const plainPath = (k: string): boolean => PATH_KEY.test(k) && !k.includes("//") && !k.split("/").includes("..");
/** A key name the log prints: letters, digits, CJK and underscores, 40 characters at most. The most keys it reads. */
export const KEY_NAME = /^[\p{L}\p{N}_]{1,40}$/u;
export const KEYS_MAX = 40;
/** The most rows of the dataset it reads (TWSE lists about a thousand companies); the rows after them are counted. */
export const ROWS_MAX = 20000;
/** The names a company code's key may have (TWSE's own, in Chinese, first). */
export const CODE_NAMES: readonly string[] = ["公司代號", "公司代号", "Code", "CompanyCode", "SecuritiesCompanyCode"];
/** How many codes the quote asks, how many the spark, and the closes a symbol needs (one more than the 63 daily
 *  changes the Monitor's σ takes). */
export const QUOTE_N = 100, SPARK_N = 20, CLOSES_MIN = 64;
const Y_COOKIE = "https://fc.yahoo.com", Y_CRUMB = "https://query2.finance.yahoo.com/v1/test/getcrumb";
const Y_QUOTE = "https://query2.finance.yahoo.com/v7/finance/quote?symbols=", Y_SPARK = "https://query1.finance.yahoo.com/v8/finance/spark?symbols=";

const obj = (v: unknown): Record<string, unknown> | null => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
export interface SwaggerRead { json: boolean; paths: number | null; printable: string[]; others: number; has: boolean; like: number; base: "yes" | "no" | "not given" }
/** swagger.json read as (3) says (for the log and the logic checks). */
export function readSwagger(text: string): SwaggerRead {
  const out: SwaggerRead = { json: false, paths: null, printable: [], others: 0, has: false, like: 0, base: "not given" };
  let j: unknown;
  try { j = JSON.parse(text); out.json = true; } catch { return out; }
  const spec = obj(j), paths = obj(spec?.paths);
  if (spec === null || paths === null) return out;
  const keys = Object.keys(paths);
  out.paths = keys.length;
  out.printable = keys.filter(plainPath);
  out.others = keys.length - out.printable.length;
  out.has = Object.prototype.hasOwnProperty.call(paths, DATASET_KEY);
  out.like = keys.filter((k) => k.includes("t187ap03")).length;
  // the base the paths stand under: Swagger 2's basePath, or OpenAPI 3's servers (each read as an address of this host)
  const bases: boolean[] = [];
  if (typeof spec.basePath === "string") bases.push(spec.basePath.replace(/\/+$/, "") === BASE);
  for (const s of Array.isArray(spec.servers) ? spec.servers : []) {
    const url = obj(s)?.url;
    if (typeof url !== "string") continue;
    try { const u = new URL(url, SWAGGER.url); bases.push(u.host === HOST && u.pathname.replace(/\/+$/, "") === BASE); } catch { bases.push(false); }
  }
  out.base = bases.length === 0 ? "not given" : bases.some((b) => b) ? "yes" : "no";
  return out;
}
const dateOf = (v: string): number | null => {
  const y = v.length === 8 ? Number(v.slice(0, 4)) : Number(v.slice(0, 3)) + 1911, m = Number(v.slice(-4, -2)), d = Number(v.slice(-2));
  return y >= 1800 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? y * 10000 + m * 100 + d : null;
};
export interface DatasetRead {
  /** rows: all the list holds; objects: those of the first ROWS_MAX that are objects, which the rest is read of; unread: the rows after them. */
  json: boolean; list: boolean; rows: number; objects: number; unread: number;
  /** The first row's keys, in its order (KEYS_MAX at most): the name where it has a printable form, and the rows that carry a value. */
  keys: Array<{ name: string | null; filled: number }>; unprintable: number; beyond: number;
  code: { key: number; by: "name" | "values"; four: number; other: number; empty: number } | null;
  small: Array<{ key: number; values: Array<[string, number]> }>;
  dates: Array<{ key: number; min: string; max: string }>; digitsOnly: number;
  /** The distinct four-digit codes, in the rows' order (never printed: Yahoo is asked for the first of them). */
  codes: string[];
}
/** The dataset read as (3) says (for the log and the logic checks). */
export function readDataset(text: string): DatasetRead {
  const out: DatasetRead = { json: false, list: false, rows: 0, objects: 0, unread: 0, keys: [], unprintable: 0, beyond: 0, code: null, small: [], dates: [], digitsOnly: 0, codes: [] };
  let j: unknown;
  try { j = JSON.parse(text); out.json = true; } catch { return out; }
  if (!Array.isArray(j)) return out;
  out.list = true; out.rows = j.length;
  const rows = j.slice(0, ROWS_MAX).map(obj).filter((r): r is Record<string, unknown> => r !== null), all = Object.keys(obj(j[0]) ?? {}), names = all.slice(0, KEYS_MAX);
  out.objects = rows.length; out.unread = Math.max(0, j.length - ROWS_MAX); out.beyond = all.length - names.length;
  const val = (r: Record<string, unknown>, k: string): string => { const v = Object.prototype.hasOwnProperty.call(r, k) ? r[k] : ""; return typeof v === "string" ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : ""; };
  const columns = names.map((k) => rows.map((r) => val(r, k)));
  out.keys = names.map((k, i) => ({ name: KEY_NAME.test(k) ? k : null, filled: columns[i].filter((v) => v !== "").length }));
  out.unprintable = out.keys.filter((k) => k.name === null).length;
  // the company code's key: by its name, else the key whose values are four digits in the most rows (half of them or
  // more), each value once
  let at = names.findIndex((k) => CODE_NAMES.includes(k)), by: "name" | "values" = "name";
  if (at < 0) {
    by = "values";
    let most = 0;
    columns.forEach((c, i) => { const full = c.filter((v) => v !== ""), four = c.filter((v) => /^\d{4}$/.test(v)).length; if (four > most && four * 2 >= rows.length && new Set(full).size === full.length) { most = four; at = i; } });
  }
  if (at >= 0) {
    const c = columns[at], four = c.filter((v) => /^\d{4}$/.test(v));
    out.code = { key: at + 1, by, four: four.length, other: c.filter((v) => v !== "" && !/^\d{4}$/.test(v)).length, empty: c.filter((v) => v === "").length };
    out.codes = [...new Set(four)];
  }
  columns.forEach((c, i) => {
    const full = c.filter((v) => v !== "");
    if (full.length === 0 || i === at) return;
    if (full.every((v) => /^\d{1,2}$/.test(v))) {
      const n = new Map<string, number>();
      for (const v of full) n.set(v, (n.get(v) ?? 0) + 1);
      out.small.push({ key: i + 1, values: [...n].sort((a, b) => Number(a[0]) - Number(b[0]) || a[0].localeCompare(b[0])) });
    } else if (full.every((v) => /^\d{7,8}$/.test(v))) {
      const ds = full.map((v) => ({ v, d: dateOf(v) }));
      if (ds.some((x) => x.d === null)) { out.digitsOnly++; return; }
      ds.sort((a, b) => (a.d as number) - (b.d as number));
      out.dates.push({ key: i + 1, min: ds[0].v, max: ds[ds.length - 1].v });
    }
  });
  return out;
}

// ---- the log: say() prints the probe's own strings, numbers and yes or no; the values of (3) each in its own form ----
type Safe = { readonly safe: string };
const SAID: ReadonlySet<string> = new Set([UA, HOST, ...FIXED.map((f) => f.url), ...Object.values(ROBOTS_SAYS), DATASET_KEY, BASE, "html", "pdf", "json", "text", "other", "the same host", "another host", "NOT READ", "10 s", "its crawl-delay", "yes", "no", "not given", "its name", "its values"]);
const pathKeys = (list: string[]): Safe => ({ safe: list.filter(plainPath).join(", ") || "none" });
const keyName = (k: { name: string | null }, i: number): string => `${i + 1} ${k.name !== null && KEY_NAME.test(k.name) ? k.name : "(not printed)"}`;
const digits = (v: string, form: RegExp): string => (form.test(v) ? v : "(withheld)");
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
export interface YahooRead {
  /** made: requests sent; busy: answers of 429; moved: answers of 3xx; followed: requests sent next to the address the answer before named (none, by the gate's rules);
   *  refused: requests not made while a redirect stood; named: not made to an address a redirect had named; unasked: not made because the budget was spent;
   *  elsewhere: not made for another reason (another address, or out of the gate's order). */
  made: number; busy: number; moved: number; followed: number; refused: number; named: number; unasked: number; elsewhere: number; session: boolean;
  quote: { answered: boolean; returned: number; priced: number; capped: number } | null; spark: { answered: boolean; returned: number; enough: number } | null; sparkHeld: boolean;
}
export interface TwseRun { made: number; robots: "file" | "none" | "disallow"; swagger: SwaggerRead | null; dataset: DatasetRead | null; yahoo: YahooRead | null }
const drop = async (r: Response): Promise<void> => { try { await r.body?.cancel(); } catch { /* already gone */ } };

/** Yahoo, as (2) says: the helpers' requests through this probe's gate, their lines kept from the log. */
async function yahoo(io: Io, codes: string[]): Promise<YahooRead> {
  const y: YahooRead = { made: 0, busy: 0, moved: 0, followed: 0, refused: 0, named: 0, unasked: 0, elsewhere: 0, session: false, quote: null, spark: null, sparkHeld: false };
  const symbols = codes.filter((c) => /^\d{4}$/.test(c)).slice(0, QUOTE_N).map((c) => `${c}.TW`), first = symbols.slice(0, SPARK_N);
  const quoteHead = `${Y_QUOTE}${encodeURIComponent(symbols.join(","))}&crumb=`, sparkUrl = `${Y_SPARK}${encodeURIComponent(first.join(","))}&range=5y&interval=1d`;
  type Kind = "cookie" | "crumb" | "quote" | "spark";
  const ORDER: readonly Kind[] = ["cookie", "crumb", "quote", "spark"];
  const kindOf = (u: string): Kind | null => (u === Y_COOKIE ? "cookie" : u === Y_CRUMB ? "crumb" : u === sparkUrl ? "spark" : u.startsWith(quoteHead) && /^[^&#?\s]*$/.test(u.slice(quoteHead.length)) ? "quote" : null);
  /** An address as a request sends it (the cookie's gains the slash of its path; a relative target is set on the
   *  address that named it; a fragment, which no request sends, is dropped, and so are a user and a password before the
   *  host, which name no other address: round 3 of 30 Nov 2026, S6), to tell which address a redirect named.
   *  Null for text that is no address. */
  const sent = (u: string, base?: string): string | null => { try { const x = new URL(u, base); x.hash = ""; x.username = ""; x.password = ""; return x.href; } catch { return null; } };
  const last: Partial<Record<Kind, number>> = {}, asked: Record<Kind, number> = { cookie: 0, crumb: 0, quote: 0, spark: 0 }, named = new Set<string>();
  // stands: an answer was a 3xx, and every request is refused until this probe begins its next step (step() below);
  // at: the place in ORDER of the last address asked; justNamed: the address the answer before named, if it redirected
  let stands = false, at = -1, justNamed: string | null = null;
  const step = (): void => { stands = false; };
  const g = globalThis as { fetch: typeof fetch }, realFetch = g.fetch, keys = ["log", "info", "warn", "error", "debug"] as const, kept = keys.map((k) => console[k]);
  g.fetch = (async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url, kind = kindOf(url), to = sent(url);
    // no redirect is followed: after an answer of 3xx nothing is asked in the same step, and an address a
    // redirect named is not asked afterwards (the helpers follow by asking again: lib.ts' guarded())
    if (stands) { y.refused++; throw new Error("not asked"); }
    if (to !== null && named.has(to)) { y.named++; throw new Error("not asked"); }
    // the four addresses alone, in ORDER, the cookie's and the crumb's once, the quote's and the spark's once more only after a 429
    if (kind === null || ORDER.indexOf(kind) < at || (asked[kind] > 0 && !((kind === "quote" || kind === "spark") && asked[kind] === 1 && last[kind] === 429))) { y.elsewhere++; throw new Error("not asked"); }
    if (y.made >= YAHOO_BUDGET) { y.unasked++; throw new Error("not asked"); }
    y.made++; asked[kind]++; at = ORDER.indexOf(kind);
    if (justNamed !== null && to === justNamed) y.followed++;
    justNamed = null;
    const r = await io.fetch(url, { ...init, redirect: "manual" });
    if (r.status === 429) y.busy++;
    last[kind] = r.status;
    if (r.type === "opaqueredirect" || (r.status >= 300 && r.status < 400)) {
      y.moved++; stands = true;
      const loc = r.headers.get("location");
      justNamed = loc === null ? null : sent(loc, url);
      if (justNamed !== null) named.add(justNamed);
    }
    return r;
  }) as typeof fetch;
  for (const k of keys) console[k] = () => undefined;
  try {
    const s = await yahooSession();
    y.session = s !== null;
    if (s !== null) {
      step();
      const q = await quotes(symbols, s), got = symbols.map((x) => q.get(x)).filter((x) => x !== undefined);
      y.quote = { answered: last.quote === 200, returned: got.length, priced: got.filter((x) => num(x?.regularMarketPrice) !== null).length, capped: got.filter((x) => (num(x?.marketCap) ?? 0) > 0).length };
    }
    step();
    const j = await yget(sparkUrl), sp = sparkOf(j), rows = first.map((x) => sp.get(x)).filter((x) => x !== undefined);
    // the spark's own request is not made where an answer had redirected to its address (the gate refused it above)
    if (asked.spark === 0 && named.has(sent(sparkUrl) ?? "")) y.sparkHeld = true;
    else y.spark = { answered: j !== null, returned: rows.length, enough: rows.filter((x) => (x?.length ?? 0) >= CLOSES_MIN).length };
  } catch { /* the lines below say what was read */ } finally { g.fetch = realFetch; keys.forEach((k, i) => { console[k] = kept[i]; }); }
  return y;
}

/** The probe: asks FIXED as (1) says and Yahoo as (2) says, reads as (3) and prints as (4); returns what it found (for
 *  the logic checks). */
export async function ixTwse(io: Io): Promise<TwseRun> {
  const run: TwseRun = { made: 0, robots: "disallow", swagger: null, dataset: null, yahoo: null };
  const say = sayer(io.print);
  let before = false;

  const once = async (f: Fixed): Promise<Got> => {
    if (!FIXED.includes(f) || run.made >= BUDGET) return { kind: "budget" };
    run.made++;
    let r: Response;
    try { r = await io.fetch(f.url, { method: "GET", redirect: "manual", headers: { ...(f.kind === "robots" ? ROBOTS_HEADERS : JSON_HEADERS) }, signal: AbortSignal.timeout(TIMEOUT_MS) }); } catch { return { kind: "none" }; }
    try {
      if (r.type === "opaqueredirect" || (r.status >= 300 && r.status < 400)) { const to = whereTo(r.headers.get("location"), f); await drop(r); return { kind: "redirect", status: r.status, ...to }; }
      if (f.kind === "robots" ? robotsFate(r.status) !== "file" : r.status !== 200) { const retryAfter = r.headers.get("retry-after"); await drop(r); return { kind: "status", status: r.status, retryAfter }; }
      return { kind: "ok", status: r.status, type: typeOf(r.headers.get("content-type")), ...(await capped(r, f.kind === "robots" ? ROBOTS_CAP : JSON_CAP)) };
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
    if (g.kind === "budget") say`${f.url}: not asked (the budget of 4 requests is spent). ${end}`;
    else if (g.kind === "none") say`GET ${f.url}: no answer (an error of the network or no answer within 30 s). ${end}`;
    else if (g.kind === "redirect") {
      if (!g.target) say`GET ${f.url}: ${g.status}, redirected: yes (not followed), with no target address. ${end}`;
      else say`GET ${f.url}: ${g.status}, redirected: yes (not followed), to ${g.sameHost ? "the same host" : "another host"}. ${end}`;
    } else if (g.kind === "status") {
      if (g.again === "wait") say`GET ${f.url}: 429. Not asked again: the site asks for a wait given as a date or longer than 10 s. ${end}`;
      else if (g.again === "budget") say`GET ${f.url}: 429. Not asked again: the budget of 4 has no place left (one is kept for every address still to come). ${end}`;
      else say`GET ${f.url}: ${g.status}. ${end}`;
    } else say`GET ${f.url}: ${g.status}, ${g.type}, over ${f.kind === "robots" ? ROBOTS_CAP : JSON_CAP} bytes (more than this probe reads). ${end}`;
  };

  try {
    say`== ix_twse (IDX-0f, 30 Nov 2026): TWSE's listed companies from its open API (openapi.twse.com.tw), the stand-in for TAIEX's members, and whether Yahoo prices them`;
    say`Released by the owner on 24 Nov 2026: TWSE's listed-companies data may be read from its open API, credited and marked STAND-IN, for the Monitor, which is for personal use; the licence page (data.gov.tw) was not read.`;
    say`Its robots.txt first, read by RFC 9309 §2.3.1 (a 4xx other than 429: no file, every path allowed; a 5xx or no answer: complete disallow) and, stricter than the RFC, a 429 as complete disallow too, for every reader and for each product of the User-Agent; then only what it allows (no release despite robots.txt), 3 s apart, or its Crawl-delay where that is longer: swagger.json, and the dataset only when swagger.json's paths hold exactly ${DATASET_KEY} and it gives no other base than ${BASE}. No redirect is followed; no other address of TWSE is asked.`;
    say`At most 4 requests to TWSE: an address that answered 429, or a robots.txt that redirected to itself, is asked once more, after 10 s, while the budget keeps a place for every address still to come. Then, only when the dataset was read and holds a four-digit code, at most 5 requests to Yahoo Finance (unofficial) through the repository's probe helpers, in the order cookie, crumb, quote, spark, at the helpers' own pace, which is not this probe's 3 s (0.8 s between the cookie's request and the crumb's, none after the crumb's, 1.2 s after the quote's and after the spark's); no redirect is followed there either: after an answer of 3xx, the helpers' next request is refused, and the address it named (compared without its fragment and without a user and password before its host) is not asked afterwards.`;
    say`Printed: these addresses, status numbers, the type (html, pdf, json, text or other), bytes, yes or no, counts, swagger.json's path keys that are plain paths (200 at most, each of 60 characters at most), the dataset's key names of letters, digits, CJK and underscores (40 at most, each of 40 characters at most), and values of one or two digits or of 7 or 8 digits that are dates. No company's name; nothing else of an answer.`;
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
    const go = [1, 2].filter((k) => {
      const f = FIXED[k];
      if (allows === null) { say`  ${f.url}: not asked (this host's robots.txt was not read)`; return false; }
      if (run.robots === "none") { say`  ${f.url}: no robots.txt, so every path is allowed: yes`; return true; }
      if (slow) { say`  ${f.url}: not asked (robots.txt asks for more than 30 s between requests)`; return false; }
      if (!allows(f.path)) { say`  ${f.url}: not asked (robots.txt disallows it)`; return false; }
      say`  ${f.url}: robots.txt allows it: yes`;
      return true;
    });

    // swagger.json: its path keys, and whether the dataset's is one
    let inSwagger = false;
    if (go.includes(1)) {
      const g = await ask(1, gap);
      if (g.kind !== "ok" || g.over) answered(SWAGGER, g, "NOT READ");
      else {
        say`GET ${SWAGGER.url}: ${g.status}, ${g.type}, ${g.n} bytes`;
        const sw = readSwagger(new TextDecoder("utf-8").decode(g.bytes));
        run.swagger = sw;
        if (!sw.json) say`  NOT JSON: the answer does not parse as JSON`;
        else if (sw.paths === null) say`  paths: no such object`;
        else {
          const shown = sw.printable.slice(0, PATHS_MAX);
          say`  path keys: ${sw.paths}; plain paths, printed below: ${shown.length}; plain paths over the ${PATHS_MAX} printed: ${sw.printable.length - shown.length}; other keys (counted, not printed): ${sw.others}`;
          for (let i = 0; i < shown.length; i += 8) say`    ${pathKeys(shown.slice(i, i + 8))}`;
          say`  its base is ${BASE}: ${sw.base}`;
          inSwagger = sw.has && sw.base !== "no";
          if (inSwagger) say`  the dataset's key ${DATASET_KEY} in its paths: yes`;
          else if (sw.has) say`  the dataset's key ${DATASET_KEY} in its paths: yes, but under another base than ${BASE}: not in swagger at the address this probe asks; path keys that contain "t187ap03": ${sw.like}`;
          else say`  the dataset's key ${DATASET_KEY} in its paths: no: not in swagger; path keys that contain "t187ap03": ${sw.like}`;
        }
      }
    }

    // the dataset, only where swagger.json's paths hold its key
    if (go.includes(2) && !inSwagger) say`${DATASET.url}: not asked (not in swagger: swagger.json's paths were not read or do not hold exactly ${DATASET_KEY})`;
    else if (go.includes(2)) {
      const g = await ask(2, gap);
      if (g.kind !== "ok" || g.over) answered(DATASET, g, "NOT READ");
      else {
        say`GET ${DATASET.url}: ${g.status}, ${g.type}, ${g.n} bytes`;
        const d = readDataset(new TextDecoder("utf-8").decode(g.bytes));
        if (!d.json) say`  NOT JSON: the answer does not parse as JSON`;
        else if (!d.list) say`  a JSON list: no`;
        else {
          run.dataset = d;
          say`  a JSON list: yes; rows: ${d.rows}; rows that are objects: ${d.objects}; rows after the ${ROWS_MAX} read: ${d.unread}`;
          say`  the first row's keys (${d.keys.length}): ${{ safe: d.keys.map(keyName).join(", ") || "none" }}; not printed (not letters, digits, CJK and underscores alone, or over 40 characters): ${d.unprintable}; keys beyond the ${KEYS_MAX} read: ${d.beyond}`;
          say`  rows with a non-empty value (text or a number), key by key: ${{ safe: d.keys.map((k, i) => `${i + 1}: ${Math.round(k.filled)}`).join(", ") || "none" }}`;
          if (d.code === null) say`  the company code's key: not found (no key of the probe's names, and none whose values are four digits in half the rows or more, each once)`;
          else say`  the company code's key: key ${d.code.key}, found by ${d.code.by === "name" ? "its name" : "its values"}; rows whose code is four digits: ${d.code.four}; of another shape: ${d.code.other}; empty: ${d.code.empty}; distinct four-digit codes: ${d.codes.length}`;
          for (const s of d.small) say`  key ${s.key}: every value is one or two digits (${s.values.length} distinct): ${{ safe: s.values.map(([v, n]) => `${digits(v, /^\d{1,2}$/)} (${Math.round(n)})`).join(", ") }}`;
          for (const x of d.dates) say`  key ${x.key}: every value is 7 or 8 digits and a date: the least ${{ safe: digits(x.min, /^\d{7,8}$/) }}, the greatest ${{ safe: digits(x.max, /^\d{7,8}$/) }}`;
          say`  keys whose values are all one or two digits: ${d.small.length}; all 7 or 8 digits and dates: ${d.dates.length}; all 7 or 8 digits but not all dates (not printed): ${d.digitsOnly}`;
        }
      }
    }

    // Yahoo, only when the dataset was read and holds a four-digit code
    say``;
    say`== Yahoo Finance (unofficial), through the repository's probe helpers (lib.ts' yahooSession; yahoo_lib.ts' quotes, yget and sparkOf), whose own lines are not printed`;
    if (run.dataset === null || run.dataset.codes.length === 0) say`  not asked (the dataset was not read, or holds no four-digit code)`;
    else {
      const y = await yahoo(io, run.dataset.codes);
      run.yahoo = y;
      say`  the session (cookie and crumb, never printed): received: ${y.session}`;
      if (y.quote === null) say`  the quote of the first ${Math.min(QUOTE_N, run.dataset.codes.length)} four-digit codes, each as <code>.TW: not asked (no session)`;
      else say`  the quote of the first ${Math.min(QUOTE_N, run.dataset.codes.length)} four-digit codes, each as <code>.TW: answered: ${y.quote.answered}; symbols returned: ${y.quote.returned}; priced: ${y.quote.priced}; with a market cap: ${y.quote.capped}`;
      if (y.sparkHeld) say`  the 5-year daily spark of the first ${Math.min(SPARK_N, run.dataset.codes.length)} of them: not asked (an answer had redirected to its address, and a redirect is not followed)`;
      else if (y.spark === null) say`  the 5-year daily spark of the first ${Math.min(SPARK_N, run.dataset.codes.length)} of them: not read (the helpers stopped on an error)`;
      else say`  the 5-year daily spark of the first ${Math.min(SPARK_N, run.dataset.codes.length)} of them: answered: ${y.spark.answered}; symbols returned: ${y.spark.returned}; with ${CLOSES_MIN} or more closes: ${y.spark.enough}`;
      say`  answers of 429: ${y.busy}; answers of 3xx: ${y.moved}; redirects followed: ${y.followed}; requests refused while a redirect stood: ${y.refused}; requests not made to an address a redirect had named: ${y.named}; requests not made because 5 were made: ${y.unasked}; other requests not made (another address, or out of the probe's order): ${y.elsewhere}`;
    }
  } catch {
    say`the probe stopped on an error of its own (its message is not printed)`;
  }
  say`requests made: ${run.made} of ${BUDGET} to TWSE, ${run.yahoo?.made ?? 0} of ${YAHOO_BUDGET} to Yahoo`;
  return run;
}

/** The console's own writer and the runtime's own fetch, taken when the file loads: the log goes on while the console
 *  is silent for the helpers, and the gate that stands in fetch's place for them asks through the real one. */
const writeLine: (line: string) => void = console.log.bind(console);
const defaultIo = (): Io => {
  const ownFetch = globalThis.fetch;
  return {
    fetch: (url, init) => ownFetch(url, init),
    print: (line) => { writeLine(line); },
    wait: (ms) => new Promise<void>((done) => { setTimeout(done, ms); }),
  };
};
/** Run as the program (deno run probes/ix_twse.ts, or tsx), never when a file loads it (the logic checks). */
const asProgram = (): boolean => {
  const main = (import.meta as ImportMeta & { main?: boolean }).main;
  if (typeof main === "boolean") return main;
  const arg = (globalThis as { process?: { argv?: string[] } }).process?.argv?.[1];
  return typeof arg === "string" && arg !== "" && decodeURIComponent(import.meta.url).endsWith(`/${arg.replace(/\\/g, "/").replace(/^(?:\.\/)+/, "").replace(/^\/+/, "")}`);
};
if (asProgram()) await ixTwse(defaultIo());
