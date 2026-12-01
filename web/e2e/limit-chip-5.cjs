// The LIMIT UP / LIMIT DOWN chip, its fifth part (slice L-4, 1 Dec 2026): EQUITIES ([7]): on a computer at 1440x900 and
// 1280x720 at every text size, at 1179x540 and in the one-screen layout, MOVERS' 7203.T with its chip at the end of NAME,
// the name giving way with an ellipsis (the designer's §3.1), never below its first seven letters; SCREENER's Last cell
// where it has room beside the price, and its filter chips "at limit up" and "at limit down" where the filter line keeps
// its height; every row's box, every cell's and every figure's place and every panel's box as with the switch off on the
// same answers within 0.05 px ([7]); the filters ("1 of N", "0 of N"; none on a US list, [7b]); the sector drawer and the
// hover card ([7c]); in the phone layout and the Home Screen frame at 430, 390 and 320 px the short form 1 px under the
// price's figures, inside the line's own height, the price's right edge where it is, no tap of its own, and the classic
// layout as with the switch off ([7d]); the phone SCREENER's pick "Limit" only where it adds no line to the picks with
// any of its choices, measured in the page's own faces against the room on Order's line, at 430, 390 and 320 px, in the
// Home Screen frame at 320x568 and narrowed from 390 to 320 px ([7g]; L-4 fix 3, GitHub's test-2 of PR #85), and gone,
// the picks no taller and nothing filtered, with the picks' letters forced wide ([7g2]); the next print off the limit ([7e]). The checks are e2e/limit-chip.cjs's, split
// so that each run stays well inside the runner's six minutes.
// Run from web/:  node e2e/run.cjs limit-chip-5
process.env.LIMIT_CHIP_PART = "5";
require("./limit-chip.cjs");
