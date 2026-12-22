// The title of a screen that has nothing to show because its read failed (ERR-1). No imports, so the logic checks read it.

/** "Not found" where the server said there is no such thing (a 404: a symbol Yahoo Finance does not know, a report
 *  removed; a server from before ERR-1 answered an unknown symbol 500 "no quote for …"); "Not read" for any other
 *  failure: no connection, the Monitor's database, its server or Yahoo Finance. The line under it says which. Until
 *  ERR-1 the stock page titled every failure "Not found" and RESEARCH kept "Loading". */
export const failedTitle = (s: { error: string | null; missing?: boolean }): "Not found" | "Not read" =>
  s.missing || /^no quote for /.test(s.error ?? "") ? "Not found" : "Not read";

/** A read as a box with nothing to draw sees it: lib/useApi.ts's state, or several reads as one (`allRead`). */
export interface ReadState { data?: unknown; error: string | null; loading: boolean; missing?: boolean }

/** ERR-2 (22 Dec 2026): what a box with nothing to draw says, by the state of the read it is drawn from. "answered": the
 *  read has data (an answer, or a kept copy) and nothing in it is for the box, so the box's own words say why (the job
 *  that fills it, the filters); "failed": no data, and the read failed with nothing on its way, so failedTitle over the
 *  answer's words; "loading": no data and none failed, or a read asked again on its way, so "Loading". The rule of
 *  ERR-1's stock page and RESEARCH's document (a failure only when nothing is loading: a screen asking for another piece
 *  holds the last one's failure until its own read lands). Until ERR-2 these boxes said there was no data, or that it was
 *  loading, over a failure's words ("Statistics not computed yet", "No curve yet", "No headlines", "Loading JPX short
 *  data", "Awaiting the data feed" …), some with no failure words at all ("No short-volume data", "No pairs yet", "No
 *  dates ahead", RESEARCH's "Select a piece"), and while the read was on its way the job's schedule as the reason. */
export const emptyOf = (s: ReadState): "answered" | "failed" | "loading" => (s.data != null ? "answered" : s.error && !s.loading ? "failed" : "loading");

/** Several reads as one box sees them (RESEARCH's list: the reports and the notes): answered once each has data; failed
 *  where one without data failed and none without data is on its way (the words are the first such failure's). */
export const allRead = (...rs: ReadState[]): ReadState => {
  const out = rs.filter((r) => r.data == null), bad = out.find((r) => !!r.error);
  return { data: out.length ? null : true, error: bad?.error ?? null, loading: out.some((r) => r.loading), missing: bad?.missing };
};
