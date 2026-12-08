// stats-topix's scheduled runs (ST-1, 8 Dec 2026): when today's work counts as done, and the cause of a failure in
// fixed words. Pure, no imports: jobs/stats_deno.ts uses it under Deno, sim/logic.test.ts ([ST]) under Node.
//
// Why: GitHub starts this repository's scheduled runs hours late and on some days not at all. Of the 17 weekdays from
// 16 Nov to 8 Dec 2026, 14 got TOPIX's statistics; on 2 Dec no run was created, on 3 Dec the only run started at 00:21
// UTC and was cancelled at the six-hour limit while it waited for 07:40, and on 4 Dec the run failed after its wait
// (GitHub's run and step times). So the run is asked for more than once a day, and each scheduled run first
// reads job_runs for each list in turn (TOPIX, then TWSE's listed companies since IDX-4a-2): a part of that list
// already done since the day's 07:40 UTC is not done again.

/** The earliest the work may start: 07:40 UTC, 16:40 in Tokyo, an hour and ten minutes after Tokyo's close (two hours
 *  and ten minutes after Taipei's, 05:30 UTC). */
export const DUE_UTC_MIN = 7 * 60 + 40;

/** The start of the day of work a run at `nowMs` belongs to: the latest 07:40 UTC on a Monday to Friday at or before
 *  it, the same for every list. A holiday of a list's market (Tokyo's for TOPIX, Taipei's for TWSE's list) counts as a
 *  weekday like any other: its first run works that list's statistics out again (no new close is booked; the quotes are
 *  read again), as every run on a holiday did before, and the later runs that day do not. A run on a Saturday or a
 *  Sunday belongs to Friday's. */
export function dayStart(nowMs: number): number {
  const DAY = 86400e3;
  for (let d = Math.floor(nowMs / DAY) * DAY; ; d -= DAY) {
    const wd = new Date(d).getUTCDay(), due = d + DUE_UTC_MIN * 60e3;
    if (wd >= 1 && wd <= 5 && due <= nowMs) return due;
  }
}

/** The cause of a failed part in fixed words, for GitHub's public log; the message itself goes to job_runs only. Each
 *  class is named only where the error's own form says it, as this job's code makes it: tallyFailure's note (yahoo.ts),
 *  a request stopped by its own time limit (AbortSignal.timeout's TimeoutError), Yahoo's reads' own words for an answer
 *  that was not 200 (yahoo.ts getJson, quotes, crumb), and the writes' own prefixes (istats.ts upsertStats and the
 *  breadth history). Anything else, a read the database refused among it, is "other". */
export const CAUSES = ["Yahoo answered 429", "Yahoo answered with an error", "no answer in time", "a database write failed", "other"] as const;
export function causeOf(e: unknown): (typeof CAUSES)[number] {
  const name = e && typeof e === "object" && "name" in e ? String((e as { name: unknown }).name) : "", msg = e instanceof Error ? e.message : "";
  if (/^(?:spark|quotes): Yahoo answered 429 \(\d{1,6}\)$/.test(msg)) return "Yahoo answered 429";
  if (name === "TimeoutError") return "no answer in time";
  if (/^(?:yahoo quote: )?HTTP \d{3}(?: rate limited)?$/.test(msg) || /^yahoo: (?:crumb failed \(\d{3}\)|no session cookie)$/.test(msg)) return "Yahoo answered with an error";
  if (/^(?:constituent_stats|breadth_history): /.test(msg)) return "a database write failed";
  return "other";
}
