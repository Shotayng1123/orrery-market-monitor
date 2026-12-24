// The LIMIT UP / LIMIT DOWN chip, EQUITIES' second suite (slice L-4, 1 Dec 2026; a suite of its own since CI-2, 23 Dec
// 2026): in the phone layout and the Home Screen frame at 430, 390 and 320 px the short form 1 px under the price's
// figures, inside the line's own height, the price's right edge where it is, no tap of its own, and the classic layout
// as with the switch off ([7d]); a 37-letter name at the limit in MOVERS and the sector drawer, the chip only beside
// the whole name ([7f]; the PM's B-1 of L-4); the phone SCREENER's pick "Limit" only where it adds no line to the picks
// with any of its choices, measured in the page's own faces against the room on Order's line, at 430, 390 and 320 px,
// in the Home Screen frame at 320x568 and narrowed from 390 to 320 px ([7g]; L-4 fix 3, GitHub's test-2 of PR #85), and
// gone, the picks no taller and nothing filtered, with the picks' letters forced wide ([7g2]); the next print off the
// limit ([7e]): 67 checks. The checks are e2e/limit-chip.cjs's. Until CI-2 they were the end of e2e/limit-chip-5.cjs,
// which with them took 207 to 334 s of the runner's six minutes in GitHub's part-2 jobs of 23 Dec 2026 (334 s in CI-1's
// test-2, ba988e2), where a first try stopped at six minutes is tried again at once; so its sections are two suites,
// whole sections moved and no check added or left out, which took 80.7 to 102.4 s (limit-chip-5) and 85.1 to 98.2 s
// (this one) on a four-core machine on 23 Dec, where the whole took 166.0 to 194.4 s (README.md, "Tests").
// Run from web/:  node e2e/run.cjs limit-chip-8
process.env.LIMIT_CHIP_PART = "8";
require("./limit-chip.cjs");
