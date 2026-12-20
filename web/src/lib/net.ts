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
 *  instead of waiting for their own turn, which for some is half an hour. */
export const BACK_EVENT = "om:back";
const emit = () => window.dispatchEvent(new Event(EVENT));

/** A request reached the server (whatever it answered). */
export function netOk(): void { if (failing) { failing = false; emit(); window.dispatchEvent(new Event(BACK_EVENT)); } }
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
/** A request did not get through. */
export function netFail(): void { if (!failing) { failing = true; emit(); } }
/** A panel starts (`at`: when the data it shows was received) or stops (null) showing data that is not a fresh
 *  answer, and why (`why`). */
export function keptShown(id: symbol, at: number | null, why: NotFresh = "slow"): void {
  if (at == null) { if (kept.delete(id)) emit(); return; }
  const k = kept.get(id);
  if (k?.at !== at || k.why !== why) { kept.set(id, { at, why }); emit(); }
}

// NC-1 (20 Dec 2026): per panel with data on screen, kept or fresh, when that data was received. With no connection the
// bar gives the oldest of these: until then it gave a time only for kept copies, so a connection lost while the screens
// showed their own answers said "No connection." alone, the time of what was on screen nowhere
const shown = new Map<symbol, number>();
const oldestShown = (): number | null => (shown.size ? Math.min(...shown.values()) : null);
let shownMin: number | null = null;
/** A panel shows data received at `at`, or none (null). */
export function dataShown(id: symbol, at: number | null): void {
  if (at == null) shown.delete(id); else shown.set(id, at);
  const m = oldestShown();
  if (m !== shownMin) { shownMin = m; emit(); }
}

/** `keptAt`: the oldest data in view that is not a fresh answer; `shownAt`: the oldest data in view, fresh or not (the
 *  bar's time when there is no connection); `why`: the reason the bar gives, the server's database first, then another
 *  error of the server, then a slow answer. */
export interface NetState { offline: boolean; keptAt: number | null; shownAt: number | null; why: NotFresh | null }
const read = (): NetState => {
  const v = [...kept.values()], has = (w: NotFresh) => v.some((k) => k.why === w);
  return { offline: failing || navigator.onLine === false, keptAt: v.length ? Math.min(...v.map((k) => k.at)) : null, shownAt: oldestShown(), why: has("db") ? "db" : has("server") ? "server" : v.length ? "slow" : null };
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
