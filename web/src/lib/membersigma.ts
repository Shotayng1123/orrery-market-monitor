// A list member's 1D in σ on EQUITIES (IDX-2σb, 11 Dec 2026: slice 9 of the index pages' work order, C/idx-workorder.md
// §6.3): the server works it out on each row of index_stats by MARKETS' rule (supabase/functions/_shared/sigma.ts
// memberDay) and sends it under the market table's names, z1d with the zN changes from zFrom to zTo it is measured
// against; the page writes it and says what it is measured against, and works out nothing. MOVERS and SCREENER draw the
// column on a computer only where the answer carries it (rule S): a server from before, or the new server on a database
// from before the σ columns, sends no z1d, and then there is no column, never a column of dashes. No React here, so
// that the logic checks read the page's own rule (sim/logic.test.ts [S9]).
import { fmtSigma } from "./fmt";
import { fmtDate } from "./time";

/** The fields of a row the column reads; each is absent from the answer of a server from before. */
export interface MemberSigmaRow { d: string; z1d?: number | null; zN?: number | null; zFrom?: string | null; zTo?: string | null }

/** Whether the answer carries the members' 1D in σ: a row with z1d, a number or null (a dash), on the new server. */
export const hasMemberSigma = (rows: ReadonlyArray<object>): boolean => rows.some((r) => (r as { z1d?: unknown }).z1d !== undefined);

/** The cell, written as MARKETS writes 1D in σ ("+2.7σ"; "0.0σ" with no sign where it rounds to zero, D-36); "–" with no σ. */
export const memberSigmaCell = (r: Pick<MemberSigmaRow, "z1d">): string => fmtSigma(r.z1d);

/** The cell's tooltip: the changes it is measured against, "63 changes, 8 Sep 2026–10 Dec 2026" (the plan's, IDX-2);
 *  where the window's first close is not stored (fewer than 64 closes), up to when ("61 changes to 10 Dec 2026",
 *  C/ledger.md I2s-S9b). A dash's reason: none stored for the row's close (none yet, or the σ of an earlier close,
 *  I2s-S9a); too few changes stored, or changes that do not move, in MARKETS' words (lib/movers.ts); a σ but no 1D
 *  change to measure. */
export function memberSigmaTip(r: MemberSigmaRow): string {
  if (r.z1d == null) {
    if (r.zN == null) return `No σ stored for the close of ${fmtDate(r.d)}`;
    if (r.zN < 60) return `No σ: ${r.zN} daily changes stored, 60 needed`;
    return r.zTo ? "No 1D change to measure" : `No σ: its ${r.zN} daily changes before the day do not move`;
  }
  const n = r.zN ?? "–";
  return r.zFrom ? `${n} changes, ${fmtDate(r.zFrom)}–${fmtDate(r.zTo ?? r.d)}` : `${n} changes to ${fmtDate(r.zTo ?? r.d)}`;
}
