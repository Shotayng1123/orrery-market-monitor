// The LIMIT UP / LIMIT DOWN chip, its fifth part (slice L-4, 1 Dec 2026): EQUITIES on a computer ([7]): at 1440x900 and
// 1280x720 at every text size, at 1179x540 and in the one-screen layout, MOVERS' 7203.T with its chip at the end of
// NAME, beside the whole name only (the PM's B-1 of L-4); SCREENER's Last cell where it has room beside the price, and
// its filter chips "at limit up" and "at limit down" where the filter line keeps its height; every row's box, every
// cell's and every figure's place and every panel's box as with the switch off on the same answers within 0.05 px
// ([7]); the filters ("1 of N", "0 of N"; none on a US list, [7b]); the sector drawer and the hover card ([7c]): 111
// checks. The checks are e2e/limit-chip.cjs's, split so that each run stays well inside the runner's six minutes. Until
// CI-2 (23 Dec 2026) this suite also ran [7d], [7f], [7g] and [7e], which e2e/limit-chip-8.cjs runs since (178 checks
// in all): it took 207 to 334 s of its six minutes in GitHub's part-2 jobs of 23 Dec 2026, 334 s in CI-1's test-2
// (ba988e2), where a first try stopped at six minutes is tried again at once; so its sections are two suites, whole
// sections moved and no check added or left out, which took 80.7 to 102.4 s (this one) and 85.1 to 98.2 s on a
// four-core machine on 23 Dec, where the whole took 166.0 to 194.4 s (README.md, "Tests").
// Run from web/:  node e2e/run.cjs limit-chip-5
process.env.LIMIT_CHIP_PART = "5";
require("./limit-chip.cjs");
