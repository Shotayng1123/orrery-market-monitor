// api — everything the page reads, one function, `?action=`. Sign-in issues an HMAC token; every other action
// needs it as a bearer. The research desk publishes with POST report_put and the x-report-secret header.
import { db, selectAll } from "../_shared/db.ts";
import { DB_UNREAD, DB_UNWRITTEN, DbFailure, dbRead, dbWrite, missingColumn, selectCols } from "../_shared/paging.ts";
import { bearer, verifyToken } from "../_shared/auth.ts";
import { accountFor, adminSet, adminUsers, authInfo, changePassword, login, mailTest, signup, signupFinish, signupStart, signupVerify } from "../_shared/accounts.ts";
import { corsHeaders, json, timingSafeEqual } from "../_shared/http.ts";
import { computeTable } from "../_shared/table.ts";
import { CURVE_LABELS } from "../_shared/curves.ts";
import { historyDays, homeIndex, limitFactsFor, quoteFor, RANGES, relativeLine, statementsFor, tseHolidays, pageSeries } from "../_shared/assets.ts";
import { closePrint, LIMIT_COLS, LIMIT_LISTS, limOf, pagePrint, quotePrint, rowLimitState, ticketPrint, withLim, withoutLimitCols, type LimitCtx, type LimitStat } from "../_shared/rules/limitrow.ts";
import { fetchText } from "../_shared/http.ts";
import { CCY, loadUniverse } from "../_shared/newsalerts.ts";
import { quotes } from "../_shared/yahoo.ts";
import { pushState, pushSubscribe, pushTest, pushUnsubscribe } from "../_shared/push.ts";
import { stockPage } from "../_shared/stock.ts";
import { liveRows } from "../_shared/intraday.ts";
import { sectorsOf } from "../_shared/rules/company.ts";
import { membersOf } from "../_shared/members.ts";
import { newestStats, oneRowPerName, watchRowFromQuote, watchRowFromTable, watchRowWithLim, type StatLike, type TableLike } from "../_shared/watchrow.ts";
import { EARLY_CLOSES, HOLIDAY_SOURCES, localDate, type Holidays } from "../_shared/sessions.ts";
import { feedState } from "../_shared/feedhealth.ts";
import { beatFresh, type Reading, type RelayNote } from "../_shared/relay.ts";
import { LISTED_ALERTS, MEMBER_SIGMA_COLS, withMemberDay } from "../_shared/sigma.ts";
import { isPfAction, pfRoute, type PfFacts } from "../_shared/pf/route.ts";
import { SERVER_FAULT } from "../_shared/pf/words.ts";
import { faultLogged, noAddress, noSuchChart, PageError, SourceFailure, sourceFailed, SOURCE_UNREAD } from "../_shared/fault.ts";
import { PAPER_ON_SERVER, paperOpen, previewFor, previewList } from "../_shared/pf/switch.ts";
import { sqlBars, sqlFacts, sqlStore } from "../_shared/pfstore.ts";
import { barsReader } from "../_shared/pfbars.ts";
import type { PrintLim, TicketQuote } from "../_shared/pf/size.ts";


Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
  const url = new URL(req.url);
  const action = url.searchParams.get("action") ?? "";
  const q = (k: string) => url.searchParams.get(k);
  try {
    if (action === "login") return await login(req);
    if (action === "report_put") return await reportPut(req);
    if (action === "signup") return await signup(req);
    if (action === "auth_info") return authInfo(req);
    if (action === "signup_start") return await signupStart(req);
    if (action === "signup_verify") return await signupVerify(req);
    if (action === "signup_finish") return await signupFinish(req);
    const user = await verifyToken(bearer(req));
    const account = user ? await accountFor(user) : null;
    if (!user || !account) return json(req, { error: "unauthorised" }, 401);
    // `paperPreview` (slice 9, 23 Nov 2026): whether this account is in the paper book's preview list
    // (_shared/pf/switch.ts); a page of before then reads the first three fields alone
    if (action === "me") return json(req, { email: account.email, role: account.role, mustChange: account.must_change, paperPreview: previewFor(PAPER_ON_SERVER, previewList(Deno.env.get("PF_PREVIEW_EMAILS")), account.email) });
    if (action === "change_password") return await changePassword(req, account);
    // a password set by the manager opens nothing until its owner has replaced it
    if (account.must_change) return json(req, { error: "Change your password first" }, 403);
    if (action === "admin_users" || action === "admin_set" || action === "mail_test") {
      if (account.role !== "manager") return json(req, { error: "forbidden" }, 403);
      return action === "admin_users" ? await adminUsers(req) : action === "mail_test" ? await mailTest(req, account) : await adminSet(req, account);
    }
    // The paper portfolio (P-1): its routes, through the database's functions only. They admit an account while the
    // server's switch is on, or while the account is in the preview list (_shared/pf/switch.ts, PF_PREVIEW_EMAILS);
    // for any other each refuses as before, before anything is read or written, the request's own body included.
    if (isPfAction(action)) {
      const open = paperOpen(PAPER_ON_SERVER, previewList(Deno.env.get("PF_PREVIEW_EMAILS")), account.email);
      const body = open && req.method === "POST" ? ((await req.json().catch(() => ({}))) as Record<string, unknown>) : {};
      const r = await pfRoute({ on: open, store: sqlStore((fn, args) => db.rpc(fn, args)), now: () => new Date(), facts: paperFacts, quotes: ticketQuotes, bars: paperBars, sessions: paperSessions, limit: ticketLimit }, action, account.email, req.method, q, body);
      return json(req, r.body, r.status);
    }
    switch (action) {
      case "health": return json(req, await health());
      case "table": {
        const { data } = await dbRead(db.from("snapshots").select("payload,at").eq("key", "table").maybeSingle());
        if (data) return json(req, data.payload);
        return json(req, await computeTable());
      }
      case "series": {
        const symbol = q("symbol") ?? "";
        if (!symbol) return json(req, { error: "symbol required" }, 400);
        try { return json(req, await series(symbol, q("range") ?? "12M")); } catch (e) {
          // a symbol neither the Monitor nor Yahoo knows is the caller's mistake, not a server fault
          if (!(await isInstrument(symbol)) && noSuchChart(e)) return json(req, { error: "unknown symbol" }, 404);
          throw e;
        }
      }
      case "curve": return json(req, await curve(q("country") ?? "US", q("ago")));
      case "curves": {
        const { data } = await dbRead(db.rpc("fn_curve_latest"));
        return json(req, { rows: ((data ?? []) as Array<{ country: string; d: string; n: number }>).map((r) => ({ country: r.country, label: CURVE_LABELS[r.country] ?? r.country, latest: r.d, tenors: r.n })) });
      }
      case "calendar": return json(req, await calendar());
      case "news": return json(req, await news(q("category"), Number(q("n") ?? 120)));
      case "notes": {
        const { data } = await dbRead(db.from("notes").select("id,d,title,generated_at,kind").lte("d", new Date().toISOString().slice(0, 10)).order("d", { ascending: false }).limit(Math.min(1000, Math.max(1, Number(q("n") ?? 30)))));
        return json(req, { rows: (data ?? []).map((r) => ({ id: r.id, d: r.d, title: r.title, generatedAt: r.generated_at, kind: r.kind ?? "daily" })) });
      }
      case "note": {
        const want = q("d");
        const { data } = await dbRead((want ? db.from("notes").select("id,d,title,generated_at,model,sections,sources,pack,kind").eq("d", want) : db.from("notes").select("id,d,title,generated_at,model,sections,sources,pack,kind").lte("d", new Date().toISOString().slice(0, 10))).order("d", { ascending: false }).limit(1).maybeSingle());
        return json(req, { note: data ? { id: data.id, d: data.d, title: data.title, generatedAt: data.generated_at, model: data.model, sections: data.sections, sources: data.sources, pack: data.pack, kind: data.kind ?? "daily" } : null });
      }
      case "reports": {
        const { data } = await dbRead(db.from("reports").select("id,kind,title,summary,published_at").order("published_at", { ascending: false }).limit(Math.min(1000, Number(q("n") ?? 100))));
        return json(req, { rows: (data ?? []).map((r) => ({ id: r.id, kind: r.kind, title: r.title, summary: r.summary, publishedAt: r.published_at })) });
      }
      case "report": {
        const { data } = await dbRead(db.from("reports").select("*").eq("id", Number(q("id"))).maybeSingle());
        if (!data) return json(req, { error: "not found" }, 404);
        return json(req, { report: { id: data.id, kind: data.kind, title: data.title, summary: data.summary, md: data.md, publishedAt: data.published_at, meta: data.meta ?? null } });
      }
      case "index_stats": return json(req, await indexStats(q("idx") ?? "SP500"));
      case "breadth_history": return json(req, await breadthHistory(q("idx") ?? "SP500", Math.min(1200, Number(q("days") ?? 400))));
      case "jp_shorts": return json(req, await jpShorts(q("idx") ?? "NK225"));
      case "asset": return json(req, await asset(q("symbol") ?? "", q("range") ?? "12M", q("lite") === "1"));
      case "stock": return json(req, await stockPage(q("symbol") ?? "", { holidays: heldHolidays }));
      case "search": return json(req, await search(q("q") ?? ""));
      case "alerts": {
        // newest first by the time shown on the page: when the alert was first raised (`upd` moves whenever a move is re-measured)
        // σ moves from 2.5σ, the line for everyone (sigma.ts; a device may choose 2σ for its own notifications)
        // since L-5 (1 Dec 2026) a stock alert whose session's extreme reached a daily limit carries `lim` (its side and
        // price; _shared/alertlimit.ts), which a page from before ignores; a database from before the columns is read as before
        const read = (cols: string) => db.from("alerts").select(cols).or(LISTED_ALERTS).order("at", { ascending: false }).order("id", { ascending: false }).limit(Math.min(50, Number(q("n") ?? 20)));
        const COLS = "id,at,upd,d,symbol,name,kind,pct,price,market,msg,url,sigma,note";
        // (a database it is read from without them only where it says a column is missing, 42703 or PGRST204: any other
        // failure is the page's error, never an empty list: DB-R1, 11 Dec 2026)
        let { data, error } = await read(`${COLS},lim,lim_price`);
        if (error && missingColumn(error)) ({ data, error } = await read(COLS));
        if (error) throw new DbFailure(error);
        // deno-lint-ignore no-explicit-any
        return json(req, { rows: ((data ?? []) as any[]).map((a) => ({ id: a.id, at: a.at, upd: a.upd, d: a.d, symbol: a.symbol, name: a.name, kind: a.kind, pct: a.pct, price: a.price, market: a.market, msg: a.msg, url: a.url ?? null, sigma: a.sigma ?? null, note: a.note ?? null, ...((a.lim === "up" || a.lim === "down") && a.lim_price != null ? { lim: { side: a.lim, price: a.lim_price } } : {}) })) });
      }
      case "policy_history": {
        // (a failed read of either is the fixed words, never the database's own: DB-R1, 11 Dec 2026)
        const { data } = await dbRead(db.rpc("fn_policy_steps"));
        const { data: src } = await dbRead(db.from("policy_history").select("bank,source").order("d", { ascending: false }).limit(2000));
        const sources: Record<string, string> = {};
        for (const r of (src ?? []) as Array<{ bank: string; source: string }>) if (!sources[r.bank]) sources[r.bank] = r.source;
        return json(req, { rows: data ?? [], sources });
      }
      case "policy": {
        const { data } = await dbRead(db.from("policy_rates").select("bank,name,rate_label,rate,as_of,last_change,next_meeting,source_url,source_note,updated_at").order("bank"));
        return json(req, { rows: (data ?? []).map((r) => ({ bank: r.bank, name: r.name, rateLabel: r.rate_label, rate: r.rate, asOf: r.as_of, lastChange: r.last_change, nextMeeting: r.next_meeting, sourceUrl: r.source_url, sourceNote: r.source_note, updatedAt: r.updated_at })) });
      }
      case "earnings": return json(req, await earnings(Math.min(60, Math.max(1, Number(q("days") ?? 21)))));
      // alerts as notifications on this device (_shared/push.ts); the key is null until the server has one
      case "push_key": return json(req, { key: Deno.env.get("VAPID_PUBLIC_KEY") ?? null });
      case "push_state": case "push_sub": case "push_unsub": case "push_test": {
        if (req.method !== "POST") return json(req, { error: "POST required" }, 405);
        const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
        if (action === "push_state") return json(req, await pushState(user.id, b));
        if (action === "push_unsub") return json(req, await pushUnsubscribe(user.id, b));
        const r = action === "push_sub" ? await pushSubscribe(user.id, b, req.headers.get("user-agent")) : await pushTest(user.id, b, new Date());
        return json(req, r.body, r.status);
      }
      case "watch_syms": return json(req, { symbols: (await watchSymbols(user.id)).map((w) => w.symbol) });
      case "watch_list": return json(req, await watchList(user.id));
      case "watch_feed": return json(req, await watchFeed(user.id));
      case "watch_set": {
        if (req.method !== "POST") return json(req, { error: "POST required" }, 405);
        const b = (await req.json().catch(() => ({}))) as { symbol?: string; on?: boolean; name?: string };
        const symbol = String(b.symbol ?? "").trim().slice(0, 24);
        if (!/^[A-Za-z0-9^.=&-]{1,24}$/.test(symbol)) return json(req, { error: "bad symbol" }, 400);
        if (b.on === false) await dbWrite(db.from("watchlists").delete().eq("user_id", user.id).eq("symbol", symbol));
        else {
          const { count } = await dbRead(db.from("watchlists").select("*", { count: "exact", head: true }).eq("user_id", user.id));
          if ((count ?? 0) >= 200) return json(req, { error: "A watchlist holds up to 200 names" }, 400);
          await dbWrite(db.from("watchlists").upsert({ user_id: user.id, symbol, name: b.name ? String(b.name).slice(0, 120) : null }, { onConflict: "user_id,symbol" }));
        }
        const { data } = await dbRead(db.from("watchlists").select("symbol").eq("user_id", user.id));
        return json(req, { symbols: (data ?? []).map((r) => r.symbol) });
      }
      case "instruments": {
        const { data } = await dbRead(db.from("instruments").select("*").eq("active", true).order("ord"));
        return json(req, { rows: data ?? [] });
      }
      default: return json(req, { error: "unknown action" }, 400);
    }
  } catch (e) {
    // a read of the database that failed (DB-R1, 11 Dec 2026): fixed words, never the database's own, and never an
    // empty list or an empty answer in its place (_shared/paging.ts dbRead), so the page keeps what it shows and its kept
    // copy, as for any answer that fails (web/src/lib/useApi.ts); a write that failed (DB-W1, 20 Dec 2026: dbWrite) has
    // its own fixed words
    if (e instanceof DbFailure) return json(req, { error: e.write ? DB_UNWRITTEN : DB_UNREAD }, 500);
    // ERR-1: words a route means the page to read (PageError) as they are; any other failure in fixed words, its own
    // never (a failed request's words can carry its address and, for Yahoo's quote, the crumb). Nothing here logs (RT-10):
    // a Yahoo read's cause was logged where it failed (_shared/fault.ts sourceFailed), and a fault of the server's own logs
    // its kind and place, not its message (faultLogged)
    if (e instanceof PageError) return json(req, { error: e.words }, e.status);
    if (e instanceof SourceFailure) return json(req, { error: SOURCE_UNREAD }, 502);
    faultLogged(action, e);
    return json(req, { error: SERVER_FAULT }, 500);
  }
});

// ---------- the paper portfolio: what the server holds besides the books ----------
/** The holidays the Monitor holds (Tokyo's and New York's), for "in force from the next session"; the Monitor's own
 *  USD/JPY close at 17:00 New York, for a yen book's dollar equivalent. The overnight rates (EFFR, TONA) are not
 *  stored yet: they come with the daily NAV (P-3), and until then the form says the cash rate is not read. */
async function paperFacts(): Promise<PfFacts> {
  const [holidays, { data: fx }] = await Promise.all([
    heldHolidays(),
    db.from("prices_daily").select("d,close").eq("symbol", "USDJPY=X").order("d", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return { rates: { USD: null, JPY: null }, usdjpy: fx && Number(fx.close) > 0 ? { rate: Number(fx.close), d: fx.d as string, source: "Yahoo Finance, unofficial" } : null, holidays };
}
/** Tokyo's and New York's holiday rows as the paper book reads them: its ticket's average daily volume, and since A7
 *  (8 Dec 2026) the stock page's KEY DATA, which works the same figure by the same rule (_shared/stockstats.ts
 *  keyVolume), so both read the same rows. */
async function heldHolidays(): Promise<PfFacts["holidays"]> {
  // (150 days back since P-2.4a: a name's average daily volume counts the 60 sessions before a session, some 90 days)
  const since = new Date(Date.now() - 150 * 86400e3).toISOString().slice(0, 10);
  const { data: cal, error: calError } = await db.from("sessions_cal").select("market,d").in("market", ["TSE", "NYSE"]).gte("d", since);
  const days = (m: string) => ((cal ?? []) as Array<{ market: string; d: string }>).filter((r) => r.market === m).map((r) => r.d);
  // how far the holiday rows reach (the sources' own "through"): a change dated past it, or with no rows read, is
  // refused, never dated as if no market were shut (EN-15)
  const through = calError ? null : [HOLIDAY_SOURCES.TSE?.through, HOLIDAY_SOURCES.NYSE?.through].filter((x): x is string => !!x).sort()[0] ?? null;
  // and New York's early closes as the session table holds them, for how old a ticket's print may be (P-2.1)
  return { TSE: days("TSE"), NYSE: days("NYSE"), through, since: since < HOLIDAYS_FROM ? HOLIDAYS_FROM : since, early: { NYSE: EARLY_CLOSES.NYSE ?? {} } };
}
/** The first day `sessions_cal` holds Tokyo's and New York's holidays for (2026 and 2027: _shared/sessions.ts). */
const HOLIDAYS_FROM = "2026-01-01";
/** A name's daily bars for the ticket and for an order's acceptance (P-2.4a): Yahoo Finance's chart, read by this
 *  function in the same way for every name, with the bars stored for a name an order was accepted in; stored once an
 *  order in the name is accepted (_shared/pfbars.ts). */
const paperBars = barsReader(sqlBars((fn, args) => db.rpc(fn, args)));
// a session's one average for each account, stored at the account's first read made in the session that holds its own
// daily bar (P-2.5 F2; PM A's A9): the account's own row (supabase/migrations/20261130000003_pf_session_facts.sql)
const paperSessions = sqlFacts((fn, args) => db.rpc(fn, args));
/** The order ticket's prints (P-2.1): Yahoo Finance's quote, the one a stock's page shows, in one request per ticket
 *  read; the print's own time (regularMarketTime). Asked only by the ticket's read and, since P-2.2, by an order's
 *  acceptance, which sizes on the print it reads then; for an account the routes admit. */
async function ticketQuotes(symbols: string[]): Promise<Record<string, TicketQuote | null>> {
  const got = await quotes(symbols);
  return Object.fromEntries(symbols.map((s) => {
    const r = got[s];
    return [s, r ? { symbol: s, name: r.name, price: r.price, at: r.time != null ? new Date(r.time * 1000).toISOString() : null, currency: r.currency, exchange: r.exchange, quoteType: r.quoteType, source: "Yahoo Finance, unofficial", high: r.high, low: r.low, prevClose: r.prevClose } : null];
  }));
}
/** The ticket's print at its daily limit (L-6): the stock page's rule (the asset route's, below) for the ticket's own
 *  quote, on the row the lists read and the TSE's holidays; a name not placed in the Nikkei 225 or TOPIX, a database
 *  from before the chip's columns, or a read that fails gives none, and the ticket then shows the print as before. */
async function ticketLimit(symbol: string, q: TicketQuote): Promise<PrintLim | null> {
  try {
    const [lf, { data: con }] = await Promise.all([limitFactsFor(symbol), db.from("constituents").select("idx").eq("symbol", symbol).limit(5)]);
    if (!lf) return null;
    const placed = new Set((con ?? []).some((c: { idx: string }) => LIMIT_LISTS.includes(c.idx)) ? [symbol] : []);
    return limOf(rowLimitState(lf.stat, symbol, ticketPrint(q), { members: placed, holidays: lf.holidays, now: new Date() }));
  } catch { return null; }
}

// ---------- sign-in ----------
// ---------- publishing (research desk) ----------
async function reportPut(req: Request): Promise<Response> {
  if (req.method !== "POST") return json(req, { error: "POST required" }, 405);
  const secret = Deno.env.get("REPORT_SECRET") ?? "";
  const given = req.headers.get("x-report-secret") ?? "";
  if (!secret || !given || !timingSafeEqual(secret, given)) return json(req, { error: "forbidden" }, 403);
  const b = (await req.json().catch(() => ({}))) as { kind?: string; title?: string; summary?: string; md?: string; meta?: unknown; published_at?: string };
  if (!b.kind || !b.title || !b.md) return json(req, { error: "bad kind" }, 400);
  const { data, error } = await db.from("reports").insert({ kind: b.kind, title: b.title, summary: b.summary ?? null, md: b.md, meta: b.meta ?? null, published_at: b.published_at ?? new Date().toISOString() }).select("id").single();
  if (error) return json(req, { error: error.message }, 500);
  return json(req, { ok: true, id: data.id });
}

// ---------- health ----------
async function health() {
  const now = Date.now();
  const [{ data: tick }, { data: daily }, { data: sources }, { data: cal }, unverifiedRes, { data: inst }, { data: prints }, { data: notes }] = await Promise.all([
    dbRead(db.from("job_runs").select("at,ok,detail").eq("job", "tick").order("at", { ascending: false }).limit(1).maybeSingle()),
    dbRead(db.from("job_runs").select("at,ok,detail,job").like("job", "daily:%").order("at", { ascending: false }).limit(1).maybeSingle()),
    dbRead(db.from("source_status").select("*")),
    dbRead(db.from("sessions_cal").select("market,d").gte("d", new Date(now - 2 * 86400e3).toISOString().slice(0, 10))),
    dbRead(db.from("sessions_cal").select("market", { count: "exact", head: true }).eq("verified", false)),
    dbRead(db.from("instruments").select("symbol,market").eq("active", true)),
    dbRead(db.from("quotes_latest").select("symbol,market_time")),
    dbRead(db.from("snapshots").select("key,payload").in("key", ["relay", "feed_own"])),
  ]);
  // the second path (_shared/relay.ts): is the relay on GitHub the one writing prices right now?
  const noteOf = <T>(k: string): T | null => (((notes ?? []) as Array<{ key: string; payload: unknown }>).find((r) => r.key === k)?.payload as T | undefined) ?? null;
  const relayNote = noteOf<RelayNote>("relay"), own = noteOf<Reading>("feed_own");
  const relay = relayNote && beatFresh(relayNote.at, now) ? { since: relayNote.since, ownLateMin: own && now - Date.parse(own.at) < 5 * 60000 ? own.lateMin : null } : null;
  const unverifiedCount = unverifiedRes.count ?? 0;
  const tickAge = tick ? Math.round((now - Date.parse(tick.at)) / 60000) : null;
  const holidays: Record<string, string[]> = {};
  for (const r of (cal ?? []) as Array<{ market: string; d: string }>) (holidays[r.market] ??= []).push(r.d);
  const tickOk = !!tick && tick.ok && tickAge != null && tickAge <= 3;
  // has the feed itself stopped? (the jobs running on time only shows that the Monitor asked: feedhealth.ts)
  const marketOf = new Map(((inst ?? []) as Array<{ symbol: string; market: string }>).map((r) => [r.symbol, r.market]));
  const closedDays: Holidays = {};
  for (const [m, days] of Object.entries(holidays)) closedDays[m] = new Set(days);
  const feed = feedState(((prints ?? []) as Array<{ symbol: string; market_time: string }>).filter((r) => marketOf.has(r.symbol)).map((r) => ({ symbol: r.symbol, market: marketOf.get(r.symbol)!, marketTime: r.market_time })), now, closedDays);
  return {
    ok: true,
    at: new Date(now).toISOString(),
    // (the jobs' own words, with any address and crumb taken out: ERR-1)
    tick: { lastAt: tick?.at ?? null, ageMin: tickAge, ok: tickOk, note: tick ? (tick.ok ? noAddress(tick.detail) : `last run failed: ${noAddress(tick.detail)}`) : "no tick yet" },
    daily: { lastAt: daily?.at ?? null, ok: !!daily && daily.ok, note: daily ? `${daily.job}: ${noAddress(daily.detail)}` : "no daily run yet" },
    feed,
    relay,
    // a source that has neither succeeded nor failed for a week is no longer called (a feed that was dropped): not listed;
    // its last error as the jobs wrote it, with any address and crumb taken out (ERR-1)
    sources: (sources ?? []).filter((s) => Math.max(Date.parse(s.last_ok ?? "") || 0, Date.parse(s.last_error_at ?? "") || 0) > now - 7 * 86400e3).map((s) => ({ name: s.name, lastOk: s.last_ok, lastError: noAddress(s.last_error) })),
    holidays,
    holidaysVerified: unverifiedCount === 0,
  };
}

// ---------- series ----------
// Frequencies (Shota): 1D one-minute bars of the latest session, 1W / 1M hourly bars, 3M and longer daily closes.
let instCache: { at: number; set: Set<string> } | null = null;
async function isInstrument(symbol: string): Promise<boolean> {
  if (!instCache || Date.now() - instCache.at > 10 * 60e3) { const { data } = await dbRead(db.from("instruments").select("symbol")); instCache = { at: Date.now(), set: new Set((data ?? []).map((r) => r.symbol as string)) }; }
  return instCache.set.has(symbol);
}
async function series(symbol: string, range: string) {
  if (!symbol) throw new PageError(400, "symbol required");
  if (!(await isInstrument(symbol))) return pageSeries(symbol, range);
  return seriesDb(symbol, range);
}
async function seriesDb(symbol: string, range: string) {
  // Each range returns more history than it shows, so the page can pan back: 1D sends the three days kept in
  // bars_intraday (the page shows the latest session), 1W a month of hourly bars, 1M two months.
  if (range === "1D") {
    const since = new Date(Date.now() - 3 * 86400e3).toISOString();
    const rows = await selectAll<{ t: string; close: number }>(() => db.from("bars_intraday").select("t,close").eq("symbol", symbol).gte("t", since).order("t"));
    return { symbol, res: "1m", points: rows.map((r) => ({ t: Date.parse(r.t) / 1000, v: r.close })), asOf: rows.length ? rows[rows.length - 1].t : null };
  }
  if (range === "1W") {   // 15-minute bars (Shota: as dense as the 1D chart); hourly bars while the 15-minute table is still filling
    const since15 = new Date(Date.now() - 14 * 86400e3).toISOString();
    const q15 = await selectAll<{ t: string; close: number }>(() => db.from("bars_15m").select("t,close").eq("symbol", symbol).gte("t", since15).order("t"));
    if (q15.length > 20) return { symbol, res: "15m", points: q15.map((r) => ({ t: Date.parse(r.t) / 1000, v: r.close })), asOf: q15[q15.length - 1].t };
  }
  if (range === "1W" || range === "1M") {
    const since = new Date(Date.now() - (range === "1W" ? 31 : 62) * 86400e3).toISOString();
    const rows = await selectAll<{ t: string; close: number }>(() => db.from("bars_hourly").select("t,close").eq("symbol", symbol).gte("t", since).order("t"));
    return { symbol, res: "1h", points: rows.map((r) => ({ t: Date.parse(r.t) / 1000, v: r.close })), asOf: rows.length ? rows[rows.length - 1].t : null };
  }
  const days = RANGES[range] ?? RANGES["12M"];
  const from = new Date(Date.now() - historyDays(days) * 86400e3).toISOString().slice(0, 10);   // one extra window of history to pan into (not for 5Y and 10Y)
  const rows = await selectAll<{ d: string; close: number }>(() => db.from("prices_daily").select("d,close").eq("symbol", symbol).gte("d", from).order("d"));
  return { symbol, res: "1d", shownFrom: new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10), points: rows.map((r) => ({ t: Date.parse(r.d + "T00:00:00Z") / 1000, v: r.close })), asOf: rows.length ? rows[rows.length - 1].d : null };
}

// ---------- curve ----------
async function curve(country: string, ago: string | null) {
  const { data: latest } = await dbRead(db.from("curves").select("d").eq("country", country).order("d", { ascending: false }).limit(1).maybeSingle());
  if (!latest) return { country, current: null, ghost: null };
  const pick = async (d: string) => {
    const { data } = await dbRead(db.from("curves").select("tenor,years,yield,source,d").eq("country", country).eq("d", d).order("years"));
    return data?.length ? { date: d, points: data.map((r) => ({ tenor: r.tenor, years: r.years, yield: r.yield })), source: data[0].source } : null;
  };
  const current = await pick(latest.d);
  let ghost = null;
  const back = ago ? RANGES[ago] : null;
  if (back) {
    const target = new Date(Date.parse(latest.d) - back * 86400e3).toISOString().slice(0, 10);
    const { data: gd } = await dbRead(db.from("curves").select("d").eq("country", country).lte("d", target).order("d", { ascending: false }).limit(1).maybeSingle());
    if (gd) ghost = await pick(gd.d);
  }
  return { country, current, ghost };
}

// ---------- index statistics (EQUITIES pages) ----------
interface StatRow { symbol: string; name: string; sector: string | null; weight: number | null; d: string; close: number; prev: number | null; pct1d: number | null; pct1w: number | null; pct1m: number | null; pct3m: number | null; pct12m: number | null; dma50: number | null; dma200: number | null; hi52: number | null; lo52: number | null; mcap: number | null; volume: number | null; adv3m: number | null; turnover: number | null; adv_turnover: number | null; quote_at: string | null; pct6m: number | null; pct36m: number | null; industry: string | null; mf_up: number | null; mf_down: number | null; mf_net: number | null; mf_d: string | null; mf_at: string | null }
/** The exchange whose calendar dates a list's sessions. */
const LIST_TZ: Record<string, string> = { SP500: "America/New_York", NDX: "America/New_York", NK225: "Asia/Tokyo", TOPIX: "Asia/Tokyo", KOSPI200: "Asia/Seoul", HSI: "Asia/Hong_Kong", SSE180: "Asia/Shanghai", TWSE: "Asia/Taipei" };
async function indexStats(idx: string) {
  const COLS = "symbol,name,sector,industry,weight,d,close,prev,pct1d,pct1w,pct1m,pct3m,pct6m,pct12m,pct36m,dma50,dma200,hi52,lo52,mcap,volume,adv3m,turnover,adv_turnover,quote_at,mf_up,mf_down,mf_net,mf_d,mf_at";
  // the quote's own price is kept since migration 20261119000001, the limit chip's columns since 20261124000001, and
  // each member's σ since 20261210000001 (IDX-2σa: sd63, n63, from63, to63 and the same four with x, under
  // fn_table_stats' names, sent on every row as new fields that a page of before does not read); a database from before
  // any of them has no such columns, and then the tab reads from what it has as it always did (sets 1 to 3)
  // `members` (IDX-1a-1): the list's own count and date from `constituents` (_shared/members.ts), read beside the
  // statistics; a new field, which a page of before does not read
  const LIM = COLS + ",q_price,q_prev,q_time," + LIMIT_COLS.join(",");
  const [{ rows: booked, set }, members] = await Promise.all([selectCols<StatRow & LimitStat>((cols) => db.from("constituent_stats").select(cols).eq("idx", idx).order("symbol"), [LIM + "," + MEMBER_SIGMA_COLS.join(","), LIM, COLS + ",q_price,q_prev,q_time", COLS]), membersOf(db, idx)]);
  if (!booked.length) return { idx, asOf: null, live: null, rows: [], breadth: null, sectors: [], movers: { top: [], bottom: [] }, shorts: null, members };
  const asOf = booked.map((r) => r.d).sort().pop() ?? null;
  // while the market is open: today's prices and today's moves (intraday.ts)
  const tz = LIST_TZ[idx] ?? "UTC";
  const { rows: today, live } = liveRows(booked, (iso) => localDate(tz, Date.parse(iso) / 1000));
  // the limit chip (L-2): a Tokyo list's row carries `lim` only while the print it shows (its quote, where liveRows put it
  // at its quote, else its booked close) is at its daily limit (_shared/rules/limitrow.ts); the chip's own columns are
  // not sent. A page of before reads no such field.
  const hol = set <= 1 && LIMIT_LISTS.includes(idx) ? await tseHolidays().catch(() => null) : null;   // sets 0 and 1 hold the chip's columns
  const lc: LimitCtx | null = hol ? { members: new Set(booked.map((r) => r.symbol)), holidays: hol, now: new Date() } : null;
  // each member's 1D in σ (IDX-2σb, slice 9; _shared/sigma.ts memberDay): z1d, zN, zFrom and zTo, the market table's
  // names, worked out here by MARKETS' rule from the row's own windows (a row at its quote against sd63, at its booked
  // close against sd63x), and only where the σ columns were read (set 0): on a database from before 20261210000001 the
  // rows are as before and the page draws no column (rule S). New fields, which a page of before does not read.
  const sig = set === 0;
  const rows = today.map((r, i) => { const st = lc ? rowLimitState(booked[i], r.symbol, r !== booked[i] ? quotePrint(booked[i]) : closePrint(booked[i]), lc) : null; return withMemberDay(withLim(withoutLimitCols(r), st), r !== booked[i], sig); });
  const n = rows.length;
  const cnt = (f: (r: StatRow) => boolean) => rows.filter(f).length;
  const breadth = {
    n, adv: cnt((r) => (r.pct1d ?? 0) > 0), dec: cnt((r) => (r.pct1d ?? 0) < 0),
    above50: cnt((r) => r.dma50 != null && r.close > r.dma50), above200: cnt((r) => r.dma200 != null && r.close > r.dma200),
    newHi: cnt((r) => r.hi52 != null && r.close >= r.hi52 * 0.999), newLo: cnt((r) => r.lo52 != null && r.close <= r.lo52 * 1.001),
    over2: cnt((r) => (r.pct1d ?? 0) >= 2), under2: cnt((r) => (r.pct1d ?? 0) <= -2),
  };
  // SECTOR PERFORMANCE and FLOW BY SECTOR, one rule with the page (_shared/rules/company.ts sectorsOf, C1-FIX, 11 Dec
  // 2026): a company with two share lines in a list counts once in Wt %, Mkt cap % and the sector moves; Nikkei's
  // published weights add line by line; a list with no such company gets what this sent before, field for field
  const sectors = sectorsOf(idx, rows);
  const quoteAt = rows.map((r) => r.quote_at).filter(Boolean).sort().pop() ?? null;
  const mfAt = rows.map((r) => r.mf_at).filter(Boolean).sort().pop() ?? null, mfD = rows.map((r) => r.mf_d).filter(Boolean).sort().pop() ?? null;
  const sorted = [...rows].filter((r) => r.pct1d != null).sort((a, b) => b.pct1d! - a.pct1d!);
  // short-volume ratio (US indices): latest day per symbol
  let shorts: { d: string; avgRatio: number; top: Array<{ symbol: string; name: string; ratio: number }>; history: Array<{ d: string; v: number | null }> } | null = null;
  if (idx === "SP500" || idx === "NDX") {
    const { data: lastD } = await dbRead(db.from("short_volume").select("d").order("d", { ascending: false }).limit(1).maybeSingle());
    if (lastD) {
      // by symbol, the day's key, a unique order, so wherever a page of 1,000 ends each row still comes back once (TIE-1,
      // 9 Dec 2026; until then in no order)
      const sv = await selectAll<{ symbol: string; ratio: number }>(() => db.from("short_volume").select("symbol,ratio").eq("d", lastD.d).order("symbol"));
      const byS = new Map(sv.map((x) => [x.symbol, x.ratio]));
      const inIdx = rows.filter((r) => byS.has(r.symbol)).map((r) => ({ symbol: r.symbol, name: r.name, ratio: byS.get(r.symbol)! }));
      const { data: hist } = await dbRead(db.from("short_agg").select("d,value,n").eq("idx", idx).eq("metric", "finra_avg_ratio").gte("d", new Date(Date.now() - 400 * 86400e3).toISOString().slice(0, 10)).order("d").limit(1000));
      if (inIdx.length) shorts = { d: lastD.d, avgRatio: inIdx.reduce((a, x) => a + x.ratio, 0) / inIdx.length, top: [...inIdx].sort((a, b) => b.ratio - a.ratio).slice(0, 15), history: (hist ?? []).map((h) => ({ d: h.d, v: h.value })) };
      for (const r of rows as Array<StatRow & { shortRatio?: number | null }>) r.shortRatio = byS.get(r.symbol) ?? null;
    }
  }
  // JPX short positions (Japan): latest reported position per holder within 60 days, summed per code
  if (idx === "NK225" || idx === "TOPIX") {
    const { data: jp } = await dbRead(db.rpc("fn_jp_short_latest", { p_since: new Date(Date.now() - 60 * 86400e3).toISOString().slice(0, 10) }));
    const byCode = new Map(((jp ?? []) as Array<{ code: string; total_ratio: number; holders: number; latest: string }>).map((x) => [x.code, x]));
    for (const r of rows as Array<StatRow & { shortRatio?: number | null; shortHolders?: number | null }>) { const x = byCode.get(r.symbol.replace(/\.T$/, "")); r.shortRatio = x ? x.total_ratio : null; r.shortHolders = x ? x.holders : null; }
  }
  return { idx, asOf, live, quoteAt, mfAt, mfD, breadth, sectors, movers: { top: sorted.slice(0, 15), bottom: sorted.slice(-15).reverse() }, shorts, rows, members };
}
async function breadthHistory(idx: string, days: number) {
  const from = new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);
  const rows = await selectAll<{ d: string; n: number; adv: number; dec: number; above50: number; above200: number; new_hi: number; new_lo: number }>(() => db.from("breadth_history").select("d,n,adv,dec,above50,above200,new_hi,new_lo").eq("idx", idx).gte("d", from).order("d"));
  return { idx, rows };
}

// ---------- calendar & news ----------
async function calendar() {
  const from = new Date(Date.now() - 5 * 86400e3).toISOString(), to = new Date(Date.now() + 8 * 86400e3).toISOString();   // the week so far (for the record) and the week ahead
  const { data } = await dbRead(db.from("econ_events").select("id,at,country,currency,title,impact,forecast,previous,actual,better,kind,source").gte("at", from).lte("at", to).order("at").limit(1500));
  return { rows: data ?? [] };
}
async function news(category: string | null, n: number) {
  let qb = db.from("news_items").select("id,published_at,source,title,url,category,tickers").order("published_at", { ascending: false }).limit(Math.min(300, Math.max(1, n || 120)));
  if (category) qb = qb.eq("category", category);
  const { data } = await dbRead(qb);
  const names = await tickerNames();
  return { rows: (data ?? []).map((r) => ({ id: r.id, publishedAt: r.published_at, source: r.source, title: r.title, url: r.url, category: r.category, tickers: named(r.tickers, names) })) };
}
/** Symbol -> the short company name shown on a headline's chips. */
async function tickerNames(): Promise<Map<string, string>> {
  const u = await loadUniverse().catch(() => null);   // (names are optional: a headline's chip then shows its symbol)
  return new Map((u?.companies ?? []).map((c) => [c.symbol, c.short]));
}
const named = (tickers: string[] | null, names: Map<string, string>) => (tickers ?? []).map((s) => ({ s, n: names.get(s) ?? s }));

// ---------- Japan short selling (JPX) ----------
async function jpShorts(idx: string) {
  const since = new Date(Date.now() - 400 * 86400e3).toISOString().slice(0, 10);   // twelve months of daily history (Shota)
  const [{ data: market }, { data: sectorsAll }, { data: margin }, { data: latest }] = await Promise.all([
    dbRead(db.from("jp_short_ratio").select("d,actual,short_restricted,short_free,total").eq("scope", "market").gte("d", since).order("d").limit(1000)),
    dbRead(db.from("jp_short_ratio").select("d,name,actual,short_restricted,short_free,total").eq("scope", "sector").order("d", { ascending: false }).limit(40)),
    dbRead(db.from("jp_short_ratio").select("d,actual,short_restricted,short_free,total").eq("scope", "margin").order("d", { ascending: false }).limit(8)),
    dbRead(db.rpc("fn_jp_short_latest", { p_since: new Date(Date.now() - 60 * 86400e3).toISOString().slice(0, 10) })),
  ]);
  const ratio = (r: { short_restricted: number | null; short_free: number | null; total: number | null }) => (r.total ? ((r.short_restricted ?? 0) + (r.short_free ?? 0)) / r.total * 100 : null);
  const mk = (market ?? []).map((r) => ({ d: r.d, ratio: ratio(r), restricted: r.total ? (r.short_restricted ?? 0) / r.total * 100 : null, total: r.total }));
  const secD = sectorsAll?.[0]?.d ?? null;
  const sectors = (sectorsAll ?? []).filter((r) => r.d === secD).map((r) => ({ sector: r.name, ratio: ratio(r), total: r.total })).sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0));
  const cons = await selectAll<{ symbol: string; name: string; name_en: string | null; sector: string | null }>(() => db.from("constituents").select("symbol,name,name_en,sector").eq("idx", idx).order("symbol"));
  const inIdx = new Map(cons.map((c) => [c.symbol.replace(/\.T$/, ""), { ...c, name: c.name_en ?? c.name }]));
  const pos = ((latest ?? []) as Array<{ code: string; name: string; holders: number; total_ratio: number; latest: string }>).filter((x) => inIdx.has(x.code)).map((x) => ({ symbol: x.code + ".T", name: inIdx.get(x.code)!.name, sector: inIdx.get(x.code)!.sector, holders: x.holders, ratio: x.total_ratio, d: x.latest })).sort((a, b) => b.ratio - a.ratio);
  const mg = (margin ?? []).map((r) => ({ d: r.d, sellShares: r.actual, sellValue: r.short_restricted, buyShares: r.short_free, buyValue: r.total }));
  const { data: agg } = await dbRead(db.from("short_agg").select("d,metric,value,n").eq("idx", idx).in("metric", ["jpx_positions_avg", "jpx_positions_names"]).gte("d", new Date(Date.now() - 400 * 86400e3).toISOString().slice(0, 10)).order("d").limit(1000));
  const posHist = (agg ?? []).filter((a) => a.metric === "jpx_positions_avg").map((a) => ({ d: a.d, v: a.value }));
  const namesHist = (agg ?? []).filter((a) => a.metric === "jpx_positions_names").map((a) => ({ d: a.d, v: a.value }));
  return { idx, market: mk, sectorsAsOf: secD, sectors, positions: { asOf: pos.map((p) => p.d).sort().pop() ?? null, names: pos.length, covered: inIdx.size, top: pos.slice(0, 20), avgRatio: pos.length ? pos.reduce((a, p) => a + p.ratio, 0) / pos.length : null, history: posHist, namesHistory: namesHist }, margin: mg };
}

// ---------- single asset ----------
async function asset(symbol: string, range: string, lite: boolean) {
  if (!symbol) throw new PageError(400, "symbol required");
  const q = await quoteFor(symbol);
  const home = homeIndex(symbol);
  const { data: con } = await dbRead(db.from("constituents").select("idx,sector,gics_industry,gics_source").eq("symbol", symbol).neq("idx", "TWSE").limit(5));   // TWSE's list on no screen until IDX-10 (IDX-4a-1)
  const member = (con ?? []).find((c) => c.sector) ?? (con ?? [])[0] ?? null;
  const idxSeries = (await series(home.symbol, "12M")).points;
  const [rel, statements, ser, lf] = await Promise.all([
    relativeLine(symbol, idxSeries).catch(() => []),
    q.quoteType === "EQUITY" ? statementsFor(symbol, q.currency) : Promise.resolve(null),
    lite ? Promise.resolve(null) : series(symbol, range),
    /\.T$/.test(symbol) ? limitFactsFor(symbol) : Promise.resolve(null),
  ]);
  // the limit chip (slice L-4): the hover card's own quote at its daily limit, by the stock page's rule on the row the
  // lists read (_shared/stock.ts); a name not placed, or a database from before the chip's columns, gets no `lim`, and
  // a page of before reads none
  const placed = new Set((con ?? []).some((c: { idx: string }) => LIMIT_LISTS.includes(c.idx)) ? [symbol] : []);
  const lim = lf ? limOf(rowLimitState(lf.stat, symbol, pagePrint(q), { members: placed, holidays: lf.holidays, now: new Date() })) : null;
  // short data: FINRA short-volume share (US) or JPX positions (Japan)
  let short: Record<string, unknown> | null = null;
  if (/^[A-Z.-]+$/.test(symbol)) {
    const { data } = await dbRead(db.from("short_volume").select("d,short_vol,total_vol,ratio").eq("symbol", symbol).order("d", { ascending: false }).limit(20));
    if (data?.length) short = { kind: "finra", d: data[0].d, ratio: data[0].ratio, shortVol: data[0].short_vol, totalVol: data[0].total_vol, history: data.map((r) => ({ d: r.d, ratio: r.ratio })).reverse() };
  } else if (/\.T$/.test(symbol)) {
    const code = symbol.replace(/\.T$/, "");
    const { data } = await dbRead(db.from("jp_short_positions").select("d,holder,ratio,shares").eq("code", code).gte("d", new Date(Date.now() - 60 * 86400e3).toISOString().slice(0, 10)).order("d", { ascending: false }).limit(200));
    if (data?.length) {
      const seen = new Map<string, { holder: string; ratio: number; d: string }>();
      for (const r of data) if (!seen.has(r.holder)) seen.set(r.holder, { holder: r.holder, ratio: r.ratio, d: r.d });
      const live = [...seen.values()].filter((x) => x.ratio >= 0.005).sort((a, b) => b.ratio - a.ratio);
      short = { kind: "jpx", d: data[0].d, ratio: live.reduce((a, x) => a + x.ratio, 0), holders: live };
    }
  }
  const pct = q.price != null && q.prevClose ? (q.price / q.prevClose - 1) * 100 : null;
  return { symbol, name: q.name ?? symbol, exchange: q.exchange, currency: q.currency, quoteType: q.quoteType, sector: member?.sector ?? null, industry: member?.gics_industry ?? null, sectorSource: member?.gics_source ?? null, indices: (con ?? []).map((c) => c.idx), price: q.price, prevClose: q.prevClose, pct, mcap: q.marketCap, volume: q.volume, adv3m: q.adv3m, adv10d: q.adv10d, asOf: q.time ? new Date(q.time * 1000).toISOString() : null, home, rel, statements, short, series: ser, ...(lim ? { lim } : {}) };
}

// ---------- search: table instruments, constituents, then Yahoo ----------
async function search(qs: string) {
  const term = qs.trim();
  if (term.length < 1) return { rows: [] };
  const like = "%" + term.replace(/[%_]/g, "") + "%";
  // every list's rows but TWSE's, which no screen shows until IDX-10 (IDX-4a-1)
  const [{ data: inst }, { data: cons }] = await Promise.all([
    db.from("instruments").select("symbol,name,cls").or("symbol.ilike." + like + ",name.ilike." + like).limit(8),
    db.from("constituents").select("symbol,name,name_en,sector,idx").neq("idx", "TWSE").or("symbol.ilike." + like + ",name.ilike." + like + ",name_en.ilike." + like).limit(12),
  ]);
  const rows: Array<{ symbol: string; name: string; kind: string; note: string }> = [];
  const seen = new Set<string>();
  for (const r of inst ?? []) if (!seen.has(r.symbol)) { seen.add(r.symbol); rows.push({ symbol: r.symbol, name: r.name, kind: String(r.cls), note: "Monitor instrument" }); }
  for (const r of cons ?? []) if (!seen.has(r.symbol)) { seen.add(r.symbol); rows.push({ symbol: r.symbol, name: r.name_en ?? r.name, kind: "Equity", note: r.idx + (r.sector ? " · " + r.sector : "") }); }
  try {
    const t = await fetchText("https://query2.finance.yahoo.com/v1/finance/search?q=" + encodeURIComponent(term) + "&quotesCount=8&newsCount=0&listsCount=0", { headers: { "user-agent": "Mozilla/5.0", accept: "application/json" } }, 15000);
    const j = JSON.parse(t) as { quotes?: Array<{ symbol: string; shortname?: string; longname?: string; exchDisp?: string; typeDisp?: string; sector?: string }> };
    for (const r of j.quotes ?? []) if (r.symbol && !seen.has(r.symbol)) { seen.add(r.symbol); rows.push({ symbol: r.symbol, name: r.longname ?? r.shortname ?? r.symbol, kind: r.typeDisp ?? "", note: [r.exchDisp, r.sector].filter(Boolean).join(" · ") }); }
  } catch (e) {
    // Yahoo's search is best effort beside the Monitor's own names, but a failed one that leaves no name at all is not
    // "no names" (FAIL-1, 22 Dec 2026): the page then says the search could not be made, and Enter and ADD guess nothing
    // (NET-5); until then it answered 200 {rows: []}, and ADD put the text typed on the watchlist as a symbol
    if (!rows.length) sourceFailed("search")(e);
  }
  return { rows: rows.slice(0, 20) };
}

// ---------- earnings calendar ----------
interface EarnRow { idx: string; symbol: string; name: string; sector: string | null; mcap: number | null; earnings_at: string; earnings_est: boolean | null }
/** Index constituents reporting from yesterday to `days` ahead, each once, with its market cap in USD. */
async function earnings(days: number) {
  const from = new Date(Date.now() - 86400e3).toISOString(), to = new Date(Date.now() + days * 86400e3).toISOString();
  // every list's rows but TWSE's, which no screen shows until IDX-10 (IDX-4a-1); by a unique order, the list last, so
  // where a page of 1,000 ends between a name's two rows (the Nikkei 225's and TOPIX's) each still comes back once, not
  // one twice and the other not at all, as they could by date and symbol alone (TIE-1, 9 Dec 2026)
  const rows = await selectAll<EarnRow>(() => db.from("constituent_stats").select("idx,symbol,name,sector,mcap,earnings_at,earnings_est").neq("idx", "TWSE").gte("earnings_at", from).lte("earnings_at", to).order("earnings_at").order("symbol").order("idx"));
  // the exchange rates: null where one is not stored (each name's size in USD is then not given), but a read that fails is
  // the route's error, not a list whose names outside the US have no size (the page's "USD 10bn+" would hide them; DB-R1,
  // 11 Dec 2026)
  const fx = await loadUniverse().then((u) => u.fx).catch((e) => { if (e instanceof DbFailure) throw e; return null; });
  // a name in two lists is one row: its name, sector, size and date (with Yahoo's conf./est. mark on it) are its row's
  // in the list first in NAME_ORDER, as WATCHLIST names it, and its lists read in that order, "NK225, TOPIX" (TIE-1;
  // until then the first row read, by date and then symbol, and the lists in the order read)
  const out = oneRowPerName(rows).map(({ row: r, idxs }) => {
    const ccy = CCY[r.idx];
    const mcapUsd = r.mcap == null || !ccy ? null : ccy === "USD" ? r.mcap : fx ? r.mcap / fx[ccy] : null;
    // Yahoo's flag as Yahoo gives it: null where it gives none (the reviewer's F4; before 20 Nov 2026 a missing flag was
    // sent as false, which a page now writes as "conf."). A page from before reads null as false did, as no mark
    return { symbol: r.symbol, name: r.name, sector: r.sector, indices: idxs, mcapUsd, at: r.earnings_at, estimate: r.earnings_est ?? null };
  });
  // `estimateAsGiven` tells a page that false is Yahoo's own "confirmed" (web/src/lib/results.ts calendarFlag)
  return { rows: out, source: "Yahoo Finance earnings dates; an estimated date has not been confirmed by the company", estimateAsGiven: true };
}

// ---------- watchlist ----------
async function watchSymbols(userId: string): Promise<Array<{ symbol: string; name: string | null }>> {
  const { data } = await dbRead(db.from("watchlists").select("symbol,name,added_at").eq("user_id", userId).order("added_at"));
  return (data ?? []).map((r) => ({ symbol: r.symbol as string, name: (r.name as string | null) ?? null }));
}
/** The user's names with the figures the Monitor holds for them: the market table for its instruments (as MARKETS
 *  shows them: a yield's changes in level, never in per cent of it; `_shared/watchrow.ts`), the constituent
 *  statistics for index members (at today's quote while it is from a later session than the booked close, as EQUITIES
 *  reads them: `watchRowFromStat`; a Tokyo member's row with `lim` while the print it shows is at its daily limit, from
 *  the same row: `watchRowWithLim`), a plain quote for anything else (a Treasury yield index such as ^IRX moving in points,
 *  `watchRowFromQuote`). Each row says what its figures are as of
 *  (`asOfKind`: a close, a print or an official publisher's daily figure) and whose they are (`source`). */
async function watchList(userId: string) {
  const wl = await watchSymbols(userId);
  if (!wl.length) return { rows: [] };
  const syms = wl.map((w) => w.symbol);
  // a member's quote is kept since migration 20261119000001, and the limit chip's figures since 20261124000001 (L-2); a
  // database from before either has none of their columns, and then the rows are read with the columns it has: at their
  // closes without the quote's, as they always were (as indexStats does), and with no `lim` without the chip's
  const COLS = "idx,symbol,name,sector,d,close,pct1d,pct1w,pct1m,pct3m,pct12m,dma50,dma200,hi52,lo52,mcap,earnings_at,earnings_est";
  // every list's rows but TWSE's, which no screen shows until IDX-10 (IDX-4a-1); by symbol and then list, a unique order,
  // so where a page of 1,000 ends between a name's two rows each still comes back once (TIE-1, 9 Dec 2026: a watchlist
  // of 200 names reads at most 400 rows, one page, so it reads the rows it read before; only where a name's two rows
  // hold the same close date and quote time, or none, does newestStats now take the figures of the row first in this
  // order, its list first in alphabetical order, where it took whichever row the database returned first)
  // (the market table's read is held to its error after both have answered, not through dbRead, so that the two
  // requests go out in the order they always did: sim/logic.test.ts [SP]; DB-R1, 11 Dec 2026)
  const [{ data: snap, error: snapError }, read] = await Promise.all([
    db.from("snapshots").select("payload").eq("key", "table").maybeSingle(),
    selectCols<StatLike & LimitStat>((cols) => db.from("constituent_stats").select(cols).in("symbol", syms).neq("idx", "TWSE").order("symbol").order("idx"), [COLS + ",prev,volume,q_price,q_prev,q_time," + LIMIT_COLS.join(","), COLS + ",q_price,q_prev,q_time", COLS]),
  ]);
  if (snapError) throw new DbFailure(snapError);
  const { rows: stats, set }: { rows: Array<StatLike & LimitStat>; set: number } = read;
  // the limit chip (L-2): the Tokyo lists' names and the TSE's holiday rows, where the database has the chip's columns
  const placed = set === 0 ? stats.filter((s) => LIMIT_LISTS.includes(s.idx) && /\.T$/.test(s.symbol)) : [];
  const hol = placed.length ? await tseHolidays().catch(() => null) : null;
  const lc: LimitCtx | null = hol ? { members: new Set(placed.map((s) => s.symbol)), holidays: hol, now: new Date() } : null;
  const tBy = new Map((((snap?.payload as { rows?: TableLike[] } | null)?.rows) ?? []).map((r) => [r.symbol, r]));
  const sBy = newestStats(stats);   // a name in two lists: the newest row's figures, the name and sector of a fixed list order
  const missing = syms.filter((s) => !tBy.has(s) && !sBy.has(s));
  // a quote read that failed is not a name Yahoo does not know (FAIL-1, 22 Dec 2026): each row it leaves without figures
  // says so (`unread`), and the page writes "not read" where it would draw dashes; until then such a row was answered as
  // an unknown symbol's, its last figures replaced by dashes as if fresh
  let quoteFailed = false;
  const qBy = missing.length ? await quotes(missing).catch(() => { quoteFailed = true; return {} as Awaited<ReturnType<typeof quotes>>; }) : {};
  const rows = wl.map((w) => {
    const t = tBy.get(w.symbol), s = sBy.get(w.symbol), q = qBy[w.symbol];
    if (t) return { ...watchRowFromTable(t), symbol: w.symbol };
    if (s) return watchRowWithLim(s, CCY[s.idx] ?? null, (iso) => localDate(LIST_TZ[s.idx] ?? "UTC", Date.parse(iso) / 1000), lc);   // `lim` from the same row
    return watchRowFromQuote(w.symbol, w.name, q, quoteFailed);   // a plain quote; a Treasury yield index (^IRX) moves in points
  });
  return { rows };
}
/** What happened around the user's names: alerts, headlines that name them, and research pieces that mention them. */
async function watchFeed(userId: string) {
  const wl = await watchSymbols(userId);
  if (!wl.length) return { alerts: [], news: [], research: [] };
  const syms = wl.map((w) => w.symbol);
  const [{ data: al }, { data: nw }, { data: nt }, { data: rp }] = await Promise.all([
    dbRead(db.from("alerts").select("id,at,d,symbol,name,kind,pct,market,msg,url,sigma,note").in("symbol", syms).or(LISTED_ALERTS).order("at", { ascending: false }).limit(40)),
    dbRead(db.from("news_items").select("id,published_at,source,title,url,category,tickers").overlaps("tickers", syms).order("published_at", { ascending: false }).limit(60)),
    dbRead(db.from("notes").select("d,title,kind,sections,generated_at").order("d", { ascending: false }).limit(40)),
    dbRead(db.from("reports").select("id,title,kind,md,published_at").order("published_at", { ascending: false }).limit(40)),
  ]);
  const names = await tickerNames();
  const tagged = (text: string) => syms.filter((s) => text.includes("[[" + s + "|"));
  const research: Array<{ key: string; d: string; kind: string; title: string; symbols: string[] }> = [];
  for (const n of nt ?? []) { if ((n.kind ?? "daily") === "weekly") continue; const hit = tagged(JSON.stringify(n.sections ?? [])); if (hit.length) research.push({ key: "note:" + n.d, d: n.generated_at ?? n.d, kind: "Daily", title: n.title, symbols: hit }); }
  for (const r of rp ?? []) { const hit = tagged(r.md ?? ""); if (hit.length) research.push({ key: "report:" + r.id, d: r.published_at, kind: r.kind, title: r.title, symbols: hit }); }
  research.sort((a, b) => b.d.localeCompare(a.d));
  return {
    alerts: (al ?? []).map((a) => ({ id: a.id, at: a.at, d: a.d, symbol: a.symbol, name: a.name, kind: a.kind, pct: a.pct, market: a.market, msg: a.msg, url: a.url ?? null, sigma: a.sigma ?? null, note: a.note ?? null })),
    news: (nw ?? []).map((r) => ({ id: r.id, publishedAt: r.published_at, source: r.source, title: r.title, url: r.url, category: r.category, tickers: named(r.tickers, names) })),
    research,
  };
}
