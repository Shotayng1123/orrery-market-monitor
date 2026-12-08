// Runs the constituent statistics (and optionally money flow) for one or more indices with Deno, outside the
// Edge Function's time limits. Same code as the `daily` function; used by GitHub Actions for TOPIX (1,600+
// names) and TWSE's listed companies (about 1,092, since IDX-4a-2) and as a manual fallback for any index.
//   deno run -A jobs/stats_deno.ts TOPIX            statistics (5y closes, breadth history, quotes)
//   deno run -A jobs/stats_deno.ts TOPIX --mflow    net money flow from minute bars as well
// Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
import { computeIndexStats, computeMoneyFlow } from "../supabase/functions/_shared/istats.ts";
import type { IndexId } from "../supabase/functions/_shared/constituents.ts";
import { logRun } from "../supabase/functions/_shared/db.ts";

const args = Deno.args.filter((a) => !a.startsWith("--"));
const mflowOnly = Deno.args.includes("--mflow-only");
const mflow = mflowOnly || Deno.args.includes("--mflow");
const idxs = (args.length ? args : ["TOPIX"]) as IndexId[];
for (const idx of idxs) {
  const t0 = Date.now();
  let job = `stats-actions:${idx}`;   // the run that fails is logged under its own name (until 30 Nov 2026 a money-flow failure was logged as stats-actions)
  try {
    if (!mflowOnly) {
      const detail = await computeIndexStats(idx, (s) => console.log("  " + s));
      console.log(`stats ${detail}`);
      await logRun(job, true, detail, t0);
    }
    job = `mflow-actions:${idx}`;
    if (mflow) { const d2 = await computeMoneyFlow(idx, (s) => console.log("  " + s)); console.log(`mflow ${d2}`); await logRun(job, true, d2, t0); }
  } catch (e) {
    // GitHub's log of this job is public: it gets fixed words, never the error's own message (a failed request's message
    // can carry the address, and with it Yahoo's crumb: LOG-1, IDX-1a-1). The message goes to job_runs, which is private.
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`${idx}: failed`);
    await logRun(job, false, msg, t0);
    Deno.exitCode = 1;
  }
}
