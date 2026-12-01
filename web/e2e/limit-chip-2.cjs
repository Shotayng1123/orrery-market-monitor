// The LIMIT UP / LIMIT DOWN chip, its second half (slice L-3 of C/limit-chip-plan.md): WATCHLIST with the switch on as
// with it off ([2]), the classic phone layout's stock page with the switch on as with it off ([3b]), and the stock page's
// chart as tall as with the switch off wherever the chip shows on a phone's screen, the Home Screen frame included
// ([3c]). The checks are e2e/limit-chip.cjs's, which runs the stock page's head and KEY DATA, the card, the next print
// and the switch; split so that each run stays well inside the runner's six minutes (the ledger's L3-T, 30 Nov 2026).
// Run from web/:  node e2e/run.cjs limit-chip-2
process.env.LIMIT_CHIP_PART = "2";
require("./limit-chip.cjs");
