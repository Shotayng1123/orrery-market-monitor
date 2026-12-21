// The title of a screen that has nothing to show because its read failed (ERR-1). No imports, so the logic checks read it.

/** "Not found" where the server said there is no such thing (a 404: a symbol Yahoo Finance does not know, a report
 *  removed; a server from before ERR-1 answered an unknown symbol 500 "no quote for …"); "Not read" for any other
 *  failure: no connection, the Monitor's database, its server or Yahoo Finance. The line under it says which. Until
 *  ERR-1 the stock page titled every failure "Not found" and RESEARCH kept "Loading". */
export const failedTitle = (s: { error: string | null; missing?: boolean }): "Not found" | "Not read" =>
  s.missing || /^no quote for /.test(s.error ?? "") ? "Not found" : "Not read";
