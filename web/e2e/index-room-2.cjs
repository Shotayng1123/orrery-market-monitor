// IDX-1a-3's checks of e2e/index-room.cjs, their second half: the link in panel 01's head and the count on the strip at
// 1280x720 (text AUTO, S, M, L and XL, the scrolling and the one-screen layout), INTRADAY, with every face DejaVu Sans
// and with every letter 0.5 px wider, and a server from before IDX-1a-1 (21 checks). The checks are
// e2e/index-room.cjs's, which run alone checks the layouts at 1440x900 and 1366x768; split so that each half stays far
// inside the runner's six minutes on GitHub's slower runners (that file's head says why; OFF-1, 10 Dec 2026).
// Run from web/:  node e2e/run.cjs index-room-2
process.env.INDEX_ROOM_PART = "2";
require("./index-room.cjs");
