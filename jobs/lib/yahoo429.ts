// Yahoo's 429 answers in the list jobs' runs, per UTC day: the live check's part "429s" (jobs/live_check.ts), the
// baseline that index slice 4's load gate asks for (the index pages' work order §6.4: "slice 4 merges after slice 1's
// detail lines cover five weekdays on live; those per-list 429 counts are written in slice 4's plan as the baseline").
//
// Since IDX-1a-1 (30 Nov 2026) each list job counts Yahoo's 429 answers in its own run, and job_runs keeps the count in
// one of two clauses, both written by supabase/functions/_shared/yahoo.ts and nowhere else:
//   tallyTail     ", Yahoo 429s N" at the very end of a run's detail (istats.ts computeIndexStats and refreshQuotes,
//                 daily/index.ts sectorsJob: every detail they return ends with it);
//   tallyFailure  "‹what›: Yahoo answered 429 (N)" as a failed run's whole detail, where a Yahoo read failed after a
//                 429 in that run ("spark" or "quotes" from istats.ts, "profiles" from daily/index.ts sectorsJob).
// They are logged as daily:stats, daily:flow, daily:mflow and daily:sectors (the server's daily frame, `daily:${job}`),
// stats-actions:‹list› and mflow-actions:‹list› (jobs/stats_deno.ts), relay:‹job›:‹list› (jobs/relay_deno.ts runJobs).
// A count is read only from those two clauses, each held to its place (the end of an ok run's detail; a failed run's
// whole detail), so no other number of a detail is read: not ", 12 removed", not a date's "=3", not a symbol's digits.
// A run with neither (one from before IDX-1a-1, one that stood down while the relay wrote prices, a failure with its own
// message) has no count, which is never taken for 0.
// What this file gives back to print is fixed words, the jobs' and lists' names as the jobs write them, UTC dates and
// numbers: never a detail's text (the live check's log is public; job_runs keeps errors' own messages).

export type Run429 = { job: string; at: string; ok: boolean; detail: string | null };

/** The UTC days read (today's so far and the fourteen before it), and the reading's pages. */
export const DAYS_429 = 15, PAGE_429 = 1000, PAGES_429 = 20;

/** The jobs whose runs carry the count: the list jobs (jobs/live_check.ts LIST: daily:stats|flow|mflow,
 *  relay:stats|flow|mflow:‹list›, stats-actions:‹list›, mflow-actions:‹list›) and daily:sectors. Asked for by name, so
 *  the database answers with their rows alone (never the minute job's 1,440 a day). */
export const jobs429 = (lists: readonly string[]): string[] => [
  "daily:stats", "daily:flow", "daily:mflow", "daily:sectors",
  ...["stats", "flow", "mflow"].flatMap((j) => lists.map((l) => `relay:${j}:${l}`)),
  ...["stats", "mflow"].flatMap((j) => lists.map((l) => `${j}-actions:${l}`)),
];

const TAIL = /, Yahoo 429s (\d{1,6})$/, NOTE_LIST = /^(?:spark|quotes): Yahoo answered 429 \((\d{1,6})\)$/, NOTE_SECTORS = /^profiles: Yahoo answered 429 \((\d{1,6})\)$/;
/** A run's count of Yahoo's 429 answers, or null where its row carries neither clause: an ok run's detail that ends
 *  ", Yahoo 429s N", or a failed run's whole detail "‹what›: Yahoo answered 429 (N)" ("profiles" for daily:sectors,
 *  "spark" or "quotes" for the list jobs, as each writes it). */
export function count429(job: string, ok: boolean, detail: string | null | undefined): number | null {
  if (typeof detail !== "string") return null;
  const m = (ok ? TAIL : job === "daily:sectors" ? NOTE_SECTORS : NOTE_LIST).exec(detail);
  return m ? Number(m[1]) : null;
}

/** The list a run names: in its job's name (relay:‹job›:‹list›, ‹job›-actions:‹list›), or, for daily:stats, daily:flow and
 *  daily:mflow, at the head of a run that went through ("‹list›: …", istats.ts). Null where none of `lists` is named: a
 *  failed daily run (its note names none), one that stood down, and every run of daily:sectors (its detail names none). */
export function listOf(job: string, ok: boolean, detail: string | null | undefined, lists: readonly string[]): string | null {
  const own = /^(?:relay:(?:stats|flow|mflow)|(?:stats|mflow)-actions):([A-Z0-9]{2,12})$/.exec(job)?.[1];
  if (own) return lists.includes(own) ? own : null;
  if (!ok || typeof detail !== "string" || !/^daily:(?:stats|flow|mflow)$/.test(job)) return null;
  const head = /^([A-Z0-9]{2,12}): /.exec(detail)?.[1];
  return head && lists.includes(head) ? head : null;
}

const DAY = 86400e3, DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** The UTC date of a time as the database gives it (any offset), or null where it is not a time. */
export const utcDay = (at: string): string | null => { const ms = Date.parse(at); return Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : null; };
/** The first moment of the days read: 00:00 UTC fourteen days before today's. */
export const since429 = (now: number): number => Math.floor(now / DAY) * DAY - (DAYS_429 - 1) * DAY;

type Cell = { runs: number; counted: number; sum: number; max: number; failed: number };

/** The part's lines: for each job that ran, one line per UTC weekday of the days read (a Saturday or a Sunday only when a
 *  run happened on it) and its last five full weekdays with counts; then the same five for each list, and for the runs
 *  that name no list. `named` is the live check's own (a name as the jobs write it, or fixed words). */
export function lines429(rows: readonly Run429[], o: { now: number; lists: readonly string[]; asked: readonly string[]; named: (s: string) => string; pages: number; cut: boolean }): string[] {
  const from0 = since429(o.now), days = Array.from({ length: DAYS_429 }, (_, k) => new Date(from0 + k * DAY).toISOString().slice(0, 10)), today = days[days.length - 1];
  const wd = (d: string): number => new Date(`${d}T00:00:00Z`).getUTCDay(), weekday = (d: string): boolean => wd(d) >= 1 && wd(d) <= 5;
  const byJob = new Map<string, Map<string, Cell>>(), byList = new Map<string, Map<string, Cell>>(), NONE = " none";
  const put = (m: Map<string, Map<string, Cell>>, key: string, d: string, ok: boolean, n: number | null): void => {
    const dm = m.get(key) ?? new Map<string, Cell>(); m.set(key, dm);
    const c = dm.get(d) ?? { runs: 0, counted: 0, sum: 0, max: 0, failed: 0 }; dm.set(d, c);
    c.runs++; if (!ok) c.failed++;
    if (n != null) { c.counted++; c.sum += n; c.max = Math.max(c.max, n); }
  };
  let left = 0;
  for (const r of rows) {
    const d = utcDay(r.at);
    if (!d || !days.includes(d) || !o.asked.includes(r.job)) { left++; continue; }
    const n = count429(r.job, r.ok, r.detail);
    put(byJob, r.job, d, r.ok, n);
    put(byList, listOf(r.job, r.ok, r.detail, o.lists) ?? NONE, d, r.ok, n);
  }
  const full = days.filter((d) => d < today && weekday(d));
  const five = (dm: Map<string, Cell> | undefined): string => {
    const got = full.filter((d) => (dm?.get(d)?.counted ?? 0) > 0).slice(-5);
    if (!dm || !got.length) return "no full weekday with counts";
    const sums = got.map((d) => { const c = dm.get(d)!, k = c.runs - c.counted; return `${d} ${c.sum}${k ? ` (${k} run${k === 1 ? "" : "s"} without a count)` : ""}`; });
    return `${got.length === 5 ? "the last five full weekdays with counts" : `only ${got.length} full weekday${got.length === 1 ? "" : "s"} with counts`}: ${sums.join(", ")}; the largest ${Math.max(...got.map((d) => dm.get(d)!.sum))}`;
  };
  const dayLine = (d: string, c: Cell | undefined): string | null => {
    const head = `    ${d} ${DOW[wd(d)]}${d === today ? " (today, so far)" : ""}: `;
    if (!c) return weekday(d) ? `${head}no runs` : null;
    return `${head}${c.runs} runs, ${c.counted} with a count, ${c.counted ? `${c.sum} 429s in all, ${c.max} at most in one run, ${c.failed} failed` : `${c.failed} failed; no run carries a count, so the 429s of this day are not known`}`;
  };
  const ran = [...byJob.keys()].sort();
  const out = [
    `  ${rows.length} runs read (${o.pages} request${o.pages === 1 ? "" : "s"} of at most ${PAGE_429} rows) of the ${o.asked.length} jobs whose runs carry the count, from ${days[0]} 00:00 UTC (${DAYS_429} UTC days, today's so far); ${ran.length} of those jobs ran`,
    ...(o.cut ? [`  the reading stopped at ${PAGES_429} requests: any runs after these are not counted below`] : []),
    ...(left ? [`  left out: ${left} row${left === 1 ? "" : "s"} outside these days or of another job`] : []),
  ];
  for (const job of ran) {
    const dm = byJob.get(job)!;
    out.push(`  ${o.named(job)}`, ...days.flatMap((d) => dayLine(d, dm.get(d)) ?? []), `    ${five(dm)}`);
  }
  if (!ran.length) out.push("  no run of these jobs in these days");
  out.push("  per list (its runs: by the job's name, or by the head of a run of daily:stats, daily:flow or daily:mflow that went through):");
  for (const l of [...o.lists].sort()) out.push(`    ${o.named(l)}: ${byList.has(l) ? five(byList.get(l)) : "no run names it in these days"}`);
  out.push(`    no list named (every run of daily:sectors; a failed or stood-down run of daily:stats, daily:flow or daily:mflow): ${byList.has(NONE) ? five(byList.get(NONE)) : "no such run in these days"}`);
  return out;
}
