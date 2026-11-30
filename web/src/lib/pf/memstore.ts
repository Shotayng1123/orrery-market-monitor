// COPY of supabase/functions/_shared/pf/memstore.ts: edit that file, then run `node tools/sync-pf.cjs` from web/.
// The paper portfolio's store without a database: a list in memory, kept wherever its caller says (the local copy
// keeps it in the browser, web/src/lib/mockPf.ts). It follows the database's rules one for one
// (supabase/migrations/20261121000001_pf_store.sql) and refuses with the same words: sim/sql/pf.test.cjs runs one
// scenario against both and compares the answers. Stand-in only: the server never loads this file.
import type { After, BookFull, BookRow, ConsentState, NewBook, NewOrder, NewSetting, OrderEvent, OrderRow, PfStore, SettingRow } from "./types.ts";
import { StoreRefusal } from "./types.ts";
import { STATEMENT_LABEL, STATEMENT_TEXT, STATEMENT_VERSION } from "./statement.ts";
import { CAP_LINE, OPEN_CAP } from "./presets.ts";
import { targetWindow } from "./calendar.ts";
import { NOTE_MAX, REASON_MAX, REASON_MIN } from "./form.ts";
import { BOOK_NOT_OPEN, NO_ORDER, ORDERS_FULL, ORDERS_MAX } from "./words.ts";
import type { FactKind, FactRow, FactsDb } from "./adtv.ts";
import { CHANGES_FULL, CHANGES_MAX, FIXED_SETTING, FIXED_TARGETS, NAME_TAKEN, NEEDS_STATEMENT, NEVER_BACK, NO_NOTE, NO_SUCH, NOT_ITS_NAME, NOTE_LONG, NOTES_FULL, NOTES_MAX, OLD_VERSION, REASON_LONG, REASON_SHORT, refusalStatus, RENAMES_FULL, RENAMES_MAX, resetsFull, RESETS_MAX, TOGETHER, WINDOW_CLOSED } from "./words.ts";

/** An order as this store keeps it: the row, its ticket's request id and its events. */
export type MemOrder = Omit<OrderRow, "state" | "cancelledAt"> & { requestId: string; events: OrderEvent[] };
/** `orders`: none until the first is placed (a list kept by a browser of before P-2.2 has no such key). */
export interface MemBook extends BookFull { account: string; requestId: string; orders?: MemOrder[] }
/** `seq`: kept for the state a browser already holds; rows are numbered inside their own book (SQ-1), as the database
 *  numbers them, so no number counts another account's rows. */
export interface MemState { seq: number; consents: Record<string, { version: number; agreedAt: string }>; books: MemBook[]; facts?: Record<string, FactRow> }
export const emptyState = (): MemState => ({ seq: 0, consents: {}, books: [] });
export interface MemDeps { load: () => MemState; save: (s: MemState) => void; now: () => Date; newId: () => string }

const chars = (s: string): number => { let n = s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { const d = s.charCodeAt(i + 1); if (d >= 0xdc00 && d <= 0xdfff) { n--; i++; } } } return n; };   // as form.ts counts
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const refuse = (message: string): StoreRefusal => new StoreRefusal(message, refusalStatus(message));
/** A book as the list carries it: no settings or notes, and neither its account nor its request id. */
const pub = (b: MemBook): BookRow => ({ id: b.id, name: b.name, kind: b.kind, start: b.start, base: b.base, startingNav: b.startingNav, fx: b.fx, targetX: b.targetX, targetVol: b.targetVol, reference: b.reference, blend: b.blend,
  ladderBase: b.ladderBase, ladder: b.ladder, houseMultiple: b.houseMultiple, valuation: b.valuation, status: b.status, createdAt: b.createdAt, startedOn: b.startedOn });
/** The list's row also carries the targets' re-sets and the January lines, so that it can say the targets in force. */
const listed = (b: MemBook): BookRow => ({ ...pub(b), resets: [...b.resets], retargets: b.settings.filter((r) => r.forYear != null).sort((x, y) => x.id - y.id) });
/** An order as the page reads it: its state from its events, and neither its request id nor the events themselves. */
function ord(o: MemOrder): OrderRow { const { requestId: _r, events, ...row } = o, c = events.find((e) => e.kind === "cancelled"); return { ...row, state: c ? "cancelled" : "working", cancelledAt: c?.at ?? null }; }
/** A row's number inside its book, from 1 (the database's column n). */
const nextN = (rows: Array<{ id: number }>): number => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;

export function memStore(deps: MemDeps): PfStore {
  const iso = (): string => deps.now().toISOString();
  const consentOf = (s: MemState, account: string): ConsentState => { const c = s.consents[account]; return { version: STATEMENT_VERSION, text: STATEMENT_TEXT, label: STATEMENT_LABEL, agreedAt: c && c.version === STATEMENT_VERSION ? c.agreedAt : null }; };
  const mine = (s: MemState, account: string, id: string): MemBook => { const b = s.books.find((x) => x.id === id && x.account === account); if (!b) throw refuse(NO_SUCH); return b; };
  const add = (_s: MemState, b: MemBook, r: Omit<SettingRow, "id" | "at">): void => { b.settings.push({ ...r, id: nextN(b.settings), at: iso() }); };
  const store: PfStore = {
    consent: (account) => Promise.resolve(consentOf(deps.load(), account)),
    consentAgree: (account, version) => {
      const s = deps.load();
      if (version !== STATEMENT_VERSION) return Promise.reject(refuse(OLD_VERSION));
      if (!s.consents[account] || s.consents[account].version !== version) { s.consents[account] = { version, agreedAt: iso() }; deps.save(s); }
      return Promise.resolve(consentOf(s, account));
    },
    list: (account) => Promise.resolve(deps.load().books.filter((b) => b.account === account).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((b) => copy(listed(b)))),
    findRequest: (account, requestId) => Promise.resolve(deps.load().books.find((b) => b.account === account && b.requestId === requestId)?.id ?? null),
    create: (account, book: NewBook, settings: NewSetting[]) => {
      try {
        const s = deps.load(), had = s.books.find((b) => b.account === account && b.requestId === book.requestId);
        if (had) return Promise.resolve({ id: had.id });
        if (!consentOf(s, account).agreedAt) throw refuse(NEEDS_STATEMENT);
        const open = s.books.filter((b) => b.account === account && b.status === "open");
        if (open.length >= OPEN_CAP) throw refuse(CAP_LINE);
        if (open.some((b) => b.name === book.name)) throw refuse(NAME_TAKEN);
        const at = iso(), { requestId, ...rest } = book;
        const b: MemBook = { ...rest, id: deps.newId(), account, requestId, status: "open", createdAt: at, settings: [], notes: [], resets: [] };
        add(s, b, { key: "name", value: book.name, cls: "name", basis: "set by the account", reason: null, effectiveFrom: book.startedOn, forYear: null, origin: "creation" });
        for (const x of settings) add(s, b, { key: x.key, value: x.value, cls: x.cls, basis: x.basis, reason: null, effectiveFrom: book.startedOn, forYear: null, origin: "creation" });
        s.books.push(b); deps.save(s);
        return Promise.resolve({ id: b.id });
      } catch (e) { return Promise.reject(e); }
    },
    get: (account, id) => {
      const b = deps.load().books.find((x) => x.id === id && x.account === account);
      const full: BookFull | null = b ? { ...pub(b), settings: [...b.settings].sort((x, y) => x.id - y.id), notes: [...b.notes].sort((x, y) => y.id - x.id), resets: [...b.resets] } : null;
      return Promise.resolve(copy(full));   // a copy: what the page holds never changes under it
    },
    rename: (account, id, name, today) => {
      try {
        const s = deps.load(), b = mine(s, account, id);
        if (s.books.some((x) => x.account === account && x.status === "open" && x.id !== id && x.name === name)) throw refuse(NAME_TAKEN);
        if (b.settings.filter((r) => r.key === "name" && r.origin === "change").length >= RENAMES_MAX) throw refuse(RENAMES_FULL);
        b.name = name;
        add(s, b, { key: "name", value: name, cls: "name", basis: "set by the account", reason: null, effectiveFrom: today, forYear: null, origin: "change" });
        deps.save(s);
        return Promise.resolve();
      } catch (e) { return Promise.reject(e); }
    },
    settingSet: (account, id, x) => {
      try {
        const s = deps.load(), b = mine(s, account, id);
        const cls: After | "name" | undefined = b.settings.find((r) => r.key === x.key && r.origin === "creation")?.cls;
        if (!cls || cls === "fixed" || cls === "name") throw refuse(FIXED_SETTING);
        if (cls === "window") throw refuse(TOGETHER);
        const n = chars(x.reason.trim());
        if (n < REASON_MIN) throw refuse(REASON_SHORT);
        if (n > REASON_MAX) throw refuse(REASON_LONG);
        if (!(x.effective > x.today)) throw refuse(NEVER_BACK);
        if (b.settings.filter((r) => r.origin === "change" && r.forYear == null && r.key !== "name").length >= CHANGES_MAX) throw refuse(CHANGES_FULL);
        add(s, b, { key: x.key, value: x.value, cls, basis: "set by the account", reason: x.reason.trim(), effectiveFrom: x.effective, forYear: null, origin: "change" });
        deps.save(s);
        return Promise.resolve();
      } catch (e) { return Promise.reject(e); }
    },
    targetsSet: (account, id, t) => {
      try {
        const s = deps.load(), b = mine(s, account, id), w = targetWindow(t.day, b.ladderBase, b.resets, b.startedOn);
        if (w.fixed) throw refuse(FIXED_TARGETS);
        if (!w.open || w.forYear == null) throw refuse(WINDOW_CLOSED);
        if (b.settings.filter((r) => r.key === "target_x" && r.forYear === w.forYear).length >= RESETS_MAX) throw refuse(resetsFull(w.forYear));
        // one moment for the pair: the two rows of a re-set belong together
        const at = iso();
        for (const [key, value] of [["target_x", t.x], ["target_vol", t.vol]] as const) b.settings.push({ id: nextN(b.settings), at, key, value, cls: "window", basis: "set by the account", reason: null, effectiveFrom: null, forYear: w.forYear, origin: "change" });
        deps.save(s);
        return Promise.resolve({ forYear: w.forYear });
      } catch (e) { return Promise.reject(e); }
    },
    noteAdd: (account, id, body) => {
      try {
        const s = deps.load(), b = mine(s, account, id);
        if (!consentOf(s, account).agreedAt) throw refuse(NEEDS_STATEMENT);
        if (chars(body) < 1 || chars(body) > NOTE_MAX) throw refuse(NOTE_LONG);
        if (b.notes.length >= NOTES_MAX) throw refuse(NOTES_FULL);   // a removed note keeps its line, and counts
        b.notes.push({ id: nextN(b.notes), at: iso(), body, removedAt: null });
        deps.save(s);
        return Promise.resolve();
      } catch (e) { return Promise.reject(e); }
    },
    noteRemove: (account, id, note) => {
      try {
        const s = deps.load(), b = mine(s, account, id), n = b.notes.find((x) => x.id === note && x.removedAt == null);
        if (!n) throw refuse(NO_NOTE);
        n.body = null; n.removedAt = iso();   // the text goes for good; a line saying a note was removed stays
        deps.save(s);
        return Promise.resolve();
      } catch (e) { return Promise.reject(e); }
    },
    remove: (account, id, name) => {
      try {
        const s = deps.load(), b = mine(s, account, id);
        if (name !== b.name) throw refuse(NOT_ITS_NAME);
        s.books = s.books.filter((x) => x !== b);   // its settings, their history, its notes and its orders go with it; the agreement stays
        deps.save(s);
        return Promise.resolve();
      } catch (e) { return Promise.reject(e); }
    },
    orderByRequest: (account, requestId) => {
      for (const b of deps.load().books) if (b.account === account) { const o = (b.orders ?? []).find((x) => x.requestId === requestId); if (o) return Promise.resolve(copy({ bookId: b.id, order: ord(o) })); }
      return Promise.resolve(null);
    },
    orderPlace: (account, id, x: NewOrder) => {
      try {
        const s = deps.load(), b = mine(s, account, id);
        const had = s.books.filter((k) => k.account === account).flatMap((k) => k.orders ?? []).find((o) => o.requestId === x.requestId);
        if (had) return Promise.resolve(copy(ord(had)));   // a second press, or a retry: the order it placed, never a second
        if (b.status !== "open") throw refuse(BOOK_NOT_OPEN);
        const list = (b.orders ??= []);
        if (list.length >= ORDERS_MAX) throw refuse(ORDERS_FULL);
        const at = iso(), o: MemOrder = { ...x, id: nextN(list), at, events: [{ kind: "accepted", by: "account", at }] };
        list.push(o); deps.save(s);
        return Promise.resolve(copy(ord(o)));
      } catch (e) { return Promise.reject(e); }
    },
    // the ceiling held at the moment of placing, by the rules of supabase/migrations/20261130000004_pf_order_within.sql
    orderPlaceWithin: (account, id, x: NewOrder, working) => {
      try {
        const s = deps.load(), b = mine(s, account, id);
        const had = s.books.filter((k) => k.account === account).flatMap((k) => k.orders ?? []).some((o) => o.requestId === x.requestId);
        const now = (b.orders ?? []).map(ord).filter((o) => o.symbol === x.symbol && o.state === "working").reduce((n, o) => n + (o.side === "buy" || o.side === "cover" ? o.qty : -o.qty), 0);
        return had || now === working ? store.orderPlace(account, id, x) : Promise.resolve({ changed: true as const });
      } catch (e) { return Promise.reject(e); }
    },
    orders: (account, id) => { try { return Promise.resolve(copy([...(mine(deps.load(), account, id).orders ?? [])].sort((x, y) => y.id - x.id).map(ord))); } catch (e) { return Promise.reject(e); } },
    order: (account, id, n) => {
      try { const o = (mine(deps.load(), account, id).orders ?? []).find((x) => x.id === n); return Promise.resolve(o ? copy({ order: ord(o), events: o.events }) : null); } catch (e) { return Promise.reject(e); }
    },
    orderCancel: (account, id, n) => {
      try {
        const s = deps.load(), o = (mine(s, account, id).orders ?? []).find((x) => x.id === n);
        if (!o) throw refuse(NO_ORDER);
        if (!o.events.some((e) => e.kind === "cancelled")) { o.events.push({ kind: "cancelled", by: "account", at: iso() }); deps.save(s); }   // a second press changes nothing
        return Promise.resolve(copy(ord(o)));
      } catch (e) { return Promise.reject(e); }
    },
  };
  return store;
}

/** The stored session figures without a database (P-2.5 F2): kept with the list (`facts`, by account, name, session and
 *  kind), by the rules of supabase/migrations/20261130000003_pf_session_facts.sql: each account's rows are its own (PM
 *  A's A9); a put where the account holds a row for that name, session and kind leaves it and hands it back; a get
 *  answers for one account, name and session, by kind, and never with another account's row; a row is never changed or
 *  removed; what the table refuses is refused. sim/sql/pf.test.cjs compares the two. */
export function memFacts(deps: { load: () => MemState; save: (s: MemState) => void }): FactsDb {
  const SYMBOL = /^[A-Z0-9^][A-Z0-9.=^-]{0,19}$/, DAY = /^\d{4}-\d{2}-\d{2}$/;
  const key = (account: string, symbol: string, session: string, kind: FactKind): string => JSON.stringify([account, symbol, session, kind]);
  const parts = (k: string): unknown[] => { try { const x = JSON.parse(k); return Array.isArray(x) ? x : []; } catch { return []; } };
  return {
    get: (account, symbol, session) => {
      const f = deps.load().facts ?? {};
      return Promise.resolve(Object.keys(f).filter((k) => { const [a, s, d] = parts(k); return a === account && s === symbol && d === session; }).sort().map((k) => copy(f[k])));
    },
    put: (account, symbol, session, kind, figures, readAt, source) => {
      if (typeof account !== "string" || account === "" || !SYMBOL.test(symbol) || !DAY.test(session) || (kind !== "adtv" && kind !== "k") || !figures || typeof figures !== "object" || Array.isArray(figures) || !(source.length >= 1 && source.length <= 200) || Number.isNaN(Date.parse(readAt))) return Promise.reject(new Error("refused by the table"));
      const s = deps.load(), f = (s.facts ??= {}), k = key(account, symbol, session, kind);
      if (!f[k]) { f[k] = { kind, figures: copy(figures), at: new Date(readAt).toISOString(), source }; deps.save(s); }
      return Promise.resolve(copy(f[k]));
    },
  };
}
