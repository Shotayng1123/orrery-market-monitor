// The signed-in user's watchlist: the symbols they have starred. Kept on the server (so the laptop and the
// phone agree), loaded once per session and shared by every star on the page. In the dev server's mock feed
// (VITE_DEV_MOCK=1) the list is the mock's, kept in this browser (lib/mock.ts), so the star, the add box and
// removal can be tried in the local copy.
import { useEffect, useState } from "react";
import { api } from "./api";
import { DEV_MOCK } from "./useApi";
import { mockWatchSet, mockWatchSyms } from "./mock";

let symbols: Set<string> | null = null;
// why the list could not be read, until it is (WS-1, 20 Dec 2026: until then a list that could not be read was taken
// as an empty one, and every star said its name was not on it)
let readErr: string | null = null;
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

function load(): Promise<void> {
  loading ??= (DEV_MOCK ? Promise.resolve(mockWatchSyms()) : api<{ symbols: string[] }>("watch_syms")).then((r) => { symbols = new Set(r.symbols); readErr = null; emit(); }).catch((e: unknown) => { symbols = new Set(); readErr = errText(e); loading = null; emit(); });
  return loading;
}

/** Asks for the list again where it could not be read (a star pressed while it says so). */
export function rereadWatch(): void { if (readErr != null && !loading) void load(); }

/** Adds or removes a symbol. The star flips at once and is put back if the server refuses. */
export async function setWatched(symbol: string, on: boolean, name?: string): Promise<string | null> {
  const before = new Set(symbols ?? []);
  symbols = new Set(before); if (on) symbols.add(symbol); else symbols.delete(symbol);
  emit();
  try {
    const r = DEV_MOCK ? mockWatchSet(symbol, on, name) : await api<{ symbols: string[] }>("watch_set", undefined, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ symbol, on, name }) });
    symbols = new Set(r.symbols); readErr = null; emit();
    return null;
  } catch (e) { symbols = before; emit(); return errText(e); }
}

// ---- the line at the foot that says a star's change was not saved, and why (FootBars' #watchbar), for six seconds
// (WS-1: until then the star went back without a word) ----
export const NOT_SAVED_MS = 6000;
let notice: string | null = null, noticeTimer: ReturnType<typeof setTimeout> | undefined;
const noticeSubs = new Set<() => void>();
/** An error's words as a sentence: "the Monitor's database could not be read" -> "The Monitor's database could not be read." */
const sentence = (s: string): string => { const t = s.trim().replace(/[.\s]+$/, ""); return t ? `${t[0].toUpperCase()}${t.slice(1)}.` : ""; };
/** The words for a change the server did not save: `on` is what was asked (true: add it). */
export const notSavedWords = (symbol: string, on: boolean, name: string | undefined, error: string): string =>
  `Not saved: ${name ? `${name} (${symbol})` : symbol} is still ${on ? "not on" : "on"} your watchlist. ${sentence(error)}`.trim();
export function notSaved(symbol: string, on: boolean, name: string | undefined, error: string): void {
  notice = notSavedWords(symbol, on, name, error); noticeSubs.forEach((f) => f());
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice = null; noticeSubs.forEach((f) => f()); }, NOT_SAVED_MS);
}
/** The line's words while it is up, else null. */
export function useWatchNotice(): string | null {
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
    subs.add(f);
    if (!symbols) void load();
    return () => { subs.delete(f); };
  }, []);
  return { has: (s) => !!symbols?.has(s), list: [...(symbols ?? [])], ready: symbols != null, version, error: readErr };
}
