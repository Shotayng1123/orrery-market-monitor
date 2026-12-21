import { useEffect, useRef, useState } from "react";
import { useCandidates, type Hit } from "../lib/candidates";
import { openAsset } from "./CompanyCard";
import { hitLine } from "../lib/labels";
import { termMode } from "../lib/prefs";

/** Top-right search: Monitor instruments, index constituents, then Yahoo Finance; Enter or click opens the asset page.
 *  On a computer "/" jumps to the box (a key cap at its right says so). On a phone the results are rows a finger can
 *  hit, under the field: the whole name first, then the symbol and what it is (the designer's D-10 and D-37,
 *  19 Nov 2026: 27-px rows of 9-px type lay over the field, and the placeholder ended in a cut "("). */
export function Search() {
  const [q, setQ] = useState("");
  // NET-5 (21 Dec 2026): the add box's search (lib/candidates.ts): one that got no answer is asked again when the connection
  // comes back, and Enter does not guess while the names for what is typed are on their way or could not be looked up.
  // Until then a failed search read as no match and nothing asked it again: Enter opened the text typed as a symbol
  const { hits, busy, term, failed } = useCandidates(q);
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const [want, setWant] = useState(false);   // Enter pressed while the names for what is typed were on their way
  const box = useRef<HTMLDivElement>(null), inp = useRef<HTMLInputElement>(null);
  const typed = q.trim(), fresh = term === typed;
  // only the names for what is typed are listed and reached by the arrow keys: those of an earlier spelling, while the new
  // one's are on their way, are not (NET-5's review, S-2: Enter then waited and opened the new list's first name, not the
  // row the arrows had reached), and the list says "searching …" instead, as the add box's does
  const shown = fresh ? hits : [];
  // `closed`: Escape closed the list, and an answer does not open it again until the reader types (S-7)
  const closed = useRef(false);
  // an answer, or its failure, opens the list at its first name, as an answer did, where the reader is in the box: one asked
  // again at the connection's return, minutes later, does not open over a page the reader has gone on to (its names show
  // when the box is entered again)
  useEffect(() => { if (!term) return; setSel(0); if (document.activeElement === inp.current && !closed.current) setOpen(true); }, [hits, term]);
  const enter = (waited = false) => {
    if (!typed) return;
    // the list says "searching …" meanwhile; where the names shown are already those of what is typed (a space added, a
    // letter typed and taken back: the same search asked again) the row the arrows reached is opened at once (the re-check
    // of NET-5's review, S2-backspace: Enter waited and then opened the first row)
    if (!fresh || (busy && !shown.length)) { setWant(true); setOpen(true); return; }
    setWant(false);
    if (failed) { setOpen(true); return; }   // no page for a guess: the list says the search could not be made
    // (never the text typed while names are listed: an arrow pressed while none were listed left no row chosen; the final
    // check of NET-5's re-check)
    go(shown[waited ? 0 : sel] ?? shown[0] ?? { symbol: typed.toUpperCase(), name: typed, kind: "", note: "" });
  };
  // an Enter that waited for the names acts once they are in, on the first of them (where the list opens), while the reader
  // is still in the box: leaving it (a click elsewhere, Tab, Escape, another tab or Back) drops it (S-1)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (want && fresh && !busy && document.activeElement === inp.current) enter(true); }, [want, fresh, busy]);
  useEffect(() => {
    const off = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) { setOpen(false); setWant(false); } };   // a click elsewhere drops a waiting Enter
    const moved = () => setWant(false);   // another tab, Back: the reader has gone on (S-1)
    window.addEventListener("hashchange", moved);
    const key = (e: KeyboardEvent) => { if (e.key === "/" && (e.target as HTMLElement | null)?.tagName !== "INPUT") { e.preventDefault(); box.current?.querySelector("input")?.focus(); } };
    window.addEventListener("mousedown", off); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("mousedown", off); window.removeEventListener("keydown", key); window.removeEventListener("hashchange", moved); };
  }, []);
  const go = (h: Hit | undefined) => { if (!h) return; setOpen(false); setQ(""); openAsset(h.symbol); };
  return (
    <div id="search" ref={box}>
      {/* the one-screen header's box is 88 px wide whatever the tabs (the designer's notes of 22 Nov 2026, revision 2): "Search" in
          it; its label and tooltip say the rest */}
      <input ref={inp} type="text" value={q} placeholder={termMode() ? "Search" : "Search stocks, bonds, currencies"} aria-label="Search stocks, bonds, currencies" title="Search stocks, bonds, currencies (key /)" onChange={(e) => { setQ(e.target.value); setWant(false); closed.current = false; }} onBlur={() => setWant(false)} onFocus={() => { if (shown.length || busy || (fresh && failed)) setOpen(true); }}
        onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.max(0, Math.min(shown.length - 1, s + 1))); } else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); } else if (e.key === "Enter") { e.preventDefault(); enter(); } else if (e.key === "Escape") { setOpen(false); setWant(false); closed.current = true; } }} />
      {!q && <kbd className="skey" aria-hidden="true" title="Press / to search">/</kbd>}
      {open && (shown.length > 0 || busy || (fresh && !!failed)) && (
        <div className="sres">
          {busy && !shown.length && <div className="sitem mut">searching …</div>}
          {!busy && fresh && failed && <div className="sitem mut" id="search-failed">The search could not be made: {failed}.</div>}
          {shown.map((h, i) => (
            <div key={h.symbol} className={`sitem${i === sel ? " on" : ""}`} onMouseEnter={() => setSel(i)} onMouseDown={(e) => { e.preventDefault(); go(h); }}>
              <b>{h.symbol}</b><span className="nm">{h.name}</span><span className="mut">{hitLine(h)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
