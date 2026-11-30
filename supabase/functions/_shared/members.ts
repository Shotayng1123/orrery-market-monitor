// A list's members as the Monitor holds them (IDX-1a-1, 30 Nov 2026): how many rows `constituents` keeps for the list
// and the newest `as_of` among them, the date the list's publisher gave it (or the day it was read, where the publisher
// gives none: constituents.ts). Sent by `api?action=index_stats` as the new field `members`; a page of before reads no
// such field. No network here, and the database is passed in, so sim/logic.test.ts runs it on rows of its own.
// The constituents job (daily/index.ts) deletes the names that left a list only after its read and write went through;
// on a day either fails the rows from before stay, so the count is the rows held, which need not be today's list.
export interface Members { n: number; asOf: string | null }
// deno-lint-ignore no-explicit-any
export type MembersDb = { from(table: string): any };

/** Two small reads: the count (no rows sent) and the one newest date. Null where either read fails or the list has no
 *  rows: the answer then says nothing of the list, never a count of 0 it did not read. */
export async function membersOf(db: MembersDb, idx: string): Promise<Members | null> {
  try {
    const [c, d] = await Promise.all([
      db.from("constituents").select("symbol", { count: "exact", head: true }).eq("idx", idx),
      db.from("constituents").select("as_of").eq("idx", idx).order("as_of", { ascending: false }).limit(1),
    ]);
    if (c.error || d.error || typeof c.count !== "number" || c.count <= 0) return null;
    const asOf = (d.data as Array<{ as_of: string | null }> | null)?.[0]?.as_of ?? null;
    return { n: c.count, asOf: typeof asOf === "string" ? asOf.slice(0, 10) : null };
  } catch { return null; }
}
