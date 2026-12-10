// IDX-4b's checks of e2e/standin-words.cjs, their second half: STAND-IN on a phone (the badge after the as-of words under
// EQUITIES' title, the head as tall as with live's as-of line, the classic layout's panels), TAIEX's phone head no
// taller than the tallest of main's seven at every width from 320 to 430 px, and TAIEX's page behind its switch (both
// layouts). The checks are e2e/standin-words.cjs's, which run alone checks STAND-IN on a computer and SHORT INTEREST;
// split so that neither half starts beside e2e/index-room.cjs, which also draws four pages at once (that file's head
// says why; IDX-4b's fix round, 9 and 10 Dec 2026).
// Run from web/:  node e2e/run.cjs standin-words-2
process.env.STANDIN_WORDS_PART = "2";
require("./standin-words.cjs");
