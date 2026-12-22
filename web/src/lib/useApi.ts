import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, apiConfigured, DB_UNREAD, getToken, tokenId } from "./api";
import { keepDel, keepGet, keepKey, keepPut } from "./keep";
import { BACK_EVENT, backsSoFar, keptShown, onReturn, refusalOver, REFRESH_EVENT, type NotFresh } from "./net";
import { mockAction } from "./mock";
import { held } from "./hold";

/** `keptAt`: set when `data` is not a fresh answer but what this screen last received (lib/keep.ts), with the
 *  time it was received. `gotAt`: when the data on screen was received, kept or fresh; `refused`: the server answered
 *  the last request with an error, its database's ("db") or another ("server"), not a missing connection (DB-R2b).
 *  `for` (STALE-1, 21 Dec 2026): the request `data` answers, its action and parameters as lib/keep.ts keys them (no `v`,
 *  a counter that only asks again): after a switch to another piece or symbol it is still the earlier one's until the
 *  new one's answer or kept copy is in. */
export interface ApiState<T> { data: T | null; error: string | null; loading: boolean; keptAt?: number | null; gotAt?: number | null; refused?: Exclude<NotFresh, "slow"> | null; missing?: boolean; for?: string | null; errFor?: string | null; retry?: boolean; other?: boolean }

/** Why a request failed, as the bar says it (DB-R2b, 16 Dec 2026): null where it did not get through (the bar says
 *  there is no connection; since NET-3 an answer cut off while it was read too, lib/api.ts), the sign-in has ended, or
 *  it failed in the page. */
export function refusedBy(e: unknown): Exclude<NotFresh, "slow"> | null {
  if (!(e instanceof ApiError)) return null;
  if (e.status === 0 || e.status === 401) return null;
  return e.message === DB_UNREAD ? "db" : "server";
}

// Dev-only synthetic feed (`VITE_DEV_MOCK=1 npm run dev`); compiled out of production builds.
export const DEV_MOCK = import.meta.env.DEV && import.meta.env.VITE_DEV_MOCK === "1";

const SLOW_MS = 1500;                          // an empty panel waits this long for its answer before showing kept data
const NOT_KEPT = new Set(["search"]);          // answers to what is being typed
const MEM_MAX = 16;   // a panel's own last answers held in memory where the device keeps nothing (useApi's `mem`)
// Whether there is such a thing goes by the newest answered ask of a request, wherever on the page it was asked (STALE-2's
// final check). Each ask has a number (`askNo`); per request, as lib/keep.ts keys it with the account, `settled` holds the
// number of the newest ask answered 200 or 404, and `goneKeys` the requests whose newest such answer was a 404. An older
// ask's answer that lands after a newer one's changes neither, nor the device's kept copy: an abandoned ask's late 404 had
// marked as gone a piece answered since, and a late 200 had written a removed piece's copy again. A 404 that is the newest
// answer also removes the request's kept copy from the device, as a deleted book's (lib/pf.ts), so no panel, remount or
// reload draws it again: a removed piece's copy came back when its tab was opened again or the page reloaded
const SETTLED_MAX = 512;
let askNo = 0;
const settled = new Map<string, number>(), goneKeys = new Set<string>();
// every mounted panel hears the newest answer of a request (STALE-2's third check): a 404's takes a kept copy of it off its
// screen, and an answer is drawn by a panel asking that request now (with the same account). Until then only the panel
// whose ask was answered heard it: RESEARCH opened again, or the other layout, kept drawing a removed piece after its
// 404, and an answer to an ask the panel had left (a switch and back, a tick) was never drawn, the panel saying "Not read"
// over a failure until the next refresh, also after a removed piece was answered again
// (`src`: the panel whose ask it answers, where that ask is still its own: its fill decides what it draws; `error`: a 404's)
// (`unkept`: the device could not keep the answer, so a panel asking that request now holds it in memory, as `mem` below)
type Heard = { kk: string; mine: string; gone: boolean; d?: unknown; at?: number; error?: string; src?: symbol; unkept?: boolean };
// (each hearer says whether it was refused; the server is said to serve again once, by the teller, after every panel
// has heard: said by the first refused hearer inside the loop, its BACK_EVENT reached a second, still refused, before
// that one heard, and it asked again for the answer it was about to draw; STALE-2's seventh check)
const hearers = new Set<(h: Heard) => boolean>();
const tell = (h: Heard): boolean => { let refused = false; for (const f of [...hearers]) if (f(h)) refused = true; return refused; };
const settle = (kk: string, n: number): boolean => {
  if (n < (settled.get(kk) ?? 0)) return false;
  settled.delete(kk); settled.set(kk, n); if (settled.size > SETTLED_MAX) settled.delete(settled.keys().next().value as string);
  return true;
};

/** Fetches `action` once and again whenever `tick` changes (the app-level refresh counter). Keeps the last
 *  good payload on error so a failed refresh never blanks a panel. A panel that has nothing yet (a screen just
 *  opened) and gets no answer, or none within a second and a half, shows what it last received on this device;
 *  a fresh answer replaces it. Data already on screen is never replaced by kept data, where it is of the same request:
 *  another piece's or symbol's, kept on screen while this one's answer is on its way, is (STALE-1). A 404 (there is no
 *  such thing) is never stood in for by kept data (STALE-1's review). When the connection comes
 *  back, a panel showing kept data or an error asks again at once, whatever its own refresh rhythm; one the server
 *  refused (it answered with an error) asks again where another refused panel is answered and at each of the app's
 *  refreshes (NET-2b). */
/** `own` (the review of STALE-1): the screen draws only this request's answer, never the one asked before it while this one's
 *  is on its way (RESEARCH's piece, the stock page's symbol). Its data of the earlier request then has no part in the bar.
 *  A screen without it draws the earlier answer until the new one lands (a chart's other period, the news of another
 *  category, the curves' other period), and that answer keeps its part in the bar, its own kept or refused time. */
export function useApi<T>(action: string | null, params: Record<string, string | number | boolean | undefined> | undefined, tick: number, own = false): ApiState<T> {
  const [state, set] = useState<ApiState<T>>({ data: null, error: null, loading: !!action && (apiConfigured || DEV_MOCK), keptAt: null });
  const key = JSON.stringify(params ?? {});
  // STALE-1 (21 Dec 2026): the request asked for now, as `for` names the one `data` answers (lib/keep.ts keepKey, without
  // the account: the state is this sign-in's). Until then nothing said which request the data on hand answered: after a
  // switch to another piece or symbol, the earlier one's answer stood for the new one's in the bar's time (a 404 read
  // "The Monitor's server answered with an error. Data from <the earlier one's time>" over "Not found") and in the
  // choice of the kept copy (the new one's, kept on this device, was never read: "Not read", or "Loading" past the slow wait)
  const req = action ? keepKey(null, action, params) : null;
  // the review of STALE-1: the answers this panel has had that the device could not keep, by the request as kept copies are
  // keyed (with the sign-in), the last MEM_MAX of them, for a request asked again while its read fails where this device
  // keeps nothing (lib/keep.ts: no database in some private windows, or the site's data blocked, or an answer too large). Until STALE-1 the data on hand stayed whatever request it
  // answered, so a piece gone back to was drawn from it; since, data of another request goes where a read fails
  const mem = useRef(new Map<string, { data: unknown; at: number }>());
  // the request asked now with the account (lib/keep.ts's key), for the answers the page hears (`tell` above)
  const cur = useRef<string | null>(null);
  // (how many answers of it this panel has heard: a failure drawn after its read of the device ends steps aside where one
  // was heard meanwhile; STALE-2's eighth check)
  const heard = useRef(0);
  useEffect(() => {
    const f = (h: Heard): boolean => {
      // (the asking panel's own ask: a "Loading" was drawn between its kept copy and "Not found"; STALE-2's fourth check)
      if (h.src === id.current) return false;
      if (h.unkept) { if (h.kk === cur.current) { const mm = mem.current; mm.delete(h.kk); mm.set(h.kk, { data: h.d, at: h.at ?? Date.now() }); if (mm.size > MEM_MAX) mm.delete(mm.keys().next().value as string); } return false; }
      if (h.kk === cur.current) {
        heard.current++;
        // a panel asking this request now takes the answer as its own ask's: a 404 as fill does (an answer of the request on
        // hand stays, under the server's error with its time, as through any refused refresh: STALE-1; anything else goes,
        // "Not found"), the panel refused, so the app's refresh asks it again; an answer drawn fresh, and where the panel was
        // refused the server serves again (DB-R2b). Taken as a fresh answer before, a later 404 left the removed piece on
        // screen with no bar and no ask again, and a refused panel answered so never said the server served again: the
        // others it refused stayed under the bar until the app's refresh (STALE-2's fourth check)
        if (h.gone) {
          const why = { error: h.error ?? "not found", refused: "server" as const, missing: true, errFor: h.mine };
          set((s) => (s.data != null && s.for === h.mine && s.keptAt == null ? { ...s, ...why } : { ...s, ...why, data: null, for: null, keptAt: null, gotAt: null, other: false }));
          return false;
        }
        // (what the panel's own answer resets, before the server is said to serve again: the BACK_EVENT that says it
        // reaches this panel too, which asked again for the answer just drawn, its last ask having failed: its fifth check;
        // said by the teller once every panel has heard, where this one was refused: its seventh)
        // (refused: drawn so, or a refusal landed and not yet drawn, its fill still reading the device: `refusedLast`, set as
        // it lands, and no ask of the panel's on its way since; that one stepping aside for this answer, the server was never
        // said to serve again (its ninth check). `refusedLast` outlives its refusal: a panel that had asked again since, its
        // kept copy drawn at the slow wait, said so for an answer it heard, and every refused panel was asked again, the
        // server's 10 s gap spent before one that did serve again said so: its tenth)
        const refused = wasRefused.current || (refusedLast.current && !onItsWay.current);
        failed.current = false; refusedLast.current = false; wasRefused.current = false; waiting.current = false;
        set((s) => ({ ...s, data: h.d as T, for: h.mine, error: null, keptAt: null, gotAt: h.at ?? null, refused: null, missing: false, other: false }));
        return refused;
      }
      // (a panel drawing it while it asks another request, or none: a kept copy of it goes)
      if (h.gone) set((s) => (s.for === h.mine && s.keptAt != null ? { ...s, data: null, for: null, keptAt: null, gotAt: null, other: false } : s));
      return false;
    };
    hearers.add(f); return () => { hearers.delete(f); };
  }, []);
  const [again, setAgain] = useState(0);
  const waiting = useRef(false), wasRefused = useRef(false), onItsWay = useRef(false);
  waiting.current = state.keptAt != null || state.error != null;
  wasRefused.current = state.error != null && state.refused != null;
  // NET-2 (21 Dec 2026): `failed`: the last request failed, set as it fails; `waiting` follows the drawing, which waits for
  // the kept copy to be read (lib/keep.ts), and a BACK_EVENT fired meanwhile found the panel neither waiting nor on its way.
  // `askedAgain`: the next ask is NET-2's ask again below, which does not ask again in its turn.
  // NET-2b (21 Dec 2026): `refusedLast`: the last request was refused (the server answered it with an error), set as it is;
  // `backsSeen`: the connection's returns (lib/net.ts backsSoFar) at this panel's last BACK_EVENT, or when it began to
  // listen (a return before then is not the panel's: it asks for itself just after)
  const failed = useRef(false), askedAgain = useRef(false), refusedLast = useRef(false), backsSeen = useRef(0);
  // `of`: the request the state is of (action and params), set as it is asked. In the drawing just after the screen asks
  // for another piece or symbol, before that ask is made, the state is still the earlier one's: that drawing reads
  // "loading", as the next does, so that a screen that shows a failure only when nothing is loading does not show the
  // earlier one's under the new one's name (ERR-1's review: one frame of RESEARCH titled the newly opened piece "Not found"
  // over the last one's words, and the stock page a new symbol so). Its error is left as it is, as the next drawing has it
  // (its re-check: a panel that shows its error whatever is loading flickered, and the stock page's test of a server from
  // before it, "unknown action", lost its page for a drawing)
  const of = useRef<string | null>(null);
  // a panel whose request is on its way is not asked again: its answer is coming (the review of DB-R2b: asking again
  // dropped it, and each refused panel answered set the others asking again).
  // NET-2b: a refused panel is asked again where another panel the server refused is answered (refusalOver's BACK_EVENT,
  // the count unmoved) and at each refresh (REFRESH_EVENT below), not at the connection's return: the server answered it,
  // and the connection's return says nothing of it. The first answer after a request that got no answer is such a return,
  // a refusal too, so until then refused panels and a request that got no answer set each other asking for as long as
  // their answers took turns: a burst at each refresh, and since NET-2 (`failed`, set as a request fails) also as the
  // page opened, where some of the page's requests got no answer and others were refused (e2e/back-online.cjs)
  useEffect(() => { backsSeen.current = backsSoFar(); const f = () => { const conn = backsSoFar() !== backsSeen.current; backsSeen.current = backsSoFar(); if ((waiting.current || failed.current) && !onItsWay.current && !(conn && refusedLast.current)) setAgain((n) => n + 1); }; window.addEventListener(BACK_EVENT, f); return () => window.removeEventListener(BACK_EVENT, f); }, []);
  // a panel whose last refresh the server refused asks again at each of the app's refreshes, not only at its own turn
  // (BR-1: Research's lists every ten refreshes, the yield curves every thirty, kept the bar up that long)
  useEffect(() => { const f = () => { if (wasRefused.current && !onItsWay.current) setAgain((n) => n + 1); }; window.addEventListener(REFRESH_EVENT, f); return () => window.removeEventListener(REFRESH_EVENT, f); }, []);
  useEffect(() => {
    const retry = askedAgain.current; askedAgain.current = false;   // NET-2: this ask is the ask again below
    cur.current = null;   // (until this ask's key is known below: a panel asking nothing, or the mock, hears no answer)
    if (!action) return;
    of.current = `${action}|${key}`;
    if (DEV_MOCK) {
      // as with real answers: nothing is put on screen while the opening plays
      let on = true; const put = () => { if (on) set({ data: mockAction(action, params) as T, error: null, loading: false, keptAt: null, for: keepKey(null, action, params) }); }, w = held();
      if (w) void w.then(put); else put();
      return () => { on = false; };
    }
    if (!apiConfigured) { set({ data: null, error: "API not configured (VITE_API_URL)", loading: false, keptAt: null }); return; }
    let alive = true, answered = false;
    // an answer is kept for the sign-in it was asked with: one that arrives after a sign-out is not written back
    const asked = getToken(), kk = NOT_KEPT.has(action) ? null : keepKey(tokenId(asked), action, params), mine = keepKey(null, action, params);
    cur.current = kk;
    // `missing`: the server answered 404, there is no such thing (ERR-1: lib/failed.ts titles it "Not found")
    // STALE-1: data on hand is this request's only where `for` says so. Another piece's or symbol's stays drawn while this
    // one's answer is on its way (a chart's other period, the news of another category: what such a panel draws until the
    // new one lands), gives way to this one's kept copy where the device has one, and goes where this one fails with none.
    // A 404 is the server's answer that there is no such thing, not a read that failed: no kept copy stands in for it, and
    // one on hand (the slow wait's) goes, so the screen says "Not found" (the review of STALE-1: a piece read on this device
    // and removed since showed its kept copy under "The Monitor's server answered with an error", where until STALE-1 a
    // switch to it said "Not found"). An answer of this request on hand stays through it, as through any refused refresh
    const fill = async (error: string | null, loading: boolean, refused: ApiState<T>["refused"] = null, missing = false, since?: number) => {
      // (where the device keeps nothing, this panel's own last answer to this request stands in as its kept copy)
      const m = kk ? mem.current.get(kk) : undefined;
      const kept = (kk ? await keepGet<T>(kk) : null) ?? (m ? { data: m.data as T, at: m.at } : null);
      if (!alive || (loading && answered)) return;   // the answer arrived while the store was being read
      // (an answer of this request heard while the store was being read: drawn, and newer than this failure as far as the
      // page knows; the failure put "The Monitor's database could not be read" back over it, and the panel, no longer
      // refused when the server was said to serve again, was not asked again until the app's refresh: its eighth check)
      if (since != null && heard.current !== since) { set((s) => (s.loading ? { ...s, loading: false } : s)); return; }
      // (`errFor`: the request the error is of, as `for` names the one the data answers: the review of ERR-2)
      const why = error != null ? { refused, missing, errFor: mine } : {}, none = error != null && missing, wasGone = !!kk && goneKeys.has(kk);   // (no kept copy for a request the server last said is gone, whatever the panel drew between: STALE-2's re-check)
      // (a kept copy of this request on hand goes too where its newest answer said it is gone, not only at the ask's own
      // 404: an abandoned ask's 404 landing after the slow wait had drawn it, the failure of the ask on its way kept it under
      // its dated bar; STALE-2's second final check)
      set((s) => (s.data != null && s.for === mine && !((none || wasGone) && s.keptAt != null) ? { ...s, ...why, error: error ?? s.error, loading }
        // (nor an ask again of this request after its own 404, its slow wait or its failure: the kept copy stood over "Not
        // found" until the 404 came back, at each minute's ask again (STALE-2), and came back with the next failure, under
        // its dated bar (STALE-2's review); a failure then says "Not read" over its words)
        : kept && !none && !wasGone ? { data: kept.data, for: mine, error, loading, keptAt: kept.at, gotAt: kept.at, refused: error != null ? refused : null, missing: false, errFor: error != null ? mine : null }
        : s.data != null && loading && !(wasGone && s.for === mine && s.keptAt != null) ? { ...s, ...why, error: error ?? s.error, loading }
        : { ...s, ...why, data: null, for: null, keptAt: null, gotAt: null, error: error ?? s.error, loading, other: false }));
    };
    // "no answer yet" is counted from the end of the opening: while it plays the answers are held on purpose
    let slow: ReturnType<typeof setTimeout> | undefined;
    const arm = () => { if (alive && !answered) slow = setTimeout(() => { if (!answered) void fill(null, true); }, SLOW_MS); }, w = held();
    if (w) void w.then(arm); else arm();
    // (`retry`: this ask is for the request the error on hand is of, so lib/failed.ts emptyOf keeps it failed while it is on
    // its way: the review of ERR-2)
    // (`other`: the data on hand answers another request, as `for` says, so a box drawn from it waits for this one's:
    // lib/failed.ts emptyOf, ERR-2's re-check; it said the earlier answer's "nothing" for the whole of the wait)
    set((s) => ({ ...s, loading: true, retry: s.error != null && s.errFor === mine, other: s.data != null && s.for !== mine }));
    const backs = backsSoFar();   // NET-2: how many times the connection had come back when this was asked
    onItsWay.current = true;
    const n = ++askNo;
    api<T>(action, params)
      .then((d) => {
        answered = true; clearTimeout(slow); const newest = !!kk && settle(kk, n); if (newest) goneKeys.delete(kk!);
        if (alive) { onItsWay.current = false; failed.current = false; refusedLast.current = false; }
        const at = Date.now();
        if (alive) set({ data: d, for: mine, error: null, loading: false, keptAt: null, gotAt: at, refused: null, missing: false });
        // (held in memory only where the device could not keep it: its re-check, a panel holding its last 16 answers where
        // the device kept them too)
        if (kk && newest && getToken() === asked) void keepPut(kk, d).then((ok) => { const mm = mem.current; mm.delete(kk); if (ok) return; mm.set(kk, { data: d, at }); if (mm.size > MEM_MAX) mm.delete(mm.keys().next().value as string); tell({ kk, mine, gone: false, d, at, unkept: true, src: alive ? id.current : undefined }); });
        // a refresh the server had refused is answered: it serves again, so the other panels it refused ask again now,
        // not at their own turn (the yield curves': half an hour), and the bar goes with them (DB-R2b). An answer of a
        // panel that was never refused says nothing of the others, so a route that keeps failing is not asked again
        // with every answer of the rest
        // (in this order: this panel's own state settled, then the page told, then the server said to serve again, once,
        // where this panel or one that heard it was refused. Told before its state was settled, a panel that heard it said
        // so while this one still looked refused or waiting, and this one asked again for the answer it had just drawn (its
        // fifth check); the server said to serve again before the page was told, or by a hearer inside the telling, a
        // refused panel of the same request asked again for the answer it was about to hear (its sixth and seventh))
        const was = alive && wasRefused.current;
        if (alive) { wasRefused.current = false; waiting.current = false; }
        const over = kk && newest && getToken() === asked ? tell({ kk, mine, gone: false, d, at, src: alive ? id.current : undefined }) : false;
        if (was || over) refusalOver();
      })
      .catch((e: unknown) => {
        answered = true; clearTimeout(slow);
        // (a 404 holds once the panel has moved on too, where it is the newest answer of its request: the server said so)
        if (kk && e instanceof ApiError && e.status === 404 && settle(kk, n)) {
          goneKeys.delete(kk); goneKeys.add(kk); if (goneKeys.size > SETTLED_MAX) goneKeys.delete(goneKeys.values().next().value as string);
          keepDel(kk); mem.current.delete(kk);
          // (a kept copy of it on screen goes now, in every panel, also one whose ask was left for another of the same
          // request; the ask on its way says what it gets. Not after a change of account: the copy is another's)
          if (getToken() === asked) tell({ kk, mine, gone: true, error: e.message, src: alive ? id.current : undefined });
        }
        if (!alive) return;
        // NET-2: no answer, and the connection came back while this request was on its way: its BACK_EVENT found the panel
        // on its way and asked nothing, so it asks again now, once (an ask again that also gets none waits, as before, for the
        // next BACK_EVENT or its turn). Through `again`, so that it is one ask with a tick moved in the same burst
        // (OPEN-1: the first refresh's health got no answer); `onItsWay` stays set until that ask is made
        // (an answer cut off while it was read is no answer either: lib/api.ts, NET-3)
        if (!retry && (!(e instanceof ApiError) || e.status === 0) && backsSoFar() !== backs) { askedAgain.current = true; setAgain((n) => n + 1); return; }
        onItsWay.current = false; failed.current = true; refusedLast.current = refusedBy(e) != null;   // NET-2b
        void fill(e instanceof Error ? e.message : String(e), false, refusedBy(e), e instanceof ApiError && e.status === 404, heard.current);
      });
    return () => { alive = false; onItsWay.current = false; clearTimeout(slow); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, key, tick, again]);
  // the connection bar (components/FootBars.tsx) says when any panel is showing kept data, and since DB-R2b also when a
  // panel keeps data on screen because the server refused its refresh with an error (until then nothing said so)
  const id = useRef(Symbol("panel"));
  const keptAt = state.keptAt ?? null, refused = state.error != null ? state.refused ?? null : null;
  // a panel that asks nothing now (its piece closed: Research's report when a note is opened) has no part in the bar
  // (the review of DB-R2b: the bar stayed until the tab was left), nor, on a screen that draws only this request's answer
  // (`own`), one whose data on hand answers another request (STALE-1: the piece or symbol opened before, whose time is not
  // the new one's). A screen that draws the earlier answer while this one's is on its way keeps it in the bar, as it is
  // drawn (the review of STALE-1: NEWS drew All's kept headlines under another category with no bar); where this one's
  // read fails with no kept copy, that data goes (fill above), and with it its part
  const at = !action || state.data == null || (own && state.for !== req) ? null : keptAt ?? (refused ? state.gotAt ?? null : null), why: NotFresh = refused ?? "slow";
  useEffect(() => { keptShown(id.current, at, why); const me = id.current; return () => keptShown(me, null); }, [at, why]);
  // (its `retry` as the effect will set it: a failure of this same request stays one while it is asked again, a counter
  // `v` moved too; another request's is not this one's: the review of ERR-2)
  // (and whatever is loading: a switch made while the earlier request's ask again was on its way drew that one's `retry`
  // for a drawing; ERR-2's re-check)
  return action && of.current !== `${action}|${key}` ? { ...state, loading: true, retry: state.error != null && state.errFor === req, other: state.data != null && state.for !== req } : state;
}

/** NET-5 (21 Dec 2026): a window's own read (the notifications window and its offer on the watchlist, the manager's list
 *  of accounts), asked when it opens and after its actions (`ask`), and asked again as a panel is where it got no answer:
 *  at the connection's return (lib/net.ts onReturn), and at once, once, where the connection came back while it was on its
 *  way (NET-2). None while one is on its way (its answer is coming). One the server refused is not asked again then
 *  (NET-2b): it waits, as before, for the window to be opened again or an action pressed. Until then such a window got no
 *  answer once and said "No connection to the Monitor's server" until it was closed and opened again. `put` takes the
 *  answer and `fail` the error, each as of the last drawing. */
export function useAsk<T>(read: () => Promise<T>, put: (d: T) => void, fail: (e: unknown) => void, paused?: () => boolean): () => Promise<void> {
  const fs = useRef({ read, put, fail, paused }); fs.current = { read, put, fail, paused };
  // `live`: the window is still open (NET-5's review: a read lost after it closed still asked again for it). `paused`:
  // where another reader of the same thing is open, it alone asks at the connection's return (the notifications window
  // and its offer: each one's answer while the other's part got none was a return for the other, and they set each other
  // asking without end; its review, readers-1)
  const none = useRef(false), out = useRef(0), live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const go = useCallback(async (retry: boolean): Promise<void> => {
    const backs = backsSoFar(); out.current++;
    let d: T;
    try { d = await fs.current.read(); }
    catch (e) {
      out.current--;
      if (!live.current) return;
      const no = e instanceof ApiError && e.status === 0;
      if (no && !retry && out.current === 0 && backsSoFar() !== backs) return go(true);
      none.current = no; fs.current.fail(e); return;
    }
    out.current--; if (!live.current) return;
    none.current = false; fs.current.put(d);
  }, []);
  useEffect(() => onReturn(() => { if (none.current && out.current === 0 && !fs.current.paused?.()) void go(false); }), [go]);
  return useCallback(() => go(false), [go]);
}
