// NET-5's checks of e2e/back-online.cjs (21 Dec 2026), its second part: the paper book's one order, the notifications
// window and its offer on the phone's watchlist, the manager's list of accounts, and the two search boxes, each asked again
// when the connection comes back where its read got no answer, Enter and ADD guessing nothing, the storm guards, the checks
// of NET-5's first review, and those of its second (two readers of one thing, a refused order's read, a closed window, the
// search boxes listing only the names for what is typed), and those of its re-check (an order's page keeping no answer
// through a failure, the same search asked again, ADD and Escape on both add boxes, a lookup failing after the phone's
// field was left), and those of the last check of them (a lost turn read keeping the order, an arrow while "searching …",
// ADD with the top box focused, Add pressed while the phone's lookup was out, a press from the phone's keyboard taken back
// by leaving the field): 73 checks. The checks are e2e/back-online.cjs's, which run alone
// checks NET-2 to NET-4 (74);
// split so that each part stays far inside the runner's six minutes on GitHub's runners (that file's BACK_ONLINE_PART
// says why).
// Run from web/:  node e2e/run.cjs back-online-2
process.env.BACK_ONLINE_PART = "2";
require("./back-online.cjs");
