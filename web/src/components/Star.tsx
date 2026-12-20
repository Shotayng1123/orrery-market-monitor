import { notSaved, rereadWatch, setWatched, useWatch } from "../lib/watch";

/** The watchlist star beside a name: filled when the symbol is on the user's list; a click adds or removes it.
 *  A change the server does not save puts the star back and says so at the foot (FootBars' #watchbar); a list that
 *  could not be read gives no star a state: each is a "?" in the warning's colour (the glyph says it without the colour:
 *  the review of WS-1), says so in its title, and a click asks for the list again (WS-1, 20 Dec 2026: until then the
 *  star went back without a word, and an unread list drew every star unlit). */
export function Star({ symbol, name }: { symbol: string; name?: string }) {
  const w = useWatch();
  if (w.error != null) {
    const t = `Your watchlist could not be read (${w.error}). Press to read it again.`;
    return <span className="star unk" role="button" aria-label={t} title={t} onClick={(e) => { e.stopPropagation(); rereadWatch(); }}>?</span>;
  }
  const on = w.has(symbol);
  return (
    <span className={`star${on ? " on" : ""}`} role="button" aria-pressed={on} title={on ? `Remove ${name ?? symbol} from my watchlist` : `Add ${name ?? symbol} to my watchlist`}
      onClick={(e) => { e.stopPropagation(); void setWatched(symbol, !on, name).then((err) => { if (err) notSaved(symbol, !on, name, err); }); }}>{on ? "★" : "☆"}</span>
  );
}
