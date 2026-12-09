// The indices the EQUITIES tab has a page for: the index itself with its sectors, breadth, movers and names.
// `symbol` is the row of the market table the index is read from (TOPIX and the Shanghai Composite have no series
// of their own in the feed, so a fund and the exchange's code stand in); `stats` names the list of constituents;
// `statsNote` is the STAND-IN badge's sentence (the designer's §2.3: no count the Monitor does not read).
// New pages are appended, never inserted: an unknown or hidden page's address opens INDICES[1] (Equities.tsx,
// EquitiesPhone.tsx). NASDAQ 100 (IDX-1a-3, C/idx-workorder.md §3.3) reads the Nasdaq 100's own list, with no STAND-IN,
// and TAIEX (IDX-4b, §3.5) TWSE's listed companies, a STAND-IN; both are behind the switch below.
export const INDICES = [
  { id: "topix", label: "TOPIX", symbol: "1306.T", stats: "TOPIX", statsNote: "", support: ["^N225", "NKD=F", "USDJPY=X", "JGB10Y"] },
  { id: "nk225", label: "NIKKEI 225", symbol: "^N225", stats: "NK225", statsNote: "", support: ["NKD=F", "1306.T", "USDJPY=X", "^SOX"] },
  { id: "spx", label: "S&P 500", symbol: "^GSPC", stats: "SP500", statsNote: "", support: ["ES=F", "^VIX", "^TNX", "DX-Y.NYB"] },
  { id: "ixic", label: "NASDAQ COMP", symbol: "^IXIC", stats: "NDX", statsNote: "The Nasdaq 100's members stand in for the Nasdaq Composite's, whose count is not read here.", support: ["NQ=F", "^SOX", "^VIX", "^TNX"] },
  { id: "kospi", label: "KOSPI", symbol: "^KS11", stats: "KOSPI200", statsNote: "The KOSPI 200's members stand in for the KOSPI's, whose count is not read here.", support: ["KRW=X", "^SOX", "^TWII", "^GSPC"] },
  { id: "hsi", label: "HANG SENG", symbol: "^HSI", stats: "HSI", statsNote: "", support: ["000001.SS", "CNH=X", "^GSPC", "^TNX"] },
  { id: "sse", label: "SHANGHAI COMP", symbol: "000001.SS", stats: "SSE180", statsNote: "The SSE 180's members stand in for the Shanghai Composite's, whose count is not read here.", support: ["^HSI", "CNH=X", "HG=F", "^GSPC"] },
  { id: "ndx", label: "NASDAQ 100", symbol: "^NDX", stats: "NDX", statsNote: "", support: ["NQ=F", "^VXN", "^TNX", "^SOX"] },
  // TAIEX (IDX-4b, C/idx-workorder.md §3.5): TWSE's listed companies (the list `TWSE`, read daily since IDX-4a-2) stand in
  // for its members; behind the switch below. Its note is the sentence without the count and the date, as a server
  // from before IDX-1a-1 (no `members`) has it: the page writes M and the dataset's date where the answer gives them
  // (lib/labels.ts standInNote). Drivers: SOX, the Taiwan dollar, the Nasdaq 100 future and the KOSPI
  { id: "taiex", label: "TAIEX", symbol: "^TWII", stats: "TWSE", statsNote: "Companies from TWSE's list of listed companies (TWSE Open Data) stand in for TAIEX's members, whose count is not read here.", support: ["^SOX", "TWD=X", "NQ=F", "^KS11"] },
] as const;
export type IndexId = (typeof INDICES)[number]["id"];

// The switch (C/idx-workorder.md §0.5, A-1), built as the limit chip's (lib/limit.ts): a page whose id is behind it is
// drawn, offered by the INDEX picker and opened by `pageHash` only where its id is in INDEX_PAGES_FOR_EVERYONE, or for
// an account in the server's preview list (lib/paper.ts usePreviewAccount; the secret PF_PREVIEW_EMAILS, the owner's),
// or in the local copy with `om_idx` = "1" in the browser's storage or the development server started with
// VITE_DEV_IDX=1 (App.tsx sets which of the two this page asks: `setIndexPreview`). Everyone else sees the seven pages
// of before: MARKETS' ^NDX and ^TWII open their instrument pages (#asset/%5ENDX, #asset/%5ETWII), and #equities/ndx and
// #equities/taiex open the default page, as an unknown id does. To turn a page on for everyone, once the PMs have accepted it, a five-lens review has read what it
// shows and the owner has said yes (slice 11, IDX-ON): put its id in INDEX_PAGES_FOR_EVERYONE.
export const INDEX_PAGES_FOR_EVERYONE: ReadonlyArray<"ndx" | "taiex"> = [];
const BEHIND_SWITCH: ReadonlyArray<string> = ["ndx", "taiex"];
let previewNow: () => boolean = () => false;
/** What the page asks for "this account sees the switched-off pages" (App.tsx): the preview list's word, or the local
 *  copy's key. Until it is set, and in sim/logic.test.ts, nobody does. */
export function setIndexPreview(f: () => boolean): void { previewNow = f; }
/** The local copy's switch (development servers only): `om_idx` = "1" in this browser's storage, "0" off; without it,
 *  on where the development server was started with VITE_DEV_IDX=1. */
export const devIdxOn = (): boolean => { try { const v = localStorage.getItem("om_idx"); return v === "1" || (v !== "0" && import.meta.env.VITE_DEV_IDX === "1"); } catch { return false; } };
/** Whether this page is drawn and opened here: every page but one behind the switch, which only where it is on. */
export const indexShown = (id: string): boolean => !BEHIND_SWITCH.includes(id) || (INDEX_PAGES_FOR_EVERYONE as ReadonlyArray<string>).includes(id) || previewNow();
/** The pages the INDEX picker offers, in their order. */
export const indexPages = () => INDICES.filter((i) => indexShown(i.id));

/** Where a symbol's own page is (the part of the address after #). An index of the list above has its page on the
 *  EQUITIES tab, where that page is shown (the switch above); everything else (a stock, a currency, a future, an index
 *  without constituents here) has the single-name page. One rule for every link, so the same name never opens two
 *  different pages. */
export function pageHash(symbol: string): string {
  const ix = INDICES.find((i) => i.symbol === symbol && indexShown(i.id));
  return ix ? `equities/${ix.id}` : `asset/${encodeURIComponent(symbol)}`;
}
/** An index's own instrument page, KEY DATA, EVENTS and NEWS (IDX-1a-3, C-1): the link on its EQUITIES page. The
 *  address ends in /data and is never sent on to EQUITIES (`assetRoute`). */
export const dataHash = (symbol: string): string => `asset/${encodeURIComponent(symbol)}/data`;
/** An address of the single-name page, its parts after "#asset/" as written (split at "/", still encoded): the symbol
 *  it names, and the EQUITIES page it is sent on to, if any (`pageHash`: an older link or a bookmark of an index that
 *  has its page there). `…/data` is the instrument page itself, never sent on. */
export function assetRoute(parts: ReadonlyArray<string>): { symbol: string; equities: string | null } {
  const data = parts.length > 1 && parts[parts.length - 1] === "data", symbol = decodeURIComponent((data ? parts.slice(0, -1) : parts).join("/"));
  if (data) return { symbol, equities: null };
  const [to, id] = pageHash(symbol).split("/");
  return { symbol, equities: to === "equities" ? id : null };
}
