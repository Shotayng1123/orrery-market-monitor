// The layout guard's checks of e2e/layout-guard.cjs, their second half: EQUITIES' MOVERS with IDX-2σb's 1D σ column at
// eleven places and IDX-3c's Contrib. on NASDAQ 100 at ten, each against the same page without it (76 checks). The checks
// are e2e/layout-guard.cjs's, which run alone checks every screen at every size, the alert list, the statements' walks
// and the proofs that it fails (160); split so that each half stays far inside the runner's six minutes on GitHub's
// slower runners (that file's head says why; OFF-5, 20 Dec 2026).
// Run from web/:  node e2e/run.cjs layout-guard-2
process.env.LAYOUT_GUARD_PART = "2";
require("./layout-guard.cjs");
