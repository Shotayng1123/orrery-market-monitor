// The order ticket (P-2.1, 23 Nov 2026; SEND, P-2.2, 24 Nov 2026): what an order typed in comes to, and its sending
// (the designer's PF-5, its first rows). Name, side and size; under them the quantity in whole lots, the part not
// placed, and the price it is sized on with its time, its age and its source; then SEND, the ticket's only filled
// button, which places a paper order. The server sizes it again on the print it reads then, and the ticket says what
// was accepted. Nothing fills yet, and the line at the ticket's foot says so.
// On a computer a 460-px panel at the right of the book, beside Overview, under the preview line; on a phone a page of
// the book. The server reads the price (pf_ticket, asked when the name is looked up and again each minute); the size is
// worked out here with the server's own rules (lib/pf/size.ts, the same file), so it follows every key at once.
// One request id per ticket: a second press, or a retry after an answer that never came, places one order. The ticket
// as typed is kept in this tab (sessionStorage, `om_pf_ticket`) with that id, for the account that typed it, until its
// order is accepted: offline, signed out (the same person signs in again) or refused, it is there when the ticket opens
// again. lib/api.ts removes it at SIGN OUT; a ticket that is another account's is dropped when one opens.
// A SEND that gets no answer may have placed its order (the answer lost on its way back): the ticket says that, and
// not that nothing was sent (P22-2 of the checks of 30 Nov 2026).
// A server of before P-2.2 does not say that it takes orders: the ticket is then drawn as that server knows it, without
// SEND and with the server's own line.
// START (P-2.3a, 30 Nov 2026): under the size, when an order sent now can start to fill, in the server's own sentence
// (lib/pf/calendar.ts fillFrom): "from the next 1-minute bar" in a session; in Tokyo's lunch break, on a weekend, a
// holiday or after a close, the session it waits for, in the warning colour (SEND can still be pressed: the designer's
// PF-5 table); what is not known in words. An order accepted while its market is shut repeats that sentence. A server
// of before sends no such line, and the ticket says so.
// PACE (P-2.4a, 30 Nov 2026): under the name, its average daily volume over the 60 sessions before the session an order
// sent now first works in, with how many sessions it is the mean of, their dates and the source; a row for the order's
// own participation rate (5 to 20% of that average a session, 20 to start); and under it the fewest sessions the order
// needs at that rate, an estimate (lib/pf/adtv.ts, the server's own file, holds the rules and the words). A name with
// fewer than 20 sessions, or whose average could not be worked out, cannot be ordered: the sentence stands above SEND,
// which cannot be pressed (the designer's PF-5 table). A server of before sends no average: the ticket says so and
// offers no rate.
// The accepted order keeps its market as the server answered it, not the sentence: the sentence is asked at each draw
// (lib/pf waitsFor) and the ticket is drawn again at the moment it names, so "Tokyo is in its lunch break: …" is gone
// at 12:30 JST (P23-2 of the checks of 30 Nov 2026: kept as text, it stood on under a line that read "from the next
// 1-minute bar").
// LIMIT (L-6, 8 Dec 2026; PM A's spec §4.4, the designer's §3.5): while the print is at its daily limit (the server's
// `print.lim`, by the stock page's rule) the "last …" line carries the stock page's chip after the price, with its card
// (a tap on a phone), and PM A's one amber line on a buy or a cover at LIMIT UP, a sale or a short at LIMIT DOWN
// (lib/pf/size.ts limitWarning) stands at the ticket's foot, after SEND (or the order it accepted) and the note under it:
// drawn above SEND it pushed SEND and, with wider letters, the size field out of a computer's first view where the
// ticket without it shows them whole (the L-6 check's LV-1), and drawn between SEND and the note it pushed the note out
// where the live site shows it whole (the fix round's own measure); at the foot nothing the ticket showed before moves.
// The ticket warns and never refuses: SEND and the size are as before.
// Behind the chip's switch (lib/limit.ts useLimitChip), as every limit chip; a server of before sends no `lim`.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Section } from "../PhoneKit";
import { Drawer, flash, href } from "./shared";
import { accountId, failureWords, noTicketRoute, PfError, pfOrderPlace, pfTicket, waitsFor, type Markets, type TicketAnswer } from "../../lib/pf";
import { useNet } from "../../lib/net";
import { ageWords, limitWarning, orderWords, SIDE_WORD, SIDES, sizeOrder, toUnit, type Side, type SizeBy } from "../../lib/pf/size.ts";
import { LimitChip } from "../LimitChip";
import { limBaseDay, useLimitChip } from "../../lib/limit";
import { parseAmount } from "../../lib/pf/money.ts";
import { stampBoth, stampSgt, timeSgt } from "../../lib/pf/calendar.ts";
import { FILL_NOT_ON_SERVER, SEND_NOTE, TICKET_NOT_ON_SERVER, TICKET_NOTE } from "../../lib/pf/words.ts";
import { ADTV_NOT_ON_SERVER, ADTV_WORD, adtvLine, keptLine, noOrderWords, paceLine, RATE_DEFAULT, RATE_MAX, RATE_MIN, RATE_WORDS, rateOf } from "../../lib/pf/adtv.ts";
import type { BookFull, OrderRow } from "../../lib/pf/types.ts";
import { STARTS } from "../../lib/pf/presets.ts";
import { NOT_A_SIZE, sizeBlocks, typedNotSize } from "../../lib/pf/checks.ts";

export const grp = (n: number, dp = 0): string => { const [i, f] = Math.abs(n).toFixed(dp).split("."); return `${n < 0 ? "-" : ""}${i.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${f ? `.${f}` : ""}`; };
/** Money as a sentence writes it: yen whole, dollars with their cents when there are any. */
export const money = (ccy: string, n: number): string => `${ccy} ${grp(n, ccy === "USD" && Math.round(n * 100) % 100 !== 0 ? 2 : 0)}`;
export const priceWords = (ccy: string, p: number): string => grp(p, ccy === "JPY" ? 1 : 2);
const VENUE: Record<string, string> = { TSE: "Tokyo", NYSE: "New York" };
const MARKET: Record<string, string> = { open: "open", break: "lunch break", closed: "closed", holiday: "holiday" };
// the designer's PF-5 table: what the ticket says when an order cannot be sent
const OFFLINE = "Offline: an order needs the server. The ticket is kept on this device.", SIGNED_OUT = "Signed out: sign in again. The order was not sent; the ticket is kept.";
/** A SEND that got no answer: the page cannot know whether the order was placed, and says where to see and what a
 *  second press does (the ticket's request id is kept, so the same ticket sent again is the same order). */
const noAnswer = (phone: boolean): string => `No answer from the server: the order may have been placed. ${phone ? "Orders" : "ORDERS"} shows it if it was; ${phone ? "Send paper order" : "SEND"} again places no second.`;

const DRAFT = "om_pf_ticket";
/** The ticket as typed, with its request id, for one book and the account that typed it. */
interface Draft { who: string; book: string; s: string; side: Side; by: SizeBy; value: string; rid: string; rate?: string }
const newRid = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 8)}`;
/** The ticket this tab keeps for this book, if it is this account's and for the name the address asks for (or for
 *  none); one that is another account's is removed. */
function readDraft(book: string, s: string): Draft | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null") as Partial<Draft> | null;
    if (!d) return null;
    if (!accountId() || d.who !== accountId()) { sessionStorage.removeItem(DRAFT); return null; }
    const ok = d.book === book && typeof d.s === "string" && typeof d.rid === "string" && typeof d.value === "string" && (SIDES as string[]).includes(d.side ?? "") && (!s.trim() || s.trim().toUpperCase() === d.s);
    return ok ? (d as Draft) : null;
  } catch { return null; }
}
/** Keeps the ticket as typed; with nothing typed, or once its order is accepted (`d` null), this book's own goes (a
 *  ticket kept for another book of the account stays until one is typed here). */
function writeDraft(book: string, d: Omit<Draft, "who" | "book"> | null): void {
  try {
    const who = accountId();
    if (who && d && (d.s || d.value)) { sessionStorage.setItem(DRAFT, JSON.stringify({ ...d, book, who })); return; }
    const had = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null") as Partial<Draft> | null;
    if (!who || !had || had.who !== who || had.book === book) sessionStorage.removeItem(DRAFT);
  } catch { /* not kept */ }
}

export function Ticket({ book, phone, init }: { book: BookFull; phone: boolean; init: { s: string; side: string } }) {
  const [d0] = useState(() => readDraft(book.id, init.s));
  const [typed, setTyped] = useState(init.s || d0?.s || ""), [sym, setSym] = useState((init.s || d0?.s || "").trim().toUpperCase());
  const [side, setSide] = useState<Side>((SIDES as string[]).includes(init.side) ? (init.side as Side) : d0?.side ?? "buy");
  const [by, setBy] = useState<SizeBy>(d0?.by ?? "pct"), [value, setValue] = useState(d0?.value ?? ""), [rate, setRate] = useState(d0?.rate ?? String(RATE_DEFAULT));
  const [got, setA] = useState<TicketAnswer | null>(null), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false), [minute, setMinute] = useState(0);
  // SEND: the ticket's request id, the press under way, what it came to, and the order accepted
  const [rid, setRid] = useState(() => d0?.rid ?? newRid()), [sending, setSending] = useState(false), [msg, setMsg] = useState<string | null>(null), [out, setOut] = useState(false), [done, setDone] = useState<{ order: OrderRow; markets?: Markets } | null>(null);
  const net = useNet(), valueBox = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setInterval(() => setMinute((m) => m + 1), 60e3); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!sym) { setA(null); setErr(null); return; }
    let alive = true;
    setBusy(true);
    // a way to size that the new name's menu does not offer (an amount in the currency of the name before) goes back to
    // the menu's first, in the same step as the answer, so that the menu never shows one way while the size is read another
    pfTicket(book.id, sym).then((r) => { if (alive) { setA(r); setErr(null); setSide((x) => (r.sides.includes(x) ? x : r.sides[0])); setBy((x) => (x !== "local" || (r.instrument != null && r.instrument.ccy !== book.base) ? x : "pct")); } })
      .catch((e: unknown) => { if (alive) { setErr(noTicketRoute(e) ? TICKET_NOT_ON_SERVER : failureWords(e, { offline: "Offline: the ticket's price needs the server.", signedOut: "Signed out: sign in again.", refused: (w) => `The price could not be read: ${w}.` })); } })
      .finally(() => { if (alive) setBusy(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id, sym, minute]);
  // what the accepted order waits for, by its market as answered and the clock now; drawn again (and the ticket's own
  // line read again) at the moment the sentence names
  const waits = done ? waitsFor(done.order, done.markets) : null, until = waits ? done?.markets?.[done.order.venue]?.at ?? null : null;
  useEffect(() => {
    const ms = until ? Date.parse(until) - Date.now() : NaN;
    if (!(ms > 0 && ms < 2 ** 31 - 100)) return;
    const t = setTimeout(() => setMinute((m) => m + 1), ms + 50);
    return () => clearTimeout(t);
  }, [until]);
  const look = () => { const s = typed.trim().toUpperCase(); if (s !== sym) { setDone(null); setMsg(null); } setSym(s); };
  // the answer of the name now looked up only; none while a read fails
  const a = got && got.symbol === sym && !err ? got : null;
  const inst = a?.instrument ?? null, print = a?.print ?? null, cap = book.kind === "AR" ? "capital" : "NAV";
  const pxLim = useLimitChip() ? print?.lim ?? null : null;
  // an amount in the name's own currency is offered when it is not the book's; while the next name's price is being read,
  // the menu keeps the currency of the name before it (nothing is sized meanwhile), so a way both offer stays shown
  const menuCcy = inst?.ccy ?? (busy && !err ? got?.instrument?.ccy : undefined);
  const ways: Array<[SizeBy, string, string]> = [["pct", `% of ${cap}`, "%"], ["bps", `bp of ${cap}`, "bp"], ["base", `Amount in ${book.base}`, book.base]];
  if (menuCcy && menuCcy !== book.base) ways.push(["local", `Amount in ${menuCcy}`, menuCcy]);
  ways.push(["shares", "Shares", "shares"]);
  // the way the figure is read is always the one the menu shows: the way chosen while the menu offers it, else its first
  // (N1-1 of the night review of 23 Nov 2026: the menu fell back to "% of capital" while "2" was still read as yen)
  const way: SizeBy = ways.some((w) => w[0] === by) ? by : ways[0][0];
  const unit = ways.find((w) => w[0] === way)![2];
  // an amount reads as the creation form reads one ("1m", "1.5bn", "1,000,000"), or as a plain figure; the rest as a figure
  const num = (way === "base" || way === "local" ? parseAmount(value) : null) ?? Number(value.replace(/,/g, ""));
  // a share count typed above the most the engine holds exactly is "not a size" (the designer's D8): tested before it is
  // rounded to a lot, and no size is worked from it, so none is drawn
  const notSize = !!inst && value.trim() !== "" && typedNotSize(way, num);
  const sized = !notSize && inst && print && value.trim() !== "" ? sizeOrder({ side, by: way, value: num, position: a!.position, lot: inst.lot, price: print.tooOld ? null : print.price, ccy: inst.ccy, base: book.base, usdjpy: a!.fx?.rate ?? null, kind: book.kind, capital: a!.book.capital }) : null;
  // the print's age now: the server's figure at its read, plus the minutes since (the read is asked again each minute)
  const age = print && a ? print.ageMin + Math.max(0, Math.round((Date.now() - Date.parse(a.asked)) / 60e3)) : null;
  // what is typed is kept in this tab until its order is accepted
  useEffect(() => { writeDraft(book.id, done ? null : { s: sym, side, by: way, value, rid, rate }); }, [done, book.id, sym, side, way, value, rid, rate]);
  // PACE (P-2.4a): the name's average daily volume as the server answered it (none from a server of before), the rate
  // as typed, and what keeps the order from being sent: no average, or a rate outside 5 to 20
  const vol = a?.adtv ?? null, r8 = rate.trim() === "" ? ({ ok: false, text: RATE_WORDS } as const) : rateOf(rate);
  // THE CEILING (P-2.5 F3, PM A's A5): one name in % of capital and days to exit at 20% of the average, after a full
  // fill of this order and of the book's other working orders in the name, from the book's own settings as the server
  // answered them; A5's sentences stand above SEND, which cannot be pressed. Nothing overrides a block. A server of
  // before sends no limits: no block is drawn, and its own answer to SEND says what it refuses. The block says every
  // sentence that holds, in the order of the rows: the size's first ("Not a size", or the ceiling's), then the rate's
  // where it is outside 5 to 20 (the designer's D9); a name with no average keeps its one sentence alone
  const lim = a?.limits ?? null, over = notSize ? [NOT_A_SIZE] : lim && inst && sized && sized.ok && sized.qty > 0 ? sizeBlocks({ side, qty: sized.qty, working: lim.working, price: print?.price ?? null, ccy: inst.ccy, base: book.base, usdjpy: a!.fx?.rate ?? null, capital: a!.book.capital, adtv: vol && vol.state === "ok" ? vol.shares : null, limits: lim }) : [];
  const block = vol && inst ? (vol.state !== "ok" ? noOrderWords(vol) : [...over, ...(r8.ok ? [] : [r8.text])].join(" ") || null) : over.join(" ") || null;
  // SEND (P-2.2): where the server says it takes orders; pressed in while one is on its way, offline and after a 401
  const takes = a?.orders === true, canSend = takes && !!sized && sized.ok && sized.qty > 0 && !sending && !net.offline && !out && !block;
  const sendOrder = () => {
    if (!canSend) return;
    setSending(true); setMsg(null);
    pfOrderPlace({ id: book.id, requestId: rid, symbol: sym, side, by: way, value: Number.isFinite(num) ? num : null, ...(vol && r8.ok ? { rate: r8.rate } : {}) })
      .then((r) => { setDone({ order: r.order, markets: r.markets }); setValue(""); setRid(newRid()); flash(`Paper order accepted · ${orderWords(r.order)}`); })
      .catch((e: unknown) => {
        // An earlier press of this ticket did place an order (its answer never arrived) and the ticket has changed
        // since: nothing is announced, the page says what was placed, and the ticket as it now stands is a request of its own.
        if (e instanceof PfError && e.placed) { setRid(newRid()); setMsg(`Nothing new was placed: an earlier press of this ticket placed ${orderWords(e.placed)}, which is in ${phone ? "Orders" : "ORDERS"}. Press ${phone ? "Send paper order" : "SEND"} again to place this one as well.`); return; }
        if (e instanceof PfError && e.status === 401) setOut(true);
        setMsg(failureWords(e, { offline: noAnswer(phone), signedOut: SIGNED_OUT, refused: (w) => `Not sent: ${w}. Nothing was placed.` }));
      })
      .finally(() => setSending(false));
  };
  const said = msg ?? (net.offline && takes ? OFFLINE : null);

  const nameLine: ReactNode = err ? <p className="pf-err" id="pf-t-error">{err}</p>
    : a?.refusal ? <p className="pf-err" id="pf-t-refusal">{a.refusal}</p>
      : inst && a ? (
        <div className="pf-t-lines" id="pf-t-name">
          <div><b>{inst.name ?? a.symbol}</b> · {VENUE[inst.venue]}{inst.market ? ` · ${MARKET[inst.market]}` : ""} · lot {grp(inst.lot)} {inst.lot === 1 ? "share" : "shares"}</div>
          <div id="pf-t-print">{print ? <>last {priceWords(inst.ccy, print.price)} {inst.ccy}{pxLim ? <> <LimitChip lim={pxLim} tap={phone} baseDay={limBaseDay(pxLim)} /></> : null} · {timeSgt(print.at)} SGT · {ageWords(age ?? print.ageMin)} old · {print.source}</> : <>last price: – (none read)</>}</div>
          {print?.tooOld && <div className="warn" id="pf-t-old">{print.why}</div>}
          <div className="m">position: none (nothing fills yet)</div>
          {takes && <div className={a.adtv && a.adtv.state !== "ok" ? "warn" : undefined} id="pf-t-adtv">{a.adtv ? adtvLine(a.adtv) : ADTV_NOT_ON_SERVER}</div>}
        </div>
      ) : sym && busy ? <p className="pf-mut">reading the price…</p> : <p className="pf-mut">Type a symbol: a Tokyo name ends in .T (7203.T); a US one has none (NVDA).</p>;

  const result: ReactNode = !sized ? null : !sized.ok ? <p className="pf-err" id="pf-t-why">{sized.text}</p> : (
    <div className="pf-t-lines" id="pf-t-result">
      {sized.askedBase != null && inst && <div className="m" id="pf-t-conv">= {money(book.base, sized.askedBase)}{inst.ccy !== book.base && sized.askedLocal != null && a?.fx ? <> = {money(inst.ccy, sized.askedLocal)} at USD/JPY {a.fx.rate.toFixed(3)} ({timeSgt(a.fx.at)} SGT · {a.fx.source})</> : null}</div>}
      <div className="q" id="pf-t-qty">→ {SIDE_WORD[side]} {grp(sized.qty)} {sized.qty === 1 ? "share" : "shares"}{inst && inst.lot > 1 ? ` (${grp(inst.lot)}-share lots)` : ""}</div>
      <div id="pf-t-left">{sized.leftShares != null ? `${grp(sized.leftShares)} ${sized.leftShares === 1 ? "share" : "shares"} not placed` : sized.leftLocal != null && inst ? `${money(inst.ccy, toUnit(inst.ccy, sized.leftLocal))} not placed` : "not placed: –"}
        {" · "}{sized.placedLocal != null && inst ? `${money(inst.ccy, sized.placedLocal)} at ${priceWords(inst.ccy, print!.price)}` : "value: – (no price to value it on)"}</div>
      {sized.qty === 0 && inst && <div className="warn">Less than one lot: nothing would be placed.</div>}
    </div>
  );

  const form = (
    <div className={`pf-ticket-form${phone ? " ph" : ""}`} data-asked={a?.symbol ?? ""}>
      <label className="pf-t-row"><span className="k">Name</span>
        <span className="pf-t-name"><input id="pf-t-symbol" value={typed} autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="7203.T or NVDA" onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); look(); } }} onBlur={look} />
          <button type="button" className="pf-go" id="pf-t-look" onClick={look}>{phone ? "Look up" : "LOOK UP"}</button></span>
      </label>
      {nameLine}
      <div className="pf-t-row"><span className="k">Side</span>
        <span className="pf-t-sides" id="pf-t-sides" role="group" aria-label="Side">{SIDES.map((x) => {
          const can = !a || a.sides.includes(x);
          return <button key={x} type="button" data-side={x} className={x === side ? "on" : undefined} aria-pressed={x === side} disabled={!can} title={can ? undefined : x === "sell" ? "No position to sell" : "No short to cover"} onClick={() => setSide(x)}>{SIDE_WORD[x]}</button>;
        })}</span>
      </div>
      <div className="pf-t-row"><span className="k">Size</span>
        <span className="pf-t-size"><select id="pf-t-by" aria-label="Size by" value={way} onChange={(e) => setBy(e.target.value as SizeBy)}>{ways.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <input id="pf-t-value" ref={valueBox} inputMode="decimal" aria-label="Size" value={value} onChange={(e) => { setValue(e.target.value); if (done) setDone(null); }} /><span className="u">{unit}</span></span>
      </div>
      {result}
      {takes && inst && vol && (
        <div className="pf-t-row pf-t-rated"><span className="k">Rate</span>
          <span className="pf-t-size pf-t-rate"><input id="pf-t-rate" inputMode="decimal" aria-label={`Participation rate, % of ${ADTV_WORD} a session`} value={rate} onChange={(e) => { setRate(e.target.value); if (done) setDone(null); }} /><span className="u">% of {ADTV_WORD} a session · {RATE_MIN} to {RATE_MAX}</span></span>
        </div>
      )}
      {takes && inst && vol && vol.state === "ok" && r8.ok && sized && sized.ok && sized.qty > 0 && <div className="pf-t-lines"><div id="pf-t-pace">{paceLine(sized.qty, inst.lot, vol, r8.rate)}</div></div>}
      {takes && inst && a && (
        <div className="pf-t-row pf-t-start"><span className="k">Start</span>
          <span className={a.fill && a.fill.now ? "pf-t-fill" : "pf-t-fill warn"} id="pf-t-fill">{a.fill ? a.fill.words : FILL_NOT_ON_SERVER}</span></div>
      )}
      {done ? (
        <div className="pf-t-lines pf-t-done" id="pf-t-done" role="status">
          <div className="q" id="pf-t-accepted">Accepted {stampBoth(done.order.at, done.order.venue)} · working</div>
          {waits && <div className="warn" id="pf-t-waits">{waits}</div>}
          <div>{orderWords(done.order)} · sized on {priceWords(done.order.ccy, done.order.price.price)} {done.order.ccy} ({stampSgt(done.order.price.at)} · {done.order.price.source})</div>
          {done.order.sized.rate != null && done.order.sized.adtv && <div id="pf-t-kept">{keptLine({ rate: done.order.sized.rate, adtv: done.order.sized.adtv })}</div>}
          <div className="pf-t-acts"><a className="pf-link" id="pf-t-seeorders" href={href(`${book.id}/orders`)}>{phone ? "See in Orders" : "SEE IN ORDERS"} &#8250;</a><button type="button" className="pf-link" id="pf-t-new" onClick={() => { setDone(null); valueBox.current?.focus(); }}>{phone ? "New order" : "NEW ORDER"}</button></div>
        </div>
      ) : takes ? (
        <div className="pf-t-send">
          {block && <p className="pf-err" id="pf-t-block">{block}</p>}
          {said && <p className="pf-msg" id="pf-t-msg" role="status">{said}</p>}
          <button type="button" className={`pf-go${phone ? " big" : ""}`} id="pf-t-send" disabled={!canSend} onClick={sendOrder}>{sending ? (phone ? "Sending…" : "SENDING…") : phone ? "Send paper order" : "SEND ORDER"}</button>
        </div>
      ) : null}
      {a && <p className={phone ? "mp-note pf-t-note" : "pf-mut pf-t-note"} id="pf-t-note">{takes ? SEND_NOTE : a.note ?? TICKET_NOTE}</p>}
      {limitWarning(side, pxLim) && <div className="pf-t-lines warn" id="pf-t-limit">{limitWarning(side, pxLim)}</div>}
    </div>
  );
  const title = `${book.name} (${book.kind} · ${book.base})`;
  if (phone) return <Section title="Paper order" aux={STARTS[book.start].short} pad><div id="pf-ticket" className="pfp-ticket">{form}</div></Section>;
  return <Drawer id="pf-ticket" label="Paper order" title={`PAPER ORDER · ${title}`} close={href(book.id)} closeId="pf-t-close" closeLabel="Close the ticket">{form}</Drawer>;
}
