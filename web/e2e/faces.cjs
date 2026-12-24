// The page's faces fetched from Google once per suite's process, not once per fresh context (CI-4, 8 Dec 2026). Not a
// suite: a helper of limit-chip.cjs (and limit-chip-2 to -5 and -8, which run it), limit-chip-6.cjs,
// index-room.cjs, phone-equities.cjs, key-volume.cjs, limit-chip-7.cjs and portfolio.cjs (since OFF-1, 10 Dec 2026),
// which give it every fresh context they make, before the context's first page.
//
// Why. The page takes IBM Plex Mono, IBM Plex Sans JP and Cormorant Garamond from Google (web/index.html): a style sheet
// from fonts.googleapis.com, which the page's scripts wait for, and 4 to 14 face files from fonts.gstatic.com as the
// text needs them. A fresh context shares no cache and no connection with another, so each one fetched all of them
// again: 72 style sheets and 494 face files while the 72 pages of one run of limit-chip-5 opened (measured on the
// engineer's machine, C/CI4). page.goto(…, { waitUntil: "networkidle" }) waits until no request is open, so one of
// those requests held open on GitHub's runner holds the page's open with it. Pull request #92's run 48020676163
// (test-2): open() of e2e/limit-chip.cjs timed out at 30 s on its goto while the suite ran alone on the runner, the
// page's own work being 1.3 to 7.4 s in every case measured here; a face file held 31 s gives that very error with the
// page drawn at 1.9 s. Fewer requests to Google are fewer chances of one held that long.
//
// What. keepFaces(ctx) routes the requests of ctx to those two hosts and answers each from what the suite's process
// already received for the same key: a face file (fonts.gstatic.com) by its address alone, since the address names one
// file (the same bytes whatever the user agent, checked on 8 Dec 2026); a style sheet (fonts.googleapis.com) by the
// browser's user agent and its address, since Google's sheet depends on the user agent (on 8 Dec 2026 a computer's
// Chrome and an iPhone were sent sheets with no face address in common). The first request of a key in the process goes
// on as it would without keepFaces (route.fallback(): to a route of the context registered before keepFaces's, since
// Playwright calls a context's routes newest first, such as a preload's that serves the faces from copies; else to the
// network), and its answer is kept once its status is 200 and its whole body has arrived. A request of the same key
// made while that first one is open, in any context of the process (contexts opened at once), waits for it and is
// answered from it. Only that first request ends the wait: when its own answer is not 200, or it fails, or its page or
// context closes before its body arrives, nothing is kept and each request that waited goes on by itself. Another
// request of the key that fails or is answered meanwhile (one that went on by itself, such as a request that waited
// for an earlier first request of the key that ended with nothing kept) ends nothing, and its answer is not kept. No
// answer but a kept 200 is ever given. An answer that cannot be given (route.fulfill throws) lets its request go on,
// unless its context has closed.
// Each answer is given as it arrived, headers and all but the transfer's own (content-encoding, content-length,
// transfer-encoding: the body is kept decoded). The page draws in the faces its key's first request got, from Google or
// from the route before keepFaces's; nothing a check reads or asserts changes. Needs nothing but Node itself
// (sim/logic.test.ts [CI4] checks it with stand-ins).
//
// What a route costs. Once a context has any route, Playwright (1.63) stops every request of that context in the
// browser until it says go on (Fetch.enable with the pattern "*") and turns that context's HTTP cache off
// (Network.setCacheDisabled; playwright-core lib/coreBundle.js, _updateProtocolRequestInterceptionForSession). Only
// the requests to the two hosts above reach keepFaces's handler; every other request of the page goes on unchanged
// in what it asks and gets, but after that stop and never from the browser's cache. A fresh context's cache starts
// empty, so the cache is lost only to an address a context loads a second time (the page's own files when a context
// opens a second page or loads one again). Measured on two CPUs on 8 Dec 2026 (C/CI4/r2), with no answer from Google
// held long, the suites took longer with keepFaces than with no route at all: limit-chip-2 115 and 123 s against 110
// and 111 s, limit-chip-5 235 and 260 s against 228 and 238 s. An hour earlier, with this machine's answers from
// Google slow (a style sheet came 26 s after it was asked), main's limit-chip-6 and limit-chip-5 failed here with the
// very error above.
const HOSTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const SHEETS = /^https:\/\/fonts\.googleapis\.com\//;
const TRANSFER = new Set(["content-encoding", "content-length", "transfer-encoding"]);
const kept = new Map();       // key -> { status: 200, headers, body }
const open = new Map();       // key -> its first request's fetch, still open: { request, done, settle, ctx, page }
const watched = new WeakSet();   // pages whose close ends their open fetches
// fetched: first requests of a key that went on; waited: requests that waited for one; answered: requests answered from
// a kept answer; kept: answers kept; dropped: first requests whose answer was not kept; alone: requests that went on by
// themselves after their wait (or with no key); fulfilErrors: answers that could not be given (each request went on,
// unless its context had closed)
const stats = { fetched: 0, waited: 0, answered: 0, kept: 0, dropped: 0, alone: 0, fulfilErrors: 0 };
const keyOf = (request) => {
  const url = request.url();
  if (!HOSTS.test(url)) return null;
  if (!SHEETS.test(url)) return url;
  const ua = request.headers()["user-agent"];
  return ua ? `${ua} ${url}` : null;   // a sheet whose browser is not known is not kept: it goes on by itself
};
// ends `entry`, the open fetch of `key`, with `answer` (null: nothing kept); nothing if that fetch has ended already
function settle(key, answer, entry) {
  if (!entry || open.get(key) !== entry) return;
  open.delete(key);
  if (!answer) stats.dropped++;
  entry.settle(answer);
}
// the open fetch whose first request is `q`, with its key; null for any other request (CI4-R2-N1: another request of
// the key, failed or answered, ends nothing)
const ownFetch = (q) => { const key = keyOf(q), f = key ? open.get(key) : null; return f && f.request === q ? { key, f } : null; };

async function keepFaces(ctx) {
  let closed = false;
  ctx.on("close", () => { closed = true; for (const [key, f] of [...open]) if (f.ctx === ctx) settle(key, null, f); });
  ctx.on("response", (r) => {
    const own = ownFetch(r.request());
    if (!own) return;
    const { key, f } = own;
    if (r.status() !== 200) return settle(key, null, f);
    r.body().then((body) => {
      if (open.get(key) !== f) return;
      const headers = Object.fromEntries(Object.entries(r.headers()).filter(([k]) => !TRANSFER.has(k.toLowerCase())));
      const answer = { status: 200, headers, body };
      kept.set(key, answer); stats.kept++;
      settle(key, answer, f);
    }, () => settle(key, null, f));   // its page or context closed before the body arrived
  });
  ctx.on("requestfailed", (q) => { const own = ownFetch(q); if (own) settle(own.key, null, own.f); });
  const goOn = (route) => route.fallback().catch(() => { /* its context closed first */ });
  await ctx.route(HOSTS, async (route) => {
    const q = route.request(), key = keyOf(q);
    let answer = key ? kept.get(key) : null;
    if (key && !answer) {
      const f = open.get(key);
      if (!f) {
        let settleIt; const done = new Promise((ok) => { settleIt = ok; });
        let page = null; try { page = q.frame().page(); } catch { /* a worker's request: its context's close ends it */ }
        open.set(key, { request: q, done, settle: settleIt, ctx, page }); stats.fetched++;
        if (page && !watched.has(page)) {   // one listener a page, however many first requests it makes
          watched.add(page);
          page.once("close", () => { for (const [k, f] of [...open]) if (f.page === page) settle(k, null, f); });
        }
        return goOn(route);
      }
      stats.waited++;
      answer = await f.done;
    }
    if (!answer) { stats.alone++; return goOn(route); }
    try { await route.fulfill(answer); stats.answered++; } catch {
      stats.fulfilErrors++;
      if (!closed) return goOn(route);
    }
  });
}

module.exports = { keepFaces, HOSTS, stats };
