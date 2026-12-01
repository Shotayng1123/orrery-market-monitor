// The LIMIT UP / LIMIT DOWN chip, its third part (slice L-3b, 30 Nov 2026): KEY DATA's "Daily limits" line on a phone's
// screen ([1c]): the phone layout at 320, 375, 390 and 430 px wide, the Home Screen frame and the classic layout, for
// 7203.T (at its limit), 6758.T (a five-digit base) and 7182.T (not known today): the line's words with JPX's credit on
// the line itself, nothing of the table outside its card or the screen and every other value where it is (the page
// verifier's R-1 of L-3), and a tap that opens the line and its reason whole (R-4). The checks are
// e2e/limit-chip.cjs's, split so that each run stays well inside the runner's six minutes.
// Run from web/:  node e2e/run.cjs limit-chip-3
process.env.LIMIT_CHIP_PART = "3";
require("./limit-chip.cjs");
