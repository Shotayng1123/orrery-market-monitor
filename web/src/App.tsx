import { assetRoute, devIdxOn, setIndexPreview } from "./lib/indices";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Topbar, views, type ViewId } from "./components/Topbar";
import { CrashSwitch, TabGuard } from "./components/TabGuard";
import { unloadedTab } from "./components/PortfolioUnloaded";
import { Gate } from "./auth/Gate";
import { takeVerifyLink } from "./lib/verify";
import { api, ApiError, apiConfigured, getToken, signOutHere, tokenId, type Me } from "./lib/api";
import { keepClear } from "./lib/keep";
import { BACK_EVENT, backsSoFar, REFRESH_EVENT } from "./lib/net";
import { AccountModal, ChangePassword } from "./auth/Account";
import { Logo } from "./components/Logo";
import { DEV_MOCK } from "./lib/useApi";
import { anyOpen, noHolidays, setHolidays } from "./lib/sessions";
import { clockIsNow, clockSet, mockHolidays } from "./lib/mock";
import { applyPrefs, loadPrefs, savePrefs, type Prefs } from "./lib/prefs";
import type { Health } from "./lib/types";
import { feedFrom, lateText } from "./lib/feed";
import { fmtStamp } from "./lib/time";
import { MarketView } from "./views/Market";
import { MarketPhone } from "./views/MarketPhone";
import { NewsPhone } from "./views/NewsPhone";
import { ResearchPhone } from "./views/ResearchPhone";
import { EquitiesPhone } from "./views/EquitiesPhone";
import { RatesPhone } from "./views/RatesPhone";
import { WatchlistPhone } from "./views/WatchlistPhone";
import { AssetPhone } from "./views/AssetPhone";
import { PhoneNav } from "./components/PhoneNav";
import { InstallSheet } from "./components/InstallHint";
import { FootBars } from "./components/FootBars";
import { Notify } from "./components/Notify";
import { NOTIFY_EVENT, pushOff } from "./lib/push";
import { usePhone, usePhoneV2 } from "./lib/phone";
import { NewsView } from "./views/News";
import { ResearchView } from "./views/Research";
import { EquitiesView } from "./views/Equities";
import { RatesFxView } from "./views/RatesFx";
import { AssetView } from "./views/Asset";
import { WatchlistView } from "./views/Watchlist";
import { CardLayer } from "./components/CompanyCard";
import { navChanged, navDrawn, navPopped, navStart } from "./lib/nav";
import { previewAccount, setServerPreview, usePaper, usePreviewAccount } from "./lib/paper";
import { setFrame, useFrame } from "./lib/scroller";

// The paper portfolio's screens (P-1) are a file of their own, asked for when the tab is first opened, and only where
// the page draws the paper book (lib/paper.ts: the switch on, or a preview for this account): for anyone else the
// file is never asked for. A file that cannot be loaded in this page (a later publish replaced it; the device is
// offline and never opened the tab) gives a tab that says so and offers UPDATE or RELOAD (DC-4:
// components/PortfolioUnloaded.tsx), never the crash notice.
const PortfolioView = lazy(() => import("./views/Portfolio").catch((e: unknown) => ({ default: unloadedTab(e) })));

// Who sees the EQUITIES pages behind their switch (lib/indices.ts, IDX-1a-3: NASDAQ 100's): the local copy by its key
// (`om_idx`, VITE_DEV_IDX), the site as published by the server's preview list (lib/paper.ts), asked at each look
setIndexPreview(() => (import.meta.env.DEV ? devIdxOn() : previewAccount()));

interface Route { view: ViewId; sub: string }
function parseHash(): Route {
  const [v, ...rest] = location.hash.replace(/^#/, "").split("/");
  const sub = decodeURIComponent(rest.join("/"));
  if (v === "asset") {
    // an address of the single-name page for an index that has its page on EQUITIES (an older link, a bookmark) goes
    // there; `#asset/<symbol>/data`, the link from an index's EQUITIES page to its own instrument page, never does
    const r = assetRoute(rest);
    if (r.equities) { history.replaceState(history.state, "", `#equities/${r.equities}`); return { view: "equities", sub: r.equities }; }   // the entry keeps its key (lib/nav.ts)
    return { view: "asset", sub: r.symbol };
  }
  return { view: views().some((x) => x.id === v) ? (v as ViewId) : "market", sub };
}
const setHash = (view: ViewId, sub = "") => { location.hash = sub ? `${view}/${sub}` : view; };

// Opened by the "Verify my email" button of the Monitor's email? Read once, before the address is used for the tab.
const VERIFY = takeVerifyLink();

// Dev-only preview without a backend: `VITE_DEV_BYPASS=1 npm run dev`. Never set in production builds.
const DEV_BYPASS = import.meta.env.DEV && import.meta.env.VITE_DEV_BYPASS === "1";

const OPEN_INTERVAL = 60, CLOSED_INTERVAL = 60;   // one minute always (Shota): FX is open most of the week and the check is cheap

// The local copy asks no server for its holiday calendar: it takes the mock's (the Monitor's own rows), before
// anything is drawn, so "opens …" beside a CLOSED passes over the same holidays as on the live Monitor.
if (DEV_MOCK) setHolidays(mockHolidays());

export default function App() {
  // the entry the Monitor opens on is marked before anything is drawn, so a list's kept state has its entry (lib/nav.ts)
  const [route, setRoute] = useState<Route>(() => { const r = parseHash(); navStart(r); return r; });
  const [token, setTok] = useState<string | null>(() => getToken());
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
  const [full, setFull] = useState(false);
  const [term, setTerm] = useState(false);   // re-render when the one-screen layout switches on or off (views read it from <body>)
  const [health, setHealth] = useState<Health | null>(null);
  const [healthErr, setHealthErr] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [polling, setPolling] = useState(false);   // whether the refresh loop is running (the countdown itself lives in the top bar)
  const [hit, setHit] = useState(false);
  const [tick, setTick] = useState(0);
  const nextAt = useRef<number | null>(null);

  const signedIn = DEV_BYPASS || !!token;
  const userId = DEV_BYPASS ? "preview" : tokenId(token);
  // Who is signed in (role, and whether a manager-set password still has to be replaced)
  const [me, setMe] = useState<Me | null>(null);
  const [acct, setAcct] = useState(false);
  // the email button's link, until it has been dealt with; one for the address already signed in here has nothing left to do
  const [verify, setVerify] = useState(VERIFY);
  useEffect(() => { if (verify && userId && userId === verify.email) setVerify(null); }, [verify, userId]);
  const [notify, setNotify] = useState(false);
  useEffect(() => { const f = () => setNotify(true); window.addEventListener(NOTIFY_EVENT, f); return () => window.removeEventListener(NOTIFY_EVENT, f); }, []);
  // `me` also carries the server's word on the paper book's preview for this account (lib/paper.ts): until it has
  // answered, and for another account, the page draws none of it (a new sign-in of the same account, after a change of
  // password, keeps it until the answer comes). Asked again when the connection comes back, if a start without one
  // left it unanswered.
  const previewOf = useRef<string | null>(null);
  useEffect(() => {
    const who = token && !DEV_BYPASS ? tokenId(token) : null;
    if (who !== previewOf.current) { previewOf.current = who; setServerPreview(false); }
    if (!token || DEV_BYPASS) { setMe(null); return; }
    if (DEV_MOCK) { setMe({ email: "preview@mock.local", role: "manager", mustChange: false }); return; }
    // NET-3 (21 Dec 2026): asked again as a panel is (lib/useApi.ts): where its last ask got no answer, when the connection
    // comes back without an "online" too (BACK_EVENT: a flaky link, the opening's burst of answers), and at once, once, where
    // the connection came back while that ask was on its way (its count moved, lib/net.ts, NET-2); where the server refused
    // it (its database's stall), at each of the page's refreshes (REFRESH_EVENT, BR-1), not at BACK_EVENT (a refusal is an
    // answer: asked again at each, it and a route that never answers would set each other asking). Until then it was asked
    // again on an "online" alone, and the visit went on without it: the account chip signed out at its first click, and an
    // account in the paper book's preview list had six tabs. None while one is on its way (`out`); a 401 signs out through
    // om:unauth
    let live = true, answered = false, last: "none" | "refused" | null = null, out = 0;
    const ask = (retry = false) => {
      const backs = backsSoFar(); out++;
      api<Me>("me").then((m) => { out--; if (!live) return; answered = true; setMe(m); setServerPreview(m.paperPreview); })
        .catch((e: unknown) => { out--; if (!live || answered) return; last = !(e instanceof ApiError) || e.status === 0 ? "none" : "refused"; if (last === "none" && !retry && out === 0 && backsSoFar() !== backs) ask(true); });
    };
    const again = () => { if (!answered) ask(); };
    const back = () => { if (!answered && last === "none" && out === 0) ask(); };
    const turn = () => { if (!answered && last === "refused" && out === 0) ask(); };
    ask();
    window.addEventListener("online", again); window.addEventListener(BACK_EVENT, back); window.addEventListener(REFRESH_EVENT, turn);
    return () => { live = false; window.removeEventListener("online", again); window.removeEventListener(BACK_EVENT, back); window.removeEventListener(REFRESH_EVENT, turn); };
  }, [token]);
  // an address of the paper book opened before that word came (a bookmark of #portfolio) is read again once it has;
  // one of an account without it opens MARKETS, as any unknown address does
  // the same for an EQUITIES page behind its switch (lib/indices.ts): an old address of NASDAQ 100's instrument page is
  // sent on to its EQUITIES page once the server has said this account is in its preview list
  const paper = usePaper(), idxPreview = usePreviewAccount(), paperRead = useRef(`${paper}|${idxPreview}`);
  useEffect(() => {
    const k = `${paper}|${idxPreview}`;
    if (paperRead.current === k) return;
    paperRead.current = k;
    const r = parseHash(); navStart(r); setRoute(r);
  }, [paper, idxPreview]);

  // B-28: a page opened from a list starts at its top, and Back returns the list to where it stood (lib/nav.ts)
  useEffect(() => { const f = () => { const r = parseHash(); navChanged(r); setRoute(r); }; window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); }, []);
  useEffect(() => { window.addEventListener("popstate", navPopped); return () => window.removeEventListener("popstate", navPopped); }, []);
  // The scale and the one-screen layout follow the window: re-applied on every resize (and on monitor changes).
  const phone = usePhone(), pv2 = usePhoneV2();   // pv2: a phone in the layout made for phones (lib/phone.ts), the default there
  // the Home Screen app's frame (lib/scroller.ts): on the Monitor's page only, never on the sign-in screens; set before
  // anything that scrolls the page on the same drawing (navDrawn below)
  const frame = useFrame(pv2 && signedIn && !me?.mustChange);
  useLayoutEffect(() => { setFrame(frame); }, [frame]);
  useLayoutEffect(() => { navDrawn(); }, [route]);
  useEffect(() => { const f = () => setTok(null); window.addEventListener("om:unauth", f); return () => window.removeEventListener("om:unauth", f); }, []);
  useEffect(() => {
    const apply = () => setTerm(applyPrefs(prefs, full, pv2));
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [prefs, full, pv2]);
  // FULL is a real full screen (Shota, 15 Nov): the browser's own full-screen mode, so no tab strip or address
  // bar, plus the header hidden. The browser leaves it on Esc by itself; the state follows `fullscreenchange`.
  const goFull = (f: boolean) => {
    setFull(f);
    try {
      if (f && !document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => { /* refused: the header is still hidden */ });
      if (!f && document.fullscreenElement) void document.exitFullscreen?.().catch(() => { /* ignore */ });
    } catch { /* no Fullscreen API: the header is still hidden */ }
  };
  useEffect(() => {
    const f = () => { if (!document.fullscreenElement) setFull(false); };
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["INPUT", "SELECT", "TEXTAREA"].includes((e.target as HTMLElement | null)?.tagName ?? "")) return;   // typing in a field or a drop-down (its list jumps to the typed character) is not a shortcut
      if (e.key === "Escape") goFull(false);
      const tabs = views();
      if (e.key.length === 1 && e.key >= "1" && e.key <= String(tabs.length)) { const v = tabs[Number(e.key) - 1]; if (v) setHash(v.id); }   // 1 to 6; 1 to 7 where the paper portfolio's tab is drawn
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, []);

  // `healthAskedAt` (NET-3, 21 Dec 2026): how many times the connection had come back (lib/net.ts backsSoFar) when the
  // refresh on its way asked health; `healthNoneAt`: the same for the last refresh, where its health got no answer (null
  // where it was answered, or health has been asked again since). A sign-in or sign-out forgets the second (BACK_EVENT
  // below); a refresh that ends under another account's sign-in than it began with, or none, asks nothing again (its end)
  const refreshing = useRef(false), onlineMeanwhile = useRef(false), healthAskedAt = useRef<number | null>(null), healthNoneAt = useRef<number | null>(null);
  // `start`: the loop's first refresh (the page opening, or a sign-in), which moves no tick where health is answered,
  // with its figures or with an error: every panel has just asked for itself as it was drawn (OPEN-1, 20 Dec 2026: until
  // then health's answer moved it, each panel that takes the tick itself, not a slower rhythm of it, was asked again as
  // soon as health answered, and an answer still on its way was dropped). Where health gets no answer, the panels' own
  // asks most likely got none either, and it moves the tick as before, so they ask again at once (the review of OPEN-1:
  // a Home Screen app opened with no connection that comes back while its opening plays)
  const refresh = useCallback(async (start = false, followUp = false) => {
    if (!signedIn || !apiConfigured) return;
    // one at a time: the loop asks again every second while a refresh is due, and a slow answer must not start a second one
    if (refreshing.current) return;
    refreshing.current = true;
    let answered = false;
    const tok = tokenId(getToken());   // NET-3: the account this refresh asks for (its end asks nothing again for another)
    healthAskedAt.current = backsSoFar();
    try {
      const h = await api<Health>("health"); answered = true;
      setHealth(h); setHealthErr(null); feedFrom(h);
      // the header's UPD, "When the last payload landed": health's answer is one, so its time is set here, and nowhere
      // else (FOLLOW-3, 24 Dec 2026: it was set after the read whatever its outcome, and said "UPD 13:58 SGT" where health
      // got no connection or the server's error and no answer had landed; a failure now leaves the last landed time)
      setUpdatedAt(new Date());
      if (h.holidays) setHolidays(h.holidays); else noHolidays();   // an answer without a calendar: a next open is then the scheduled one
    } catch (e) {
      // a server that answered with an error has answered (the panels' asks reached it too, and a refused one asks again at
      // each refresh: REFRESH_EVENT below); only a request that got no answer (status 0) counts as none (the re-check of OPEN-1)
      if (e instanceof ApiError && e.status !== 0) answered = true;
      setHealthErr(e instanceof Error ? e.message : String(e)); feedFrom(null); noHolidays();   // no calendar: a next open is then the scheduled one (lib/opens.ts)
    }
    finally { refreshing.current = false; }
    if (!followUp && (!start || !answered)) setTick((t) => t + 1);
    if (!followUp) window.dispatchEvent(new Event(REFRESH_EVENT));   // a refused panel asks again at each refresh (BR-1)
    setHit(true); setTimeout(() => setHit(false), 2000);
    nextAt.current = Date.now() + (anyOpen() ? OPEN_INTERVAL : CLOSED_INTERVAL) * 1000;
    // NET-2 (21 Dec 2026): the connection came back while this refresh was on its way, and its health got no answer:
    // health is asked again now, once, as a follow-up that moves no tick and sends no REFRESH_EVENT (this refresh has
    // just moved the tick, so each panel that takes it asked again after the connection came back; a second move would
    // ask them again and drop those answers). Until then the "online" was dropped here (one at a time) and health's
    // failure, the DATA chip's ✕, stood until the next minute's refresh. Where health was answered, this refresh has
    // done what the "online" asked.
    // NET-3 (21 Dec 2026): the same where the connection came back without an "online" (BACK_EVENT, its count moved: a
    // flaky link, the opening's burst of answers, lib/hold.ts) while health was on its way, and it then got no answer;
    // where it comes back later, the BACK_EVENT listener below asks. Once: a follow-up that gets no answer waits for the
    // next refresh (health asked at most twice a refresh where its route never answers and the others do). Nothing again
    // where the account signed in changed while this refresh was on its way (the review of NET-3: the sign-out's own
    // forgetting, in the listener's cleanup below, also ran at the mount React makes twice in development, and dropped
    // this refresh's note while it was on its way, so the page's first refresh never asked health again on the
    // development servers)
    const at = healthAskedAt.current; healthAskedAt.current = null;
    const same = tokenId(getToken()) === tok;   // the account's, not the token's: a password change gives a new token
    const back = same && !followUp && at != null && backsSoFar() !== at, again = same && !answered && (onlineMeanwhile.current || back);
    onlineMeanwhile.current = false;
    healthNoneAt.current = !same || answered || followUp || again ? null : at;
    if (again) void refresh(false, true);
  }, [signedIn]);

  // The refresh loop: every 60 s, whether a market is open or not (OPEN_INTERVAL and CLOSED_INTERVAL above; until BR-1 this
  // comment said 10 min with every market shut, which was no longer so); the countdown chip shows the wait.
  // The loop only looks at the clock: it changes no state until a refresh is due. Until 19 Nov 2026 it stored the
  // seconds left every second, which drew the whole Monitor again every second: every table and every chart on
  // the tab in view, on a phone's battery (and it rebuilt the stock page's chart each time, see SigmaChart).
  // The top bar, which already ticks for its clock, works the countdown out from `nextAt` itself.
  useEffect(() => {
    if (!signedIn || !apiConfigured) { setPolling(false); return; }
    setPolling(true);
    void refresh(true);
    const t = setInterval(() => {
      if (nextAt.current != null && Math.round((nextAt.current - Date.now()) / 1000) <= 0) void refresh();
    }, 1000);
    return () => clearInterval(t);
  }, [signedIn, refresh]);

  // back on a connection: ask again at once instead of waiting out the minute
  // NET-2: one that comes while a refresh is on its way is noted for its end (the loop's every second and the refresh-now
  // chip are not: that refresh's answer is the one they ask for). Only while signed in, and a sign-in or sign-out forgets
  // it (the cross-check of NET-2: a note left from before a sign-out would ask health with no token)
  useEffect(() => { if (!signedIn) return; const f = () => { if (refreshing.current) onlineMeanwhile.current = true; else void refresh(); }; window.addEventListener("online", f); return () => { window.removeEventListener("online", f); onlineMeanwhile.current = false; }; }, [refresh, signedIn]);
  // NET-3 (21 Dec 2026): the connection's return without an "online" (BACK_EVENT, lib/net.ts) after a refresh whose health
  // got no answer: health is asked again at once, as the follow-up above (no tick moved: that refresh moved it, and each
  // panel that takes it asked again), instead of the DATA chip's ✕ standing until the next minute. Only a return of the
  // connection (its count moved): refusalOver's BACK_EVENT is a panel the server had refused answered, and says nothing of
  // health. A refresh on its way asks at its own end (above). Only while signed in; a sign-in or sign-out forgets it
  useEffect(() => {
    if (!signedIn) return;
    const f = () => { const at = healthNoneAt.current; if (at != null && at !== backsSoFar() && !refreshing.current) { healthNoneAt.current = null; void refresh(false, true); } };
    window.addEventListener(BACK_EVENT, f); return () => { window.removeEventListener(BACK_EVENT, f); healthNoneAt.current = null; };
  }, [refresh, signedIn]);

  const setPrefs = (p: Prefs) => { setPrefsState(p); savePrefs(p); };
  // signing out also ends this device's notifications: they belong to the account, and it is leaving this browser
  const signOut = () => { void pushOff().catch(() => undefined).finally(() => { signOutHere(); setTok(null); setAcct(false); setNotify(false); }); };
  // A start that finds no sign-in: one that was not to be remembered ended with its tab, or one ran out. What the page
  // kept on this device for opening without a connection belongs to nobody who is here now, and goes (lib/keep.ts).
  useEffect(() => { if (!DEV_BYPASS && !getToken()) void keepClear(); }, []);

  // a feed that has stopped is the worst reading there is: every price on screen is old, whatever the jobs say
  const feedStopped = !!health?.feed && health.feed.expected && !health.feed.ok;
  // prices current, but only because the second path is writing them (the relay on GitHub): said, in amber
  const relayed = !!health?.relay && !feedStopped;
  const healthState: "ok" | "warn" | "bad" | "unk" = !apiConfigured ? "unk" : healthErr ? "bad" : !health ? "unk" : feedStopped ? "bad" : health.ok ? (health.tick.ok && health.daily.ok && !relayed ? "ok" : "warn") : "bad";
  const healthTitle = !apiConfigured ? "DATA HEALTH: API not configured" : healthErr ? `DATA HEALTH: ${healthErr}` : health ? `DATA HEALTH: ${feedStopped ? `NO NEW PRICES since ${health.feed!.newest ? fmtStamp(health.feed!.newest) : "?"} (${lateText(health.feed!.lateMin ?? 0)} behind): the source has stopped sending new prices; ` : ""}${relayed ? `PRICES THROUGH THE SECOND PATH since ${health.relay!.since ? fmtStamp(health.relay!.since) : "?"}: the source has stopped answering the Monitor's server${health.relay!.ownLateMin != null ? ` (its own answers are ${lateText(health.relay!.ownLateMin)} behind)` : ""}, so a job on GitHub is pulling the prices and they are current; ` : ""}tick ${health.tick.ageMin ?? "?"} min old (${health.tick.ok ? "ok" : health.tick.note ?? "late"}), daily ${health.daily.ok ? "ok" : health.daily.note ?? "late"}${health.holidaysVerified ? "" : "; holiday calendar unverified"}` : "DATA HEALTH: loading";

  if (!signedIn) return <div className="gatewrap"><Gate verify={verify} onSignedIn={() => { setVerify(null); setTok(getToken()); }} /><FootBars /></div>;
  if (me?.mustChange) return (
    <div className="gatewrap"><FootBars /><div className="modal-bg"><div className="modal">
      <h3><Logo />Choose a new password</h3>
      <div className="sub2">You signed in as <b>{me.email}</b> with a password that was set for you. Replace it with your own before the Monitor opens.</div>
      <ChangePassword forced onDone={() => setTok(getToken())} />
      <button type="button" className="go ghost" onClick={signOut}>SIGN OUT</button>
    </div></div></div>
  );

  // development only: how often the whole Monitor has been drawn. The browser checks read it to see that a second
  // in which nothing happens draws nothing (e2e/phone-rates-watchlist-stock.cjs).
  if (import.meta.env.DEV) { const w = window as unknown as { __appRenders?: number }; w.__appRenders = (w.__appRenders ?? 0) + 1; }
  const { view, sub } = route;
  return (
    <>
      <CardLayer />
      {acct && me && <AccountModal me={me} onClose={() => setAcct(false)} onSignOut={signOut} onChanged={() => setTok(getToken())} />}
      {notify && <Notify onClose={() => setNotify(false)} />}
      {/* "Add Orrery to your Home Screen": its steps open in a sheet, from the line on MARKETS or from the menu on any tab */}
      {pv2 && <InstallSheet />}
      {verify && !DEV_BYPASS && userId !== verify.email && (
        <div className="modal-bg confirm"><div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="vf-title" aria-describedby="vf-text">
          <h3 id="vf-title">Verification link</h3>
          <div className="cf-who">{verify.email}</div>
          <div className="sub2" id="vf-text">This link finishes creating an account for the address above, but this browser is signed in as <b>{me?.email ?? userId}</b>. Sign out here to carry on with the new account, or stay signed in and press the email's button in another browser.</div>
          <div className="cf-btns">
            <button type="button" className="go ghost" id="vf-stay" onClick={() => setVerify(null)} autoFocus>STAY SIGNED IN</button>
            <button type="button" className="go" id="vf-out" onClick={signOut}>SIGN OUT AND CONTINUE</button>
          </div>
        </div></div>
      )}
      {/* what scrolls: the window, or in the Home Screen app's frame this element (lib/scroller.ts); no box otherwise */}
      <div id="pscroll">
      {DEV_MOCK && <div id="mockbar">MOCK PREVIEW — synthetic data for layout checks only. Nothing here is real. The live Monitor is at https://shotayng1123.github.io/orrery-market-monitor/{clockSet() && <span id="mockclock"> · {clockIsNow() ? "rows by the session table at the machine's clock" : "clock set"} (om_mock_now): {fmtStamp(new Date())}</span>}</div>}
      <Topbar view={view} tick={tick} onNav={(v) => setHash(v)} userId={me?.email ?? userId} onSignOut={() => (me ? setAcct(true) : signOut())} updatedAt={updatedAt} nextAt={nextAt} polling={polling} hit={hit} health={healthState} healthTitle={healthTitle} onRefresh={() => void refresh()} prefs={prefs} onPrefs={setPrefs} onFull={goFull} pv2={pv2} canPreview={phone} term={term} />
      <div id="fsx" onClick={() => goFull(false)} title="Leave fullscreen (Esc)"><span className="mut">1–{paper === "off" ? 6 : 7} TABS · ESC</span><span>&#9974;</span></div>
      <div id="wrap">
        <div id="grid" data-view={view}>
          <TabGuard key={`${view}/${pv2 ? "p" : "d"}`} resetKey={sub ?? ""}>
          {import.meta.env.DEV && <CrashSwitch view={view} />}
          {view === "market" && (pv2 ? <MarketPhone tick={tick} /> : <MarketView tick={tick} />)}
          {view === "news" && (pv2 ? <NewsPhone tick={tick} /> : <NewsView tick={tick} />)}
          {view === "research" && (pv2 ? <ResearchPhone tick={tick} sub={sub} onSub={(s) => setHash("research", s)} /> : <ResearchView tick={tick} sub={sub} onSub={(s) => setHash("research", s)} />)}
          {view === "watch" && (pv2 ? <WatchlistPhone tick={tick} /> : <WatchlistView tick={tick} />)}
          {view === "equities" && (pv2 ? <EquitiesPhone sub={sub} onSub={(s) => setHash("equities", s)} tick={tick} /> : <EquitiesView sub={sub} onSub={(s) => setHash("equities", s)} tick={tick} />)}
          {view === "rates" && (pv2 ? <RatesPhone tick={tick} /> : <RatesFxView sub={sub} onSub={(s) => setHash("rates", s)} tick={tick} />)}
          {view === "asset" && (pv2 ? <AssetPhone symbol={sub} tick={tick} /> : <AssetView symbol={sub} tick={tick} />)}
          {view === "portfolio" && paper !== "off" && <Suspense fallback={<div className="c12 mut" id="pf-wait">loading…</div>}><PortfolioView sub={sub} tick={tick} phone={pv2} classic={phone && !pv2} /></Suspense>}
          </TabGuard>
        </div>
        <footer>Orrery Monitor shows market data from third-party feeds (Yahoo Finance; US Treasury; Japan MOF; exchange and central-bank publications) that may be delayed or incomplete; every panel states its source and as-of time. Information only; nothing here is investment advice. Default time zone: Singapore.</footer>
      </div>
      </div>
      {pv2 && <PhoneNav view={view} onNav={(v) => setHash(v)} />}
      <FootBars />
    </>
  );
}
