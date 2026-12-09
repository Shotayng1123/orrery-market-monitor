// Runs the constituent statistics (and optionally money flow) for one or more indices with Deno, outside the
// Edge Function's time limits. Same code as the `daily` function; used by GitHub Actions for TOPIX (1,600+
// names) and TWSE's listed companies (about 1,092, since IDX-4a-2) and as a manual fallback for any index.
//   deno run -A jobs/stats_deno.ts TOPIX            statistics (5y closes, breadth history, quotes)
//   deno run -A jobs/stats_deno.ts TOPIX --mflow    net money flow from minute bars as well
//   --if-missing    stats-topix's scheduled runs (ST-1): a part job_runs logs as done since the day's 07:40 UTC
//                   (jobs/lib/statsrun.ts dayStart) is not done again
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
import { computeIndexStats, computeMoneyFlow } from "../supabase/functions/_shared/istats.ts";
import type { IndexId } from "../supabase/functions/_shared/constituents.ts";
import { db, logRun } from "../supabase/functions/_shared/db.ts";
import { causeOf, dayStart } from "./lib/statsrun.ts";

const args = Deno.args.filter((a) => !a.startsWith("--"));
const mflowOnly = Deno.args.includes("--mflow-only");
const wantFlow = mflowOnly || Deno.args.includes("--mflow");
const ifMissing = Deno.args.includes("--if-missing");
const idxs = (args.length ? args : ["TOPIX"]) as IndexId[];

/** The jobs of `names` logged as done (ok) since `since`, read through the job's own service-role client; null where
 *  job_runs cannot be read (the parts are then done again, as every run did before). */
async function doneSince(names: string[], since: number): Promise<Set<string> | null> {
  try {
    const { data, error } = await db.from("job_runs").select("job").in("job", names).eq("ok", true).gte("at", new Date(since).toISOString());
    return error ? null : new Set(((data ?? []) as Array<{ job: string }>).map((r) => r.job));
  } catch { return null; }
}

for (const idx of idxs) {
  // a scheduled run does only the parts not yet done since the day's 07:40 UTC, and says which it leaves out; without
  // --if-missing both are done
  const since = dayStart(Date.now()), done = ifMissing ? await doneSince([`stats-actions:${idx}`, `mflow-actions:${idx}`], since) : new Set<string>();
  if (done === null) console.log(`${idx}: today's runs could not be read, so the work is done again`);
  const stats = !mflowOnly && !done?.has(`stats-actions:${idx}`), mflow = wantFlow && !done?.has(`mflow-actions:${idx}`);
  if (ifMissing && done !== null && done.size > 0) {
    if (!stats && !mflow) { console.log(`${idx}: already written since ${new Date(since).toISOString()}: nothing to do`); continue; }
    if (!stats) console.log(`${idx}: statistics already written since ${new Date(since).toISOString()}: money flow only`);
    else if (!mflow && wantFlow) console.log(`${idx}: money flow already written since ${new Date(since).toISOString()}: statistics only`);
  }
  const t0 = Date.now();   // after the read of job_runs: the time logged (job_runs.ms) is the work's own, as before ST-1
  let job = `stats-actions:${idx}`;   // the run that fails is logged under its own name (until 30 Nov 2026 a money-flow failure was logged as stats-actions)
  try {
    if (stats) {
      const detail = await computeIndexStats(idx, (s) => console.log("  " + s));
      console.log(`stats ${detail}`);
      await logRun(job, true, detail, t0);
    }
    job = `mflow-actions:${idx}`;
    if (mflow) { const d2 = await computeMoneyFlow(idx, (s) => console.log("  " + s)); console.log(`mflow ${d2}`); await logRun(job, true, d2, t0); }
  } catch (e) {
    // GitHub's log of this job is public: it gets fixed words, never the error's own message (a failed request's message
    // can carry the address, and with it Yahoo's crumb: LOG-1, IDX-1a-1). The message goes to job_runs, which is private;
    // the next line names its class in fixed words (jobs/lib/statsrun.ts causeOf, ST-1).
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`${idx}: failed`);
    console.error(`${idx}: cause: ${causeOf(e)}`);
    await logRun(job, false, msg, t0);
    Deno.exitCode = 1;
  }
}
