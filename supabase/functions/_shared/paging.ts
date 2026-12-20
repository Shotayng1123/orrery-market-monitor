// Two helpers every reader of the database uses, with no client of their own, so a module that is handed a client
// (pagefeed.ts) can use them outside the server too: under Node in sim/logic.test.ts and jobs/live_check.ts. db.ts
// exports them as before.

/** A read of the database that failed (DB-R1, 11 Dec 2026): the database's own words stay in `message`, for the jobs that
 *  log them as before, and its code in `code` (Postgres's, PostgREST's, or "" for a request that got no answer). The api
 *  function answers one with `DB_UNREAD` alone (api/index.ts), never with the message; one marked `write` (a write that
 *  failed, `dbWrite`: DB-W1, 20 Dec 2026) with `DB_UNWRITTEN`. */
export class DbFailure extends Error {
  readonly code: string;
  readonly write: boolean;
  constructor(e: { message?: unknown; code?: unknown }, write = false) { super(String(e.message ?? "")); this.name = "DbFailure"; this.code = typeof e.code === "string" ? e.code : ""; this.write = write; }
}
/** What the page is told when a read of the database fails: fixed words, the same for every route. */
export const DB_UNREAD = "the Monitor's database could not be read";
/** And when a write to it fails (DB-W1, 20 Dec 2026: until then the database's own message, which can name a private
 *  table, a column or a constraint, or for push_unsub's delete the words of a read). */
export const DB_UNWRITTEN = "the Monitor's database could not be written to";
/** The two answers that mean a column the read asks for is not in the database: Postgres's own (42703, which PostgREST
 *  passes on for a select of an unknown column: sim/sql/alerts-limit.test.cjs, limit-inputs.test.cjs and member-sigma.test.cjs
 *  meet it on PGlite) and PostgREST's (PGRST204, "Could not find the '…' column of '…' in the schema cache", which
 *  rules/limitrow.ts lacksLimitCols reads by its words). */
export const MISSING_COLUMN = ["42703", "PGRST204"];
export const missingColumn = (e: unknown): boolean => { const c = (e as { code?: unknown } | null)?.code; return typeof c === "string" && MISSING_COLUMN.includes(c); };
/** A read's answer as it is, where it has rows or none (`data` [] or null: a true "nothing here"); a failed one throws a
 *  `DbFailure` instead of passing as no rows. */
export async function dbRead<R extends { error: { message?: unknown; code?: unknown } | null }>(q: PromiseLike<R>): Promise<R> {
  const r = await q;
  if (r.error) throw new DbFailure(r.error);
  return r;
}

/** A write's answer as it is; a failed one throws a `DbFailure` marked as a write (DB-W1), so the api function answers
 *  it with `DB_UNWRITTEN`. email_code_issue, the RPC that records a sign-up's code, is a write here: where it fails,
 *  nothing of it was written (email_code_check, which reads a code and counts the try, stays a read: accounts.ts tryCode). */
export async function dbWrite<R extends { error: { message?: unknown; code?: unknown } | null }>(q: PromiseLike<R>): Promise<R> {
  const r = await q;
  if (r.error) throw new DbFailure(r.error, true);
  return r;
}

/** PostgREST caps a response at 1,000 rows; this pages through a query until it runs dry. */
// deno-lint-ignore no-explicit-any
export async function selectAll<T>(build: () => any, pageSize = 1000, maxRows = 50000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < maxRows; from += pageSize) {
    const { data, error } = await build().range(from, from + pageSize - 1);
    if (error) throw new DbFailure(error);
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < pageSize) break;
  }
  return out;
}

/** The rows of the first of `sets` (lists of columns, fullest first) the database answers: one from before a migration
 *  that added columns is read with the columns it has, as before the migration (`set`: the list that answered). A failed
 *  read moves to the next list only where `fallBack` says so: by default only where a column is missing (`missingColumn`;
 *  until DB-R1, 11 Dec 2026, every failure, so that a statement timeout was asked again with each smaller list and the
 *  page was then answered without the newer columns). Any other failure is thrown at once. */
// deno-lint-ignore no-explicit-any
export async function selectCols<T>(build: (cols: string) => any, sets: string[], fallBack: (e: unknown) => boolean = missingColumn): Promise<{ rows: T[]; set: number }> {
  for (let i = 0; ; i++) {
    try { return { rows: await selectAll<T>(() => build(sets[i])), set: i }; }
    catch (e) { if (i + 1 >= sets.length || !fallBack(e)) throw e; }
  }
}

export function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}
