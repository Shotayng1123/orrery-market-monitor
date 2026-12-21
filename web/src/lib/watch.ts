// The signed-in user's watchlist: the symbols they have starred. Kept on the server (so the laptop and the
// phone agree), loaded once per sign-in and shared by every star on the page. In the dev server's mock feed
// (VITE_DEV_MOCK=1) the list is the mock's, kept in this browser (lib/mock.ts), so the star, the add box and
// removal can be tried in the local copy.
import { useEffect, useState } from "react";
import { api, ApiError, DB_UNREAD, DB_UNWRITTEN, onSignInEnd } from "./api";
import { DEV_MOCK } from "./useApi";
import { BACK_EVENT, backsSoFar, REFRESH_EVENT } from "./net";
import { mockWatchSet, mockWatchSyms } from "./mock";

let symbols: Set<string> | null = null;
// why the list could not be read, until it is (WS-1, 20 Dec 2026: until then a list that could not be read was taken
// as an empty one, and every star said its name was not on it)
let readErr: string | null = null;
let loading: Promise<void> | null = null;
// WS-2 (21 Dec 2026): the last read got no answer (no connection, or its answer cut off), not a refusal
let readNone = false;
// how many times a change of a name (setWatched) has put the server's own list in place: a read begun before that ends
// with an older list, or a refusal, and is not used (the review of WS-2: a read on its way while a name was added put
// every star back to "?", or the name's star unlit for the visit)
let written = 0;
// the sign-in the list was read for: an answer that comes after that sign-in has ended is not used
let gen = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

/** Why, in the page's words: the server's own where it explains a refusal (a 4xx: "Unknown symbol X") or names its
 *  database (its fixed words for a read or a write that failed: DB-R1, DB-W1), fixed words for another fault (a 5xx's
 *  text could be its database driver's on a server from before DB-W1: the review of WS-1), the connection's where
 *  there is none. */
function why(e: unknown): string {
  if (!(e instanceof ApiError)) return e instanceof Error ? e.message : String(e);
  if (e.status === 0 || e.status === 401 || e.message === DB_UNREAD || e.message === DB_UNWRITTEN) return e.message;
  return e.status >= 500 ? "the Monitor's server answered with an error" : e.message;
}
const readList = (): Promise<{ symbols: string[] }> => (DEV_MOCK ? Promise.resolve(mockWatchSyms()) : api<{ symbols: string[] }>("watch_syms"));

// `retry`: this read is the ask again below (WS-2), which does not ask again in its turn
function load(retry = false): Promise<void> {
  const g = gen, backs = backsSoFar(), w = written;
  // the list read: the line at the foot that said it could not be (rereadWatch) goes with it, a name's line stays (the
  // re-check of WS-2: it said "Its stars show no state" for up to six seconds above lit stars)
  loading ??= readList().then((r) => { if (g !== gen) return; if (w !== written) { loading = null; return; } symbols = new Set(r.symbols); readErr = null; readNone = false; emit(); clearNotice(null); })
    .catch((e: unknown) => {
      if (g !== gen) return; loading = null;
      if (w !== written) return;
      const none = !(e instanceof ApiError) || e.status === 0;
      // WS-2: no answer, and the connection came back while the read was on its way: that return found it on its way
      // and asked nothing, so it asks again now, once (as lib/useApi.ts, NET-2); what was on screen stays meanwhile
      if (none && !retry && backsSoFar() !== backs) return load(true);
      // a failure that changes nothing (the list still unread, for the same reason) tells no one: each telling moves
      // useWatch's version, and WATCHLIST's list and feed, asked by it, would ask again, and their answers, each a
      // return of the connection, would read this again (the WS-2 check: a loop of a few milliseconds while it got no
      // answer)
      const err = why(e), same = readErr === err && symbols != null && symbols.size === 0;
      if (!same) symbols = new Set();
      readErr = err; readNone = none; if (!same) emit();
    });
  return loading;
}

// WS-2 (21 Dec 2026): a list that could not be read is asked for again as a panel is (lib/useApi.ts), not only when a
// star is pressed (WS-1) or a name is changed (setWatched below: its answer is the whole list): where it got no answer,
// when the connection comes back (BACK_EVENT whose count moved, or an "online"); where the server refused it, where a
// panel it had refused is answered (refusalOver's BACK_EVENT, the count unmoved), not at the connection's return
// (NET-2b: asked again there, a refusal and a request that gets no answer set each other asking); and either way at
// each of the page's refreshes (REFRESH_EVENT, as BR-1, once a minute). Until
// then every star stayed a "?" and a headline named none of the list's names until a star was pressed or a name added.
// Listened for once, from the first page that draws a star or the list
let listening = false;
function listen(): void {
  if (listening || typeof window === "undefined") return;
  listening = true;
  let seen = backsSoFar();
  const again = () => { if (readErr != null && !loading) void load(); };
  window.addEventListener(BACK_EVENT, () => { const conn = backsSoFar() !== seen; seen = backsSoFar(); if (conn === readNone) again(); });
  window.addEventListener(REFRESH_EVENT, again);
  window.addEventListener("online", () => { if (readNone) again(); });
}

// The list is the sign-in's: when it ends, what was read is dropped and the next sign-in reads its own (the review of
// WS-1: after a 401 the stars said "could not be read (Signed out)" once signed in again, and an account signed in
// after another in the same tab was shown the other's stars)
onSignInEnd(() => { gen++; symbols = null; readErr = null; loading = null; clearNotice(); emit(); });

/** Asks for the list again where it could not be read (a star pressed while it says so); if it still cannot be read,
 *  the line at the foot says so, as the star's own words show only where a pointer can rest on it. A read already on
 *  its way (one of WS-2's, at a refresh or the connection's return) is the press's read: the line follows its end (the
 *  review of WS-2: until then the press asked nothing and nothing was said). */
export function rereadWatch(): void {
  if (readErr == null) return;
  const g = gen;
  void (loading ?? load()).then(() => { if (g === gen && readErr != null) say(`Your watchlist could not be read. ${sentence(readErr)} Its stars show no state until it is.`, null); });
}
/** Whether the list could not be read (the add box then does not say "Added" for a name that may have been on it). */
export const watchUnread = (): boolean => readErr != null;

/** Adds or removes a symbol: the star flips at once. A refusal does not say whether the change was written (the server
 *  reads the list back after writing it, and that read can be what failed), so the list is then asked for again and
 *  the stars show what it holds; where it cannot be read, only this symbol is put back (not the whole list as it was
 *  before: a change that ended meanwhile stays). Returns why it was not saved, or null when it was. */
export async function setWatched(symbol: string, on: boolean, name?: string): Promise<string | null> {
  const g = gen, put = (want: boolean) => { symbols = new Set(symbols ?? []); if (want) symbols.add(symbol); else symbols.delete(symbol); emit(); };
  put(on);
  try {
    const r = DEV_MOCK ? mockWatchSet(symbol, on, name) : await api<{ symbols: string[] }>("watch_set", undefined, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ symbol, on, name }) });
    if (g !== gen) return null;
    written++; symbols = new Set(r.symbols); readErr = null; emit(); clearNotice(symbol); clearNotice(null);
    return null;
  } catch (e) {
    if (g !== gen) return null;
    const err = why(e);
    try {
      // as a read of the list (load above): not used where another change put the server's list in place meanwhile (the
      // re-check of WS-2: a refused change's read, answered after a later change's, put the older list back)
      const w0 = written, r = await readList();
      if (g !== gen) return null;
      if (w0 === written) { written++; symbols = new Set(r.symbols); readErr = null; emit(); clearNotice(null); }
      if (symbols?.has(symbol) === on) { clearNotice(symbol); return null; }   // it was written after all
    } catch {
      if (g === gen) put(!on);
    }
    return err;
  }
}

// ---- the line at the foot that says a star's change was not saved, and why (FootBars' #watchbar), for six seconds
// (WS-1: until then the star went back without a word) ----
export const NOT_SAVED_MS = 6000;
// n: a new line each time, so that the same words said again are announced again (the review of WS-1)
let notice: { text: string; symbol: string | null; n: number } | null = null, noticeN = 0, noticeTimer: ReturnType<typeof setTimeout> | undefined;
const noticeSubs = new Set<() => void>();
const noticeEmit = () => noticeSubs.forEach((f) => f());
/** An error's words as a sentence: "the Monitor's database could not be read" -> "The Monitor's database could not be read." */
const sentence = (s: string): string => { const t = s.trim().replace(/[.\s]+$/, ""); return t ? `${t[0].toUpperCase()}${t.slice(1)}.` : ""; };
function say(text: string, symbol: string | null): void {
  notice = { text, symbol, n: ++noticeN }; noticeEmit();
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice = null; noticeEmit(); }, NOT_SAVED_MS);
}
/** Takes the line down: all of it, or only where it speaks of this symbol (a later change of it was saved, and the line
 *  would say the opposite of the star: the review of WS-1), or (null) only where it says the list could not be read
 *  (the list has been read since: the re-check of WS-2). */
function clearNotice(symbol?: string | null): void {
  if (!notice || (symbol !== undefined && notice.symbol !== symbol)) return;
  clearTimeout(noticeTimer); notice = null; noticeEmit();
}
/** The words for a change the server did not save: `on` is what was asked (true: add it). */
export const notSavedWords = (symbol: string, on: boolean, name: string | undefined, error: string): string =>
  `Not saved: ${name ? `${name} (${symbol})` : symbol} is still ${on ? "not on" : "on"} your watchlist. ${sentence(error)}`.trim();
export function notSaved(symbol: string, on: boolean, name: string | undefined, error: string): void { say(notSavedWords(symbol, on, name, error), symbol); }
/** The line while it is up (its words and its number), else null. */
export function useWatchNotice(): { text: string; n: number } | null {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set((n) => n + 1); noticeSubs.add(f); return () => { noticeSubs.delete(f); }; }, []);
  return notice;
}

/** The watched symbols (empty until loaded), a version counter that changes whenever the list does, and why the list
 *  could not be read (null once it is). */
export function useWatch(): { has: (s: string) => boolean; list: string[]; ready: boolean; version: number; error: string | null } {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const f = () => setVersion((v) => v + 1);
    subs.add(f); listen();
    if (!symbols) void load();
    return () => { subs.delete(f); };
  }, []);
  return { has: (s) => !!symbols?.has(s), list: [...(symbols ?? [])], ready: symbols != null, version, error: readErr };
}
