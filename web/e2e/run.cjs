#!/usr/bin/env node
// The browser checks of the web app, in one command (Shota, 18 Nov 2026). From web/:
//
//   node e2e/run.cjs                          every suite
//   node e2e/run.cjs offline notifications    only these (names as in SUITES below)
//   node e2e/run.cjs --serial                 one suite at a time (default: up to three at once, two of the dev
//                                             servers' suites and one of the built site's; parts 1, 3 and 4 have
//                                             none of those)
//   node e2e/run.cjs --part=1                 one of the four parts GitHub runs as jobs of their own (deploy-web.yml):
//   node e2e/run.cjs --part=2                 PART_ONE below, PART_TWO (the built site's suites among them),
//   node e2e/run.cjs --part=3                 PART_THREE, and every suite in none of the three lists (a suite added
//   node e2e/run.cjs --part=4                 later runs there)
//   node e2e/run.cjs --list [--part=N] [suite …]   each part's suites in the order they run; nothing is started
//   E2E_PLACEMENT=installed node e2e/run.cjs  the same with letters placed as on the engineer's machine (fractional
//                                             widths): e2e/placement.cjs, which this runner loads into every suite;
//                                             E2E_PLACEMENT=github, or none, leaves the browser's own placement
//
// GitHub runs each part in both letter placements, eight jobs that a publish needs all of (deploy-web.yml; both ways
// since slice 8 of 23 Nov 2026, three parts since 8 Dec 2026, four since CI-2 of 23 Dec 2026): a slice is checked both
// ways there, and the engineer's whole run as installed is no longer needed for it. README.md ("Tests") says what each
// of GitHub's jobs draws in and how each is drawn again here.
//
// The runner starts the servers the chosen suites need, runs the suites, tries a failed one once more, prints
// one line per suite (with the failed lines of a first try that the second try passed) and exits with 1 if any
// failed twice. Nothing here needs the real API or a sign-in:
//   mock     5179  dev server with the in-page mock feed, no sign-in
//   standin  5181  dev server, no sign-in; API calls are answered by the suite (e2e/harness.cjs)
//   gate     5183  dev server with the real sign-in screen; API calls answered by the suite
//   built    5187  the site as published (a build in e2e/.dist), for what only a built site has: the service
//                  worker, version.json. Suites that rewrite its files run one after another.
//   (offline starts one more server of its own, on 5189: an update of the worker, live's and then this site's, on one origin)
// A dev server already answering on its port is used as it is. Logs and screenshots go to e2e/.out (git-ignored),
// with e2e/.out/run.json, this run's record (its placement and part, each suite's part and the try that decided it),
// from which e2e/widths.cjs prints the widths the suites measured (each of GitHub's browser jobs does after its run).
const { spawn, spawnSync } = require("child_process"), fs = require("fs"), http = require("http"), path = require("path");
// the letter placement: read and held to "installed", "github" or none here, before any server starts, and loaded
// into every suite below (a misspelt E2E_PLACEMENT stops the run at once)
const PLACEMENT = path.join(__dirname, "placement.cjs");
require(PLACEMENT);
const placed = globalThis[Symbol.for("orrery.e2e.placement")];
const WEB = path.join(__dirname, ".."), OUT = path.join(__dirname, ".out"), DIST = path.join(__dirname, ".dist"), VITE = path.join(WEB, "node_modules", "vite", "bin", "vite.js");
const BASE = "/orrery-market-monitor/";
const SERVERS = {
  mock: { port: 5179, env: { VITE_DEV_MOCK: "1", VITE_DEV_BYPASS: "1" } },
  standin: { port: 5181, env: { VITE_DEV_BYPASS: "1", VITE_API_URL: "http://localhost:5181/fakeapi" } },
  gate: { port: 5183, env: { VITE_API_URL: "http://localhost:5183/fakeapi" } },
  built: { port: 5187, env: { VITE_API_URL: "http://localhost:5187/fakeapi" } },
};
const SUITES = [
  { name: "research", needs: ["standin"] },
  { name: "failed-titles", needs: ["standin"] },
  // ERR-2 (22 Dec 2026): a box with nothing to draw says "Not read" over its read's failure and "Loading" while the read is
  // on its way (EQUITIES, RATES & FX, MARKETS, NEWS, WATCHLIST, RESEARCH); in part 3, as every suite named in neither list
  // (about 60 s on the engineer's machine; 118 s with FOLLOW-1's and FOLLOW-2's checks, 162 s with FOLLOW-3's, 24 Dec
  // 2026: no count over a read on its way or failed, each count kept over a re-read; and 170 s with FOLLOW-3's and its
  // review's, 24 Dec 2026: UPD at the newest payload's arrival, the curve tiles once read with none; and 180 s with the
  // fourth re-check of its review's, 24 Dec 2026: the alert line's list's head as tall as once read)
  { name: "empty-titles", needs: ["standin"] },
  // STALE-1 (21 Dec 2026): the data on hand is the request's own (RESEARCH's piece, the stock page's symbol, WORKING
  // ORDERS and one order's page after a cancel); in part 3, as every suite named in neither list (about 80 s on the
  // engineer's machine)
  { name: "stale-switch", needs: ["standin"] },
  // the review of STALE-1 (21 Dec 2026): its fixes, each checked so it fails on STALE-1 as first written or, where the
  // fault is older, on main (NEWS's bar while another category is asked, RESEARCH's, a panel's own answers where the device
  // keeps nothing, the hover card, WORKING ORDERS' hold and lines, one order's page after a cancel); in part 3 beside
  // stale-switch, as every suite named in neither list (about 75 s alone where it was written; about 105 s with the checks
  // of its re-check, 22 Dec 2026: the book's page and the list of books over a refused re-read, the hold as the markets
  // line or the book's line goes, and a computer's drawer, which no line holds; with its final review's, 32 checks, about
  // 121 s here and 126 to 132 s on GitHub, b2a36a3's runs); since CI-1 (23 Dec 2026, below) in part 1, beside
  // pf-refused at the part's start, against its fresh servers (in part 3 the 5th suite; 119 to 128 s in part 3's jobs
  // of 38b1ff9 to 31f81e1, 130 s in part 1's of #137's run)
  { name: "stale-review", needs: ["standin"] },
  // PF-R (22 Dec 2026): the paper book's reads the server refuses over a fresh answer (their lines and the bar), asked again
  // at the next refresh and where another refused part is answered, the book's line holding WORKING ORDERS, and one order's
  // read answering it cancelled; in part 3 beside the two above, as every suite named in neither list (71 and 74 s on the
  // engineer's machine in two runs alone, 92 s beside another suite); since CI-1 (23 Dec 2026, below) in part 1 beside
  // stale-review, as in part 3 before, but at the part's start now (in part 3 the 6th suite; 80 to 98 s in part 3's
  // jobs of 38b1ff9 to 31f81e1, 98 and 100 s in part 1's of #137's run)
  { name: "pf-refused", needs: ["standin"] },
  { name: "dropdowns", needs: ["mock", "standin"] },
  { name: "classic-phone", needs: ["standin"] },
  { name: "calendar-default", needs: ["standin"] },
  { name: "phone-market", needs: ["mock"] },
  { name: "phone-news-research", needs: ["standin"] },
  { name: "phone-equities", needs: ["mock"] },
  { name: "index-room", needs: ["mock"] },
  { name: "standin-words", needs: ["mock"] },
  { name: "phone-rates-watchlist-stock", needs: ["mock", "standin"] },
  { name: "stock-page", needs: ["mock", "standin"] },
  { name: "stock-news-links", needs: ["mock", "standin"] },
  { name: "stock-moves-periods", needs: ["mock"] },
  { name: "phone-default", needs: ["mock", "gate"] },
  { name: "accounts", needs: ["gate"] },
  { name: "install-hint", needs: ["mock"] },
  { name: "tab-guard", needs: ["mock"] },
  { name: "welcome-mail", needs: ["mock"] },
  { name: "stale-feed", needs: ["standin"] },
  { name: "opening", needs: ["mock", "standin"] },
  { name: "chart-pointer", needs: ["mock"] },
  { name: "units-labels", needs: ["mock", "standin"] },
  { name: "one-format", needs: ["mock", "standin"] },
  { name: "layout-guard", needs: ["mock"] },
  { name: "layout-guard-2", needs: ["mock"] },
  // STALE-2 (22 Dec 2026) and its checks: a 404 over kept copies, the answers of a request heard by every panel asking it,
  // and EQUITIES' statistics named by their own list. They were the end of stale-review, which with them took 277 to 285 s
  // on the engineer's machine and 312 to 318 s of its 360 on GitHub (60 checks, 0ba16cb's runs); a suite of their own
  // (29 checks: about 168 s here and 174 to 179 s on GitHub, b2a36a3's runs; 30 with its tenth check's, about 178 s here),
  // in part 2, the lightest part (its jobs 975 to 979 s of suites with 0ba16cb, part 3's
  // 1,479 to 1,533 s), after layout-guard-2 (so it starts once phone-equities, three pages at once, has ended)
  { name: "stale-review-2", needs: ["standin"] },
  { name: "layout-guard-instruments", needs: ["mock"] },
  { name: "instrument-pages", needs: ["mock", "standin"] },
  { name: "nothing-cut", needs: ["mock", "standin"] },
  { name: "update-bar", needs: ["mock", "built"] },
  { name: "offline", needs: ["mock", "built"] },
  { name: "notifications", needs: ["mock", "built"] },
  { name: "local-copy", needs: ["mock", "built"] },
  { name: "tour", needs: ["mock", "built"] },
  // NET-2 (21 Dec 2026): the connection's return never missed (App.tsx's "online" during a refresh, useApi's failure in
  // hand before BACK_EVENT); on the built site, whose opening plays in the Home Screen app; in PART_TWO with the built
  // site's other suites (part 3 builds no site). NET-3 (21 Dec 2026): its checks grew from 26 to 58 and its time on the
  // engineer's machine from 65 s to 140 s (part 2's suites took 929 s and 961 s in pull request #122's jobs, before it;
  // 971 s and 1,058 s with its first 51 checks, back-online 124 s and 125 s there; 954 s and 1,157 s with 57, back-online
  // 135 s and 140 s; 969 s and 1,185 s with 58, back-online 139 s and 145 s). WS-2 (21 Dec 2026): 66 checks, 165 s
  // here (63 in pull request #124's first run: back-online 152 s and 153 s, part 2's suites 973 s and 961 s; 65 in its
  // second: 168 s and 167 s, 980 s and 964 s; 66 in its last: 165 s and 166 s, 995 s and 1,051 s). NET-4 (21 Dec
  // 2026): 74 checks, 176 s here (71 in pull request #125's first run: back-online 169 s and 170 s, part 2's suites
  // 1,051 s and 1,132 s; 73 in its second: 179 s and 177 s, 1,164 s and 1,056 s)
  { name: "back-online", needs: ["built"] },
  // NET-5 (21 Dec 2026): NET-5's checks of back-online.cjs, a suite of their own (its BACK_ONLINE_PART says why)
  { name: "back-online-2", needs: ["built"] },
  { name: "sigma-moves", needs: ["mock", "standin"] },
  { name: "page-top", needs: ["mock", "standin"] },
  { name: "results-dates", needs: ["mock", "standin"] },
  { name: "opens", needs: ["mock", "standin"] },
  { name: "layout-guard-closed", needs: ["mock"] },
  { name: "morning", needs: ["mock", "standin"] },
  { name: "phone-first", needs: ["mock", "standin"] },
  { name: "shut-reasons", needs: ["mock", "standin"] },
  { name: "nav-hold", needs: ["mock", "standin"] },
  { name: "header", needs: ["mock"] },
  { name: "header-sizes", needs: ["mock"] },
  { name: "header-wide", needs: ["mock"] },
  { name: "index-room-2", needs: ["mock"] },
  { name: "portfolio", needs: ["mock", "standin"] },
  { name: "phone-portfolio", needs: ["mock"] },
  { name: "layout-guard-portfolio", needs: ["mock"] },
  { name: "portfolio-accounts", needs: ["mock", "gate"] },
  { name: "source-lines", needs: ["mock"] },
  { name: "source-lines-fit", needs: ["mock"] },
  { name: "source-lines-min", needs: ["mock"] },
  { name: "stock-line", needs: ["mock"] },
  { name: "portfolio-fixes", needs: ["mock"] },
  { name: "pf-ticket", needs: ["mock"] },
  { name: "pf-orders", needs: ["mock"] },
  { name: "pf-sessions", needs: ["mock"] },
  { name: "pf-volume", needs: ["mock"] },
  { name: "pf-verdicts-forms", needs: ["mock"] },
  { name: "pf-verdicts-settings", needs: ["mock"] },
  { name: "letter-placement", needs: [] },
  { name: "pf-preview", needs: ["mock"] },
  { name: "phone-frame", needs: ["mock", "gate"] },
  // PHONE-1 (22 Dec 2026): a name's page's own "‹ Back", NEWS's, EQUITIES' and WATCHLIST's lists after Back, and the
  // menu's chips, Help's CLOSE and a RESEARCH piece's sources at 44 x 44 px on a phone (the stand-in server for the
  // earlier stock page's Back); in part 3, as every suite named in neither list, after phone-frame: standin-words-2
  // stays second to last (about 100 s on the engineer's machine)
  { name: "phone-back", needs: ["mock", "standin"] },
  { name: "limit-chip", needs: ["mock"] },
  { name: "limit-chip-2", needs: ["mock"] },
  { name: "limit-chip-3", needs: ["mock"] },
  { name: "limit-chip-4", needs: ["mock"] },
  // L-4 (1 Dec 2026): EQUITIES' chip; since CI-2 (23 Dec 2026, below) [7], [7b] and [7c] of e2e/limit-chip.cjs (EQUITIES
  // on a computer, 111), in part 4, and limit-chip-8 [7d], [7f], [7g] and [7e] (the phone's screen, the long name at
  // computer sizes, the phone SCREENER's pick and the next print on a computer and a phone, 67)
  { name: "limit-chip-5", needs: ["mock"] },
  { name: "limit-chip-6", needs: ["mock"] },
  { name: "limit-chip-7", needs: ["mock"] },
  { name: "standin-words-2", needs: ["mock"] },
  { name: "tab-top", needs: ["mock"] },
  { name: "key-volume", needs: ["mock", "standin"] },
  // CI-2 (23 Dec 2026, below): limit-chip-5's other checks ([7d], [7f], [7g] and [7e] of e2e/limit-chip.cjs: EQUITIES
  // on a phone's screen, a long name at the limit, the phone SCREENER's pick and the next print; 67), a suite of their
  // own, in part 2, where limit-chip-5 ran; last here, so part 2 starts it last, after tab-top
  { name: "limit-chip-8", needs: ["mock"] },
];
// The publish's browser checks run on GitHub in parts, each part a job with its own 30-minute limit in each letter
// placement (deploy-web.yml). At the fixes after the final review of pull request #50 the one job took 25 min 17 s of
// its 30 (run 45080955695, 22 Nov 2026), so the suites ran in two parts: PART_ONE, about half of the suites' time then,
// and part 2 every other suite. By 1 Dec 2026 part 2's jobs took 25.6 to 30.2 min (runs 46674226602, 46685321328,
// 46709159864, 46714674187) and part 1's 14.2 to 17.6, and on main's run 46714674187 test-2-installed was stopped at
// its 30 minutes with 41 of its 42 suites passed, so the site was not published. So since 8 Dec 2026 that part 2 is
// two parts, PART_TWO and part 3, split by each suite's slowest time in those four runs' 16 browser jobs, in this
// runner's order and lanes (the built site's suites one after another beside two others; the rest two at a time, each
// lane taking the next suite as its last one ends): an estimated 930 s of suites in part 1, 919 s in part 2 and 866 s
// in part 3 then (README.md, "Tests", has the times since). The suites of the built site stay together in part 2 (the
// build is made once there), and so do letter-placement and header, and portfolio in part 1: the widths each job
// prints (e2e/widths.cjs).
// The last part is every suite named in no list (part 3 then, part 4 since CI-2, below), so a suite is never left out:
// one added to SUITES later runs in that part until it is placed in a list, and a list that names a suite twice, or a
// suite SUITES lacks, stops the run.
// `node e2e/run.cjs --list` prints each part's suites and starts nothing.
// Two suites that each draw four pages at once (each its own context) do not start side by side: IDX-4b's
// standin-words, new in part 3, started there beside index-room, and in pull request #101's run 48410824028 both were
// stopped at six minutes on both tries, the second again side by side, in both of part 3's jobs (on the engineer's
// machine on 9 Dec the two side by side took 182 s and 243 s, the cores 99% busy, alone 105 s and 179 s; GitHub's
// runner fell further behind that machine the more of its cores were busy). Since IDX-4b's fix round its checks are
// two suites: standin-words in part 1, where no other suite drew more than one page at once then (index-room-2 since
// OFF-1: below), and standin-words-2 in part 3 after limit-chip-7, second to last, where it starts after index-room has
// ended even when index-room takes both its tries (the runner starts a second try at once, in the same lane). Estimated
// then, before OFF-1 split index-room, by main's run 48345681979's times in this runner's order and lanes (README.md,
// "Tests"): standin-words-2 started 609 s after index-room ended, or 312 s after it when index-room took both its six
// minutes, and the parts took 863 to 898 s of suites (part 1) and 959 to 978 s (part 3); since OFF-1, below.
// index-room, which keeps three to four of four cores busy by itself (on the engineer's machine), took 238 to 260 s of
// its 360 on 10 Dec 2026 (#101's run 48476787918, test-3, and main's publish run 48479847520), where its job's other
// suites took 1.18 to 1.26 times as long as in main's run 48345681979 (151 and 155 s there). Since OFF-1 its layouts
// are two suites too, with no check added or left out: index-room in part 3, where it was, and index-room-2 in part 1
// after header-wide, which starts there long after standin-words has ended. On a runner 1.3 times main's, estimated by
// each suite's time in #101's jobs scaled to it and the halves' times against the whole's on the engineer's machine
// (README.md, "Tests"): the halves take at most 138 s and 149 s; index-room-2 starts 680 to 735 s after standin-words
// ends (407 to 437 s when standin-words takes both its tries) and standin-words-2 791 to 806 s after index-room (507 to
// 518 s); the parts take 20.4 to 20.8 min of suites (part 1) and 20.3 to 20.4 min (part 3).
// layout-guard, which keeps one core busy, took 259 to 354 s of its 360 (median 300) in the 73 part-1 jobs of 11 to 20
// Dec 2026, since IDX-2σb's 30 checks and IDX-3c's 46 joined it on 11 Dec (130 to 180 s before), and in #116's run
// (20 Dec, test) its first try was stopped at 360 s and its second took 359 s; its time follows its runner's (0.153 to
// 0.171 of the rest of its job's suites, r 0.988). Since OFF-5 its checks are two suites, with no check added or left
// out: layout-guard (160) in part 1, where it was, and layout-guard-2 (76: EQUITIES' MOVERS of IDX-2σb and IDX-3c) in
// part 2, the lightest part, after one-format (in SUITES, after layout-guard). Estimated from each job's own times on
// GitHub, 11 to 20 Dec, and the halves' shares of the whole on the engineer's machine (0.549 and 0.458), replayed
// through this runner's order and lanes (README.md, "Tests"): the halves take 142 to 194 s and 119 to 162 s (at most
// 202 s and 169 s on the slowest runner seen); layout-guard-2 starts 108 to 174 s into part 2, after phone-equities
// has ended; the parts take 15.0 to 19.9 min of suites (part 1; 15.9 to 21.2 before), 15.3 to 19.7 min (part 2; 14.3 to
// 18.3 before) and 15.6 to 21.8 min (part 3, unchanged), at most 22.8 min with a half taking both its tries.
// CI-1 (23 Dec 2026): part 3 had grown to the edge of its jobs' 30 minutes. In the 66 browser jobs of the 11 commits
// that day from 38b1ff9 to 31f81e1 (main's run 51437643857), every one passed, part 3's suites took 1,310 to 1,634 s
// and its jobs up to 29.3 min (d2b9168's test-3-installed, after a 206 s browser install), part 1's suites 922 to 1,169
// s and part 2's 1,059 to 1,317 s; a job's set-up (from its start to this runner's) took 19 to 70 s in 64 of them (the
// browser install 13 to 63 s of it), 212 and 302 s in two (d2b9168's test-3-installed, 85ede0e's test-2-installed), 219
// s in test-3 of 49c106c's run 51408208476, stopped at its 30 minutes with 27 of its 29 suites passed (its re-run is
// one of the 66), and 628 s, the slowest that day, in test-2-installed of main's publish run 51274656399 that morning
// (72bcf88; the job 28.3 min). So stale-review and pf-refused (side by side in part 3 too, as its 5th and 6th suites,
// 148 to 198 s in; now the first two of part 1, against its fresh servers) and pf-ticket (near part 1's end, beside the
// paper portfolio's suites there) run in part 1, and sigma-moves in part 2 (after the built site's suites in SUITES, so
// in the part's middle). Replayed through this runner's order and lanes with each suite's slowest time in those jobs
// and the 27 suites the stopped job ended (#137's run not among them; README.md, "Tests"), parts 1, 2 and 3 take 1,330,
// 1,407 and 1,413 s of suites (1,179, 1,341 and 1,666 s before); with each suite's median 1,156, 1,212 and 1,299 s
// (1,018, 1,153 and 1,516 s before); with each run's own times 1,072 to 1,310 s, 1,129 to 1,394 s and 1,115 to 1,399 s.
// Part 1 is lighter by about test's logic checks (52 to 73 s). standin-words and index-room-2 keep their neighbours,
// index-room the same light ones (phone-news-research, stock-news-links, then stock-moves-periods). By those times
// index-room-2 starts 223 to 335 s after standin-words ends when standin-words takes both its tries, standin-words-2
// 386 to 602 s after index-room's two tries, layout-guard-2 30 to 49 s after phone-equities ends, and index-room-2 21
// to 54 s after header-wide starts (17 to 42 s before). No three parts do much better by them (the suites outside the
// built site's lane, 8,255 s, are at best about 1,376 s a lane). At the slowest a job has 5.2 min to spare with a 70 s
// set-up (the slowest of those 64), 2.7 min with 219 s and 1.4 min with 302 s, and with 628 s each part's job runs over
// its 30 minutes, by up to 4.1 min (by the medians 7.1, 4.6 and 3.3 min to spare, up to 2.2 min over); with a 70 s
// set-up a suite's first try stopped at its six minutes late in a part takes the job up to 30.8 min at the slowest (by
// the medians 1.1 to 2.6 min are left; part 3's job would have run 2.5 min over before). The first run since, #137's
// run 51447146604 (ba988e2), passed but went past the slowest times in parts 1 and 2: part 1's suites took 1,331 and
// 1,343 s, part 2's 1,415 and 1,190 s (part 3's 1,222 and 1,150 s; with its times the slowest are 1,359, 1,424 and
// 1,413 s, 1.1 min left with a 302 s set-up), and index-room-2 started 57 and 71 s after header-wide started, beside
// portfolio for 42 and 66 s (0 to 25 s in part 1's 22 jobs before). In its test-2 limit-chip-5 took 334 s of its 360
// (208 to 329 s in part 2's 22 jobs before, 333 s in fdb217b's test-2 that morning): had its first try been stopped at
// 360 s and its second taken as long, the job would have run 30.1 min (29.0 with part 2 as before). The replayed
// figures are one day's runs, not bounds. Next, CI-2: a fourth part, as README.md says of a part that grows towards its
// 30 minutes, and limit-chip-5's checks in two suites; no job's limit is raised.
// CI-2 (23 Dec 2026): four parts, and limit-chip-5's checks two suites. In the 72 browser jobs of 23 Dec 2026 (the 66
// of the 11 commits 38b1ff9 to 31f81e1 and CI-1's 6, ba988e2's; every suite passed its first try) a job's set-up took
// 19 to 70 s but 212 s and 302 s (d2b9168's test-3-installed, 85ede0e's test-2-installed), 219 s in the stopped job
// above, and 628 s in main's run 51274656399 that morning (72bcf88, test-2-installed: a browser install of 621 s);
// limit-chip-5 took 208 to 334 s of its 360 (334 s in ba988e2's test-2). Replayed through this runner's order and lanes
// with each suite's slowest time in those jobs and the 27 suites the stopped job ended, CI-1's three parts take 1,359,
// 1,424 and 1,413 s of suites, so with a 628 s set-up each job would run 4.1 to 4.4 min over its 30. So since CI-2
// there are four parts: PART_ONE, PART_TWO, PART_THREE and part 4, every suite in none of the three lists (a suite
// added later runs there). CI-2 moved 17 suites into part 4: accounts, dropdowns, layout-guard-closed,
// pf-verdicts-forms, phone-first, phone-market, portfolio-fixes, source-lines-fit and stock-page of part 1,
// instrument-pages, limit-chip, limit-chip-5 and page-top of part 2, and header-sizes, limit-chip-7, phone-frame and
// source-lines of part 3; every other suite stays in its part (those the comments above put in part 3 "as every suite
// named in neither list" are named in PART_THREE). limit-chip-5's checks are two suites, with no check added or left
// out (e2e/limit-chip.cjs, LIMIT_CHIP_PART): limit-chip-5 ([7] to [7c], EQUITIES on a computer, 111) in part 4 and
// limit-chip-8 ([7d], [7f], [7g] and [7e]: the phone's screen, the long name at computer sizes, the phone SCREENER's
// pick and the next print on a computer and a phone, 67) in part 2, last in SUITES; on a four-core machine on 23 Dec,
// in eight runs of the three, they took 80.7 to 102.4 s and 85.1 to 98.2 s where the whole took 166.0 to 194.4 s (never
// more than 0.528 and 0.521 of the whole's time in the same run), so at 0.543 and 0.521 of its 334 s at most an
// estimated 181 s and 174 s. By the same replay the four parts took 1,002, 1,072, 1,077 and 1,070 s of suites at the
// slowest (part 1 has test's logic checks after them, 52 to 75 s), 865, 935, 958 and 923 s by the medians, and 788 to
// 993, 881 to 1,068, 825 to 1,066 and 872 to 1,020 s by each run's own times: a job with the 628 s set-up had 1.5 to
// 1.6 min to spare at the slowest, with 302 s 6.9 to 7.1 min, with up to 70 s 10.8 to 10.9 min, and with up to 70 s a
// suite's first try stopped at its six minutes took a job to 25.2 min at most (29.1 min with 302 s). Since FOLLOW-3 and
// its review (24 Dec 2026: empty-titles and results-dates longer), by the same replay, part 1 takes 1,021 s and part 3
// 1,114 s at the slowest, so a job with the 628 s set-up has 0.9 to 1.6 min to spare at the slowest, and with up to
// 70 s a suite's first try stopped at its six minutes takes a job to 25.8 min at most (29.7 min with 302 s; README.md,
// "Tests", gives FOLLOW-3's times). No four parts did
// much better by CI-2's times: the suites outside the built site's lane took 8,369 s, so with part 1's logic checks the
// longest job took at least about 1,068 s of suites and checks (a search with every suite free to move found 1,069 s
// at best, with 37 suites or more moved). The rules held by those times: the built site's suites, letter-placement and
// header in part 2 and portfolio in part 1 (part 4, as part 3, holds none of the suites whose widths the jobs print,
// and its jobs say so in one line); standin-words and index-room-2 in part 1, index-room-2 after header-wide, starting
// 77 to 216 s after standin-words ends when standin-words takes both its six minutes (212 to 288 s when its second try
// passes in its time); index-room and standin-words-2 in part 3, standin-words-2 second to last (after limit-chip-6
// now: limit-chip-7 runs in part 4), starting 122 to 303 s after index-room's two six-minute tries; layout-guard-2 30
// to 49 s after phone-equities ends; index-room-2 now 101 to 125 s after header-wide starts (21 to 70 s with CI-1's
// parts). Parts 1, 3 and 4 run two suites at a time, part 2 three. A part that grows towards its 30 minutes is split
// again; no job's limit is raised.
const PART_ONE = ["calendar-default", "chart-pointer", "classic-phone", "header-wide", "index-room-2", "install-hint", "layout-guard", "layout-guard-instruments", "nothing-cut", "opening", "opens", "pf-refused", "pf-ticket", "phone-default", "portfolio", "results-dates", "stale-feed", "stale-review", "standin-words", "units-labels", "welcome-mail"];
const PART_TWO = ["back-online", "back-online-2", "header", "layout-guard-2", "layout-guard-portfolio", "letter-placement", "limit-chip-2", "limit-chip-3", "limit-chip-4", "limit-chip-8", "local-copy", "nav-hold", "notifications", "offline", "one-format", "pf-orders", "pf-sessions", "phone-equities", "phone-rates-watchlist-stock", "sigma-moves", "stale-review-2", "tab-guard", "tab-top", "tour", "update-bar"];
const PART_THREE = ["empty-titles", "failed-titles", "index-room", "key-volume", "limit-chip-6", "morning", "pf-preview", "pf-verdicts-settings", "pf-volume", "phone-back", "phone-news-research", "phone-portfolio", "portfolio-accounts", "research", "shut-reasons", "source-lines-min", "stale-switch", "standin-words-2", "stock-line", "stock-moves-periods", "stock-news-links"];
// which suites each part runs: every suite of SUITES must be in exactly one (checked below, before anything starts)
const PARTS = {
  1: (n) => PART_ONE.includes(n),
  2: (n) => PART_TWO.includes(n),
  3: (n) => PART_THREE.includes(n),
  4: (n) => !PART_ONE.includes(n) && !PART_TWO.includes(n) && !PART_THREE.includes(n),
};
const partsOf = (n) => Object.keys(PARTS).filter((p) => PARTS[p](n)).map(Number);

const args = process.argv.slice(2), serial = args.includes("--serial"), listing = args.includes("--list"), names = args.filter((a) => !a.startsWith("--"));
const part = (args.find((a) => a.startsWith("--part=")) ?? "").slice(7);
if (part && !Object.keys(PARTS).includes(part)) { console.error(`--part=${Object.keys(PARTS).join(", --part=")}, not "${part}"`); process.exit(2); }
for (const [list, label] of [[PART_ONE, "PART_ONE"], [PART_TWO, "PART_TWO"], [PART_THREE, "PART_THREE"]]) {
  const strays = list.filter((n) => !SUITES.some((s) => s.name === n)), again = list.filter((n, i) => list.indexOf(n) !== i);
  if (strays.length) { console.error(`${label} names a suite that is not in SUITES: ${strays.join(", ")}`); process.exit(2); }
  if (again.length) { console.error(`${label} names a suite twice: ${again.join(", ")}`); process.exit(2); }
}
const inNone = SUITES.filter((s) => partsOf(s.name).length === 0).map((s) => s.name), inTwo = SUITES.filter((s) => partsOf(s.name).length > 1).map((s) => `${s.name} (parts ${partsOf(s.name).join(", ")})`);
if (inNone.length || inTwo.length) {
  console.error(["every suite runs in exactly one part (PARTS):", inNone.length ? `in no part: ${inNone.join(", ")}` : "", inTwo.length ? `in two parts or more: ${inTwo.join(", ")}` : ""].filter(Boolean).join("\n"));
  process.exit(2);
}
const unknown = names.filter((n) => !SUITES.some((s) => s.name === n));
if (unknown.length) { console.error(`unknown suite: ${unknown.join(", ")}\nsuites: ${SUITES.map((s) => s.name).join(", ")}`); process.exit(2); }
const chosen = (names.length ? SUITES.filter((s) => names.includes(s.name)) : SUITES).filter((s) => !part || partsOf(s.name)[0] === Number(part));
// how many suites run at once: the built site's one after another in a lane of their own, the rest two at a time
const atOnceOf = (list) => (serial ? 1 : Math.min(2, list.filter((s) => !s.needs.includes("built")).length) + (list.some((s) => s.needs.includes("built")) ? 1 : 0));
const AT_ONCE = ["none", "one at a time", "two at once", "three at once"];
if (listing) {
  // each part that holds a chosen suite, its suites in the order this runner starts them; nothing is started or written
  for (const p of Object.keys(PARTS).map(Number)) {
    const mine = chosen.filter((s) => partsOf(s.name)[0] === p), built = mine.filter((s) => s.needs.includes("built")).length;
    if (mine.length) console.log(`part ${p} (${mine.length} suite${mine.length === 1 ? "" : "s"}, ${AT_ONCE[atOnceOf(mine)] ?? `${atOnceOf(mine)} at once`}${built ? `, the built site's ${built} one after another` : ""}): ${mine.map((s) => s.name).join(", ")}`);
  }
  console.log(`${chosen.length} of the ${SUITES.length} suites, each in exactly one part`);
  process.exit(0);
}

const up = (port) => new Promise((res) => { const rq = http.get({ host: "localhost", port, path: BASE, timeout: 2000 }, (r) => { r.resume(); res(r.statusCode === 200); }); rq.on("error", () => res(false)); rq.on("timeout", () => { rq.destroy(); res(false); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const started = [];
async function start(id) {
  const s = SERVERS[id];
  if (await up(s.port)) {
    if (id === "built") throw new Error(`port ${s.port} is already in use: the built site must be the runner's own (e2e/.dist). Stop what is running there.`);
    console.log(`  ${id}: using the server already on ${s.port}`); return;
  }
  const env = { ...process.env, ...s.env }, log = fs.openSync(path.join(OUT, `server-${id}.log`), "w");
  if (id === "built") {
    const b = spawnSync(process.execPath, [VITE, "build", "--outDir", DIST, "--emptyOutDir"], { cwd: WEB, env, encoding: "utf8" });
    fs.writeFileSync(path.join(OUT, "build.log"), (b.stdout || "") + (b.stderr || ""));
    if (b.status !== 0) throw new Error(`the build for the built-site checks failed:\n${(b.stderr || b.stdout || "").split("\n").slice(-12).join("\n")}`);
  }
  const child = spawn(process.execPath, id === "built" ? [VITE, "preview", "--outDir", DIST, "--port", String(s.port), "--strictPort"] : [VITE, "--port", String(s.port), "--strictPort"], { cwd: WEB, env, stdio: ["ignore", log, log] });
  started.push(child);
  for (let i = 0; i < 90; i++) { if (await up(s.port)) { console.log(`  ${id}: started on ${s.port}`); return; } if (child.exitCode != null) break; await sleep(1000); }
  throw new Error(`the ${id} server did not come up on ${s.port} (see e2e/.out/server-${id}.log)`);
}
const stopAll = () => { for (const c of started) { try { c.kill("SIGTERM"); } catch { /* gone */ } } };
// this run's record for e2e/widths.cjs, written at the start and again as each suite ends: the placement in force,
// any other preload in NODE_OPTIONS (by its file's name only), the part, each suite's part, and the try that decided it
const record = {
  placement: placed.mode, switches: placed.switches,
  preloads: [...(process.env.NODE_OPTIONS || "").matchAll(/(?:--require|-r)(?:=|\s+)("[^"]+"|'[^']+'|\S+)/g)].map((m) => path.basename(m[1].replace(/^["']|["']$/g, ""))).filter((f) => f !== "placement.cjs"),
  part, suites: chosen.map((s) => ({ name: s.name, part: partsOf(s.name)[0] })), done: {},
};
const keep = () => { try { fs.writeFileSync(path.join(OUT, "run.json"), JSON.stringify(record, null, 1) + "\n"); } catch { /* the record only feeds e2e/widths.cjs: no run stops for it */ } };
process.on("SIGINT", () => { stopAll(); process.exit(130); });

function runOnce(suite, attempt) {
  return new Promise((res) => {
    const t0 = Date.now(), file = path.join(OUT, `${suite.name}${attempt > 1 ? `.try${attempt}` : ""}.log`), out = fs.openSync(file, "w");
    const c = spawn(process.execPath, ["--require", PLACEMENT, path.join(__dirname, `${suite.name}.cjs`)], { cwd: OUT, env: process.env, stdio: ["ignore", out, out] });
    const timer = setTimeout(() => { try { c.kill("SIGKILL"); } catch { /* gone */ } }, 6 * 60e3);
    c.on("exit", (code) => { clearTimeout(timer); fs.closeSync(out); const text = fs.readFileSync(file, "utf8"); res({ file, ok: code === 0, secs: Math.round((Date.now() - t0) / 1000), passed: (text.match(/^\s*✓ (?!all checks)/gm) || []).length, failed: (text.match(/^\s*✗ (?!\d+ check)/gm) || []), text }); });
  });
}
// The lines of a try that say what failed: its ✗ checks and any error with where it was thrown; for a suite that
// stopped without one, the last lines it printed.
const failLines = (r) => {
  const lines = r.text.split("\n").filter((l) => /✗|Error|at .*\.cjs/.test(l));
  return (lines.length ? lines.slice(0, 12) : r.text.split("\n").filter((l) => l.trim()).slice(-5)).map((l) => "    " + l.trim().slice(0, 600)).join("\n");
};
async function run(suite) {
  const first = await runOnce(suite, 1);
  const r = first.ok ? first : await runOnce(suite, 2), retried = r !== first;
  record.done[suite.name] = { ok: r.ok, checks: r.passed, tries: retried ? 2 : 1, log: path.basename(r.file) }; keep();
  console.log(`${r.ok ? "✓" : "✗"} ${suite.name}: ${r.passed} checks${r.ok ? "" : `, ${r.failed.length || "the suite stopped;"} failed`} in ${r.secs}s${retried ? (r.ok ? " (passed on the second try)" : " (failed twice)") : ""}`);
  // A check that fails once and passes on the retry is a flaky check: what failed is printed here too, so it can be
  // found from the publish job's log alone (GitHub's machines keep e2e/.out only as an artifact; 20 Nov 2026).
  if (retried && r.ok) console.log(`    the first try failed (e2e/.out/${suite.name}.log):\n${failLines(first)}`);
  if (!r.ok) console.log(failLines(r));
  return { ...r, name: suite.name };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true }); keep();
  const t0 = Date.now(); let results = [];
  try {
    console.log(`letter placement: ${placed.mode === "installed" ? `installed (every browser a suite starts gets ${placed.switches.join(" ")}: e2e/placement.cjs)` : "the browser's own (E2E_PLACEMENT is github or unset)"}\n`);
    console.log("servers:");
    for (const id of Object.keys(SERVERS)) if (chosen.some((s) => s.needs.includes(id))) await start(id);   // one after another: they share vite's dependency cache
    // suites of the built site rewrite its files, so they queue behind each other; the rest run alongside, two at a time
    const queue = [...chosen.filter((s) => !s.needs.includes("built"))], builtQueue = chosen.filter((s) => s.needs.includes("built"));
    const atOnce = atOnceOf(chosen);
    console.log(`\nsuites (${chosen.length}, ${AT_ONCE[atOnce] ?? `${atOnce} at once`}):`);
    const lanes = serial ? [async () => { for (const s of [...queue, ...builtQueue]) results.push(await run(s)); }]
      : [async () => { for (const s of builtQueue) results.push(await run(s)); }, ...[0, 1].map(() => async () => { for (let s = queue.shift(); s; s = queue.shift()) results.push(await run(s)); })];
    await Promise.all(lanes.map((f) => f()));
  } catch (e) { console.error(`\n${e.message}`); stopAll(); process.exit(1); }
  stopAll();
  const bad = results.filter((r) => !r.ok), checks = results.reduce((n, r) => n + r.passed, 0);
  console.log(`\n${bad.length ? `✗ ${bad.length} of ${results.length} suites failed: ${bad.map((r) => r.name).join(", ")}` : `✓ all ${results.length} suites passed`} (${checks} checks, ${Math.round((Date.now() - t0) / 1000)}s). Logs: web/e2e/.out`);
  process.exit(bad.length ? 1 : 0);
})();
