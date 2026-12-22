// The title of a screen that has nothing to show because its read failed (ERR-1). No imports, so the logic checks read it.

/** "Not found" where the server said there is no such thing (a 404: a symbol Yahoo Finance does not know, a report
 *  removed; a server from before ERR-1 answered an unknown symbol 500 "no quote for …"); "Not read" for any other
 *  failure: no connection, the Monitor's database, its server or Yahoo Finance. The line under it says which. Until
 *  ERR-1 the stock page titled every failure "Not found" and RESEARCH kept "Loading". */
export const failedTitle = (s: { error: string | null; missing?: boolean }): "Not found" | "Not read" =>
  s.missing || /^no quote for /.test(s.error ?? "") ? "Not found" : "Not read";

/** A read as a box with nothing to draw sees it: lib/useApi.ts's state, or several reads as one (`allRead`). */
/** `retry` (the review of ERR-2): the read on its way asks again for the request its failure is of (lib/useApi.ts NET-2's
 *  ask again, at each answer of another read once the connection counts as back, and at the app's refreshes). */
/** `other` (ERR-2's re-check): the data on hand answers another request (lib/useApi.ts `for`), the one asked before this,
 *  kept drawn while this one's is on its way: not this read's answer. */
export interface ReadState { data?: unknown; error: string | null; loading: boolean; missing?: boolean; retry?: boolean; other?: boolean }

/** ERR-2 (22 Dec 2026): what a box with nothing to draw says, by the state of the read it is drawn from. "answered": the
 *  read has data (an answer, or a kept copy) and nothing in it is for the box, so the box's own words say why (the job
 *  that fills it, the filters); "failed": no data, and the read failed with nothing on its way, so failedTitle over the
 *  answer's words; "loading": no data and none failed, or a read for another request on its way, so "Loading" (a failed read asked
 *  again for the same request stays "failed" while that ask is on its way: `retry`, below). The rule of
 *  ERR-1's stock page and RESEARCH's document (a failure only when nothing is loading: a screen asking for another piece
 *  holds the last one's failure until its own read lands). Until ERR-2 these boxes said there was no data, or that it was
 *  loading, over a failure's words ("Statistics not computed yet", "No curve yet", "No headlines", "Loading JPX short
 *  data", "Awaiting the data feed" …), some with no failure words at all ("No short-volume data", "No pairs yet", "No
 *  dates ahead", RESEARCH's "Select a piece"), and while the read was on its way the job's schedule as the reason. */
// (its review: a failed read asked again for the same request stays "failed" while that ask is on its way: as "loading" a
// box whose read got no connection turned "Not read" and "Loading" by turns, several times a second as the page opened and
// at each minute's refresh, as other reads answered and it was asked again. A read asked for another request, NEWS's
// next category after a refused one, is "loading", as before)
// (and another request's answer is not this one's: a box whose read was switched from one answered with none kept that
// answer's words, the job that fills it as the reason, for the whole of the new one's wait; ERR-2's re-check)
export const emptyOf = (s: ReadState): "answered" | "failed" | "loading" => (s.data != null && !s.other ? "answered" : s.error && (!s.loading || s.retry) ? "failed" : "loading");

/** Several reads as one box sees them (RESEARCH's list: the reports and the notes): answered once each has data; failed
 *  where one without data failed and none without data is on its way (the words are the first such failure's). */
export const allRead = (...rs: ReadState[]): ReadState => {
  const out = rs.filter((r) => r.data == null || r.other), bad = out.find((r) => !!r.error);
  return { data: out.length ? null : true, error: bad?.error ?? null, loading: out.some((r) => r.loading && !(r.error && r.retry)), missing: bad?.missing };
};
