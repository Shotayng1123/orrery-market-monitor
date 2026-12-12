// A read-only look at the live database (Shota, 19 Nov 2026): what the jobs last did, whether EQUITIES has
// today's quotes (and, since IDX-3c, how many of each list's rows carry a usable σ; since LC-IDX2, how many have no sector,
// and NDX's stored caps and shares of five symbols written here; since C1-FIX, how many companies of two or more share
// lines each list holds by the page's and the server's one rule, from the stored names, which are read and never
// printed), the alerts of the last two days, the reasons for big moves and what they cost, how much of the
// EDINET DB allowance is used, and how many results dates of each list carry Yahoo's mark. It changes nothing. It
// prints market data and counts only: no email address, no watchlist's name, no account detail.
// The log of a job on GitHub is public. job_runs, source_status and GitHub's answers keep errors' own messages on
// purpose, and a message can carry an address with Yahoo's crumb, a key, a database message or a body's start: so this
// file prints no message (LIVECHECK-LOG, 30 Nov 2026). Of a job's detail only what `plain` allows is printed (the counts,
// times and fixed words the jobs' own code writes), and "(message in job_runs)" where anything else stood; of an error,
// `told` gives a code or a kind in fixed words; of the server's own code run here (part "stock"), which says a failed read
// with its message on the console, `hushed` counts the lines and prints none. The walls' look (part "pf",
// jobs/lib/pfwalls.ts) prints its own lines, as before: counts, and the database's message when the look cannot be made.
// Each request to the database waits at most READ_LIMIT_MS = 20 s (20,000 ms) for its whole answer (DB-R1, 11 Dec 2026),
// and is then given up: its part says "no answer within 20 s", or, for a read whose failure the part prints in a line of
// its own (the relay's requests to GitHub), that line says "could not be read (an error; …)", as the client gives the
// cut read back as an error of no code. After the first part in which a read failed with the
// database's statement timeout (57014) or ran out of that time, every later part that reads the database prints its head
// and "not asked: the database answered too slowly in a part above", and asks it nothing: a database that is stalling is
// not asked for more. The part "source" asks Yahoo alone and still runs; the part "pf" not asked ends the run with a
// failure, as a look that could not be made does. Any other failure stops nothing, as before.
//
//   npx tsx live_check.ts
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (workflow live-check: Actions > live-check > Run workflow).
import { db } from "./lib/db.js";
import { spark } from "./lib/yahoo.js";
import { pfWalls } from "./lib/pfwalls.js";
import { countShapes, MARKS_SINCE, marksLine } from "./lib/marks.js";
import { jobs429, lines429, PAGE_429, PAGES_429, since429, type Run429 } from "./lib/yahoo429.js";
import { RELAY_CRON, RELAY_JOBS } from "../supabase/functions/_shared/relay.ts";
import { quotes } from "../supabase/functions/_shared/yahoo.ts";
import { feedFor, headlineQuery, instrumentPage, INSTRUMENT_COLS, tableRow } from "../supabase/functions/_shared/pagefeed.ts";
import type { InstrumentDef } from "../supabase/functions/_shared/instrstats.ts";
import { SIGMA_MIN, usableSd } from "../supabase/functions/_shared/sigma.ts";
import { companiesOf } from "../supabase/functions/_shared/rules/company.ts";

const now = Date.now();
const age = (iso: string | null | undefined): string => { if (!iso) return "never"; const m = Math.round((now - Date.parse(iso)) / 60000); return m < 120 ? `${m} min ago` : m < 2880 ? `${(m / 60).toFixed(1)} h ago` : `${Math.round(m / 1440)} days ago`; };
const utc = (iso: string | null | undefined): string => (iso ? iso.slice(0, 16).replace("T", " ") + " UTC" : "–");
const head = (t: string): void => console.log(`\n== ${t}`);
// What may be printed of an error: its code (PostgREST's, Postgres's, a socket's) or its kind, never its message.
const HIDDEN = "message not printed: this log is public";
const told = (e: unknown): string => { const c = (e as { code?: unknown } | null)?.code, n = e instanceof Error ? e.name : ""; return typeof c === "string" && /^(?:PGRST\d{3}|[0-9A-Z]{5}|E[A-Z]{3,12})$/.test(c) ? `code ${c}` : ["TypeError", "AbortError", "TimeoutError", "SyntaxError", "RangeError"].includes(n) ? n : "an error"; };
// The server's own code run here (supabase/functions/_shared/pagefeed.ts `soft`) says a failed read with its message on
// the console ("stock: ‹what›: ‹message›"): while it runs, the console counts its lines and prints none (LC-B1)
const hushed = async <T>(f: () => Promise<T>): Promise<{ v: T; reads: number; other: number }> => {
  const { log, warn, error } = console; let reads = 0, other = 0;
  console.log = console.warn = console.error = (...a: unknown[]): void => { if (typeof a[0] === "string" && a[0].startsWith("stock: ")) reads++; else other++; };
  try { const v = await f(); return { v, reads, other }; } finally { Object.assign(console, { log, warn, error }); }
};
const unsaid = (h: { reads: number; other: number }): string[] => [...(h.reads ? [`${h.reads} of the server code's reads failed (${HIDDEN})`] : []), ...(h.other ? [`${h.other} other line(s) of the server code (${HIDDEN})`] : [])];
// A job's or a source's name as its own code writes it (words joined by single spaces: "rss:WSJ Markets"), or fixed words
const named = (s: string | null | undefined): string => (s && s.length <= 48 && /^[A-Za-z0-9_.:-]+(?: [A-Za-z0-9_.:-]+)*$/.test(s) ? s : "(a name not printed)");
// What may be printed of a job's detail (an allow-list): the clauses the jobs' own code writes (supabase/functions/tick,
// daily, _shared/tick.ts, istats.ts, history.ts, push.ts; jobs/relay_deno.ts), each of fixed words, counts, times,
// symbols and run numbers only. Where a clause names a message (", push failed: …", "failed: …") its message is left out
// and said so; text no clause allows is left out the same way, and the reading goes on at the next clause that may stand
// after a message. A symbol is printed only in its own place ("missing: …", "(…)", a list's name in "‹list›: …"). Once a
// message has been read, the rest of the detail may print only the clauses that may follow one (fixed words, a list the
// jobs name, counts of at most six digits: as wide as the code writes them, each count clause once), the relay's own view
// ("; here …; on screen …; the server's own answers …", the end of its detail: jobs/relay_deno.ts l.89, l.114) only at
// the detail's last "; here ", with "(a symbol)" in place of
// its symbol, and ")": never "missing:", "roll:", "beyond …:" or "misprints …" (LC-B2), whose symbols a message could write,
// never " (here …", which the code writes after no message (LC-F1). After a head that is a message ("failed: …", "gave up
// after …: …"), nothing: jobs/relay_deno.ts writes nothing after it (l.119, l.120). No detail prints nothing (LC-N1).
// A head is the code's own only for the job and the outcome that write it (LC-F1b): a job's failure is mostly a raw
// message (tick/index.ts l.66, daily/index.ts l.67, stats_deno.ts l.57, relay_deno.ts l.61), and a message can begin with
// any head's words. So each head names its writers: the relay's (job "relay", relay_deno.ts l.123, l.136; "dry: …" never
// reaches job_runs), the minute job's ("tick", tick/index.ts l.40, l.51, l.61, all ok), the daily jobs' stand-down (the
// relay's jobs under "daily:", daily/index.ts l.39), the list jobs' ("‹list›: …" when ok, "spark|quotes: Yahoo answered
// 429 (n)" when failed: istats.ts, yahoo.ts tallyFailure; run as daily:stats|flow|mflow, relay:‹job›:‹list›,
// stats-actions:‹list›, mflow-actions:‹list›), daily:sectors' "profiles: Yahoo answered 429 (n)" (daily/index.ts l.120),
// and the history's (daily:history, relay:history, history-actions, ok); Yahoo's 429 note is the whole failure detail, as
// tallyFailure writes it. Any other job's detail, or one with the other outcome, is a message from its first character,
// and nothing of it prints: those jobs write nothing after a raw message, but for the minute job's failure, whose own
// notes follow the pull's message (tick/index.ts l.48) and are read as after any message.
const N = "\\d+(?:\\.\\d+)?", FR = `${N}/${N}`, SYM = "[A-Z0-9^][A-Z0-9^=.\\-]{0,11}", RUN = "(?:\\d{1,20}|local-\\d{1,16}|\\?)";
const C6 = "\\d{1,6}(?![\\d.])", FR6 = `${C6}/${C6}`;   // a count after a message: whole, six digits at most
const LISTS = [...new Set(RELAY_CRON.flatMap((c) => (c.idx ? [c.idx] : [])))], IDX = `(?:${LISTS.join("|")})`;   // the lists the jobs name
const ISO = "(?:\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d(?::\\d\\d(?:\\.\\d{1,3})?)?Z|\\?)", JOB = `(?:stats|flow|mflow|history)(?: ${IDX})?`, BEHIND = `${FR6} answered(?:, ${C6} min behind)?`;
const READ = `(?:no report|${FR6} answered(?:, ${C6} min behind|, no market open long enough to expect a price)?)(?: \\(an old report\\))?`, SYMS = `${SYM}(?: ${SYM})*`;
// the jobs that write the heads (see above): the relay; the minute job; either; the relay's jobs stood down under "daily:";
// the list jobs; the history jobs
const RELAY = /^relay$/, TICK = /^tick$/, MINUTE = /^(?:tick|relay)$/, DAILY_RELAY = new RegExp(`^daily:(?:${RELAY_JOBS.join("|")})$`);
const LIST = new RegExp(`^(?:daily:(?:stats|flow|mflow)|relay:(?:stats|flow|mflow):${IDX}|(?:stats|mflow)-actions:${IDX})$`), HISTORY = /^(?:daily:history|relay:history|history-actions)$/;
// opens: a message follows it; here: the relay's "here …" (paren: as " (here …"), which its "; on screen …" follows; screen:
// that clause; own: its "; the server's own answers …", which follows that; close: ")"; count: it holds a count
type Clause = { re: RegExp; at: "head" | "next" | "resume"; by?: (job: string, ok: boolean) => boolean; opens?: boolean; here?: boolean; paren?: boolean; screen?: boolean; own?: boolean; close?: boolean; count?: boolean };
const clause = (at: Clause["at"], src: string, opens?: true): Clause => ({ re: new RegExp(src, "y"), at, ...(opens ? { opens } : {}), ...(src.startsWith("; here ") || src.startsWith(" \\(here ") ? { here: true } : {}), ...(src.startsWith(" \\(here ") ? { paren: true } : {}),
  ...(src.startsWith("; on screen") ? { screen: true } : {}), ...(src.startsWith("; the server's own answers ") ? { own: true } : {}), ...(src === "\\)" ? { close: true } : {}), ...(src.includes(C6) ? { count: true } : {}) });
const CLAUSES: Clause[] = [
  // the head of a detail, each with the job and the outcome that write it: the minute job's and the relay's, a stand-down,
  // a list job's, the history's, a failure in fixed words
  ...([[`TOOK OVER\\. ${FR} quotes, ${N} 1m bars, table ${N} rows`, RELAY, true], [`${FR} quotes, ${N} 1m bars, table ${N} rows`, MINUTE, true],
    ["holding, nothing written: this machine's answers are not usable", RELAY, true], ["not needed: the prices on screen are current", RELAY, true],
    [`gave up: no usable answers here for ${N} minutes while the prices on screen are behind\\. The source has stopped for this machine too`, RELAY, false],
    [`handed back after writing for ${N} minutes: the server's own answers have been current for ${N} minutes`, RELAY, true],
    [`end of this shift \\(${N} minutes\\)(?: with the server's answers still stopped: the next shift is asked for)?`, RELAY, true],
    [`another relay run \\(${RUN}\\) is writing: nothing to do here`, RELAY, true], ["idle: no market open", TICK, true],
    [`standing down: prices are coming through GitHub \\(run ${RUN}, since ${ISO}\\); own answers: ${BEHIND}`, TICK, true],
    [`stood down: prices are coming through GitHub \\(run ${RUN}\\); this job runs there`, DAILY_RELAY, true], [`${IDX}: ${N} names, ${N} quoted, ${N} breadth days`, LIST, true],
    [`${IDX}: ${N} of ${N} quoted`, LIST, true], [`${IDX}: no (?:constituents loaded|statistics yet)`, LIST, true],
    [`${N} closes for ${N} instruments \\(${N} currency pairs at the 17:00 New York close\\)`, HISTORY, true], [`(?:spark|quotes): Yahoo answered 429 \\(\\d{1,6}\\)$`, LIST, false],
    [`profiles: Yahoo answered 429 \\(\\d{1,6}\\)$`, /^daily:sectors$/, false]] as Array<[string, RegExp, boolean]>).map(([s, who, ok]) => ({ ...clause("head", s), by: (job: string, k: boolean) => k === ok && who.test(job) })),
  { ...clause("head", "failed: ", true), by: (job, k) => !k && RELAY.test(job) }, { ...clause("head", "gave up after eight failed minutes in a row: ", true), by: (job, k) => !k && RELAY.test(job) },
  // what follows, as the code appends it
  ...[`, spark fallback for ${N}`, `, ${N} older than the stored print left alone`, `, missing: ${SYMS}`, `, futures ${FR} read`, `, roll: ${SYM} (?:${SYM}|\\?)→${SYM}(?: ${SYM} (?:${SYM}|\\?)→${SYM})*`,
    `, ${N} roll\\(s\\) moved a session later`, `, ${N} of ${N} in TWD`, `, ${N} without data`, `, ${N} removed`, ", σ not stored: the database has no σ columns", `, beyond the computed daily limits \\(the log has a line each\\): ${SYMS}`, `; misprints dropped: ${SYM} \\d{4}-\\d\\d-\\d\\d=${N}(?:, ${SYM} \\d{4}-\\d\\d-\\d\\d=${N})*`,
    `; NOT BOOKED, the answers in hand reaching only \\d\\d-\\d\\d \\d\\d:\\d\\d UTC for (?:everything but crypto|[A-Z]{2,12})(?:, \\d\\d-\\d\\d \\d\\d:\\d\\d UTC for (?:everything but crypto|[A-Z]{2,12}))*: the newest close of ${N} instruments \\(${SYMS}(?: …)?\\)`,
    `; on screen (?:${C6} min behind \\(${SYM}\\)|nothing expected)`, "\\)"].map((s) => clause("next", s)),
  // clauses that may follow a message: fixed words and counts only
  ...[`, alerts idx ${C6} / σ ${C6}(?: / stocks ${C6} of ${C6})?`, `, alerts ${C6}`, ", alerts failed(?!:)", `, push: ${C6} alerts, no devices`, `, push: ${C6} alerts, ${C6} sent(?:, ${C6} failed)?(?:, ${C6} devices gone)?(?:, ${C6} over the limit)?`,
    `, own answers stopped \\(${BEHIND}\\): relay (?:asked recently|no token|asked)`, `, earlier close not read for ${C6} of the table's rows`, `, jobs: ${JOB} done`, `; ${JOB} done`, `; here ${READ}`, ` \\(here ${READ}`, `; the server's own answers ${READ}`, `, Yahoo 429s ${C6}`, `; table ${C6} rows`].map((s) => clause("resume", s)),
  ...[", push failed: ", ", own reading not saved: ", ", relay not asked: ", ", futures not read: ", ", alerts failed: ", `, jobs: ${JOB} failed: `, `; ${JOB} failed: `, `, own answers stopped \\(${BEHIND}\\): relay not asked: `].map((s) => clause("resume", s, true)),
];
const plain = (detail: string | null | undefined, job: string, ok: boolean, where = "job_runs"): string => {
  const s = detail ?? "", gap = ` (message in ${where})`, view = s.lastIndexOf("; here "), at = (pos: number, may: (c: Clause) => boolean): { c: Clause; text: string } | null => {
    for (const c of CLAUSES) { if (!may(c)) continue; c.re.lastIndex = pos; const m = c.re.exec(s); if (m && m[0]) return { c, text: m[0] }; }
    return null;
  };
  if (!s) return "";
  // after: the last thing read was a message, or text no clause allows; read: a message has been read in this detail;
  // used: the count clauses printed since then
  let out = "", pos = 0, after = false, read = false, last: Clause | null = null;
  const used = new Set<Clause>();
  const may = (c: Clause): boolean => (read && ((c.count && used.has(c)) || c.paren || (c.here && pos !== view) || (c.own && !last?.screen)) ? false
    : after ? c.at === "resume" : pos === 0 ? c.at === "head" && !!c.by?.(job, ok) : !read ? c.at !== "head" : c.at === "resume" || !!c.close || (!!c.screen && !!last?.here));
  while (pos < s.length) {
    const hit = at(pos, may);
    if (hit && hit.c.opens && hit.c.at === "head") { out = hit.text.replace(/: $/, "") + gap; break; }
    if (hit) {
      if (read && hit.c.count) used.add(hit.c);
      out += hit.c.opens ? hit.text.replace(/: $/, "") + gap : read && hit.c.screen ? hit.text.replace(/\([^()]*\)$/, "(a symbol)") : hit.text;
      pos += hit.text.length; after = !!hit.c.opens; read ||= after; last = hit.c; continue;
    }
    if (!after) { out += gap; after = read = true; if (pos === 0 && !(TICK.test(job) && !ok)) break; }
    pos++;   // inside a message: on to the next place a clause that may follow one begins
  }
  return out.replace(/^ /, "") || gap.trim();
};
// a table or a column that a database from before some change does not have is said, not thrown
// LIVE_CHECK_ONLY (the workflow's "only" input): a comma-separated choice of parts, by the first word of each title
// below (jobs, relay, sources, market, source, equities, alerts, reasons, edinet, stock, marks, counts, pf); empty for all of them.
// Three run only when asked for by name: "sundays", "429s" and "token" (and "keys", the workflow's own step: jobs/live_keys.ts)
const ONLY = (process.env.LIVE_CHECK_ONLY ?? "").toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
// The time limit of each request to the database, and what it counts (DB-R1): the reads that failed with the statement
// timeout or ran out of the time (slow), of which those that ran out (cut). The answer is read whole within the limit, so
// a body that stalls is cut too; a request that runs out is given up as aborted, which the client does not ask again.
const READ_LIMIT_MS = 20_000, NOT_ASKED = "  not asked: the database answered too slowly in a part above", READS_NO_DB = ["source"];
let slowReads = 0, cutReads = 0, stopped = false;
const limited = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const limit = AbortSignal.timeout(READ_LIMIT_MS), signal = init?.signal ? AbortSignal.any([init.signal, limit]) : limit;
  try {
    const r = await fetch(input, { ...init, signal }), buf = await r.arrayBuffer();
    if (!r.ok) { let code: unknown = null; try { code = (JSON.parse(new TextDecoder().decode(buf)) as { code?: unknown } | null)?.code; } catch { /* not PostgREST's JSON */ } if (code === "57014") slowReads++; }
    return new Response(buf.byteLength ? buf : null, { status: r.status, statusText: r.statusText, headers: r.headers });
  } catch (e) {
    if (!limit.aborted) throw e;
    slowReads++; cutReads++;
    throw Object.assign(new Error(`no answer within ${READ_LIMIT_MS / 1000} s`), { name: "AbortError" });
  }
};
async function part(key: string, title: string, f: () => Promise<void>): Promise<void> {
  if (ONLY.length && !ONLY.includes(key)) return;
  head(title);
  if (stopped && !READS_NO_DB.includes(key)) { console.log(NOT_ASKED); if (key === "pf") process.exitCode = 1; return; }
  const slow0 = slowReads, cut0 = cutReads;
  try { await f(); } catch (e) { console.log(`  could not be read (${cutReads > cut0 ? `no answer within ${READ_LIMIT_MS / 1000} s` : told(e)}; ${HIDDEN})`); }
  if (slowReads > slow0) stopped = true;
}
// LC-IDX2: the five NDX lines whose stored caps and shares the part "equities" prints (Alphabet's two, and three of the
// largest for scale): fixed words of this file, never a symbol from an answer
const IDX2_FIVE = ["GOOG", "GOOGL", "MSFT", "AAPL", "NVDA"] as const;
const must = <T>(r: { data: T | null; error: { message: string; code?: string } | null }): T => { if (r.error) throw Object.assign(new Error("a read failed"), { code: r.error.code }); return r.data as T; };

async function main(): Promise<void> {
  const sb = db(limited);
  console.log(`live check at ${utc(new Date(now).toISOString())}`);

  await part("jobs", "jobs that ran in the last 48 hours: the last run of each, and failures in the last 24", async () => {
    // the minute job alone writes 1,440 rows a day, so the two days are read in pages, by time and then id, a unique
    // order, so where a page ends between two runs of one moment, each still comes back once (TIE-1, 9 Dec 2026)
    const rows: Array<{ job: string; at: string; ok: boolean; detail: string | null; ms: number | null }> = [];
    for (let from = 0; from < 8000; from += 1000) { const page = must(await sb.from("job_runs").select("job,at,ok,detail,ms").gte("at", new Date(now - 48 * 3600e3).toISOString()).order("at", { ascending: false }).order("id", { ascending: false }).range(from, from + 999)) as typeof rows; rows.push(...page); if (page.length < 1000) break; }
    const by = new Map<string, typeof rows>();
    for (const r of rows) { const a = by.get(r.job) ?? []; a.push(r); by.set(r.job, a); }
    for (const [job, rs] of [...by].sort()) {
      const day = rs.filter((r) => now - Date.parse(r.at) < 86400e3), bad = day.filter((r) => !r.ok);
      console.log(`  ${named(job)}: last ${age(rs[0].at)} (${rs[0].ok ? "ok" : "FAILED"}${rs[0].ms != null ? `, ${rs[0].ms} ms` : ""}); ${day.length} runs in 24 h, ${bad.length} failed${bad.length ? `; last failure ${utc(bad[0].at)}: ${plain(bad[0].detail, job, bad[0].ok)}` : ""}`);
    }
    if (!by.size) console.log("  no runs on record in the last 48 hours");
  });

  await part("relay", "relay: the second path for prices (the server's own answers, the relay on GitHub, and the requests made to GitHub)", async () => {
    const notes = must(await sb.from("snapshots").select("key,payload,at").in("key", ["feed_own", "relay"])) as Array<{ key: string; payload: Record<string, unknown>; at: string }>;
    const own = notes.find((n) => n.key === "feed_own")?.payload as { at: string; expected: boolean; lateMin: number | null; symbol: string | null; newest: string | null; got: number; due: number } | undefined;
    const relay = notes.find((n) => n.key === "relay")?.payload as { at: string | null; run: string | null; since: string | null; note: string | null } | undefined;
    if (!own) console.log("  the server's tick has left no reading of its own answers yet (a server from before the second path)");
    else console.log(`  the server's own answers, read ${age(own.at)}: ${own.got} of ${own.due} instruments answered; ${own.expected ? `the freshest open market is ${own.lateMin} min behind (${own.symbol}, last print ${utc(own.newest)}); the relay is asked for at 10` : "no market open long enough to expect a price"}`);
    const on = !!relay?.at && now - Date.parse(relay.at) <= 150e3;
    console.log(relay ? `  the relay: ${on ? `WRITING NOW (run ${relay.run}, since ${utc(relay.since)}; last beat ${age(relay.at)})` : `not running; the last one was run ${relay.run}, ${relay.since ? `which wrote from ${utc(relay.since)}` : "which wrote nothing"}`}` : "  the relay has never written");
    const runs = must(await sb.from("job_runs").select("job,at,ok,detail").like("job", "relay%").order("at", { ascending: false }).limit(400)) as Array<{ job: string; at: string; ok: boolean; detail: string | null }>;
    const mins = runs.filter((r) => r.job === "relay");
    console.log(`  relay lines on record (the newest 400 at most): ${mins.length} of the relay itself, ${runs.length - mins.length} of the jobs it ran`);
    for (const r of mins.slice(0, 6)) console.log(`    ${utc(r.at)} ${r.ok ? "ok" : "FAILED"}: ${plain(r.detail, r.job, r.ok)}`);
    for (const r of runs.filter((x) => x.job !== "relay").slice(0, 6)) console.log(`    ${utc(r.at)} ${named(r.job)} ${r.ok ? "ok" : "FAILED"}: ${plain(r.detail, r.job, r.ok)}`);
    const stood = must(await sb.from("job_runs").select("job,at,ok,detail").or("detail.like.standing down%,detail.like.stood down%").order("at", { ascending: false }).limit(5)) as Array<{ job: string; at: string; ok: boolean; detail: string | null }>;
    console.log(stood.length ? `  the server last stood down ${age(stood[0].at)}: ${named(stood[0].job)}: ${plain(stood[0].detail, stood[0].job, stood[0].ok)}` : "  the server has never stood down for a relay");
    // how long a currency pair goes without a minute bar in ordinary hours: the relay is asked for at ten minutes
    // behind, so an ordinary pause of that length (the daily roll at 17:00 New York) would start it for nothing
    for (const sym of ["USDJPY=X", "EURUSD=X", "BTC-USD"]) {
      const bars: string[] = [];
      for (let from = 0; from < 4000; from += 1000) { const page = must(await sb.from("bars_intraday").select("t").eq("symbol", sym).gte("t", new Date(now - 36 * 3600e3).toISOString()).order("t").range(from, from + 999)) as Array<{ t: string }>; bars.push(...page.map((r) => r.t)); if (page.length < 1000) break; }
      const gaps: Array<{ from: string; min: number }> = [];
      for (let k = 1; k < bars.length; k++) { const min = Math.round((Date.parse(bars[k]) - Date.parse(bars[k - 1])) / 60000); if (min >= 5) gaps.push({ from: bars[k - 1], min }); }
      console.log(`  ${sym}: ${bars.length} minute bars in 36 h; pauses of 5 min or more: ${gaps.length ? gaps.map((g) => `${g.min} min from ${utc(g.from)}`).join("; ") : "none"}`);
    }
    // what the database asked GitHub for, and what GitHub answered (kept a few hours only)
    const asked = await sb.rpc("monitor_dispatch_status");
    if (asked.error) console.log(`  requests to GitHub: could not be read (${told(asked.error)}; ${HIDDEN})`);
    else { const rows = (asked.data ?? []) as Array<{ at: string; workflow: string; status: number | null; answer: string | null }>;
      console.log(rows.length ? `  the database's last requests to GitHub (204 = accepted; 401 = the token is wrong or has expired; no status = answered too long ago to be kept):` : "  the database has never asked GitHub to start a workflow: no GitHub token is stored (NOTE_DISPATCH_TOKEN), so the relay starts on GitHub's schedule only");
      for (const r of rows.slice(0, 6)) console.log(`    ${utc(r.at)} ${named(r.workflow)}: ${r.status ?? "–"}${r.status && r.status !== 204 ? " (GitHub's answer is kept in the database; not printed: this log is public)" : ""}`); }
  });

  await part("sources", "sources whose last attempt failed", async () => {
    const rows = must(await sb.from("source_status").select("name,last_ok,last_error,last_error_at")) as Array<{ name: string; last_ok: string | null; last_error: string | null; last_error_at: string | null }>;
    const failed = rows.filter((r) => r.last_error_at && (!r.last_ok || Date.parse(r.last_error_at) > Date.parse(r.last_ok)));
    // as the Monitor's own health reading has it: a source with nothing for a week is one that is no longer asked
    const week = now - 7 * 86400e3, bad = failed.filter((r) => Date.parse(r.last_error_at!) > week), dropped = failed.filter((r) => Date.parse(r.last_error_at!) <= week);
    console.log(`  ${rows.length} sources on record, ${bad.length} failing now`);
    for (const r of bad) console.log(`  ${named(r.name)}: failed ${age(r.last_error_at)}, last ok ${age(r.last_ok)} (message in source_status)`);
    if (dropped.length) console.log(`  no longer asked (their last attempt, a failure, is more than a week old): ${dropped.map((r) => named(r.name)).join(", ")}`);
  });

  await part("market", "the market table's own quotes (pulled every minute): when each last printed", async () => {
    const rows = must(await sb.from("quotes_latest").select("symbol,price,market_time,fetched_at").in("symbol", ["^GSPC", "^IXIC", "^N225", "^VIX", "ES=F", "NKD=F", "USDJPY=X", "EURUSD=X", "^TNX", "CL=F", "GC=F", "^GDAXI", "^STOXX50E", "^FCHI", "^SSMI", "^FTSE", "^MXX", "^BVSP", "BTC-USD"])) as Array<{ symbol: string; price: number; market_time: string; fetched_at: string }>;
    for (const r of rows.sort((a, b) => a.symbol.localeCompare(b.symbol))) console.log(`  ${r.symbol.padEnd(9)} ${String(r.price).padEnd(11)} printed ${utc(r.market_time)} (${age(r.market_time)}), pulled ${age(r.fetched_at)}`);
    if (!rows.length) console.log("  none of the instruments asked for is in the table");
    // the closes booked for the same instruments: a close booked while the quotes stood still shows here as a
    // close equal to the quote it was frozen at
    const closes = must(await sb.from("prices_daily").select("symbol,d,close").in("symbol", rows.map((r) => r.symbol)).gte("d", new Date(now - 8 * 86400e3).toISOString().slice(0, 10)).order("d", { ascending: false })) as Array<{ symbol: string; d: string; close: number }>;
    console.log("  booked closes, newest first:");
    for (const r of rows) {
      const c = closes.filter((x) => x.symbol === r.symbol).slice(0, 3);
      console.log(`  ${r.symbol.padEnd(9)} ${c.map((x) => `${x.d} ${x.close}`).join("; ") || "none in the last 8 days"}${c[0] && Math.abs(c[0].close / r.price - 1) < 1e-6 ? "   <- the newest close equals the quote" : ""}`);
    }
  });

  await part("source", "the price source asked directly from here (not through the Monitor's server): its newest minute bar", async () => {
    // tells a source that has stopped apart from a server that is being handed old answers
    for (const symbol of ["USDJPY=X", "^GSPC", "AAPL"]) for (const host of ["query1", "query2"]) {
      try {
        const r = await fetch(`https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1m`, { headers: { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36", accept: "application/json" }, signal: AbortSignal.timeout(20000) });
        if (!r.ok) { console.log(`  ${symbol} at ${host}: HTTP ${r.status}`); continue; }
        const j = (await r.json()) as { chart?: { result?: Array<{ meta?: { regularMarketTime?: number; regularMarketPrice?: number }; timestamp?: number[] }> } };
        const x = j.chart?.result?.[0], last = x?.timestamp?.at(-1), mt = x?.meta?.regularMarketTime;
        console.log(`  ${symbol.padEnd(9)} at ${host}: price ${x?.meta?.regularMarketPrice ?? "–"}, market time ${mt ? utc(new Date(mt * 1000).toISOString()) + " (" + age(new Date(mt * 1000).toISOString()) + ")" : "–"}, last minute bar ${last ? utc(new Date(last * 1000).toISOString()) : "–"}`);
      } catch (e) { console.log(`  ${symbol} at ${host}: no answer (${told(e)}; ${HIDDEN})`); }
    }
    // The same question through the reader the batch jobs use (it waits and asks again on HTTP 429): the daily
    // closes and the newest minute bar as GitHub's machine is given them. Set beside the booked closes above,
    // this tells whether the source itself has the real closes while the Monitor's server is handed old ones.
    const syms = ["^GSPC", "^IXIC", "ES=F", "CL=F", "USDJPY=X", "AAPL", "^GDAXI", "^STOXX50E", "^FCHI", "^SSMI", "^FTSE", "^MXX", "^BVSP"];
    // the reader says each failed batch with its message on the console: counted here instead
    let failedBatches = 0; const warn = console.warn; console.warn = () => { failedBatches++; };
    let daily: Awaited<ReturnType<typeof spark>>, minute: Awaited<ReturnType<typeof spark>>;
    try { daily = await spark(syms, "5d", "1d"); minute = await spark(syms, "1d", "1m"); } finally { console.warn = warn; }
    console.log(`  through the jobs' reader (daily closes, newest last; then the newest minute bar)${failedBatches ? `; ${failedBatches} batch(es) of up to 20 names failed (${HIDDEN})` : ""}:`);
    for (const sym of syms) {
      const d = daily[sym], m = minute[sym];
      const bars = d ? d.timestamp.map((t, k) => ({ t, c: d.close[k] })).filter((x) => x.c != null).slice(-3).map((x) => `${utc(new Date(x.t * 1000).toISOString())} ${x.c}`).join("; ") : "no answer";
      const lastMin = m ? m.timestamp.map((t, k) => ({ t, c: m.close[k] })).filter((x) => x.c != null).at(-1) : null;
      console.log(`  ${sym.padEnd(9)} ${bars} | minute: ${lastMin ? `${utc(new Date(lastMin.t * 1000).toISOString())} ${lastMin.c} (${age(new Date(lastMin.t * 1000).toISOString())})` : "no answer"}`);
    }
  });

  await part("equities", "EQUITIES: the lists, their booked closes and today's quotes", async () => {
    // mcap, weight, sector and turnover since LC-IDX2 (below): four more columns of the same read, all of them older than
    // q_time's, so a database that answered this read before answers it now; name since C1-FIX (below), a column as old
    // as the table, read and never printed
    const rows: Array<{ idx: string; symbol: string; d: string; q_time: string | null; q_price: number | null; q_prev: number | null; quote_at: string | null; mcap: unknown; weight: unknown; sector: unknown; turnover: unknown; name: unknown }> = [];
    for (let from = 0; ; from += 1000) { const page = must(await sb.from("constituent_stats").select("idx,symbol,d,q_time,q_price,q_prev,quote_at,mcap,weight,sector,turnover,name").order("idx").order("symbol").range(from, from + 999)) as typeof rows; rows.push(...page); if (page.length < 1000) break; }
    const by = new Map<string, typeof rows>();
    for (const r of rows) { const a = by.get(r.idx) ?? []; a.push(r); by.set(r.idx, a); }
    for (const [idx, rs] of [...by].sort()) {
      const d = rs.map((r) => r.d).sort().at(-1), q = rs.filter((r) => r.q_time && r.q_price != null && r.q_prev != null), newest = q.map((r) => r.q_time!).sort().at(-1);
      // "later" here is by date in UTC, a rough reading: the page decides by each exchange's own calendar day
      const later = q.filter((r) => r.q_time!.slice(0, 10) > r.d).length, fresh = q.filter((r) => now - Date.parse(r.q_time!) < 30 * 60000).length;
      // quote_at is when the Monitor last pulled the quotes; q_time is when the exchange printed each price
      const pulled = rs.map((r) => r.quote_at).filter((x): x is string => !!x).sort(), oldest = q.map((r) => r.q_time!).sort()[0];
      console.log(`  ${idx}: ${rs.length} names, closes of ${d}; quotes last pulled ${age(pulled.at(-1))} (the oldest pull ${age(pulled[0])}); ${q.length} with a quote, prints from ${utc(oldest)} to ${utc(newest)}; ${fresh} printed in the last 30 min; ${later} from a later day than the close`);
      for (const r of q.slice(0, 3)) console.log(`      ${r.symbol}: ${r.q_price} against ${r.q_prev} (${(((r.q_price! / r.q_prev!) - 1) * 100).toFixed(2)}%), printed ${utc(r.q_time)}, pulled ${utc(r.quote_at)}`);
    }
    if (!by.size) console.log("  no rows");
    // LC-IDX2 (11 Dec 2026), from the rows just read: no request of its own. (1) Alphabet counted twice? Nasdaq's list
    // gives each line its market cap; the constituents job stores each line's share of the list's sum
    // (_shared/constituents.ts fetchNasdaq100: constituents.weight, copied to constituent_stats.weight by istats.ts), which
    // Contrib. and "5 largest by cap share" use, and not the cap itself; the cap that is stored, constituent_stats.mcap, is
    // Yahoo's (istats.ts, a quote's marketCap). So, for five symbols written here (never taken from an answer), both as
    // stored, "–" where a row has none (a number above 0 counts, as Contrib.'s rule reads a share), each sum over the
    // list's rows that carry one, and GOOG's and GOOGL's share of it together. (2) Each list's rows with no sector, which
    // FLOW BY SECTOR groups as "Other" (api/index.ts indexStats: r.sector ?? "Other"), and their share of the list's
    // turnover, the figure FLOW sums. Counts and numbers only: no sector, no other member's symbol is printed; the list's
    // id as the σ lines name it
    const num = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) ? x : null), pos = (x: unknown): number | null => { const v = num(x); return v != null && v > 0 ? v : null; };
    const ndx = by.get("NDX");
    if (ndx) {
      const five = (col: "mcap" | "weight", unit: number, dp: number): string => {
        const own = (s: string): number | null => pos(ndx.find((r) => r.symbol === s)?.[col]), all = ndx.map((r) => pos(r[col])).filter((v): v is number => v != null);
        const sum = all.length ? all.reduce((a, v) => a + v, 0) : null, g = own("GOOG"), gl = own("GOOGL");
        return `${IDX2_FIVE.map((s) => { const v = own(s); return `${s} ${v == null ? "–" : (v / unit).toFixed(dp)}`; }).join(", ")}; the list's sum ${sum == null ? "–" : (sum / unit).toFixed(dp)} (${all.length} of its ${ndx.length} rows carry one); GOOG and GOOGL together ${sum != null && g != null && gl != null ? `${(((g + gl) / sum) * 100).toFixed(2)}%` : "–"} of the sum`;
      };
      console.log(`  NDX caps (US$ bn, as stored: Yahoo's, mcap): ${five("mcap", 1e9, 1)}`);
      console.log(`  NDX shares of the caps in Nasdaq's list (%, as stored: weight, which Contrib. uses): ${five("weight", 1, 2)}`);
    }
    for (const [idx, rs] of [...by].sort()) {
      const none = rs.filter((r) => r.sector == null), turn = (xs: typeof rs): number => xs.reduce((a, r) => a + (num(r.turnover) ?? 0), 0), all = turn(rs);
      console.log(`  ${/^[A-Z][A-Z0-9]{1,9}$/.test(idx) ? idx : "(a list)"} sectors: ${none.length} of ${rs.length} rows with no sector (FLOW's "Other"), ${all > 0 ? `${((turn(none) / all) * 100).toFixed(2)}%` : "–"} of the list's turnover`);
    }
    // C1-FIX (11 Dec 2026), from the same first read: no request of its own. A company with two or more share lines in a
    // list counts once in every share of caps the page and the server work out, and which lines are one company is decided
    // by one rule, _shared/rules/company.ts R1 (companiesOf: one symbol extends the other or both share a root, and the
    // names are equal once one trailing share-class mark is taken off each), run here as the server and the page run it.
    // Its name is constituent_stats.name: the name api/index.ts indexStats sends the page with each row and on which the
    // page's MOVERS, HEAT MAP and Contrib. and the server's SECTOR PERFORMANCE run R1; istats.ts writes it (the English
    // name from Yahoo where the sectors job has set one, else the list's own). So, for each list, how many companies R1
    // finds with two or more lines and how many lines they hold, and for NDX whether GOOG and GOOGL are one company.
    // Names are read, never printed: counts, the list's id as the σ lines name it, and fixed words of this file only
    const coOf = (rs: typeof rows) => companiesOf(rs.map((r) => ({ symbol: String(r.symbol), name: typeof r.name === "string" ? r.name : null })));
    for (const [idx, rs] of [...by].sort()) {
      const many = coOf(rs).filter((c) => c.length > 1);
      console.log(`  ${/^[A-Z][A-Z0-9]{1,9}$/.test(idx) ? idx : "(a list)"} companies with two or more lines: ${many.length} (${many.reduce((a, c) => a + c.length, 0)} lines)`);
    }
    if (ndx) {
      const both = ["GOOG", "GOOGL"].every((s) => ndx.some((r) => r.symbol === s)), one = coOf(ndx).some((c) => c.some((l) => l.symbol === "GOOG") && c.some((l) => l.symbol === "GOOGL"));
      console.log(`  NDX GOOG and GOOGL: ${!both ? "not both in the list" : one ? "one company" : "two companies"}`);
    }
    // LC-σ (IDX-3c, 11 Dec 2026): each list's stored σ (IDX-2σa's columns, written by istats.ts), in counts and dates
    // only: the rows whose σ to their close is usable by MARKETS' rule (sigma.ts usableSd: at least SIGMA_MIN changes, a
    // σ above 0) and the newest day those windows end, then the same for the window to the close before (n63x, sd63x,
    // to63x). Read on its own, so that a database without the columns says so in fixed words (Postgres's 42703, as
    // PostgREST passes it on) and every line above stands as before; a list's id and a date print only in their own forms
    try {
      type Sg = { idx: string; n63: number | null; sd63: number | null; to63: string | null; n63x: number | null; sd63x: number | null; to63x: string | null };
      const sg: Sg[] = [];
      for (let from = 0; ; from += 1000) { const page = must(await sb.from("constituent_stats").select("idx,n63,sd63,to63,n63x,sd63x,to63x").order("idx").order("symbol").range(from, from + 999)) as Sg[]; sg.push(...page); if (page.length < 1000) break; }
      const newest = (xs: Array<string | null>): string => xs.filter((x): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x)).sort().at(-1) ?? "–";
      const lists = new Map<string, Sg[]>();
      for (const r of sg) { const a = lists.get(r.idx) ?? []; a.push(r); lists.set(r.idx, a); }
      for (const [idx, rs] of [...lists].sort()) {
        const to = rs.filter((r) => usableSd(r.sd63, r.n63) != null), before = rs.filter((r) => usableSd(r.sd63x, r.n63x) != null);
        console.log(`  ${/^[A-Z][A-Z0-9]{1,9}$/.test(idx) ? idx : "(a list)"} σ: ${to.length} of ${rs.length} rows with a usable σ to their close (n63 ≥ ${SIGMA_MIN}, sd63 > 0), the newest window ending ${newest(to.map((r) => r.to63))}; ${before.length} with one to the close before it (n63x ≥ ${SIGMA_MIN}, sd63x > 0), the newest ending ${newest(before.map((r) => r.to63x))}`);
      }
    } catch (e) {
      console.log((e as { code?: unknown } | null)?.code === "42703" ? "  σ columns not in the database" : `  σ: could not be read (${told(e)}; ${HIDDEN})`);
    }
  });

  await part("alerts", "alerts of the last 48 hours", async () => {
    const rows = must(await sb.from("alerts").select("at,upd,d,symbol,name,kind,pct,market,msg,pushed_at").gte("at", new Date(now - 48 * 3600e3).toISOString()).order("at", { ascending: false }).limit(200)) as Array<{ at: string; upd: string; d: string; symbol: string; name: string; kind: string; pct: number | null; market: string; msg: string; pushed_at: string | null }>;
    const stock = rows.filter((r) => r.kind === "stock"), under7 = stock.filter((r) => r.pct != null && Math.abs(r.pct) < 7);
    console.log(`  ${rows.length} in all: ${["stock", "index", "sigma", "buyback", "revision", "mna"].map((k) => `${rows.filter((r) => r.kind === k).length} ${k}`).join(", ")}; of the stock alerts ${under7.length} are between 5% and 7% (the line for large companies); ${rows.filter((r) => r.pushed_at).length} went out as notifications`);
    for (const r of rows.slice(0, 40)) console.log(`  ${utc(r.at)}  ${r.kind.padEnd(8)} ${r.symbol.padEnd(10)} ${r.pct == null ? "      " : (r.pct >= 0 ? "+" : "") + r.pct.toFixed(1) + "%"}  ${r.msg.slice(0, 110)}`);
    if (rows.length > 40) console.log(`  … and ${rows.length - 40} more`);
  });

  await part("reasons", "reasons for big moves", async () => {
    const rows = must(await sb.from("move_causes").select("symbol,kind,d,from_d,pct,status,tries,cost_usd,done_at,queued_at").order("d", { ascending: false }).limit(5000)) as Array<{ symbol: string; kind: string; d: string; from_d: string | null; pct: number | null; status: string; tries: number; cost_usd: number | null; done_at: string | null; queued_at: string }>;
    const n = (s: string) => rows.filter((r) => r.status === s).length, cost = rows.reduce((a, r) => a + (r.cost_usd ?? 0), 0);
    console.log(`  ${rows.length} moves on record: ${n("found")} with a reason, ${n("not_found")} with none found, ${n("queued")} waiting, ${n("error")} failed (of which ${rows.filter((r) => r.status === "error" && r.tries >= 3).length} given up after three tries)`);
    console.log(`  cost of the look-ups stored (the last one of each move): USD ${cost.toFixed(2)}`);
    // how many companies the rule covers: the lists' own market values (1tn yen and above in Tokyo, USD 10bn and above elsewhere)
    try {
      const CCY: Record<string, string> = { SP500: "USD", NDX: "USD", NK225: "JPY", TOPIX: "JPY", KOSPI200: "KRW", HSI: "HKD", SSE180: "CNY" }, PAIR: Record<string, string> = { KRW: "KRW=X", HKD: "HKD=X", CNY: "CNY=X" };
      const fx = must(await sb.from("quotes_latest").select("symbol,price").in("symbol", Object.values(PAIR))) as Array<{ symbol: string; price: number }>;
      const per = (ccy: string): number | null => (ccy === "USD" ? 1 : fx.find((q) => q.symbol === PAIR[ccy])?.price ?? null);
      const large = new Map<string, string>();
      for (let from = 0; from < 20000; from += 1000) {
        const page = must(await sb.from("constituent_stats").select("idx,symbol,mcap").order("symbol").order("idx").range(from, from + 999)) as Array<{ idx: string; symbol: string; mcap: number | null }>;
        for (const r of page) { const ccy = CCY[r.idx], m = r.mcap; if (!ccy || m == null || !(m > 0)) continue; const rate = per(ccy); if (ccy === "JPY" ? m >= 1e12 : rate != null && rate > 0 && m / rate >= 1e10) large.set(r.symbol, ccy); }
        if (page.length < 1000) break;
      }
      const by = (c: string) => [...large.values()].filter((x) => x === c).length, lk = rows.filter((r) => r.status === "found" || r.status === "not_found"), done = new Set(lk.map((r) => r.symbol)), looked = lk.length, spent = lk.reduce((a, r) => a + (r.cost_usd ?? 0), 0);
      console.log(`  large companies on the Monitor's lists: ${large.size} (United States ${by("USD")}, Tokyo ${by("JPY")}, Seoul ${by("KRW")}, Hong Kong ${by("HKD")}, Shanghai ${by("CNY")}); companies with at least one move looked up: ${done.size}`);
      if (looked && done.size) console.log(`  so far a finished look-up has cost USD ${(spent / looked).toFixed(2)} and a company looked up has ${(looked / done.size).toFixed(1)} finished marks on average: USD ${(spent / done.size).toFixed(2)} a company`);
    } catch (e) { console.log(`  large companies: could not be counted (${told(e)}; ${HIDDEN})`); }
    const syms = new Map<string, string[]>();
    for (const r of rows) { const a = syms.get(r.symbol) ?? []; a.push(r.status); syms.set(r.symbol, a); }
    for (const [s, st] of [...syms].sort()) console.log(`  ${s}: ${st.length} moves; ${["found", "not_found", "queued", "error"].filter((k) => st.includes(k)).map((k) => `${st.filter((x) => x === k).length} ${k}`).join(", ")}`);
    // what is waiting, move by move: a day (d1), five sessions (w1), a swing within a month (m1)
    const waiting = rows.filter((r) => r.status === "queued");
    for (const s of [...new Set(waiting.map((r) => r.symbol))].sort()) {
      const w = waiting.filter((r) => r.symbol === s);
      console.log(`  ${s} waiting: ${["d1", "w1", "m1"].map((k) => `${w.filter((r) => r.kind === k).length} ${k}`).join(", ")}`);
      for (const r of w) console.log(`    ${r.kind} ${r.from_d ?? "?"} to ${r.d}: ${r.pct == null ? "?" : `${r.pct > 0 ? "+" : ""}${r.pct.toFixed(1)}%`}`);
    }
  });

  await part("edinet", "EDINET DB: stored answers and today's allowance", async () => {
    const rows: Array<{ key: string; fetched_at: string; payload: { used?: number } | null }> = [];
    for (let from = 0; ; from += 1000) { const page = must(await sb.from("asset_cache").select("key,fetched_at,payload->used").like("key", "edb:%").order("key").range(from, from + 999)) as unknown as Array<{ key: string; fetched_at: string; used?: number }>; rows.push(...page.map((r) => ({ key: r.key, fetched_at: r.fetched_at, payload: { used: r.used } }))); if (page.length < 1000) break; }
    const kind = (k: string) => k.split(":")[1];
    console.log(`  stored: ${["id", "earn", "fin", "qs"].map((k) => `${rows.filter((r) => kind(r.key) === k).length} ${k}`).join(", ")} (id = company code, earn = 決算短信, fin = annual statements, qs = single quarters)`);
    const budget = rows.filter((r) => kind(r.key) === "budget").sort((a, b) => b.key.localeCompare(a.key)).slice(0, 4);
    for (const b of budget) console.log(`  requests counted on ${b.key.split(":")[2]} (Japan's day): ${b.payload?.used ?? "?"}`);
    if (!budget.length) console.log("  no request has been counted yet: no Tokyo stock's statements have been asked for from EDINET DB");
  });

  // The server's own code for an instrument's page and a stock's NEWS (supabase/functions/_shared/pagefeed.ts, the
  // reviewer's R2B-03), run here against the live tables after a deploy: the same queries the stock route makes (the
  // market table's row, the stored closes, the calendar with its or(currency.in, country.in), the headline pattern and
  // its fallback, the alerts). Read-only. No quote is asked for (the route asks Yahoo for one; the figures here are the
  // market table's) and no statements: EDINET DB is never asked from here.
  await part("stock", "an instrument's page and a stock's NEWS, read by the server's own code from the live tables (no quote, no EDINET DB)", async () => {
    for (const symbol of ["USDJPY=X", "^TNX", "JGB10Y", "CL=F"]) {
      const def = must(await sb.from("instruments").select(INSTRUMENT_COLS).eq("symbol", symbol).maybeSingle()) as InstrumentDef | null;
      if (!def) { console.log(`  ${symbol}: not in the instruments table`); continue; }
      const h = await hushed(() => instrumentPage({ db: sb, dailyBars: async () => { throw new Error("not asked from here"); } }, symbol, def, null));
      const p = h.v, i = p.instrument, f = p.feed, inTable = !!(await tableRow(sb, symbol));
      console.log(`  ${symbol}: instrument ${i ? "present" : "MISSING"}; units ${i.units}; ${i.official ? "official, " : ""}source ${i.source}; as of ${i.asOfKind ?? "–"} ${i.asOf ?? "–"}; last ${i.last ?? "–"}; ${inTable ? "the market table's row" : "NOT in the market table"}; ${i.history.n} stored closes (${i.history.from ?? "–"} to ${i.history.to ?? "–"})`);
      for (const l of unsaid(h)) console.log(`    ${l}`);
      console.log(`    events ${i.events.rows.length} (${i.events.ccys.join(" and ") || "no currency"})${i.events.error ? `, error (${HIDDEN})` : ""}; headlines ${f.news.length}, alerts ${f.alerts.length}, feed rows ${f.news.length + f.alerts.length}${f.error ? `, error (${HIDDEN})` : ""}; matched by: ${i.matched.join(", ") || "no words"}`);
      // B-27 (I-6): a future's record of contracts, as its page names them (the contract, its last roll, since when)
      const fu = i.futures;
      if (fu) console.log(`    futures: on ${fu.contract ?? "–"} (${fu.month ?? "–"}, expires ${fu.expires ?? "–"}), session ${fu.seen ?? "–"}; last roll ${fu.lastRoll ? `${fu.lastRoll.d} from ${fu.lastRoll.from ?? "a contract no longer listed"} to ${fu.lastRoll.to}, change of contract ${fu.lastRoll.step == null ? "not measured" : `${fu.lastRoll.step.toFixed(2)}%`}` : "none"}; record from ${fu.knownFrom ?? "–"}; ${i.rollsOut ?? 0} roll(s) left out of its volatility and largest moves`);
      else if (symbol.endsWith("=F")) console.log("    futures: NO record of contracts in the answer");
      if (i.matched.length) {
        // whether the live database takes the headline pattern, or the route falls back to plain parts of the title
        const r = await headlineQuery(sb, i.matched, new Date(now - f.days * 86400e3).toISOString(), "pattern");
        console.log(`    the headline pattern: ${r.error ? `REFUSED (${told(r.error)}; ${HIDDEN}); the route asks by plain parts instead` : `accepted, ${(r.data ?? []).length} rows before the page's own rule`}`);
      }
    }
    const h = await hushed(() => feedFor(sb, "7203.T")), f = h.v;
    console.log(`  7203.T (a stock's NEWS only; its statements are not asked for here): headlines ${f.news.length}, alerts ${f.alerts.length}, feed rows ${f.news.length + f.alerts.length}${f.error ? `, error (${HIDDEN})` : ""}`);
    for (const l of unsaid(h)) console.log(`    ${l}`);
  });

  // A results date's mark by the shape of Yahoo's answer (A-37, RM-2; jobs/lib/marks.ts): per list, the stored marks the
  // server's own quote runs wrote since the migration of 22 Nov 2026, then the watchlists' names (every account's
  // together, counts only) and up to 100 members of each list asked now by the server's own request (yahoo.ts `quotes`,
  // one request a list: the source asked directly, as the part "source" does). Numbers only: no name, no account.
  await part("marks", "results dates' marks by the shape of Yahoo's answer (A-37; counts only)", async () => {
    const rows: Array<{ idx: string; symbol: string; earnings_at: string | null; earnings_est: boolean | null; quote_at: string | null }> = [];
    // not TWSE's list (IDX-4a-2, A's Q2): no screen shows it until IDX-10, so its marks are of no use yet, and a watched
    // Taiwan stock is read here by a quote, as WATCHLIST reads it. IDX-10 adds the list here, with its request
    for (let from = 0; ; from += 1000) { const page = must(await sb.from("constituent_stats").select("idx,symbol,earnings_at,earnings_est,quote_at").neq("idx", "TWSE").order("idx").order("symbol").range(from, from + 999)) as typeof rows; rows.push(...page); if (page.length < 1000) break; }
    const lists = [...new Set(rows.map((r) => r.idx))].sort();
    console.log("  stored by the lists' own quote runs (constituent_stats):");
    for (const idx of lists) { const rs = rows.filter((r) => r.idx === idx); console.log(marksLine(idx, countShapes(rs.map((r) => ({ at: r.earnings_at, est: r.earnings_est, pulled: r.quote_at })), MARKS_SINCE), MARKS_SINCE)); }
    // the watchlists' names: a member of a list reads its list's stored row; any other name is asked now
    const wl: Array<{ symbol: string }> = [];
    for (let from = 0; ; from += 1000) { const page = must(await sb.from("watchlists").select("symbol").order("symbol").range(from, from + 999)) as typeof wl; wl.push(...page); if (page.length < 1000) break; }
    const watched = [...new Set(wl.map((w) => w.symbol))];
    const bySym = new Map(rows.map((r) => [r.symbol, r] as const)), members = watched.filter((s) => bySym.has(s)), others = watched.filter((s) => !bySym.has(s));
    console.log(marksLine("watchlists, names on a list (stored)", countShapes(members.map((s) => { const r = bySym.get(s)!; return { at: r.earnings_at, est: r.earnings_est, pulled: r.quote_at }; }), MARKS_SINCE), MARKS_SINCE));
    try {
      const q = others.length ? await quotes(others) : {};
      console.log(marksLine(`watchlists, names on no list (asked now, ${Object.keys(q).length} of ${others.length} answered)`, countShapes(others.filter((s) => q[s]).map((s) => ({ at: q[s].earningsAt, est: q[s].earningsEst })))));
      for (const idx of lists) {
        const sample = rows.filter((r) => r.idx === idx).slice(0, 100).map((r) => r.symbol), a = await quotes(sample);
        console.log(marksLine(`${idx}, asked now (${Object.keys(a).length} of ${sample.length} answered)`, countShapes(sample.filter((s) => a[s]).map((s) => ({ at: a[s].earningsAt, est: a[s].earningsEst })))));
      }
    } catch (e) { console.log(`  asked now: the source did not answer (${told(e)}; ${HIDDEN})`); }
  });

  // The week's first hours (supabase/functions/_shared/feedhealth.ts, weekFirstPrint): what the minute job's own pull
  // got on the last Sunday evenings, from its log rows (job_runs, kept 30 days). Each row says how many of the
  // instruments due answered with a priced bar, and how many one-minute bars of the last 36 hours the answers held
  // (Friday's bars are older than that by Sunday evening, so a count that grows faster than crypto's shows another
  // market printing). Numbers and symbols only. Asked for by name: "sundays".
  if (ONLY.includes("sundays")) await part("sundays", "the minute job on the last Sunday evenings, 20:50 to 00:40 UTC: what its own pull got (numbers only)", async () => {
    const day = 86400e3, today0 = Math.floor(now / day) * day;
    for (let s = today0 - 35 * day; s <= today0; s += day) {
      if (new Date(s).getUTCDay() !== 0) continue;
      const from = s + 20 * 3600e3 + 50 * 60e3, to = s + day + 40 * 60e3;
      if (from > now || now - from > 30 * day) continue;
      const rows = must(await sb.from("job_runs").select("at,ok,detail").eq("job", "tick").gte("at", new Date(from).toISOString()).lt("at", new Date(to).toISOString()).order("at", { ascending: true }).limit(400)) as Array<{ at: string; ok: boolean; detail: string | null }>;
      console.log(`  Sunday ${new Date(s).toISOString().slice(0, 10)}: ${rows.length} runs of the minute job`);
      for (const r of rows) console.log(`    ${r.at.slice(11, 16)} ${r.ok ? "" : "FAILED "}${plain(r.detail, "tick", r.ok).replace(/, table \d+ rows/, "")}`);
    }
  });

  // Yahoo's 429 answers in the list jobs' runs, per UTC day of the last fifteen (IDX-1a-1's counts; jobs/lib/yahoo429.ts):
  // the baseline that index slice 4's load gate asks for (the index pages' work order §6.4), per job and per list. The
  // database is asked for the rows of those jobs alone (job_runs keeps 30 days, the minute job's 1,440 a day among them),
  // in pages of 1,000. Fixed words, the jobs' and lists' names, UTC dates and numbers only: no detail is printed. Asked
  // for by name: "429s" (a gate's look, of about a hundred lines, kept out of the run of every part).
  if (ONLY.includes("429s")) await part("429s", "Yahoo's 429 answers in the list jobs' runs, per UTC day of the last 15 (job_runs; numbers only)", async () => {
    const asked = jobs429(LISTS), from = new Date(since429(now)).toISOString(), rows: Run429[] = [];
    let pages = 0, cut = false;
    // asked again until a page comes back empty (a server may give fewer rows a page than asked), twenty pages at most
    for (let at = 0; ; ) {
      const page = must(await sb.from("job_runs").select("job,at,ok,detail").in("job", asked).gte("at", from).order("id", { ascending: true }).range(at, at + PAGE_429 - 1)) as Run429[];
      pages++; rows.push(...page); at += page.length;
      if (!page.length) break;
      if (pages === PAGES_429) { cut = true; break; }
    }
    for (const l of lines429(rows, { now, lists: LISTS, asked, named, pages, cut })) console.log(l);
  });

  await part("counts", "counts (numbers only)", async () => {
    for (const [t, what] of [["accounts", "rows in accounts"], ["users", "rows in users"], ["watchlists", "watchlist entries"], ["push_subs", "devices subscribed to notifications"], ["notes", "morning notes"], ["reports", "reports"]] as const) {
      const r = await sb.from(t).select("*", { count: "exact", head: true });
      console.log(`  ${what}: ${r.error ? `could not be read (${told(r.error)}; ${HIDDEN})` : r.count}`);
    }
    // the welcome email: how many accounts have had it (numbers only, no address)
    const acc = await sb.from("accounts").select("status,welcomed_at,welcome_tries");
    if (acc.error) console.log(`  welcome email: could not be read (${told(acc.error)}; ${HIDDEN})`);
    else { const rows = (acc.data ?? []) as Array<{ status: string; welcomed_at: string | null; welcome_tries: number | null }>, open = rows.filter((r) => r.status === "active"), had = open.filter((r) => r.welcomed_at), gaveUp = open.filter((r) => !r.welcomed_at && (r.welcome_tries ?? 0) >= 3), last = had.map((r) => r.welcomed_at as string).sort().pop();
      console.log(`  welcome email: ${had.length} of ${open.length} open accounts have had it${last ? ` (the last one ${age(last)})` : ""}; ${open.length - had.length - gaveUp.length} get it at their next sign-in; ${gaveUp.length} given up after three failed sendings`); }
  });

  // The paper portfolio's store (P-1, 21 Nov 2026): the database's own look at its walls (pf_selftest, in the migration
  // 20261121000001_pf_store.sql). It reads no portfolio: as a made-up account it must see nothing. What is printed is
  // counts and one verdict; never an account, a portfolio's name, a note or a figure of any book. This repository's
  // job logs are public.
  // Its verdict is acted on (PV-5): a wall down, or a look that could not be made, ends this run with a failure, so the
  // workflow that runs it turns red (deploy-server runs this part on its own after each deploy). A function the
  // database has just made may take a few seconds to be found by the API: the look is asked up to six times.
  await part("pf", "the paper portfolio's store: who may reach it (counts only)", async () => {
    const w = await pfWalls(sb);   // jobs/lib/pfwalls.ts, which the logic checks run against a stand-in (DC-4)
    for (const l of w.lines) console.log(l);
    if (!w.ok) process.exitCode = 1;
  });

  // The one part that is not read-only, and it runs only when asked for by name ("token"), never with the others:
  // the database asks GitHub to start a run of this same check (its counts part: read-only, no model, no cost) and
  // GitHub's answer is printed. 204 = the stored token works; the run it started appears under Actions > live-check.
  if (ONLY.includes("token")) {
    head("the GitHub token: the database asks GitHub to start a workflow");
    if (stopped) console.log(NOT_ASKED);
    else try {
      const r = await sb.rpc("monitor_dispatch", { p_workflow: "live-check.yml", p_inputs: { only: "counts" } });
      if (r.error) console.log(`  could not ask (${told(r.error)}; ${HIDDEN})`);
      else if (r.data == null) console.log("  no GitHub token is stored in the database: nothing was asked (the repository secret NOTE_DISPATCH_TOKEN, then a run of deploy-server)");
      else {
        const asked = Date.now(); let said = false;
        for (let k = 0; k < 8 && !said; k++) {
          await new Promise((res) => setTimeout(res, 5000));
          const st = await sb.rpc("monitor_dispatch_status");
          const row = ((st.data ?? []) as Array<{ at: string; workflow: string; status: number | null; answer: string | null }>).find((x) => x.workflow === "live-check.yml" && Date.parse(x.at) >= asked - 60000);
          if (st.error) { console.log(`  asked, but the answer could not be read (${told(st.error)}; ${HIDDEN})`); said = true; }
          else if (row && row.status != null) { console.log(`  GitHub answered ${row.status} after ${Math.round((Date.now() - asked) / 1000)} s: ${row.status === 204 ? "accepted. The token stored in the database starts this repository's workflows" : row.status === 401 ? "the token is wrong or has expired" : row.status === 403 || row.status === 404 ? "the token may not start workflows of this repository (it needs Actions: Read and write on this repository)" : "GitHub's answer is kept in the database; not printed: this log is public"}`); said = true; }
        }
        if (!said) console.log("  asked, but GitHub's answer had not arrived after 40 s");
      }
    } catch (e) { console.log(`  could not be done (${told(e)}; ${HIDDEN})`); }
  }
}
main().catch((e) => { console.error(`the live check stopped (${told(e)}; ${HIDDEN})`); process.exit(1); });
