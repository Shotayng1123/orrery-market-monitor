// Adding a name to the watchlist by part of its name or of its ticker (Shota, 19 Nov 2026: "see some candidates,
// not exact match"). The candidates are the server's `search`, the same one the search box at the top uses: the
// Monitor's own instruments, the index constituents it holds, then Yahoo Finance.
import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";
import { backsSoFar, onReturn } from "./net";
import { DEV_MOCK } from "./useApi";
import { mockAction } from "./mock";
import { setWatched, watchUnread } from "./watch";

export interface Hit { symbol: string; name: string; kind: string; note: string }

/** The names that match `q`, asked for a moment after the typing stops. `term` is what `hits` were found for,
 *  so a caller can tell candidates for an earlier spelling from candidates for what is typed now. `failed`: why the
 *  search for `term` failed, where it did (NET-5, 21 Dec 2026: names not looked up are not "no names"; until then a
 *  failure read as no match, and Enter added or opened the text typed). One that got no answer is asked again when the
 *  connection comes back (lib/net.ts onReturn) while the same text is in the box, and at once, once, where it came back
 *  while that search was on its way (NET-2); one the server refused is not (NET-2b): it is asked again when the text
 *  changes, as before. */
export function useCandidates(q: string, delay = 260): { hits: Hit[]; busy: boolean; term: string; failed: string | null } {
  const [found, setFound] = useState<{ term: string; hits: Hit[]; failed: string | null }>({ term: "", hits: [], failed: null });
  const [busy, setBusy] = useState(false), [again, setAgain] = useState(0);
  // `none`: the search for the text in the box got no answer (set as it fails; none while one is on its way); `retried`:
  // the next search is the ask again at once below; `lastQ`: the text the last search was for (asked again, it waits for
  // no typing)
  const seq = useRef(0), none = useRef(false), retried = useRef(false), lastQ = useRef<string | null>(null);
  useEffect(() => onReturn(() => { if (none.current) { none.current = false; setAgain((n) => n + 1); } }), []);
  useEffect(() => {
    const term = q.trim(), my = ++seq.current, same = lastQ.current === q, retry = retried.current && same;   // a new text gets its own
    retried.current = false; none.current = false; lastQ.current = q;
    if (!term) { setFound({ term: "", hits: [], failed: null }); setBusy(false); return; }
    setBusy(true);
    const t = setTimeout(async () => {
      const backs = backsSoFar();
      let r: { rows?: Hit[] } | null;
      try { r = DEV_MOCK ? (mockAction("search", { q: term }) as { rows: Hit[] }) : await api<{ rows: Hit[] }>("search", { q: term }); }
      catch (e) {
        if (my !== seq.current) return;
        const no = !(e instanceof ApiError) || e.status === 0;
        if (no && !retry && backsSoFar() !== backs) { retried.current = true; setAgain((n) => n + 1); return; }   // still busy
        none.current = no; setFound({ term, hits: [], failed: e instanceof Error ? e.message : String(e) }); setBusy(false); return;
      }
      if (my === seq.current) { setFound({ term, hits: r?.rows ?? [], failed: null }); setBusy(false); }   // (an empty answer: no names; NET-5's review, S-3)
    }, same ? 0 : delay);
    return () => clearTimeout(t);
  }, [q, delay, again]);
  return { hits: found.hits, busy, term: found.term, failed: found.failed };
}

export interface AddBox {
  text: string; setText: (v: string) => void;
  hits: Hit[]; busy: boolean;
  sel: number; setSel: (i: number) => void;       // the candidate the arrow keys have reached; -1 = none
  msg: { kind: "err" | "ok"; text: string } | null;
  addHit: (h: Hit) => Promise<void>;
  submit: () => Promise<void>;
  // NET-5's review: why the names for what is typed could not be looked up (S-6: until then nothing said so before Enter,
  // as if there were no such name), and `drop`, which takes back a press waiting for the names (the reader left the box,
  // or pressed Escape: S-4)
  failed: string | null;
  drop: () => void;
}
/** The add box of the watchlist. A candidate is added by choosing it. Enter (or ADD) adds:
 *    - the candidate whose symbol is exactly what was typed, whatever its case;
 *    - otherwise the candidate the arrow keys have reached;
 *    - otherwise, when there are candidates, nothing: it says to choose one (a name is never added by a guess);
 *    - with no candidates, the text itself as a symbol, as before (the server says if it does not know it).
 *  NET-5: pressed while the names for what is typed are on their way, it waits for them and then adds as above (until
 *  then it took "none yet" for "none" and added the text itself: "toyota", a row of nothing); where they could not be
 *  looked up, it adds nothing and says so, and the words go once the names are in. */
export function useAddBox(has: (symbol: string) => boolean): AddBox {
  const [text, setTextRaw] = useState("");
  const [sel, setSel] = useState(-1);
  const [msg, setMsg] = useState<AddBox["msg"]>(null);
  const { hits, busy, term, failed } = useCandidates(text);
  const typed = text.trim(), fresh = term === typed;
  const shown = fresh ? hits : [];
  // NET-5: `want`: Enter or ADD was pressed while the names for what is typed were on their way; `lost`: the words a press
  // put up where they could not be looked up
  const [want, setWant] = useState(false), lost = useRef<AddBox["msg"]>(null);
  const setText = (v: string) => { setTextRaw(v); setMsg(null); setSel(-1); setWant(false); };
  const addHit = async (h: Hit) => {
    if (has(h.symbol)) { setMsg({ kind: "ok", text: `${h.name} (${h.symbol}) is already in your list` }); return; }
    // where the list could not be read, the name may have been on it: the words then say only what is now true (the
    // review of WS-1: "Added" was said of a name that was there)
    const unread = watchUnread(), err = await setWatched(h.symbol, true, h.name);
    if (err) setMsg({ kind: "err", text: err });
    else { setTextRaw(""); setSel(-1); setMsg({ kind: "ok", text: unread ? `${h.name} (${h.symbol}) is on your watchlist` : `Added ${h.name} (${h.symbol})` }); }
  };
  const submit = async () => {
    if (!typed) return;
    if (busy || !fresh) { setWant(true); return; }
    setWant(false);
    if (failed) { lost.current = { kind: "err", text: `The names could not be looked up: ${failed}. Nothing was added.` }; setMsg(lost.current); return; }
    const exact = shown.find((h) => h.symbol.toLowerCase() === typed.toLowerCase());
    if (exact) return addHit(exact);
    if (sel >= 0 && sel < shown.length) return addHit(shown[sel]);
    if (shown.length) { setMsg({ kind: "ok", text: "Choose one of the names in the list" }); return; }
    const err = await setWatched(/^[a-z]{1,5}$/.test(typed) ? typed.toUpperCase() : typed, true);
    if (err) setMsg({ kind: "err", text: err }); else { setTextRaw(""); setMsg(null); }
  };
  // the names for what is typed are in: a press that waited for them adds now, and the words saying they could not be
  // looked up go
  useEffect(() => {
    if (!fresh || busy) return;
    if (!failed) setMsg((m) => (m != null && m === lost.current ? null : m));
    if (want) void submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, busy, failed, want]);
  return { text, setText, hits: shown, busy: typed !== "" && (busy || !fresh), sel, setSel, msg, addHit, submit, failed: typed !== "" && fresh && !busy ? failed : null, drop: () => setWant(false) };
}
