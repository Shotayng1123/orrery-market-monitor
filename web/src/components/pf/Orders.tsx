// ORDERS (P-2.2, 24 Nov 2026): a book's working orders and its order log, one order with what happened to it, and
// Cancel (the designer's PF-6, its first columns). `#portfolio/<id>/orders` and `#portfolio/<id>/orders/<number>`.
// An order shows when it was accepted, in SGT with the exchange's own time beside it, its side, its name, its size as
// entered and as rounded to whole lots, and its state; its own page adds who did what and when, and the sizing price
// with its time, how old it was at acceptance and its source. Nothing fills yet, and the page says so: no column for
// what does not exist (filled, left, the day's cap, the next bar: they come with the fills, P-2.5), no CSV (P-2.9).
// On a computer two panels, and an order opens at their right, read-only; on a phone cards and rows of three lines,
// and an order takes their place. What the device last read stands in for a lost connection, as on the book's other
// pages; a cancel needs the server. A server of before P-2.2 has no such routes: the page says so.
// When a row leaves WORKING ORDERS the next one moves to its place, under the pointer or the finger that has just
// pressed CANCEL there: every CANCEL is pressed in for a little over a second from a cancel's answer and from each change
// of the rows drawn, so that a second press at the same place cancels nothing (P22-1 of the checks of 30 Nov 2026).
// One order's page says the order's own rate and the average it was accepted on (the fix of 30 Nov 2026: before, only
// the ticket's accepted block said them, and after NEW ORDER or a reload no screen did), in that block's own words.
// A working order whose market is shut is not a bare "working" (P-2.3a, 30 Nov 2026): over the lists, one line for each
// market that has working orders and is not in a session, in the sentence the ticket says ("Tokyo is closed (holiday):
// from Tue 24 Nov's opening auction, 09:00 JST"), and the same sentence on the order's own page. The server makes the
// sentence at each read; a server of before sends none.
// A cancel the server answered is the order's state from then (STALE-1, 21 Dec 2026): a read of the list that the server
// refuses after it, or whose answer is still on its way, no longer leaves the order in WORKING ORDERS or on its own page with
// a live CANCEL, whose press sent a second cancel; and a
// list whose read the server refused says it is not updated, with RETRY, where until then nothing said so.
import { useEffect, useState, type ReactNode } from "react";
import { Panel } from "../Panel";
import { Section } from "../PhoneKit";
import { Drawer, flash, href, Muted } from "./shared";
import { grp, money, priceWords } from "./Ticket";
import { failureWords, noTicketRoute, PfError, pfOrderCancel, serverWords, useRead, waitsFor, type OrderAnswer, type OrdersAnswer } from "../../lib/pf";
import { useNet } from "../../lib/net";
import { ageWords, enteredWords, orderWords, sharesWords, SIDE_WORD, type SizeBy } from "../../lib/pf/size.ts";
import { stampBoth, stampSgt, VENUE_NAME, type Venue } from "../../lib/pf/calendar.ts";
import { ORDERS_NOT_ON_SERVER, ORDERS_NOTE } from "../../lib/pf/words.ts";
import { keptLine } from "../../lib/pf/adtv.ts";
import type { BookFull, OrderRow } from "../../lib/pf/types.ts";
import { fmtStamp } from "../../lib/time";

const TIMES = "times in SGT, the exchange's beside";
const CANCEL_OFFLINE = "Offline: a cancel needs the server. The order is still working.";
/** How long every CANCEL stays pressed in after a row of WORKING ORDERS has left or moved (ms). */
const HOLD_MS = 1200;
const EVENT: Record<string, string> = { accepted: "Accepted", cancelled: "Cancelled" };
/** A moment's two parts, each kept whole: in a narrow column (the lists beside an open order, at a large text size) the
 *  exchange's own time goes to a second line and nothing is cut. */
const Both = ({ t }: { t: string }) => { const i = t.indexOf(" ("); return i < 0 ? <>{t}</> : <><span className="nb">{t.slice(0, i)}</span> <span className="nb">{t.slice(i + 1)}</span></>; };

/** `above`: the book's own line drawn over the whole page, "kept" or "refused" (components/pf/Book.tsx), or "" for none. */
export function Orders({ book, phone, section, tick, above = "" }: { book: BookFull; phone: boolean; section: string; tick: number | string; above?: string }) {
  const [again, setAgain] = useState(0);
  const list = useRead<OrdersAnswer>("pf_orders", { id: book.id }, `${tick}|${again}`), net = useNet();
  const [msg, setMsg] = useState<string | null>(null), [busy, setBusy] = useState<number | null>(null);
  // one order, by its number in the book: asked when its page opens, again with the list (the book's turn, after a cancel)
  // and, as the book's other reads, where it got no answer, when the connection comes back (NET-5, lib/pf.ts useRead:
  // until then it was asked once, and "Offline" stood for good). An answer stays on screen while the next is on its way
  const n = /^[1-9]\d{0,8}$/.test(section) ? Number(section) : null;
  const one = useRead<OrderAnswer>("pf_order", n == null ? null : { id: book.id, order: String(n) }, `${tick}|${again}`);
  const oneError = (e: PfError): string => (e.status === 404 ? serverWords(e) + "." : failureWords(e, { offline: "Offline: an order's page needs the server.", signedOut: "Signed out: sign in again.", refused: (w) => `The order could not be read: ${w}.` }));

  // STALE-1 (B2): the orders cancelled here, as the cancel's answer gives them, in place of a row of the list that still
  // says WORKING: a cancel is never undone, so the server's answer to it is the order's state until a read of the list says
  // the same. Until then a read of the list refused after a cancel (lib/pf.ts useRead keeps its rows through a refusal)
  // kept the order in WORKING ORDERS with a live CANCEL, and a press there sent a second cancel. The order's own page the
  // same (the review of STALE-1): its read after the cancel on its way, past the hold, its last answer stood WORKING with a
  // live CANCEL, and in the list too while that read was on its way
  const [gone, setGone] = useState<Record<string, OrderRow>>({});
  // PF-R3 (22 Dec 2026): one order's read that answers it cancelled is its state from then too, as a cancel's answer is (a
  // cancel is never undone). Until then a cancel whose answer was lost, made by the server, and a read of the list it then
  // refused left the order in WORKING ORDERS with a live CANCEL beside a computer's drawer that read it CANCELLED, and on a
  // phone back from the order's own page. (Taken as the page is drawn, so that no drawing has the two disagree)
  const oneGone = one.data?.order.state === "cancelled" ? one.data.order : null;
  if (oneGone && !gone[`${book.id}:${oneGone.id}`]) setGone((g) => ({ ...g, [`${book.id}:${oneGone.id}`]: oneGone }));
  const now = (o: OrderRow): OrderRow => (o.state === "working" && gone[`${book.id}:${o.id}`]) || o;
  const d = list.data, rows = (d?.orders ?? []).map(now), working = rows.filter((o) => o.state === "working");
  const refusedList = !!(d && list.error && list.error.status !== 0), keptList = list.keptAt != null && !refusedList;
  // each market with working orders that is not in a session: how many wait, and for what
  const waiting = (["TSE", "NYSE"] as Venue[]).map((v) => { const of = working.filter((o) => o.venue === v); return { v, k: of.length, words: of.length ? waitsFor(of[0], d?.markets) : null }; }).filter((x) => x.words);
  // the working orders as drawn, and the hold after they change (not when the first rows arrive: nothing has moved). The
  // book's line above the whole page (`above`: components/pf/Book.tsx's kept or refused line) counts with them: it moves
  // the lists and a computer's drawer alike
  const ids = working.map((o) => o.id).join();
  const [drawn, setDrawn] = useState(ids), [hold, setHold] = useState(false), [aboveDrawn, setAboveDrawn] = useState(above);
  if (drawn !== ids) { setDrawn(ids); if (drawn) setHold(true); }
  if (aboveDrawn !== above) { setAboveDrawn(above); if (drawn) setHold(true); }
  useEffect(() => { if (!hold) return; const t = setTimeout(() => setHold(false), HOLD_MS); return () => clearTimeout(t); }, [hold, ids, above]);
  // ...and the hold after a line over the lists comes or goes (the review of STALE-1 and its re-checks): each moves every
  // row by its height, so a press meant for one order's CANCEL could land on the next one's ("Not updated", appearing as a
  // read after a cancel was refused, put the next order's CANCEL, live, where the reader had seen the one below it; the
  // markets line, going as a market opens, the same). ORDERS' own lines: "Offline", "Not updated", the line a cancel or the
  // lost connection puts there, and the markets line. They stand over the lists and, on a phone, over one order's page; a
  // computer's drawer stands beside them, and is not held for them. Each change holds anew for HOLD_MS. (Told by the lines
  // drawn, not measured: a measure of where the rows stood, from one drawing to the next, held an order's Cancel as its
  // page loaded, and still rows at a refresh after a font or the window had moved them: the final review of STALE-1)
  const over = [keptList && "kept", refusedList && "refused", (msg || (net.offline && working.length > 0)) && "msg", waiting.map((x) => x.v).join()].filter(Boolean).join("|");
  const [overDrawn, setOverDrawn] = useState(over), [shift, setShift] = useState(false);
  if (overDrawn !== over) { setOverDrawn(over); if (drawn) setShift(true); }
  useEffect(() => { if (!shift) return; const t = setTimeout(() => setShift(false), HOLD_MS); return () => clearTimeout(t); }, [shift, over]);

  // (a kept copy shown for a read with no answer: a cancel needs the server; one the server refused to read again is
  // answered by it, which checks a cancel itself, so its CANCEL stays live, as over a list read once and refused since)
  const off = net.offline || keptList;
  const entered = (o: OrderRow): string => enteredWords(o.by as SizeBy, o.value, book.kind, book.base, o.ccy);
  const cancel = (o: OrderRow) => {
    if (busy != null || off || hold) return;
    setBusy(o.id); setMsg(null);
    pfOrderCancel(book.id, o.id).then((a) => { if (a?.order?.id === o.id && a.order.state === "cancelled") setGone((g) => ({ ...g, [`${book.id}:${o.id}`]: a.order })); flash(`Paper order cancelled · ${orderWords(o)}`); setHold(true); setAgain((k) => k + 1); })
      // an answer that never came may be of a cancel that was made: the page says what it knows, and the list says which.
      // NET-5: the list and the order are read again now, and where that gets no answer, when the connection comes back
      // (lib/pf.ts useRead), so the page shows the order's state once the server answers, as it says; until then the order's
      // page showed WORKING with CANCEL for good, and the list waited for its turn, five refreshes on
      .catch((e: unknown) => { setMsg(failureWords(e, { offline: "No answer from the server: the cancel may not have been made. This page shows the order's state once the server answers.", signedOut: "Signed out: sign in again. The order was not cancelled.", refused: (w) => `Not cancelled: ${w}. Nothing was changed.` })); if (e instanceof PfError && e.status === 0) setAgain((k) => k + 1); })
      .finally(() => setBusy(null));
  };
  const cancelBtn = (o: OrderRow, id?: string) => <button type="button" className="pf-cancel" id={id} data-cancel={o.id} disabled={off || busy != null || hold || (shift && (phone || id !== "pf-o-cancel"))} onClick={() => cancel(o)}>{phone ? "Cancel" : "CANCEL"}</button>;
  const state = (o: OrderRow): ReactNode => (o.state === "cancelled" ? <>Cancelled <Both t={stampBoth(o.cancelledAt ?? "", o.venue, true)} /></> : "Working");

  // ---- one order ----
  // (the order's own: for a moment after another order is opened, the read still holds the last one's answer)
  const ready = n != null && one.data?.order.id === n ? one.data : null, o1 = ready ? now(ready.order) : null;
  // what happened to it, the cancel's answer with it where that stands for the read (the review of STALE-1: the head said
  // CANCELLED over the last read's lines, which said only that it was accepted)
  const events = !ready || !o1 ? [] : o1 !== ready.order && o1.cancelledAt && !ready.events.some((e) => e.kind === "cancelled") ? [...ready.events, { kind: "cancelled" as const, by: "account", at: o1.cancelledAt }] : ready.events;
  // (a read that failed says so in the order's place, as before NET-5: the read keeps no answer through a failure, lib/pf.ts
  // useRead; after a cancel the server answered, a refused read had left it drawn WORKING with CANCEL; NET-5's review,
  // readers-2)
  const refusedOne = one.error != null && one.error.status !== 0;
  const detail: ReactNode = n == null ? null : !o1 || refusedOne ? (one.error ? <p className="pf-err" id="pf-o-error">{oneError(one.error)}</p> : <Muted>loading…</Muted>) : (() => {
    const s = o1.sized, cross = o1.ccy !== book.base && s.askedLocal != null, ageAt = Math.max(0, Math.round((Date.parse(o1.at) - Date.parse(o1.price.at)) / 60e3));
    // the amount the size came to, where the entry was not that amount itself
    const came = s.askedBase == null ? "" : o1.by === "base" ? (cross ? ` (= ${money(o1.ccy, s.askedLocal!)})` : "") : ` (${money(book.base, s.askedBase)}${cross ? ` = ${money(o1.ccy, s.askedLocal!)}` : ""})`;
    return (
      <div className={phone ? "pfp-lines pf-o" : "pf-t-lines pf-o"}>
        <div id="pf-o-states">{events.map((e, i) => <div key={i}>{EVENT[e.kind] ?? e.kind} {stampBoth(e.at, o1.venue)} · by {e.by === "account" ? "you" : e.by}</div>)}</div>
        {waitsFor(o1, ready!.markets) && <div className="warn" id="pf-o-fill">{waitsFor(o1, ready!.markets)}</div>}
        <div id="pf-o-size">entered as "{entered(o1)}"{came} · rounded to {sharesWords(o1.qty)}{o1.lot > 1 ? ` (${grp(o1.lot)}-share lots)` : ""} · {s.leftShares != null ? `${sharesWords(s.leftShares)} not placed` : s.leftLocal != null ? `${money(o1.ccy, s.leftLocal)} not placed` : "not placed: –"}</div>
        {s.rate != null && s.adtv && <div id="pf-o-rate">{keptLine({ rate: s.rate, adtv: s.adtv })}</div>}
        <div id="pf-o-price">sizing price {priceWords(o1.ccy, o1.price.price)} {o1.ccy} · {stampSgt(o1.price.at)} · {ageWords(ageAt)} old at acceptance · {o1.price.source}{o1.price.tooOld ? " · too old to size an amount on: sized by shares" : ""}</div>
        {o1.fx && <div id="pf-o-fx">USD/JPY {o1.fx.rate.toFixed(3)} · {stampSgt(o1.fx.at)} · {o1.fx.source}</div>}
        <div className="m">{o1.name ?? o1.symbol} · {ORDERS_NOTE}</div>
        {o1.state === "working" && <div className="pf-o-acts">{cancelBtn(o1, "pf-o-cancel")}</div>}
      </div>
    );
  })();
  const head = o1 && !refusedOne ? `${orderWords(o1)} · ${o1.state.toUpperCase()}` : null;   // (no state of an earlier answer over a refusal)

  // ---- the lists ----
  const lines: ReactNode = (
    <>
      {waiting.length > 0 && <div className="pf-msg pf-orders-markets" id="pf-orders-markets">{waiting.map((x) => <div key={x.v} data-venue={x.v}>{x.k} working {x.k === 1 ? "order" : "orders"} in {VENUE_NAME[x.v]} · {x.words}</div>)}</div>}
      {keptList && <p className="pf-mut pf-kept" id="pf-orders-kept">Offline: what this device last read, as of {fmtStamp(new Date(list.keptAt!))}. A cancel needs the server.</p>}
      {/* STALE-1: a read the server refused, its rows kept (until then nothing said so). Where those rows are what this
          device last read (a read with no answer before it), the line says so with its time, in place of "Offline", which
          a server that answers is not (the review of STALE-1: both lines stood, one saying the server refused) */}
      {refusedList && <p className="pf-msg pf-stale" id="pf-orders-stale" role="status">Not updated: your orders could not be read again ({serverWords(list.error)}). {list.keptAt != null ? <>The list is what this device last read, as of {fmtStamp(new Date(list.keptAt))}.</> : "The list is as of its last read."} <button type="button" className="pf-link" onClick={list.reload}>RETRY</button></p>}
      {(msg || (net.offline && working.length > 0)) && <p className="pf-msg" id="pf-orders-msg" role="status">{msg ?? CANCEL_OFFLINE}</p>}
    </>
  );
  const unread: ReactNode = d ? null : list.error
    ? <p className="pf-err" id="pf-orders-error">{noTicketRoute(list.error) ? ORDERS_NOT_ON_SERVER : <>Your orders could not be read: {serverWords(list.error)}. Nothing in them has changed. <button type="button" className="pf-link" onClick={list.reload}>RETRY</button></>}</p>
    : <Muted>loading…</Muted>;
  const none = d && !rows.length ? <p className="pf-mut" id="pf-orders-none">No orders yet. {phone ? "Buy / Sell" : "BUY / SELL"} to place the first.</p> : null;
  const note = <p className={phone ? "mp-note" : "finnote mut"} id="pf-orders-note">{ORDERS_NOTE}</p>;

  if (phone) {
    const row = (o: OrderRow, card: boolean) => (
      <div className="pfp-order" key={o.id} data-order={o.id}>
        <a href={href(`${book.id}/orders/${o.id}`)}>
          <span className="l1"><span className="n">{SIDE_WORD[o.side]} {o.symbol}</span><span className={`st ${o.state}`}>{o.state.toUpperCase()}</span></span>
          <span className="l2">{entered(o)} · {grp(o.qty)} sh</span>
          <span className="l3">{stampBoth(o.at, o.venue)}</span>
        </a>
        {card && cancelBtn(o)}
      </div>
    );
    if (n != null) return (
      <div className="pfp-orders" id="pf-orders">
        <a className="pfp-back" id="pf-o-back" href={href(`${book.id}/orders`)}>&#8249; Orders</a>
        {lines}
        <Section title={`Order ${n}`} aux={head} pad><div id="pf-order">{detail}</div></Section>
      </div>
    );
    return (
      <div className="pfp-orders" id="pf-orders">
        {lines}
        {unread ?? none ?? (
          <>
            <Section title="Working orders" aux={String(working.length)}>{working.length ? <div id="pf-working">{working.map((o) => row(o, true))}</div> : <p className="pf-mut pfp-none">No working order.</p>}</Section>
            <Section title="Order log" aux={`${rows.length} · newest first`}><div id="pf-log">{rows.map((o) => row(o, false))}</div></Section>
          </>
        )}
        {d && note}
      </div>
    );
  }
  const table = (id: string, list2: OrderRow[], work: boolean) => (
    <table className="secT pf-orders-t" id={id}><thead><tr><th className="l">Accepted</th><th className="l">Side</th><th className="l">Name</th><th className="l">Size as entered</th><th>Rounded</th><th className="l">{work ? "" : "State"}</th></tr></thead>
      <tbody>{list2.map((o) => (
        <tr key={o.id} data-order={o.id}><td className="l wrap"><Both t={stampBoth(o.at, o.venue, true)} /></td><td className="l">{SIDE_WORD[o.side]}</td><td className="l nm"><a href={href(`${book.id}/orders/${o.id}`)} title={o.name ?? undefined}>{o.symbol}</a></td><td className="l wrap">{entered(o)}</td><td className="num">{grp(o.qty)} sh</td><td className="l wrap">{work ? cancelBtn(o) : state(o)}</td></tr>
      ))}</tbody></table>
  );
  const lists = (
    <>
      {lines}
      {unread ?? none ?? (
        <>
          <Panel no="01" title={`WORKING ORDERS (${working.length})`} k="pfo-working" csv={false} aux={TIMES}>{working.length ? table("pf-working", working, true) : <Muted>No working order.</Muted>}</Panel>
          <Panel no="02" title={`ORDER LOG (${rows.length})`} k="pfo-log" csv={false} aux={`newest first · ${TIMES}`}>{table("pf-log", rows, false)}</Panel>
        </>
      )}
      {d && note}
    </>
  );
  return (
    <div className="pf-orders" id="pf-orders">
      {n == null ? lists : (
        <div className="pf-withticket"><div className="pf-main pf-orders">{lists}</div>
          <Drawer id="pf-order" label={`Order ${n}`} title={`ORDER ${n}${head ? ` · ${head}` : ""}`} close={href(`${book.id}/orders`)} closeId="pf-o-close" closeLabel="Close the order" readOnly>{detail}</Drawer>
        </div>
      )}
    </div>
  );
}
