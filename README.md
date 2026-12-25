# Orrery Monitor

Real-time market numbers, flow and trending data for professional investors. Information only: no trading, no portfolios. It shares the look and the logo of Orrery Analytics and nothing else: its own backend, its own data sources, its own code.

- Live site: GitHub Pages from this repository (`web/` built by `.github/workflows/deploy-web.yml`).
- Backend: a dedicated Supabase project (`supabase/`): Postgres, pg_cron, Edge Functions `tick` (1-minute quotes), `daily` (history, curves, calendar, news) and `api` (everything the page reads, behind the sign-in).
- Batch jobs: `jobs/` run by GitHub Actions (history backfill, constituents, the Morning Notes written with the Claude API).

## Rules that shape the code

- Every number has a source and an as-of time; delayed feeds carry a badge; estimates are marked (E).
- One precision per instrument (the instruments table's `decimals`, sent with each row) on every screen, the charts and
  the notes; a yield's level ends in "%"; a figure that rounds to zero carries no sign. One date format ("19 Nov 2026")
  and one time format ("19 Nov 23:18 SGT", or "23:18" for today in a panel that says its times are SGT); never
  "11/19" or "2026-11-19". One word per idea: the glossary in `web/src/lib/labels.ts` (MARKETS, RATES & FX, Period,
  FX, Rates, Mkt cap, Next results, Avg daily volume (60d) …), used by both layouts. Numbers in `web/src/lib/fmt.ts`,
  dates and times in `web/src/lib/time.ts`.
- Nothing is read from Orrery Analytics.
- Default time zone: Singapore. The page refreshes every 60 s while any tracked market is open.
- Sigma bands: rolling mean ± 1σ over 21 / 252 / 756 trading days (1M / 12M / 36M), ±2σ on toggle.

## Layout

```
web/        Vite + React + TypeScript. src/styles/tokens.css is the design system (ported from Analytics v9.30).
            src/lib: time (SGT), sessions (exchange hours), api (bearer client), stats (rolling σ), prefs.
            src/views: Market, News, Research, Equities (index toggle), RatesFx (Forex / Curve / TBD).
            src/lib/opening.ts + components/Opening.tsx: the opening (five seconds, from the sun out to the
            solar system and into the mark): every time the app on a phone's home screen is opened, once a day
            on each device elsewhere, and never while an account is being created; `?opening=1` plays it again. While it
            plays the Monitor's answers are held (lib/hold.ts), so nothing else is drawn and it stays smooth.
            src/lib/nav.ts: a page opened from a list (a name's, or an index's on EQUITIES) starts at its top; Back
            returns the page to where it stood (the window's place: a list that scrolls in a box of its own, a
            computer's HEADLINES or a panel of the one-screen layout, starts again at its first row), each time it is
            gone back to, also after a Forward to the page opened from it (since FOLLOW-2, 23 Dec 2026: outside
            the Home Screen app's frame, in a browser's tab on a phone or a computer, the first Back alone held it,
            and after a Forward the next left it near its top; a Back or Forward that leaves it now keeps its place
            again, where it stood as the move began or where a hold still under way puts it), holding the
            place until the reader's first touch, wheel or key, while a late answer draws the list and while
            a view says an answer that draws at or above its list is still on its way (an element marked
            data-nav-wait: a phone's WATCHLIST is first drawn without its names, and its line of the markets that
            are shut grows when the market table comes; a phone's MARKETS draws its morning note above the list),
            and finds a phone list's open line still open (each history entry carries a key in history.state), and a phone's NEWS, EQUITIES and WATCHLIST picks and the rows they show as they were left (since PHONE-1, 22 Dec
            2026), EQUITIES' also on another index its Index pick took them to, as they stood on the screen, a screener
            sector that index has not reading All there. A name's
            page's own "‹ Back" goes back to the Monitor's entry the page was opened from, which the entry's state names, also after the page is loaded
            again or its address entered again, and past the entries a sheet, Help and the tour leave on it, and opens
            MARKETS where it names none (the window's first
            entry, one after another site's page, one a new load of the page begins on); until PHONE-1 it went by
            history.length, and did nothing after a sheet or Help as its window's first entry. In the
            Home Screen app's frame, whose scroll the browser's own restoring does not reach, it keeps the place of
            every entry as it is left: Back and Forward show a tab or a page where it was left, and at its top when
            the place is not kept (after a reload); an entry left while Back's hold still waits for its list keeps
            the place the hold puts it at, whatever leaves it (since FOLLOW-1, 23 Dec 2026: until then a Back by a
            change of address, or the bar's tab clicked with no touch before it, kept where the page had got to,
            short of that place). Which pages
            open at their top is the rule in src/lib/pagetop.ts, a file with no imports, so that the logic checks
            can read it where React is not installed.
            src/lib/scroller.ts: the Home Screen app's frame, every account's since 30 Nov 2026 (in its first week
            the preview list's accounts alone had it; the switch is FRAME_FOR_EVERYONE in this file): in the phone
            layout of the app added to a phone's Home Screen (display-mode standalone, or Safari's
            navigator.standalone) the document does not scroll, the page scrolls in #pscroll and the tab bar
            stands under it at the screen's foot, from the page's first drawing. A browser's tab, the classic phone
            layout, the sign-in screens and a computer are drawn as before (until the phone layout is drawn, the
            gate reads and follows nothing, so a computer's window does all it did before). Where the phone layout
            reads or moves the page's scroll, it does so through this file (a scrollIntoView finds the frame by
            itself), and a sheet's hold on the page is counted here, so that sheets closed in any order leave the
            page scrolling; a chart's tile, which asks for its history once it is near the screen
            (src/components/ChartPanel.tsx), measures that against the frame too, where it is on. While a box is
            typed into in the frame (search, the watchlist's add box, the order
            ticket), the on-screen keyboard covers the tab bar (on an iPhone; not checked there: the browser checks
            draw no keyboard). The fault the frame mends was seen on an iPhone; an Android phone's installed app
            reports display-mode standalone too and gets the frame (not checked on one).
            src/components/Sheet.tsx: a phone's sheet from the bottom edge (a dialog: focus stays inside it, the
            page behind does not scroll, and ✕, Esc, a tap on the dimmed page or the browser's Back closes it).
            Help, drawn at the page's root, takes the same one history entry in the phone layout, so Back closes it
            there and the tab under it stays (since the final review of pull request #50); a click or a tap on the
            dimmed page around its box closes it too, and the box itself has no click handler: a phone's browser
            gives a tap to the innermost thing near the finger that answers one, and gave a tap in the 10 px above
            the box to the box whenever a row of the page behind lay near the finger and not under it (S2-N1 of the
            check of 23 Nov 2026; src/components/Help.tsx).
            "Add Orrery to your Home Screen" opens in it, from its line on MARKETS or from the menu.
            public/tour/: the 1-minute tour, its film, still and page (see "The tour"); src/components/Tour.tsx
            plays it over the Monitor from Help's first row.
            src/views/Portfolio.tsx, src/components/pf/, src/styles/pf.css: the paper portfolio's screens (P-1), a
            file of their own in every build, fetched only where the page draws the paper book (src/lib/paper.ts:
            the page's switch, or the preview the server grants an account).
            src/lib/pf/ is a copy of the server's engine (supabase/functions/_shared/pf/), written by
            `node tools/sync-pf.cjs` from web/ and never edited by hand; the logic checks fail when the two differ.
            src/lib/rules/ is written the same way from supabase/functions/_shared/rules/: Tokyo's daily price limits
            (pricelimit.ts, since 24 Nov 2026), whose rule the page runs only for the local copy's stand-in rows of
            the LIMIT UP / LIMIT DOWN chip, and whose source line, Tokyo day of a print and margin of equality the
            chip's card reads (src/lib/limit.ts, since L-3); limitrow.ts there, which reads the server's rows for
            that rule (since L-2), is the server's alone and is not copied; and company.ts (since C1-FIX, 11 Dec
            2026), which says which lines of a list are one company, for the server's SECTOR PERFORMANCE and the
            page's MOVERS, HEAT MAP, sector drawer and Contrib.
supabase/   migrations/ and functions/ (tick, daily, api), cron.sql.
jobs/       TypeScript scripts for GitHub Actions.
```

## Local development

```bash
cd web
npm ci
VITE_API_URL=https://<project-ref>.supabase.co/functions/v1/api npm run dev
# layout preview without a backend (dev server only):
VITE_DEV_BYPASS=1 npm run dev
# the same with a stand-in feed on every tab (dev server only; MOCK on every screen):
VITE_DEV_MOCK=1 VITE_DEV_BYPASS=1 npm run dev
npm run build          # typecheck + production build into web/dist
```

The stand-in feed (`web/src/lib/mock.ts`) fills every tab: generated prices and charts, and the stand-in rows of
`web/src/lib/standin.json` (calendar, headlines, research, earnings dates, alerts, a watchlist, policy rates), which
the browser checks answer with too. Its times are counted from when the page opens (a results date: a day from today
at its market's close, 06:30 UTC for Tokyo and 21:00 UTC for New York, as Yahoo stamps them); the headlines reach 31 hours
back, so they always cross a midnight in Singapore and show their day bars at any hour. The watchlist is kept in the
browser (`om_mock_watch`), so stars and the add box work; `?mock=empty` in the address shows every tab with no rows.
None of it is in a production build.

The local copy's clock can be set: `om_mock_now` in the browser's storage, an ISO time (`2026-11-24T02:45:00Z` is
Tue 24 Nov 2026, 10:45 SGT), starts the page's clock at that moment on each load (`web/src/lib/mockclock.ts`), and the
stand-in market rows then follow the session table: a market that is shut is CLOSED with its last print at its
close, one in its regular hours is live. So a closed market, a midday break, a holiday or an early close can be
looked at whatever the hour (the red bar at the top says the clock is set). `om_mock_now` = `now` keeps the
machine's clock and makes the rows follow the session table all the same: what the live Monitor would show at this
hour. Without the key the clock is the machine's and the rows keep fixed states (FX and the futures live, the rest
not), so the browser checks see the same rows at any hour; at most hours those rows contradict the lines beside
them (a pair LIVE on a Saturday beside "Closed now: FX opens …"), so set the key before judging what a screen says
of a market's hours. The holidays it passes over are the Monitor's own calendar rows, not stand-ins. With the clock
set, each stand-in row's daily closes also end at the last session its market has completed and booked (an
exchange's at its last bell, a currency's and a CME future's 35 minutes after 17:00 New York; `bookedDays` in
`web/src/lib/mock.ts`), so MOVERS IN σ's LAST SESSION and the dates beside figures can be looked at for any hour:
`2026-11-23T23:10:00Z` is Tue 24 Nov 07:10 SGT, an hour after the FX day of the 23rd ended, with USD/JPY's stand-in
last session at -2.2σ. WATCHLIST's stand-in stocks follow the clock as the server reads an index member's row (W-1,
24 Nov 2026): at the session table's print, by its time, from their market's first print of a session until that
session is booked, and at that booked close, by its date, otherwise; their figures stay the stand-in's. Three things differ from the live Monitor there: the local copy shows a future live from
18:00 New York (on the live Monitor, in New York's winter, a future's row is its booked close until midnight in New
York, so "last session" under a future's figure is seen there on a Monday morning only; in New York's summer, from
Tuesday to Friday until 15:05 SGT, it is the live print with its 1D from the close before, over two sessions); its market rows are prints, never a booked close with its
date; and it books a day at the moment above, where the server books it at its history job's next run (07:05, 17:05
and 22:35 UTC: Hong Kong's close of 16:00 there is booked at 01:05 SGT unless GitHub's catch-up run of 19:20 SGT has
it first, New York's 95 minutes after its bell in its winter, and in New York's summer a CME future's only at 15:05
SGT the next day), so between a close and that run the local copy's "last session" is a session ahead of the live
Monitor's.

## Deploy

1. Repository Settings › Pages › Source: **GitHub Actions**.
2. Repository variable `VITE_API_URL` = the Monitor API URL.
3. Push to `main` (or run the `deploy-web` workflow). The site is served at `https://shotayng1123.github.io/orrery-market-monitor/`.

The server (database changes and the functions) is deployed by the `deploy-server` workflow, once its two secrets exist,
on a push to `main` that changes a file under `supabase/migrations/` or `supabase/functions/`, `supabase/config.toml`,
`jobs/tools/deploy_guard.jq` or the workflow itself (`.github/workflows/deploy-server.yml`): its `on.push.paths`. A push
that changes only other files, `supabase/README.md` or `supabase/cron.sql` among them, deploys nothing. Run by hand, the
workflow shows what a deploy would change (mode `check`) or deploys (mode `deploy`). The set-up and the first-time steps
are in `supabase/README.md`.

## The tour (since 2026-11-23)

The 1-minute tour is a film of the Monitor, tab by tab: what each tab shows and what you can set. It is 60.45 s long,
1080 × 1350 (4:5) at 60 frames a second, H.264 with its captions in the picture and no sound; its screens are the local
copy's sample data (real company names beside made-up figures, under a SAMPLE DATA mark). The owner accepted this cut on
23 Nov 2026, and the same day a truth check of it required two corrections, which the film here carries: RATES & FX's
line reads "Dotted curve: set by PERIOD." (the line before, "The dotted curve: PERIOD ago.", was false for PERIOD 1D
and 1W, where the dotted curve is the curve of a month ago), and SAMPLE DATA is on in every frame that shows a screen
(it came about 0.6 s late at the open and went about 0.2 s early at the end). Where it lives:
- `web/public/tour/`: `orrery-tour.mp4` (the corrected cut's own bytes: `web/e2e/tour.cjs` holds its sha256), `poster.jpg`
  (the player's still) and `index.html`, its page at `{site}tour/`: plain HTML on the Monitor's tokens and faces, with no
  app code and no sign-in; the film, "Open the Monitor →", a line that the screens show sample data, and the captions as
  text under "Read the tour instead". The film does not start by itself for a reader who has asked for less motion.
- Help's first row, "Watch the 1-minute tour", whose PLAY plays the film over the Monitor (`web/src/components/Tour.tsx`),
  in the Home Screen app's frame as well (`web/src/lib/scroller.ts`): the player and Help are drawn over the frame, close
  as they do without it, and leave the page where it stood (neither moves the page's scroll).
- The welcome email's first five minutes: its picture, `web/public/mail/tour.jpg`, and its words link to `{site}tour/`.
- The service worker leaves the tour to the network: it keeps and answers only the app's own page (`web/public/sw.js`).
- On a dev server `{site}tour/` shows the Monitor (Vite's fallback page); there the tour's page is `{site}tour/index.html`.

The film is made frame by frame from the local copy by the designer's scripts, which are not in this repository yet:
bringing them in (as `web/tools/tour/`) is a slice of its own, later. Until then it is rendered again in the designer's
workspace (`pdca/D/tour/`, outside the repository): `node render.cjs all` (Playwright, ffmpeg, and Python 3 with numpy
and Pillow; 25 to 44 minutes on a machine of 4 processors) starts its own sample-data dev server, captures the screens
at a set clock, renders and encodes every frame, runs its checks (the captions' reading rates, what must never be
legible, the light, the smoothness and the cut's limits) and writes the film, the player's still, the email's picture
and the page; `node repro.cjs run A`, `run B` and `compare A B` render it twice from nothing and list every difference.
A new film goes into `web/public/tour/` (with `web/public/mail/tour.jpg`) only once the owner has accepted it, or as a
correction of the accepted cut that a check requires, with the owner told what changed; its sha256 goes into
`web/e2e/tour.cjs` with it.

## Tests

Three sets, none of which needs the real API, the live database or a sign-in:

- **Browser checks** (`web/e2e`, 6,136 checks in 84 suites on 24 Dec 2026, counted from slice 9's run of 53 suites (3,290), slice 8's `letter-placement` (6), P-2.1's `pf-ticket` (24), the Home Screen frame's `phone-frame` (111), slice 11's new suite `tour` (101) and 7 more in `offline`, the night review's fixes of 23 Nov (8 more in `pf-ticket`, 9 in `pf-preview` and 3 in `tour`), slice W-1's 21 more in `units-labels` and 4 in `phone-rates-watchlist-stock`, P-2.2's `pf-orders` (58), 4 more in `phone-frame` for sheets open together, and the Home Screen frame for every account's 19 more in `phone-frame`, 14 in `tour` and 16 in `local-copy`, and 2 more in `phone-frame` for a chart under the frame's foot, and 9 more in `tour` for a tap on the dimmed page above Help's box, and 22 more in `phone-frame`, 14 for Back and Forward in the frame and 8 for a 320-px phone's heads, and P-2.3a's `pf-sessions` (60) and 3 more in it from its checks' fixes, and 7 more in `phone-frame` for the order ticket with its START sentence in the frame, and slice L-3's new suite `limit-chip` (178; split in two by L3-T, `limit-chip` and `limit-chip-2`, with no check added), and P-2.4a's new suite `pf-volume` (31) and 7 more in it from its checks' fixes, and L-3b's 128 more for KEY DATA's Daily limits line, 48 in `limit-chip` and 80 in its third part, `limit-chip-3`, and 42 more in `limit-chip` from its check, for the session its limits are of, and 17 more in it for a name that traded outside its limits and every reason's words read for another session, and P-2.5's 6 more in `pf-volume` for a slow source, 14 in `pf-ticket` and 1 in `phone-frame` for the ceiling on an order's size, and 6 more in `pf-ticket` and 1 in `phone-frame` for its words, and 23 more in `phone-frame` and 2 in `pf-ticket` for the block and Send in one view, and NAV-TOP's new suite `tab-top` (248), and L-3c's new suite `limit-chip-4` (109 as installed; 111 with GitHub's letter placement, where the chip also shows at 1,280 x 720 with text L), WATCHLIST's chip, for which `limit-chip-2`'s 36 checks of WATCHLIST without it went, and L-4's new suite `limit-chip-5` (148 as installed), EQUITIES' chip, and 21 more in it from L-4's fix, for a long name at the limit and the phone SCREENER's Limit pick, and 9 more in it from L-4's fix 3, for that pick only where it adds no line to the picks, also with its letters forced wide, and IDX-1a-2's 8 more in `source-lines` and 7 in `units-labels` for each list's members line, names for ids and the heads that keep live's words, and IDX-1c's 4 more in `phone-rates-watchlist-stock` and 2 in `stock-page` for a Nasdaq 100 member's and a non-member's stock page as live draws them, with no credit of Nasdaq's list on their lines, and 2 in `results-dates` for the results calendar's row tooltip with its lists' credit, and L-5's new suite `limit-chip-6` (137 as installed), the chip on a stock alert in the list of alerts and the alert line as the live site's, 43 of its checks for the list's chip only where it adds no line to its row (L5c-P1: a long name at the limit and letters forced wide), and IDX-1a-3's new suite `index-room` (41; split in two by OFF-1, `index-room` (20) and `index-room-2` (21), with no check added) and 25 more in `phone-equities`, 38 in `instrument-pages` and 6 in `local-copy` for every EQUITIES page's link to its index's own instrument page and its count of the list's members priced, each shown only where it costs no height, and NASDAQ 100's page behind its switch, and A7's new suite `key-volume` (67), KEY DATA's average daily volume (60d) by the order ticket's rule, and 12 more in it from A7's check, for a name under 20 sessions after a close and Volume today's per cent on a phone, and L-6's new suite `limit-chip-7` (43 as installed), the chip and PM A's amber line on the paper book's order ticket, and 49 more in it from L-6's fix, 48 for that line at the ticket's foot, with the size field, SEND and the note where they stand without it, and 1 for it after SEND, and IDX-4b's new suite `standin-words` (111; split in two by its fix round, `standin-words` and `standin-words-2`, with no check added), STAND-IN as live's badge on both layouts and in no words, its tooltip the index's note, with a phone's head as tall as main's and TAIEX's no taller than the tallest of main's at every width from 320 to 430 px, SHORT INTEREST's reason where no per-name short data is read and its figures where they are, and TAIEX's page behind its switch, and 9 more in `layout-guard` for SHANGHAI COMP's page and 1 in `local-copy` for TWSE's credit with no licence word in the site as published, IDX-2σb's 20 more in `sigma-moves`, 30 in `layout-guard` and 2 in `phone-equities` for EQUITIES' 1D σ in MOVERS and SCREENER, and IDX-3c's 46 more in `layout-guard`, 17 in `sigma-moves`, 4 in `nothing-cut`, 4 in `phone-equities` and 3 in `standin-words-2` for NASDAQ 100's Contrib. in MOVERS (5,441, counted from pull request #105's run on GitHub, as installed; GitHub's letter placement counts 2 more, as it did before), and OFF-2's 2 more in `header-wide` for the one-screen layout's refusal with a face file the page asks for late and with each window size reaching the page late, and DB-R1's 3 more in `offline` for a server that answers that its database could not be read (the page keeps what it shows and its kept copy, a screen opened then shows the last data with its time, and a fresh answer replaces it once the database answers) and 3 in `stale-feed` for DATA ✕ without the red bar when the page's own check cannot be made, and Help's sentence for it (5,449, counted from pull request #107's run on GitHub, as installed; GitHub's letter placement counts 2 more), and C1-FIX's 7 more in `sigma-moves` and 1 in `phone-equities` for a company of two share lines counted once in Contrib., the five largest and SECTOR PERFORMANCE (5,457, counted from pull request #109's run on GitHub, as installed; GitHub's letter placement counts 2 more), DB-R2a's 24 more in `stock-line` for a stock whose parts could not be read, and DB-R2b's 8 more in `offline` for a server whose database cannot be read (5,489, counted from pull request #111's run on GitHub, as installed; GitHub's letter placement counts 2 more), and WS-1's 28 more in `phone-rates-watchlist-stock` and 2 in `accounts` for a watchlist star whose change the server does not save or whose list it cannot read, and the list of the sign-in it was read for (5,519, counted from pull request #113's run on GitHub, as installed; GitHub's letter placement counts 2 more), and HB-1's 1 more in `stale-feed` for Help's "The connection bar" (5,520, counted from pull request #114's run on GitHub, as installed; GitHub's letter placement counts 2 more), and NC-1's 1 more in `offline` and 1 in `portfolio-accounts` for the time on the bar when the connection is lost (5,522, counted from pull request #115's run on GitHub, as installed; GitHub's letter placement counts 2 more), and OFF-5's split of `layout-guard` in two, `layout-guard` (160) and `layout-guard-2` (76), with no check added or left out (5,522 in 74 suites, counted from pull request #117's run on GitHub, as installed; GitHub's letter placement counts 2 more), and BR-1's 1 more in `offline` for a refused part that asks again at the page's next refresh (5,523, counted from pull request #118's run on GitHub, as installed; GitHub's letter placement counts 2 more), and DB-W1's 2 more in `phone-rates-watchlist-stock` for a watchlist star whose write the server's database did not take (5,525, counted from pull request #119's run on GitHub, as installed; GitHub's letter placement counts 2 more), and OPEN-1's 3 more in `offline` for a page that opens and asks each panel once, also where health is answered with an error, and asks again where health gets no answer (5,528, counted from pull request #120's run on GitHub, as installed; GitHub's letter placement counts 2 more), and NET-2's new suite `back-online` (22) for the connection's return, never missed (5,550 in 75 suites, counted from pull request #121's run on GitHub, as installed; GitHub's letter placement counts 2 more), and NET-2b's 4 more in `back-online` for parts the server refused, not asked again at each return of the connection (5,554, counted from pull request #122's run on GitHub, as installed; GitHub's letter placement counts 2 more), and NET-3's 32 more in `back-online` for the rest of the page following the connection's return, and 1 changed in `offline` (5,586, counted from pull request #123's run on GitHub, as installed; GitHub's letter placement counts 2 more), and WS-2's 8 more in `back-online` for a watchlist that could not be read, read again as a panel is (5,594, counted from pull request #124's run on GitHub, as installed; GitHub's letter placement counts 2 more), and NET-4's 8 more in `back-online` for the sign-in's and the account box's requests cut off or not answered, the sign-up's question cut off, a password changed as the connection comes back, and another account's sign-in arriving meanwhile (5,602, counted from pull request #125's run on GitHub, as installed; GitHub's letter placement counts 2 more), and ERR-1's new suite `failed-titles` (50) for the title of a screen whose read failed, the stock page's and RESEARCH's (5,652 in 76 suites, counted from pull request #126's run on GitHub, as installed; GitHub's letter placement counts 2 more), and NET-5's new suite `back-online-2` (73), its checks of `back-online.cjs` in a suite of their own, for the one order's page, the notifications window and its offer, the manager's list of accounts and the two search boxes following the connection's return, Enter and ADD guessing nothing, and the checks of its review and re-check (5,725 in 77 suites, counted from pull request #127's run on GitHub, as installed; GitHub's letter placement counts 2 more), and STALE-1's new suite `stale-switch` (22) for the data on hand being the request's own, RESEARCH's piece and the stock page's symbol opened after another, a removed piece never stood in for by its kept copy, and the paper book's WORKING ORDERS and one order's page after a cancel whose read is refused or slow (5,747 in 78 suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and the review of STALE-1's new suite `stale-review` (32) for NEWS's bar while another category is asked, RESEARCH's while the next piece is on its way, a panel's own answers where the device keeps nothing, the hover card's kept copy and a card moved to another name, WORKING ORDERS' hold while a line over the lists comes or goes, "Not updated"'s RETRY on a phone, one order's page after a cancel, and a list kept on this device that the server then refused, and from its re-check the book's page and the list of books kept on this device and then refused, the markets line and the book's own "Offline" line going over WORKING ORDERS, and one order's drawer beside them on a computer, and from its final review two lines going 1 s apart, still rows after a resize, one order's page opened on a phone, a list of books kept on this device and then the paper switch off, and the book's "Not updated" line on a phone (5,779 in 79 suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and FAIL-1's 8 more in `failed-titles` for the stock page's and WATCHLIST's parts whose read of Yahoo Finance failed, each part by its own flag since its review (5,787, counted on the engineer's machine; GitHub's letter placement counts 2 more), and ERR-2's new suite `empty-titles` (186) for the title of a box with nothing to draw, "Not read" over its read's failure, "Loading" while the read is on its way, also for NEWS's next category after a refused one, and the box's own words once its read answers with none, on EQUITIES, RATES & FX, MARKETS, NEWS, WATCHLIST and RESEARCH, on a computer and on a phone, and from its review the boxes that keep their own waiting words, a failed read asked again as the page's other reads answer, RESEARCH's list from both its reads and a phone's EQUITIES head over the statistics' failure, and from its re-check the results calendar answered with none, a category asked after one answered with none, the stock page's and RESEARCH's document's read asked again, and a phone's EQUITIES head while another index's statistics are on their way (5,973 in 80 suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and STALE-2's 30 more, a suite of their own since its ninth check, `stale-review-2`, for a removed piece asked again slowly, opened again, reloaded and removed by a late answer, a late answer drawn, and EQUITIES' count, currency, members' credit, STAND-IN badge, HEAT MAP's size words, a sector's drawer and MARKET BREADTH's history while another index's statistics are on their way, and RATES & FX's two US curve panels answered after a refusal, in five orders, a refusal not yet drawn, and a panel refused once and since asked again (6,003 in 81 suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and PF-R's new suite `pf-refused` (19) for the paper book's reads that the server refuses over a fresh answer, the book's, the list of books', the new portfolio's form's and ORDERS' list's lines and bar, the book's line over ORDERS holding WORKING ORDERS, a refused read asked again at the next refresh and where another refused part is answered, never at the connection's return, an order's own read that answers it cancelled taking it out of WORKING ORDERS, and a cancel whose answer was lost shown at the next refresh after the server serves the list again (6,022 in 82 suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and PHONE-1's new suite `phone-back` (28) for a name's page's own "‹ Back" on a phone, back to the Monitor's entry it was opened from or MARKETS, never nothing and never another site, NEWS's, EQUITIES' and WATCHLIST's lists as they were left after a name's page and Back, also on an index EQUITIES' Index pick carried them to, and 44 x 44 px for the phone's menu chips, Help's CLOSE and a RESEARCH piece's sources, their letters in their middle (6,050 in 83 suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and FOLLOW-1's 12 more, 2 in `pf-refused` and 3 in `portfolio-accounts` for a deleted book's 404 taking the list of books' copy only
  where it has the book's row, and the form's as on main, from memory at once, 4 in `empty-titles` for ECONOMIC CALENDAR's events none of which the picks leave and
  its note, and 3 in `phone-back` for an entry left by a Back, the bar or a new entry while the frame's hold still waits
  for its list (6,062 in 83 suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and
  FOLLOW-2's 18 more, 2 in `pf-refused` and 4 in `portfolio-accounts` for a list of books' answer read before a book's
  deletion, landing after its 404 or after a DELETE made here with the book's row, not kept, nor the book's own answer
  read before a DELETE made here, in memory or on the device, 5 in `empty-titles` for a phone's calendar note, its
  scroll words only over a box that scrolls, in every frame painted, and its count only once the calendar is read, and
  the results calendar's count only once its dates are read, 6 in `page-top` for Back, Forward and Back again in a
  browser's tab, the list where it stood each time, also where the reader moved it after Back, after a Forward made
  while Back's hold still waits for the list and after a Back to the entry before the list, and 1 in `tab-top` for a
  key that opens a tab from a list a name's page was opened from, reading nothing of the page's place (6,080 in 83
  suites, counted on the engineer's machine; GitHub's letter placement counts 2 more), and CI-2's split of
  `limit-chip-5` in two, `limit-chip-5` (111) and `limit-chip-8` (67), with no check added or left out (6,080 in 84
  suites, counted from the two suites' runs beside the whole's on 23 Dec 2026; GitHub's letter placement counts 2
  more), and FOLLOW-3's 56 more, 49 in `empty-titles` for no count, and no word that says there is none, over a read
  on its way or failed with nothing on hand (EQUITIES' DRIVERS, RATES & FX's chart panels and a phone's lists, MARKETS'
  chart groups and yield curve tiles, WATCHLIST's MY NAMES, RESEARCH's count, a dash for each figure with its line kept,
  and Kind pick, and the alert line's list, a dash for its count with its head kept), each count kept while its read is
  asked again and where that read is refused, and each drawn once read with none, and for no time in a computer's UPD
  until a payload has landed, and from its review MARKETS' yield curve tiles once read with none, on both layouts, and
  UPD at the newest payload's arrival whichever request it answered, with health refused or cut from the start and
  refused on a later refresh, and kept over a refresh where nothing lands, and from its fourth re-check the alert line's
  list's head as tall while its alerts are on their way and refused as once read, on a computer, in the classic phone
  layout at 320, 390 and 412 px and in a phone's new layout at 260, 280 and 390 px, and 7 in `results-dates` for a
  computer's and the classic phone layout's RESULTS CALENDAR, its count of companies only once its dates are read, a
  dash in its place until then with the picks' row as tall as once read with the stand-in's 43 companies, kept while
  they are read again and where that read is refused (6,136 in 84 suites, counted on the
  engineer's machine; GitHub's letter placement counts 2 more)): every tab on a
  desktop and in the phone layout, the
  local stand-in feed (every tab filled, with the hard cases of length and state, and none of it in the built site),
  units and labels (a yield's changes in bp on the watchlist, the same figures as MARKETS; every row's as-of, and at
  three set clocks an index member at today's print while its market trades, by the time its own page gives, and at its
  booked close by that session's date otherwise, on a computer, a phone and in the Home Screen frame; the window, or the day of a figure that is not today's, under every phone change; σ never shown as Σ; headed tables; an older server's answer still read), one
  format (`one-format`: USD/JPY with the same decimals in nine places on both layouts, a yield's level in "%", no
  "11/19", "16-Nov-26", "2026-11-19" or "−0.0" on any screen or tooltip, the glossary's words alike on both layouts), the
  LIMIT UP / LIMIT DOWN chip behind its switch (`limit-chip`, `limit-chip-2`, `limit-chip-3`, `limit-chip-4`, `limit-chip-5`, `limit-chip-6`, `limit-chip-7` and `limit-chip-8`, since L-3: at a set clock where the stand-in 7203.T trades
  at its upper limit, the chip first among the stock page's tags on a computer, in the one-screen layout and in the
  phone layout on two phones, its card with ストップ高, the print in SGT and JST, since when, the limits and their base
  with its close's date, the source and the delay, its box a badge's within 0.1 px, the head and the chart no taller and
  no shorter on a computer (1,440 x 900, scrolling and one-screen, and 1,280 x 720) and the head at most 19 px taller
  in the phone layout, nothing cut at 320 px, a tap on it, and the reach its style sheet gives it (44 px) over no
  figure; in the classic phone layout no chip and nothing of it: at 320 x 568, 360 x 640, 375 x 667 and 390 x 664, at
  the limit and closed at it, the page with the switch on is the page with it off on the same answers, with no tile
  grown for a chip and nothing that opens its card, every word and every element's box the same, and the same rows,
  panels and tiles whole in the first view, the foot of the chart's panel where it was; the chart as tall as with the
  switch off on the same answers, within 2 px, in the Home Screen frame at 430 x 932, 393 x 852, 390 x 844, 375 x 667
  and 320 x 568 and in the phone layout on iPhone 13 and at 320 px, at the limit and closed at it, the head a line
  taller only where the chip takes it to another line. For "the switch off on the same answers" the stand-in feed alone
  reads the switch as on, so that it puts its limit day in as the server sends it to every account: with the switch
  plainly off the local copy's 7203.T has other figures, and its head wraps otherwise. These first views are read with
  the local copy's MOCK PREVIEW bar hidden, as the live site has none: with its 93 to 110 px in the classic layout,
  what the chip pushed out of that layout's first view (the foot of the chart's panel at 320 x 568, a KEY DATA row at
  375 x 667 and 390 x 664) was below the fold with and without it. Then the card's base by
  date before Tokyo opens; the next print off the limit; NVDA, 1306.T and a name whose limits are not known never; a
  close at the limit; KEY DATA's Daily limits line (since L-3b) with the page's own words for the limits of the print's
  session, the chip card's figures, base and day; the session's day named and no "today" before Tokyo opens (Tue 24 Nov
  08:50 JST: 20 Nov's limits, and not known for a name that traded outside them) and on a Saturday (not known for 27
  Nov), on a computer, in the phone layout and the classic layout, and nothing widened by it there at 1,179 x 540,
  1,280 x 720 and 320 px; no "today" or "the day" in any reason's words, in known limits' or in the chip's card closed
  at its limit, for another session; on a computer at 1,440 x 900 and 1,280 x 720, scrolling and one-screen, at S, M
  and XL and at 1,179 x 540, against the same page without it no other label on more lines, every value cell where it
  is and as wide within 0.05 px, no row of live's taller and no row of KEY DATA out of the first view; on a phone's
  screen (`limit-chip-3`: the phone layout at 320, 375, 390 and 430 px, the Home Screen frame at 390 x 844 and
  320 x 568, the classic layout at 390 and 320 px) JPX's credit on the line, nothing of the table outside its card or
  the screen for a five-digit base and a reason, every other value where it is, and a tap that opens the line and its
  reason whole; NVDA and 1306.T without it; WATCHLIST's chip (`limit-chip-4`, since L-3c): on a computer at 1,440 x 900
  and 1,280 x 720 at every text size, at 1,179 x 540 and in the one-screen layout, every row's box, every cell's and every
  figure's place as with the switch off on the same answers within 0.05 px and every word the same, the chip after the
  symbol and inside its cell where it shows, the one-screen line with the name cut and the symbol whole, nothing of
  it seen where it does not fit; in the phone layout and the Home Screen frame at 390 and 320 px the short form under
  the price inside the line's height, no tap of its own: a tap on it and one on the price open the stock page, its head
  with the chip, the classic layout without it; its card the stock page's but "since", by date before Tokyo opens; the next print off
  the limit; NVDA and 1306.T never; EQUITIES' chip (`limit-chip-5` since L-4; since CI-2 `limit-chip-5` its
  sections [7] to [7c], EQUITIES on a computer, and `limit-chip-8` [7d], [7f], [7g] and [7e], the phone's screen, the
  long name at computer sizes, the phone SCREENER's pick and the next print on a computer and a phone): at the same computer sizes every MOVERS and
  SCREENER row's box, every cell's and figure's place and every panel's box as with the switch off within 0.05 px,
  MOVERS' chip at the end of NAME beside the whole name only, SCREENER's Last cell and filter
  line, the filters' "1 of N" and "0 of N" and none on a US list, the sector drawer and the hover card, a 37-letter name
  at the limit in MOVERS and the drawer at text AUTO, S and XL (shown only where it fits whole), the phone SCREENER's
  Limit pick only where it adds no line to the picks with any choice, in the page's faces and with its letters forced wide; in the phone
  layout and the Home Screen frame at 430, 390 and 320 px the short form 1 px under the price's figures, every line
  as with the switch off, no tap of its own; the classic layout without it; the next print off the limit; the switch off as on the live site, and Help's paragraph with it on), the
  stock page (chart marks, performance, statements; its NEWS of headlines and alerts, the document behind each
  statements column, big moves in their sign's colours, a move opened on the phone's chart, a tap on a phone chart,
  5Y and 10Y, the two-column page and a server from before NEWS), an instrument's page (`instrument-pages`: a pair, two
  yields, gold and an index without an EQUITIES page on both layouts with no stock-only line, a yield's figures in bp,
  JGB 10Y from Japan MOF, USD/JPY's events and yen headlines, every instrument name on MARKETS and RATES & FX opening
  its page, NEWS's Currency picker, and a server from before; an index's own instrument page at `#asset/<symbol>/data`,
  which KEY DATA · EVENTS · NEWS on its EQUITIES page opens and Back leaves, never sent on to EQUITIES, and NASDAQ 100's
  EQUITIES page behind its switch, for an account outside the preview list and for the preview account, also on the
  built site in `local-copy`), the two parts IDX-1a-3 adds to every EQUITIES page, that link and the count of the list's
  members priced, each shown only where it makes no head, strip or line taller and cuts no word (`index-room` and `index-room-2`: the seven
  pages at 1440x900, 1366x768 and 1280x720, text AUTO, S, M, L and XL, the scrolling and the one-screen layout, closed
  and INTRADAY, in DejaVu Sans and with every letter 0.5 px wider; `phone-equities`: at 430, 393 or 390 and 320 px in a
  browser's tab, the Home Screen frame and the classic layout, the link's tap area 44 px), where a page opens (`page-top`: a page opened from MARKETS,
  RATES & FX, WATCHLIST, EQUITIES, a headline's company or search starts at its top with its name on a phone and on a
  computer, and Back returns the list to where it stood with its open line, also when the answers come late; on a
  phone's WATCHLIST of eleven names the browser's Back returns the line that was tapped to where it stood, in ten
  fresh contexts of ten, with the list's answers late, and with the market table a second after the names; MARKETS
  the same when the morning note's answer comes a second after the table's; in a browser's tab, the list's answer late
  at each return, NEWS on a phone and MARKETS on a computer where they stood after Back, Forward and Back again, and
  after a second Forward and Back, the name's page at its top each time, then where the reader moved them after Back
  (not where they stood when the name was opened), and NEWS also after a Forward made while Back's hold still waits
  for its list, and after a Back from NEWS to MARKETS, the entry before it, and a Forward to it again, also once the
  reader has moved it (since FOLLOW-2, 23 Dec 2026, and its review: the first Back alone, the next near the top); `nav-hold`: that hold gives way to the
  reader, a wheel or a key while the list is still on its way ending it, and is over once the answers have come, so
  a later move of the page stays; `tab-top`: on a phone, in the Home Screen app's frame, in a browser's tab and in the
  classic layout, a tab other than the one on screen opens at its top whatever set its address, a key 1 to 7 or the
  address itself, as a tapped notification or a script sets it, from a name's page left at 700, both with the answers
  waiting and with the rows drawn before the browser's first layout, and in the frame Back and Forward still return
  each page to where it was left, while in a browser's tab and the classic layout they bring no write of the page's
  place by the page's navigation code; the same tab entered again, another index on EQUITIES and RESEARCH's own
  placing do what they did; a click on the bar that no touch comes before, made inside the hold that a Back starts
  (in the frame and in a browser's tab), opens the tab at its top; and on a computer a key that opens a tab reads
  and writes nothing of the page's place, also from MARKETS after a name's page opened from it and Back (since
  FOLLOW-2's review, 23 Dec 2026: as FOLLOW-2 was first written, one read)), a phone's own Back and its taps (`phone-back`: a name's page's own
  "‹ Back" goes back to the Monitor's entry the page was opened from, also after the page is loaded again, and opens
  MARKETS where there is none, never doing nothing and never leaving the Monitor: on an iPhone SE and an iPhone 13,
  7203.T's page and USD/JPY's as their window's only entry after the source sheet closed by ✕, Help closed by CLOSE,
  or NEWS and the browser's Back, the earlier stock page that a server not answering `stock` yet gets the same, and 7203.T's after another site's page, and a page opened from NEWS whose address is entered again (also after the browser's Back to the page,
  and over Help or its player open), or with Help's or the player's entry on it and neither on the screen, back to
  NEWS at one tap; NEWS's, EQUITIES' and WATCHLIST's lists as
  they were left after a name's page and Back, the page's own or the browser's: the headlines shown after "Show 30
  more" with the one tapped where it stood, and as the screen showed them after its address
  entered again and the browser's Back, or a jump back of two entries, a name opened at once,
  and in the Home Screen app's frame each NEWS entry back where it was left after such a jump, also one
  made while the page is still held for a list that comes late, and one left then by a Back to a name's page, by
  the bar's MARKETS clicked with no touch before it or by a name's page opened then (since FOLLOW-1, 23 Dec 2026; on main too), NEWS's Macro and Results picks, EQUITIES' PERIOD, σ window and open
  driver and its screener's search, picks, toggle and lines shown with the line tapped where it stood, also on an
  index the Index pick carried them to and on the one the browser's Back then returns to, as they stood on the
  screen, a screener sector the other index has not reading All there, and WATCHLIST's PERIOD, a fresh visit from the bar starting at the first choices; and 44 x 44 px or more
  to the finger for each chip of the phone's menu, Help's CLOSE and each source of an opened RESEARCH piece, a computer's as they were (each one's height, its width as its letters, padding and border make it,
  and the rules that size it), with the letters in the middle of each, a source's title of one line too), the Home Screen
  app's frame, every account's (`phone-frame`:
  in the Home Screen app's phone layout the document does not scroll and the tab bar is the last item of a column
  under the page, for an account outside the paper book's preview list, six items in its bar, as for one in it, seven,
  and not in a browser's tab, in the classic layout or on a computer (where the phone layout is not drawn the frame's
  gate follows nothing); CLASSIC LAYOUT in the menu gives the page back to the window and NEW LAYOUT takes it into
  the frame again; so on everyone's six tabs and a company's page, and on the preview account's MARKETS and
  PORTFOLIO, the bar stands on the window's foot and the sticky heads at the top, at the top, middle and end and
  through a long scroll and back by the wheel, a form's sticky foot on the bar, also with the
  window turned, and a piece prints in full; a tab
  opens at its top, Back returns WATCHLIST and RESEARCH where they stood, Forward then shows the company's page at its
  top again and Back from it, scrolled, the list where it stood, tabs left at different places from the bar are shown
  where they were left by Back and by Forward, and at their top once a reload has forgotten the places, every kind of
  sheet holds the page still and
  closes three ways, two sheets open at once (by script: no reader's path to that is known) hold it until the last
  has gone and leave nothing written on html, body or #pscroll, in a browser's tab as in the frame, the paper book's
  order ticket, opened from a book with its title and name box in view, typed into and sized by shares (on an iPhone
  SE's screen too, its size box below the fold typed into above the bar), has no line cut, wider than the screen or
  taller than the frame's room and nothing of it under the bar, ends above the bar at the frame's end with the footer
  after it and Send and the START sentence on the screen together, can be put whole in one view while it is no taller
  than the room under the book's row of views (its top is not asked for at the frame's end: with the START row the
  ticket and what stands under it need 809 px of a 393 x 852 screen's 793-px frame on whole-px letters while Tokyo is
  shut overnight, 792 px as installed), has every control brought whole into
  view above the bar, on a 320-px phone with START's longest sentence too, with the ceiling's block above Send, the
  block and Send put whole in one view on all five screens, and closes by Overview and by Back, the
  page is in the frame before the server has
  said whose it is and that answer moves nothing on the screen, an account that must replace its password gets that
  screen without the frame, the opening plays over the frame, the bar's place included, and the chart of a row of
  MARKETS opened at the screen's lower edge, its tile wholly under the frame's foot, is drawn without being scrolled
  to, and on a 320-px phone's WATCHLIST, in the frame as in a browser's tab, no head's grey words reach past the
  head (IN RESEARCH's break under each other beside its title), the other heads are as they were and nothing of the
  page lies beside the screen; Chromium only, which
  cannot draw the iOS fault the frame is for, nor the
  on-screen keyboard, which on an iPhone covers the tab bar while a box is typed into in the frame), results
  dates (`results-dates`: the day in each company's own market and no time of day, in KEY DATA, on WATCHLIST and in
  NEWS › Results calendar, both layouts; the mark after each date as its source gives it, "conf.", "est." or a dash
  in WATCHLIST's MY NAMES as in RESULTS AHEAD; a stored date more than a day past reading a dash there, as RESULTS
  AHEAD leaves it out; the calendar's row tooltip crediting after a company's memberships the lists read for personal
  use, "(Nikkei · personal use)", "(Nasdaq · personal use)", and no other; on a computer and in the classic phone
  layout the count of companies beside the calendar's picks only once its dates are read, never beside "Loading results
  dates" or "Not read", where a dash stands in its place and the picks' row, with the stand-in's 43 companies, is as tall
  as once read, and kept while they are read again and where that read is refused, since FOLLOW-3, 24 Dec 2026), moves in σ (`sigma-moves`: MOVERS IN σ and the 1D IN σ
  column on both layouts and in the one-screen layout and at XL, sorting within each bar, the stand-in 2.7σ alert, gold's
  stand-in roll day kept out of its 1D, its σ, its volatility and its largest fall, the roll marked on its chart, the
  alert list whole on two phones and at five computer sizes, gold's KEY DATA whole at text L, and a
  server from before; and EQUITIES' 1D σ in MOVERS and SCREENER: each cell its row's figure, its tooltip and its
  fallback, a dash's reason, SCREENER's sort, and no column from a server from before or before the list's σ is
  booked; and NASDAQ 100's Contrib. in MOVERS: its head, captions and tooltips, each cell against its company's share,
  counted once, and its row's 1D, a dash, a merged row as one company, the head's five largest companies drawn and held
  back by each condition, TAIEX's line, and none of it on any other page), MARKETS at the morning hour (`morning`: at 07:10 SGT on a Tuesday the choice TODAY · LAST
  SESSION on the strip and on a phone's cards, the date beside every figure that is not of today in Singapore, "last
  session -2.2σ" under a currency's figure in its day's first three hours and under a pair's and a future's on a
  Monday morning, the day after a name in the table and in a phone line's pill, the room a name cell that carries a
  day keeps for its name, its badge and the day (the one-screen layout at its smallest window at AUTO, 1179×540, at
  1280×720 and 1440×900, and at text L and XL at their least widths, 1507×900 and 1769×1000; the scrolling layout at five
  windows down to 760 px wide; the classic phone layout on two phones), the table's CSV with the marks and
  the day in columns of their own, the heights the strip may take, and a server from before, which shows neither the
  choice nor a day), the phone's first MARKETS screen (`phone-first`: every block above the list at its set height
  in a 375×667 window, on an iPhone 13 and on a Pixel 7, in the machine's fonts and drawn wider, so that the σ cards
  and four whole rows stand above the tab bar; the alert as one line of which only the name is ever cut, its figure
  whole when the alert is new, a σ move and of the day before, in a 375-px and a 360-px window, where "NEW" and then
  the time's day leave the line before the name keeps less than its first letter and "…"; every tap 44 px. 375×667 is Playwright's "iPhone SE":
  that phone's whole screen. With the alert, a fresh note and the install line all showing, four rows need a window
  at least 648 px tall, and a browser on that phone leaves less: by the sums three rows at 647 px, which is not
  measured on a phone; in the installed app, which has no install line, the sums give four rows at 647 px), why a
  market
  is shut and an old price in market hours (`shut-reasons`: "Holiday", "Midday break", "Daily break" and "Closed
  early" under a phone's names, the first two and the last at the start of a page's own chart line ("Daily break"
  there is checked as words by the logic checks, not drawn), a holiday that an opening passes over,
  "Last print 08:40" in amber, the FX panel's "Next read 22:30 SGT: DXY"), the classic phone layout, the sign-in
  screen, creating an
  account by verification email, the manager's accounts list, the
  home-screen line and the sheet it opens, the new-version bar, opening without a connection (the tour's page and film
  left to the network, the app's own page still the one kept, also after the first visit that brings a new worker, the
  app's or the tour's), a server whose database cannot be read or that answers with another error (since DB-R2b, 16 Dec
  2026: the bar at the foot names which, never a slow connection, with the time of the data on screen; MARKETS' as-of
  in the warning's colour; the yield curves asked again as soon as a refused screen is answered, and since BR-1, 20 Dec 2026, a
  refused part asked again at each of the page's refreshes, whatever its own rhythm, and since PF-R, 22 Dec 2026, the paper
  book's reads too, which waited for RETRY or their own turn, five refreshes), a connection lost while the screens show
  their own answers (since NC-1, 20 Dec 2026: the bar says at once when the server last answered the page, where it
  said "No connection." alone, and the paper portfolio's kept book gives the bar its time; the check waits into two
  later minutes so that the time can be told from the first answer's and the reading's, which takes `offline` from
  about 95 s to about 175 s), a page that opens (since OPEN-1, 20 Dec 2026: each panel is asked once where the first refresh's
  health is answered, with its figures or with an error; until then that answer moved the refresh count, each panel that takes the count itself, such as MARKETS'
  table and the alerts, was asked again as soon as health answered, and an answer still on its way was dropped; where health
  gets no answer the count moves as before, so those panels ask again at once), the connection's return (since NET-2,
  21 Dec 2026, `back-online`: an "online" that comes while a refresh is on its way asks health again once that refresh
  ends, where its health got no answer, so the DATA chip is not a ✕ until the next minute; a panel whose request got no
  answer while the connection came back, or whose failure was not yet in hand when it came back, asks again at once
  instead of keeping its kept copy until its own turn, also in the burst of answers let go when the opening ends; since
  NET-2b, 21 Dec 2026, a part the server refused is not asked again at each return of the connection, only at the next
  refresh or where another part it refused is answered: the first answer after a request that got no answer is a return
  of the connection, a refusal too, so until then, where some of the page's requests got no answer and others were
  refused, the two set each other asking for as long as their answers took turns, at each refresh, and from NET-2 also
  as the page opened; in the check, on MARKETS with the alerts and the table never answered and its yield curves and
  charts refused 300 and 600 ms after they are asked, the page of NET-2 made 85 requests in 8 s as it opened and
  82 at a refresh, the page before NET-2 9 and 82, and NET-2b's 15 and 12, in two runs
  each; since NET-3, 21 Dec 2026, the rest of the page follows the connection's return too, where it comes without an
  "online" (a flaky link, Wi-Fi without the internet): health that got no answer while the page's other requests were
  answered is asked again then, once a refresh, where the DATA chip was a ✕ until the next minute; the sign-in's own
  read is asked again then as a panel is, and where the server refused it at each refresh, where until then only an
  "online" asked it again and for the rest of the visit the account chip signed out at its first click and an account in
  the paper book's preview list had six tabs; the paper portfolio's reads ask again then, where they waited for their
  own turn, five refreshes; and an answer cut off while it is read is no answer (held while the opening plays, and the
  connection's return asks for it again), where it was drawn under the opening and waited for the panel's own turn; and
  Help's "The connection bar" says that "No connection." is this device offline or the page's last request to the
  server with no answer, the server unreachable or a part of it not answering, as where one part's route never answers
  the bar says it while the others are answered; since NET-4, 21 Dec 2026, the sign-in's, the sign-up's and the account
  box's requests count the connection as the page's others do, without the hold or the asking again (the reader, told,
  sends again): one cut off while it is read, or not answered, is no answer, said in the page's words ("No connection to
  the Monitor's server") and by the bar, where a cut-off sign-in said "Sign-in failed (200)", one with no answer the
  browser's own words, and the bar said nothing of either (the sign-up's question, asked once as the sign-in screen
  opens, counts its answer once it is read whole and raises no bar where none came, as before, as nothing would ask it
  again); and a request refused with a 401 for a sign-in replaced since it was sent no longer clears the sign-in in
  place: replaced by a new token of the same account (a password change) it is asked again with it, and replaced by
  another account's it is not asked for that account (until then a password changed as the connection came back signed
  the reader out: health, asked at once at that return with the old token, was refused); since NET-5, 21 Dec 2026,
  `back-online-2`, the one order's page of the paper book, the notifications window and its offer on the phone's
  watchlist, the manager's list of accounts and the two search boxes follow it too: where their read got no answer they
  ask again when the connection comes back, and at once, once, where it came back while that read was on its way, where
  until then each asked once: the window and the manager's list said "No connection to the Monitor's server", and the
  order's page "Offline: an order's page needs the server.", until opened again, the offer offered nothing for the visit,
  and a cancel whose answer was lost left the order's page showing WORKING with CANCEL; a read the server refused is not
  asked again then; the order's page keeps no answer through a failed read, saying that it needs the server or that the
  server refused its read until a read gets through, as before NET-5, never an earlier answer it cannot date; while the window is
  open it alone asks again, not its offer as well (each one's answer was a return for the other); Enter in the search box at the top and Enter or
  ADD in the watchlist's add box guess nothing while the names for what is typed are on their way, or could not be
  looked up, where until then a search that failed read as no match and Enter opened, or added, the text typed ("toyota",
  a row of nothing; since FAIL-1, 22 Dec 2026, the server answers a search whose read of Yahoo Finance failed, with no
  name of the Monitor's own found, as one that could not be looked up, 502 "Yahoo Finance could not be read", where
  until then it answered it as no names); the boxes list only the names for what is typed and say when they could not be
  looked up; leaving the box, Escape, a click elsewhere or another tab takes back a waiting Enter or ADD, and names
  asked again at the connection's return open no list over a page the reader has gone on to), a watchlist star
  whose change the server does not save or whose list it cannot read (since WS-1, 20 Dec 2026: after a refusal the list
  is read again and the star shows what it holds, and a line at the foot says what was not saved and why, in the page's
  own words, for six seconds, taken down when a later change of the name is saved; where the list was not read each
  star is a ? in the warning's colour, and pressing one reads the list again, the line saying if it still cannot be;
  the list belongs to the sign-in it was read for; since DB-W1, 20 Dec 2026, a write the server's database did not take
  is said in the server's fixed words, "The Monitor's database could not be written to.", where until then the line
  said "The Monitor's server answered with an error."; since WS-2, 21 Dec 2026, a list that could not be read is read
  again as a panel is, where until then only a star pressed or a name added through the add box read it again: where it
  got no answer, when the connection comes back, "online" or not; where the server refused it, where a part it had
  refused is answered; and either way at each of the page's refreshes; a failure that changes nothing is not told to the
  page, as each telling asks WATCHLIST's own list and feed again, whose answers, each a return of the connection, read it
  again, a loop of a few milliseconds in the check before it; a star pressed while such a read is on its way waits for
  it, a read overtaken by a name's change, whose answer is the server's list, is not used, and the line saying the list
  could not be read goes once it is), a screen with nothing to show because its read failed (since ERR-1, 21 Dec 2026,
  `failed-titles`: the stock page on a computer and on a phone, the page of a server from before it, and RESEARCH's
  document, a note's or a report's, titled "Not found" only where the server says there is no such thing, a 404 or the
  500 "no quote for …" of a server from before ERR-1, and "Not read" for any other failure, no connection, the database,
  the server's own fault or Yahoo Finance, with the answer's words under it; until then the stock page titled every
  failure "Not found", and RESEARCH kept "Loading" over a failure and over the next piece's wait, with the earlier piece's
  words under it; the next piece or symbol opened says its own state from its first drawing on, never the last one's failure;
  the server's fixed words for a failure that is not its database's are in supabase/README.md, ERR-1), a part whose read
  of Yahoo Finance failed (since FAIL-1, 22 Dec 2026, `failed-titles`, on a computer and on a phone: the stock page's BIG
  MOVES "Big moves not read" over "The price history could not be read from Yahoo Finance; it is read again at the
  page's next update.", never "No big moves", a line in the same words under PERFORMANCE for its history and for a
  benchmark's, SHORT INTEREST "Short data not read" for its short interest, never "No short data", with on a computer
  KEY DATA's Short interest "not read", and a line under a FINRA share for it, never the share alone, and WATCHLIST's
  last "not read" for a row whose quote was not read, where a symbol Yahoo does not know has a dash; the same answers
  without their `unread` draw what they drew before; the server's answers in supabase/README.md, FAIL-1), a box with
  nothing to draw because its read failed or is on its way (since ERR-2, 22 Dec 2026, `empty-titles`, on a computer and
  on a phone: EQUITIES' index and DRIVERS, the statistics' six panels, SHORT INTEREST on a Tokyo list and on a US one,
  RATES & FX's pairs, charts, curves and policy rates' history, MARKETS' MOVERS IN σ, table and chart groups, NEWS's
  headlines and results calendar, WATCHLIST's five panels and RESEARCH's list, with the document beside it on a
  computer, say ERR-1's "Not read" over the answer's words where the read failed with nothing on hand, and "Loading",
  with no line, while it is on its way, where they said there was no data or that it was loading over the failure's
  words, some with no failure words at all (SHORT INTEREST's "No short-volume data", "No pairs yet", "No dates ahead",
  RESEARCH's "Select a piece"), and while the read was on its way named the job that fills them as the reason ("No
  headlines" over "The news job runs every ten minutes."); a box whose read answered with nothing for it keeps its own
  words; ECONOMIC CALENDAR, read with events none of which the picks leave, says "No events match" over "Widen the
  impact, the countries or the currency.", and its note says the feed has no upcoming events only where it has none
  (since FOLLOW-1, 23 Dec 2026; on main too: "No calendar loaded" over "The calendar sync runs every hour.", or over a
  kept copy the failure's words, which the bar now gives alone); a phone's note says "1 event" for one (FOLLOW-1's review; on main
  too), speaks of scrolling inside the box only where the box scrolls, more events than it shows at once, and gives the
  count of events only once the calendar is read (since FOLLOW-2, 23 Dec 2026; on main too: it spoke of scrolling over
  any list, also one the box showed whole, as up to ten events on one day on an iPhone 13, and said "0 events" under
  "Loading" and under "No calendar loaded" over a read that failed with nothing on hand), the scroll words drawn in
  the frame the box is sized in (since FOLLOW-2's review, 23 Dec 2026: as FOLLOW-2 was first written, a pick that made
  the box scroll, or stop, drew one frame with the last list's words), and a phone's note under the results calendar
  gives its count of companies only once its dates are read (since FOLLOW-2's review, 23 Dec 2026; on main too: "0
  companies over three weeks" under "Loading results dates", and under "Not read" over a read that failed with nothing
  on hand; a computer's RESULTS CALENDAR said "0 companies" there until FOLLOW-3; in the new layout and the Home Screen
  frame the note, under the list, reads "Yahoo Finance · …" until then), and so does a computer's RESULTS
  CALENDAR beside its picks, and the classic phone layout's, a dash in its place until then, "– companies · Yahoo
  Finance · …" (since FOLLOW-3, 24 Dec 2026, `results-dates`; on main too: "0 companies · Yahoo Finance · …" beside
  "Loading results dates", and beside "Not read" over Yahoo Finance's 502 or no connection; left out, with the
  stand-in's 43 companies at text AUTO with COMPACT off, the classic layout's note was a line shorter until the dates
  came at 55 of the 201 widths from 300 to 500 px (390 px among them), and a computer's at 54 of the 1,200 from 721 to
  1,920 px, every px from 727 to 780, and the list under it moved 16 px when they did); the dash is
  one figure wide, so the note keeps its length for a count of one figure and is one or two characters longer once read
  for a count of two or three (FOLLOW-3 said the dash kept the note's length; its review measured it, 24 Dec 2026): at
  text AUTO with COMPACT off, with 5, 43, 95, 143 and 956 companies the picks' row is as tall while the dates are on
  their way as once read at every 8 px from 760 to 1,920 px on a computer and every px from 300 to 500 px in the classic
  layout, but for 143 and 956 there at 335 to 340 px, where the note takes one more line once read and the row grows
  from 115.4 to 131.4 px, as on main ("0 companies" to "143 companies"); nor does any other head, line or list give a
  count, or say there is none, over a read on its way or failed with nothing on hand, and a computer's UPD gives no
  time until a payload has landed (since FOLLOW-3, 24 Dec 2026, `empty-titles`; on main too: EQUITIES' DRIVERS "0 of 4",
  RATES & FX's FX CHARTS and YIELD CHARTS and MARKETS' four chart groups "0 panels · 12M", a phone's FX and Rates "0
  pairs" and "0 instruments", WATCHLIST's MY NAMES "0 names · times in SGT" with names on the list, RESEARCH's "0 of
  0" and a phone's "0 of 0 pieces", with every kind in its Kind pick "(to be added)", while neither read had listed a
  piece (both on their way or failed, or one read with none and the other on its way or failed), and with one read
  listed and the other on its way or failed that read's count alone, with every kind it did not list "(to be added)":
  the stand-in's six weekly reports "6 of 6" and a phone's "6 of 6 pieces", Weekly listed, and its notes "39 of 39",
  Daily listed, the alert line's list "Last 0 alerts" over "No excessive moves recorded yet.", and MARKETS' yield curve
  tiles "no curve yet" while their reads were on their way; and a computer's UPD, "When the last payload landed", gave a
  time where health got no connection or the server's error and nothing had landed): each count is given
  once its read has answered, a count of none too, and kept while it is read again and where that read is refused, the
  data on hand; a chart head keeps its period and MY NAMES "times in SGT"; RESEARCH's count is "– of –" until both reads have
  answered, and a phone's "– of – pieces", the line kept so that the list under it does not move, at the sizes given below (left out, the search
  row on a computer and a phone's head under the title were shorter, and the list moved as the reads landed, in each
  layout by more the larger the page's zoom, with the stand-in's 45 pieces at text AUTO: with COMPACT off 26.4 px in a
  phone's new layout 240 to 254 px wide, 8.3 from 255 to 350 and 12.5 wider, on its side too, at a zoom of 1, 14.0 in
  the classic layout up to 720 px wide, upright or on its side, and on its side from 721 px as on a computer, on a
  computer 14.4 up to 1,350 px wide, 20.4 at 1,920, 27.2 at 2,560 and 28.7 from 2,700, where its zoom stops at 1.8,
  and with COMPACT on, in its scrolling layout
  12.9 up to 1,350 px wide and 25.7 from 2,700, and in the one-screen layout 11.9 at 1,280 x 720, 13.2 at 1,440 x 900,
  17.6 at 1,920 x 1,080, 23.6 at 2,560 x 1,440, 35.3 at 3,840 x 2,160 and 39.7 from 4,320 x 2,400, where its zoom stops
  at 3; FOLLOW-3 said 12 to 15, and its review 8 to 20 at the sizes it measured; its re-check measured it by size,
  24 Dec 2026); the count stands on a line of its own, under the search box on a computer and in the classic layout and
  under the title in a phone's new layout and the Home Screen frame, and that line is as tall once read with 5, 45 and
  150 pieces as with the dash, at text AUTO, with COMPACT off at every px from 300 to 500 px in a phone's new layout and
  in the classic layout and every 8 px from 760 to 1,920 px on a computer, with COMPACT on every 20 px from 1,180 to
  1,920 px in the one-screen layout, 760 px high (where the list is less than 0.1 px lower once read, with each count),
  and with COMPACT off at every px from 255 to 299 px in a phone's new layout with 45 pieces; in a phone's new layout
  240 to 254 px wide, with COMPACT off, the list stood 18.1 px lower once read with 45 pieces than under the dash
  (FOLLOW-3's re-check, 24 Dec 2026); a phone's RESEARCH says "– of – pieces" under its title while its reads are on
  their way and where they
  failed, where a phone's MARKETS, EQUITIES, RATES & FX and WATCHLIST say "loading…" and then their read's
  failure (NEWS says "times in SGT" throughout), the owner to rule which form they keep; a kind with nothing
  listed cannot be picked, as before, and says "(to be added)" only once both reads have answered; the alert line's
  list says "Loading", or "Not read" over its read's words, as a box does, under a head with a dash for its count
  until its read has answered, "Last – alerts · times in SGT · …" on a computer and in the classic phone layout and
  "Last – alerts · times in SGT" in a phone's new layout and the Home Screen frame, so that the list under it does not
  move when the alerts are read (since the fourth re-check of FOLLOW-3's review, 24 Dec 2026: as FOLLOW-3 was first
  written the head left the count out until then, with no dash, and was shorter at some widths, so that the list under
  it moved when the alerts came, at text AUTO with COMPACT off, as installed: in the classic layout, where the head is
  a computer's over a list 79% of the window wide and wraps over two to seven lines, a line shorter, 12.1 px, at 184
  of the 481 widths from 240 to 720 px, 844 px high (240 to 246, 269 to 290, 320 to 356, 401 to 459 and 593 to 651
  px), read with none, 5, 12 or 50 alerts, and in a phone's new layout and the Home Screen frame, where the head is
  never less than the 44 px of its "Notifications…", 22.0 px from 240 to 269 px, where its words took two lines
  against four once read, and 5.5 px from 270 to 284 px, one line against three, read with 5, 12 or 50, and from 285
  px, where they took one line fewer or as many, not at all; on main the head said "Last 0 alerts" there and kept its
  height): at text AUTO with COMPACT off, as installed, the head is as tall, and the box under it where it stood,
  while the alerts are on their way and once their read is refused as once read with none, 5, 12 or 50 (with 12 and
  50, a character longer than with the dash, its words took one more line only in a phone's new layout and the Home
  Screen frame from 393 to 400 px, inside the head's 44 px), at every px from 240 to 720 px, 844 px high, in the
  classic layout and, with 5, 12 or 50, in a phone's new layout and the Home Screen frame (read with none, a phone
  draws no alert line), and every 8 px from 760 to 1,920 px, 900 px high, on a computer, and as tall as main's head in
  each of those states at each of those sizes, but for the table of the alerts once read in the classic layout, which
  stands below the head's "Notifications…" and so 7.7 px lower than "Loading" at 137 of those widths with 5 alerts and
  139 with 12 or 50, the two more at 695 and 696 px, where a count of two figures takes "Notifications…" a line down,
  under the head's words, as on main, and for the list as a whole on a computer from 762 px wide, whose alert line,
  once it says more than "loading…", goes to the header's next row and takes the list 35.2 px down with it, as on
  main, up to a width set by the line's words: with the stand-in's 5, 12 or 50 alerts to 997 px while it says "NEW
  ALERT" over the newest, raised minutes before, and to 964 px once it says "ALERT", the same alerts two hours older,
  the newest raised that day in both, with none to 820 px and refused to 779 px (every px near each end, every 8 px
  between); with GitHub's letter placement, measured the same way, the head is as tall, and the box under it where it
  stood, in each state at each of those sizes, but for the table of the alerts, 7.7 px lower than "Loading" in the
  classic layout at 136 of those widths with 5 alerts and 138 with 12 or 50 (the two more at 694 and 695 px) and 9.7
  px lower on a computer at 1,664 px, where "Notifications…" stands on a third line (at every px near it, from 1,659
  to 1,665 px with 5, 12 or 50 alerts, and from 1,666 to 1,668 px with 12 or 50, where a count of two figures takes it
  there, 9.7 to 9.8 px), and for the list as a whole, which moves from 765 px to 1,002 px while the line says "NEW
  ALERT" and to 969 px once it says "ALERT", with none to 824 px and refused to 782 px, each as on main; the curve
  tiles say "loading…", as a chart's tile beside them, and "no curve yet" once read with none, on both layouts; and
  UPD gives the arrival of the
  newest payload of the visit, whichever request it answered, and is kept over a refresh where none lands (since
  FOLLOW-3's review, 24 Dec 2026: as FOLLOW-3 was first written it was set only when health's answer landed, and stood
  blank, or at an older time, beside a market table that had landed where health was refused or cut): a payload is an
  answer to `api()` (`web/src/lib/api.ts`) read whole with an ok status and a body that parses as JSON: health, every
  panel's read, the account's own record (`me`), the watchlist's, the paper book's and the notifications' reads and
  writes, search, and the manager's list of accounts; not a refusal (a 404's too), an answer cut off or none, nor a
  kept copy drawn without a connection, nor an answer to `post()` or `authInfo()` there, the sign-in screens' requests
  (a sign-in, a sign-up and the question of how an account is opened), a new password, and the manager's approve,
  enable, disable, reset and test email, which answer the person's action with its outcome (a token, a sent email, a
  temporary password); SHORT INTEREST on a Tokyo list, the results calendar and MY NAMES still say
  "Loading JPX short data",
  "Loading results dates" and "Loading your watchlist" while they wait, and MOVERS IN σ its "loading…"; ECONOMIC CALENDAR and
  the policy rates' table say "Loading" while they wait and keep "No calendar loaded" and "No policy rates loaded" over
  a failure, which say nothing false, until the owner rules on them; a read asked again for the same request after a failure keeps "Not read" while it is on its way (since its review: it
  turned "Not read" and "Loading" by turns, several times a second as the page opened, as the page's other reads answered
  and it was asked again), and NEWS's next category after a refused one says "Loading", never the refused one's failure; the boxes that keep their
  own waiting words are read while they wait, RESEARCH's list and its document pane say "Loading" while the notes are on
  their way after the reports answered with none, and "Not read" when the notes fail, and a phone's EQUITIES head says
  the statistics' failure in place of "loading…" (since its review; on main too: "loading…" over the six boxes' "Not
  read"); another request's answer
  on hand is not the new one's: a category asked after one answered with none says "Loading" while it is on its way,
  where it kept "No headlines" over the news job's schedule for the whole wait (on main too), and the phone's EQUITIES
  head "loading…" while another index's statistics are on their way; and ERR-1's stock page and RESEARCH's document keep
  "Not read" while their read is asked again, as the boxes do, where they turned "Not read" and "Loading" by turns (on
  main too; since its re-check); `ReadEmpty` in `web/src/components/Panel.tsx`, by `emptyOf` in `web/src/lib/failed.ts`;
  `nav-hold`'s key, which ends Back's hold on WATCHLIST while the names are on their way, is held to the line more than 30 px from where it stood (63 px, against 0 px for a hold that does not give way: Back's
  restore stops at the waiting page's foot, 65 px short, the key moves it 40 px, and scroll anchoring takes 42 px back as
  the market table lands; its review), where more than 100 px measured a jump of scroll anchoring, 566 px, that the
  waiting boxes' longer words made room for),
  a piece or symbol opened after another (since STALE-1, 21 Dec 2026, `stale-switch`, on a computer and on a phone: a panel's data
  on hand counts as the answer of the request it answers, `for` in `web/src/lib/useApi.ts`, the request's action and
  parameters as the kept copies are keyed, without `v`, and of no other: where RESEARCH's report 1 was read and report 2
  then answered 404 or 500, the bar said "The Monitor's server answered with an error. Data from <report 1's time>" over
  "Not found" or "Not read", and the stock page the same by symbol, and now says nothing of it, as for a piece opened
  first; where report 3 was read and kept on this device and report 1 read after it, report 3 opened again and refused
  showed "Not read", or slow "Loading" past the 1.5 s wait, and now shows its kept copy with its time, as a piece opened
  first does; a 404, the server's answer that there is no such thing, is never stood in for by a kept copy, after a
  switch, opened first or on hand from the slow wait: "Not found", where a report read on this device and removed since
  showed its kept copy under "The Monitor's server answered with an error. Data from <its time>",
  and since STALE-2 (22 Dec 2026) asked again, its answer slow or failing, whatever the panel drew between, as well,
  where the slow wait drew its kept copy over "Not found" until the 404 came back, at each minute's ask again, and a
  failure after it, or after another piece drawn, drew it under its dated bar (on main too; a failure then says "Not read" over its words). Whether there is such a thing goes by the newest
  answered ask of it, so a late answer of an abandoned ask changes nothing, and a 404 that is the newest answer also
  removes the request's kept copy from the device, as a deleted book's: no other panel, RESEARCH opened again nor a reload
  draws it, and a kept copy of it already on screen goes when it lands, in every panel of the request on the page (RESEARCH
  opened again while it was on its way, an ask the panel left), and a panel asking that request now takes the newest answer
  of an ask it left as its own ask's: a 404 as its own would be (an answer of it on hand stays, under the server's error
  with its time, as through any refused refresh, and the panel is asked again at the app's refresh), an answer drawn fresh, the server serving again where the panel was refused (drawn so, or its refusal landed and not yet drawn, no ask of it on
  its way since), with no ask again for it by that panel or
  the one answered when the server is said to serve again (at the connection's own return a panel whose last ask got no
  answer asks again, as NET-2 has it), a failure still being drawn from the device's read stepping aside for it, and
  held in the panel's memory where the device keeps nothing, as its own answer is (STALE-2's final checks: they drew the removed piece under "No connection. Data from <its
  time>", and the answer stayed off screen until the app's next refresh, on main too); another piece's answer is still drawn while the new one's is on its way, by the panels that draw it (a chart's other period, the news of another category; EQUITIES the last index's statistics, named since STALE-2 by their own list, the strip's count, the currency, the members' credit, SECTOR PERFORMANCE's tooltip, HEAT MAP's size words, the STAND-IN badge and a sector's drawer, MARKET
  BREADTH's history drawn only where it is of that list,
  with MOVERS' contribution
  drawn only over the page's own list, where they named the new index over the last one's figures, on main too), and goes once that one fails with no kept copy, where a chart
  drew the other period's line, the curves the other period's dotted curve and the headlines another category's, under
  the new one's name, with the bar dating them; and the paper book's WORKING ORDERS: a cancel the server answered, then
  a read of the list it refused, or still on its way past the hold, kept the order WORKING with a live CANCEL, and its own
  page the same while its read was on its way, a press there sending a second cancel, and the order now leaves the list
  and its page takes the cancel's answer, with a line that the list is not updated and RETRY where its read was refused;
  since its review, 21 Dec 2026, `stale-review`, on a computer and on a phone: a screen that draws only the answer of
  the request asked now, RESEARCH's report and note and the stock page, says so to `useApi` (`own`, its fourth
  argument), and only there has data of another request no part in the bar: where report 1's kept copy stood for its
  refused read and report 4, kept nowhere, was then on its way, the bar no longer dates report 1, 0.4 s and 2.4 s on
  (STALE-1's own fix, which no check held: it fails on main); a panel that draws the earlier answer until the new one
  lands keeps that answer's part in the bar as it is drawn, whatever request it answers, where STALE-1 as first written
  took it out: NEWS drew All's kept headlines under US Equities with no bar, and now keeps "Slow connection. Data from
  <time>." or "The Monitor's database could not be read. Data from <time>." over them, 0.5 s and 2.3 s on; where this
  device keeps nothing (no IndexedDB: some private windows, or the site's data blocked), a panel's own last 16 answers,
  held in memory by the request as the kept copies are keyed, with the sign-in (`mem` in `web/src/lib/useApi.ts`), stand
  in for its kept copies, where report 1, gone back to after report 2 with its read refused, said "Not read", and is
  now drawn under the database's bar, and since its re-check, 22 Dec 2026, the memory holds only the answers this device
  could not keep (`keepPut` in `web/src/lib/keep.ts` says whether it kept one: no IndexedDB, or an answer too large),
  where each panel held its last 16 answers in every browser, a chart tile one series a period (its logic check: report
  1 answered and kept, its kept copy then gone from the device, report 2 refused, then report 1 again, refused: no
  report); the hover card holds for the visit only a fresh answer, where it held the slow wait's
  kept copy, so that an answer 3 s after the card was shown never replaced it while the card stayed open, and a card
  moved straight to another name begins afresh, where it drew and held the last name's figures as the new one's and
  never read that name (both on main too; on a computer); WORKING ORDERS' hold (1.2 s) starts too when a line over the
  lists comes or goes, where "Not updated", coming 2.2 s after a cancel's answer, and on main "Not cancelled" too, put
  the next order's CANCEL, live, under the press, a press there cancelling that order (checked on a computer: on a phone,
  where a card is taller than the line, the press lands on a row, not on a CANCEL), and since
  its re-checks every line over the lists that comes or goes holds them, each change anew for 1.2 s: the
  markets line, going as Tokyo opens at the page's next drawing, and the book's own "Offline" line, going as the book's
  read lands 3 s after the list's, put the next order's CANCEL, live, under the press (on main too), and a second line
  going 1 s after the first found the rows live less than 0.2 s after it (the hold as the re-check first wrote it,
  measured where the CANCELs stood); a computer's drawer beside the lists, which ORDERS' own lines do not move, is held
  only for the book's line above them all, where the connection's return held its CANCEL for 1.2 s; and where no line
  comes or goes nothing is held, where the hold as first measured held one order's Cancel on a phone as its page loaded,
  and still rows at a drawing after the window had moved them; "Not updated"'s RETRY is a tap of
  44 x 44 px on a phone, where it was 45.1 x 19.6 px; one order's page lists "Cancelled <time> · by you" under its
  acceptance where the cancel's answer stands for its read, where it said CANCELLED over lines that said only Accepted;
  "Not updated" is a refusal's line, never a lost connection's; and a list kept on this device (read with no answer,
  under "Offline") that the server then refused to read again stands under "Not updated" alone, with the time this
  device read it, CANCEL live and the bar giving the refusal's reason, where it stood under "Offline" as well, with
  CANCEL held, and the bar said "Slow connection" over a server that answers; and since its re-check the book's page and
  the list of books the same, on a computer and on a phone: a kept copy that the server then refused to read again says
  "Not updated: this portfolio could not be read again (…). It is what this device last read, as of <time>." and "Not
  updated: your paper portfolios could not be read again (…). The list is what this device last read, as of <time>.",
  each with RETRY and the time this device read it, where it said "Offline" over a server that answers (on main too); and since its final review a list of books shown from this device's copy whose next read is the server's
  paper switch off (404) says "Your paper portfolios could not be read: Paper portfolios are not available yet. Nothing in
  them has changed." with RETRY, where it said "loading…" for as long as it stood (on main too), and on a phone the book's
  "Not updated" line stands where its "Offline" line stood, 16 px from the left and 12 px under the tab row, where it sat
  8 px from the left, 4 px under it; and since PF-R, 22 Dec 2026, `pf-refused`, on a computer and on a phone: a fresh
  answer of the paper book whose next read the server refused says so, where nothing on the page or in the bar did (a
  note saved and the book's re-read refused showed the notes as before it): the book's page "Not updated: this portfolio
  could not be read again (…). It is as of its last read." and the list of books "Not updated: your paper portfolios could
  not be read again (…). The list is as of its last read.", each with RETRY, as ORDERS' list (the book's, coming over
  ORDERS, holds WORKING ORDERS for 1.2 s as its other lines do), and the bar gives the refusal's reason with the time
  of the answer on screen, for the book, the list of books, the new portfolio's form and ORDERS' list, as a panel's
  (DB-R2b); a paper read the server refused asks again at each of the page's refreshes, none
  while it is on its way, and where another part the server refused is answered, as a panel's, never at the connection's
  return (NET-2b), where it waited for RETRY or its own turn, five refreshes, its line and its part of the bar standing
  that long after the server served again; and one order's read that answers it cancelled is the order's state in WORKING
  ORDERS too, as a cancel's answer is, where a cancel whose answer was lost and a read of the list the server then refused
  left it WORKING with a live CANCEL beside a computer's drawer that read it CANCELLED, and on a phone back from the
  order's page, and where no order's page is open the lists show it at the next refresh after the server serves the list
  again, as the lost cancel's line says they will; a deleted book's 404, asked again at each refresh, forgets it once, not
  again each minute, which dropped the list of books' and the form's copies written since, and since FOLLOW-1,
  23 Dec 2026, takes the list of books' kept copy only where it has the book's row, with its own and the form's, as on main
  (the form's facts hold no ids: each rule that kept them kept a stale copy in some order of answers or clocks, the
  deleted book then counted open: FOLLOW-1's review, re-check and closing check): the list's answer at the book's turn, already without it, that landed just before the 404
  went too (on main too), and offline ALL PORTFOLIOS said "could not be read" until the list's next turn; and since
  FOLLOW-2, 23 Dec 2026, a list of books' answer that lands with the row of a book the page has seen gone (deleted here,
  or answered 404) is not kept, in memory or on the device (on main too: the list's answer at the book's turn, read by
  the server before the deletion and landing after the 404, was kept with the deleted book's row until the list's next
  turn, the 404 forgetting the book once, and offline ALL PORTFOLIOS drew the deleted book; FOLLOW-1's second closing
  check), and the book's own answer, or its orders', to a read asked before the book went is not kept either, nor
  taken for the book being back (since FOLLOW-2's review, 23 Dec 2026: as FOLLOW-2 was first written, the book's
  answer read before a DELETE made here and landing after it let the list landing next be kept with the deleted book's
  row; and, on main too, it was kept itself, and offline the deleted book's page was drawn from it); on a phone the list of books' lines stand where the title does, 16 px from the left and 12 px under what is above them,
  its Offline line at the book's 12.5 px (PF-R's review and re-check); an account with no book gets the list's line too,
  over the starts, where it had the bar's part and no line (its re-check); left to the
  owner: holding CANCEL while a read is refused, the lost cancel's line's words, a line on NEW PAPER PORTFOLIO, and a
  guard against identical notes saved twice),
  notifications (with
  the kinds a device receives and its σ line), a tab that fails
  while it is drawn (it says so in its own space; the header and the other tabs stay), the welcome email as its
  reader sees it, a price feed that has stopped (the bar and the DATA chip say so) and an answer kept long after it
  came (`stale-feed`: a row called live then carries no LIVE mark now, its line on a phone follows its market's session,
  and since 23 Nov 2026 every chart tile says the same as its line: MARKETS' tiles, a phone's opened row, a stock's
  page and an instrument's page, never LIVE beside an opening or an old price), the opening, and the 1-minute tour
  (`tour`: the film's bytes, the corrected cut's, and its own boxes, H.264 High, 1080 × 1350, every frame 1/60 s, 58 to
  62 s, no sound, its index first; its page on the dev server and on the built site, on a phone and a computer, edge to
  edge on the phone and up to 560 px on the computer, the captions as text, in a much wider face too, and not starting by
  itself for a reader who has asked for less motion; Help's first row and its PLAY, the film over the Monitor whole
  inside the window at eleven windows and layouts (text S, AUTO and XL, the one-screen layout's floor and XL's least
  window, phones of 320 to 390 px, one on its side, the classic phone layout), Esc and on a phone Back closing the
  player first and Help after it, with no navigation; in the Home Screen app's frame, for an account outside the
  preview list and for one in it, Back,
  Esc, CLOSE and a tap outside closing the player first and Help after it, with the bar on the window's foot and the
  frame where it stood, also scrolled down and with Help opened at a row, and the page scrolling again after, no
  overflow left on html, body or #pscroll; on a phone, in the frame for both kinds of account and in a browser's tab,
  a tap in the 10 px of dimmed page above Help's box closing Help whatever of the page lies under it (a row of MARKETS
  within the finger's reach and not under it, after PLAY and a tap above the film: the tap used to be moved into the
  box there, and Help stayed open; the row under the finger itself; the page at its top), and a tap on the box
  leaving it open and the page behind as it was; and the page's two small taps, "Read the tour instead" and the mark
  with the name, 44 px to the finger on an iPhone 13, an SE and an iPhone 13 on its side, a tap at the top of the
  first's reach opening the words).
  The **layout guard** (`layout-guard`) opens all eight screens at five computer sizes (1280×720 to 2560×1440, and
  1440×900 with small text), at 1440×900 with large text (every screen but EQUITIES, which joins once it is fixed
  there) and on two phones, and a stock's two pages at three more windows (1366×768 and 1536×864 at text L,
  1680×1050 at XL), and fails a publish if a figure is cut, unit and all (past the edge of
  a box that hides its overflow, behind an ellipsis, or half outside it at the top or foot: "-4.8bp" showing as
  "-4.8" is a cut figure), a figure is painted over by another element or clipped by a clip-path (each figure is
  hit-tested where it stands, the page moved down a screen at a time), a chart's axis label runs off its canvas,
  anything scrolls sideways (a phone's statements and wide phone tables do so by design), or a phone tap target is
  under 44 × 44 px, measured on what takes the tap (a drop-down's transparent select, a toggle's reach); the few
  targets the designer listed as still small are printed with the change that fixes them. A stock's statements,
  where they scroll sideways, are walked as a reader moves them (where they open, each press of "‹ earlier years",
  swipes of 40 px each way) on four phones and on a computer at text XL, and every place they come to rest must show
  each period whole, beside the line names and at the right edge. `layout-guard-instruments` runs the same checks on
  five instruments' pages (gold, a future, among them) at the same sizes. The guard also opens the alert list behind
  the header's line once at each size: nothing cut or sideways, and its box inside the window. (Since OFF-5, 20 Dec
  2026, its MOVERS places below, IDX-2σb's and IDX-3c's, are a suite of their own, `layout-guard-2`, in part 2.) And since IDX-2σb (11
  Dec 2026) it opens EQUITIES' MOVERS and SCREENER with the widest figures the lists see (`om_mock_wide`) at eleven
  places, each of which says whether MOVERS draws the 1D σ column there (only where a list has room for those figures:
  the widths are in the data sources' row "EQUITIES' MOVERS and SCREENER: 1D σ"). Where it draws it, at AUTO at
  1440×900, 1280×720 and 1179×540 (a list just above its threshold), at text S at 1112×800 (the same), at text XL at
  1440×900, and in the one-screen layout at AUTO at 1440×900, 1179×540 (the least window that draws that layout at
  AUTO) and 2560×1080, each checked to be drawn as that layout, against the same page, with the same figures, without
  the column (`om_mock_sigma` = "0"): no figure past its cell's side that was not before, NAME and SECTOR at their
  shares, no name or sector newly cut, MOVERS' head as tall and as many whole rows in view, SCREENER's box scrolling
  sideways only where it did before, with each column's room left printed. Where it does not, at text L at 1440×900
  and 1366×768 and at text M at 1280×720: no 1D σ, live's widths, no figure past its cell's side. It also cuts, clips and
  covers figures on purpose with throwaway styles, to show that it fails each time. And since IDX-3c (11 Dec 2026) it
  opens NASDAQ 100's MOVERS with those figures, contributions of ±10.00 and the head's five largest (`om_mock_ndx_close`)
  at ten places, each of which says whether MOVERS draws Contrib. there with 1D σ in the answer and without it (a server
  of before; the widths are in the data sources' row "EQUITIES' MOVERS on NASDAQ 100: Contrib."). With both at text S at
  1386×800 (a list just above its threshold beside 1D σ), at text M at 1920×1080, in the one-screen layout at text S at
  1920×1080 (the same) and in the one-screen layout at text M at 1700×1000 (narrow lists); without 1D σ only at text S
  at 1366×768, at AUTO at 1440×900 and at text XL at 1440×900, and in the one-screen layout at AUTO at 2560×1080 and
  1440×900; at neither at text XL at 1100×800. Where it draws it, against the same page whose rows carry no share
  (`om_mock_weight` = "none"): no figure or head past its cell's side that was not before and none in Contrib., NAME
  and SECTOR at their shares, no name or sector newly cut, each caption on its one line, MOVERS' head as tall (the five
  largest drawn only on its one line) and as many whole rows in view; where it does not, no Contrib., no caption suffix
  and no figure past its cell's side. XL text and the one-screen layout join it once they are fixed. `nothing-cut` checks the designer's findings behind it one by one (whole
  columns at both edges of a phone's statements, pressed back and swiped, short interest at its natural height, chart titles, long headlines under day
  bars, phone search, the watchlist's two columns at the feed's real lengths, curve labels, the header's alert line for every kind of alert),
  in ways that hold at any time of day; and when a closed market opens (`opens`: beside every CLOSED, on both
  layouts and at ten window sizes, at set moments of a set clock: a Friday evening, a weekend, a holiday, a midday
  break, an early close, a session's first minutes on a delayed feed; the FX week by New York's clock; the dollar
  index, the UST 10Y yield and VIX saying when they are next read, never CLOSED; a row with no live price in its
  market's hours saying "open since" only where the Monitor holds that market's holidays; `layout-guard-closed`: the
  layout guard again with the clock on a weekend, when every closed market's line carries its opening); and the room
  the chart keeps at the top of a phone's page of one name (`stock-page` and `instrument-pages`, through
  `e2e/hero.cjs`): at least 290 px whatever the lines after its stamp, the tile growing with its head between 410 and
  540 px and no further than the head needs (and by the line a LIMIT UP / LIMIT DOWN chip adds to its head, so that the
  chart keeps its height beside it: `limit-chip`), at set moments of the same clock (a weekend, a Friday evening, an open
  market), in the machine's fonts and in a wide one, and with every badge, the stamp and the opening forced onto a
  line of its own. These checks read no clock but that one and trust no font: the stamp's line that takes one line
  on the engineer's machine took two on GitHub's, and it carries a date on some days and none on others (the check
  they replace passed here by 2 px and stopped pull request #48 on GitHub on a Saturday).
  **Room, not "not cut"** (`e2e/room.cjs`, since 2026-11-21, used by `morning`, `phone-first` and `install-hint`): a
  check of "nothing is cut" that asks `scrollWidth > clientWidth + 1` passes a text one pixel too wide, which a
  browser already ends with "…" (pull request #49: TOPIX's name cell in the one-screen layout at 1280×720 was 115 px
  of text in 114, passed here by that pixel and failed on GitHub, whose machines draw the same faces about one per
  cent wider), measures nothing on an inline box, and cannot see a part that a box around it hides. The helper
  measures the text itself against the content edge of every box that would cut it, in CSS px, and a check asks for
  a margin: in the machine's own fonts, and in a drawing that is really wider (every letter's spacing 2% of its size
  wider, 3.3% more width in the monospaced figures, about three times what GitHub's machines add; on a phone also
  with every face swapped for the generic monospace). A forced monospace alone widens next to nothing on a
  computer: IBM Plex Mono's letters are 0.600 of their size wide, DejaVu Sans Mono's 0.602, Liberation Mono's 0.600.
  The **paper portfolio** (P-1, on the development servers, where it is drawn switched on unless `om_paper` says
  otherwise) has thirteen suites (`portfolio`, `phone-portfolio`, `layout-guard-portfolio`, `portfolio-accounts`,
  `portfolio-fixes`, `pf-verdicts-forms`, `pf-verdicts-settings`, `pf-preview`, `pf-ticket`, `pf-orders`, `pf-sessions`, `pf-volume` and `pf-refused`), and the one-screen header's three (`header`, `header-sizes`,
  `header-wide`) count six tabs and seven.
  `portfolio` (a computer): the seventh tab at six sizes with the header as tall as with six tabs, in the machine's
  fonts and in a wide one; key 7; with no book,
  three cards and two muted lines, nothing drawn as a disabled button;
  the list and the cap; the statement once (its words read from the engine's file, CONTINUE held until the box is
  ticked, NOT NOW storing nothing) and the three starts created with the defaults their forms showed; the form's
  targets lines, refusals, ladder and trade lists, its width at four sizes with CREATE in view, a draft, the errors;
  a book's Overview with no figure P-1 does not hold, fixed rows without a control, a change with its reason, the
  pending value and HISTORY, the targets' window on 21 Nov and 15 Dec, notes, renaming, delete after typing the name,
  a second account seeing nothing; the page's own calls answered by the suite (a server with its switch off, the
  statement first, a refusal); and the change form's date after 17:00 New York passes with the page open.
  `header` (a computer; the designer's rule of 22 Nov 2026 for the one-screen header, revision 2, its check A.7): the
  one-screen header's rule (one row from a layout 1,310 × 560 with a 103-px margin in both letter placements, six tabs
  and seven; the search box 88 px with the focus; ≡ holds text size, COMPACT, FULL and the account) and key 7 in FULL.
  At 16 windows and text sizes from a layout of 1,310 × 560 (the floor's heights among them) the header is one row; the
  alert line's holder is at least 103 px wider than the line's longest promise (a lit stock move of "+12,345.6%"
  intraday and at close, a σ move of "-12,345.6σ" and a news alert, each with a long name, the chips at their longest),
  twice the largest difference the designer measured between the two letter placements; in each state everything but
  the name stands whole, the name's box is at least its promise (its first 8 characters and "…", or the whole name
  where that is narrower), "USD/JPY", "S&P 500", "TOPIX" and "Nintendo" stand whole, and no part has had to leave; the
  focus, a typed letter with the results list and a 33-character query move nothing and scroll nothing sideways; the
  menu is inside the window with nothing cut and closes on Escape (the focus on ≡), a second press, a press outside
  and the focus leaving it ("/" puts it in the search box, whose list it never covers); FULL from it hides the header
  and Escape brings back one row; under 1,310 × 560 COMPACT gives the scrolling layout and its chip says why; outside
  the one-screen layout the row is as before; DejaVu Sans forced changes none of it; with DejaVu Sans and 0.9 px more to
  every letter, or 2 px more in the Monitor's own faces, every part the line shows stays whole and the name keeps its
  promise, the fit letting the label go first; with 7 px more the layout is refused for that window and text size
  (COMPACT's chip says why), and another window size tries again, while that window and text size stay refused for
  the page's life, also with the face file the refusal's layout asks for held until the window is back at that size
  or for 3 s, whichever is first, and with each new window size reaching the page 1 s after it is asked for; with
  the page's faces 2.5 s late and every
  letter 3.8 px wider it is not refused (the fit refuses only once every face has loaded, and takes back once a
  refusal a later font load proves wrong); the fit's trace on `#alerts` names what it found cut before its steps; and
  in a browser that draws classic scrollbars, at the floor's five windows, no tab, menu, list or Help makes the page
  scroll up and down, so no bar takes the row's width. `header` runs the AUTO windows, the floor and the layouts outside it, `header-sizes` the same checks at
  the text sizes and the floor's heights, `header-wide` the wider drawings, the last step and the scrollbars (in one
  suite they passed the runner's six minutes).
  `phone-portfolio` (an iPhone SE, an iPhone 13, a Pixel 7): the seventh bar item with
  every label inside its item in the machine's fonts and in a wide one, the current label alone at 320 px; the
  statement's sheet; the form's start, Review and sections with 16-px inputs and Review and Create above the bar at
  every scroll position, Review naming the Reference the book will have; a book's head, views, change sheet, notes and
  delete; every tap target 44 px on 23 screens.
  `layout-guard-portfolio`: the layout guard on the list, the three forms and the three stand-in books' Overview and
  Settings at its eight sizes, each measure counted only where the screen named is the one drawn (not "No such paper
  portfolio", "loading…" or a failed tab). All three set the page's clock (`om_mock_now`) and never read the machine's.
  `portfolio-fixes` (round 3b, 22 Nov 2026: the second review of P-1 by the designer's Part B): a form's default name
  free by rule ("… · 2") and a refused field said at once; a book made at 04:30 SGT on a Sunday, whose head, card and
  lists read "created 22 Nov 2026", its SINCE "Sat 21 Nov 2026", the heads that hold a book day "a day ends 17:00 New
  York", CHANGE "In force from Mon 23 Nov 2026, 06:00 SGT", and every moment on its screens with its zone; the targets'
  window with its opening moment on the tab, in Help and on NEW PORTFOLIO; notes typed while one is saving, SHOW ALL
  only where the text is drawn on more than eight lines, a failure's sentence gone once the connection is back; a
  phone's name field and rows at 360 px; the server's paper switch off; the "can trade" line and the funding row; and
  every CSV named by the day in Singapore, a paper book's by its name.
  `portfolio-accounts` (the sign-in server): what the page keeps belongs to the account that signed in. A second
  account signed into the same tab through the page's own SIGN OUT (and SIGN OUT AND CONTINUE) is shown nothing of
  the first one's form; an expired sign-in keeps the form for the same account; nothing of a book is written to the
  device for a sign-in that is not to be remembered, nor from an answer that arrives after sign-out, nor of a deleted
  book, while the list of books answered just before its 404, already without it, is kept (since FOLLOW-1, 23 Dec 2026; on main too: the 404 took it as well), while the form's facts go with the
  404, as on main, from memory at once whether the device's store answers or not (FOLLOW-1's review), and the list's
  answer read before the deletion, the book's row in it, that lands after the 404, or after a DELETE made here and
  ALL PORTFOLIOS' own read without the book, is not kept (since FOLLOW-2, 23 Dec 2026; on main too: it was, until the
  list's next turn), nor, a book deleted here while its turn was on its way, the book's own answer read before the
  deletion, landing before the list's on the device for a remembered sign-in and after it in memory for one that is
  not, offline ALL PORTFOLIOS then drawing no deleted book and the book's page no copy of it (since FOLLOW-2's review, 23 Dec 2026; on
  main too: the book's answer was kept, and as FOLLOW-2 was first written it let the list landing next be kept); a create whose answer
  was lost announces no book that was not made.
  `pf-verdicts-forms` (after the verdicts of round 3b): one draft per start and account, the settings changed from the
  defaults listed, a name shown as it will be stored, and no line over the page after CREATE. `pf-verdicts-settings`:
  a book's change form with what is pending under what is in force and a take-back recorded as one, a form sheet's foot
  that does not scroll, GO TO under the header lighting the section in view, and RE-SET FOR NEXT YEAR.
  `pf-ticket` (P-2.1, 23 Nov 2026, with the stand-in preview account and the page's clock set): BUY / SELL on a book's
  strip opens the order ticket at the right of Overview, under the preview line, at C1 and at XL; a Tokyo name by shares
  (1,050 → 1,000, 50 not placed) and by % of capital, a US one by an amount (USD 1,000,000 at 187.30 → 5,339 shares,
  USD 5.30 not placed), each with its last print's time, age and source; a share count that is not whole (10.5, 0.5)
  refused in words, with no size beside it; the sides a book with no position allows; a stopped feed's print too old
  to size an amount on; a future refused in words; a server of before the ticket; and on an iPhone 13 and an SE the
  ticket as a page of the book, 16-px inputs and 44-px taps, on a weekend's dated print and with a wide font, nothing
  of the ticket off the screen. (On a 320-px phone a long figure typed in the size box scrolls inside it: a later fix.)
  Since the night review of 23 Nov 2026: the way a figure is sized is the way the menu shows, on a computer and an
  iPhone 13 (N1-1: on the yen book, after "Amount in USD" for NVDA, 7203.T shows "% of capital" and sizes 2 as 2% of
  capital, 66,900 shares, not as JPY 2; NVDA again keeps "% of capital"). On a computer, scrolled half-way and to the
  end at 1440x900, 1280x720 and 1440x900 XL, the ticket stands under the header with its head, ✕, NAME and LOOK UP in
  view and taking the click; at 1280x720 XL, where it is taller than the room under the header, it is held to that room
  and scrolls inside (L2-1). Since P-2.2 the ticket is taller by SEND, and at the page's very end, where the end of the
  book's page and the footer leave less room than the window, it is held to that room too: its head stays under the
  header there at all four sizes (before, a ticket as tall as its room was lifted under the header by the page's end). Since
  P-2.4a the ticket is taller by three rows (the average's line, the rate, the pace): at 1440x900 XL too it is then
  taller than the room under the header half-way down the page, is held to it and scrolls inside, its last line coming
  into view by scrolling it; at 1440x900 and 1280x720 at the text size a page opens with it stands whole in the window,
  as before.
  `pf-orders` (P-2.2, 24 Nov 2026, the stand-in preview account, the page's clock at Tue 24 Nov 2026, 10:30 JST): on a
  computer at C1 and XL, SEND, the ticket's only filled button, places an order ("Paper order accepted · Buy 1,000
  7203.T" at the foot, the moment of acceptance in SGT with the exchange's own time, New York's own day where it is
  another); ORDERS as a page of the book under the preview line, WORKING ORDERS and ORDER LOG with ACCEPTED, SIDE, NAME,
  SIZE AS ENTERED, ROUNDED and STATE; one order at the right of the lists (460 px, read-only) with who did what and
  when, its size as entered and as rounded and the sizing price with its time, its age at acceptance and its source,
  the lists beside it whole at XL; Cancel, from the list and from the order. A double tap, a slow server, an answer
  lost on its way back and a ticket changed with its request id kept place one order each time. Offline, signed out
  and refused each say so in the designer's words, with the ticket kept across a reload (and one kept by another
  account dropped when the ticket opens); a cancel offline and
  refused; a book with no order; another account; and a stand-in server of before orders (the ticket without SEND,
  ORDERS saying where it stands). On an iPhone 13 and an SE, once with a wide font, and on an iPhone 13 in the Home
  Screen frame: Send paper order (52 px), Orders as a page of the book with cards and rows of three lines, Cancel a
  44-px tap, one order as a page of its own, nothing cut and no sideways scroll. And the two findings of the checks of
  30 Nov 2026, on a computer and an iPhone 13: a SEND whose answer is lost says "No answer from the server: the order
  may have been placed. ORDERS shows it if it was; SEND again places no second." (not "Offline"), ORDERS shows the
  order and a second press places no second; and a second press where CANCEL was, 150 ms after the first with a server
  that answers at once and 600 ms after with one that answers after 300 ms, finds the next order's CANCEL pressed in
  and cancels nothing: every CANCEL stays pressed in for a little over a second after a row leaves WORKING ORDERS
  (measured, a second or more), and after that a press there cancels the order standing there and no other.
  `pf-volume` (P-2.4a, 30 Nov 2026, the stand-in preview account, the page's clock set): under the ticket's name the
  line of the name's average daily volume, each figure worked out by hand beside its check ("avg daily volume (60d)
  25.0m sh · 60 sessions to 20 Nov 2026 · Yahoo Finance daily bars, unofficial · splits not read yet"; three sessions
  of none among 60 of 1.0m, 0.95m; three sessions missing from the feed, "57 of 60"; a session that is still the
  feed's newest bar, "not counted yet"); the row of the order's own rate (20 to start, 5 to 20) and under it the
  sessions the order needs ("sessions to fill at 5% of avg daily volume (60d): at least 5 (E) · at most 1,250,000
  shares a session"); a rate of 4, 21, a word or none cannot be sent, and the sentence stands above SEND; the rate as
  typed survives a reload; the accepted order says its rate and the stand-in store keeps it with the order, the order's own page says the
  rate and the average in the same words, and the ticket's line of the position then says only "position: none
  (nothing fills yet)"; a name
  listed 12 sessions ago, and one whose bars cannot be read, cannot be ordered and no figure is made up; a stand-in
  server of before this step (the ticket says the average is not on the server yet, offers no rate, and SEND places
  as before); on an iPhone 13 and an SE, once with a wide font, the same rows with nothing cut, no sideways scroll,
  the rate's box 48 px tall beside its label in 16-px figures, and what each row adds to the ticket in px; no page
  says a fill.
  `key-volume` (A7, 8 Dec 2026, the same stand-in bars and account, the page's clock set): a stock page's KEY DATA
  gives the ticket's average daily volume (60d) for the same name at the same clock, in session and in PM A's four
  cases (three sessions of none, 7.6m; three missing, "57 of 60"; after a close, "59 of 60" with the ended session not
  counted yet; a name listed 45 sessions ago, the mean of 45; and none under 20, in session and after a close, where
  the ended session is named as not counted yet), with the row's tooltip in those words, Volume today's per cent and a
  Tokyo name's short interest (JPX's) in days of the same figure and the value over the same sessions; a name listed
  elsewhere keeps the old rule and says so; on an iPhone 13 and an SE in the phone layout, and on an iPhone 13 in the
  classic one, a tap on the label opens the words and Volume today's per cent is of the same figure, and the label's
  tap target adds no line and moves no row, yet is 44 px tall on the screen, in this machine's fonts, in DejaVu Sans
  and with every letter 0.5 px wider; a stand-in server of before A7 (no rule in its answer) gets the old rule's
  words.
  `pf-sessions` (P-2.3a, 30 Nov 2026, the stand-in preview account): the ticket's START line for a Tokyo name
  (7203.T) and a New York name (NVDA) with the page's clock set in and out of each session: Tokyo open, its lunch
  break ("Tokyo is in its lunch break: from the afternoon session, 12:30 JST · an order can start to fill on the 12:31
  bar, not on the 12:30 bar"), its afternoon, its last minutes (what is not known, in words), New York open, a weekend,
  Tokyo's holiday of Mon 23 Nov 2026 ("Tokyo is closed (holiday): from Tue 24 Nov's opening auction, 09:00 JST · an
  order can start to fill on the bar after the session's first (which minute that is is not known)"), the eve of
  Thanksgiving, and New York's half day of Fri 27 Nov 2026 in
  session and after its 13:00 ET close; in the warning colour whenever the market is not in a session, SEND still to
  be pressed, nothing cut. An order sent on Tokyo's holiday says the ticket's sentence when it is accepted, over the
  lists of ORDERS (one line for each market with a working order) and on its own page; cancelled, its line goes; an
  order sent in a session has none. A SEND whose answer is lost and is pressed again shows the one order accepted, with
  the same sentence; an order accepted at 12:29:30 JST, in Tokyo's lunch break, says what it waits for until 12:30 and
  no longer in the first seconds after it, when the ticket's own line reads "from the next 1-minute bar" (a computer
  and an iPhone 13: the two findings of this step's checks of 30 Nov 2026). A stand-in server of before this step: the
  ticket says the line is not on the
  server yet, SEND still places, ORDERS reads as before; one of before orders draws no such row. On a computer at C1
  and XL, on an iPhone 13 and an SE, once with a wide font: no sideways scroll, the preview line first.
  `source-lines` (round 3b, the designer's B.0.3 and B.1): every panel head's source line drawn whole or in its short
  form, never cut, at six windows and in a wider face, also as the window is resized; "personal use" whole, opening
  Help at its paragraph (in FULL too), and on a phone a space on each side of its dot; JPX's calendar named with
  "(personal use)" on Tokyo's holiday; TOPIX's PROXY badges and Help's rows saying what is read; and (IDX-1a-2) on all
  seven EQUITIES pages SCREENER's members line with its publisher, its date (the Nikkei 225's none) and the unit, on a
  computer (closed and INTRADAY, the scrolling and the one-screen layouts, and with a server that sends no date) and on
  a phone at 390 and 320 px with its card, "personal use" only on TOPIX, NIKKEI 225 and NASDAQ COMP, and a stock's
  credit as before.
  `source-lines-fit` and `stock-line` (sections [9] and [10] of `source-lines` until the check of fix part 4, 23 Nov
  2026, split off and widened, each suite under three minutes): on EQUITIES in the one-screen layout, every head on
  one line, taking no whole table row and no chart height from the live site's (the market open and closed, TOPIX and
  the three indices whose names are a STAND-IN, KOSPI, NASDAQ COMP and SHANGHAI COMP, at 1280×720, 1179×800, 1114×800
  S and 1769×1000 XL, and in DejaVu Sans), with every badge of its whole line whole in it (`source-lines-min`, split
  off from `source-lines-fit` in batch 7a to keep each under three minutes: at the least window of each text size, in
  session and on a weekend whose turnover time carries its day, every minimal form keeping what each short form keeps,
  FLOW BY SECTOR its currency, the heads whose panels draw the 1W to 12M columns their close, a net flow from another
  pull its date, each head's tooltip with a badge's word apart from its neighbours and the INTRADAY badge apart from
  the word after it); and a Tokyo stock's index memberships credited on the line itself, and for
  fifteen names, real-world ones and far longer ones, at the least window of each text size, the line never cut, its
  symbol, sources, credit and "personal use" never left out (its industry, then its sector, then its exchange go
  first; on the head's second line it takes back what fits there), in the scrolling and the classic phone layouts the
  credit adding at most one line to the head, and in the classic phone layout, for names of 37 to 51 characters at
  320 and 390 px, the line on a row of its own under the name with every part that is never left out whole inside the
  window and the panel, no part split over two lines, and a name wider than its row ending with an ellipsis inside the
  panel, its tooltip whole. Since DB-R2a (14 Dec 2026, `[DBR2a]`): a stock whose sector, industry and memberships, short
  data or daily limits could not be read from the Monitor's database (the mock's `om_mock_unread`) says "sector,
  indices not read" on its head ("sector not read" under the name in the phone layout), "Short data not read" in SHORT
  INTEREST and "not read" on KEY DATA's Short interest and Daily limits lines, its head never taller than with its lists
  read, in the classic phone layout and the phone layout at 320, 375 and 430 px in AUTO and XL.
  `portfolio`, `phone-portfolio` and `source-lines` also check the "personal use" lines, which are live on the published
  page, and `local-copy` opens the built site on both layouts to check the state the page's switch says: with it off,
  for an account outside the preview list, a server of before the preview and nobody signed in, six tabs, no
  "PORTFOLIO" or "Portfolio" anywhere, `#portfolio/new` showing MARKETS, no portfolio route asked and the screens' file
  never fetched; for an account in the list, the seventh tab, the form from the screens' own file, and the preview
  line; opened once more as the Home Screen app opens it (an iPhone 15 Pro's whole screen), the Home Screen app's
  frame on for each of those signed-in accounts, whatever the server says of the preview, and off for nobody signed
  in, in a browser's tab and on a computer; and no file of the portfolio's stand-in books among the published files.
  `pf-preview` draws the preview on the
  local copy (`om_paper = "preview"`): the line first on every screen of the tab, the whole sentence on a computer, one
  line in a 44-px tap on an iPhone 13 and an iPhone SE (and whole, in its tap, with a wide font forced) that opens the
  sentence in a sheet, the statement still asked at the first CREATE, Help's Preview row, the classic phone layout, and
  no line, or no tab and no screens' file, in the other two states; and on a computer in the scrolling
  layout, the preview's seven-tab header as tall as everyone's six-tab one, the search box on the row it has with six
  tabs, at 1280x720, 1366x768, 1440x900, 1536x864 and 1920x1080 and at text S, M, L and XL, with the stand-in's alert
  and with the alert line at its longest, every tab name whole and the box and its words as everyone's (L2-2).
  `cd web && npm run e2e` starts the test servers it needs and runs them all, up to three suites at a time (two of
  the dev servers' and one of the built site's, whose suites queue behind each other): about
  28 minutes on the engineer's machine (the whole run for the 84 suites and 6,136 checks of P-2.1, the Home Screen
  frame, slice 11, W-1, P-2.2, P-2.3a, L-3, P-2.4a, L3-T's split of `limit-chip`, L-3b and its fixes, NAV-TOP, L-3c, L-4, IDX-1a-2, IDX-1c, L-5, IDX-1a-3, A7, L-6, IDX-4b and its fix round's split of `standin-words`, OFF-1's split of `index-room`, IDX-2σb, IDX-3c, OFF-2's checks in `header-wide`, DB-R1's in `offline` and `stale-feed`, C1-FIX's in `sigma-moves` and `phone-equities`, DB-R2a's in `stock-line`, DB-R2b's in `offline`, OFF-3's in `offline`, WS-1's in `phone-rates-watchlist-stock` and `accounts`, HB-1's in `stale-feed` and NC-1's in `offline` and `portfolio-accounts` and OFF-5's split of `layout-guard` and BR-1's check in `offline` and DB-W1's in `phone-rates-watchlist-stock` and OPEN-1's in `offline` and NET-2's `back-online` and NET-2b's, NET-3's, WS-2's and NET-4's checks in it and ERR-1's `failed-titles` and NET-5's `back-online-2` and STALE-1's `stale-switch` and its review's `stale-review` and FAIL-1's checks in `failed-titles` and ERR-2's `empty-titles` and STALE-2's `stale-review-2` and PF-R's `pf-refused` and PHONE-1's `phone-back` and FOLLOW-1's checks in `pf-refused`, `portfolio-accounts`, `empty-titles` and `phone-back` and FOLLOW-2's in `pf-refused`, `portfolio-accounts`, `empty-titles`, `page-top` and `tab-top` and CI-2's split of `limit-chip-5` and FOLLOW-3's checks in `empty-titles` and `results-dates` together is not timed in one run: GitHub runs every suite in both placements
  (since slice 8), and since that was calibrated (pull request #55) the engineer runs only the suites a slice touches;
  `phone-frame` took 195 to 237 s with its 7 more checks of the order ticket, in five runs with other work on the
  machine (the one-minute load 1.6 to 13.9 at a run's start or end; not timed on a quiet machine), 184 to 195 s
  since it goes Back and Forward between tabs (150 to 154 s as every account's
  frame, 120 to 129 s before that), `tour` 128 to 131 s since it taps above Help's box (107 s before that, and 85 to
  88 s as slice 11's new suite, before it opened the frame for both kinds of account), P-2.2's, `pf-orders`, 70 to
  73 s, P-2.3a's, `pf-sessions`, 136 to 138 s, and P-2.4a's, `pf-volume`, 57 to 65 s with its 7 more checks (three runs as installed beside other
  work on the machine; 64 s on whole px); L3-T's two halves of `limit-chip`, `limit-chip` and `limit-chip-2`, 154 to 174 s and 149 to
  165 s (three runs as installed and one on whole px, the one-minute load 5.5 to 14.9; 299 to 302 s as one suite); since L-3b, with its KEY DATA checks on a computer measured against the page with the line hidden in the same
  window, `limit-chip` 97 to 102 s, `limit-chip-2` 139 to 150 s and its third part, `limit-chip-3`, 70 to 78 s (three runs
  as installed and one on whole px, the load 2.3 to 7.9); since L-3c, `limit-chip` 162 to 176 s, `limit-chip-2` 81 to 91 s
  without WATCHLIST's checks, `limit-chip-3` 71 to 76 s and its fourth part, `limit-chip-4`, 93 to 97 s (three runs as
  installed and one on whole px, the one-minute load 1.2 to 5.4 at a run's start); the whole run of P-2.1's 55 suites and 3,319 checks,
  `pf-ticket` then 23, took 2,421 s with the browser's own letter placement and other work on the machine, before three
  suites' lines were brought to the ticket's door, `pf-ticket` 30 s; slice 9's 53 suites and 3,290 checks took 2,061 s as installed,
  its new suite, `pf-preview`, 40 to 50 s; slice 8's 53 suites and 3,277 checks 1,987 s, its new suite, `letter-placement`, 5 to
  11 s; both with other work on the machine; batch 7a's `source-lines-min` took 101 to 107 s beside the others;
  1,631 s as installed and 1,677 s with GitHub's letter placement on 23 Nov 2026 for 51 suites and 3,230 checks, after the check of fix
  part 4; 1,666 s and 1,659 s for the 49 suites and
  3,195 checks after the check of fix part 3; 1,781 s and 1,721 s on 22 Nov for the 49
  suites and 3,179 checks after the final review of pull request #50; 1,687 s and 1,601 s for the
  49 suites and 3,156 checks before it, which took 1,247 s on GitHub; 1,206 s for the 43 suites, with `header`; 1,204 s
  for 42, with `portfolio-accounts`; 1,169 s
  late on 21 Nov 2026 for the 41 suites, with `nav-hold` and the wider
  drawings of the fixes after that day's checks; 1,136 s for the 40 suites with the paper portfolio's three; 1,029 s
  for the 37 suites and 2,337 checks before them, which took 977 s on GitHub; the 34 suites and 2,052 checks before
  that day's first three new suites took 14.5 minutes there and 13 on GitHub). `node e2e/run.cjs offline` runs one suite. Suites and servers are listed at the top of `web/e2e/run.cjs`.
  On GitHub the publish runs them in four parts (`node e2e/run.cjs --part=1`, `--part=2`, `--part=3` and `--part=4`;
  `node e2e/run.cjs --list` prints each part's suites in the order they run and starts nothing): part 1 is the runner's
  `PART_ONE`, part 2 its `PART_TWO`, the built site's suites among them, part 3 its `PART_THREE`, and part 4 every suite
  in none of the three lists, so a suite added to the runner later runs in part 4 until it is placed in a list (three
  parts from 8 Dec 2026, part 3 then every suite in neither of the first two lists; four since CI-2, below). The runner
  stops before it starts anything when a suite is in no part or in two. Parts 1, 3 and 4 run two suites at a time,
  part 2 three (the built site's one after another beside two others). Since slice 8 (23 Nov 2026) each part runs in
  both letter placements: eight jobs of `deploy-web` (six until CI-2), each with its own 30-minute limit and all eight
  needed for a publish. `test`, `test-2`, `test-3` and `test-4` run in the browser's own placement, GitHub's
  (`E2E_PLACEMENT=github`); `test-installed`, `test-2-installed`, `test-3-installed` and `test-4-installed` with
  `E2E_PLACEMENT=installed`. In one job the browser checks took 25 min 17 s of its 30 (run 45080955695, 22 Nov 2026,
  23:01 to 23:27 UTC), so they ran in two parts from then; on 1 Dec 2026 part 2's jobs took 25.6 to 30.2 min and
  part 1's 14.2 to 17.6 (runs 46674226602, 46685321328, 46709159864 and 46714674187), and on the last, main's,
  `test-2-installed` was stopped at its 30 minutes with 41 of its 42 suites passed, so the site was not published.
  Since 8 Dec 2026 the suites of that part 2 are spread over parts 2 and 3 by those runs' times: with each suite's
  slowest time in their 16 browser jobs, in the runner's own order and lanes, a part's suites take an estimated
  15.5 min (part 1), 15.3 min (part 2) and 14.4 min (part 3) (before IDX-1a-3's new suite `index-room`, A7's
  `key-volume` and L-6's `limit-chip-7` joined part 3: `index-room` took 219 s as installed and 213 s with GitHub's letter placement on the
  engineer's machine on 8 Dec 2026, beside other suites, `key-volume` 101 s and 120 s there the same day, and
  `limit-chip-7` 151 s and 188 s), and a
  job some 30 s more for its set-up (up to 4.5 min in those runs) and, in `test`, the logic
  checks (at most 32 s). On GitHub the six jobs took 12.4 to 15.6 min in run 47971891645 (PR #90) and 11.9 to
  16.1 min in run 47974179056 (main, 8 Dec 2026), set-up included. A part that grows towards its 30 minutes is
  split again; its limit is not raised. On the engineer's machine with GitHub's letter placement the two parts of
  23 Nov 2026 took 951 s and 817 s (after the check of fix part 4). In pull request #101's run 48410824028 (9 Dec
  2026) IDX-4b's new suite `standin-words`, then in part 3, started there beside `index-room`, each drawing four pages
  at once, each in its own context, and in both of part 3's jobs both were stopped at a suite's six minutes, and again
  on the second try, which the runner starts at once in the same lane, so beside the other's second try (each suite's
  line came 720 s after its start; the jobs took 28.1 and 28.4 min of their 30). `standin-words` had passed 70 of its
  111 checks, its computer's and its phone's sections, and was drawing TAIEX's head at every width; `index-room`
  prints its checks only when all its 41 layouts are done, so its 0 says only that it had not ended. They were slowed,
  not stuck; on 9 Dec GitHub's runner fell further behind the engineer's machine the more cores were busy. In main's
  run 48345681979 the 39 suites of parts 1 and 3 that ran clear of a suite drawing four pages at once, there and on
  the engineer's machine on 9 Dec, took 0.98 to 1.03 times their time on that machine (summed by part and placement),
  and `index-room`, which alone keeps on average 3.2 to 3.3 of that machine's four cores busy, 1.22 to 1.29 times (151
  and 155 s). In #101's run, beside `standin-words`, it took more than 360 s, where the two side by side took 182 s
  and 243 s on the engineer's machine on 9 Dec as installed (the cores 99% busy while both ran; alone 105 s and 179
  s): 1.98 to 2.05 times as long, by where the two stood at six minutes (`index-room` had not ended, here at 182 s;
  `standin-words` had ended its phone's section, here at 175 s). #101's runners were also slower than main's in part 1
  (its suites summed 9% and 13% longer by placement; part 2's 4% shorter and 6% longer). Fewer cores here do not
  simply give GitHub's times: on three cores the two took 246 s and 311 s (9 Dec), on two 510 s and 583 s (10 Dec,
  when the machine took 1.29 times as long for `index-room` alone, 135 s against 105 s; at six minutes `standin-words`
  had passed 42 checks there); GitHub's runner lay between. Neither memory (at least 11,113 of 16,087 MiB available in
  every such run here), nor a third suite (part 3 has two lanes; a stopped try's browser was gone within 2 s here),
  nor a wait that timed out (no ✗ or error in `standin-words`' second try) shows any part in it. So since IDX-4b's fix
  round the file's checks are two suites, as `limit-chip`'s are, with no check added or left out: `standin-words`
  (STAND-IN on a computer and SHORT INTEREST, 46 checks) in part 1, where no other suite drew more than one page at
  once then (since OFF-1 `index-room-2` does, starting long after `standin-words` has ended: below), and `standin-words-2` (STAND-IN on a phone, TAIEX's phone head at every width and the switch, 65) in part 3
  after `limit-chip-7`, second to last, where it starts after `index-room` has ended even when `index-room` takes both
  its tries. Forced side by side, `index-room` and `standin-words-2` took 214 to 220 s and 189 to 199 s on the
  engineer's machine on 10 Dec in three runs, both placements (284 to 289 s and 245 to 249 s on three cores), so, by
  the 1.66 to 1.76 times that #101's run took against the old pair run again here that day (`index-room` and the whole
  `standin-words`, 217 s and 287 s), an estimated 355 to 387 s and 314 to 350 s on runners like #101's. By main's
  run's times in the runner's order and lanes, before OFF-1 split `index-room` (below), `standin-words-2` started an
  estimated 609 s after `index-room` ended, or 312 s after when `index-room` took both its six minutes. Run as GitHub runs it (`--part=3`) on the engineer's
  machine on 10 Dec, three times in each placement with no second try allowed, part 3 passed every suite on its first
  try in 1,104 to 1,156 s as installed and 1,094 to 1,156 s with GitHub's letter placement (`index-room` 159 to 188 s,
  `standin-words-2` 124 to 135 s, starting 687 to 730 s after `index-room` had ended by the CPU sampler's 2-s
  samples); part 1 took 862 s and 849 s late on 9 Dec (`standin-words` 86 s and 81 s), every suite on its first try.
  By `index-room`'s 1.22 to 1.29, from their times here on 9 Dec (81 to 86 s and 105 to 108 s), `standin-words` takes
  an estimated 99 to 111 s on GitHub and `standin-words-2` 128 to 139 s (108 to 126 s and 140 to 158 s on runners as
  slow as #101's: under half of a suite's six minutes, as is `index-room`'s 151 to 155 s), and, before OFF-1, parts 1
  and 3 an estimated 14.4 to 15.0 and 16.0 to 16.3 min of suites by main's times (16.4 to 16.9 and 18.5 to 18.7 min by #101's;
  part 3 at most 23.2 min if `index-room` takes both its six minutes), each job up to two minutes more (25 to 104 s in
  #101's run).
  On 10 Dec 2026 `index-room` took 260 s of a suite's 360 in `test-3` of #101's run 48476787918, and 251 s and 238 s
  in main's publish run 48479847520 (`test-3`, `test-3-installed`), against 155 s and 151 s in main's run 48345681979;
  those jobs' other suites took 1.26, 1.19 and 1.18 times as long as there (summed), `index-room` 1.68, 1.62 and 1.58
  times (in #101's `test-3-installed` 1.01 and 1.11 times: 167 s). It keeps a runner's cores busy by itself: on the
  engineer's machine on 10 Dec, alone, it took 152 s on four cores (3.76 of them busy on average), 194 s on three and
  284 s on two, its pages' CPU time the same each time (475 to 487 s), where `sigma-moves` took 70, 70 and 73 s and
  `stock-news-links` 52, 53 and 55 s, about one core busy: a suite that keeps every core busy takes as long as its
  work needs of the cores it gets, a light one waits on its pages and hardly feels a slower runner. Drawing two of its
  pages at once instead of four made it no shorter (233 s on four cores, 291 s on two). So since OFF-1 the file's 41
  layouts are two suites, as `limit-chip`'s are, with no check added or left out: `index-room` (the 20 at 1440x900 and
  1366x768) in part 3, where it was, and `index-room-2` (the 21 at 1280x720, INTRADAY, in DejaVu Sans, with every
  letter 0.5 px wider and on a server from before IDX-1a-1) in part 1 after `header-wide`. Beside part 3's lane
  (`stock-news-links`, `stock-moves-periods`, `sigma-moves` and `morning` one after another, as installed) on the
  engineer's machine on 10 Dec, the whole file took 197 to 233 s in four runs, `index-room` 102 to 105 s and
  `index-room-2` 102 to 113 s in three each, between them: on a runner 1.3 times main's, where the whole took 260 s,
  an estimated at most 138 s and 149 s (260 s times each half's longest time over the whole's shortest). A fifth run
  of the whole failed one layout, its page not loaded within `page.goto`'s 30 s, while for 48 s the machine's four
  cores were 1.09 busy on average, the suite, the browsers and the dev server alike (3.96 in the 48 s before, 3.94 in the
  30 s after the second in which they climbed back, by the CPU sampler's 1-s samples of the engineer's run irfull-nb-1); in three other runs whose pages were timed a page loaded in at most 7.7 s, and what
  slowed the machine so is not shown. By each suite's time in #101's jobs of its part scaled to a runner 1.3 times
  main's, with those estimates for the halves, in the runner's order and lanes, the parts take an estimated 20.4 to
  20.8 min of suites (part 1), 19.5 to 20.4 (part 2, by its whole run) and 20.3 to 20.4 (part 3), each job up to 1.5
  min more (#101's run); with `standin-words` or `index-room` taking both its six minutes, part 1 24.9 to 25.4 and
  part 3 25.1. `index-room-2` starts an estimated 680 to 735 s after `standin-words` has ended (407 to 437 s when
  `standin-words` takes both its tries), and `standin-words-2` 791 to 806 s after `index-room` (507 to 518 s), so two
  suites that draw four pages at once still never start side by side. Run as GitHub runs them (`--part=3`, `--part=1`)
  on the engineer's machine on 10 Dec, once in each placement, the two parts passed every suite on its first try: part
  3 in 1,091 s as installed and 1,054 s with GitHub's letter placement (`index-room` 82 s and 79 s, `standin-words-2`
  starting 756 s and 732 s after it had ended, each start its line's time less its seconds), part 1 in 1,046 s and
  1,099 s (`index-room-2` 92 s and 98 s, starting 595 s and 650 s after `standin-words` had ended), no page of the
  1,679 each placement opened taking more than 7.7 s to load.
  `layout-guard`, which keeps one core busy, took 259 to 354 s of a suite's 360 (median 300) in the 73 part-1 jobs on
  GitHub from 11 to 20 Dec 2026, since IDX-2σb's 30 checks and IDX-3c's 46 joined it on 11 Dec (130 to 180 s before),
  and in `test` of #116's run on 20 Dec its first try was stopped at 360 s and its second took 359 s. Its time follows
  its runner's: 0.153 to 0.171 of the rest of its job's suites (median 0.163, r 0.988 over 68 jobs with no second try),
  333 to 354 s in the 24 jobs whose suites took 1,218 to 1,302 s in all. Since OFF-5 its checks are two suites, with no
  check added or left out: `layout-guard` (160: every screen at every size, the alert list, the statements' walks and
  the proofs that it fails) in part 1, where it was, and `layout-guard-2` (76: EQUITIES' MOVERS at IDX-2σb's eleven
  places and IDX-3c's ten) in part 2, the lightest part, after `one-format` (in the runner's list, after
  `layout-guard`). On the engineer's machine on 20 Dec the whole took 282 to 291 s in four runs (both placements) and
  the halves 157 to 158 s and 131 to 133 s, 0.540 to 0.562 and 0.451 to 0.470 of it; the halves' 160 and 76 check
  lines, put back in the whole's order, are main's whole run's 236 line for line (the counts of texts and boxes probed
  aside, which differ from run to run of the whole too). Scaled so from each job's own time on GitHub (11 to 20 Dec) and replayed through the runner's
  order and lanes: the halves take 142 to 194 s and 119 to 162 s (at most 202 s and 169 s on the slowest runner seen);
  `layout-guard-2` starts 108 to 174 s into part 2, after `phone-equities` (three pages at once) has ended; the parts
  take 15.0 to 19.9 min of suites (part 1; 15.9 to 21.2 before), 15.3 to 19.7 min (part 2; 14.3 to 18.3 before) and
  15.6 to 21.8 min (part 3, unchanged), at most 22.8 min with a half taking both its tries.
  Since STALE-2's ninth check (22 Dec 2026) its checks are a suite of their own, `stale-review-2` (30), in part 2 after
  `layout-guard-2`: with them `stale-review` had grown to 60 checks, 277 to 285 s on the engineer's machine and 312 to
  318 s of its 360 on GitHub (0ba16cb's runs); now `stale-review` (32) takes about 121 s here (126 to 132 s on GitHub,
  b2a36a3's runs) and `stale-review-2` about 178 s (29 checks: 168 s here, 174 to 179 s on GitHub), part 2 being the lightest part (975 to 979 s of suites in 0ba16cb's jobs, part 3's 1,479 to 1,533 s).
  Since CI-1 (23 Dec 2026) `stale-review`, `pf-refused` and `pf-ticket` run in part 1 and `sigma-moves` in part 2: part
  3 had grown to the edge of its 30 minutes. In the 66 browser jobs of the 11 commits that day from 38b1ff9 to 31f81e1
  (main's run 51437643857), every one passed, part 3's suites took 1,310 to 1,634 s and its jobs up to 29.3 min
  (d2b9168's `test-3-installed`, after a browser install of 206 s), part 1's suites 922 to 1,169 s and part 2's 1,059 to
  1,317 s. A job's set-up (from its start to the runner's) took 19 to 70 s in 64 of them, the browser install 13 to 63 s
  of it, and 212 and 302 s in two (d2b9168's `test-3-installed`; 85ede0e's `test-2-installed`, a 294 s install); in
  49c106c's run 51408208476 a set-up of 219 s (a 212 s install) had `test-3` stopped at its 30 minutes with 27 of its 29
  suites passed (its re-run is one of the 66); and the slowest that day, 628 s (a 621 s install), was in
  `test-2-installed` of main's publish run 51274656399 that morning (72bcf88; the job took 28.3 min). With each suite's
  slowest time in those jobs and the 27 suites the stopped job ended (pull request #137's own run, below, not among
  them), in the runner's order and lanes, the parts take 1,330 s of suites (part 1), 1,407 s (part 2) and 1,413 s (part
  3), against 1,179, 1,341 and 1,666 s before; with each suite's median 1,156, 1,212 and 1,299 s (1,018, 1,153 and 1,516
  s before); with each run's own times, a moved suite's as its old part measured it, 1,072 to 1,310 s, 1,129 to 1,394 s
  and 1,115 to 1,399 s. Part 1 is lighter by about the logic checks `test` runs after its suites (52 to 73 s).
  `standin-words` and `index-room-2` keep their neighbours, `index-room` the same light ones (`phone-news-research`,
  `stock-news-links`, then `stock-moves-periods`). By those times `index-room-2` starts 223 to 335 s after
  `standin-words` has ended when `standin-words` takes both its tries, `standin-words-2` 386 to 602 s after
  `index-room`'s two tries, `layout-guard-2` 30 to 49 s after `phone-equities` has ended, and `index-room-2` 21 to 54 s
  after `header-wide` has started (17 to 42 s before). No three parts do much better by them (the suites outside the
  built site's lane take 8,255 s, at best about 1,376 s a lane). At the slowest a job has 5.2 min to spare with a set-up
  of 70 s (the slowest of those 64), 2.7 min with 219 s and 1.4 min with 302 s; with 628 s each part's job runs over its
  30 minutes, by up to 4.1 min (by the medians 7.1, 4.6 and 3.3 min to spare, and up to 2.2 min over). With a 70 s
  set-up a suite's first try stopped at its six minutes late in a part takes the job up to 30.8 min at the slowest (by
  the medians 1.1 to 2.6 min are left, where part 3's job would have run 2.5 min over before). The first run since, pull
  request #137's run 51447146604 (ba988e2), passed all six jobs but went past those slowest times in parts 1 and 2: part
  1's suites took 1,331 and 1,343 s and part 2's 1,415 and 1,190 s (part 3's 1,222 and 1,150 s; with its times, the
  slowest are 1,359, 1,424 and 1,413 s, which leave 1.1 min with a 302 s set-up), and `index-room-2` started 57 and 71 s
  after `header-wide` had started, beside `portfolio` for 42 and 66 s (0 to 25 s in the 22 part-1 jobs before). In its
  `test-2` `limit-chip-5` took 334 s of its 360, the longest of any suite in these runs (208 to 329 s in the 22 part-2
  jobs before, 333 s in fdb217b's `test-2` that morning): had its first try been stopped at 360 s and its second taken
  as long, the job would have run 30.1 min, not 24.1 (29.0 with part 2 as before the move). The replayed figures are one
  day's runs, not bounds. The next step, CI-2, is a fourth part (a part that grows towards its 30 minutes is split
  again, above) and `limit-chip-5`'s checks in two suites; no job's limit is raised.
  Since CI-2 (23 Dec 2026) the suites run in four parts, and `limit-chip-5`'s checks are two suites. In the 72 browser
  jobs of 23 Dec 2026 (the 66 of the 11 commits 38b1ff9 to 31f81e1 and CI-1's 6, ba988e2's; every suite passed its first
  try) a job's set-up (from its start to the runner's) took 19 to 70 s but 212 s (d2b9168's `test-3-installed`, which
  then took 29.3 min) and 302 s (85ede0e's `test-2-installed`, run 51329159432); it took 219 s in the stopped job above,
  and 628 s in main's publish run 51274656399 that morning (72bcf88's `test-2-installed`: a browser install of 621 s).
  With each suite's slowest time in those jobs and the 27 suites the stopped job ended, in the runner's order and lanes,
  CI-1's three parts take 1,359 s, 1,424 s and 1,413 s of suites (1,160, 1,223 and 1,285 s by the medians; 1,072 to
  1,342 s, 1,129 to 1,416 s and 1,115 to 1,399 s by each run's own times, a run being a commit's jobs in one placement,
  24 runs), so with the 628 s set-up each of their jobs would run 4.1 to 4.4 min over its 30 (0.9 to 2.0 min by the
  medians). And `limit-chip-5` took 208 to 334 s of its six minutes (334 s in ba988e2's `test-2`), where a first try
  stopped at six minutes is tried again at once. So its checks are two suites, whole sections moved, with no check added
  or left out: `limit-chip-5` (111: EQUITIES on a computer, MOVERS, SCREENER and its filters, the sector drawer and the
  hover card) and `limit-chip-8` (67: EQUITIES on a phone's screen and in the classic layout, a long name at the limit,
  the phone SCREENER's pick and the next print). On a four-core machine on 23 Dec 2026, one suite at a time against a
  copy's own dev server, in eight runs of the three (two with GitHub's letter placement, the browser started with
  `--font-render-hinting=full` as below, and six as installed), the whole took 166.0 to 194.4 s, `limit-chip-5` 80.7 to
  102.4 s and `limit-chip-8` 85.1 to 98.2 s, every check passing, and in both placements the halves' 111 and 67 check
  lines were the whole's 178, line for line and in its order, and so were the sections' headings. In no run did a half
  take more than 0.528 (`limit-chip-5`) or 0.521 (`limit-chip-8`) of the whole's time; at 0.543 and 0.521 of
  `limit-chip-5`'s 334 s they take at most an estimated 181 s and 174 s. Part 3 is the runner's `PART_THREE`, and CI-2
  moved 17 suites into part 4: `accounts`, `dropdowns`, `layout-guard-closed`, `pf-verdicts-forms`, `phone-first`,
  `phone-market`, `portfolio-fixes`, `source-lines-fit` and `stock-page` from part 1, `instrument-pages`, `limit-chip`,
  `limit-chip-5` and `page-top` from part 2, and `header-sizes`, `limit-chip-7`, `phone-frame` and `source-lines` from
  part 3; `limit-chip-8` runs in part 2, last; every other suite stays in its part. By the same times the four parts
  took 1,002 s, 1,072 s, 1,077 s and 1,070 s of suites (part 1 has the logic checks after them, 52 to 75 s; since
  FOLLOW-3 and its review, by the same replay, part 1 takes 1,021 s and part 3 1,114 s, below), 865, 935, 958 and 923 s
  by the medians, and 788 to 993 s, 881 to 1,068 s, 825 to 1,066 s and 872 to 1,020 s by each run's own times. A job
  with the 628 s set-up then had 1.5 to 1.6 min to spare at the slowest (3.5 to 4.1 min by the medians),
  with 302 s 6.9 to 7.1 min and with up to 70 s 10.8 to 10.9 min; with up to 70 s, a suite's first try stopped at its
  six minutes took a job to 25.2 min at most at the slowest (29.1 min with 302 s; with the 628 s set-up it would not
  fit). Since FOLLOW-3 and its review, by the same replay, 0.9 to 1.6 min to spare at the slowest with the 628 s set-up,
  and with up to 70 s 25.8 min at most with a stopped first try (below). No four parts did much better by
  CI-2's times: the suites outside the built site's lane took 8,369 s, so with part 1's logic checks the longest job
  took at least about 1,068 s of suites and checks (a search with every suite free to move found 1,069 s at best, with
  37 suites or more moved). The rules held by those times: the built site's suites,
  `letter-placement` and `header` in part 2 and `portfolio` in part 1 (part 4, as part 3, holds none of the suites whose
  widths the jobs print); `standin-words` and `index-room-2` in part 1, `index-room-2` after `header-wide`, starting 77
  to 216 s after `standin-words` has ended when `standin-words` takes both its six minutes (212 to 288 s when its second
  try passes in its time); `index-room` and `standin-words-2` in part 3, `standin-words-2` second to last (after
  `limit-chip-6` there now), starting 122 to 303 s after `index-room`'s two six-minute tries; `layout-guard-2` 30 to 49
  s after `phone-equities` has ended; `index-room-2` now 101 to 125 s after `header-wide` has started (21 to 70 s with
  CI-1's parts); `stale-review`, `pf-refused` and `pf-ticket` still in part 1 and `sigma-moves` in part 2. A part that
  grows towards its 30 minutes is split again; its limit is not raised.
  FOLLOW-3 (24 Dec 2026) adds 49 checks to `empty-titles` (part 3) and 7 to `results-dates` (part 1), each in its part
  as before. On a four-core machine, one suite at a time against a copy's own dev server, `empty-titles` took 170 to
  171 s with the 42 of FOLLOW-3 and its review (161 to 163 s with FOLLOW-3's first 36, 1c28d7f's; 117 to 118 s without,
  main's), `results-dates` 34 to 36 s (21 s); every check passed. With the 7 of the fourth re-check of FOLLOW-3's
  review, on a four-core machine in the same way, `empty-titles` took 180 to 182 s in three runs, and 170 s in two
  without them (9a7d08e's); every check passed. On GitHub, PR #140's run 51563008366 of 1c28d7f (24 Dec) took 172 s
  (`test-3-installed`) and 178 s (`test-3`) for `empty-titles` with FOLLOW-3's first 36, and 36 s (`test-installed`)
  and 40 s (`test`) for `results-dates`, where main's publish run 51518486063 of 3e26a62 earlier that day took 117 and
  130 s, and 22 and 21 s: 55 and 48 s more, and 14 and 19 s. Neither is near its six minutes. By CI-2's replay above
  (each suite's slowest time, and its median, in the jobs of 23 Dec it reads, in the runner's order and lanes), with
  `empty-titles` 55 s longer, GitHub's most, and 8 s more for the 6 checks of FOLLOW-3's review (this machine's
  medians, 170.2 against 162.2 s) and 10 s more for the 7 of its fourth re-check (the medians of those runs, 180.3
  against 169.9 s), and `results-dates` 19 s, part 1 takes 1,021 s of suites and part 3 1,114 s, so a job with the
  628 s set-up has 0.9 to 1.6 min to spare at the slowest (2.8 to 4.1 min by the medians), with 302 s 6.3 to 7.1 min
  and with up to 70 s 10.2 to 10.9 min; with up to 70 s a suite's first try stopped at its six minutes takes a job to
  25.8 min at most at the slowest (29.7 min with 302 s; with the 628 s set-up it would not fit, as
  before). Part 3 is then the closest to its 30 minutes.
  Since CI-7 (24 Dec 2026) the `.deb` files of Chromium's system packages come from GitHub's cache where an earlier run
  downloaded them, and apt checks each against the day's lists before Playwright's install uses it. In main's publish
  run 51484701013 (2dcca9a, 24 Dec) `test-4` spent 20 min 20 s in `npx playwright install --with-deps chromium`
  (01:41:55 to 02:02:15 UTC), 1,197 s of it in apt's downloads of 22.2 MB from azure.archive.ubuntu.com at 18.5 kB/s
  (`fonts-wqy-zenhei` 393 s, `fonts-freefont-ttf` 320 s, `fonts-unifont` 199 s, `fonts-ipafont-gothic` 198 s), and was
  stopped at its 30 minutes with 12 of its 17 suites passed, so the site was published only by a re-run; `test` of run
  49314436631 (e0d9fd4, 14 Dec) was stopped so after an install of 1,090 s (1,034 s of downloads, `mesa-libgallium`'s
  12.4 MB 401 s), and `test-2` of run 46674226602 (66df59c, 1 Dec) failed its install when none of the runner's three
  mirrors (azure.archive.ubuntu.com, archive.ubuntu.com and security.ubuntu.com, tried in that order) gave apt three of
  the fonts. Of the 1,432 browser installs that ran to their end (passed or failed) in the 335 `deploy-web` runs that
  had one (all runs listed, 18 Nov to 24 Dec 2026) the median took 18 s, 42 took 120 s or more, 14 took 300 s or more
  and 3 took 600 s or more. In December's 1,129 such installs `apt-get update` took 2 to 56 s, the `.deb` downloads
  under 1 to 1,197 s (median 1 s), their unpacking 3 to 29 s and Chromium, its headless shell and FFmpeg from
  Playwright's CDN 4 to 32 s (median 7 s) where they ran; in the 25 installs of 120 s or more the downloads took 111 to 1,197 s, 7,514
  of their 8,267 s, at 19 to 280 kB/s where the other installs' median was 26 MB/s, the slowest file in each a font
  (`fonts-wqy-zenhei` in 15) or `mesa-libgallium` (in 5), from azure.archive.ubuntu.com (and in two from
  us-west-2.ec2.archive.ubuntu.com); in 17 of the 25 apt saw no failed fetch at all, a trickle that no timeout of apt's
  ends (it has one for silence, none for speed) and that its retries and the runner's other mirrors never see. So each
  of the eight jobs writes `/etc/apt/apt.conf.d/99playwright-debs`, which gives apt the folder
  `/var/tmp/playwright-debs` for its downloads and keeps them there, restores into it with `actions/cache/restore@v4`
  the `.deb` files of the newest save under `playwright-debs-<ImageOS>-<arch>-<ImageVersion>-pw<Playwright's version>-`
  (else under `playwright-debs-<ImageOS>-<arch>-`, of another runner image or version of Playwright), and moves them
  into its `partial/`, where apt takes each as a download not finished: a whole file it checks against the lists of that
  install's own `apt-get update` and does not download again (apt opens a connection to a mirror for it but sends no
  request), a file that differs it fetches anew, one cut short it
  completes, and one not restored it downloads (on a hit the install's log still says "Need to get" the files' size and prints a
  `Get:` line for each, but no `Fetched` line follows them; the one `Fetched` line is `apt-get update`'s, as in
  pull request #139's second run). Left in the folder itself a file would be taken on its size alone. Tried
  for CI-7 on 24 Dec 2026 with Ubuntu 26.04's apt 3.2.0 (the runner's release, with its three mirrors and its amd64v3
  lists) on the 44 files (28.8 MB) apt fetched for `test-4`'s 12 packages in a bare 26.04.1, restored from a tar by a
  user other than root as the runner restores them: through `partial/` all 44 were taken in 0.6 s with no request sent
  (and, with no mirror reachable, refused as a download that failed: a hit still needs a mirror to answer, as
  `apt-get update` does; CI-7's review); one with a byte changed was fetched again (97.3 kB) and one cut to half was
  completed (1,584 kB), each then the archive's file; left in the folder itself, the changed one was kept. Playwright's
  command, its `apt-get update` and the packages and versions it installs are what they were, and Chromium still comes
  from Playwright's CDN, not from the cache (in December its downloads took at most 32 s). After the install the folder
  holds the files that install used (a restored file it did not use stays in `partial/`), and `actions/cache/save@v4`
  saves them under the same prefix and the first 16 hex digits of the SHA-256 of their sorted names, unless that is the
  key restored. Restore and save are given 2 minutes each and never fail a job; a job that restores nothing downloads as
  before. Replayed through December's 1,129 installs in their order (each job's own times; it restores the newest save
  it may read, of its own pull request before main's (each pull request a scope of its own) and of its runner image
  before another's, the files that save lacks
  fetched at the job's own rate and the rest taken in 1 s), 1,041 jobs find every file, 84 fetch the 272 to 13,187 kB a
  new runner image or an Ubuntu update had changed and 4 find no save; the 25 installs of 120 s or more take 15 to 66 s
  and none takes 120 s (2dcca9a's `test-4` 24 s, e0d9fd4's `test` 66 s). Keyed without the runner image, 39 jobs, not
  14, would fetch more than 5 MB, as two runner images ran side by side from 9 to 11 Dec. A pull request's runs read
  their own saves and main's, main's runs only main's: the first runs after CI-7 (its pull request's first and main's
  first after the merge) download as before, and after a change of the set a job fetches the files that changed. Each
  job keeps its 30 minutes.
  **The two letter placements.** A line of text is not as wide in every browser: the engineer's machine starts
  Playwright's Chromium through a launcher that adds `--font-render-hinting=none` and `--disable-lcd-text`, and each
  letter keeps its fractional width there; GitHub's runner starts it without them, and a letter takes a whole number
  of px (IBM Plex Mono at 13 px: 8 px a letter, not 7.8), so a line comes out a few px wider or narrower (a cell with
  less than that to spare fits in one and not in the other: TOPIX's name cell and two header checks of the paper
  portfolio, 21 Nov 2026). Readers' browsers differ in the same way, so
  a layout has to pass both ways. `web/e2e/placement.cjs`, which `run.cjs` loads into every suite, adds those two
  switches to every browser a suite starts when `E2E_PLACEMENT=installed`, and nothing with `github` or none (any
  other value stops the run); `letter-placement` (part 2, so in `test-2` and `test-2-installed`) checks that, and
  prints the width of one line both ways (on the engineer's machine 234.813 px as installed and 240 px on whole px, in
  DejaVu Sans Mono loaded by the page at 13 px). A slice is checked in both placements on GitHub, so once these eight jobs pass the engineer's whole run as
  installed is no longer required of it.
  **What each of GitHub's jobs draws in, and how to draw it again on the engineer's machine.** All eight draw in the
  page's own faces, IBM Plex Mono, IBM Plex Sans JP and Cormorant Garamond, which the runner takes from
  fonts.googleapis.com (`web/index.html`); the engineer's machine takes them from there too, through its own network
  (checked on 23 Nov 2026: every face file asked was answered, and the page drew in IBM Plex Mono and Cormorant
  Garamond). `test-installed`, `test-2-installed`, `test-3-installed` and `test-4-installed`: `cd web && node e2e/run.cjs [suite …]` as
  installed draws the same way (`E2E_PLACEMENT=installed` adds the switches the launcher already adds). `test`, `test-2`,
  `test-3` and `test-4`: the same
  command with the browser started with `--font-render-hinting=full`, by a preload loaded with
  `NODE_OPTIONS="--require <its absolute path>"` that adds it to every `chromium.launch()` (the engineer keeps one
  outside the repository; `letter-placement` writes a small one of its own); measured there, every line in the page's
  own faces is then on whole px. With `E2E_PLACEMENT=installed` such a preload has to come after `placement.cjs` in
  `NODE_OPTIONS`, or `placement.cjs` stops the run: the switch given last is the one the browser keeps. One difference
  no switch removes: a letter drawn in a font of the machine itself (one the page's faces lack, such as σ, or a check
  that forces `monospace`) follows that machine's own font settings in both placements, and the engineer's machine has
  every system font set unhinted. So there the page's faces follow the switch alone: the browser's own binary (the one
  behind the launcher script) started without the launcher draws them on whole px, as GitHub's runner does (240 px for
  the line `letter-placement` measures in DejaVu Sans Mono loaded by the page), and `--font-render-hinting=none` alone
  gives the launcher's widths again (234.813 px), while the same line in DejaVu Sans Mono as a font of the machine
  measures 234.813 px every way (measured on 23 Nov 2026, the check of slice 8). Should that machine stop reaching
  fonts.googleapis.com, its runs draw in fallback faces and are no longer GitHub's: the faces then have to be served
  to its browser from copies.
  **The widths each job prints.** After its run, passed or failed, each of the eight jobs prints into its own log the
  widths that `portfolio` (part 1), `letter-placement` and `header` (part 2) measured (parts 3 and 4 hold none of them,
  and `test-3`, `test-3-installed`, `test-4` and `test-4-installed` say so in one line each), so that a leg can be set beside
  a run of the same placement on the engineer's machine line by line (GitHub keeps `e2e/.out` only when a job fails):
  a first line that names the job, its letter placement, its part and what those suites did, then every check line
  of theirs that carries a figure in px, suite by suite in that order and each in its own order, as the suite wrote
  it, from the try that decided it; at most 80 lines a job. `web/e2e/widths.cjs` prints it from the record `run.cjs`
  keeps of its run (`e2e/.out/run.json`: the placement, the part, and each suite's part and deciding try); the suites
  run on stand-in data, and an address or a token in a line would be masked. The same command after a run on the
  engineer's machine prints the same block: `cd web && node e2e/widths.cjs` (or `node e2e/widths.cjs <another copy's
  web/e2e/.out>`), a block for each part the run held, its first line naming this machine and any other preload
  loaded (such as the one that draws GitHub's placement there). So `E2E_PLACEMENT=installed node e2e/run.cjs portfolio
  letter-placement header` and then that command print the two blocks to set beside those of `test-installed` and
  `test-2-installed`, line for line (their first lines name the job).
  A suite that fails once is tried again; when the second try passes, the lines that failed the first time are
  printed all the same, so a check that fails only now and then can be found from the publish job's log.
  `portfolio` failed its first try in `test-installed` of #101's run 48410824028 (9 Dec 2026) with a `TimeoutError` at
  `go` (line 50 of `web/e2e/portfolio.cjs` then), called for its 18th fresh context (C3, text XL, `#portfolio/all`):
  `page.goto` waits there for the network to rest (`networkidle`: no request open for 500 ms) for at most Playwright's
  30 s. The try ended 69 s after it began (21:47:20 to 21:48:29 by the job's stamps), beside `header-wide`, which
  draws one page at a time; the second try passed its 86 checks in 145 s. On the engineer's machine on 10 Dec, beside
  `header-wide`, main's suite passed six runs of six (158 s on four cores, 174 to 181 s on two, both placements), a
  page loading in at most 2.7 s, that goto starting 42 to 54 s in, its 262 or 263 requests to Google's font hosts
  answered in 6 to 742 ms; on GitHub's runner those are the only requests that leave it. A face file held 31 s at that
  context gave the very error at the very line, 72 s into the try, the held file the one request open. That a request
  to Google was held so on GitHub is an estimate: the job's log cannot show it. Since OFF-1 the suite gives every
  fresh context to `keepFaces` (`web/e2e/faces.cjs`, as CI-4's suites do), which asks Google for each face once in the
  process (19 to 21 requests in a run, 241 to 243 answered from what the process holds); the logic checks (section
  [CI4]) hold that, and fail on main's `portfolio.cjs`. Beside `header-wide` it passed 13 runs of 13 (154 to 158 s on
  four cores, 167 to 200 s on two, both placements; 167 s and 173 s against main's 174 s and 177 s, one after the
  other), also with a face held 31 s at that context (154 s: nothing was asked of Google there); held at the first
  context it fails as before, at its first page, as the first request of each face still goes to Google. Beside
  `index-room-2`, which since OFF-1 can run beside it in part 1, it passed 7 runs of 7 (175 to 191 s on three cores
  and four, both placements).
  `header-wide` failed its first try in `test-installed` of main's publish run 48655060613 (10 Dec 2026, #102's
  merge), beside `index-room-2`, which since OFF-1 starts 9 to 26 s after it in part 1: by the job's stamps the try
  ran from 21:59:28 to 22:01:48 (140 s; the second try passed in 93 s) and `index-room-2` from 21:59:54 to 22:02:04
  (130 s, against 89 s in `test`), and the check comes about half way through the suite. The check of the fit's last
  step, 7 px more to every letter at 1440x900, found the one-screen layout refused, and then, back at 1440x900 after
  the 7 px were taken away and another window size, found it drawn (COMPACT at full opacity with the one-screen
  layout's tooltip). Two things give that line, each a read that comes too early, and the job's log cannot show which
  it was. The faces: the scrolling layout a refusal gives draws a letter the one-screen layout does not ("†" in
  MARKETS' σ note), so the page asks for that letter's face file (IBM Plex Mono's latin-ext) only then; when a face
  load ends, the fit takes the refusal at that window and text size back once (`retryTerm`, `web/src/lib/prefs.ts`)
  and measures again, and with the 7 px still there refuses again before anything is drawn (on the page's own events
  in 52 runs, the retry's resize and the new refusal's 37 to 171 ms apart, the layout refused at the end of every
  task between them). The check read the refusal 400 ms after the 7 px and then took them away, so a load that ended
  after that, at 1440x900, had the fit measure letters that fit and draw the one-screen layout; so did a load that
  ended once the window was already 1500 px wide but before the page had taken that size, as the retry then took back
  1440x900's refusal (2 of the runs of main's check that failed with the very line in the independent check's loop
  of 11 Dec, on two cores beside `index-room-2`). On the engineer's
  machine on 10 Dec, with that face file held 0 to 3 s, the old check failed 7 runs of 22 with the very line, each a
  run whose load ended at 1440x900 after the 7 px were gone and before the check's last read; with the file held
  until the window was back at 1440x900, the whole suite failed 3 runs of 3 so. Unheld, main's suite passed 22 runs
  of 22 beside `index-room-2` (started 0 or 20 s after it, on four cores and on two, both placements; one of them
  part 1 as GitHub runs it, 1,040 s as installed), the load ending 40 to 109 ms after it was asked. The window sizes:
  a new size reaches the page's resize listeners only at its next drawing, and a read 400 ms after Playwright's call
  can find the size before. With the faces' waits below, on two cores beside `index-room-2` on 11 Dec, 1 run of 150
  of the check alone (its face held) had the page draw nothing for 4 s after it asked for 1500x900 while it still
  answered the check (the size reached the page's listeners 4,145 ms after it was asked for, two frames took 3,971
  ms): the read at 1500x900 found the refusal and the read back at 1440x900 the one-screen layout of 1500x900; the
  whole suite failed so once in 16 runs. Each size set only 600 ms after the check asks for it gives that line, and
  the size back at 1440x900 alone so late the very line of the job. A reader meets neither: with the 7 px kept and
  the face held until the window was back at 1440x900, the page stayed refused in 3 runs of 3, the fit refusing again
  at once; and a reader sees a window size only as the page draws it, after it has taken it. Since OFF-2 the check
  reads the refusal 400 ms after the 7 px, as before, and again once it is drawn and every face it asks for is in
  (its condition as it was, at both reads), reads at each window size once the page has taken it and drawn at it,
  and at the other size waits for its faces before the window comes back; a refusal drawn later than that first
  read fails it, as it fails main's check (with the refusal's resize sent 0.7 s or 1.5 s late, each of its three runs
  fails at that read); and it runs three times: as the page loads its faces, with every face file asked for after
  the page's first load answered only once the window is back at 1440x900 or after 3 s, whichever is first (with
  OFF-2's waits the 3 s comes first, at 1440x900 with the 7 px still on, since the check waits for that face before
  it takes them off), and with each new window size reaching the page 1 s after the check asks for it. The second fails with main's waits (3 runs of 3, the very
  line) and the third with the faces' waits alone (in both placements), and both pass with OFF-2's. Beside
  `index-room-2`, started 20 s after it as part 1's lanes start them, the suite then passed 40 runs of 40, 10 in each
  placement on two cores (141 to 166 s) and 10 in each on four (107 to 129 s); part 1 as GitHub runs it passed 4 runs
  of 4, twice in each placement, every suite on its first try (1,145 s and 1,162 s as installed, 1,107 s and 1,126 s
  with GitHub's letter placement; `header-wide` 117 to 128 s, `index-room-2` starting 29 to 47 s after it). Those
  runs came before the first read at 400 ms was restored; with it, 10 more pairs on two cores (`header-wide` 143 to
  155 s) and part 1 twice (1,052 s and 1,053 s, every suite on its first try) passed. The two
  runs add about 12 s to the suite (111 s against 98.5 s, medians of 20 and 8 runs on four cores beside
  `index-room-2`), which in part 1's lanes, by the times of #102's and main's four part-1 jobs with 16 s more, moves
  the part's end by 0 to 6 s and `index-room-2`'s start after `header-wide`'s not at all: part 1's estimate above
  grows by at most 0.1 min. In one run on two cores on 11 Dec (the faces' waits, GitHub's placement), the pages that
  both suites asked for from about 00:17:43 to 00:17:47 were not loaded within `page.goto`'s 30 s, while every page
  asked for after about 00:18:15 loaded; in 31 later runs on two cores whose requests were timed, one of them beside
  the same checks of the repository that ran beside it then, every request to Google took under 7.3 s and every one
  to the dev server under 11.3 s, and what held those pages is not shown.
  `offline` failed its first try in 13 of its 120 runs in the last 60 runs of `deploy-web` before OFF-3 (pull
  requests' and main's, 1 to 16 Dec 2026, in `test-2` and `test-2-installed`), and passed its second each time. In 12
  the phone's slow connection (every answer held 4 s) failed "the fresh answer replaces it when it arrives, and the bar
  goes": the table's level was the fresh one and the bar still said "Slow connection."; in 1 (run 48345681979, 9 Dec)
  the first check found the kept level and the bar already up at its read, 800 ms after `#topbar`. The table's
  kept copy is drawn 1.5 s after the page asks (`SLOW_MS`, `web/src/lib/useApi.ts`), and only then does the phone's
  Markets draw the yield curves' panel (once the table has rows), which asks for its two curves; their kept copies join
  the bar 1.5 s after the table's and their answers come 1.5 s after its answer, and the bar goes with the last of
  them. The checks read the screen 800, 2,300 and 5,500 ms after `#topbar`, so the last read came with the curves'
  answers, with no margin: on the engineer's machine on 20 Dec, idle, the bar went 6 to 25 ms before that read in 16
  runs of 16; with the page's processor slowed 6 times from the slow reload on (Chromium's own throttle) and four busy
  loops on the machine's four cores, the check failed 3 runs of 15 with the job's values, and 0 of 15 with the curves
  answered at once. The first check's failure was not seen there (0 of 173 runs: `#topbar` was seen at most 338 ms after
  the page asked, where about 700 ms would fail it). Since OFF-3 the page keeps its own record of when it asked and
  when it drew the first row's level and the bar (`record` in the suite: a document starts it only while the tab's
  sessionStorage holds its key, set around that reload, and the step stops it once it has read it), the route records
  when it had each request and let its answer go, and the three checks set the one against the other: the table's kept
  level drawn no sooner than 1,450 ms after the page asks for the table and the bar no sooner than 1,450 ms after the
  page's first ask (each panel arms its own 1.5 s timer just before it asks, and any panel showing a kept copy puts up
  the bar: the alerts, in the top bar, ask a few ms before the table, and in the review of OFF-3 a 20 ms stall of the
  page after their ask failed a correct page 3 runs of 3 while the bar was counted from the table's ask, and passed 3 of
  3 since); the kept level and the slow bar before the fresh level; the fresh level after the table's answer is let go, both curves among the first
  answers, and the bar gone after the last of them is let go and within 1 s of it. With that load, the old checks and
  the new one after the other, the old failed 6 runs of 20 and the new none (the level drawn 1,529 to 1,604 ms after the
  page asked, the bar gone 8 to 110 ms after the last answer was let go). With the curves' kept copies kept out of the
  bar the old checks pass and the new third fails ("it went while 2 of the 7 were still held"); with `SLOW_MS` at
  1,000 the old pass and the new first fails (the level at 1,008 ms), both again after the review's fixes. Still 40 checks. With the throttle on from the
  page's first load instead (rates 3 to 6), "the page asks again at once" of the connection coming back failed in some
  runs on that machine (the page asked nothing within 2.5 s); GitHub's 120 runs never failed it. That was the CDP session
  the throttle is set through, not the slowing: with one attached, a page reloaded without a connection reads itself
  online and gets no "online" event (the review of OFF-4, below). OFF-3's own runs attach it only at the slow
  connection's reload, which has a connection.
  It failed its first try once, in `test-2` of #115's run 50636503707 on 20 Dec (the page had asked 8 times and the table
  was fresh; the bar still said "Slow connection." at the step's one read, 2.5 s after the connection came back), after
  142 runs of `offline` on GitHub from 1 to 20 Dec without; the job's log does not show why the bar had not gone. The
  review of OFF-4 found that the step did not check what it said: the tap on Market came back at once, as the Rates
  tab's rows are `.mp-row` too, so the Market tab was drawn, and asked for its table, notes and curves, only after the
  connection was back, and a page with neither of App's "online" handlers passed it. Since OFF-4 the Market tab is drawn
  first, its kept level on screen and its curves asked for and refused while there is no connection; the browser's own
  "online" event follows `setOffline(false)`; and the checks wait for the bar to go (at most 15 s) against when the
  connection came back and when the page asked (the route logs each request): asked within 10 s (its own rhythm is a
  minute or more), both yield curves among the asks. On the engineer's machine the page asked 3 to 5 ms after the
  connection came back (the account and the server's health on the event, then the alerts, both curves, the table and
  the notes) and the bar went 105 to 107 ms after; the page without App's "online" handlers asked nothing in 15 s and
  failed both checks, 2 runs of 2. (A first version of OFF-4 slowed the page's processor through a CDP session to
  measure, which makes a page reloaded without a connection read itself online and get no "online" event; its account
  of the cause was wrong and is not kept.) Still 41 checks.
  Needs Playwright's browser once: `npx playwright install chromium`.
- **Logic checks** (`sim/logic.test.ts`): exchange sessions (the page's and the server's copies give the same
  state for every market, and when a closed market next opens: across each change of clocks, a Friday close, a
  midday break, a holiday, an early close, a market that never closes), rolling bands, alert measures, the push encryption,
  the verification email for a new account, and every figure of the stock page (performance, ratios, statements
  as read from each source, big moves, the reading of a move's reason), every figure of an instrument's page (its
  units, volatility and percentile, largest moves, the table's anchors and statistics for a name it does not keep, the
  calendar's currencies and the headlines' words, and the fields a page from before still reads), moves in σ and their
  alerts (the σ of 63 daily changes in % or bp, the day against it live and closed, one alert per instrument and session,
  who is notified at which σ line; the last session's move against the 63 changes before it, a roll day within the new
  contract, which day a figure is of, and the three hours in which a new day shows the last session, on both sides of
  New York's change of clocks), the mark of a results date as Yahoo's flag gives it, the words for why a market is
  shut, a future's contract and its rolls (the trade date, a roll from the quote's contract,
  the session after it, the series with the step taken out, and the page's own lines for both), the server's reads
  for a stock's NEWS and an instrument's page run against a stand-in database that records each query, and the second path for prices (when the
  relay takes over and hands back, its timetable against the database's own), where a statements table wider
  than the screen comes to rest, the one formatting of figures, dates and words (`lib/fmt.ts`, `lib/time.ts`,
  `lib/labels.ts`), and the paper portfolio's engine (section [AF]: each start's defaults, ranges and refusals; cash
  + x% as one figure at EFFR and at TONA; the target volatility against the VaR limit, clear, warned and refused;
  the ladder's words; the next session and the targets' window; every route over a store kept in memory, with the
  statement first, a second account, the cap, a change's history and delete; with the server's switch off, all twelve
  routes refusing without reaching the store; the statement's words the same in the engine and the migration's seed,
  and in the owner's record where `OWNER_DECISIONS` names it; the page's copy of the engine equal to the server's files;
  no workflow, job or function naming a private table; both switches off; the "personal use" paragraph's words; and,
  section [AT], P-2.2's orders: the routes over a store with a counting quote reader, a ticket's request id, the print
  an order is sized on at acceptance, what is refused, Cancel, another account, the cap, the door for the three new
  routes, the orders' migration as text and the walls' look after it; and, section [AU], P-2.3a's sessions: when an
  order can start to fill in and out of each of Tokyo's and New York's sessions, on a weekend, a holiday and each early
  close of NYSE's table (none on 24 Dec 2027), on the days New York's clock changes, at the year's end, with what is not
  known said in words; the routes' answers; and a thrown error's own message never answered), the fixes after
  the checks of round 3b (section [AG]: which closes the table's last session takes, whatever order the stored
  closes come back in and however many rows an answer is cut at; a table kept on a device and read long after its
  answer; the week's first hours on a Monday; a results date that is past), the feed's health in the week's first
  hours, and the source probes' gates, run with a stand-in for `fetch` so that no request leaves the machine
  (section [AH]: which line of a site's terms holds its files, on the lines the logs hold and on sample sentences;
  the holds on an address as its request will go, and on every redirect; a `robots.txt` typed as HTML, and its
  Crawl-delay kept; a "legal" page that is not the terms; what `pf_jpx` may print of a page, which links it follows,
  and its calendar test by year, month and day; a distribution dated on a day without a session), and since 22 Nov
  2026 `pf_jpx` itself, run offline in nine ways with its `fetch` replaced (section [AI]: every address it asks, every
  line it prints, short sentences with any verb where a table is printed from, a page taken by its link's name whose
  title names a list; the terms gate's floor and the misses the review of fix part 1 and the final review of pull
  request #50 named), and the market table itself against a stand-in database that cuts every answer at 1,000 rows and
  gives rows with equal keys in a fresh order each time (section [AJ]: the paged read and its order, a yield in points,
  a future's roll today with and without the new contract's close and one between its last two closes, which σ window
  a print and a booked close are set against), and the widths the browser jobs print (section [AM]: `web/e2e/widths.cjs`
  run as a job runs it, over records written as `run.cjs` writes them, and its step after the run in each of
  `deploy-web`'s eight browser jobs, which never fails the job), the browser checks' parts (section [CI], since 8 Dec
  2026: every suite in exactly one part as `run.cjs --list` lists them, each part a job in both letter placements, a
  publish needing them all, and `run.cjs` stopping on a suite in no part or in two, or one its lists name and it lacks),
  and Tokyo's daily price limits (section [AO], since 24 Nov
  2026; `_shared/rules/pricelimit.ts`: JPX's 34 bands as `pf_jpx` printed them, every one read twice since its compare
  run 45324389607 of 24 Nov 2026, and every
  band's edge, the worked bases, a print at a limit, one tick inside it and each reason for no chip, the page's copy,
  and `pf_jpx`'s compare run), and the limit chip's inputs on the server (section [AP], since L-2,
  `_shared/rules/limitrow.ts`: the session before a row's quote kept with each new session's quote, the run from the
  booked closes with the last session it covers (a run an earlier booking left is read as not known), a row's print as
  the rule's input for each reason for no chip, `lim` on a row only at a limit (on
  WATCHLIST worked out on the row its figures come from, for the print it shows; its time one string for one instant
  on the lists and the stock page), the stock page's `limits`, the log's
  line for a print beyond its limits, and a database without the new columns read and written as before), and a stock
  alert at a daily limit (section [BP], since L-5, 1 Dec 2026, `_shared/alertlimit.ts`: Rakuten Bank's shape at its
  lower limit says LIMIT DOWN 5,000, the upper side and a base with tenths, no limit for each reason the rule gives none,
  the limit kept for the session; and the scans and the push of `_shared/alerts.ts` and `_shared/push.ts` run in a
  stand-in world, two devices over a US close and a Tokyo morning: with the server's switch off the notifications, the
  push's queries and the alerts' rows (without the new columns), `upd` included, are main's in the same world, byte for byte (main 6baee9d's
  server; for the two worlds of L5m-E1, main df30888's, the same server files): also with the server deployed in the
  Tokyo session (main's server to 10:41 JST, this one from 13:10) and with the holiday rows unreadable at the first
  print at the limit, since a limit found while the figure and the words stand is stored alone; on, exactly one
  notification more per device at the first print at the limit and none when the name leaves it and comes back, and no
  σ, index or US alert changed; on a database without the new columns the server notifies as before), and the index
  candidates' terms probe (section [AR], since 24 Nov 2026: `ix_terms` run offline on a stand-in `fetch` in thirty
  worlds: every page as expected, each linking data addresses; every page passing, so that each candidate passes, and
  the same with `swagger.json`'s licence url given with a trailing slash, or with the English licence page naming the
  licence in its text alone, not in its title or a heading (TAIEX NOT READ in both); redirects 301, 302, 307 and 308; a
  `robots.txt` read by RFC 9309 (since IDX-0e2, 24 Nov 2026), answering, each on its own, 200, a 301 to its own address
  and then 200, a 302 to another path or to another host, 404, 410, 429 twice, 500, 503 and no answer; redirected nearly
  to itself (over http, with a query, with a trailing slash, in other letters, to another port: none followed) and once
  to itself by a relative address (followed); redirected to itself twice in a row (the second not followed: no place
  left in the budget); redirected to itself every time after the `robots.txt` of four hosts answered 500 (5 followed,
  10 s apart, and the sixth not: 13 requests) or of two (3 followed, then no place left: 13 requests), since each page
  not asked leaves the budget a place more (since the check of IDX-0e2); and answering 404 and 403 (no file, every
  path allowed), as HTML, by a redirect elsewhere, 500 or with an HTML page as text (complete disallow); one that
  disallows by the path, by a pattern or by a group for the probe's own name, gives way to a longer Allow, or asks a
  Crawl-delay of 7 s or of over 30 s; one with a Sitemap, an unknown record, a Crawl-delay or a Host line between two
  User-agent lines (one group, not two: the two files of Google's reference parser's own test among them, with the
  probe's name and without), and one whose comments hold U+2028 or U+2029 (each line kept, with its rule or its
  User-agent); pages that answer 403 and 404; a 429 asked again after 10 s inside the budget, not asked again where the
  site asks for longer or no place is left, and every address answering 429; answers of another type; a short page, a page
  a script draws, words in a JSON script, a PDF that cannot be read, a licence page whose title names no licence and a
  `swagger.json` with no licence; no answer, a body cut off and one over the size read. In each the requests are the
  design's addresses in its order and nothing else, each a GET with redirect `manual`, its User-Agent and no cookie, a
  host's 3 s apart (10 s before an address asked again), and the log names none of the sentinels planted in titles, sentences, headings, links, attributes,
  `<noscript>`, scripts, headers, cookies, redirect targets, `robots.txt`, `swagger.json`, the PDF's text and error
  messages, no date of the server's and no word that is not the probe's own or a number; with each world's verdicts, 20
  pages read alone, 15 `robots.txt` cases read alone (the two tests of groups of Google's reference parser, file by file
  and reader by reader, and an Allow that ends every reader's User-agent lines), and the file itself: no import but
  unpdf's, pinned at 2.2.1, no address but the design's), and SOX's
  list from Nasdaq (section [AS], since IDX-0e2: `ix_sox` run offline in thirty worlds: its `robots.txt` allowing both
  lists, then answering each of the ten ways above, disallowing for every reader, for Mozilla alone (a product the
  Monitor's User-Agent names), SOX's list alone, or every reader and Googlebot at once (a Sitemap line between their
  User-agent lines does not split their group), and asking a Crawl-delay of 7 s or of 45 s; a list answering 429 (asked
  again in the budget's one place more, then none left), 429 with a Retry-After given as a date or of 60 s, a redirect,
  an HTML page, 403 and no answer. Since IDX-0e3 the owner's release of the two lists despite `robots.txt` is on, as the
  file has it, in every world but the four that disallow the lists, which run with it off (each list not asked, as
  before) and again with it on: then the `robots.txt` line is the same, each list says `robots.txt` disallows it, the
  line of the release comes once before the first list is asked, and both are asked and read as allowed lists are; and,
  with it on, a `robots.txt` answering 500, 503, 429 twice or an HTML page in its place, or disallowing with a
  Crawl-delay of 45 s: neither list asked and no line of the release. In each the requests are its three addresses in its order and nothing else, each a GET
  with redirect `manual`, `robots.txt` with the Monitor's User-Agent and the lists with exactly the headers
  `fetchNasdaq100` sends (read from `_shared/constituents.ts` and `_shared/http.ts`), 3 s apart, and the log names none
  of the sentinels planted in `robots.txt`, headers, cookies, redirect targets, error messages and every field of the
  JSON, no date of the server's and no word but its own, a number or a ticker the world served; with its shape check
  held to `fetchNasdaq100`'s own read in 17 answers, its ticker form in 12 values, and the file itself: one import,
  `ix_terms`' rules for `robots.txt`, no address but its three and the two header values), and SOX's members from
  Nasdaq's index site (section [AW], since IDX-0f, 30 Nov 2026: `ix_giw` run offline in ninety-nine worlds: no
  `robots.txt` (404) and the list with its weights on the first page, the Weighting page, which ends the reading (1 page
  asked); and, since round 2 of IDX-0f (30 Nov 2026: the probe stops at a login), a first page with a login form
  and no list, a first page answering 401 and a first page redirecting to the same host or to another (each: 1 page
  asked, then no further page); since round 3 of that day (the next page is asked only after a page whose whole body
  was read as text, holds no password pattern and names no other address in a meta refresh or a Refresh header), every
  other stop
  alone on the first page, each with 1 page asked and its own words in the summary: a 403 that carries a login form; a
  meta refresh to another address on a 200 page, on an ASCII page whose Content-Type names UTF-16, and in a 404's body,
  and a Refresh header to another host; a 429 (a page is never asked a second time); no
  answer; a body not read whole as text (over 4 MB, a PDF, JSON, an image, bytes that do not decode, a charset not
  known); and the password pattern in the body of a 404, a 500 and a 203, of a 200 with no Content-Type or typed
  text/plain, of a page in UTF-16, of pages whose meta names UTF-16 (read as UTF-8, as a browser does) and of an ASCII
  page whose Content-Type names UTF-16; twenty-five spellings of the pattern, each alone on the first page (the seven a
  tag reader missed and the twelve it caught in the check of round 2, three that are no field in a browser, a character
  reference with no semicolon, a script that sets `.type = "password"` and a field inside a comment), and three texts
  that are no pattern (the three pages asked); a meta refresh to the page's own address and one with no address, and such a Refresh header (no
  stop); every page answering 403 (1 asked) or 404 with a small body that holds no pattern (the three asked), a 404
  first and then the two other pages, and a 401 on the second (the third is not asked); every page public with a link
  named Log in in its menu and its table drawn by script
  (no table, the quoted strings of a ticker's form in its scripts and in its JSON counted and none printed; behind a
  login: unknown, never yes; the list may be drawn by script: yes, its two conditions apart), such a page beside a 404
  and a page with neither,
  and before a login page (yes, for the password pattern alone; the third page not asked); pages with nothing on them
  (drawn by script: no) and pages with the menu's table alone; an empty shell that loads two script files (not known:
  a script's file is never asked) and one with a holder named for the weights and a table of its heading row only;
  three pages that meet the two conditions of "yes" apart (quoted strings, strings between escaped quotes, the word
  weight); thirty cells of the shape "Name (NVDA)", counted and not read as the list; the list on the Breakdown page
  alone, without weights;
  27 symbols, and weights given as fractions; a page with the list and a login form of its own (the list is read, so
  it is no stop at a login); a `robots.txt` answering sixteen ways (allowing; disallowing every page,
  the Weighting page alone, or for Mozilla alone; a Crawl-delay of 45 s; an HTML page in its place; a redirect to
  itself once, every time, and then a 429; a redirect to another host; 403; 429 twice, 429 and then 200, and 429 with a
  Retry-After given as a date; 500; no answer), where a page the file disallows or a file not read
  leaves the pages unasked, since this probe has no release despite `robots.txt`; the Weighting page held by the file
  and two pages read with no list (the summary: "none of the 2 pages read"); a Crawl-delay of 7 s; the table in
  three shapes (symbols in `th` cells with `scope="row"`; a symbol and a name in one cell; each symbol in a table of
  its own, inside a layout table); and the caps of a public log: a column of 45 symbols, 40 printed; a value with two
  dots and one of eight letters, counted and not printed, while BRK.B stays; header-like cells, counted and not
  printed; and a list with no number in any row, found by its count with none printed. In each the requests are its
  four addresses in its order and nothing else, 5 at most, 2 to `robots.txt` at most and 3 to page addresses at most
  with no page a second time, a page asked after another only where that one let the reading go on, each a GET with
  redirect `manual`, no
  body and no cookie, with the Monitor's User-Agent, 3 s apart, and the log names none of the sentinels planted in
  `robots.txt`, headers, cookies, redirect targets, error messages, the bodies of 403, 404, 429, 500 and 203 answers and
  a page's title, headings, sentences, links,
  scripts, JSON, comments, fields and cells that are no ticker, no string of a ticker's form that stood only in a
  script, in JSON or in brackets, no date of the server's and no word but its own, a number or a symbol a table of the
  world served;
  with the summary's five lines in each, the log's header word for word, the page reader held alone in 22 pages and 15
  values of a cell, the password pattern in 48 texts and the meta refresh in 27, the thresholds of "may be drawn by
  script" at their edges, ten pages of about 2 MB made to stall
  a reader and seven texts made to stall the two tests, read in time in proportion to their length, and the file
  itself:
  one import, no address but its four; and, since the hold of 30 Nov 2026, the program itself on a stand-in fetch that
  would answer every address, through its own function and as the program in a process of its own: no request, no
  timer, the hold's one line and exit 0, while a copy of the file with `HELD` false, run the same way, asks
  `robots.txt` first and then the Weighting page), and TAIEX's stand-in list from TWSE's open API (section [AX], since IDX-0f:
  `ix_twse` run offline in thirty-eight worlds: no `robots.txt` (404), the dataset's key in `swagger.json`, 1,050 rows
  with TWSE's Chinese keys and Yahoo answering; a `robots.txt` allowing, disallowing `/v1/` or the dataset alone,
  answering 500, 429 twice or a redirect to another host; a `swagger.json` without the dataset's key, with it under
  another base, with OpenAPI 3's servers or no base, as an HTML page, without paths, redirecting and not answering, the
  dataset asked only in the worlds where the key is there under no other base; a 429 asked again inside the budget of
  4; a dataset that is no list, an HTML page, a redirect, a 403, an empty list, rows with no company code, and 12 rows
  whose code is found by its values; Yahoo answering the quote 429 twice, 429 on the quote and then on the spark (the
  retry that would be a sixth request is not made), redirecting the quote to another address (not followed) and giving
  no crumb; since IDX-0f's check, Yahoo redirecting to one of the helpers' own four addresses, which the helpers would
  follow and the gate refuses: the quote to itself, to `getcrumb` and to the spark's exact address (the spark is then
  not asked), the spark to `getcrumb`, and the cookie's address to `getcrumb` (no session, so no quote); since round 2
  (30 Nov 2026), the quote to the spark's exact address with a fragment after it (a Location is compared without its
  fragment, so the spark is not asked there either) and a 300 with no Location (counted among the answers of 3xx);
  since round 3 of that day, the quote to the spark's exact address with a user and password before its host (compared
  without them too);
  seven requests no helper
  makes, put to the gate while Yahoo answers (an address asked again without a 429, or back in the order), each
  refused; and a
  `swagger.json` of 450 path keys, 200 printed, with two keys of a path's form in every world that begin with `//` or
  hold a `..` segment and are counted, not printed, and a dataset whose rows have 45 keys, the first 40 read. In each the requests are its three addresses in its order, 4 at most,
  each a GET with redirect `manual` and the Monitor's User-Agent, 3 s apart, then, only where the dataset was read with
  a four-digit code, Yahoo's through the probe helpers, 5 at most, each one of the helpers' four addresses with
  redirect `manual`; and the log names none of the sentinels planted in `robots.txt`, headers, cookies, redirect
  targets, error messages, `swagger.json`'s titles, descriptions and odd path keys, the dataset's names, addresses,
  websites and odd key names, and Yahoo's cookie, crumb and names, no date of the server's, no symbol and no code, and
  no word but its own, a number, or a path key or key name the world served in a form the probe prints; nothing of the
  helpers' own lines reaches the console, and `fetch` and the console are the caller's again after each run; with the
  log's header word for word, the helpers' pace read in their own files, the two readers held alone and the file itself: three imports, no address but its three and the four the helpers ask).
  `cd jobs && npx tsx ../sim/logic.test.ts`.
  The same command checks the file itself, in its last two sections. GitHub installs `jobs/` alone before it runs the
  logic checks (`logic-tests`, and `deploy-server` before a deploy), so nothing the file imports, directly or through
  another file, may reach a package of the page's (`web/node_modules`: React, uPlot). On a machine that has
  `web/node_modules` such an import loads all the same: on 21 Nov 2026 the file read a rule from `lib/nav.ts`, which
  imports React, passed here and stopped pull request #48's check on GitHub with "Cannot find module 'react'". Section
  [AB] follows the imports as they are written, from file to file, and walks the files the run really loaded; it
  fails on any machine, naming the file, the line and the way there. A rule of the page that the logic checks read
  therefore lives in a module that imports no package (`lib/pagetop.ts` beside `lib/nav.ts`), and a type from a
  module that does is imported with `import type`. Section [AL] holds `logic-tests`' paths, for a pull request and
  for a push to `main`, to every file the file imports (as [AB] finds them) or reads: each address it and those files
  build with `new URL("…", import.meta.url)`, and each file and folder the file itself read in the run, through its
  own `readText` and `listDir` (a folder with every file under it and one that may be added there); a folder address
  that is not in the checkout fails the section with its name (until 23 Nov 2026 it stopped the whole file). It does
  not see a file that an imported module reads by a plain path (`readFileSync("../web/index.html")`, not built from
  `import.meta.url`): a trace of the run's system calls on 23 Nov 2026 found no such read but Node's own of
  `web/package.json`, which any change under `web/` puts to the logic checks on a pull request anyway (`deploy-web`).
  To run the file exactly as GitHub does:
  `git archive HEAD | tar -x -C <an empty folder>`, then `npm ci` and the command above in that folder's `jobs/`.
- **The README's own checks** (`sim/readme.test.ts`, section [AK]): what this file says of the checks is what the
  repository holds (the number of browser suites in `web/e2e/run.cjs`, the paper portfolio's suites by name, the suites
  described here by name, which suites check the "personal use" lines, the windows of the morning check, what `pf_jpx`
  asks, the terms gate's examples put to the gate itself, the widths block's suites, length and command against
  `web/e2e/widths.cjs` and `deploy-web`), and the sentences of the two READMEs that name the code
  (the "personal use" paragraph word for word, the paper portfolio's two switches and how its preview is given and
  taken back, with the page's three states as `web/src/lib/paper.ts` names them and what the preview's line says comes
  next as `web/src/components/pf/Preview.tsx` says it, the account statement as
  `supabase/README.md` quotes it). The logic checks stop a deploy of the server and of the site; until 23 Nov 2026 they
  held all of these, a change to either README alone ran no check at all, and a rewording could merge unchecked and
  stop the next deploy. Since then the logic checks read neither README (the checks of the checks left them first, the
  three sentences that name the code at the check of fix part 4), so no sentence of either README can stop a deploy.
  Since 24 Nov 2026 the README's own checks hold the entry of the probe `ix_terms` to `jobs/probes/ix_terms.ts` as
  well: the addresses it asks, in its order, its budget of requests and the Crawl-delay over which it holds a host's
  pages; and since IDX-0e2 the entry of `ix_sox` to `jobs/probes/ix_sox.ts`: its three addresses in its order, its
  budget, the form of a ticker it prints and the owner's release; since IDX-0e3 also the owner's release of its two lists
  despite `robots.txt` (the switch's value, the two lines its log prints) and the one exception it makes to the
  paragraph on `robots.txt` below; and since IDX-0f (30 Nov 2026) the entries of `ix_giw` and `ix_twse` to their
  files: the addresses each asks, in its order, its budgets, the forms of what it prints (a ticker, a path key, a key
  name), its login words, the most it prints, the dataset's key, what Yahoo is asked, the owner's release, and the
  number of worlds the logic checks run each in; and since IDX-0f's check, when `ix_giw` says "behind a login: yes",
  that `ix_twse` follows no redirect, the counts of its Yahoo line and which path keys it prints; and since round 2 of
  IDX-0f, where `ix_giw` stops and that a login word alone does not
  stop it, its six words for the list, the two thresholds of "may be drawn by script", the shapes of a table it reads
  and what it counts without printing, and for `ix_twse` that a Location is compared without its fragment and the pace
  of the Yahoo helpers as their own files have it; and since round 3 of IDX-0f, for `ix_giw`, when the next page is
  asked and each stop in the words of the log's header, the two tests of a page's text as the file has them, the budget
  of 5 (2 and 3), the summary's answers that speak only of pages read, the counts added, how a script, a noscript
  element, an empty comment and a name in capitals are read, each with its case in the logic checks, and for `ix_twse`
  that a user and password before a Location's host are dropped as its fragment is; and since the hold of 30 Nov 2026
  the sentences that say `ix_giw` is on hold, since when and why, what a run does while it is and what returns as
  IDX-0g, held to the file's constant, its one line and its program. These run in `logic-tests` only, which runs on a change to either README as well.
  `cd jobs && npx tsx ../sim/readme.test.ts`.
- **Database checks** (`sim/sql`): the rules that live in database functions (the limits on verification emails;
  the queue for the reasons of big moves; the request for the second path),
  run with the migration file itself on PGlite, a Postgres inside Node; and the pattern an instrument's headlines are
  matched by in the database (`words.test.cjs`); and the market table's σ of daily changes and σ vs 1M avg against the
  server's own rule, rolls included, with the probe's record of futures and the alerts' and devices' new columns
  (`sigma.test.cjs`); and the paper portfolio's store (`pf.test.cjs`: the migration applied twice, statement by
  statement with a look after each, as a superuser, as a role that may make roles and as one that may not; no API
  role reading a table; one scenario of 56 calls run through the engine against the database's functions and against
  the local copy's store, every answer compared; the append-only and fixed-column rules tried from outside the
  functions; rows numbered inside their own book; the caps; `pf_selftest`'s verdict with a grant put back; an
  account's rows going with it); and its orders (`pf-orders.test.cjs`, P-2.2: the orders' migration applied after
  the store's, twice, one statement; `pf_selftest` ok over 8 tables and 18 functions, and not ok with one of the new
  functions handed back, a policy dropped or a read granted; one scenario of 39 calls through the engine against the
  database and the local copy's store, every answer compared; an order and its events append-only; another account
  refused by each function; a request id sent twice placing nothing, in the same book and in another; the table's own
  bounds; a portfolio that is not open; 500 orders, then the next refused; `pf_delete` and a deleted account taking
  orders with them; the same as a role that may make roles and as one that may not); and
  the results mark's migration (`results-mark.test.cjs`: every stored "confirmed" becomes "not said", an estimate
  and an unmarked date stay as they were, and a second run changes nothing); and the limit chip's inputs
  (`limit-inputs.test.cjs`: before the migration a read of its columns is refused and the old read serves; the seven
  columns come nullable with no default, no row changes, a second run changes nothing, a job's write is stored, and a
  write that names neither `lim_run` nor `lim_d` leaves both as they were); and a stock alert's limit
  (`alerts-limit.test.cjs`, L-5: before the migration a read of its columns is refused; rule S, the server of main
  6baee9d gets the same answers to its nine statements on the database with the migration as without it; the three
  columns come nullable with no default, no row changes, a second run changes nothing, the new server's writes are
  stored and an upsert by the server of before leaves them as they were; a limit stored alone changes nothing else in
  its row, `upd` included (L5m-E1); a limit is kept on a stock alert only, up or
  down, with a price above 0); and the paper portfolio's daily bars
  (`pf-bars.test.cjs`, P-2.4a: the bars' migration applied after the store's and the orders', twice, one statement;
  its table holds market data only, with no column or key of an account, a portfolio or an order; no API role reads
  or writes it, the server's own included; its two functions answer for the one name asked and none lists the names
  held; a bar is stored once, and a plain change or removal of it is refused (the owner who disables the trigger
  can remove rows, as the one-minute bars' check measures); `pf_selftest` ok over 9 tables and 20 functions with
  bars held, and not ok with a function handed back, the policy dropped or a read granted; an order's rate bounded
  by the table, 5 to 20; the orders' own functions with the source they had, so the server of before places, lists
  and cancels as it did; one scenario of 11 calls through the engine and the server's reader of bars against the
  database and against lists in memory, with a made-up source, every answer compared; the same as a role that may
  make roles and as one that may not); and its one-minute bars (`pf-bars-1m.test.cjs`, P-2.4b: the migration applied
  after the daily bars', twice, one statement, adding to what was there and changing none of it; its table holds
  market data only; no API role reaches a row in any of ten ways, the server's own included; a minute is stored once,
  and a later put of it with other figures adds nothing; the prune removes the bars over 30 days old by their own
  minute and nothing else; a plain UPDATE, DELETE or TRUNCATE of the table refused to a superuser and to the role that
  applied the files, the tables' owner, and a TRUNCATE of the daily bars' too; a bar inside 30 days refused even with
  the prune's own setting set by hand; and what the walls do not stop, measured too: the tables' owner who disables a
  trigger removes rows and truncates the daily bars, and a superuser who sets that setting by hand removes the rows
  over 30 days old;
  `pf_selftest` ok with bars held, one table and three functions more than before; the routes' answers equal on a
  database with the file and on one without it; the same as a role that may make roles and as one that may not); and
  the session figures (`pf-session-facts.test.cjs`, P-2.5 F1 with PM A's A9: the migration applied after the
  one-minute bars', twice, one statement, adding to what was there and changing none of it; each row carries its
  account, with a key that removes it with its account; no API role reaches a row in any of ten ways, the server's
  own included; a second put of an account's session leaves its first figures and hands them back, and another
  account keeps a figure of its own; as a made-up account and as another account, through the policy and through both
  functions, no row of another account is handed back; a plain UPDATE, DELETE or TRUNCATE refused to a superuser and
  to the table's owner, and what the walls do not stop, measured too: the owner who disables the trigger removes rows;
  nothing prunes it; `pf_selftest` ok with figures held, one table and two functions more than before; A9's
  counterfactual: another account's look and order, within ten minutes and with a source that restates, change none
  of an account's answers; the routes' answers equal on a database with the file and on one without it; the same as a
  role that may make roles and as one that may not);
  the ceiling held at the moment of placing (`pf-order-within.test.cjs`, P-2.5 F3: the migration applied after the
  session figures', twice, one statement, one function added and none changed; only the server's role may call it; an
  order checked against a figure that is not the book's working orders in the name is not placed; two buys of 6% sent
  together through the server's routes give one order and one refusal in A5's sentence, where placed without the
  function both pass; `pf_selftest` ok; the same as a role that may make roles and as one that may not); and
  its fills (`pf-fills.test.cjs`, P-2.5 S1 and the engine hold: the migration applied after the one-minute bars',
  twice, one statement, adding to what was there and changing none of it; on that file alone a session of the
  server's role that makes a temporary `pf_engine_beat` holding its run's hash and sets the book's account books a
  fill and its event, and after `20261201000002_pf_fill_book_held.sql` (applied twice) the server's role may not call
  `pf_fill_book`, that session is refused and nothing is written, while `pf_fill_list` and `pf_fill_sums` stay its;
  the held file makes, replaces and removes nothing and leaves `pf_selftest`'s counts as they were, and applies too for
  a role that may act as the functions' owner without holding its rights, where a bare revoke is refused;
  booked as the database's owner with the engine's claim stood in, a fill booked once by its portfolio, order, bar
  time and sequence, whole lots after its order's acceptance minute and not after its cancel, never over the order's
  size, with the events "partly filled" and "filled", and a book that is not there refused; an UPDATE, DELETE or
  TRUNCATE refused to a superuser and to the table's owner, and what the walls do not stop measured too: the owner who
  disables the guard removes rows; another account reads none, and the keys refuse a fill for another account's
  portfolio; the sum by name equal to the fills; `pf_delete` and an account's deletion take them; the one-minute bars'
  prune removes no fill; `pf_selftest` ok with fills held, one table and three functions more than before; the routes'
  answers equal on a database with the file and on one without it; the same as a role that may make roles and as one
  that may not). The fill engine's own file and its check are held out of the repository: the file stopped at the
  deploy of 1 Dec 2026 on its own guard, was never applied, and returns as a slice of its own; until then no role of
  the API can book a fill. And since 9 Dec 2026 (TIE-1, `tie-order.test.cjs`) the market table as its migrations make
  it, with names in the Nikkei 225 and TOPIX across a page of 1,000 rows and Postgres's unstable sort forcing the
  fault, read by the results calendar, the news alerts' companies and WATCHLIST as written: each row once, a name's
  lists all there and in `NAME_ORDER`, its name (and on the calendar its sector, size and date, with Yahoo's conf./est.
  mark on it) its first list's. And since 10 Dec 2026 (IDX-2σa, `member-sigma.test.cjs`) each index member's σ: every
  migration file applied in order and the σ file twice, adding eight columns and changing no row; the statistics job's
  and EQUITIES' route's own code run against it, each member's two windows `sigmaStats` on the closes the job pulled
  (booked after a close, and at their quotes during a session), at 59, 60 and 61 changes, with too few closes, for a
  Taipei name dated by its session and for a list of 1,201 names written in three parts of 500 rows; on the new
  database no request to Yahoo or to the database that the job of before did not make, and a write it refuses for any
  reason but a missing column stops the job as before; and rule S three ways. Since 11 Dec 2026 (IDX-2σb) the route's
  day in σ on each member row too, during the session and after the close, a dash at 59 changes and a σ at 60, and
  none on the database of before.
  `cd sim/sql && npm ci && npm test`.

The `deploy-web` workflow runs the browser and logic checks before it publishes: a failing check stops the publish.
A pull request that touches `web/` runs them without publishing. `logic-tests` runs the logic, README and database
checks, on a pull request and on a push to `main`, when any file the logic checks import or read changes (the server's
functions and migrations, `sim/`, the page's `src/`, `jobs/`, the workflows) and when a browser suite, this file or
`supabase/README.md` does: the logic checks stop both deploys, and their section [AL] fails when a file they import,
directly or through another, or read is not under `logic-tests`' paths (until 23 Nov 2026 a change to `jobs/lib/`,
`jobs/live_check.ts` or `deploy-server.yml` alone ran them nowhere before it merged, so that a fault in it would have
merged unchecked and stopped the next deploy: found by experiment, before any deploy stopped so). The
README's checks are in no deploy's gate.

## Data sources (v1)

| Data | Source |
|---|---|
| Quotes, intraday bars, daily history | Yahoo Finance chart and spark endpoints (unofficial; delays declared per exchange). When the source stops answering the server, a job on GitHub pulls the same prices until the server's own answers are current again (the second path: `supabase/README.md`, "When the price feed stops") |
| US yield curve | US Treasury daily par yield curve CSV |
| JGB yield curve | Japan MOF `jgbcme.csv` |
| Policy rates | ECB, Bank of England and HKMA data feeds (`daily?job=policy`); Fed target range from the New York Fed's EFFR data (`jobs/fed.ts`, GitHub Actions). FRED supplied the earlier Fed history but refuses connections from GitHub's runners and the edge runtime |
| Economic calendar | FXStreet calendar API (consensus, previous, actual); ForexFactory weekly JSON as the fallback |
| News | RSS from publishers only: WSJ Markets, FT Markets, Nikkei Asia, CNBC (Markets, World, Asia), MarketWatch, Japan Times |
| Constituents | S&P 500 and Hang Seng: Wikipedia's lists; KOSPI 200: Korean Wikipedia's list; Nasdaq-100: Nasdaq's list (personal use); SSE 180: China Securities Index's file; Nikkei 225, with its weights: Nikkei Inc.'s weights file (personal use); TOPIX, with its sectors: JPX's list of TSE-listed issues, 東証上場銘柄一覧 (personal use); TWSE's listed companies: TWSE Open Data (`t187ap03_L`), read daily with the owner's go-ahead of 24 Nov 2026; its licence page was not read; a STAND-IN for TAIEX's members |
| Japan short selling | JPX: the short-selling ratio (空売り集計), the short-position reports (空売り残高報告) and the margin balances (信用取引現在高) (personal use) |

TOPIX has no Yahoo ticker: the `1306.T` ETF stands in for TOPIX (badge PROXY); its prices, intraday and daily, are Yahoo Finance's, and no JPX value of the index is read.

**Personal use** (the owner's decision of 20 Nov 2026). Files from JPX, Nikkei, JSF and fund issuers are used on the owner's statement that this Monitor's use is personal and non-commercial (20 Nov 2026). Each is credited where it is used. Nasdaq's list of the Nasdaq 100's members is read on the same basis, by the owner's decision of 24 Nov 2026, and credited on EQUITIES.
Read today: JPX's list of TSE-listed issues (TOPIX's members and their sectors), its short-selling ratio, short-position reports and margin balances, and Tokyo's holidays from its calendar; Nikkei's file of the Nikkei 225's members and weights; Nasdaq's list of the Nasdaq 100's members. No JSF or fund issuer's file is read yet.
Not used, by the owner's decision of 21 Nov 2026: JPX's TOPIX weight file, its lending-fee file (品貸料), its margin balances by name, Osaka's settlement and volume pages and its results-date workbook (決算発表予定日); Nomura's holdings files; Cboe's VIX-family files. And by the owner's decision of 23 Nov 2026 ("Go without"): NYSE's Reg SHO threshold list.
On screen, every source line that names one of those files ends "· personal use": EQUITIES' SHORT INTEREST and
SCREENER (the member lists of TOPIX, the Nikkei 225 and the Nasdaq 100) and a Tokyo stock's SHORT INTEREST, on both layouts; a
sentence that names JPX's holiday calendar in passing carries "(personal use)" right after it (an "opens …" line's
tooltip, a phone's opened Tokyo row on a holiday, Help's "Holidays · scheduled"), a Tokyo stock's line credits
its index memberships, "NK225, TOPIX (Nikkei, JPX · personal use)", and NEWS › Results calendar's row tooltip, on both
layouts, credits the memberships it names from those lists and Nasdaq's, "· NK225 (Nikkei · personal use)", "· SP500,
NDX (Nasdaq · personal use)". In the one-screen layout a source line too long
for its head is drawn in a short form that keeps the publisher, every as-of, a state (INTRADAY, STAND-IN) and
"personal use": "JPX · personal use" on SHORT INTEREST, with the whole line as the head's tooltip; then in a compact
form, the same parts written as a cell writes them; then in a minimal one, the state's badges, the unit and the times
of the figures alone ("INTRADAY 10:12 SGT · close 24 Nov STAND-IN" where the panel draws the 1W to 12M columns,
"INTRADAY 1D 10:12 SGT STAND-IN" on HEAT MAP, "KRW · turnover 10:12 SGT STAND-IN" on FLOW BY SECTOR, whose net flow is
read from the same quotes in the same pull: since the check of fix part 4, where a STAND-IN badge made even the
compact form too wide on KOSPI, NASDAQ COMP and SHANGHAI COMP; the unit and the close since batch 7a). A stock's line leaves
out its industry, then its sector, then its exchange, never its symbol, its memberships with their credit, or Yahoo
Finance. A line is never cut. Where even the last form takes the lines under the title, the panel takes that height
from the chart beside it, never from its table: on EQUITIES, MARKET BREADTH and FLOW BY SECTOR from the heat map under
them, SECTOR PERFORMANCE and SHORT INTEREST from the index and its drivers above them (since the final review of pull
request #50: two of SECTOR PERFORMANCE's whole rows had gone behind its own scroll with the market open). On a
computer the two words open Help at "Data sources · personal use" (in FULL too); on a phone, in the layout made for
phones, the source line opens a card with the publisher, the file and the same
paragraph (in the classic layout the words open Help, as on a computer). The words are in `web/src/lib/labels.ts`; the README's checks
(`sim/readme.test.ts`) compare this paragraph with them, and `phone-portfolio` and `portfolio` check the lines on both
layouts.

**Who published each list's members** (since 1 Dec 2026, IDX-1a-2). On every EQUITIES page, SCREENER's line names who
published the list's members and the date `index_stats` gives for them (`members.asOf`): "read ‹date›" where the list
is dated by the day it is read (Wikipedia's, Korean Wikipedia's and Nasdaq's lists), "of ‹date›" where the file
carries its own (JPX's and China Securities Index's); Wikipedia's lists add "(not the index publisher's)". The Nikkei
225's line, "members and weights: Nikkei Inc., Nikkei 225 weights file", gives no date, as before: the weights the
page draws are the statistics job's copy, which can be of an earlier file than the list's date names, and the server
sends no date for that copy. Every short form keeps the publisher and the date ("members: Wikipedia, 24 Nov"; the
Nikkei 225's the publisher alone); a server that sends no date gets a line with none. On a phone the line is
"members: ‹publisher›" with no date, and its card holds the list and its date (the Nikkei 225's none).
"personal use" and the owner's paragraph are on TOPIX's, the Nikkei 225's and the Nasdaq 100's lines and cards only.
SCREENER's line also gives the unit of its turnover and net flow columns, the list's currency, as FLOW BY SECTOR's
does; its Mkt cap column has none, and its head's tooltip says so: which currency Yahoo Finance's market cap is in has
not been established. On EQUITIES, lines and tooltips name a list ("members: Nasdaq's Nasdaq 100 list", "The SSE 180's
members stand in for the Shanghai Composite's"), never its id, except where a name would make a head taller than
live's, which keeps the id while the owner decides: the whole lines of SECTOR PERFORMANCE, FLOW BY SECTOR, MOVERS,
MARKET BREADTH, HEAT MAP and SCREENER ("NDX constituents · closes of 24 Nov 2026", "NDX · USD · turnover …"), and on a
phone the line under EQUITIES' title ("SP500 names"). A stock's line names its lists by their ids, as before ("SP500,
NDX"). The STAND-IN notes say another list's members stand in for the index's, "whose count is not read
here". The weight column's tooltip says what the weights are, with no date (the list's date is not theirs): on the
Nikkei 225 Nikkei's published weights, on NASDAQ COMP each sector's share of the market caps in Nasdaq's list, a
company with two share classes in the list counted once (not the Nasdaq 100's own weights, which are not read; the
head keeps "Wt %" until the owner decides on "Cap %"). A stock's line credits only the Tokyo lists' publishers, as
before.

Since C1-FIX (11 Dec 2026) SECTOR PERFORMANCE counts a company with two share classes in a list (GOOG and GOOGL) once,
on both layouts: in Wt % (Nasdaq's caps), in Mkt cap % (Yahoo Finance's) and in the weights of its sectors' moves,
which FLOW BY SECTOR's 1D % shows too, at the larger of its classes' caps and with the move of the line MOVERS shows
for it; where the list holds such a company, the tooltips of SECTOR PERFORMANCE, Wt % and Mkt cap % say so, and Help
says so on both layouts. Before, each class counted with its own cap, so a company whose classes each carry its whole
cap (Alphabet's in Nasdaq's list, by the live check of 11 Dec 2026) counted twice. Nikkei's published weights are each
line's own and are added as before, each line with its own move. The server works these out as it answers
(`_shared/rules/company.ts` `sectorsOf`); `weight` and `mcap` are stored line by line, as before, and the rows the
answer sends are as before. HEAT MAP, the sector drawer and MOVERS show one row per company, at the larger of its
classes' caps; SCREENER keeps one row per line.

**SHORT INTEREST's reason, and TAIEX's page** (since 9 Dec 2026, IDX-4b). STAND-IN stays live's badge on both
layouts in this slice and is said in no words: after the as-of words under EQUITIES' title on a phone and in the
panels' heads on a computer, its tooltip the index's note ("The KOSPI 200's members stand in for the KOSPI's, whose
count is not read here."). Words for it, a second line under a phone's title and a computer's strip, were tried and
left out: in the layout checks of 9 Dec 2026 they drew the head or the strip taller than live's for a frame. TAIEX's
page, built on TWSE's listed companies, is shown to the preview account only until it is switched on.
`e2e/standin-words.cjs` holds that NASDAQ COMP, KOSPI, SHANGHAI COMP and TAIEX say STAND-IN with live's badge only,
its tooltip the index's note, and that a phone's head is as tall as main's as-of line draws it, on a computer at
1,440 x 900, 1,366 x 768 and 1,280 x 720 with text AUTO, S, M, L and XL, scrolling and one-screen, and on phones 430,
393, 390 and 320 px wide in a browser's tab and the Home Screen app (the classic layout at 390 and 320), with the
market closed and INTRADAY, some of these also in DejaVu Sans and with letters 0.5 px wider; that the strip holds
nothing beside live's picks, σ legend and count; and that TAIEX's head on a phone is no taller than the tallest of
main's pages' in the same layout and state, at those widths and at every whole px from 320 to 430.
`e2e/phone-equities.cjs` holds the phone's badge and its tooltip on every page, and `e2e/index-room.cjs` nothing on a
computer's strip beside live's picks, σ legend and count. SHORT INTEREST, where
no per-name short data is read (KOSPI, HANG SENG, SHANGHAI COMP and TAIEX), says "No short data read for this market"
and "The Monitor reads no per-name short-selling source for this exchange." TAIEX's page draws ^TWII with ^SOX, TWD=X,
NQ=F and ^KS11 beside it, counts "‹N› of ‹M› TWSE listed companies priced", and its STAND-IN badge's tooltip says
"Companies from TWSE's list of listed companies (TWSE Open Data) stand in for TAIEX's members, whose count is not read
here." Under EQUITIES' title on a phone its line keeps the list's id, as every page's does there while the owner
decides: "TWSE · closes of ‹d›", with no "names" after it; its name, "TWSE listed companies", drew that head a line
taller than every page of live's at most phone widths (the layout check of 9 Dec 2026). Its sectors are Yahoo's, mapped to GICS names; TWSE's own industry codes are kept but not shown, their names
not read. Its source line
credits TWSE Open Data and claims no licence: neither the code the page is built from (its comments left out) nor the
site as published hold "OGDL", "Open Government Data", or a licence word, "personal use" or an eligibility clause near
TWSE or TAIEX (`sim/logic.test.ts` [I4b] and `e2e/local-copy.cjs`). `sim/readme.test.ts` [I4b] holds these sentences to the code.

**A list kept off the screens** (since 8 Dec 2026, IDX-4a-1). The readers behind these screens, notes and alerts that
take the rows of every list at once leave out the list `TWSE` (TWSE's listed companies, read daily and priced on
weekdays since IDX-4a-2; on no screen of everyone's yet, EQUITIES included, and since IDX-4b on TAIEX's EQUITIES page
for the preview account only): NEWS › Results calendar, the news alerts' companies and the names of NEWS' tickers, search, WATCHLIST, a stock's
page and its card, the name of a watched stock's alert, and the name tags of the Morning Note and the Weekly Strategy.
So until index slice IDX-10 no row of that list reaches them, and a watched Taiwan stock's alert keeps the name it has
today. On the seven lists each answers as it did, with the same requests but for that one filter (since TIE-1 below,
three of them also order by the list last, and the results calendar and the news alerts' companies take a name in two
lists from its first list in `NAME_ORDER`). `sim/logic.test.ts`
[SP] measures it in a stand-in world, and `sim/readme.test.ts` [SP] holds these sentences to the code.

**A name in two lists, read whole** (since 9 Dec 2026, TIE-1). The readers that take every list's rows in pages of
1,000 order them by a unique key, the list last: NEWS › Results calendar by results date, symbol and list; the news
alerts' companies (and with them the names of NEWS' tickers) and WATCHLIST by symbol and list. So where a page ends
between a name's two rows, each still comes back once (a row written, moved by a new value of its order or deleted
between the reads of two pages can still be missed or read twice: no order prevents that). Until then they ordered by
date and symbol, or by symbol alone, and a name in two lists (the Nikkei 225 and TOPIX) whose two rows fell either
side of a page's end could come back as one row twice and the other not at all: its lists then lacked one, and NEWS'
ticker chips could lose the Nikkei 225's one-word name with its row (a headline that called the company by that word
alone then got no chip for it). The results calendar's row for such a name now takes its name, sector, market cap and
date (with Yahoo's conf./est. mark on it) from its row in the first of its lists in `NAME_ORDER` (the S&P 500, the
Nikkei 225, the Nasdaq-100, TOPIX, …), as WATCHLIST names it: the Nikkei 225's before TOPIX's, the S&P 500's before
the Nasdaq-100's (until then the row read first: the earlier date, and on one date whichever row the database returned
first), and with that size whether it passes the USD 10bn+ filter. Its tooltip lists the lists in that order, "NK225,
TOPIX" and "SP500, NDX", and the publishers it credits after them in the same order, "(Nikkei, JPX · personal use)"
(until then in the order read). The news alerts' companies and the names on NEWS' ticker chips take the name the same
way, and a company's size there is the larger of its rows', as before; so where a name's two rows are named
differently, the headlines that match it, the news alerts they raise and its chips follow the first list's name.
Nothing else on a screen changes. WATCHLIST reads the rows it read before (a watchlist's rows, 400 at most, are one
page) and names a name as before; only where a name's two rows hold the same close date and the same quote time, or
none, are its figures now those of the row whose list comes first in alphabetical order (NDX's, NK225's), where they
were whichever row the database returned first. `sim/sql/tie-order.test.cjs` shows the fault and the fix on PGlite.
`sim/logic.test.ts` [TIE] holds every reader of the server and the jobs that pages a table to a unique order, or to
reading only the columns its order fixes, or names it with what a tie can cost it (on 9 Dec 2026 one is named: the
watched stocks the alerts read in `alerts.ts`, where, across a page of more than 1,000 watchlist rows, a watched stock
in none of the lists can lose its name and its alert then names it by its symbol; not fixed here, a slice of its own).
`sim/readme.test.ts` [TIE] holds this paragraph to the code.

**TWSE's listed companies, read and priced** (since 9 Dec 2026, IDX-4a-2; server only, nothing on screen changed until IDX-4b).
The constituents job (`monitor-constituents`, 00:40 UTC every day) reads the list `TWSE` from TWSE Open Data: the rows
whose 公司代號 is four digits, as `‹code›.TW` (about 1,092 of 1,098 rows on 29 Nov 2026; the others are left out and
counted), named by 公司簡稱, with 英文簡稱 as the English name where it is not empty, 產業別 kept as the exchange's own code
(`sector_local`, not shown), no weight, and the dataset's own date (出表日期). The daily read asks
`openapi.twse.com.tw/robots.txt` first and follows no redirect. robots.txt is read by RFC 9309 for every reader and for
each product the Monitor's User-Agent names: a 4xx other than 429 is no file; a 429, a 5xx, a redirect, no answer in 15 s,
a file that is not text, a rule that disallows the list and a Crawl-delay over 30 s each mean no read that day. The
list is asked once, 3 s later (or the Crawl-delay's), and refused when it answers anything but a 2xx, is not JSON rows,
holds fewer than 1,038 four-digit codes or more than one date. A refusal keeps the rows of the day before, and the job's
detail says why in fixed words and which list is kept ("TWSE ERR the list answered 301; list of 2026-11-29 kept"); a read
says "TWSE 1092 of 1098 rows (6 other codes left out) (as of 2026-11-29)". On weekdays the list's quotes are pulled 15
times while Taipei trades (`monitor-flow-twse`), each detail with how many of the priced quotes are in TWD ("1090 of 1090
in TWD"); `stats-topix` works out its statistics and money flow after TOPIX's; a run of its own names its sectors and
English names from Yahoo after the shared one (`monitor-sectors-twse`), and the shared run leaves its rows out. A close
of a `.TW` stock is dated by Taipei's day, and so is its money flow. TWSE's list raises no alert of its own, and its rows
are not on NEWS, WATCHLIST, search or the stock page yet; a watched Taiwan stock is alerted as before, under the name it
had. Its two jobs count in DATA HEALTH as every list job does; a refused read is a note in the constituents job's detail
and its run stays ok. The live check's part `marks` leaves the list out; its part `equities` prints the list's counts and
times as for any list. Since LC-IDX2 (11 Dec 2026) that part also prints, from its own first read, each list's rows with
no sector (FLOW BY SECTOR's "Other") and their share of the list's turnover, and for NDX the caps as stored (Yahoo's
`mcap`, US$ bn) and the shares of the caps in Nasdaq's list as stored (`weight`, which Contrib. uses) of GOOG, GOOGL,
MSFT, AAPL and NVDA, each with its sum over the list's rows that carry one and the share of it GOOG and GOOGL
take together. Since C1-FIX (11 Dec 2026) the same read also takes each row's stored name (`name`, the name the page is
sent), read and never printed, and the part says for each list how many companies have two or more share lines by the
rule the page and the server share (`_shared/rules/company.ts` R1) and how many lines they hold ("NDX companies with two
or more lines: 1 (2 lines)"), and for NDX whether GOOG and GOOGL are one company ("one company", "two companies" or "not
both in the list").
`sim/logic.test.ts` [TW] runs the jobs in a stand-in world and `sim/readme.test.ts` [TW] holds these sentences and the
table below to the code.

The requests TWSE's list adds, worked out from the code (the batch sizes in `_shared/yahoo.ts`: 20 names a spark
request, 100 a quote request; the schedules in `20261208000001_idx_twse.sql`), for 1,092 names:

| Read | Requests a weekday |
|---|---|
| statistics (`stats-topix`, the run that does TWSE's part): 55 spark requests and 11 quote requests | 66 |
| money flow (`stats-topix --mflow`, the same run): 11 quote requests | 11 |
| flow (`monitor-flow-twse`): 15 runs × 11 quote requests | 165 |
| **Yahoo, total** | **242** |
| Yahoo's cookie and crumb: 2 each time a run holds none younger than 25 minutes (each flow run; `stats-topix` each 25 minutes) | at most 30, and 2 for each 25 minutes of TWSE's part of `stats-topix` |
| profiles and names (`monitor-sectors-twse`, every day): a profile request for each name without a sector and a quote request for each 100 without an English name, of 400 names at most, and its cookie and crumb | at most 406 a day until every name has a sector (about three days), then at most 3 while a name has no English name |
| TWSE (`monitor-constituents`, every day): robots.txt, then the list | 2 |

`stats-topix` is asked for three times each weekday (since ST-1), and the table counts each of its parts once: a later
scheduled run that weekday asks Yahoo nothing for a part of TWSE's that `job_runs` logs as gone through since 07:40 UTC.
A part that failed is not logged so, and a later scheduled run that weekday that gets to its work asks for it again,
from its start; a scheduled run that cannot read `job_runs`, and a run started by hand, ask for both parts whatever was
logged. Such a weekday asks for more: each such run asks again for the parts it does, 66 and 11 requests for both, as
the table counts them.


Yahoo's coverage of all 1,092 names is not known: of 100 asked on 30 Nov 2026, 100 were priced and 99 had a market cap.

**Yahoo's 429s in the list jobs' lines** (since 30 Nov 2026). Each run of a list job counts Yahoo's 429 answers ("too
many requests") as they come, one for each answer, and its detail line in `job_runs` ends with the count, ", Yahoo 429s
0": `daily:stats`, `daily:flow`, `daily:mflow` and `daily:sectors` on the server, `stats-actions:*` and
`mflow-actions:*` on GitHub, and the relay's own runs of the same jobs. A run of `daily:stats`, `daily:flow` or
`daily:mflow` that stands down while the relay writes prices asks Yahoo nothing, and its detail ("stood down: …")
carries no count. A run that fails on a Yahoo read after Yahoo answered 429 in that run says so in fixed words in place
of the error, "quotes: Yahoo answered 429 (1)"; any other failure keeps its own error, as before, even in a run that
met a 429. `stats-topix` (`jobs/stats_deno.ts`) prints no error's own message in its public log: a list that fails prints
"‹list›: failed", and the message goes to `job_runs`, which the public key cannot read (a failed request's message can
carry the address, and with it Yahoo's crumb). Nor does `feed-relay` (`jobs/relay_deno.ts`), the second path for
prices: a minute that fails prints "failed", a constituent job that fails "‹job› ‹list› failed", the tick's note ",
futures not read" or ", alerts failed", and a relay that gives up "gave up after eight failed minutes in a row", while
`job_runs` keeps each message as before; a shift that cannot write its end, or a run its output, says so in fixed
words and stops with exit code 1, as before; and the alert scan's closing quotes print "alerts: closing quotes
failed", on the server too. The live check (`jobs/live_check.ts`) prints no such message in its public log on GitHub
either (since 30 Nov 2026): of each job's last failure in the past 24 hours, the relay's lines, the server's last
stand-down and the minute job's Sunday lines it prints the time, ok or FAILED, the counts and the fixed words the jobs'
own code writes ("quotes: Yahoo answered 429 (1)" among them), and "(message in job_runs)" where a message stood; of a
failing source, "(message in source_status)"; of GitHub's answers, the status; of an error in its own reads, at most a
code or the error's kind, and of the server's own code that it runs (part `stock`), how many of its reads failed, each
with "message not printed: this log is public". The walls' look (part `pf`) prints the database's message when the look
cannot be made, as before. Since DB-R1 (11 Dec 2026) each of its requests to the database waits at most 20 s, and after a
part in which a read failed with the database's statement timeout (57014) or got no answer in that time, every later
part that reads the database prints its head and "not asked: the database answered too slowly in a part above" and
asks it nothing (`sim/logic.test.ts` [DBR]). `sim/logic.test.ts` [IX], [BL] and [BO] and
`sim/readme.test.ts` hold these sentences.

**The live check's part `429s`** (asked for by name only: Actions › live-check with `only` = `429s`). It reads these
counts back for the load gate of the index pages' slice 4, which waits for five weekdays of them. It asks the database
for the runs of the list jobs and `daily:sectors` alone (never the minute job's), over the last 15 UTC days with today's
so far, in pages of 1,000 rows. For each job it prints one line per UTC weekday, and a Saturday or Sunday only when a
run happened on it: the runs, how many carry a count, the sum of the 429s, the most in one run and the failed runs.
Then, for each job and each list, it prints the daily sums of the last five full weekdays with counts and the largest
of them. It reads a count only from the two clauses above: the end of a run's detail, and a failed run's whole note. A
run with neither has no count, and that is never read as 0: a run from before 30 Nov 2026, one that stood down, or a
failure with its own error. A weekday whose runs carry no count says its 429s are not known. A run names its list by
its job's name, or, for `daily:stats`, `daily:flow` and `daily:mflow`, by the start of a detail that went through
("SP500: …"). A failed or stood-down run of those three, and every run of `daily:sectors`, names none: their 429s are
summed under "no list named". The part prints fixed words, the jobs' and lists' names, UTC dates and numbers, never a
detail. `sim/logic.test.ts` [LQ] and `sim/readme.test.ts` [LQ] hold these sentences.

**TOPIX's and TWSE's statistics on GitHub** (since 9 Dec 2026). A scheduled run of `stats-topix` works out the
statistics and money flow of TOPIX, then of TWSE's listed companies (since IDX-4a-2), on GitHub not before 07:40 UTC
(16:40 in Tokyo, after the close; Taipei closes at 05:30 UTC); a run started by hand (Actions › stats-topix › Run
workflow) goes at once, does both parts of each list it names (`TOPIX TWSE` unless others are typed) and does not read
`job_runs`. GitHub starts this repository's scheduled runs hours late and on some days not at all (of the weekdays from
16 Nov to 8 Dec 2026, three had no TOPIX statistics), so the run is asked for three times each weekday, at 02:10, 06:10
and 10:10 UTC. Scheduled runs go one at a time: while one runs, the next is held, and a newer one takes the held one's
place, which GitHub marks as cancelled (grey in the Actions list). A scheduled run that starts so early that its wait
for 07:40 UTC would last 6 h or more, the job's limit, stops at once with a fixed note and leaves the day to a later run
(3 Dec's run, which started at 00:21 UTC, waited six hours and was cancelled at the limit). Any other scheduled run
first reads `job_runs` for each list in turn: a part of that list (`stats-actions:‹list›`, `mflow-actions:‹list›`) that
went through since the last weekday's 07:40 UTC is not done again, and the run says so in fixed words. So a later run
asks Yahoo nothing for a list whose two parts went through, and does again only a part that failed or that no run
reached; a run that cannot read `job_runs` says "‹list›: today's runs could not be read, so the work is done again" and
does both parts of that list. A holiday in Tokyo or Taipei counts as a weekday: its first run works the statistics out
again, as every run on a holiday did before, and the later ones do not. A list that fails prints, on the line after
"‹list›: failed", "‹list›: cause: " and the cause in fixed words alone: "Yahoo answered 429", "Yahoo answered with an
error", "no answer in time", "a database write failed" or "other" (a read the database refused is "other"); the message
itself still goes to `job_runs` only, and the next list is still worked out (the run then ends as failed). A missed day
is filled by the next run that goes through: it books the newest close and writes the whole three-year breadth history
again. `sim/logic.test.ts` [ST] and `sim/readme.test.ts` [ST] hold these sentences.


### When a closed market opens (since 2026-11-21)

Wherever the Monitor says CLOSED it says when that market next opens, in SGT: "opens 22:30 SGT" when that is today
in Singapore, "opens 23 Nov 22:30 SGT" on another day. Nothing is fetched for it.

| On the page | Where it comes from |
|---|---|
| The time | The start of the market's next regular session in the session table (`web/src/lib/sessions.ts`; the server keeps the same table in `supabase/functions/_shared/sessions.ts`, and `sim/logic.test.ts` checks that the two agree). Each exchange's hours are in its own time zone, so a change of clocks there moves the time by itself: New York opens at 22:30 SGT in its winter and 21:30 SGT in its summer |
| Currencies and CME Globex | Kept by New York's clock. The FX week runs from Sunday 17:00 to Friday 17:00 there, the server's own rule for when currencies trade (`fxTrading` in `_shared/feedhealth.ts`): Monday 06:00 to Saturday 06:00 SGT in New York's winter, 05:00 to 05:00 SGT in its summer. Until 21 Nov 2026 both session tables kept it as Monday 05:00 to Saturday 06:00 SGT all year, so a pair read "opens 05:00 SGT" an hour early in winter; `sim/logic.test.ts` now holds both tables to `fxTrading` at every half hour of 2026 and 2027 (bar its 25 December and 1 January, which the tables do not hold). Globex: Sunday 18:00 to Friday 17:00 there, with a break from 17:00 to 18:00 each day. What the feed itself does at the two ends of the FX week is in the probe's log of 21 Nov 2026 (`jobs/probes/sessions_check.ts`, four weekends): Yahoo's bars for USD/JPY end on Friday at 16:55 to 17:00 New York and EUR/USD's at 17:25, and both begin again on Monday at 00:00 UTC (08:00 SGT), two hours after the table opens the week in New York's winter and three in its summer. From the table's opening to that first bar a pair is open by the timetable while its row is still Friday's close. The feed's health does not take Friday's prints for a stopped feed in those hours (`feedState` in `_shared/feedhealth.ts`, since 2026-11-21): from Sunday 17:00 New York until half an hour after Monday 00:00 UTC a currency's or a future's print from before the weekend is not counted, and one that has printed since is judged as at any hour; the rule of 19 Nov would have raised DATA ✕ and the red bar from Monday 06:30 SGT, and asked the second path to take over, on its first Monday. The probe read two pairs only; the minute job's own log of the two Sunday evenings on record (8 and 15 Nov 2026, New York's winter; the live check's part `sundays`) shows every pair then due answering with Friday's bar and none adding a bar from 21:00 to 23:00 UTC, and the CME futures' first bars of the week at 23:14 to 23:23 UTC. The probe's first section prints, for USD/JPY and ES=F by the minute job's own request, the first one-minute bar after the last gap of two hours or more, the newest (the time the server reads) and the count, when it is run on a Sunday between 22:30 and 23:59 UTC (best from 23:45) |
| Holidays | The rows of `sessions_cal`, which the page receives with `health`: Tokyo's from JPX's calendar (personal use) and New York's from NYSE's, each for 2026 and 2027, checked against the publishers' own pages on 7 Nov 2026 (migration `20261107000010`). A next open passes over them |
| Early closes | New York's, at 13:00 there: 27 Nov and 24 Dec 2026, 26 Nov 2027, 3 Jul and 24 Nov 2028, as NYSE's page "Holidays & Trading Hours" gave them to the source-probe `pf_rules` on 20 Nov 2026 (its lines are quoted in the session table). After one the market is CLOSED on the page and on the server |
| ", scheduled" | Every other market (Hong Kong, Shanghai, Seoul, Taipei, Mumbai, Singapore, Sydney, Frankfurt, Zurich, London, São Paulo, Mexico City, CME Globex, FX), New York and Tokyo after 31 Dec 2027, and any market when the calendar did not load: the Monitor does not hold those holidays, so the time is the timetable's and says so; on a local holiday the market stays shut |
| LAST PRINT, with what the Monitor knows | A row that is not live while its market's timetable has a session is not called CLOSED. In a session's first minutes on a delayed feed (its start plus the feed's delay, and fifteen minutes more): "first print due ~08:20 SGT". After them, for Tokyo and New York, whose holidays are held: "open since 08:00 SGT". For every other market: "session 16:00–00:30 SGT, scheduled" (the FX week: "session to 28 Nov 06:00 SGT, scheduled"): on a local holiday the Monitor does not hold there is no session, and it does not say the market is open |
| "next read 22:30 SGT" | The dollar index (`DX-Y.NYB`, ICE), the Cboe yield indices (`^FVX`, `^TNX`, `^TYX`) and `^VIX` and `^VXN` carry the market `NYSE` in the instruments table: that is when the server reads them, not their venue's session, and the Monitor holds neither Cboe's nor ICE's hours. The page's rule (`readInNewYork` in `web/src/lib/opens.ts`): a row whose market is `NYSE` and whose class is not Equities. Outside New York's session such a row says LAST PRINT and when it is next read, never CLOSED, an opening or NYSE's early close |
| A stock's page | The stock route sends no live state: the page reads it from the session table and the quote's own time (the exchange from the symbol's suffix, as the server's alerts do), so the chart says LIVE in the exchange's hours while the quote is no older than the feed's delay plus 18 minutes (the window of every row, `liveWindowMin` in `web/src/lib/movers.ts`; until 23 Nov 2026 thirty minutes, while the line beside the chart allowed eighteen), LAST PRINT in amber with its time when it is older, and CLOSED with the opening outside them. A stock on an exchange the table does not keep (`MC.PA`) says neither |

The words are made in `web/src/lib/opens.ts`. A midday break gives the afternoon's start; crypto, which never closes,
and an official yield, published once a day, have no such line.

Since 21 Nov 2026 a table says it without a hover too. The first line above the MARKETS table, RATES & FX's FX table
and WATCHLIST's names (above the list on a phone), in the scrolling and the one-screen layout, reads "Closed now: New
York opens 22:30 SGT · Hong Kong and Shanghai open 23 Nov 09:30 SGT, scheduled · Tokyo (holiday) opens 24 Nov 08:00
SGT · next read 22:30 SGT: VIX, DXY, UST 10Y" (`closedLine` in `web/src/lib/opens.ts`, `components/ClosedNow.tsx`):
the markets of that table's own rows that are shut, the soonest to open first, markets that open at the same moment in
one entry, the reason in brackets where the Monitor knows one (a holiday in a calendar it holds, a midday or daily
break, an early close today), then the rows it only reads in New York's hours. A holiday that an opening passes over
stands after it: on a Saturday before Tokyo's holiday of Monday 23 Nov, "Tokyo opens 24 Nov 08:00 SGT (23 Nov:
holiday)". While none of the table's markets is shut but a row is read only in New York's hours and New York is
shut, the line is its last part alone, with no "Closed now:" before it: "Next read 22:30 SGT: DXY" above RATES &
FX's FX table on a weekday, where the dollar index's row holds last night's print. With neither, the line is absent.
In the one-screen layout a page's own chart (a stock's, an instrument's, EQUITIES' index) keeps its stamp with the
opening after it; the small tiles there show neither.

Why a market is shut is on screen as well (the designer's D-65, 21 Nov 2026; it was in tooltips, and a phone has
none). Under a name in a phone's lists the state word is the reason: "Holiday", "Midday break" ("Daily break" for
Globex), "Closed early", and "Closed" where the market is shut by its hours; the opened row says it in full ("market
closed: a holiday in JPX's calendar (personal use) · opens 24 Nov 08:00 SGT"). A page's own chart begins the line after its stamp
with the reason, on both layouts: "holiday · opens 24 Nov 08:00 SGT", "midday break · opens 11:30 SGT", "early
close · opens 30 Nov 22:30 SGT", and names a holiday that the opening passes over ("opens 24 Nov 08:00 SGT · 23 Nov:
holiday"). The small chart tiles keep CLOSED and the opening until their head is rebuilt. The reasons come from the
same session table and calendar rows as the times (`SessionNote.why` and `skipped` in `web/src/lib/opens.ts`).

An old price in market hours says how old it is (D-66): a row with no live price while its market's timetable has a
session, after the session's first minutes, reads what its figure is as of under its name on a phone, in amber,
"Last print 08:40" ("Last print 20 Nov 14:30" for an earlier day, "Last close 23 Nov" for a booked close) where it
read "No new print"; on a tile and on a page's own chart the stamp's LAST PRINT is amber. A row read only in New
York's hours keeps the usual colour while New York is shut: its print is not late.

### Moves in σ (MARKETS, since 2026-11-20)

| On the page | Where it comes from |
|---|---|
| MOVERS IN σ (the ten largest of the day, any class) and the 1D IN σ column | Worked out by the Monitor from its stored daily closes (`_shared/sigma.ts`, and the database's `fn_table_stats` with the same rule): the day's change over the standard deviation of the instrument's own daily changes in the 63 sessions before it, a yield's in points of its level (bp), a price's in per cent. The newest change is never in its own yardstick. An official-curve yield's day counts once it is booked (Japan's, the euro area's, the UK's and Canada's curves are published a day late; the US Treasury's on the day itself, and its tooltip says "its newest published day"). Each figure's closes are on its tooltip |
| EQUITIES' MOVERS and SCREENER: 1D σ (since 2026-12-11) | Each index member's day in σ, by the rule of the 1D IN σ column: the server works it out on each row of `index_stats` (`memberDay` in `_shared/sigma.ts`, sent as `z1d` with `zN`, `zFrom` and `zTo`) from the member's own σ, which the statistics job stores since 2026-12-10 (`constituent_stats`' `sd63` and `sd63x`). A row at a quote printed after its last booked close (today's session, from the open until the statistics job books the day, which can be hours after the close) is measured against the 63 daily changes up to that booked close; a row at its booked close against the 63 before it, so the day measured is never in its own window. A window counts only where it ends where it should: the σ of an earlier close (left by a server of before writing to the new database) gives none. A dash under 60 changes. The cell's tooltip names the changes it is measured against, "63 changes, 11 Sep 2026–10 Dec 2026" (a New York member's), or "61 changes to 10 Dec 2026" where the window's first close is not stored, and says why a dash is one ("No σ: 59 daily changes stored, 60 needed"; "No σ stored for the close of 10 Dec 2026"). One that rounds to 0.0 has no sign, as in the 1D IN σ column. MOVERS draws it after 1W in both lists, SCREENER after 1D, sortable, on a computer only (neither phone layout has room for it on a line). MOVERS draws it only where a list has room for the widest figures the lists see (a price of 1,234,567, a 1D of +29.9%, a 1W of +123.4%, a 1D σ of +12.3σ) in both letter placements, by the list's own width, so that it follows the window and the text size as they change (a container query in `tokens.css`; `sim/logic.test.ts` works the widths out from the fonts and the zooms of `lib/prefs.ts`): from 623 CSS px (a list that leaves SECTOR out: from 462 to 560 px); in COMPACT's scrolling layout 650 and 481; in the one-screen layout 571 and every narrow list. There its room comes from LAST, 1D and 1W in proportion to their widest figures (LAST 10.76%, 1D 7.37%, 1W 8.5%, 1D σ 7.37% beside NAME 40% and SECTOR 26%; NAME 54.06% where SECTOR is left out), and NAME and SECTOR keep theirs. Under it the list is as without the column (at text L on a window of 1440×900, for one). SCREENER, whose columns take their figures' width and whose box scrolls sideways where they do not fit, draws it wherever the answer carries it. The column is drawn only where at least one row carries changes stored for its own close, a σ or a dash with its count: from a server of before, from the new server on a database without the σ columns, or before the statistics job has booked the list's σ (every row's window not yet stored, or only an earlier close's), there is none, rather than a column of "No σ stored" dashes; each list is booked at its own time, so one list can show the column while another does not yet. No new source; no migration since IDX-2σa's |
| EQUITIES' MOVERS on NASDAQ 100: Contrib. (since 2026-12-11; NASDAQ 100's page is behind its switch) | Each member's contribution, worked out by the page from what `index_stats` already sends (`web/src/lib/contrib.ts`; no new field): its 1D times its company's share of the market caps in Nasdaq's list, each company once (worked out from `weight`, each line's cap over the caps of the list, `_shared/constituents.ts`: since C1-FIX, 11 Dec 2026, a company with two share classes in the list, GOOG and GOOGL, counts once, at the larger of its classes' caps, in its share and in the caps it is a share of; before, at both; the page reads the priced lines alone, so a company whose other class has no price counts as one of a single class, its share over caps that still hold the other class's, and where any member of the list has no price the head's tooltip does not say that each company counts once), over 100, in percentage points of the Nasdaq 100's move. An estimate (E): the Nasdaq 100's own weights are not read. MOVERS draws it as its last column, after 1D σ (after 1W where 1D σ is not drawn), headed "Contrib.", its mark and unit in each list's caption ("Top 15 by 1D · Contrib. in pp (E)"); a cell "+0.17", "-0.05", or "0.00" with no sign where it rounds to zero, its tooltip "8.53% of the market caps in Nasdaq's list × 1D +2.04%", and where the list holds a company of two share classes "9.03% of the market caps in Nasdaq's list (each company once) × 1D +2.04%"; a dash where Nasdaq's list gives no market cap the Monitor can read for the member. A row MOVERS merges from the share classes of one company is that company once: its share times the 1D on the row (the class MOVERS shows: the more traded, then the larger by cap), the other class's 1D named, never added; its tooltip "GOOGL and GOOG, one company: 9.23% of the market caps in Nasdaq's list (each company once, at the larger of its classes' caps, GOOGL's) × GOOGL's 1D +1.02% (GOOG's +0.98%)" (the live check's shares of 11 Dec 2026, GOOG's 8.35% and GOOGL's 8.46% beside MSFT's 8.28%). On NASDAQ 100's page only (by the page, never the list: NASDAQ COMP reads the same list as a STAND-IN and draws none), on a computer only (neither phone layout has room for it on a line), where the rows carry the shares, and only where a list has room for its head "CONTRIB." and every other column's widest figure in both letter placements, by the list's own width as 1D σ is (`sim/logic.test.ts` [S10] works the widths out): beside 1D σ from 784 CSS px (COMPACT's scrolling layout 849; the one-screen layout 732, and narrow lists from 542 to 560), without it from 648 (narrow lists from 479 to 560), in COMPACT's scrolling layout 703 (521) and in the one-screen layout 606 (449). Its room comes from LAST, 1D, 1W and 1D σ, never from NAME or SECTOR; so at AUTO in the scrolling layout, whose lists are 720 CSS px on windows of 1,350 to 2,700 px, it is drawn only where the answer carries no 1D σ. MOVERS' head adds, after its line, "5 largest by cap share in Nasdaq's list together +0.84 pp (E) of the Nasdaq 100's +1.20%": the five companies with the largest shares, each counted once, their contributions added, against the Nasdaq 100's 1D as MARKETS writes it, only after the close: where the members' figures are booked closes, the Nasdaq 100's row on MARKETS is at its booked close of the members' day (a print, even of the same day, never), its 1D as shown is 0.10% or more either way, every row has a share, the shares the rows lack come to less than the fifth largest, every member of the list is priced and each of the five has its close of that day; and only where the whole line with it stands on one line of the head, else the head is as before. TAIEX's MOVERS says after its STAND-IN badge "contribution not shown: TWSE's total market value is not read". Neither phone layout draws any of it, nor does Help. No new source, no migration |
| TODAY · LAST SESSION (since 2026-11-21) | A currency's day ends at 17:00 New York and a CME future's with it, so at 07:00 SGT their day is an hour or two old and the strip had lost the session that had just ended. LAST SESSION is each instrument's newest completed day: the change between its two newest booked closes over the σ of the 63 daily changes that end at the earlier of them (`lastSession` and `tableLastSession` in `_shared/sigma.ts`, sent with each row of the table as `ls`; the database's `sd63x`, which never holds the change it measures). A roll day is counted within the new contract; where the size of a change of contract is not known there is no σ. A day is "completed" here once it is booked, by the run of 22:35 UTC (06:35 SGT): a currency's 35 minutes after 17:00 New York in its winter and 95 in its summer, and a CME future's with it in New York's winter. In New York's summer (from 15 Mar 2027) the booking run of 22:35 UTC finds Globex open again and leaves a future's day to the run of 07:05 UTC, so from Tuesday to Friday a future's LAST SESSION is the session before, with its date, until 15:05 SGT; booking a future's day by CME's trade date is in the backlog. The page opens on TODAY. No new source and no migration |
| The date beside a figure | A figure that is not of today in Singapore carries its day ("20 Nov"): on the strip and a phone's cards, after the name in the table, in a phone line's pill in place of "1D", and in the strip cell's and the name's tooltips (the table's 1D IN σ tooltip gives the last session's date). The table's CSV gives it in a column of its own after the name ("Figures of (blank: today in SGT)"; from a server that sends no days, "Figures of (not known: this answer carries no days)"), with the row's marks (ROLL, PROXY, DELAYED ~10m, LIVE) in another; until 2026-11-21 both ran into the name ("S&P 50023 Nov"). The file is named by the day in Singapore (until 22 Nov 2026 by the UTC day). A row the answer called live whose print is older than its feed's delay and a few minutes (a kept table, refreshes that fail) carries no LIVE or DELAYED mark: its day stands after its name, and its chart tile, on a computer and in a phone's opened row, says CLOSED with the opening or LAST PRINT with its time, as its line does (one rule for a row's state, `rowState` in `web/src/lib/opens.ts`; until 23 Nov 2026 the tile kept "LIVE" beside "opens 23 Nov 08:00 SGT"). A table kept on a device and read long after its answer came counts a row as live only while its print is recent (the feed's delay, fifteen minutes and three more: `stillLive` in `web/src/lib/movers.ts`), so an old print carries its day. The day is the row's own (the SGT date of its last print, or the date of its booked close or published yield), so nothing is worked out for it. Under LAST SESSION every figure carries its session's date. A server from before sends no `ls`, and the page then shows neither the choice nor a day |
| "last session -2.2σ" under a figure | For three hours after 17:00 New York (to 09:00 SGT in New York's winter, 08:00 in its summer) a currency's cell on TODAY shows the session that has just ended under the new day's figure, once that session is booked (06:35 SGT) and has a σ (`youngDay` and `showsLast` in `web/src/lib/movers.ts`); a phone's opened row says the same in words, as it has no tooltip. A CME future's cell does not from Tuesday to Friday: in New York's winter the server dates a future's quote by New York's calendar day, so until midnight there its row is the booked close of the session that has just ended, with its date beside it, and the figure is that session's own; in New York's summer the run of 22:35 UTC does not book that session (Globex is open again), so until the run of 07:05 UTC (15:05 SGT) the row is the live print, its 1D from the close before that session, over two sessions, with no date. On a Monday morning no day has ended since Friday's, and in New York's winter a pair's and a future's cell both show Friday's session under the new week's figure, from the week's first print until three hours after Sunday 17:00 New York (since 2026-11-21; before, the three hours were counted from Friday's bell and the line never showed on a Monday); in its summer those three hours end at 00:00 UTC, as a pair's first bar comes, so a pair's cell does not. The local copy shows the line under a future on every morning, which the live Monitor does not |
| σ moves in the alert list and as notifications | The same figure, for every currency, yield, commodity, volatility index, future and coin (the equity indices keep their ±3% alert): raised from 2σ, one per instrument and session, updated while the move grows; the lists everyone reads show them from 2.5σ, and each device chooses its kinds and its own line (2, 2.5 or 3σ) in Notifications. Each names its σ, its window and its source |

### A future's contract and its rolls (B-27, since 2026-11-20)

The Monitor's futures (ES=F, CL=F, GC=F …) are Yahoo's front-month series: on a roll day the series moves to the next
contract without adjustment, and that step is not a move. With each minute's prices the Monitor reads which named
contract Yahoo's quote is on (`underlyingSymbol`; its short name can lag a roll) and that contract's own previous close,
and records a roll when the contract changes (`fut_contracts`, `fut_rolls`; `_shared/futures.ts`). A roll day's 1D is the
change within the new contract (MARKETS marks it ROLL), and the change of contract is left out of the 1D in σ and its
63-session σ, σ vs 1M avg, the σ alerts, and the page's realised volatility, its percentile and the largest rise and fall.
Where the source did not give a change of contract's size, σ vs 1M avg is none (a dash, on MARKETS and on the page alike)
while its 21 closes hold that change, and on a roll day whose size is not known.
The page names the contract, its expiry and the last change of contract (labelled Yahoo Finance (unofficial), as the
owner decided for Yahoo's named contracts), and marks each roll on the chart. Yahoo keeps no expired contract, so rolls
before the Monitor's record are not known: the record starts with what the source probe of 20 Nov 2026 read (five rolls
of that day measured; earlier ones in its six months dated, their change of contract not known, those days left out),
and the page says from when it runs. The 52-week range, vs 200D and the changes over 1W to
36M stay the series' own.

A new source is tried from GitHub's machines before a job is built on it: a read-only script in `jobs/probes/`
(the pattern is `jobs/probes/example.ts`), run by the `source-probe` workflow on the branch that holds it
(Actions › source-probe › Run workflow). It writes nothing and is given no secrets, with one exception asked for by
name: the input `sec_user_agent` = true gives the probe's own step, and no other, the secret `SEC_USER_AGENT` (the
contact the SEC asks automated readers to declare), which a probe of sec.gov (`pf_sec`) sends only as its User-Agent
and never prints.

Four probes ask a fixed list of addresses and nothing else (the first two since 24 Nov 2026, the last two since
IDX-0f, 30 Nov 2026; the third, `ix_giw`, is on hold since that day and asks nothing while it is, as its entry says;
the fourth then asks Yahoo through the probe helpers, as its entry says):

- `ix_terms` (IDX-0e; run with runtime `deno`): the terms of the index candidates, read before any list of SOX or
  TAIEX is built. It asks these 13 addresses, all https, in this order: `www.nasdaq.com` `/robots.txt` and `/legal`;
  `indexes.nasdaqomx.com` `/robots.txt` and `/Home/Disclaimer`; `www.nasdaqtrader.com` `/robots.txt` and
  `/content/technicalsupport/dataproducts/indexdatapolicy.pdf`; `www.invesco.com` `/robots.txt` and
  `/us/en/resources/terms-of-use.html`; `data.gov.tw` `/robots.txt`, `/license` and `/en/license`;
  `openapi.twse.com.tw` `/robots.txt` and `/v1/swagger.json`. Each host's `robots.txt` comes first, read as RFC 9309
  §2.3.1 says (since IDX-0e2, 24 Nov 2026: the probe's first run, 45384712261, found four of them answering 404, 302, 500 and 404, and
  asked no page of those hosts): a 2xx is the file, read when it is text and not an HTML page; a 3xx is followed only to
  that same address (https, its host, the path `/robots.txt`, no query), at most 5 times, each only where the budget
  keeps a place for every address still to come; a 4xx other than 429 means there is no file, so every path is allowed
  (the log: "robots.txt: none (4xx): every path allowed by RFC 9309"); a 429 (and again a 429 where it is asked once more), a 5xx, no
  answer, a redirect not followed and a file that cannot be read (not text, an HTML page, over 512 KiB) mean complete
  disallow: no page of that host is asked, and the log says which it was. RFC 9309 makes a 5xx and a network error
  complete disallow (§2.3.1.4) and names the 400–499 range "unavailable" (§2.3.1.3); a 429 is held as a 5xx is, the
  stricter reading. Where a file was read, a page is asked only when it allows the page's own path (the group for the
  probe's own name, else the one for every reader; the longest matching rule decides, an Allow on a tie). A group's
  User-agent lines end only at an Allow or a Disallow line, so a Sitemap, Crawl-delay, Host or other record between two
  of them does not split the group, and a line ends only at CR or LF, its comment running from `#` to its end (since the
  check of IDX-0e2, as Google's reference parser reads RFC 9309; until then such a record split the group, and a
  comment holding U+2028 or U+2029 lost its line, either of which could leave a disallowed page asked). Requests to
  one host are 3 s apart, or the file's Crawl-delay where that is longer, and a Crawl-delay over 30 s holds the host's
  pages. A page's redirect is not followed: the log says only that the answer redirected, to its own host or another, and
  whether the target's path is the asked path give or take a trailing slash. No link of a page is read, and no address
  is built. At most 14 requests: an address that answered 429 is asked once more, after 10 s, only where the site
  asked for no longer wait, and a `robots.txt` that redirected to itself is asked again after 10 s, each only where the
  budget keeps a place for every address still to come (13 addresses in a budget of 14: one place to spare, and one more
  for each page not asked before the address asked again; so a `robots.txt` that redirects to itself every time is
  followed 5 times only where 4 pages or more before it were not asked, and at most once where every page before it was
  asked). Its User-Agent names a
  research probe and nothing else (no name, contact or project). A page is NOT READ unless it answered 200 with the
  type expected (HTML, the PDF, JSON) and 200 characters of text or more: an HTML page's visible text (scripts, styles
  and templates left out, its alt and title attributes and `<noscript>` read), a PDF's text by unpdf under Deno (none
  under Node, where the PDF is NOT READ). A page HOLDS when a word of its list of automated reading or of its list of
  re-use and a word that limits both stand anywhere on it, and else PASSES, unless the words that would hold it stand
  in its scripts' data (a JSON script or a template): then NOT READ. The lists are the strict gate's of IDX-0c, with the
  words its reviews found it lacked. Of data.gov.tw's two pages it says whether the title or a heading names
  政府資料開放授權條款 (`/license`) or Open Government Data License (`/en/license`); of `swagger.json` only whether
  `info.license` is there, whether its url is exactly `https://data.gov.tw/license` or `https://data.gov.tw/en/license`,
  and how many operations name exactly that url as their own licence. It prints only these addresses, status numbers,
  the type as html, pdf, json, text or other, counts of bytes and characters, yes or no, and the words of its own
  lists that matched, each once with its count: never a page's title, sentence or link, an address from a page or a
  header, a header's value, a cookie, a date of the server's (last-modified only as yes or no) or an error's message.
  Its last lines give each candidate HOLD, PASS or NOT READ with those words (SOX via Nasdaq: `/legal`, Global Index
  Watch's disclaimer and the index data policy; SOX via Invesco: its terms of use; TAIEX via TWSE Open Data: the two
  licence pages and `swagger.json`'s licence fields): HOLD when any of its pages holds, PASS only when every one was
  read and passes (for TAIEX, with both licence pages naming the licence and `swagger.json`'s licence url exactly
  it), else NOT READ; then the requests made out of 14. It imports no file of the repository, since the helpers of
  `jobs/probes/lib.ts` print what they read; its one import is unpdf's, for the PDF, pinned at 2.2.1 (since IDX-0e2;
  the version its checks read PDFs with). Its rules for `robots.txt` are exported, and `ix_sox` reads its own by them.
  Tried again for IDX-4c on 30 Nov 2026 (run 46488139714) and on 9 Dec 2026 (run 48193627405), with the same answers
  both times: `data.gov.tw`'s `robots.txt` answered 500 again (complete disallow: neither licence page was asked),
  `openapi.twse.com.tw`'s answered 404 (no file) and `swagger.json` 200, with no `info.license` and no operation naming
  the licence, in 10 of 14 requests: TAIEX NOT READ, so nothing changed.
- `ix_sox` (IDX-0e2; run with runtime `deno`): SOX's members from Nasdaq's own list, released by the owner on 24 Nov 2026
  after `ix_terms`' run held `nasdaq.com/legal`: Nasdaq's lists are read for personal use (the Nasdaq-100 kept as the
  Monitor reads it, SOX from Nasdaq; Invesco's holdings are not used), and the log's first lines state that release. It asks these 3
  addresses, all https, in this order: `api.nasdaq.com` `/robots.txt`, `/api/quote/list-type/nasdaq100` and
  `/api/quote/list-type/sox`. Its `robots.txt` comes first, read by `ix_terms`' rules (above); since the probe sends the
  Monitor's User-Agent and names no product of its own, a list is allowed only when the group for every reader allows its
  path and so does each group the file has for a product that User-Agent names (Mozilla, AppleWebKit, Chrome, Safari).
  Since IDX-0e3 the owner's release of 24 Nov 2026, about 13:30 UTC ("Keep both as personal use", after this probe's run
  found `api.nasdaq.com`'s `robots.txt`, 200, with a group for every reader that disallows both lists) is the file's
  `OWNER_RELEASED_DESPITE_ROBOTS = true`: for these two list addresses alone, a `robots.txt` that was read and disallows
  a list no longer holds it. `robots.txt` is still asked first and its line printed as before; each list it disallows
  says so ("robots.txt disallows it; asked by the owner's release"), and the log prints "the owner released these two
  addresses despite robots.txt (24 Nov 2026, personal use)" before the first list is asked. A `robots.txt` that was not
  read (a 5xx, a 429, no answer, a redirect elsewhere, an HTML page in its place) still holds both lists, as does one
  that asks for more than 30 s between requests; with the release false, a list is asked only where `robots.txt` allows it.
  The Nasdaq-100's list is the address `fetchNasdaq100` (`supabase/functions/_shared/constituents.ts`) reads every day
  (the server's constituents job, 00:40 UTC), asked as the control with the headers that function sends (the Monitor's User-Agent from
  `_shared/http.ts`, `accept: application/json`, and `www.nasdaq.com` as `origin` and `referer`); SOX's is asked with the
  same. The requests are 3 s apart, or the file's Crawl-delay where that is longer (one over 30 s holds both lists),
  each a GET with redirect `manual`: no redirect of a list is followed, and no address is built. At most 4 requests: an
  address that answered 429 is asked once more, after 10 s, only where the site asked for no longer wait, and the
  `robots.txt` again where it redirected to itself, each only where the budget keeps a place for every address still
  to come. A list's answer (any 2xx, as `fetchText` takes one) is read as JSON, as `fetchNasdaq100` reads it, and the log
  gives for each list the status, the type (html, pdf, json, text or other), the bytes, whether it has the shape
  `fetchNasdaq100` parses (`data.data.rows`, one row or more, each with `symbol` and `companyName` as text, `marketCap` as
  text or a number, and `sector`, where given, as text or null), the number of rows, how many rows carry each of those four
  columns, and how many other keys the rows carry (counted, not named); for SOX's list also its member symbols that have
  a ticker's form (`^[A-Z][A-Z0-9.]{0,6}$`, after trimming; any other value is counted, not printed), and how many rows
  have a weight-like field (a key that names a weight) and how many of those hold a number; and then the requests made
  out of 4. Nothing else of an answer is printed: never a header's value, a cookie, a server's date, a company's name, a
  sector, a cap, another column's name or value, an address from an answer or an error's message. Its one import is
  from `ix_terms`: the rules for `robots.txt` and the helpers that read an answer, none of which prints anything.
- `ix_giw` (IDX-0f; run with runtime `deno`): **on hold since 30 Nov 2026, and it has not been run.** The re-check of
  that day made two findings in its stop rule: in cases a server would have to construct on purpose, a page on which a
  browser shows a password field, or a page with a meta refresh to another address, could be followed by a further
  page, where the owner's release has the reading stop at a login. While `HELD` is `true` in `jobs/probes/ix_giw.ts`,
  a run of the program makes no request of any kind, not to `robots.txt` either, sets no timer, prints one line
  ("ix_giw is on hold since 30 Nov 2026: a re-check found constructed cases in which it could ask a further page after
  a login page or after a meta refresh to another address. Nothing was asked: no request was made, not to robots.txt
  either.") and ends with exit 0; `HELD` is a constant of the file, which no input of the workflow, no argument and no
  variable of the environment sets. With runtime `deno` the public log may first show Deno's own download of the npm
  packages the jobs use, before the program starts: that is the runtime's, as for every Deno probe, not the probe's.
  The probe returns as a new slice, IDX-0g, which asks `robots.txt` and one page a
  run, the log of each run read before a later run asks a further page. What follows is the probe as it was reviewed:
  what a run does once the hold is lifted, and what the logic checks still run offline (section [AW]).
  SOX's members from Nasdaq's index site, Global Index Watch, released by the
  owner on 24 Nov 2026 after `ix_sox`' run found no SOX list on Nasdaq's list endpoint: the site may be read for SOX's
  members for personal use, at most 3 page reads; where the list needs a login or is not there the reading stops, and no
  account is created; the log's first lines state that release. It asks these 4 addresses, all https, in this order:
  `indexes.nasdaqomx.com` `/robots.txt`, `/Index/Weighting/SOX`, `/Index/Overview/SOX` and `/Index/Breakdown/SOX`. Its
  `robots.txt` comes first, read by `ix_terms`' rules (above), for every reader and for each product the Monitor's
  User-Agent names, which it sends. There is no release despite `robots.txt` for this probe: a page the file disallows
  is not asked, nor any page when the file was not read or asks for more than 30 s between requests.
  When the next page is asked (since round 3 of IDX-0f, 30 Nov 2026; the log's header says the same): only after a
  page whose whole body was read as text, that holds no password pattern and names no other address in a meta refresh
  or a Refresh header, and on which no list was read. Everything else ends the reading, and the summary names the stop with the count of pages
  asked: the list (28 or more symbols) read on a page; an answer of 401 or of 403 (a refusal is read as a login; its
  body is not read); any answer of 3xx (not followed); a meta refresh in the page's text, or a Refresh header, to another address (compared
  without the fragment; one with no address or to the page's own address is none; one whose address the probe could
  not read counts as to another); an answer of 429 (a page is never asked a second time: the owner's "at most 3 page
  reads" is read as at most 3 requests to page addresses in all); no answer; a body that could not be read whole as
  text (over 4 MB, a type that is not text such as a PDF, an image or JSON, or bytes that do not decode); and the
  password pattern in the body. A login word alone (a link named "Log in") does not stop the reading. For every status
  but 401, 403, 429 and 3xx (200, 203, 404, 410, 5xx and the rest) the body is read, up to 4 MB, when it is typed HTML or
  text or carries no Content-Type, and the two tests are applied to it; the list, the counts and the symbols are read
  only from an answer of 200 typed HTML. (Until round 2 the three pages were asked whatever the first answered; in
  round 2 the probe stopped at a 401, a password field or a redirect, looked for the field with a tag reader on a 200
  typed HTML alone, and asked a page that answered 429 a second time.)
  The two tests are tests of the page's text, not of its tags, and err on the side of stopping. The body is decoded by
  its byte-order mark, else by the charset its Content-Type names, else by the one a meta names in its first 4,096
  bytes (UTF-16 there is read as UTF-8, as a browser does), else as UTF-8; character references are decoded first
  (named, decimal and hex, with or without their semicolon; for the password pattern up to four times over, since an
  iframe's srcdoc is decoded again as the frame's page); comments, scripts, styles, templates, noscript and
  textareas are included; and each test is made again on the body with each of its bytes read as one character, so
  that a charset named wrongly hides nothing of an ASCII page. The password pattern is "type", "=" and "password" in that order, in any letter case, with
  optional white space between them and an optional quote of either kind before "password"
  (`type\s*=\s*["']?\s*password`), with no limit on a tag's length: the test is of the page's text and may stop where a browser shows no field (a
  script that sets `.type = "password"` stops the reading too). The meta refresh is looked for wherever "http-equiv",
  "=" and "refresh" stand so: the text from the `<` before (4,096 characters back at most) to the `<` after is searched
  for each content value, whose address is set on the page's address; the worst of several counts. A Refresh header, which a meta
  refresh stands for, is read the same way, its value as a content value. The log prints
  "a meta refresh or a Refresh header: no", "to itself or with no address" or "to another address", never the address.
  The requests are
  3 s apart, or the file's Crawl-delay where that is longer, each a GET with redirect `manual`: no redirect is followed
  (the log says only that the answer redirected, to the same host or to another), no cookie is sent, no form is
  submitted, no link of a page is read, and no export or download address is built. At most 5 requests: at most 2 to
  `robots.txt` (one that answered 429, only where the site asked for no longer wait, or that redirected to itself, is
  asked once more, after 10 s; no Crawl-delay is known before the file is read) and at most 3 to page addresses, each
  page once; so a run reads 3 pages at most. For a page whose whole body was read as text the log gives its status,
  type and bytes and the two tests' answers. A page that answered 200 as
  HTML is read for the list, and the log gives the
  characters of its visible text, the login words of the probe's own list that it holds, each once with its count (log
  in, login, sign in, sign-in, subscribe, subscription, register, password). Then,
  so that one log tells a table drawn by script from one that is not there as far as a page's HTML can (a script's file
  is never asked), counts alone: its script elements, those
  with a src (no address is printed), its forms and whether it has a noscript element; the quoted strings of a ticker's
  form inside its scripts, and those that stand as a value in JSON elsewhere in the page, each with the count of
  distinct ones (none is printed), and, counted apart, the strings of a ticker's form between escaped quotes inside its
  scripts; and how often each of the probe's six words for the list (SOX, weight, constituent,
  component, symbol, ticker) stands in the visible text, in the tags outside scripts (the names and values of
  attributes: ids, classes, data- attributes; the values of href, src, action and formaction left out) and, separately,
  inside the scripts (SOX in capitals, the others
  in any case and inside a longer word; weight not after "font"). Then its tables: their number, those with no row and
  the rows of the largest whether or not it holds a ticker, those of them that hold a `td`, and the cells that hold a
  token of a ticker's form in brackets (the shape "Name (NVDA)": counted, never printed); and, of the table whose one
  column has the most distinct
  cells of a ticker's form (`^[A-Z][A-Z0-9]{0,5}(\.[A-Z])?$`: one dot at most, so BRK.B stays): its rows, those cells,
  the symbols themselves (40 at most; the rest, and any other value of that column, are counted, not printed), the
  cells that are header-like (a cell of a ticker's form in a row whose other cells hold no number, that is no digit,
  as SYMBOL over a column: counted, not printed) and the values of a ticker's letters that are longer or hold a second dot (counted,
  not printed), whether a column of numbers with a decimal point or a % exists, with the cells and the sum
  to two places of the one that sums nearest 100 (a weight column sums to about 100), and whether a date-shaped token
  (digits and separators) stands within 40 characters after "as of", "trade date" or "date", or in a field named for a
  date. A cell is a `td`, or a `th` outside the table's first row (a `th` in the first row is a heading, unless it says
  `scope="row"`); a cell that holds a symbol and a name gives its first piece between two tags that is of a ticker's
  form (`NVDA<br>Name`, or a symbol in a link followed by text). A name of several words with no tag between them gives
  none; a one-word name of six capitals or fewer, or a first word in a tag of its own, is of a ticker's form and is read
  as a symbol; a table nested in a cell is read on its own, and
  its outer table goes on after it. A script element is read to its first closing tag (the double-escaped form is not
  followed, so what a browser still holds as script there is read as the page); a noscript element's text counts as
  visible text; an empty comment written `<!-->` or `<!--->` is a closed comment. Then a summary of five lines, which
  never answers for what was not read: how many of the 3 pages were asked and why the
  reading stopped (where it did not: "none of the N pages read" carries the list or holds either test's pattern); SOX's
  list found (28 or more symbols in one column of one table, the header-like among them), yes or
  no, with the pages read for the list;
  behind a login, yes (no list was read, and the last page asked holds the password pattern or answered 401), no (the
  list was read, or the three pages were read for the list and none holds a login word or the password pattern) or
  unknown (no list was read, and a page
  only links to or names a login while none asks for one, which is how a public page with a login link in its menu and
  a table drawn by script reads, with the pages read and not read for the list counted; or the last page asked answered
  403, a refusal that stops the reading as a login does and does not say that a login would open the page; or it
  redirected or names another address in a meta refresh or a Refresh header, which is not followed,
  so that what it leads to is not read; or a page was not read: one not asked, not answered or not read whole says
  nothing of a login); weights, yes where
  the list's page has a column of 28 or more numbers that sums to about 100, or to about 1; and whether the list may
  be drawn by script: yes where no list was read and a page read for the list meets one of two conditions, which the
  line prints apart: pages whose scripts or JSON hold 28 or more distinct strings of a ticker's form (quoted, or
  between escaped quotes), and pages whose scripts name "weight" or "constituent" 1 time or more; no where
  the list was read in a table, or where no page read for the list meets either or has a script element with a src;
  not known where no page was read for the list, or where neither condition is met and a page read has a script element
  with a src ("script elements with a src on the pages read: N; a script's file is never asked"). Under that last
  answer the login line says "the list is not in these pages' HTML" in place of "the list is not on these pages"; under
  "yes" it says that no table of these pages carries the list; and where a page holds 28 or more cells with a token in
  brackets it says so. Then the requests made
  out of 5, with those to `robots.txt` out of 2 and to page addresses out of 3. Nothing else
  of an answer is printed: never a title, a sentence, a header's value, a link or an address from an answer, a cookie, a
  server's date, a company's name of several words, a cell that is no ticker, a string of a script or of JSON, a word of
  a body read for the two tests alone, or an error's message. Its
  one import is from `ix_terms`.
- `ix_twse` (IDX-0f; run with runtime `deno`): TAIEX's stand-in list from TWSE's open API, released by the owner on
  24 Nov 2026 ("Go ahead on the search evidence"): TWSE's listed-companies data may be read from its open API, credited
  and marked STAND-IN, although the licence page (`data.gov.tw`) could not be read and `swagger.json` names no licence;
  the log's first lines state that release. It asks these 3 addresses, all https, in this order: `openapi.twse.com.tw`
  `/robots.txt`, `/v1/swagger.json` and `/v1/opendata/t187ap03_L`. Its `robots.txt` comes first, read by `ix_terms`'
  rules (above), for every reader and for each product the Monitor's User-Agent names, which it sends; there is no
  release despite `robots.txt` for this probe. The dataset (TWSE's listed companies; its path comes from third-party
  code) is asked only when `swagger.json`'s paths hold exactly the key `/opendata/t187ap03_L` and the description gives
  no other base than `/v1`: else the log says "not in swagger", with the count of path keys that contain "t187ap03".
  The requests are 3 s apart, or the file's Crawl-delay where that is longer (one over 30 s holds both), each a GET
  with redirect `manual`: no redirect is followed and no address is built. At most 4 requests to TWSE: an address that
  answered 429 is asked once more, after 10 s, only where the site asked for no longer wait, and the `robots.txt` again
  where it redirected to itself, each only where the budget keeps a place for every address still to come. Then, only
  when the dataset was read and holds a four-digit code, Yahoo Finance (unofficial) is asked through the probe helpers
  alone (`yahooSession` of `jobs/probes/lib.ts`; `quotes`, `yget` and `sparkOf` of `jobs/probes/yahoo_lib.ts`), at their
  own pace, which is not this probe's 3 s and was accepted as theirs on 30 Nov 2026 (0.8 s between the cookie's request
  and the crumb's, none after the crumb's, 1.2 s after the quote's and after the spark's, and a 429 asked again once
  5 s after that): the session (2 requests), one quote of the first 100 four-digit codes, each as `<code>.TW`, and one 5-year
  daily spark of the first 20 of them. At most 5 requests to Yahoo: while the helpers run, `fetch` is the probe's own
  gate, which lets through those four addresses alone, each with redirect `manual`, in the order cookie, crumb, quote,
  spark, the cookie's and the crumb's once and the quote's and the spark's a second time only after a 429, counts the
  429s and makes no request once 5 are made (so the helpers' retry of a second 429 may go unasked). No redirect is
  followed, whatever its target: the helpers follow one by asking again, and until IDX-0f's check (30 Nov 2026) the
  gate let that request through when the target was one of the four addresses. Now it counts every answer of
  3xx and refuses every request after it, to any address, until the probe begins its next step (the session,
  the quote, the spark), and an address a redirect named is not asked afterwards in the run (a quote that redirects to
  the spark's address leaves the spark unasked; a cookie's address that redirects leaves the crumb unasked); since
  round 2 of 30 Nov 2026 the address a Location names is compared without its fragment, which no request sends, so the
  spark's address with a fragment after it is the spark's address, and since round 3 of that day without a user and
  password before its host; and
  the console is silent, since the helpers print an address, a content type and the first characters of an answer that
  is not JSON. The session's cookie and crumb are never printed. The log gives for `swagger.json` its status, type and
  bytes, the count of its path keys, the keys that are plain paths (`^\/[A-Za-z0-9_/.-]{1,59}$`, 200 at most; so a key of 60 characters at most, and of them only
  those with no `//` and no `..` segment, since a key that begins `//host/` reads as an address; the others
  are counted) and whether its base is `/v1`; for the dataset its status, type and bytes, whether it is a JSON list, its
  rows (20,000 at most are read), the first row's key names (`^[\p{L}\p{N}_]{1,40}$`: letters, digits, CJK and underscores; 40 keys at most; the
  others are counted), for each key how many rows carry a value, the company code's key (by its name, 公司代號 first,
  else the key whose values are four digits in the most rows) with the rows whose code is four digits, of another shape
  or empty, the distinct values with their counts of every key whose values are all one or two digits (industry
  codes), and the least and the greatest value of every key whose values are all 7 or 8 digits and each a date (ROC or
  Gregorian; a key of such digits that are not all dates is counted, not printed); for Yahoo whether the session was
  received, whether the quote answered, the symbols it returned, how many carry a price and how many a market cap above
  zero, whether the spark answered, the symbols it returned and how many have 64 closes or more, and a line of counts: the
  answers of 429, the answers of 3xx (a redirect, or a 300 with no Location), the redirects followed (a request sent next to the address one named:
  none, by the gate's rules), the requests refused while a redirect stood, those not made to an address a redirect had
  named, those not made because 5 were made, and other requests not made (another address, or out of the probe's
  order); and then the requests made out of 4 to TWSE and out of 5 to Yahoo. No company's name is printed, no symbol and no code, and
  nothing else of an answer: never a title, a sentence, a header's value, a cookie, a crumb, a server's date, an address
  from an answer or an error's message. Its imports are `ix_terms` (the rules for `robots.txt`) and the two helper
  files; `jobs/deno.lock` holds the packages `lib.ts` names (fflate, unpdf) since IDX-0f, so that Deno checks the probe
  with the lock frozen.

Since 21 Nov 2026 (the paper portfolio's second run of probes, `pf_*`) a probe reads a site's `robots.txt` before any
page or file of it, does not ask a path that file holds (one exception, the owner's: since IDX-0e3 `ix_sox` asks its two
Nasdaq lists although a `robots.txt` that was read disallows them, as its entry says), and says what it read and what it did not (`robots()` in
`jobs/probes/lib.ts`: a `robots.txt` that answers 404 or another 4xx, or with an HTML page in its place, is "no
robots.txt read", never a file that allows, and the probe reads on, as RFC 9309 reads a 4xx; a file of directives is
the site's rules whatever type it is served as; one that answers 5xx holds every path; one that answers 429 is asked
once more; a Crawl-delay longer than the probe's own pace is kept, up to thirty seconds; the four probes above read
theirs as their entries say). Whether a site whose
`robots.txt` answers 401, 403 or 418 should be read at all is a question put to the owner: until it is answered a probe
still reads such a site's pages and says so, and sends it no form (`pf_rates` holds its one POST there). The probes of
publishers' files (`pf_bench`, `pf_borrow`) also read the site's terms, by its own link, before any data file of it
(`readTerms()`, `termsBar()`): a line that forbids automated reading, or that forbids copying, reproducing, storing,
publishing or redistributing and names no purpose the ban is limited to (commercial use named among the banned acts is
none: "any copying, redistribution or commercial use … is prohibited"), holds that site's files and is printed for a
person to read, and that finding goes to the owner. A sentence of two bans is read ban by ban, so the purpose one
names does not free the other, where a semicolon parts them ("…; you may not redistribute it", "…; nor may you use it
…"), or ", nor", or "and", "but", "while" or "whereas" before a second ban that has its own subject, a pronoun or a
noun before its own "may not", "is prohibited", "requires our consent" or the like ("…, and redistribution of the
data is prohibited"), or its own "may not", "must not", "cannot" or the like ("…, and may not use it for commercial
purposes"), and in Japanese 「し、」 or 「、また」 after a ban verb (商用目的での転載を禁止し、また再配布も禁止します。); 「し、」
joins the acts of one ban only after one of the 34 acts the gate lists (複製し、, 転載し、, 配布し、, 利用し、 …), 「、また」 only
right after one of them (複製、また転載), and 「、または」 is "or" where no 「し、」 parts the sentence
(商用目的で、本データを複製し、または再配布することを禁止します。 holds nothing; since the check of fix part 5, 23 Nov 2026, before
which it held the files); elsewhere they part it as they part two bans, 「、また」 after an act's 〜し and 「し、」 after an act
the list lacks (転用し、, 改編し、, 取得し、) among them, so that a single ban whose limit to commercial use is named before
that mark is read as two, its second act without the limit, and holds the files (商用目的で、本データを複製し、また再配布することを禁止します。,
商用目的で、本データを転用し、または再配布することを禁止します。; 「、さらに」, 「、かつ」 and 「、なお」 part it as 「、また」 does);
a list after a lead-in that bans ("You agree not to: …; …; …") is read item by item with its lead-in. A second ban whose "otherwise" or "any
other" refers back to a grant of personal, private, non-commercial or internal use in the same sentence is read with
that grant ("You may store the data for your personal, non-commercial use, but must not otherwise copy it." holds
nothing, nor does "…; any other copying is prohibited"); one whose "otherwise" or "any other" names another object or
party is read on its own ("You may use the data for personal use, but you may not distribute it to any other party."
holds the files, and so do "unless otherwise agreed", "except as otherwise permitted" and "in any other system"; from
the check of fix part 4 until that of fix part 5, 23 Nov 2026, such a line held nothing), and "publication" is an act
of re-use only when it is done to a site's data ("Publication of the data in any medium requires our consent." holds
the files; "This publication does not constitute investment advice." does not; both since the check of fix part 4,
23 Nov 2026). Still read as none, so that such a line does not hold the files: a purpose named for one of the acts a
single ban lists is read as the whole ban's ("You may not copy or redistribute the data or use it for commercial
purposes.", "Copying and redistribution of the data, and their use for commercial purposes, are prohibited."), and so
is a ban named only by "as is" ("Copying the data for commercial purposes is prohibited, as is its redistribution.")
or joined by "nor" without a comma ("You may not copy the data nor use it for commercial purposes."); a second ban in
words the clause split does not know ("You may not copy the data for commercial purposes, and redistribution is also
strictly prohibited.", "You may not copy the data for commercial purposes, and any redistribution shall be
prohibited.", "You may not copy the data for commercial purposes, but redistribution of the content is never
permitted.", "You may not copy the data for commercial purposes, and redistribution requires a separate licence."); in
Japanese, a second ban joined otherwise than by a 「し、」, 「、また」, 「、さらに」, 「、かつ」 or 「、なお」 that parts the sentence
(商用目的での転載は禁止されており、再配布も禁止されています。, 商用目的の転載は禁止、再配布も禁止します。,
商用目的での転載を禁止するとともに、再配布も禁止します。);
and a publication that is not "publication of" the site's data with "the", "any", "its", "our", "their", "all" or no
word between ("Publication of this content is prohibited without our prior written consent.", "Any publication of
these figures requires our prior written consent.", "Publication of such data without our consent is prohibited.",
"Publication of the Nikkei Stock Average requires a licence from Nikkei Inc.", "Publication in any form is prohibited
without our consent.", "Publication or broadcast of this information is prohibited."). The gate errs the other way
elsewhere: it holds the files for some lines that bar nothing of a site's data ("We will never sell your personal
information.", "Information published here does not constitute advice."), for a grant in words it does not know, whose
second ban is then read on its own ("You may view and print pages for your personal use, but may not otherwise
reproduce them.", "You are welcome to download the data for your personal use, but must not otherwise copy it."), and
where 「、また」 joins two things of one ban that ends in no act (商用目的での当サイトの情報、また掲載画像の転載を禁止します。); a page
reached by a "legal" link counts as the terms only when its title or first
heading names them and its lines cover two of the subjects the gate reads or carry a ban (since 22 Nov 2026: by its
name alone, or by two stray lines, a page counted as the terms read), and where no terms are found the files that need
them stay unread. Until 21 Nov 2026 the gate knew a ban only by the wordings it was modelled on (a word of
automated reading; "any purpose", "any form", "any means"; JPX's, Nomura's and Cboe's lines): it printed "none matched"
above iShares UK's sentence that forbids copying and reproducing, and `pf_bench` went on to ask that site's product
data (the address answered 404; nothing was read). The probes of governments', central banks' and regulators' own pages (`pf_rules`, `pf_holidays`, `pf_rates`) read
`robots.txt` only. The helper also refuses four kinds of address outright, whichever probe asks, reading each address
as its request will go (the host without a trailing dot, escapes decoded) and putting every redirect to the same test,
one hop at a time: `jpx.co.jp`; Cboe's VIX-family history files; Nomura's holdings files; and, since 23 Nov 2026,
NYSE's Reg SHO threshold list, its page and its download (any path of `nyse.com` that names "threshold", and the
page `/regulation/regulation-sho` that its page ended at on 21 Nov), by the owner's answer of that day, "Go without"
(ICE's terms, which NYSE's page links, prohibit robots unless ICE permits): `pf_borrow` still asks NYSE's `robots.txt`,
and the hold refuses its page and its download before any request. On `jpx.co.jp` the files of
the owner's first answer below, the list of triggered short-selling stocks and the list of ETFs are held by their paths
as well, so they stay held while `pf_jpx` reads the site (since 22 Nov 2026; until then lifting the site's hold left
nothing held there). On JPX the owner's answers of
21 Nov 2026 are: do without its new files (the TOPIX weight file, 品貸料, margin balances by name, the OSE settlement and
volume pages, the 決算発表予定日 workbook), as without Cboe's and Nomura's; and, asked whether that covers the rest of
JPX's site, "(c) all": its rule pages, its market-holiday calendar and two statistics may be read. Its list of ETFs was
not asked about and stays held. Only `pf_jpx` lifts the helper's hold on `jpx.co.jp`, for its own run, behind three
switches: rules and calendar on, etfList off. Since 24 Nov 2026 its run is `compare` unless a commit sets `all`: it asks
JPX's `robots.txt` and the daily price limits page alone and sets the page's table against the Monitor's own
(`supabase/functions/_shared/rules/pricelimit.ts`) row by row, in values: "same", or each row that differs; `all`
reads every part the owner released, as before. It asks only addresses on `jpx.co.jp` that the log of 20 Nov gave or that
a JPX page links by name, never one from memory; of a page taken by its link's name whose own title or first heading
names a list, figures or a report it prints the address, the status and the title and nothing else (a title is known
only once the page is asked). It prints only values: a table's cells under its heading or the short label before it,
a page's clock times, dates and percentages in order with at most the one joining word between two of them and none
around them ("9:00 am to 11:30 am"), each page's own title, a holiday as its date; and any piece of a page it prints
other than a title holds nothing but figures, dates, clock times and the words of a closed list of the labels, units
and joining words JPX's tables carry (a piece without a figure must be one of its labels whole in English, and in
Japanese labels of the list joined by の, から and まで, "構成銘柄以外の銘柄"), so that a sentence with any other word is
not printed, however short; some words of the list are verbs as well as nouns (changes, limits, order, quote, shares,
prices, issues, note), and a few words of a page made of the list's words and figures alone are printed as they stand,
whatever they say ("TOPIX changes from 2027", "Order 100 shares", "TOPIX groups issues from 2027") (`jobs/probes/jpx_read.ts`, `labelOnly`; until 22 Nov 2026 a value came with two words on each side, and the pieces of one
paragraph overlapped so that consecutive lines gave its sentences back; until the final review of pull request #50 a
short sentence with a verb the guard did not list, "Trading resumes at 12:30 pm", passed it;
its first run, on 21 Nov, printed whole lines of JPX's pages into the public job log and asked one address from memory,
JPX's daily list of triggered stocks, which is not a rule page). The Monitor's own jobs, which read the JPX and Nikkei
files it has always read, do not use that helper and run as before. A feed the Monitor already reads is not stopped by
a probe's finding: for Yahoo Finance, `pf_yahoo_hist` prints what its `robots.txt` and its terms say, for the owner,
and the probes of Yahoo read on.

### The stock page (`#asset/SYMBOL`, since 2026-11-18)

| On the page | Where it comes from |
|---|---|
| Chart with σ corridors and volume; price history; PERIOD 1D to 36M, and 5Y and 10Y (since 2026-11-20) | Yahoo Finance daily and intraday bars (split-adjusted, dividends not included; ten years of daily bars) |
| Change over 1D, 1M, 3M, 6M, 12M, 36M, 60M against the benchmark | Worked out from those bars (`_shared/stockstats.ts`). Tokyo names are set against the Nikkei 225 and TOPIX; TOPIX is read from the `1306.T` fund (PROXY). Other names against their home index |
| 52-week range, volatility, beta, largest fall | Worked out from the same bars |
| Average daily volume and value (60d), and Volume today's per cent of it and a Tokyo name's short interest in days of it | For a Tokyo or New York name, the order ticket's figure by the ticket's rule (since 2026-12-08: `keyVolume` in `_shared/stockstats.ts`, over the ticket's reader of the same daily bars, `_shared/pfbars.ts`, by `_shared/pf/adtv.ts`): the 60 sessions of the exchange before the session an order sent now first works in, by the holiday calendar. A session with no volume counts 0, one missing from the feed is left out and counted, and the feed's newest bar is not counted yet; 20 to 59 sessions give their mean with the count, and under 20 there is none. The value is over the same sessions, each session's volume times its close. The row's tooltip says how many of the 60 sessions, to which day and the last counted (on a phone, a tap on the label opens it). The 20-day figures, and the 60-day ones of a name listed elsewhere, are the mean of the most recent days with a trade before the latest bar, a day with no trade skipped, as before |
| Market cap, shares outstanding, float | Yahoo Finance quote and key statistics |
| Next results (the date alone since 2026-11-20) | Yahoo Finance's quote gives it as a moment (`earningsTimestamp`), and in the source probe of 19 Nov 2026 that moment was a market's close (15:30 in Tokyo for Toyota, 16:00 in New York for NVIDIA), not a time the company announced. So every screen shows the day in the company's own market (`web/src/lib/results.ts`: NVIDIA's 17 Nov stays 17 Nov, although it is the 18th in Singapore), with confirmed or est. as Yahoo marks it (a dash where Yahoo gives no mark: since 2026-11-20 the results calendar's route passes a missing mark as none, where it used to send it as confirmed), and no time of day: KEY DATA, WATCHLIST and NEWS › Results calendar alike. The mark is Yahoo's `isEarningsDateEstimate` and nothing else (A-37, since 2026-11-21): until then the server (`earningsOf` in `_shared/yahoo.ts`) wrote "confirmed" by a rule of its own whenever the date was `earningsTimestamp` and `earningsTimestampStart` was another value or absent, whatever the flag said. WATCHLIST's MY NAMES writes the mark after each date as RESULTS AHEAD does ("conf.", "est.", or a dash where the source gives none); it wrote "est." or nothing, so a confirmed date and an unmarked one read alike. A mark the old rule may have stored for an index member cannot be told from one of Yahoo's, so the migration of 2026-11-21 (`20261121000002_results_mark_as_given.sql`) turns every stored "confirmed" into "not said": such a date reads a dash (a Tokyo company's stays est., only its tooltip's words change) until its list's next weekday quote run writes Yahoo's own flag again, and the page says what such a dash is: the source gives none, or the Monitor has not read it again since 22 Nov 2026. MY NAMES shows a stored date for a day after it has passed and then a dash (`resultsAhead` in `web/src/lib/results.ts`, since 2026-11-21), as RESULTS AHEAD leaves it out; before, a Friday's date stood there through the weekend. Which shapes Yahoo really sends: the probe `jobs/probes/pf_yahoo_hist.ts` printed every field of the quote named "earnings…" for 7203.T, 6758.T, NVDA and AAPL on 21 Nov 2026, each moment in UTC, JST and New York's time (`pf_yahoo.ts` prints the same in a session). All four carried a start, and the old rule and the new give the same mark on each, so that log cannot say whether the old rule ever wrote a "confirmed" of its own on a real name; how many index members and watchlist names come in each shape is not counted by anything yet. A Tokyo company's date is marked est. whatever Yahoo marks, until its date and "confirmed" come from JPX's 決算発表予定日 (A-30), which comes later |
| Short interest | Tokyo: the positions of 0.5% and above reported to JPX (personal use; already stored for the EQUITIES tab). Elsewhere: the exchange-reported short interest Yahoo republishes, with FINRA's daily short-volume share beside it |
| Statements (income statement, balance sheet, cash flow), ratios, guidance | Tokyo: EDINET DB (有価証券報告書 and 決算短信): ten fiscal years, the company's guidance with later revision notices and the progress against it, and twelve single quarters as EDINET DB derives them. Share counts are the company's own from its latest 決算短信. Yahoo stands in, and the page says so, when no EDINET DB key is set or the day's allowance is used up. Elsewhere: Yahoo Finance fundamentals (about four years and five quarters; no guidance), with the lines of a company reporting under US GAAP or IFRS; a line the company does not report is left out |
| A column's document (since 2026-11-20) | The address the source gives for it, never a made-up one: a year's 有価証券報告書 on EDINET (`edinetFilingUrl`, unless EDINET DB's `edinetFilingUrlAvailability` says the filing has aged out of EDINET's ~10-year retention: then no link, and the header's tip says so), the 決算短信 PDF of the guidance, of a quarter or of a year known only from it (`pdfUrl`, which EDINET DB gives on some rows only). A header without an address is plain and says so. Yahoo gives none |
| Fiscal year end, accounting standard, annual report (Tokyo) | The latest 有価証券報告書 in EDINET DB's answer |
| News: headlines and alerts naming the stock (since 2026-11-20) | The Monitor's own tables: headlines from the publishers' feeds on NEWS whose companies include the stock, and the Monitor's alerts on it, over 90 days |
| Big moves and why (companies of 1tn yen / 10bn US dollars and above) | From the bars (`_shared/bigmoves.ts`): a day of 10% or more, and the peaks and bottoms of the closes (large circles: turns of 15%; small circles: turns of 10%; the circles and dots: a peak red, a bottom green; the figures in their sign's colour). Each reason from a web search by the `move-causes` job, kept only with the reports behind it |

### The LIMIT UP / LIMIT DOWN chip (since 2026-11-24, behind its switch)

A Tokyo stock whose last trade is at its daily price limit (ストップ高, ストップ安; JPX's Daily Price Limits page, read
21 Nov 2026 and again 24 Nov 2026, personal use) carries a filled chip, first among the badges of its page's head, on
a computer and in the phone layout (in the Home Screen app's frame too). The classic phone layout shows none: there the
stock page is the same with the switch on as with it off, and asks for nothing more. Where the chip took that layout's
head to another line (in the local copy at 320 px wide at the limit, and from 320 to 390 px closed at it, two lines at
360 px), the line came out of the chart or, once the tile grew by it, put the foot of the chart's panel or a KEY DATA
row below the first view. Its
card, the tooltip (a tap in the phone layout), gives the print, its time in SGT and JST, since when the
page's one-minute bars have stood there, its session's limits and their base with its close's date, and the delay. The page
draws what the server sends for a stock's page (`lim`, with the day of its base's close from `limits`;
supabase/README.md "The limit chip's inputs") and works out only the words (`web/src/lib/limit.ts`,
`components/LimitChip.tsx`) and "since", from one-minute bars it asks for along with the page's figures while its print
is at the limit. Its switch, `LIMIT_CHIP_FOR_EVERYONE` in `web/src/lib/limit.ts`, is false: the chip and Help's
paragraph are drawn only for an account in the paper book's preview list (the repository secret `PF_PREVIEW_EMAILS`),
as the Home Screen app's frame was in its first week (23 to 30 Nov 2026); everyone else sees the page as before. The
local copy draws them with `om_limit` = "1" in the browser's storage (or a development server started with
`VITE_DEV_LIMIT=1`, where `om_limit` = "0" turns them off), and with `om_mock_now` set it puts in a stand-in limit day (7203.T at its upper limit from 10:12 to 10:39 JST
and from 15:00 to the close; `web/src/lib/mock.ts`). Where the chip puts the head's tags on one more line (in the phone
layout), the chart's tile grows by that line, so that the chart keeps the height it has without the chip
(`web/src/components/ChartPanel.tsx`, `lead`).

On **WATCHLIST** (since L-3c, 30 Nov 2026, behind the same switch) the chip is drawn from the row's `lim`, with the
stock page's card but "since" (the list keeps no one-minute bars) and its base by date from the page's calendar
(`limBaseDay`), by `RowLimit` in `web/src/components/LimitChip.tsx`. It is laid over its row, outside the table's
layout, so that no row is taller and no figure or column moves for it (the page verifier's R-2 of L-3: after the symbol
it took 7203.T's row a line taller at 1,280 x 720 with text L and XL), and it is shown only where it fits, measured when
the row's cell changes size and once the faces have come; where it does not fit, the row is the live site's and the
stock page it opens has the chip. In the scrolling layout on a computer the full form stands after the symbol, on the
symbol's line, where the cell has room for it beside the whole name: the name never gives way there. In the one-screen
layout the name, the symbol and the full form stand on one line over the cell, the name giving way with an ellipsis and the symbol whole (the owner's answer of 24 Nov 2026), the whole name in the cell's tooltip and on its
page. In the phone layout and the Home Screen frame the short form, ▲ LIMIT or ▼ LIMIT, stands under the price, beside
the line's signed move and inside the line's own height (measured in at 390 and 320 px wide, in a browser's tab and in
the frame). It takes no tap of its own: the line leaves it 21.3 px under the price, short of the 44 px a phone's tap
needs, and more would take the price's tap or the next line's (the page verifier's L3c-B1), so a tap on it, as anywhere
on the line, opens the stock page, whose chip opens its card. The classic phone layout draws none. In the
local copy at 10:50 JST the chip shows on 7203.T's row at 1,440 x 900 at every text size, at 1,280 x 720 with text
AUTO, S and M, at 1,179 x 540 and in the one-screen layout at 1,440 x 900, 1,280 x 720 and 1,179 x 540; at 1,280 x 720
with text XL the row has no room for it (19.2 px left on the symbol's line for a chip of 84.1, as installed), and so
with text L where the name stands on one line (14.5 px for 73.1, as installed; with GitHub's letter placement the name
already takes two lines there, and the chip shows on the second). Where the scrolling layout's name could give way for
the chip is the owner's to say (a card), as the one-screen layout's was.

On **EQUITIES** (since L-4, 1 Dec 2026, behind the same switch) the chip is drawn from the rows of `index_stats`
(`lim`, on the Nikkei 225's and TOPIX's), by the same `RowLimit`, laid over its row and shown only where it fits, with
the stock page's card but "since". In MOVERS (Top 15 and Bottom 15) the name and the full form stand on one line over the NAME cell, only where the whole name has room beside the chip: the owner allowed the ellipsis on one-screen WATCHLIST only, so on EQUITIES the name does not give way unless the owner says so (a card; the PM's B-1 of L-4), and where it has no room the row is the live site's, the chip on the stock page it opens; so in a sector's list (the drawer), where 7203.T's whole name has no room beside it (as installed) at 1,440 x 900, at 1,280 x 720 with text XL and in the one-screen layout at 1,280 x 720. The fit is measured with the cell's paddings in the page's zoom (the page verifier's L4-P1: at text size S the measure came out 0.6 px short). In the local copy at 10:50 JST it
shows on 7203.T's MOVERS row at every size checked: 1,440 x 900 and 1,280 x 720 at every text size, 1,179 x 540 and the
one-screen layout; a name of 37 letters at the limit has it only where it fits whole (e2e/limit-chip.cjs [7f]). SCREENER draws it in the Last cell, just before the price, where the cell has room for it beside the
price: in the local copy it has none at any size checked (5.1 to 23.5 px beside 7203.T's price, as installed, for a chip
of 55 to 84), so SCREENER's rows show none there, and whether the name may give way for it there, and in MOVERS and the drawer, is the owner's to say (a card). SCREENER's filters **at limit up** and **at limit down** (a Tokyo list only) list the names at
either limit ("1 of 225", "0 of 225" when none is), where the filter line keeps its height: at 1,440 x 900 with text XL (in either layout) and at 1,366 x 768 and 1,280 x 720 with text L and XL they would take it onto one more line, and are not shown there (1,440 x 900 XL leaves 130 px on the line for two chips of 120 and 138; whether the line may take one more line there is the owner's to say). In the phone layout SCREENER has the same filter as one more pick, **Limit** (Any, Up, Down), shown only where it adds no line to the picks whichever choice is made: beside Order on their second line, where that line has room for the pick as wide as with Down, its widest choice (since L-4's fix 3: on GitHub's runner, in the page's own faces, the pick with Any took the picks onto a third line at 320 px and every line below moved; test-2 of pull request #85). The page measures it after the layout, in the faces as loaded, and again when faces finish loading, when the picks change size and when another pick's choice changes; where the pick has no room it is not shown (no box and no space) and filters nothing, so the picks are as tall as with the switch off. In the local copy it shows at 430 and 390 px and not at 320, where Order's line leaves 120.06 px for a pick that needs 129.83 with Down, its margin included (as installed); with the picks' letters forced wide it goes at every width checked (e2e/limit-chip.cjs [7g] and [7g2]). A name's
hover card has the full form after its print's time (the server's `asset` answer sends `lim` for the card's own quote
since L-4; supabase/README.md "The limit chip's inputs"), always on the price's own line: where that line has no room
for it the card widens by what it needs (in the local copy, as installed, by 16.4 to 22.2 px at every size checked) and
is never taller for it. In the phone layout and the Home
Screen frame the short form, ▲ LIMIT or ▼ LIMIT, hangs 1 px under the price's figures on the movers' and the
screener's lines, inside the line's own 50 px, the price and its right edge where they are, with no tap of its own,
as on WATCHLIST. On the movers' lines it shows at 430, 390 and 320 px wide, in a browser's tab and in the frame; on the
screener's only where the words under the name (the symbol and the sector) end clear of it: in the local copy at 430
and 390 px, not at 320. The classic phone layout draws none.

On the **alerts** (since L-5, 1 Dec 2026, behind the same switch) a stock alert whose session's extreme reached a
daily limit carries the chip in the list of alerts that the alert line opens, drawn from the `alerts` answer's `lim`
(its side and price; supabase/README.md "A stock alert at a daily limit"), its card the limit, that the alert keeps it
for its session as it keeps its figure (the stock may have left the limit since: its page and its rows give the last
print), JPX's credit and the prices' source and delay (Yahoo Finance, about 20 minutes late). The alert line itself has
no chip on any layout and is the live site's: a chip on the line was tried in L-5 and taken out, since beside it a long
name had less room than on the live site (the page verifiers' L5-W1 in the scrolling layout and L5r-P1 in the
one-screen layout). On a computer the chip stands in the list at the end of the alert's message, never beside its
figure: there it widened the figures' column, and two other rows took one more line at 1,440 x 900 and one in the
one-screen layout. In the layout made for phones and the Home Screen frame the list has the short form, ▼ LIMIT or
▲ LIMIT, after the row's figure on its first line. Either form is drawn only where it adds no line to its row and
moves no row, as every other limit chip: at the end of a long name's message the full form took a line of its own,
its row a line taller and every row under it moved (the page verifier's L5c-P1). The list measures its chips after
its layout, in the faces as loaded, with every chip out of the layout and then with each in turn: a chip is kept only
where every row keeps its height and its place, the list and its table their boxes and every column its width, and the
chip stands within its cell's width (on a phone within the line of the time and the figure, a line that never wraps);
elsewhere it is not drawn, with no box, and the row is as with the switch off. It measures again when faces finish
loading, when what the list draws changes, and in the frame after the list, a row or a phone chip's line changes size
(the window, the text size, letters drawn wider or narrower), never on a timer, and not at all while the list is
closed. The classic phone layout draws none. `e2e/limit-chip-6.cjs` sets each screen against the same screen with
the switch off on the same answers: on a computer at 1,440 x 900 at every text size, 1,920 x 1,080, 1,280 x 720 at
AUTO, M, L and XL, 1,179 x 540 and in the one-screen layout at 1,440 x 900, 1,280 x 720 and 1,179 x 540, the alert
line, new and once seen, with no chip, and its markup, its fit's trace, its words, its name's widths and every part's
box as with the switch off, every other part of the header where it was, and the list's chip at the end of Kioxia's
message with every row as with the switch off; in the layout made for phones, the Home Screen frame and the classic
layout the line and the header as with the switch off, and the list's short form (none in the classic layout). It
holds each chip of the list to the rule as it works the rule out from the page as drawn, not from the component (on a
computer the end of the message's last line, the chip's margin and its width within the message's cell; on a phone the
line's parts, its gaps and the chip within the line), drawn exactly where that leaves room, within 1 px either way, and
with its card where drawn: Kioxia's chip is drawn on every screen; on every one of those screens a long name at its
limit (on a computer the longest name of 40 characters or more whose message stands whole on one line, worked out on
each screen in its own letters: as installed 49 characters at 1,440 x 900, with 12.4 px left on its line where the
chip needs 74; on a phone a name of 60 characters) leaves every row as with the switch off, the full form not drawn and
the short form drawn; and with letters forced wide, put in once the list is drawn (as a face that comes late would)
and again with the list opened in them (on a computer Kioxia's message spaced as wide as it stands on one line, at
1,440 x 900, 1,280 x 720 at XL and in the one-screen layout at 1,280 x 720; on a phone the time, the figure and the
chip 1em apart, at 390 and 320 px and in the frame), each chip is drawn only where the rule leaves room and every row
is as with the switch off, with no page error and no error event of the window. The alert's words ("· LIMIT DOWN 5,000") and its one more notification wait for the server's own switch, which is off. The
local copy's stand-in limit day puts Kioxia's alert, the latest, at its lower limit (2,756 on a base of 3,456, −20.3%;
`web/src/lib/mock.ts` `limAlert`).

On the paper book's **order ticket** (since L-6, 8 Dec 2026, behind the same switch, and the paper book behind its
own, which is off on the live site) the line of the last price a Tokyo name is sized on carries the chip after the
price while that print is at its limit: the same chip, card and words as the stock page's (`LimitChip` in
`web/src/components/LimitChip.tsx`; on a phone a tap opens its card), drawn from the `pf_ticket` answer's `print.lim`,
which the server works out by the stock page's rule for the ticket's own quote (supabase/README.md, "The limit chip's
inputs"). At the ticket's foot, after SEND (or the order it accepted) and the note under it, stands PM A's one amber
line, on a buy or a cover while the print is at LIMIT UP, on a sale or a short while it is at LIMIT DOWN (the sides the paper book's fill rule fills nothing on while a Tokyo bar is locked at
that limit; a cover is a buy), in the words `limitWarning` in `_shared/pf/size.ts` writes: "At LIMIT UP 3,487.0 JPY (24 Nov 09:30 SGT print): while the price stays locked there, a paper buy does not fill (the paper book's fill rule)."
After the session the chip's card reads closed at the limit and there is no line: the next session has limits of its
own. The ticket warns and never refuses: SEND is as it was and the order is sized on the print as before. The ticket
shows no short-selling price restriction, so a short's line names none (A's spec §4.4 asks for both where both apply;
that waits for the ticket to show the restriction). In the local copy, with the switch on at a set clock, the ticket's
7203.T is the stand-in limit day's print, as on its stock page (the ledger's P24-I3); `om_mock_lim` = "down" turns that
day over its base, to its lower limit 2,487, and `om_mock_pf_lim` = "0" is a stand-in server of before L-6.
`e2e/limit-chip-7.cjs` checks it: at 1,440 x 900 the chip after the price with its card, the line on Buy and none on
Short, 1,000 of 1,050 shares placed at 3,487.0 and SEND offered, and the stock page's last price the same; at LIMIT DOWN
the line on Short and none on Buy; none off the limit, a closed card and no line after the close, none for NVDA or the
ETF 1306.T; the switch off on the same answers and a server of before, every other word of the ticket the same; on
iPhone 13 a tap on the chip opens its card, whose reach covers no control of the ticket; A's line stands at the
ticket's foot, and the size field, SEND and the note stand where they stand without it, as the ticket opens and once
sized, and after SEND under what was accepted, at 1,440 x 900 XL,
1,366 x 768 L and XL, 1,280 x 720 M and L, on iPhone 13, in the 320-px frame and on Short at LIMIT DOWN, in the page's
own faces, with letters 0.5 px wider and in DejaVu Sans. The "last …" line is no
taller for the chip on a computer (35.7 px at 1,440 x 900, 33.5 at 1,280 x 720, 50.2 at XL), on iPhone 13 and in the
Home Screen frame at 390 x 844 (43.4 px), in the page's own faces, with letters 0.5 px wider and in DejaVu Sans alike,
and a line taller at 320 px (43.4 to 65.1 px, in the phone layout and in the frame: the designer's allowance), in every
face as installed and with letters wider or in DejaVu Sans with GitHub's letter placement (in its own faces there it
stays on two lines). The amber line stands at the ticket's foot, so that the size field, SEND and the note under SEND
stand where they stand without it, as on the live site (the L-6 check's LV-1: drawn under the last price, above them,
it pushed SEND and, with letters 0.5 px wider, the size field out of a computer's first view at 1,440 x 900, 1,366 x
768 and 1,280 x 720 at text sizes M to XL; drawn between SEND and the note, it pushed the note out of view where the
live site shows it whole). That line takes three lines (47.4 to 75.3 px) on a computer at every text size, on iPhone 13 and at
430 px, and four at 320 px (86.8 px); with GitHub's letter placement and letters 0.5 px wider, four (66.9 to 100.4 px)
at 1,440 x 900 XL, 1,366 x 768 AUTO and XL and 1,280 x 720 AUTO and XL.

KEY DATA's **Daily limits** line (since L-3b, 30 Nov 2026, behind the same switch) gives every Nikkei 225 or TOPIX
stock the limits of the latest session, the one of the page's print, "2,487–3,487 JPY", with under its label the base
as the close it is, its day and its width ("20 Nov close 2,987 ± 500"), or "not known today" with in a few words why
(base in doubt, the month's ex-date, the limit may be broadened, …). Before that day's first trade in Tokyo, on a
weekend and on a holiday the print is the last session's, and so are its limits: the label then names that session
("Daily limits of 20 Nov", "not known" for it), and "today" is written only of today's session in Tokyo (the page
verifier's L3b-B1: at Tue 24 Nov 08:50 JST the line gave Fri 20 Nov's limits as today's). Today's would rest on the
last session's close; working them out ahead of the open is a change of the server's, not made. It is drawn from the stock page's `limits`, the same answer and the same words the chip's card
uses (`limitsLine`, `limitsRange` and `limitsBase` in `web/src/lib/limit.ts`); a name the rule does not place (a US
name, an ETF such as 1306.T) has none. It is KEY DATA's last row on every layout, so that no row leaves the first view
for it, and the line under its label takes no width of its own in the table: no label wraps and no value moves for it
on a computer, and on a phone a five-digit base no longer widens the table past the screen (the page verifier's B-1
and R-1 of L-3). On a computer the row's tooltip has the session's day, the base's close, the whole reason and JPX's credit; on a phone's
screen (the phone layout, the Home Screen frame, the classic layout), which has no tooltip, JPX's credit is on the
line and a tap on it opens the line whole, with the session's day, the reason's whole sentence and the source (R-4).
In the scrolling layout on a computer the row moves NEWS down 30 to 48 px at the five sizes measured (30.23 at
1,366 x 768 with text S, 31.99 at 1,280 x 720, 34.02 at 1,440 x 900, 35.44 at 1,440 x 900 with text M, 47.45 at
1,920 x 1,080 with text XL, the same in both letter placements): at 1,280 x 720 its panel head leaves the first view,
and so does it at 1,920 x 1,080 with text XL; at 1,366 x 768 with text S its first headline, whole on the live site,
does, and so does it at 1,440 x 900 with text M as installed (with GitHub's letter placement that headline is not whole
on the live site either); each of these views shows one more KEY DATA row whole. That is the
owner's card (R-3, L3b-T1), and until it is answered the line is not for computers to ship.

### An instrument's page (`#asset/USDJPY%3DX`, `#asset/JGB10Y`, `#asset/GC%3DF` …, since 2026-11-20)

A currency, a yield, a commodity, a future or an index gets a page of its own instead of a stock's (an index with a page
on EQUITIES, such as the Nikkei 225, keeps opening there). On a computer every instrument name on MARKETS and RATES & FX
opens it (the name a teal link, the whole row a pointer, a chart tile's title a link); on a phone, "Open … page".

`#asset/<symbol>/data` opens an index's instrument page, from the link on its EQUITIES page (IDX-1a-3, since
2026-12-08). The link's words start with the symbol, and it stands in place of the plain symbol after the head's title:
in the index panel's head on a computer "‹symbol› · KEY DATA · EVENTS · NEWS ↗", in the index section's head on a phone
"‹symbol› · Key data, events, news ›", one link whose tap area is 44 px tall. That address is never sent on to
EQUITIES; `#asset/%5EN225`, the address of before, still is. The strip beside INDEX on a computer, and SCREENER's
count line on a phone, add how many of the list's members have a price: "‹N› of ‹M› Nikkei 225 members priced"
(on TAIEX's page, behind its switch, "‹N› of ‹M› TWSE listed companies priced"; the rows of `index_stats` with a close or a quote, of `members.n`; none from a server without `members`). A member Yahoo
Finance gives no daily closes for is not in those rows: the statistics job leaves it out and deletes its row of before
(`_shared/istats.ts`). While the owner's question on a head's height is open, the link and the count are drawn only where
the page measures that they make no head, strip or line taller and cut no word; elsewhere the line is as before.
NASDAQ 100's own EQUITIES page, on the Nasdaq 100's list, is shown to the preview account only until it is switched on
(`INDEX_PAGES_FOR_EVERYONE` in `web/src/lib/indices.ts`, empty; in the local copy `om_idx` = "1" or `VITE_DEV_IDX=1`).
For everyone else MARKETS' Nasdaq 100 opens `#asset/%5ENDX` and the INDEX picker offers the seven pages of before.

| On the page | Where it comes from |
|---|---|
| Chart with σ corridors; PERIOD 1D to 10Y (an official yield: 3M to 10Y, it is published once a day) | The Monitor's own series (the market table's instruments) or Yahoo Finance's bars for a name found by search |
| Last, the day's change, previous close, the change over 1D to 36M, σ vs 1M avg, 52W range, vs 200D | A Monitor instrument: MARKETS' own figures, from the same market table, so the page and MARKETS agree. A name found by search: its Yahoo quote and daily closes, with the table's rules |
| The day's range | The Yahoo quote's session high and low; none for an official yield |
| Realised volatility 1M / 3M / 12M and its percentile among three years of daily readings; the 52-week high and low with their dates; the largest rise and fall of 12 months | Worked out from the stored daily closes (`_shared/instrstats.ts`), marked † on both layouts with a line under KEY DATA naming the closes and their dates. A yield in bp of its level (bp a day, bp a year), a price in per cent. A future's changes of contract left out (above) |
| A future's contract and its last change of contract (since 2026-11-20) | Yahoo Finance's quote: the named contract it is on and that contract's expiry, as the Monitor has recorded them, with its rolls (above) |
| Events | The economic calendar the Monitor stores (FXStreet, ForexFactory as the fallback): the events of its currencies, five days back and eight ahead. A pair's two currencies; an index future's index's currency first, then the one it is quoted in where that differs (the CME's Nikkei 225 future: JPY and USD); otherwise the currency it is quoted in (`_shared/instrfeed.ts`). The banks' next meetings: a dash, "not kept yet", on both layouts until the Monitor keeps their calendars |
| News | The Monitor's own headlines of the last 30 days whose title holds one of the instrument's words (USD/JPY: yen, JPY, BoJ, Bank of Japan; the page names them, `_shared/instrfeed.ts`), and its own alerts on it |

A yield's every change, distance and volatility is in basis points of its level, never a per cent of it. A yield read
from an official curve (US Treasury, Japan MOF, Bundesbank, ECB, Bank of England, Bank of Canada) names its publisher and
the day it was published for. Its drivers and stress episodes join with a later increment, and the central banks' next
meetings once the Monitor keeps their calendars: until then those places are empty, never filled with a guess.

A figure a source does not give is shown as a dash. Nothing on the page is estimated; the two sums made on the
page itself (net cash, free cash flow) say so where they stand. A Japanese company's table keeps the lines of
Japanese statements (ordinary profit, extraordinary items); a company elsewhere gets R&D, net interest and other
income, pretax income, income tax, buybacks, dividends paid and stock-based compensation instead (`LAYOUT_JP` and
`LAYOUT_FOREIGN` in `_shared/fin.ts`). One unit (m, bn or tn) is chosen per company from
its revenue and written once, in the statements table's header.

## The paper portfolio (P-1, built on 2026-11-21; not on the published page yet)

A private paper book per account: no real orders, no broker, no money, and visible to the account that made it only.
P-1 is its first step: the statement an account agrees to once (version 1, the owner's wording), NEW PAPER PORTFOLIO
with three absolute-return starts (Equity long/short · Japan, Equity long/short · Global, Global macro) and two
relative-return starts that are named and not offered yet, the two targets (cash + x% a year and a target volatility)
with what they mean together, the ladder and its three bases, a book's Overview and Settings with a reason asked for
every change and a history that is only ever added to, notes of up to 2,000 characters, and delete after typing the
name. Since P-2.1 (23 Nov 2026) BUY / SELL opens an order ticket that works out an order's size, and since P-2.2 (24
Nov 2026) its SEND places a paper order, which ORDERS lists as working and can cancel (both below). Since P-2.3a (30
Nov 2026) the ticket says when an order can start to fill, and so does ORDERS while its market is shut. Nothing fills, and
there is no NAV and no limit at work yet: the book's page says so in one line.

- **Where the rules live.** `supabase/functions/_shared/pf/` is the engine: the five starts' defaults, ranges,
  reasons and whose each is (`presets.ts`), the form's rules and refusals (`form.ts`), the targets' arithmetic and the
  ladder's words (`targets.ts`), the next session, the targets' window and when an order can start to fill (`calendar.ts`), what a screen reads from the
  stored rows (`view.ts`), and the routes over a store (`route.ts`). Pure TypeScript: no database, no clock of its
  own, no package. The server runs it over the database's functions (`_shared/pfstore.ts`); the page has a copy
  (`web/src/lib/pf/`, written by `node tools/sync-pf.cjs`) so the form on screen and the server refuse by the same
  rules in the same words; the local copy runs the same routes over a list kept in the browser (`lib/mockPf.ts`).
- **Who sees what.** A portfolio's rows are reached only through database functions that answer for one account
  (`supabase/README.md`, "The paper portfolio"). No workflow, job or log names a private table or a function of the
  store, or prints a row: the live check's part `pf` calls one function that returns counts and prints
  `pf_selftest ok`, and fails the run when a wall is down (deploy-server runs it after each deploy). On the device:
  a form's unsent drafts, one per start with the name typed (UI-4), belong to the account that typed them (dropped for
  another account, removed at SIGN OUT), and so does an order ticket as typed, with its request id, until its order
  is accepted (P-2.2; the tab's storage, `om_pf_ticket`); a
  book's last answers are kept on the device for a week only where the sign-in is remembered, and in memory for the
  tab otherwise; an answer that arrives after its sign-in ended is not kept; a deleted book's answers go with it; a
  start that finds no sign-in empties what an ended session left.
- **Dates and times** (the designer's B.0.1 and B.0.2 of 22 Nov 2026). A moment (a book made, a note, a change saved)
  is written in SGT with its zone, "21 Nov 2026 17:02 SGT", or bare under a head that says "times in SGT" (NOTES,
  ACTIVITY) and in HISTORY's WHEN (SGT) column. A book day, the day whose NAV is struck at 17:00 New York, is written
  with its weekday, "Mon 23 Nov 2026", in every panel whose head says "a day ends 17:00 New York"; where one is promised
  the moment it begins follows: "In force from Mon 23 Nov 2026, 06:00 SGT". A book's own start on its strip, the
  phone's head and the lists is the SGT day it was made, "created 22 Nov 2026". The targets' window opens with the book
  day of 1 Dec (PM A's answer of 22 Nov 2026), "re-set only from 1 Dec, 06:00 SGT, to a January reset": 17:00 New York
  on 30 Nov, the kind of moment every "in force from" uses (built from one constant of `calendar.ts`; until 22 Nov it
  opened at 00:00 New York on 1 Dec). The database's own second refusal keeps its words of 21 Nov until a migration
  replaces its function.
- **When a change is in force** (EN-9, the PMs' answers of 22 Nov 2026; `calendar.ts` `changeDays`). From the session
  that opens next: the book day running counts until the first regular session in it has opened on an exchange where
  the book's stocks trade (Tokyo for the Japan start, and New York where it may hold names listed outside Tokyo; Tokyo or
  New York for the Global start; a CME future's or a currency's hours do not count for an equity book). So at 07:30 SGT
  on a Tokyo trading day an equity book's change is "In force for Tue 24 Nov 2026's sessions (Tokyo opens 08:00 SGT)",
  in force at once, and on Tokyo's holiday at 10:00 SGT it counts for that day's New York session. The macro book's day
  has begun at its first moment (FX from 17:00 New York), so its changes wait for the next book day, as before. The
  database's own guard is told the last book day the book's markets have traded in: a change is never in force in one
  of those.
- **A pending change taken back** (RT-3, EG-3; the PMs' answers on R-53). The value in force typed again while a change
  waits takes that change back: the form says "back to the value in force: the pending 15% is withdrawn", HISTORY's
  row reads FROM the pending value TO the value in force with "back to the value in force: the pending 15% taken back
  before it was in force", ACTIVITY the same, and the value in force keeps its own BY and SINCE before and after the
  day the pending one would have come into force.
- **The order ticket** (P-2.1, 23 Nov 2026; `_shared/pf/size.ts`, the route `pf_ticket`). BUY / SELL on a book (on
  a phone, Buy / Sell in its head) opens the ticket, on a computer a 460-px panel at the right of Overview and on a
  phone a page of the book. It takes a symbol, a side and a size: % or bp of capital (an RR book's NAV once one is
  offered), an amount in the book's currency or the name's own, or a whole number of shares (a count with a fraction
  is refused in words, by the page and the server alike). It says what the order comes to in whole lots (100 shares
  in Tokyo, 1 in New York), always down, and the part not placed, on the sizing price: Yahoo Finance's last print as
  the server reads it for the ticket (the quote a stock's page shows, one request per look-up and one a minute while
  the ticket is open), with its time, its age and its source; a dollar amount of a yen name goes through USD/JPY's
  last print, named with its time. A print too old to size on says so: in a session, more than the feed's delay and
  30 minutes old (Tokyo 50 minutes, New York 30), except in a
  session's first such minutes, when the session before's still stands; outside one, from before the market's last
  session (the Monitor's holidays and New York's early closes). Then only shares are sized, with no money beside them.
  Only US and Tokyo stocks and ETFs are sized; a future, an index, a currency or a name listed elsewhere is refused in
  words. The engine also sizes to a weight or an active weight (RR) by the difference from the weight held: a target
  below it is a sale, whether an underweight, the benchmark's own weight or 0%; one equal to it is nothing to do; and
  no weight goes below 0% (a relative-return book holds no shorts). It sizes Close and Reduce by x% (on a position,
  from the fills of a later step), and never across zero. The route reads the book and the quotes and writes nothing.
- **Average daily volume and an order's pace** (P-2.4a, 30 Nov 2026; `_shared/pf/adtv.ts`, `_shared/pfbars.ts`, the
  migration `20261130000001_pf_bars.sql`). Under its name the ticket says the name's average daily volume: the mean
  volume in shares of the 60 sessions of its exchange before the session an order sent now first works in (the
  day's own bar is never in it), by the Monitor's holiday rows. A session with no volume counts 0;
  one missing from the feed is left out and counted ("57 of 60 sessions … 3 not in the feed"); with 20 to 59
  sessions the mean of those is shown with its count; with fewer than 20 there is no average and no order can be
  placed in the name ("No avg daily volume (60d): fewer than 20 sessions"), by the page and by the server alike.
  The source is Yahoo Finance's daily bars (unofficial), read by the server with the chart reader the stock page
  uses. A read's newest daily bar is never taken: a session that is still the feed's newest bar is "not counted
  yet" and counts from a later read that holds a newer bar after it, so before an open and over a weekend the line
  reads "59 of 60 sessions". **One figure a session, for each account** (P-2.5 F2, PM A's A1, A6
  and A9): an account's figure for a session is worked once, at that account's first read of the name made in that
  session that holds a daily bar dated that session (its ticket's look or its SEND, for every name alike: a read made
  for that account), stored as the account's own row with its counts, the five sessions before it as that read gave
  them and the time of that read, and never worked again for that account: every later line and order of the account
  in the session reads it, also where the source has since restated its figures. So it is fixed for an account at that
  account's first read that holds the session's own daily bar and stays the same for that account for the whole
  session. Each account's figure for a session is its own row; no answer reads another account's row or its time, so
  two accounts may see two figures for one name and session, each true of the read it came from. The ticket's answer
  and an order's kept figure carry the time of the account's read that fixed it (`readAt`; the page does not show it
  yet). Before that read (before the open, over a weekend, on a holiday) the line reads "59 of 60 sessions",
  worked from that read and not fixed yet; an order accepted then keeps that figure, marked in its record as
  provisional (the line does not say "provisional" yet; a provisional figure carries no time), and a name with exactly 20 sessions cannot be ordered before
  an open (19 counted, one not yet). The average is worked from the read for every name, held or not; the stored
  daily bars enter none. A row takes the order's own participation rate, 5 to 20% of that average a session,
  20 to start; under it "sessions to fill at 20% of avg daily volume (60d): at least 1 (E) · at most 5,000,000
  shares a session": the most the order may fill in a session is its rate's share of the average in whole lots,
  always down, and the sessions are the order's size over that, rounded up. It is an estimate: each later session
  has its own average, and the caps per bar and per name, which come with fills, can only slow it. The
  rate is kept with the order, with the average it was accepted on; the table refuses a rate outside 5 to 20.
  **The ceiling on an order's size** (P-2.5 F3, PM A's A5; `_shared/pf/checks.ts`). Two blocks, from the book's own
  settings: the position in the name after a full fill of the order and of the book's other working orders there, at
  the sizing price, in % of capital, may not be above "One name, long" where a buy leaves it long, or "One name, short"
  where a short leaves it short; and its shares over 20% of the session's average may not be more sessions than "Days
  to exit" for that side (compared unrounded). A buy that leaves the position short or at zero, or a short that leaves
  it long or at zero, brings it nearer zero and meets neither block. A sale or a cover is bound by "no order crosses
  zero" instead. The ticket draws the block's sentence above SEND, which cannot be pressed ("One name, long: limit
  10.0% of capital (USD 10.0m); after this order 10.5% (USD 10.5m)."), and the server refuses the order with a 400 in
  the same sentence. A block's figure after the order is rounded down, with as many decimals as it takes to read above
  the limit (up to four; beyond, "more than" the limit), so it never reads equal to its limit ("after this order
  10.04% (USD 10.04m)"). The ticket's block names every rule the order breaks, the size's ("Not a size" or the
  ceiling's) before the rate's; a name with no average says only that, and a figure that cannot be sized says why under
  the size instead. The server's 400 names the first it meets. Refusing an order, it places nothing and stores no order and no bar (the
  session's figure is stored as by any look); nothing overrides a block. Two SENDs at the same moment (two tickets) are checked one after the other: the database
  places an order only while the book's working orders in the name are those it was checked against (migration
  `20261130000004_pf_order_within.sql`), and where they changed the server reads them and checks it again. A whole number of shares above 9,007,199,254,740,991, the most the Monitor keeps exactly, is "Not a size", tested before the ceiling's checks and, typed, before it is rounded to a lot; a figure that is not a whole number above zero keeps the ticket's own words ("Shares are whole numbers: 1.5 is not one.", "Enter a figure above zero."). Not known: where the name's currency is not the book's and no USD/JPY rate is
  held, the one-name check is not made (the days to exit still is). Orders accepted before the ceiling and over it
  stay as they are; nothing fills yet.
  **What is stored.** The daily bars of a name are stored once an order in it is accepted: the ten years the read
  brought, as fetched, in the table `pf_bars_daily`, which holds market data only (no account, no portfolio). A
  plain change, removal or TRUNCATE of a stored bar is refused to every role, the table's owner's included; the
  table's owner who disables a trigger, or a superuser, can remove rows. Later reads add the days after the last one
  held (a ticket's look at a held name too). A ticket that only looks at a name not held stores no bars; it stores the account's own figure for the session, in
  `pf_session_facts` (the account's private data, behind the store's walls like every row of the paper book; never
  pruned, it goes only with its account). The server asks the source the same thing for
  every name, held or not (ten years of daily bars). Where that read fails the name has no average and no order
  in it is accepted, a held name's included. **How often:** a server instance keeps, for each account, its 20 newest reads, one a name,
  a read that worked for 10 minutes and one that failed for 1 minute, and that account's looks at a name whose read is
  kept share it; another account's look at the name asks the source itself (PM A's A9: a read kept for the name alone
  let another account's look be answered from it), so a look asks the source at most once, as before, and two accounts
  that look at one name within 10 minutes ask twice where before they asked once; the read of an account's 21st name
  drops that account's oldest, and that name is asked again at its next look, whatever its read's age. Each instance
  keeps its own, so no bound holds across instances, nor on how many accounts' reads an instance keeps within 10
  minutes. Each request waits at most 8 seconds for a host's
  answer, and the ticket and SEND wait for the read at most 4 seconds: a read that takes longer goes on, the ticket
  answers when its 4 seconds are up with its print and its size and the average as "– (the name's daily bars could
  not be read)", SEND is refused as for a read that failed, and the read, once in, is the next look's on that
  instance. No GitHub job reads a name's bars, since a job's log is public. Nothing an answer carries says whether
  a name's bars are held, and a look does the same work outside for a held name as for any other, so the clock
  does not say it either (what is left: for a held name a look also writes a new day's row to the database once;
  and every look makes one call to the session figures' store, which writes the account's row for the session once,
  at the account's first look that holds the session's own bar). **Not known, and said so:** whether a daily bar of a session that has ended
  may count while it is still the feed's newest (the plan's rule was read on futures; no test for "settled" is given
  for a stock's daily volume), which is why a session's figure is fixed in the session and not before its open;
  splits (corporate actions are read from P-3 on: the line says "splits not read yet"; the average reads the
  source's own adjusted series for every name, and whether the source adjusts volumes across a split as it does
  closes is not checked; nor is the hour known at which the source restates its bars on an ex-date); the step of the
  rate (any figure from 5 to 20 is taken).
  **One-minute bars: the table** (P-2.4b, 30 Nov 2026; the migration `20261130000002_pf_bars_1m.sql`). `pf_bars_1m` is
  for the one-minute bars the fills of a later step read: per name and minute the open, high, low, close and volume
  as fetched, the source, when the server made the read and when the row was stored. Market data only: no account,
  no portfolio, no order. Its door never writes a minute that is held again, so the stored bar is the record whatever
  the source says of that minute later. A plain UPDATE, DELETE or TRUNCATE of the table is refused to the API's roles,
  to a superuser and to the table's owner, and so is a TRUNCATE of `pf_bars_daily` from this file on; the nightly
  prune (`daily?job=prune`, which says nothing of it in its own line) removes a row once its own minute is more than
  30 days old. The walls do not stop the table's owner, who can disable a trigger and then remove rows or truncate
  either bars table, as on any table, nor a superuser who sets the prune's own setting by hand, who can then remove
  the rows over 30 days old. **Its reader** (`_shared/pfbars.ts`
  `minuteReader`, with the rules in `_shared/pf/minute.ts`) reads the one name it is handed with the same chart reader:
  the day so far (`range=1d&interval=1m`, one request), and for the five sessions before a session one request shape,
  seven-day windows by their two ends (one, or two where one does not reach the oldest; none once each of the five is
  held). It stores a bar only once it is complete: a later bar of the name is in the same read, or the read was made
  after the session's end plus the name's declared delay (PM A's ruling of 30 Nov 2026; the delay is handed to it, and
  the server does not read it yet); where the delay is not known only a later bar completes one. The read's bar in progress is
  never stored. The minute reader keeps nothing between runs: what it read is in the table. Nothing calls it yet, so
  the server asks the source nothing more for it; which names it reads (those with a working order) and how often
  are the fills' step's. Nothing fills yet.
- **Orders** (P-2.2, 24 Nov 2026; the routes `pf_order`, `pf_orders` and `pf_order_cancel`; the migration
  `20261124000002_pf_orders.sql`). SEND, the ticket's only filled button, places a paper order: the server sizes it
  again by the same rules on the print it reads at that moment (one more request to Yahoo Finance's quote), refuses in
  words what it cannot size (no print at all, less than one lot, an amount on a print too old, a side the position does
  not allow), and keeps the order with that sizing price, its time, its source and whether it was too old to size an
  amount on (then an order by shares), and with USD/JPY where the size went through it. So the size accepted is the
  server's, and the ticket says what was accepted and when ("Accepted 24 Nov 2026 09:30:12 SGT (10:30:12 JST) ·
  working"; "Paper order accepted · Buy 1,000 7203.T" at the foot for six seconds). A ticket has one request id, kept
  with what is typed in the tab's storage until its order is accepted: a second press, or a retry after an answer that
  never came, is the first order's answer and places nothing, and a ticket changed since is told what that id placed
  and places nothing either. Offline, signed out or refused, the ticket says so and stays as typed (removed at SIGN
  OUT). A SEND that gets no answer may have placed its order, and the ticket says that and not "Offline": "No answer
  from the server: the order may have been placed. ORDERS shows it if it was; SEND again places no second." ORDERS (`#portfolio/<id>/orders`) lists WORKING ORDERS and, under them, the ORDER LOG, newest first: ACCEPTED
  (SGT, the exchange's own time beside it), SIDE, NAME, SIZE AS ENTERED, ROUNDED and STATE; an order's name opens it
  (`…/orders/<number>`) with its states and by whom, its size and its sizing price. Cancel writes an event; an order
  is never edited or deleted, and its state is read from its events. When a row leaves WORKING ORDERS the next one
  takes its place, so every CANCEL is pressed in for a little over a second (1.2 s) from a cancel's answer and from
  each change of the rows drawn or of the lines over them, each change anew: "Offline", "Not updated", the line a
  cancel or the lost connection puts there and the markets line as a market opens (they stand over the lists and, on a
  phone, over one order's page; a computer's drawer stands beside them, and is not held for them), and the book's own
  line above them all, which moves the drawer too (since the review of STALE-1 and its
  re-checks: such a line moved every row by its height, and put the next order's CANCEL, live, under a press): a second
  press at the same place cancels nothing. A cancel the server answered is the
  order's state from then (STALE-1, 21 Dec 2026): where the list's read after it is refused or still on its way, the order
  leaves WORKING ORDERS as the cancel's answer gives it, and while its own page's read is on its way that page shows it
  CANCELLED with no CANCEL, "Cancelled <time> · by you" under its acceptance (since the review of STALE-1, where its
  lines said only that it was accepted), where each stayed WORKING with a live CANCEL whose press sent a second cancel;
  where that page's read is refused, it says so in the order's place, "The order could not be read: …", with no state
  and no CANCEL, as before;
  and a read of the list that the server refused says so over the lists, "Not updated: your orders could not be read
  again (…). The list is as of its last read.", with RETRY, where nothing said so, and where the list is what this device
  last read, under "Offline" while its read had no answer, "… The list is what this device last read, as of <time>." in
  place of "Offline" (since the review of STALE-1, where both lines stood), with CANCEL live, as the server that refused
  the read answers a cancel and checks it itself, and the bar giving the refusal's reason, the database's or the
  server's, where it said "Slow connection"; the book's page and the list of books the same (since the re-check of
  STALE-1's review, 22 Dec 2026, where "Offline" stood over the server's refusal): a kept copy that the server then
  refused to read again says "Not updated: this portfolio could not be read again (…). It is what this device last read,
  as of <time>." and "Not updated: your paper portfolios could not be read again (…). The list is what this device last
  read, as of <time>.", each with RETRY; and since PF-R, 22 Dec 2026, a fresh answer whose next read the server refused
  says so too, "Not updated: this portfolio could not be read again (…). It is as of its last read." and "Not updated:
  your paper portfolios could not be read again (…). The list is as of its last read.", with RETRY, where nothing said so,
  and the bar gives the refusal's reason with that answer's time, for the new portfolio's form and ORDERS' list as well;
  a read the server refused asks again at each of the page's refreshes and where another part it refused is answered,
  as a panel's, where it waited for RETRY or its own turn; and one order's read that answers it cancelled takes it out of
  WORKING ORDERS, as a cancel's answer does, where a cancel whose answer was lost and a read of the list the server then
  refused left it WORKING with a live CANCEL beside its drawer saying CANCELLED. Nothing fills: a working order waits until it is
  cancelled; fills on the market's own one-minute bars, the columns they bring, amending an order and the log's CSV
  come with later steps. A book holds at most 500 orders until the log is read in pages (the engineer's number). The
  pre-trade checks are not built: an order in the opposite direction of a working one is accepted.
- **When an order can start to fill** (P-2.3a, 30 Nov 2026; `calendar.ts` `fillFrom`; no migration). Under the ticket's
  size, START says it in one sentence the server makes at each read: "from the next 1-minute bar" in a session; "Tokyo
  is in its lunch break: from the afternoon session, 12:30 JST · an order can start to fill on the 12:31 bar, not on
  the 12:30 bar"; "Tokyo is closed (holiday): from Tue 24 Nov's opening auction, 09:00 JST · an order can start to fill
  on the bar after the session's first (which minute that is is not known)" (a weekend and a plain close likewise); on
  New York's half days "from the next 1-minute bar · New York closes early today, 13:00 ET (half day)" and, after 13:00
  ET, "New York is closed (early close, 13:00 ET): from Mon 30 Nov's opening auction, 09:30 ET". Outside a session the
  sentence is in the warning colour and SEND can still be pressed. An order accepted while its market is shut repeats
  the sentence under "Accepted … · working", also when SEND is pressed a second time or again after a lost answer, and
  until the moment the sentence names: the ticket is drawn again then, and the sentence goes; ORDERS has one line over
  its lists for each market with a working order that is not in a session ("1 working order in Tokyo · Tokyo is closed
  (holiday): …"), and the order's own page the same sentence. Each time has its source: Tokyo's 09:00–11:30 and
  12:30–15:30 JST from JPX's page, New York's 13:00 ET early closes from NYSE's table for 2026–2028 (27 Nov and 24 Dec
  2026, 26 Nov 2027, 3 Jul and 24 Nov 2028; none on 24 Dec 2027, a holiday), both read by the probe `pf_rules` on 20
  Nov 2026; New York's 09:30–16:00 ET is the session Yahoo Finance's own bars declare; holidays are the rows of
  `sessions_cal`. In Tokyo an order that takes part fills on no first bar of a session and starts on the next (the PMs'
  rule of 21 Nov 2026: the 12:30 bar holds the lunch break's auction, five times the next ten bars or more on 19, 19,
  19 and 15 of the 19 sessions the probe `pf_yahoo_hist` read for four names, so an order resting over the break fills
  from 12:31); the plan has no such rule for New York. **What is not known is said, never dated**: which minute the bar
  after Tokyo's first is at an open (the first one-minute bar read was stamped 09:00, with volume 0, on 16 Nov and in
  the session of 24 Nov 2026, and 09:05 on 17 to 20 Nov), so that sentence names no minute; from 15:24 JST, since
  Tokyo's one-minute bars showed no volume after 15:24 on the days read and JPX's rule for the minutes before its 15:30
  closing auction has not been read; for any day after the holiday rows end (31 Dec 2027: "The holiday calendar is not
  held for 2028: when an order can start to fill is not known."); and when the rows cannot be read. The order type is
  the one that exists, an order that takes part in the market's one-minute bars; Limit, At the open and At the close,
  with the auctions' cut-offs, are the next step (P-2.3b). Nothing fills yet. A server of before this step sends no
  such sentence: the ticket then says "When an order can start to fill is not on the Monitor's server yet: it comes
  with the server's next update.", and ORDERS reads "working" as before. Since this step a route that fails for a
  reason of the server's own answers fixed words ("the Monitor's server met an error of its own and could not answer"),
  never the failure's own message (P22-F2b).
- **Notes held.** A book holds at most 500 notes (a removed one counts); from 450 a line under the box says how many
  are left ("50 notes left: every note is kept"). Raising the bound waits for the notes to be read in pages (PM A asks
  for 5,000, PM B for 2,500).
  A table's CSV is named by the day in Singapore, `orrery-markets-2026-11-22.csv`; a paper book's
  `orrery-paper-<book>-<panel>[-history]-<day>.csv`, `<book>` its name in letters and figures of any script, "-2" for a
  later book with the same file name.
- **Addresses.** `#portfolio` (the book last opened on this device, else the list, else the starts),
  `#portfolio/all`, `#portfolio/new[/<start>]`, `#portfolio/<id>`, `#portfolio/<id>/settings[/<section>]`,
  `#portfolio/<id>/ticket[?s=<symbol>&side=buy]` (the order ticket, filled in), `#portfolio/<id>/orders[/<number>]`
  (its orders; one order). `<id>` is
  the portfolio's own id, never its name.
- **The local copy.** Three stand-in books to start (`om_mock_pf` in the browser's storage: one with every default,
  two changes and four notes; one on a yen base with a 60-character name; one macro book), `?mock=empty` (no book, an
  account that has not agreed), `?mock=cap` (five open books), `om_mock_pf_account = "2"` (a second account, which
  sees none of them), `om_mock_pf_refuse` = `1` · `offline` · `signedout` (a write that fails each way) · `lost` (a
  write that is made, its answer lost on the way back),
  `om_mock_pf_delay` = `400` (every write answered after that many milliseconds), `om_mock_pf_off` = `1` (the stand-in
  server's paper switch off: every route answers "Paper portfolios are not available yet."), `om_mock_pf_ticket` = `0`
  (a stand-in server of before the order ticket), `om_mock_pf_orders` = `0` (one of before orders: no SEND, ORDERS says
  where it stands), `om_mock_pf_fill` = `0` (one of before P-2.3a: no answer says when an order can start to fill), `om_mock_pf_bars` = `0` (one of before P-2.4a: no average daily volume and no rate; `fail`: its read of a name's daily bars fails). The stand-in books start with no order. The ticket's prices there are made up, timed by the page's clock as
  the feed would time them (7203.T at 2,987, NVDA at 187.30; 9984.T's feed stopped; USD/JPY 158.4). With
  `om_mock_now` = `2026-12-15T02:00:00Z` the targets' window is open. `om_paper = "0"` shows the local copy as the
  published page is today for an account outside the preview list, with six tabs; `om_paper = "preview"` as it is for
  an account in it, with the preview line on every screen of the tab.

### The paper portfolio's two switches

P-1 to P-4a go live together: a book whose limits and ladder are not yet enforced would start a record under rules
that change midway. Until P-4a is accepted both switches are **off**, with one exception, the **preview** (the owner,
23 Nov 2026: "Yeah just turn on for me for now and you can keep refining them"):

| Switch | File | Off (today) | On |
|---|---|---|---|
| the page's | `web/src/lib/paper.ts`, `PAPER_ON_LIVE_SITE` | the published page has six tabs and six bar items, keys 1 to 6, and `#portfolio` opens MARKETS as any unknown address does; the file of the portfolio's screens is in the published files but never fetched | the seventh tab PORTFOLIO, the seventh bar item, key 7, the route |
| the server's | `supabase/functions/_shared/pf/switch.ts`, `PAPER_ON_SERVER` | every portfolio route of the API answers 404 "Paper portfolios are not available yet." before it reads or writes anything | the routes answer for the signed-in account |

**The preview.** With both switches off, the accounts whose sign-in email is in the server's secret
`PF_PREVIEW_EMAILS` see the paper book, and nobody else does. The page is then in one of three states
(`web/src/lib/paper.ts`): **off** (every other account, and anyone signed out: the page as above, its screens' file
never fetched), **preview** (an account in the list: the seventh tab, its screens, and on every one of them a first
line that says it is a preview only this account sees, that its rules are still being built (fills, the daily NAV,
and the limits and the ladder at work come next), and that a book made now may be reset when they change;
on a phone one line whose tap opens that sentence), and **on** (the switches turned: every account, without the line).
The server decides alone: each portfolio route admits an account when `PAPER_ON_SERVER` is true or the account's email
is in the list, and refuses every other, and a request with no account, as above, before it reads anything. The API's
`me` tells the signed-in page `paperPreview: true` for an account in the list, and `false` for every other; a page of
before the preview reads only the answer's first three fields, and a server of before it sends no such field, so the
page then shows nothing of the paper book. The list is kept only in the repository's secret: one or more addresses,
separated by commas, compared without spaces at either end and without regard to case. No address is written in the
repository. The statement is still asked once, before an account's first portfolio or note, and the database's walls
(row level security, `pf_selftest`) are the same. A book made in the preview may be reset when the rules change.

- **To add an account** (the owner's): on GitHub, the repository's **Settings › Secrets and variables › Actions ›
  New repository secret**, name `PF_PREVIEW_EMAILS`, value the account's sign-in email (several: separated by commas).
  The next server deploy stores it on the server (deploy-server runs on a push to main that changes the server's
  files, or by hand: **Actions › deploy-server › Run workflow** with mode `deploy`). Then sign in again, or reload
  the page: the tab appears once the page has the server's answer.
- **To change the list**: edit the same secret (**Update secret**), then the next server deploy.
- **To remove it**: delete the repository secret `PF_PREVIEW_EMAILS`; the next server deploy (or deploy-server run by
  hand in mode `deploy`) removes it from the server too, and the paper book is shown to nobody, as before. The books
  made in the preview stay in the database, under their account.

Development servers (the local copy, the checks' stand-in servers) show the paper book switched on, or as an
account outside the list (`om_paper = "0"`) or in it (`om_paper = "preview"`) sees it. To turn it on for users, set
both constants to `true` in one pull request, when P-4a is accepted; the site and the server are published minutes
apart, and in between a page that asks a server still off shows the server's sentence and nothing else breaks (the
server goes first: its `paperPreview` is then false for everyone, and a page still off draws the tab for nobody until
the new page is published). `web/e2e/local-copy.cjs` checks the built site for every account against the state the
page's constant says (with it off: for an account outside the list, a server of before the preview and nobody signed
in no "PORTFOLIO" and no "Portfolio" anywhere on the page, `#portfolio/new` showing MARKETS, the screens' file never
fetched; for an account in the list the seventh tab, the form and the preview line; on: the seventh tab and the form,
not the crash notice, for every account), `web/e2e/pf-preview.cjs` the preview on every screen of the tab on the
local copy, `web/e2e/offline.cjs` counts the bar's items the constant says (six or seven), and the logic checks that
the two constants are the same, the preview list's rules, that the API decides per account before any route and reads
no body for an account it does not admit, and that a refused route reaches neither the store nor the server's facts.
So the pull request that turns the book on changes the two constants and nothing else; no check has to be rewritten
for it (since 22 Nov 2026: the logic file asserted both off, and the offline check six items).

## Morning Notes

`jobs/morning_note.ts` writes the note for 07:00 SGT, Monday to Saturday (Saturday's covers Friday's US session). Sunday has no note: the weekly view is the Friday Weekly Strategy (`.github/workflows/weekly-strategy.yml`, due 15:00 SGT). GitHub starts scheduled runs hours late, so `.github/workflows/morning-note.yml` requests the run early, waits until 22:15 UTC, and has two backup runs that write only when the note is missing; it can also be run by hand with a date and a dry-run option. It first builds a numbers pack from the Monitor's own data (market table, daily history for technicals, today's calendar, recent headlines) plus Yahoo daily closes for the S&P 500 and Nikkei 225 constituents (lists: Wikipedia and Nikkei's constituent CSV, cached in `jobs/data/`) and the US sector ETFs. Claude (web search; model and effort in `jobs/lib/llm.ts`) drafts the note strictly from that pack, citing every external claim, then reviews its own draft; a second call structures it; a check refuses any number that is not in the draft. The note, its sources and the pack are stored in `notes` and shown on the RESEARCH tab with the archive of earlier notes. GitHub secrets: `ANTHROPIC_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
