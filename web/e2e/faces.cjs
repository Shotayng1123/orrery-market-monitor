// The page's faces fetched once per suite, not once per fresh context (CI-4, 8 Dec 2026). Not a suite: a helper.
//
// Why. The page takes IBM Plex Mono, IBM Plex Sans JP and Cormorant Garamond from Google (web/index.html): a style sheet
// from fonts.googleapis.com, which the page's scripts wait for, and 4 to 14 face files from fonts.gstatic.com as the
// text needs them. A fresh context shares no cache and no connection with another, so each one fetched all of them
// again: 72 style sheets and 494 face files while the 72 pages of one run of limit-chip-5 opened (measured on the
// engineer's machine, C/CI4); with keepFaces, 65 of that suite's 596 requests to the two hosts left the process.
// page.goto(…, { waitUntil: "networkidle" }) waits until no request is open, so one of those requests held open on
// GitHub's runner holds the page's open with it. Pull request #92's run 48020676163 (test-2): open() of
// e2e/limit-chip.cjs timed out at 30 s on its goto while the suite ran alone on the runner, the page's own work being
// 1.3 to 7.4 s in every case measured here (1, 2 and 4 contexts at once, two pages, a computer and the Home Screen
// frame, at the machine's load and pinned to two CPUs or one beside another suite); a face file held 31 s gives that
// very error with the page drawn at 1.9 s.
//
// What. keepFaces(ctx) answers a request to those two hosts from what the suite's process already received for the same
// address and the same browser (user agent: Google's answer depends on it), and lets every other one go on as before
// (route.fallback(): to the network, or to a route that a preload of the machine placed first). Each answer is kept as
// it arrived, headers and all but the transfer's own (content-encoding, content-length, transfer-encoding: the body is
// kept decoded). The faces are Google's own, as before; only their second and later fetches in a process stay on the
// runner. Nothing a check reads or asserts changes. Needs nothing but Node itself (sim/logic.test.ts [CI4] checks it
// with stand-ins).
const HOSTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const TRANSFER = new Set(["content-encoding", "content-length", "transfer-encoding"]);
const kept = new Map();   // "<user agent> <address>" -> { status, headers, body }
const stats = { kept: 0, answered: 0, passed: 0 };
const keyOf = (request) => `${request.headers()["user-agent"] ?? ""} ${request.url()}`;

async function keepFaces(ctx) {
  ctx.on("response", (r) => {
    const q = r.request();
    if (!HOSTS.test(q.url()) || r.status() !== 200) return;
    const key = keyOf(q);
    if (kept.has(key)) return;
    r.body().then((body) => {
      if (kept.has(key)) return;
      const headers = Object.fromEntries(Object.entries(r.headers()).filter(([k]) => !TRANSFER.has(k.toLowerCase())));
      kept.set(key, { status: 200, headers, body }); stats.kept++;
    }, () => { /* the context closed first: the next one fetches it */ });
  });
  await ctx.route(HOSTS, (route) => {
    const hit = kept.get(keyOf(route.request()));
    if (hit) stats.answered++; else stats.passed++;
    return (hit ? route.fulfill(hit) : route.fallback()).catch(() => { /* the context closed first */ });
  });
}

module.exports = { keepFaces, HOSTS, stats };
