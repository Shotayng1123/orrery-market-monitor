// A list member's 1D in σ on EQUITIES (IDX-2σb, 11 Dec 2026: slice 9 of the index pages' work order, C/idx-workorder.md
// §6.3): the server works it out on each row of index_stats by MARKETS' rule (supabase/functions/_shared/sigma.ts
// memberDay) and sends it under the market table's names, z1d with the zN changes from zFrom to zTo it is measured
// against; the page writes it and says what it is measured against, and works out nothing. MOVERS and SCREENER draw the
// column on a computer only where a row of the answer carries changes stored for its own close (rule S): a server from
// before, or the new server on a database from before the σ columns, sends no z1d; on the new database before the
// statistics job has booked the list's σ (every row's window null), or after a booking by a server of before (every
// row's window an earlier close's), each row's z1d and zN are null. In each there is no column, rather than one of
// dashes "No σ stored" (C/ledger.md I2b-SIG-B1). No React here, so that the logic checks read the page's own rule
// (sim/logic.test.ts [S9]).
import { fmtSigma } from "./fmt";
import { fmtDate } from "./time";

/** The fields of a row the column reads; each is absent from the answer of a server from before. */
export interface MemberSigmaRow { d: string; z1d?: number | null; zN?: number | null; zFrom?: string | null; zTo?: string | null }

/** Whether the answer carries the members' 1D in σ: a row with changes stored for its close, a σ (z1d a number) or a
 *  dash with its count (zN a number: "No σ: 59 daily changes stored, 60 needed"). Rows whose z1d and zN are null
 *  everywhere (no σ booked for the list's close yet) draw no column (I2b-SIG-B1). */
export const hasMemberSigma = (rows: ReadonlyArray<object>): boolean => rows.some((r) => { const x = r as { z1d?: unknown; zN?: unknown }; return typeof x.z1d === "number" || typeof x.zN === "number"; });

/** Whether MOVERS and SCREENER draw the column: on a computer only (neither phone layout has room for it on a line),
 *  where the answer carries it (rule S). EQUITIES' hook (views/Equities.tsx useMemberSigma) is this rule on usePhone();
 *  a pure function, so that sim/logic.test.ts [S9] reads it (the re-check's plant P15). MOVERS draws it, besides, only
 *  where a list has room for it, by the list's width (styles/tokens.css, `table.mvT.eqmv.sg`). */
export const drawsMemberSigma = (phone: boolean, rows: ReadonlyArray<object>): boolean => !phone && hasMemberSigma(rows);

/** The cell, written as MARKETS writes 1D in σ ("+2.7σ"; "0.0σ" with no sign where it rounds to zero, D-36); "–" with no σ. */
export const memberSigmaCell = (r: Pick<MemberSigmaRow, "z1d">): string => fmtSigma(r.z1d);

/** The cell's tooltip: the changes it is measured against, "63 changes, 11 Sep 2026–10 Dec 2026" (a New York member's
 *  64 closes to 10 Dec, Thanksgiving out; the README's example);
 *  where the window's first close is not stored (fewer than 64 closes), up to when ("61 changes to 10 Dec 2026",
 *  C/ledger.md I2s-S9b). A dash's reason: none stored for the row's close (none yet, or the σ of an earlier close,
 *  I2s-S9a); too few changes stored, or changes that do not move, in MARKETS' words (lib/movers.ts); a σ but no 1D
 *  change to measure. */
export function memberSigmaTip(r: MemberSigmaRow): string {
  if (r.z1d == null) {
    if (r.zN == null) return `No σ stored for the close of ${fmtDate(r.d)}`;
    if (r.zN < 60) return `No σ: ${r.zN} daily change${r.zN === 1 ? "" : "s"} stored, 60 needed`;
    return r.zTo ? "No 1D change to measure" : `No σ: its ${r.zN} daily changes before the day do not move`;
  }
  const n = r.zN ?? "–";
  return r.zFrom ? `${n} changes, ${fmtDate(r.zFrom)}–${fmtDate(r.zTo ?? r.d)}` : `${n} changes to ${fmtDate(r.zTo ?? r.d)}`;
}
