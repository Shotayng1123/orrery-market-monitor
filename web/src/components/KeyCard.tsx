// A KEY DATA label whose words are a tooltip on a computer and, on a phone's screen, which has no tooltip, a card that
// a tap on the label opens in a sheet, as the Daily limits line's (components/LimitChip.tsx LimitsLabel). Since A7
// (8 Dec 2026): the average daily volume (60d), whose card says how it is worked out (lib/stock.ts volumeWords). The
// label keeps its place and its size: no line is added and no row grows for it (the label is the same text in an
// inline span). Nothing is listened for until it is tapped.
import { useState, type ReactNode } from "react";
import { Sheet } from "./Sheet";

export function KeyCard({ title, card, tap, id, children }: { title: string; card: string[]; tap: boolean; id: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  if (!tap) return <>{children}</>;
  return (
    <>
      <span role="button" tabIndex={0} className="kcard" data-card={id} aria-label={`${title}: how it is worked out`}
        onClick={(e) => { e.stopPropagation(); setOpen(true); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); setOpen(true); } }}>{children}</span>
      {open && <Sheet title={title} id={id} onClose={() => setOpen(false)}>{card.map((p) => <p key={p} className="psrc-p">{p}</p>)}</Sheet>}
    </>
  );
}
