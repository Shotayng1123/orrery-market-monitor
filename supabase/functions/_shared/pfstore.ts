// The paper portfolio's store on the server (P-1): the database's functions pf_*(p_account, …), and nothing else.
// The tables behind them are out of this role's reach (supabase/migrations/20261121000001_pf_store.sql): the API can
// only call the functions, each of which names the account in every statement. This file is the one place that
// names them; api/index.ts names no table of the portfolio (sim/logic.test.ts checks it). Nothing here logs.
import type { BookFull, BookRow, ConsentState, FillEvent, FillRow, FillSums, OrderEvent, OrderRow, PfFillStore, PfStore } from "./pf/types.ts";
import { StoreRefusal } from "./pf/types.ts";
import { refusalStatus } from "./pf/words.ts";
import type { DayBar, FactKind, FactRow, FactsDb } from "./pf/adtv.ts";
import type { BarsDb, MinBarsDb, StoredMinBar } from "./pfbars.ts";

/** The database client's call of a function, as far as this file uses it (supabase-js's `rpc`, or a stand-in). */
export type Rpc = (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;

export function sqlStore(rpc: Rpc): PfStore {
  async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await rpc(fn, args);
    // P0001 is a refusal the function raised in the page's own words; anything else is the server's fault
    if (error) { if (error.code === "P0001") throw new StoreRefusal(error.message, refusalStatus(error.message)); throw new Error(error.message); }
    return data as T;
  }
  return {
    consent: (account) => call<ConsentState>("pf_consent", { p_account: account }),
    consentAgree: (account, version) => call<ConsentState>("pf_consent_agree", { p_account: account, p_version: version }),
    list: (account) => call<BookRow[]>("pf_list", { p_account: account }),
    findRequest: (account, requestId) => call<string | null>("pf_request", { p_account: account, p_request: requestId }),
    create: (account, book, settings) => call<{ id: string }>("pf_create", { p_account: account, p_book: book, p_settings: settings }),
    get: (account, id) => call<BookFull | null>("pf_get", { p_account: account, p_id: id }),
    rename: async (account, id, name, today) => { await call<null>("pf_rename", { p_account: account, p_id: id, p_name: name, p_today: today }); },
    settingSet: async (account, id, s) => { await call<null>("pf_setting_set", { p_account: account, p_id: id, p_key: s.key, p_value: s.value, p_reason: s.reason, p_effective: s.effective, p_today: s.today }); },
    targetsSet: (account, id, t) => call<{ forYear: number }>("pf_targets_set", { p_account: account, p_id: id, p_x: t.x, p_vol: t.vol, p_today: t.day }),
    noteAdd: async (account, id, body) => { await call<null>("pf_note_add", { p_account: account, p_id: id, p_body: body }); },
    noteRemove: async (account, id, note) => { await call<null>("pf_note_remove", { p_account: account, p_id: id, p_note: note }); },
    remove: async (account, id, name) => { await call<null>("pf_delete", { p_account: account, p_id: id, p_name: name }); },
    // orders (P-2.2; supabase/migrations/20261124000002_pf_orders.sql)
    orderByRequest: (account, requestId) => call<{ bookId: string; order: OrderRow } | null>("pf_order_request", { p_account: account, p_request: requestId }),
    orderPlace: (account, id, order) => call<OrderRow>("pf_order_place", { p_account: account, p_id: id, p_order: order }),
    // the ceiling held at the moment of placing (P-2.5 F3; supabase/migrations/20261130000004_pf_order_within.sql). On a
    // database without that file (the database is pushed before the functions, so only a test's or a local one) the
    // function is missing, and the order is placed as before it, by pf_order_place
    orderPlaceWithin: async (account, id, order, working) => {
      const { data, error } = await rpc("pf_order_place_within", { p_account: account, p_id: id, p_order: order, p_working: working });
      if (error && (error.code === "PGRST202" || error.code === "42883")) return call<OrderRow>("pf_order_place", { p_account: account, p_id: id, p_order: order });
      if (error) { if (error.code === "P0001") throw new StoreRefusal(error.message, refusalStatus(error.message)); throw new Error(error.message); }
      return data as OrderRow | { changed: true };
    },
    orders: (account, id) => call<OrderRow[]>("pf_order_list", { p_account: account, p_id: id }),
    order: (account, id, n) => call<{ order: OrderRow; events: OrderEvent[] } | null>("pf_order_get", { p_account: account, p_id: id, p_n: n }),
    orderCancel: (account, id, n) => call<OrderRow>("pf_order_cancel", { p_account: account, p_id: id, p_n: n }),
  };
}

/** The stored daily bars (P-2.4a; supabase/migrations/20261130000001_pf_bars.sql): the database's two functions, which
 *  answer for the one name they are asked for and list no other. Market data only: no account goes in or comes out. */
export function sqlBars(rpc: Rpc): BarsDb {
  async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> { const { data, error } = await rpc(fn, args); if (error) throw new Error(error.message); return data as T; }
  return {
    get: async (symbol, from) => { const r = await call<{ last: string | null; rows: Array<{ d: string; v: number | string | null; at: string }> } | null>("pf_daybars_get", { p_symbol: symbol, p_from: from }); return { last: r?.last ?? null, rows: (r?.rows ?? []).map((b): DayBar => ({ d: b.d, v: b.v == null ? null : Number(b.v), at: b.at })) }; },
    put: (symbol, source, rows) => call<number>("pf_daybars_put", { p_symbol: symbol, p_source: source, p_rows: rows }),
  };
}

/** The stored one-minute bars (P-2.4b; supabase/migrations/20261130000002_pf_bars_1m.sql): the database's three
 *  functions. Two answer for the one name they are asked for and list no other; the third removes the bars whose own
 *  minute is more than 30 days old and hands nothing back, not even a count. Market data only: no account goes in or
 *  comes out. A failure is said in this file's own words: the database's message stays here. */
export const MINBARS_UNREACHED = "the one-minute bars' store could not be reached";
export function sqlMinBars(rpc: Rpc): MinBarsDb {
  async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> { const { data, error } = await rpc(fn, args); if (error) throw new Error(MINBARS_UNREACHED); return data as T; }
  const num = (x: number | string | null | undefined): number | null => (x == null ? null : Number(x));
  return {
    put: async (symbol, source, readAt, rows) => ((await call<Array<number | string> | null>("pf_minbars_put", { p_symbol: symbol, p_source: source, p_read_at: readAt, p_rows: rows })) ?? []).map(Number),
    get: async (symbol, from, to) => ((await call<Array<{ t: number | string; o: number | string | null; h: number | string | null; l: number | string | null; c: number | string | null; v: number | string | null; source: string; at: string }> | null>("pf_minbars_get", { p_symbol: symbol, p_from: from, p_to: to })) ?? [])
      .map((b): StoredMinBar => ({ t: Number(b.t), o: num(b.o), h: num(b.h), l: num(b.l), c: num(b.c), v: num(b.v), source: b.source, at: b.at })),
    prune: async () => { await call<null>("pf_minbars_prune", {}); },
  };
}

/** The stored session figures (P-2.5 F1; supabase/migrations/20261130000003_pf_session_facts.sql): the database's two
 *  functions, which answer for the one account, name and session they are asked for and list no other; a put hands back
 *  the account's row that stands. Each account's figures are its own (PM A's A9): the account goes in, as in every call
 *  of the store, and none comes out. A failure is said in this file's own words: the database's message stays here. */
export const FACTS_UNREACHED = "the session figures' store could not be reached";
export function sqlFacts(rpc: Rpc): FactsDb {
  async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> { const { data, error } = await rpc(fn, args); if (error) throw new Error(FACTS_UNREACHED); return data as T; }
  type Raw = { kind: FactKind; figures: Record<string, unknown>; at: string; source: string };
  const row = (r: Raw): FactRow => ({ kind: r.kind, figures: r.figures, at: new Date(r.at).toISOString(), source: r.source });
  return {
    get: async (account, symbol, session) => ((await call<Raw[] | null>("pf_sessfact_get", { p_account: account, p_symbol: symbol, p_session: session })) ?? []).map(row),
    put: async (account, symbol, session, kind, figures, readAt, source) => { const r = await call<Raw | null>("pf_sessfact_put", { p_account: account, p_symbol: symbol, p_session: session, p_kind: kind, p_figures: figures, p_read_at: readAt, p_source: source }); return r ? row(r) : null; },
  };
}

/** The fills (P-2.5; supabase/migrations/20261201000001_pf_fill_log.sql): how an account reads them. Each function
 *  names the account in every statement. A refusal the function raised (a book that is not the account's) is the
 *  page's own words, as the store's; any other failure is said in this file's words: the database's message stays
 *  here. Nothing calls this yet (the routes read fills from R1). */
export const FILLS_UNREACHED = "the fills' store could not be reached";
export function sqlFills(rpc: Rpc): PfFillStore {
  async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    const { data, error } = await rpc(fn, args);
    if (error) { if (error.code === "P0001" && refusalStatus(error.message) === 404) throw new StoreRefusal(error.message, 404); throw new Error(FILLS_UNREACHED); }
    return data as T;
  }
  return {
    fills: (account, id, n) => call<{ fills: FillRow[]; events: FillEvent[] } | null>("pf_fill_list", { p_account: account, p_id: id, p_n: n }),
    fillSums: (account, id) => call<FillSums>("pf_fill_sums", { p_account: account, p_id: id }),
  };
}

/** A fill as the engine books it: fills.ts's fill (its order, bar, shares, rate, k and volume counted) with what it
 *  used of its stored bar and the session's average, and, from the costs step, its costs. */
export interface FillToBook {
  order: number; t: number; seq?: number; qty: number;
  bar: { o: number | null; h: number | null; l: number | null; c: number | null; v: number; at: string; source: string };
  rate: number; kept: boolean; k: number; days: string[]; counted: number; adtv: number; session: string;
  costs?: Partial<FillRow["costs"]>;
}
/** An open book as the engine works it (pf_fill_work), named by its id and never by its account (PM A's ruling A12,
 *  (e)): its base, start and capital (the starting NAV, minor units), its rows of the settings A5's two blocks read
 *  (every row: the run takes the one in force), its working orders (and cancelled ones with shares unfilled, until 8
 *  days after the cancel: A13) as accepted with their shares filled and held reason, and its fills since the moment
 *  asked in the names it works. */
export interface WorkBook {
  id: string; base: "USD" | "JPY"; start: string; capital: number;
  settings: Array<{ n: number; key: string; value: unknown; origin: "creation" | "change"; effectiveFrom: string | null; at: string }>;
  orders: Array<Omit<OrderRow, "state" | "cancelledAt"> & { cancelled: string | null; held: { words: string; session: string | null; at: string } | null; filled: number }>;
  fills: Array<{ order: number; t: number; seq: number; qty: number; session: string }>;
}
/** The fill engine's door (P-2.5; supabase/migrations/20261201000001_pf_fill_log.sql and 20261201000002_pf_engine.sql):
 *  the server's role alone calls these, from the fills job (W1, not built yet); no route of an account reaches them.
 *  Each failure is said in this file's words: the database's message stays here. */
export const ENGINE_UNREACHED = "the fill engine's store could not be reached";
/** A run of the engine is one the database woke (A12, (a2)): monitor_pf_wake() makes a token, keeps only its hash, and
 *  posts to `daily?job=pf_fills` with it in this header. The engine's calls carry it; without it none is made. */
export const PF_RUN_HEADER = "x-pf-run";
export const ENGINE_NOT_RUN = "no run of the fill engine holds this";
/** The run's token from the wake's request, or null where the request carries none (a manual call with the server's
 *  key carries none: no runner holds a token). */
export function engineRun(req: Request): string | null {
  const v = (req.headers.get(PF_RUN_HEADER) ?? "").trim().toLowerCase();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v) ? v : null;
}
export function sqlEngine(rpc: Rpc, run: string | null) {
  async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    if (!run) throw new Error(ENGINE_NOT_RUN);   // no store call without the wake's token
    const { data, error } = await rpc(fn, { ...args, p_run: run });
    if (error) throw new Error(error.code === "P0001" && error.message === "not a run of the engine" ? ENGINE_NOT_RUN : ENGINE_UNREACHED);
    return data as T;
  }
  return {
    /** books a portfolio's fills, once: a fill whose key is held is left as it stands; hands back those it added */
    book: (id: string, fills: FillToBook[]) => call<Array<{ order: number; t: number; seq: number }>>("pf_fill_book", { p_id: id, p_fills: fills }),
    /** every open book's working orders, and the books' fills since `since` (an ISO moment) in the names worked */
    work: async (since: string) => (await call<WorkBook[] | null>("pf_fill_work", { p_since: since })) ?? [],
    /** one "held" event an order: `added` false where it was held already (its first reason stands); null where the
     *  order is not open (cancelled, or filled whole) */
    hold: (id: string, n: number, words: string, session: string | null) => call<{ added: boolean; words: string; session: string | null; at: string } | null>("pf_order_hold", { p_id: id, p_n: n, p_words: words, p_session: session }),
    /** takes the job for this run (the token the wake made, unspent and under four minutes old) and hands back each
     *  name's mark; null where another run holds it */
    claim: (job: string) => call<{ marks: Record<string, number> } | null>("pf_engine_claim", { p_job: job }),
    /** moves the marks forward for the run that holds a fresh claim; with `ok`, ends the run */
    mark: (job: string, marks: Record<string, number>, ok: boolean | null) => call<boolean>("pf_engine_mark", { p_job: job, p_marks: marks, p_ok: ok }),
  };
}
/** The one engine call an account's route may reach (from R1): when the job last ended, and whether ok. Nothing else. */
export function sqlEngineLast(rpc: Rpc): (job: string) => Promise<{ at: string | null; ok: boolean | null }> {
  return async (job) => { const { data, error } = await rpc("pf_engine_last", { p_job: job }); if (error) throw new Error(ENGINE_UNREACHED); const r = (data ?? {}) as { at?: string | null; ok?: boolean | null }; return { at: r.at ?? null, ok: r.ok ?? null }; };
}
