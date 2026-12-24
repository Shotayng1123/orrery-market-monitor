import { useEffect, useState } from "react";

/** What the page knows about its connection (Shota, 18 Nov 2026): whether the last request to the Monitor's
 *  server got through, and whether any screen is showing kept data (lib/keep.ts) instead of a fresh answer.
 *  Since DB-R2b (16 Dec 2026) also why a screen is not showing a fresh answer where the server did answer: its
 *  database could not be read (the stall of 11 Dec 2026), or it answered with another error. Until then the bar
 *  (components/FootBars.tsx) called each of these a slow connection, and a screen whose refresh was refused so
 *  kept its rows on screen with nothing to say they were not updated. */
let failing = false;
/** Why a panel is not showing a fresh answer: none yet ("slow"), the server's database could not be read ("db"), or
 *  the server answered with another error ("server"). */
export type NotFresh = "slow" | "db" | "server";
const kept = new Map<symbol, { at: number; why: NotFresh }>();   // per panel: when its data on screen was received, and why it is not fresh
const EVENT = "om:net";
/** Fired when a request gets through after requests had been failing, or (since DB-R2b) when a panel whose refresh the
 *  server had refused gets its answer (lib/useApi.ts): panels still showing kept data, or an error, ask again at once
 *  instead of waiting for their own turn, which for some is half an hour; since NET-2b a panel the server refused asks
 *  at the second only (and at each refresh, REFRESH_EVENT), not at the connection's return. */
export const BACK_EVENT = "om:back";
/** Fired at each of the app's refreshes (App.tsx: once a minute, OPEN_INTERVAL and CLOSED_INTERVAL): a panel
 *  whose last refresh the server refused asks again then, whatever its own rhythm (BR-1, 20 Dec 2026: Research's lists,
 *  asked every ten refreshes, and the yield curves, every thirty, kept the bar up that long after the server was back,
 *  also where they were not drawn). */
export const REFRESH_EVENT = "om:refresh";
const emit = () => window.dispatchEvent(new Event(EVENT));

// NC-1 (20 Dec 2026): when the server last answered this page, whatever it answered and for whichever screen (the paper
// portfolio's reads included). With no connection the bar gives it: nothing on screen is newer, and until then a
// connection lost while the screens showed their own answers said "No connection." alone. (Its first version gave the
// oldest data any panel held, which the review of NC-1 found could be a panel that draws nothing.) Its second review: the
// time is the answer's arrival (`at`), not the end of a hold while the opening plays, and every way the page asks the
// server counts (api.ts api(), post() for the sign-in and the accounts box, authInfo()).
let lastAnswerAt: number | null = null;
// NET-2 (21 Dec 2026): how many times in this visit the connection has come back (failing turned false: BACK_EVENT from
// netOk; refusalOver's does not count: it is a panel the server had refused answered, not the connection). A panel notes it when it asks
// (lib/useApi.ts): where its request then gets no answer and the count has moved meanwhile, BACK_EVENT was fired before
// the panel had its failure in hand (the answers held while the opening plays, lib/hold.ts, are let go together: a
// failure, then a later request's answer), and the panel asks again at once instead of at its own turn.
let backs = 0;
/** How many times the connection has come back in this visit (NET-2). */
export const backsSoFar = (): number => backs;
/** A request reached the server (whatever it answered), its answer arriving at `at`. */
export function netOk(at: number = Date.now()): void { lastAnswerAt = Math.max(lastAnswerAt ?? at, at); if (failing) { failing = false; backs++; emit(); window.dispatchEvent(new Event(BACK_EVENT)); } }
/** After a refused panel is answered, the next one answered does not set the others asking again before this time:
 *  one wave of answers when the database comes back asks each panel left waiting once, and a route that keeps failing
 *  is not asked again with every answer of the rest (the review of DB-R2b, 16 Dec 2026). */
const REFUSAL_GAP_MS = 10_000;
let refusalOverAt = -Infinity;
/** A panel whose refresh the server had refused is answered (lib/useApi.ts): the server serves again, so the panels
 *  still waiting ask again now (BACK_EVENT), at most once in REFUSAL_GAP_MS. */
export function refusalOver(): void {
  const now = Date.now();
  if (now - refusalOverAt < REFUSAL_GAP_MS) return;
  refusalOverAt = now; window.dispatchEvent(new Event(BACK_EVENT));
}
/** NET-5 (21 Dec 2026): `f` at each return of the connection: a BACK_EVENT whose count moved, or an "online"; not
 *  refusalOver's BACK_EVENT (the count unmoved: a part the server had refused is answered, which says nothing of the
 *  connection). For a reader whose last ask got no answer, as lib/watch.ts listens (App.tsx's `me` asks at any BACK_EVENT);
 *  a return before it listens is not the reader's (it asks for itself just after). Returns the way to stop listening. */
export function onReturn(f: () => void): () => void {
  let seen = backs;
  const back = () => { if (backs !== seen) { seen = backs; f(); } };
  window.addEventListener(BACK_EVENT, back); window.addEventListener("online", f);
  return () => { window.removeEventListener(BACK_EVENT, back); window.removeEventListener("online", f); };
}
/** A request did not get through. */
export function netFail(): void { if (!failing) { failing = true; emit(); } }

// FOLLOW-3's review (24 Dec 2026): the header's UPD, "When the last payload landed" (components/Topbar.tsx), is the
// arrival of the newest payload in this visit, as `lastAnswerAt` takes an answer's (NC-1), whichever request it
// answered. A payload is an answer to api() (lib/api.ts), read whole with an ok status and a body that parses as
// JSON: health, every panel's read, the account's own record (`me`), the watchlist's, the paper book's and the
// notifications' reads and writes, search, and the manager's list of accounts. Not a payload: a refusal (the
// server's error words, a 404's "Not found" too), a 401, an answer cut off, or none; a kept copy drawn without a
// connection (lib/keep.ts), which did not land in this visit; the answers to post() and authInfo() (lib/api.ts), the
// sign-in screens' requests (a sign-in, a sign-up and the question of how an account is opened), a new password, and
// the manager's approve, enable, disable, reset and test email, which answer the person's action with its outcome (a
// token, a sent email, a temporary password); and the site's own version.json (lib/update.ts), not the server's.
// Until then UPD was set after each refresh whatever it got (main: "UPD 13:58 SGT" where health got no connection
// and nothing had landed), and since FOLLOW-3 only at health's answer (blank, or an older time, where health was
// refused or cut while the market table landed)
let landedAt: number | null = null;
const LANDED = "om:landed";
/** A payload landed (lib/api.ts), its answer arriving at `at`. */
export function landed(at: number): void { if (landedAt != null && at <= landedAt) return; landedAt = at; window.dispatchEvent(new Event(LANDED)); }
/** When the newest payload of this visit landed (epoch ms), or null where none has. */
export function useLanded(): number | null {
  const [s, setS] = useState(landedAt);
  useEffect(() => { const f = () => setS(landedAt); f(); window.addEventListener(LANDED, f); return () => window.removeEventListener(LANDED, f); }, []);
  return s;
}
/** A panel starts (`at`: when the data it shows was received) or stops (null) showing data that is not a fresh
 *  answer, and why (`why`). */
export function keptShown(id: symbol, at: number | null, why: NotFresh = "slow"): void {
  if (at == null) { if (kept.delete(id)) emit(); return; }
  const k = kept.get(id);
  if (k?.at !== at || k.why !== why) { kept.set(id, { at, why }); emit(); }
}

/** `keptAt`: the oldest data in view that is not a fresh answer; `lastAt`: when the server last answered this page
 *  (the bar's time when there is no connection and nothing kept is in view); `why`: the reason the bar gives, the
 *  server's database first, then another error of the server, then a slow answer. */
export interface NetState { offline: boolean; keptAt: number | null; lastAt: number | null; why: NotFresh | null }
const read = (): NetState => {
  const v = [...kept.values()], has = (w: NotFresh) => v.some((k) => k.why === w);
  return { offline: failing || navigator.onLine === false, keptAt: v.length ? Math.min(...v.map((k) => k.at)) : null, lastAt: lastAnswerAt, why: has("db") ? "db" : has("server") ? "server" : v.length ? "slow" : null };
};
export function useNet(): NetState {
  const [s, setS] = useState(read);
  useEffect(() => {
    const f = () => setS(read());
    f();
    window.addEventListener(EVENT, f); window.addEventListener("online", f); window.addEventListener("offline", f);
    return () => { window.removeEventListener(EVENT, f); window.removeEventListener("online", f); window.removeEventListener("offline", f); };
  }, []);
  return s;
}

/** The title of an as-of whose screen's last refresh was refused while it kept its figures (DB-R2b): the figures are
 *  of that time, not updated since. `error` is the request's own words (the server's fixed words, or the page's). */
export const notUpdatedTip = (error: string): string => `Not updated: the last refresh failed (${error}). The figures are as of this time; the Monitor asks again at its next refresh.`;
