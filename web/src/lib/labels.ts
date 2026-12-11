// One word per idea (the designer's glossary, plan review §3.1; D-17; I-5, 20 Nov 2026). Every label here is
// written once and used by both layouts, so a later panel never brings in a second word for the same thing. The
// computer upper-cases headers and panel titles (its style sheet, or `.toUpperCase()` for a panel's title); the phone
// writes them as given, in sentence case.

/** The tabs: MARKETS · NEWS · RESEARCH · EQUITIES · RATES & FX · WATCHLIST. The phone's bottom bar has room for
 *  "Rates" only. */
export const TAB = { market: "Markets", news: "News", research: "Research", equities: "Equities", rates: "Rates & FX", watch: "Watchlist" } as const;
export const TAB_BAR = { ...TAB, rates: "Rates" } as const;

/** The seventh tab, drawn only where the paper book is on (lib/paper.ts), and its words (the designer's glossary of
 *  21 Nov 2026): PAPER marks what is not real money; an absolute-return book has a Target return and a Target
 *  volatility, never an "Objective", and the market it is compared with is its Reference; a relative-return book has a
 *  Benchmark. "Risk used" is a volatility over the target volatility; the "sizing figure" the ex-ante volatility a book
 *  is sized by. */
export const PORTFOLIO = "Portfolio", PAPER_WORD = "PAPER", ONLY_YOU = "only you";
export const TARGET_RETURN = "Target return", TARGET_VOLATILITY = "Target volatility", REFERENCE = "Reference", BENCHMARK = "Benchmark", RISK_USED = "Risk used", SIZING_FIGURE = "Sizing figure";
/** PAPER's and "only you"'s tooltips. */
export const PAPER_TIP = "Paper portfolio: no real orders, no broker, no money. Fills are simulated from the market's own prints after each order.";
export const ONLY_YOU_TIP = "Visible to your account only";

// ---- "personal use" (the owner's decision P4 of 20 Nov 2026: "go with d. say personal use") ----
// Every source line that names a JPX, Nikkei, JSF or fund issuer's file ends with these two words; Help's "Data
// sources" and the README carry the paragraph, word for word (sim/readme.test.ts compares the README with it).
export const PERSONAL_USE = "personal use";
// Nasdaq's list of the Nasdaq 100's members on the same basis (the owner's decision of 24 Nov 2026; the designer's §2.1 of
// the review of the index pages' work order): "credited on EQUITIES" until a US stock's line credits it too (IDX-1c; D-R13:
// "credited where it is used" only with that credit, which waits on the owner's card, see MEMBERS_CREDITED_ON_STOCK).
export const PERSONAL_USE_TEXT = "Files from JPX, Nikkei, JSF and fund issuers are used on the owner's statement that this Monitor's use is personal and non-commercial (20 Nov 2026). Each is credited where it is used. Nasdaq's list of the Nasdaq 100's members is read on the same basis, by the owner's decision of 24 Nov 2026, and credited on EQUITIES.";
/** The publishers whose files carry "personal use" where a line names them in passing (LV-4 of round 3b: JPX's
 *  holiday calendar): "JPX's calendar (personal use)". */
export const PERSONAL_USE_PUBLISHERS: ReadonlySet<string> = new Set(["JPX", "Nikkei", "JSF"]);
/** What is read today, said beside the paragraph so that it claims no file the Monitor does not read. */
export const PERSONAL_USE_READ = "Read today: JPX's list of TSE-listed issues (TOPIX's members and their sectors), its short-selling ratio, short-position reports and margin balances, and Tokyo's holidays from its calendar; Nikkei's file of the Nikkei 225's members and weights; Nasdaq's list of the Nasdaq 100's members. No JSF or fund issuer's file is read yet.";
/** What the owner's answer of 21 Nov 2026 rules out: named so that no screen is read as using them. */
export const NOT_USED_TEXT = "Not used, by the owner's decision of 21 Nov 2026: JPX's TOPIX weight file, its lending-fee file (品貸料), its margin balances by name, Osaka's settlement and volume pages and its results-date workbook (決算発表予定日); Nomura's holdings files; Cboe's VIX-family files.";
/** Who published each list's members, as SCREENER's source line names them on every EQUITIES page (D-I1 of the
 *  designer's review of the index pages' work order, §2.4; IDX-1a-2, 1 Dec 2026). `line` is the computer's line before
 *  its date, `tail` what follows the date (Wikipedia's lists are not the index publisher's), `dated` how the date reads:
 *  "read ‹d›" where the list is dated by the day it is read, "of ‹d›" where the file carries its own date, none where
 *  the line also names figures the date is not theirs (null: the Nikkei 225's "members and weights", whose weights the
 *  page draws from the statistics job's copy, built at another read than the list's date names: B-1 of the check of
 *  IDX-1a-2; the line keeps live's words, with no date, until the answer gives the weights' own date)
 *  (supabase/functions/_shared/constituents.ts). `short` is the phone's line and the start of every short form,
 *  "members: ‹publisher›". `personal`: the line ends "· personal use" (JPX and Nikkei, the owner's P4 of 20 Nov 2026;
 *  Nasdaq's lists, 24 Nov 2026), never on Wikipedia's or China Securities Index's. `full`: the phone card's sentence where
 *  it is not the line itself (the Tokyo lists', as before). */
export interface MembersSource { line: string; tail: string; dated: "read" | "of" | "dated" | null; short: string; personal: boolean; full?: string }
const NOT_THE_PUBLISHERS = " (not the index publisher's)";
export const MEMBERS_SOURCE: Record<string, MembersSource> = {
  TOPIX: { line: "members: JPX, list of TSE-listed issues (東証上場銘柄一覧)", tail: "", dated: "of", short: "members: JPX", personal: true, full: "TOPIX's members and their sectors: JPX, list of TSE-listed issues (東証上場銘柄一覧)." },
  NK225: { line: "members and weights: Nikkei Inc., Nikkei 225 weights file", tail: "", dated: null, short: "members: Nikkei", personal: true, full: "The Nikkei 225's members and weights: Nikkei Inc., its weights file." },
  SP500: { line: "members: Wikipedia's list", tail: NOT_THE_PUBLISHERS, dated: "read", short: "members: Wikipedia", personal: false },
  NDX: { line: "members: Nasdaq's Nasdaq 100 list", tail: "", dated: "read", short: "members: Nasdaq", personal: true },
  KOSPI200: { line: "members: Korean Wikipedia's list", tail: NOT_THE_PUBLISHERS, dated: "read", short: "members: Korean Wikipedia", personal: false },
  HSI: { line: "members: Wikipedia's list", tail: NOT_THE_PUBLISHERS, dated: "read", short: "members: Wikipedia", personal: false },
  SSE180: { line: "members: China Securities Index's file", tail: "", dated: "of", short: "members: China Securities Index", personal: false },
  // TAIEX's stand-in (IDX-4b, the designer's §2.4 W-7; C/idx-workorder.md §0.1): the publisher and the dataset, dated by
  // its own 出表日期; no licence word (the licence page was not read) and no "personal use" (no owner's decision gives it)
  TWSE: { line: "members: TWSE Open Data, listed companies", tail: "", dated: "dated", short: "members: TWSE Open Data", personal: false },
};
/** The lists whose publishers a stock's line credits after its memberships (Asset.tsx, MembersBy; WD-6 of the final
 *  review of pull request #50): the Tokyo lists' files. Nasdaq's list of the Nasdaq 100's members, "SP500, NDX (Nasdaq ·
 *  personal use)" (IDX-1c), is held for the owner's card (rule 17, 1 Dec 2026): where the line wraps, that credit makes
 *  the head a line taller and puts a whole row of the first screen below it, and in the one-screen layout it leaves
 *  out an industry live shows (L-B1 and L-B2 of IDX-1c's check). Never Wikipedia's lists or China Securities Index's file,
 *  whose lines say no "personal use" (D-R3, D-R18). */
export const MEMBERS_CREDITED_ON_STOCK: readonly string[] = ["NK225", "TOPIX"];
/** The credit after a company's memberships where a tooltip names them (NEWS › Results calendar, on a computer and on a
 *  phone: W7-B2 of IDX-1c's check, 1 Dec 2026): each list whose file is read for personal use (`personal`: Nikkei's and
 *  JPX's, the owner's P4 of 20 Nov 2026; Nasdaq's, 24 Nov 2026) credited by its publisher, as a stock's line credits the
 *  Tokyo lists, " (Nikkei, JPX · personal use)", " (Nasdaq · personal use)"; "" where no such list is named. A tooltip
 *  takes no room, so Nasdaq's list is credited here although the stock's line waits on the owner's card. */
export function membersByTip(indices: readonly string[]): string {
  const who = [...new Set(indices.filter((x) => MEMBERS_SOURCE[x]?.personal).map((x) => MEMBERS_SOURCE[x].short.replace(/^members: /, "")))];
  return who.length ? ` (${who.join(", ")} · ${PERSONAL_USE})` : "";
}
/** A list's members line with its date ("24 Nov 2026", as `index_stats`' `members.asOf` gives it; a server from before
 *  IDX-1a-1 gives none, and the line then claims no date): "members: Wikipedia's list, read 24 Nov 2026 (not the index
 *  publisher's)". Without "· personal use", which the page draws as a control of its own. */
export function membersLine(idx: string, d: string | null): string {
  const m = MEMBERS_SOURCE[idx];
  return m ? `${m.line}${d && m.dated ? (m.dated === "read" ? `, read ${d}` : m.dated === "dated" ? `, dated ${d}` : ` of ${d}`) : ""}${m.tail}` : "";
}
/** Every short form's part: the publisher and the date as a cell writes it ("members: Wikipedia, 24 Nov"); the
 *  publisher alone where the line claims no date (`dated` null). */
export const membersShort = (idx: string, dm: string | null): string => (MEMBERS_SOURCE[idx] ? `${MEMBERS_SOURCE[idx].short}${dm && MEMBERS_SOURCE[idx].dated ? `, ${dm}` : ""}` : "");
/** The phone card's first sentence: the publisher, the list and its date (the line itself, or the Tokyo lists' sentence
 *  with its date; none where the line claims none). */
export function membersCard(idx: string, d: string | null): string {
  const m = MEMBERS_SOURCE[idx];
  return !m ? "" : m.full ? (d && m.dated ? m.full.replace(/\.$/, ` of ${d}.`) : m.full) : membersLine(idx, d);
}
/** The clause of SECTOR PERFORMANCE's tooltips where the answer's sectors count a company of two share classes once
 *  (C1-FIX, the designer's W6 to W8): `here` its lines, "GOOGL and GOOG"; none without such a company, or from a server
 *  of before, which added each line. */
const once = (here: string | null): string => (here ? `, a company with two share classes in the list (here ${here}) counted once` : "");
/** SECTOR PERFORMANCE's tooltip, by list (the designer's §2.2; F-1, D-R11): what the sectors are and what weights their
 *  moves. No date: the weights drawn are the statistics job's copy (`constituent_stats.weight`), and the answer gives
 *  no date for it; the list's date (`members.asOf`) names a later read on most hours of a weekday (B-1 of the check of
 *  IDX-1a-2). They take a date again once the answer carries the one the copy was built from. `here` (C1-FIX, the
 *  designer's W6 to W8): the lines of each company of two share classes in the answer, where its sectors count it once
 *  (lib/classes.ts onceHere); the words then say so. Nikkei's published weights add line by line: its words are as they
 *  were. */
export function sectorsTip(idx: string, here: string | null = null): string {
  if (idx === "SP500") return `GICS sectors as Wikipedia's S&P 500 list gives them. Sector moves are weighted by market cap (Yahoo Finance)${once(here)}.`;
  if (idx === "NDX") return here ? `GICS sector names: from Wikipedia's S&P 500 list where the name is in it, else Yahoo Finance's classification mapped to GICS names. Sector moves weight each member by its share of the market caps in Nasdaq's list${once(here)}.` : "GICS sector names: from Wikipedia's S&P 500 list where the name is in it, else Yahoo Finance's classification mapped to GICS names. Sector moves are weighted by each sector's share of the market caps in Nasdaq's list.";
  if (idx === "NK225") return "GICS sector names from Yahoo Finance's classification. Sector moves are weighted by Nikkei's published weights.";
  return `GICS sector names from Yahoo Finance's classification. Sector moves are weighted by market cap (Yahoo Finance)${once(here)}.`;
}
/** The tooltip of the weight column's head ("Wt %"), where a list has weights: Nikkei's own, or each sector's share of
 *  the caps in Nasdaq's list (not the Nasdaq 100's own weights; the head keeps "Wt %" until the owner answers Q2). No
 *  date, as `sectorsTip` (B-1 of the check of IDX-1a-2). */
export function weightTip(idx: string, here: string | null = null): string | undefined {
  if (idx === "NDX") return `Each sector's share of the market caps in Nasdaq's list${once(here)}; worked out by the Monitor. Sector moves are weighted by it. Not the Nasdaq 100's own weights, which are not read.`;
  if (idx === "NK225") return "Nikkei's published weights, Nikkei 225 weights file";
  return undefined;
}
/** What a list's rows are called in the breadth and cap words, and what a company leaves (I4b-W1): "members" and "the
 *  index", as live; TWSE's list, which stands in for TAIEX's members, "companies" and "the list", never "members" or "the
 *  index" beside TAIEX (D-R6 outside the count; C/idx-workorder.md §0.1: TAIEX's members are not said to be these). */
const rowsOf = (idx: string): { rows: string; left: string } => (idx === "TWSE" ? { rows: "companies", left: "the list" } : { rows: "members", left: "the index" });
/** "Mkt cap %"'s tooltip: `t` the time of the quotes the caps come from; `here` as `sectorsTip`'s (a company's cap the
 *  larger of its lines' on every list, Nikkei 225's too). */
export const mcapShareTip = (t: string | null, idx = "", here: string | null = null): string => `Each sector's share of the ${idx === "TWSE" ? "companies'" : "members'"} market caps from Yahoo Finance's quotes${t ? ` of ${t}` : ""}${once(here)}`;
/** What the start-of-window figures and the three-year chart count. The server's breadth_history is recomputed each day
 *  for every past date over the list as of that day's run, so the past is today's rows: a company that has left the list
 *  is missing (and, on an index's own list, one that joined later counts from before it joined). Said where they show. */
export const pastMembers = (n: number, chart: boolean, idx = ""): string => { const w = rowsOf(idx); return `${chart ? "Window start and the three-year chart" : "Start of each window"}: today's ${n} ${w.rows} on each past day; a company that has left ${w.left} is not in ${chart ? "them" : "it"}.`; };
/** The three-year breadth chart's caption on a computer, and its tooltip. */
export const breadthCaption = (n: number, idx = ""): string => `Breadth over three years, daily · today's ${n} ${rowsOf(idx).rows}`;
export const breadthTip = (idx = ""): string => (idx === "TWSE" ? "Each day counted over TWSE's listed companies as of today: a company that has left the list is not in the line" : "Each day counted over the index's members as of today: a company that has left the index is not in the line, and one that joined later counts from before it joined");
/** The tooltips of the breadth table's "Above 50D, window start" and "Above 200D, window start". */
export const aboveStartTip = (n: number, days: 50 | 200, idx = ""): string => `Share of today's ${n} ${rowsOf(idx).rows} above their ${days}-day average at the start of the window${days === 50 ? " (1D = latest session)" : ""}`;
/** SCREENER's "Mkt cap" head (W-12, the designer's ruling of 1 Dec 2026): which currency Yahoo's cap is in has not been
 *  established, so the column has no unit, and the unit SCREENER's line gives turnover and net flow is not its. */
export const MKT_CAP_TIP = "Yahoo Finance's market cap. Its currency is not known here, so this column shows no unit.";
/** SHORT INTEREST's JPX files in full, for the phone's card. */
export const JPX_SHORT_FILES = "JPX: the short-selling ratio (空売り集計), the short-position reports (空売り残高報告) and the margin balances (信用取引現在高).";
export const JPX_REPORTS_FILE = "JPX: the short-position reports (空売り残高報告) of holders of 0.5% and more.";
/** The window of every change shown, the picker on every tab (it was CHANGE on three phone tabs). */
export const PERIOD = "Period";
/** The window of the σ corridors. */
export const SIGMA_WINDOW = "σ window";
/** The last level against its 21-session mean, in σ. */
export const SIGMA_1M = "σ vs 1M avg";
/** Today's change over the σ of daily changes (63 sessions): a column, the strip on MARKETS and an alert's kind, for
 *  I-6 to use from the start ("1D σ" would read as the one-day standard deviation). */
export const SIGMA_1D = "1D in σ", MOVERS_SIGMA = "Movers in σ", SIGMA_MOVE = "σ move";
/** EQUITIES' MOVERS and SCREENER: a member's 1D in σ (IDX-2σb, 11 Dec 2026), headed as the designer drew it
 *  (D/index-pages-design.md R4, 05 MOVERS: "1D σ"), its meaning on the header's tooltip; each cell's own window on its
 *  tooltip (lib/membersigma.ts). */
export const SIGMA_1D_MEMBER = "1D σ";
/** The header's tooltip by list: TAIEX's page names TWSE's listed companies "companies", never "members" (D-R6, as
 *  `mcapShareTip` and `breadthTip` do); every other list's names the member. */
export const sigma1dMemberTip = (idx = ""): string => { const w = idx === "TWSE" ? "company's" : "member's"; return `1D in σ: the day's change over the σ of the ${w} 63 daily changes before it, worked out by the Monitor from the ${w} daily closes; a dash under 60 changes. Each cell's window on its tooltip.`; };
export const SIGMA_1D_MEMBER_TIP = sigma1dMemberTip();
/** The two readings of MOVERS IN σ (B-32; the designer's note of 21 Nov 2026): the change since the last booked close,
 *  and each instrument's newest completed day. Chips on a computer (upper-cased), a toggle on a phone; a cell writes
 *  "last session" in lower case. */
export const TODAY = "Today", LAST_SESSION = "Last session";
/** Where the last level sits in its 52-week range, cells in "%". */
export const RANGE_52W = "52W range";
/** The distance from the moving averages (% for prices, bp for yields). */
export const VS_50D = "vs 50D", VS_200D = "vs 200D";
/** The instruments that move an index or a pair. */
export const DRIVERS = "Drivers";
/** Realised volatility over 1M, 3M and 12M (a stock's page and an instrument's: one word for both, I-4), and the
 *  largest rise and fall of the last twelve months. */
export const REALISED_VOL = "Realised vol", LARGEST_RISE = "Largest rise, 12M", LARGEST_FALL = "Largest fall, 12M";
/** The designer's mark for a figure the Monitor works out from sourced figures (§3.2): after the label, never the
 *  figure, with one line under the panel saying from what and over which dates (the reviewer's R2B-05). */
export const WORKED = "\u2020";
/** An instrument's page (I-4): its calendar, the level each change is measured from, its central banks' next
 *  meeting (filled once the Monitor keeps the banks' calendars, I-7), the calendar's currency picker on NEWS. */
export const EVENTS = "Events", LEVEL_THEN = "Level then", NEXT_MEETING = "Next meeting", CURRENCY = "Currency";
/** The asset classes as the table's bars and the kinds name them: a currency is FX, a yield is Rates. */
export const FX = "FX", RATES = "Rates";
const CLASS: Record<string, string> = { Currency: FX, "Fixed income": RATES };
/** A class or a kind as sent by the server ("Currency", "Fixed income", "Equities" …), in the glossary's word. */
export const classLabel = (cls: string | null | undefined): string => (cls ? CLASS[cls] ?? cls : "");
/** A headline's category in the glossary's word: the server's "Currency" is FX. */
export const categoryLabel = (c: string | null | undefined): string => (c === "Currency" ? FX : c ?? "");
/** The chart panels of FX and of the yields on RATES & FX (the yields' panel on MARKETS is RATES). */
export const FX_CHARTS = "FX charts", YIELD_CHARTS = "Yield charts";
/** The publishers' items (NEWS tab, phone section) and, on a name's page, its headlines and alerts together; "News &
 *  filings" once I-20 adds the filings, not before. */
export const HEADLINES = "Headlines", NEWS = "News", NEWS_FILINGS = "News & filings";
/** A company's reports. */
export const RESULTS = "Results", NEXT_RESULTS = "Next results", RESULTS_AHEAD = "Results ahead", RESULTS_CALENDAR = "Results calendar";
/** Market capitalisation. */
export const MKT_CAP = "Mkt cap";
/** Value traded, and its averages. */
export const TURNOVER = "Turnover";
export const avgVolume = (days: number): string => `Avg daily volume (${days}d)`;
export const avgTurnover = (days: number): string => `Avg daily turnover (${days}d)`;
/** A feed's delay: "DELAYED ~10m" on the computer, "Delayed ~10m" on the phone. */
export const delayed = (min: number, upper = false): string => `${upper ? "DELAYED" : "Delayed"} ~${min}m`;
/** The earlier curve on a curve chart: "dotted line: 19 Nov 2025 (12M ago)". */
export const dottedLine = (date: string, ago: string): string => `dotted line: ${date} (${ago} ago)`;
/** Central banks in running text (upper case only where the style sheet upper-cases). */
const BANKS: Record<string, string> = { FED: "Fed", ECB: "ECB", BOJ: "BoJ", BOE: "BoE", RBA: "RBA", BOK: "BoK", PBOC: "PBoC", SNB: "SNB", BOC: "BoC", RBNZ: "RBNZ", HKMA: "HKMA", MAS: "MAS" };
export const bankName = (code: string): string => BANKS[code.toUpperCase()] ?? code;

/** The index lists by the names the Monitor uses for them. */
const INDEX_NAMES: Record<string, string> = { NK225: "Nikkei 225", TOPIX: "TOPIX", SP500: "S&P 500", NDX: "Nasdaq 100", KOSPI200: "KOSPI 200", HSI: "Hang Seng", SSE180: "SSE 180", TWSE: "TWSE listed companies" };
export const indexName = (code: string): string => INDEX_NAMES[code] ?? code;
/** An EQUITIES page's link to its index's own instrument page, KEY DATA, EVENTS and NEWS (IDX-1a-3, C-1; the designer's
 *  §2.5): after the symbol in panel 01's head on a computer, "^N225 · KEY DATA · EVENTS · NEWS ↗", and as the index
 *  section's head on a phone, "^N225 · Key data, events, news ›". `name`: the market table's name of the row the page
 *  draws (TOPIX's is the fund that stands in for it, whose page the link opens: its symbol, "1306.T"). */
export const KEY_DATA_LINK = "KEY DATA · EVENTS · NEWS ↗", KEY_DATA_PHONE = "Key data, events, news ›";
export const keyDataTip = (name: string): string => `Open ${name}'s own page: key data, events and news`;
/** How many of a list's members the page has a price for (IDX-1a-3, the designer's §2.4 and D-R6): `n` the rows of
 *  `index_stats` with a close or a quote, `m` the list's own count (`members.n`). The rows are the statistics job's
 *  (supabase/functions/_shared/istats.ts computeIndexStats): a member Yahoo Finance gives no daily closes for is left
 *  out of them, and its row of before deleted, so an unpriced member is on no line of the page; the words claim
 *  neither dashes nor "not on this page". No count without `members` (a server from before IDX-1a-1), and none where
 *  the rows outnumber the list (statistics of a list since changed: never "102 of 100"). */
export function pricedOf(rows: ReadonlyArray<{ close: number | null }>, members: { n: number } | null | undefined): { n: number; m: number } | null {
  if (!members || !(members.n > 0)) return null;
  const n = rows.filter((r) => r.close != null && Number.isFinite(r.close)).length;
  return n <= members.n ? { n, m: members.n } : null;
}
const count = (x: number): string => x.toLocaleString("en-US");
/** What the list's rows are called beside a count (the designer's §2.4): "Nikkei 225 members"; TWSE's list, which stands in
 *  for TAIEX's members, "TWSE listed companies", never "members" beside TAIEX (D-R6). */
const listRows = (idx: string): string => (idx === "TWSE" ? indexName(idx) : `${indexName(idx)} members`);
/** "224 of 225 Nikkei 225 members priced", "1,090 of 1,092 TWSE listed companies priced": the list is named, never the
 *  page's index (D-R6). */
export const pricedLine = (idx: string, n: number, m: number): string => `${count(n)} of ${count(m)} ${listRows(idx)} priced`;
export const pricedTip = (m: number, idx = ""): string => `${idx === "TWSE" ? "Companies" : "Members"} with a price from Yahoo Finance, of the list's ${count(m)}`;
/** SHORT INTEREST where the Monitor reads no per-name short data for the list's exchange (the designer's §2.5, D-R12). */
export const NO_SHORT_TITLE = "No short data read for this market", NO_SHORT_TEXT = "The Monitor reads no per-name short-selling source for this exchange.";
/** What a listed name is, by where it is listed: "Tokyo stock", "US stock" … (the designer's I-2 (e) words). */
export function stockKind(symbol: string): string {
  const s = symbol.toUpperCase();
  return /\.T$/.test(s) ? "Tokyo stock" : /\.(KS|KQ)$/.test(s) ? "Seoul stock" : /\.HK$/.test(s) ? "Hong Kong stock" : /\.(SS|SZ)$/.test(s) ? "China stock" : /\.L$/.test(s) ? "London stock" : /\.SI$/.test(s) ? "Singapore stock" : /^[A-Z][A-Z.-]{0,5}$/.test(s) ? "US stock" : "Stock";
}
/** A search hit's second line after its symbol, from the server's `kind` and `note` ("Equity", "NK225 · Transportation";
 *  "Currency", "Monitor instrument"): "Tokyo stock · Nikkei 225 · Transportation", "FX". */
export function hitLine(h: { symbol: string; kind: string; note: string }): string {
  const parts = (h.note ?? "").split(" · ").map((x) => x.trim()).filter((x) => x && x !== "Monitor instrument");
  const stock = /^(equity|stock)$/i.test(h.kind ?? "");
  const head = stock ? stockKind(h.symbol) : classLabel(h.kind);
  const rest = parts.map((x, i) => (i === 0 && stock && INDEX_NAMES[x] ? INDEX_NAMES[x] : x));
  return [head, ...rest].filter(Boolean).join(" · ");
}
