# Orrery Monitor backend (Supabase)

A dedicated Supabase project, separate from Orrery Analytics. Postgres holds the instrument master, daily and
intraday prices, yield curves, calendar, news, notes, reports and sign-ins; pg_cron drives three Edge Functions.

| Function | Trigger | Does |
|---|---|---|
| `tick` | every minute (pg_cron) | Yahoo spark quotes for open markets, 5-minute bars, rebuilds the market-table snapshot |
| `daily` | pg_cron, `?job=` | `history`, `curves` (US/JP), `calendar`, `news`, `fred`, `prune` |
| `api` | the page | `login`, `health`, `table`, `series`, `curve`, `calendar`, `news`, `note`, `reports`, `report`, `instruments`; `report_put` for the research desk |

## One-time setup (Shota)

1. Create the project at supabase.com (region: Singapore). Note the project ref, the anon key and the service-role key. Pro plan recommended for egress.
2. On this PC, in the repo root:
   ```bash
   npx supabase login            # opens the browser
   npx supabase link --project-ref <ref>
   npx supabase db push --remote # applies supabase/migrations (schema, seeds, fn_table_anchors); CLI 3 needs --remote
   ```
3. Function secrets (never in git):
   ```bash
   npx supabase secrets set MONITOR_PASSWORD='<the shared password>' MONITOR_TOKEN_SECRET='<32+ random chars>' CRON_SECRET='<32+ random chars>' REPORT_SECRET='<32+ random chars>'
   npx supabase functions deploy tick daily api --use-api
   ```
4. In the SQL editor, install the schedules (this also stores the two values pg_cron needs in Vault; `supabase/cron.sql` holds the same line):
   ```sql
   select monitor_install_cron('<CRON_SECRET>', 'https://<ref>.supabase.co/functions/v1');
   ```
5. History backfill (10 years of daily closes, both curves), from the repo root:
   ```bash
   cd jobs && npm ci
   SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service role key> npm run backfill
   ```
6. First runs by hand (replace the secret):
   ```bash
   curl -H 'x-cron-secret: <CRON_SECRET>' 'https://<ref>.supabase.co/functions/v1/daily?job=history'
   curl -H 'x-cron-secret: <CRON_SECRET>' 'https://<ref>.supabase.co/functions/v1/daily?job=calendar'
   curl -H 'x-cron-secret: <CRON_SECRET>' 'https://<ref>.supabase.co/functions/v1/daily?job=news'
   curl -H 'x-cron-secret: <CRON_SECRET>' 'https://<ref>.supabase.co/functions/v1/tick'
   ```
   The Fed target range is not a `daily` job (the edge runtime cannot reach FRED): run the `fed-target` workflow in GitHub Actions.
7. GitHub: repository variable `VITE_API_URL = https://<ref>.supabase.co/functions/v1/api`; Pages source = GitHub Actions; secrets `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY` for the jobs.

## Deploying the server (since 2026-11-18: from GitHub)

The database changes and the three functions are deployed by the `deploy-server` workflow, the way `deploy-web` publishes
the site: a push to `main` deploys it when it changes a file under `supabase/migrations/` or `supabase/functions/`,
`supabase/config.toml`, `jobs/tools/deploy_guard.jq` or `.github/workflows/deploy-server.yml` (the workflow's
`on.push.paths`); a push that changes only other files, this README or `cron.sql` among them, deploys nothing. Nobody
needs the Supabase CLI or a key on their own machine, so a change can come from any session. Deploying by hand
(`npx supabase db push --remote` and `npx supabase functions deploy tick daily api --use-api`, the commands of CLI 3:
below) still works, but then deploy only what is already on `main`, or the next automatic deploy will put `main`'s code
back.

Set up once, in the repository's Settings › Secrets and variables › Actions › Secrets:

| Secret | What it is | Where to get it |
|---|---|---|
| `SUPABASE_ACCESS_TOKEN` | lets the workflow act on the Supabase project | Supabase dashboard › Account › Access Tokens › Generate new token |
| `SUPABASE_DB_PASSWORD` | the database password, for applying migrations | chosen when the project was created; Project Settings › Database can reset it |
| `NOTE_DISPATCH_TOKEN` (optional) | lets the database start the Morning Note on time | the GitHub token described under "The Morning Note on time" below |

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are there already for the jobs. Until the first two exist the
workflow says "Not set up yet" and does nothing.

What a deploy does, in order: the logic checks (`sim/logic.test.ts`; a failure stops it); a list of what is waiting;
a guard; the database checks (`sim/sql`, on PGlite, with none of the job's secrets in their environment and no
package's install script run; a failure stops it, since 22 Nov 2026); `supabase db push`; the notification key, made on the runner and stored on the server if the server has
none (never shown, never in git); `supabase functions deploy` for api, then tick, then daily, each with `--use-api` and
up to three tries; if `NOTE_DISPATCH_TOKEN` is set,
storing it in the database with `monitor_set_github_token`; the page's reads against the live tables (a warning only);
and last the paper portfolio's walls as the database sees them (`pf_selftest`, the live check's part `pf`: a wall down
fails the run, "The paper portfolio" below; last, so that a red step there skips nothing of the rest).

The Supabase CLI is pinned to one version in the workflow (3.2.0). Version 3 changed which database a command
talks to (a local one unless `--remote` is given) and what it prints, and taking "latest" brought that in
unannounced: the first real run, on 18 Nov 2026, stopped for it before changing anything. Two more things CLI 3
needs, both found on the first deploys: `--yes` on every change to the hosted project (database, secrets,
functions), because nobody is there to answer its question; and `--use-api` on `functions deploy`, so that
Supabase bundles each function from its source. Bundled on the runner, `daily` came to 33 MB with the
spreadsheet and PDF libraries inside and its upload was refused (413). By hand with CLI 3 the commands are
`npx supabase db push --remote` and `npx supabase functions deploy api tick daily --use-api`.

The first complete deploy was run 13 of the workflow (18 Nov 2026, 15:24 UTC): the four migrations of that day,
the notification key, the email sender, and `api`, `tick` and `daily`.

A scoped access token needs, by the CLI's own help for these commands: `project_admin_read` (link),
`projects_read` and `database_pooling_config_read` (the database commands; the changes themselves go in with the
database password), `edge_functions_read` and `edge_functions_write`, `edge_functions_secrets_read` and
`edge_functions_secrets_write`. A run that lacks one stops and names it.

The guard: a deploy applies every migration the database has no record of. That is only right when the record is
complete, so the deploy stops unless everything waiting is newer than everything applied. If it stops, run the
workflow by hand with **check** (Actions › deploy-server › Run workflow), which changes nothing and prints the
migrations in the repository beside those the database has recorded, what would be applied, the functions as
deployed and the names of their secrets.

## Push notifications (added 2026-11-18)

Alerts reach phones and browsers as notifications once the server has a signing key. Until then the page says
"Notifications are not set up on the server yet" and nothing is sent.

With the `deploy-server` workflow set up (above) none of these steps is needed: it applies the migration, makes the
key if the server has none, and deploys. By hand:

1. `npx supabase db push --remote` (migration `20261118000001_push.sql`: the `push_subs` table and `alerts.pushed_at`).
2. The key pair, made once and never shown:
   ```bash
   node jobs/tools/gen_vapid.mjs                              # writes jobs/.env.vapid (git-ignored)
   npx supabase secrets set --env-file jobs/.env.vapid
   ```
   Keep the file. A different key ends every device's subscription without telling anyone.
3. `npx supabase functions deploy tick daily api --use-api`.

How it works: the tick offers every alert not yet marked (`alerts.pushed_at`) to the devices in `push_subs`, within a
minute of the alert being written, whichever job wrote it. A device set to "My watchlist only" gets alerts on its
account's watchlist names; more than four alerts at once arrive as one notification. A move carries a green (up) or
red (down) round mark in front of its line: a phone draws notification text in its own colour, so that is how the
colour gets there; headline alerts have no mark. Under the line: the alert's kind and its time in Singapore, written
as the page writes times ("Stock move · 18 Nov 10:05 SGT"; "11/18 10:05 SGT" until 20 Nov 2026, a day and month a
reader in Japan or Singapore can read the wrong way round). Addresses the push service
reports gone are deleted. The encryption and signing are in `functions/_shared/webpush.ts`, checked against the
example of RFC 8291 in `sim/logic.test.ts`. On an iPhone, notifications exist only in the app added to the Home Screen
(iOS 16.4 or later).

Since 20 Nov 2026 (I-6; migration `20261120000001_sigma_moves.sql`) a device also chooses which kinds reach it
(`push_subs.kinds`: big moves of stocks and indices, buybacks, guidance and M&A, σ moves) and its σ line
(`push_subs.sigma_line`: 2, 2.5 or 3σ). A device that has not chosen (`kinds` null) receives exactly what it received
before: every kind but the σ moves. A σ move grows through the day, so it is offered again to the devices whose line it
has crossed since it was last offered (`alerts.pushed_sigma`); its notification names its window and source under the
line ("σ move · σ of 63 daily changes to 19 Nov 2026 · Yahoo Finance · 20 Nov 11:10 SGT"). `api?action=push_state`
returns the device's kinds and line, and `push_sub` takes them (a page from before sends neither, and the stored choice
is kept).

Since 1 Dec 2026 (L-5; migration `20261201000003_alerts_limit.sql`) a stock alert can be offered once more per side
when its session's extreme reaches a daily limit, only with the server's switch `LIMIT_ALERTS` on; it is off on the live
site ("A stock alert at a daily limit", below).

## Moves in σ, and a future's rolls (added 2026-11-20; migration `20261120000001_sigma_moves.sql`)

- **The day in σ.** `fn_table_stats` also returns, for every active instrument, the sample standard deviation of its
  daily changes over the 63 sessions ending at its newest booked close (`sd63`) and one session before it (`sd63x`), with
  the changes counted and each window's first and last close: a yield's changes in points of its level, a price's in per
  cent. The market table (`_shared/table.ts`) sets the day's change against the window that does not hold it (a print
  after the last booked close against `sd63`; a day that is itself the last booked close, a closed market or an official
  yield once its day is booked, against `sd63x`) and sends `z1d`, `sd1d`, `zFrom`, `zTo`, `zN` (`zN`, the changes counted,
  also where they are too few for a σ: the page says how many). The rule is written once
  in `_shared/sigma.ts`; `sim/sql/sigma.test.cjs` checks the database's figures against it.
- **The last session** (B-32, 2026-11-21; no migration, no new source). Each row of the table also carries `ls`, the
  instrument's newest completed day: the change between its two newest booked closes (`fn_table_anchors`' `last_d` and
  the close before it) over `sd63x`, the σ of the 63 daily changes that end at the earlier of the two, so the change is
  never in its own yardstick (`lastSession` and `tableLastSession` in `_shared/sigma.ts`; the close before a newest
  close that the anchors do not give is read from `prices_daily` in pages, `selectAll`: one answer ends at 1,000
  rows, the read spans those instruments' closes from fourteen days before the oldest of their newest, and cut
  short it left the newest dates out). It holds the session's date, both closes,
  the change in % (for a yield, in points of its level: -0.064 is -6.4 bp), the σ with its window and count, and on a
  future's roll day the change within the new contract
  (`fut_rolls.prev_close`); where that close is not known the change is the series' own and there is no σ. A σ is
  given only when the window the database returns ends at the earlier close. The page reads `ls` for MOVERS IN σ's
  LAST SESSION, for the line under a currency's figure in its day's first three hours, and as the sign that the
  server can say which day a figure is of; a page from before ignores it.
- **The mark of a results date** (A-37, 2026-11-21). `earningsOf` in `_shared/yahoo.ts` passes Yahoo's
  `isEarningsDateEstimate` as given: true, false, or none where Yahoo sends none. Until then it wrote false
  ("confirmed") by a rule of its own whenever the date it kept was `earningsTimestamp` and `earningsTimestampStart`
  was another value or absent. A stock's page and a watchlist name outside the indices are read at the request and
  follow at once; an index member's stored mark (`constituent_stats.earnings_est`) is rewritten by that list's next
  quote run (`daily?job=flow`, `mflow` or `stats`: on weekdays, in each market's hours) and by nothing else, and a
  stored "confirmed" of the old rule cannot be told from one of Yahoo's. So the migration
  `20261121000002_results_mark_as_given.sql` sets every stored false to null ("not said": the page writes a dash, and a
  Tokyo company's date, est. whatever is stored, changes only its tooltip's words), and each list's next run writes
  Yahoo's own flag again. Until that run a date Yahoo did mark confirmed reads a dash as well: less than Yahoo said,
  and never a mark Yahoo did not give (`sim/sql/results-mark.test.cjs`). Such a dash is not one the source withholds,
  so the page says what a dash is: the source gives none, or the Monitor has not read it again since 22 Nov 2026
  (Help, MY NAMES' header, the date's tooltip: `NO_MARK_HELD` in `web/src/lib/results.ts`; the checks of 22 Nov, RK-1).
  For a US member that lasts until Monday's run at 14:00 UTC.
  Whether the flag comes back to the server's own request (its `fields=` list names it) is counted by the live check's
  part `marks` (`jobs/lib/marks.ts`; A-37's done-when, line 2): for each list, the stored dates since the migration in
  four shapes (a date with the flag true, with the flag false, with no flag, no date), the rows pulled before it
  apart, then the watchlists' names (every account's together) and up to 100 members a list asked now by the same
  request (not TWSE's list, which no screen of everyone's shows yet and, since IDX-4b, TAIEX's EQUITIES page shows to
  the preview account: its rows are left out of this part, and a watched Taiwan stock is asked now as a name on no
  list); counts only. A list where no date carries a flag of either kind says so in capitals.
- **σ alerts** (`alerts.kind` 'sigma', with `sigma` and `note`): the tick scans the table every minute
  (`scanSigmaAlerts`) for every currency, yield, commodity, volatility index, future and coin at 2σ or beyond; one row
  per instrument and session (a currency pair's FX day; a future's CME trade date, so an evening's move from 18:00 New
  York is the next session's), rewritten only when the move grows. `api?action=alerts` and the watchlist's feed list them
  from 2.5σ, each with its σ and its note (WATCHLIST draws the kind and the note under the line); an instrument's own page
  lists all of its own.
- **Futures** (`fut_contracts`, `fut_rolls`; `_shared/futures.ts`). Every minute the tick (and the relay on GitHub,
  with the same code) asks Yahoo's v7 quote, in one request, which named contract each open future's =F series is on
  (`underlyingSymbol`) and that contract's previous close, and records the session's contract (CME's trade date, which
  starts at 18:00 New York the evening before, as Yahoo dates the daily bars). A contract that differs from the one
  recorded for the last session before is a roll on this session, measured from the new contract's own previous close.
  On the session after a roll the series' booked close of the roll day is set against the new contract's own close of
  that day: when it is the old contract's (Yahoo rewrote ZQ=F's close of 19 Nov 2026 so), the roll moves a session later.
  A roll day's 1D is the change within the new contract (the row carries `roll`, and `contract` names the contract); the
  database leaves the change of contract out of the 63-session σ and sets σ vs 1M avg's closes on the new contract's
  level (a roll whose change of contract is not known leaves its day out, and σ vs 1M avg across it is none; the table
  gives none either on the day of a roll after the newest booked close whose change is not known, and an instrument's
  page shows the table's own σ vs 1M avg, none included, never one worked out across the step). A future not
  read in a minute raises no σ alert in it; a quote that has not moved for a week (TIO=F's, in the probe) is not read.
  The migration seeds what the source probe of 20 Nov 2026 read (`yahoo_futures`, run 44737367820): each future's
  contract that day, its five measured rolls of that day, and the ten earlier rolls of its six months, dated but not
  measured. Every reading is labelled Yahoo Finance (unofficial), as the owner decided for Yahoo's named contracts.
  Yahoo keeps no expired contract, so a roll the Monitor did not record cannot be measured later. One quote request a
  minute, at most two more when the crumb is renewed; a failed request's note names no address and no crumb.

## The Morning Note on time (added 2026-11-18)

GitHub starts this repository's scheduled workflows hours late (the note, due 07:00 SGT, finished 09:36 on 17 Nov and
08:30 on 18 Nov). The database's own scheduler is punctual, so it asks GitHub for the note at 22:15 UTC
(pg_cron job `monitor-morning-note`, which calls `monitor_dispatch('morning-note.yml')`). GitHub's own schedule stays
as the fallback. Until a token is stored, `monitor_dispatch` does nothing.

The same token serves three things: the note at 07:00 SGT, the look-up of a big move's reason as soon as a page
queues it ("Big moves and why"), and, since 19 Nov, the start of the second path for prices within a minute of the
server's own answers stopping ("When the price feed stops"). Without it all three wait for GitHub's schedule.

1. `npx supabase db push --remote` (migration `20261118000002_note_on_time.sql`). This also adds one quote pull after the
   Tokyo and Seoul closes, for alerts on closing-auction moves.
2. A GitHub token that may start this repository's workflows. GitHub › Settings › Developer settings › Personal
   access tokens › Fine-grained tokens › Generate new token: *Repository access* = Only select repositories ›
   `orrery-market-monitor`; *Repository permissions* › **Actions: Read and write**. Note its expiry date: when it
   expires the note falls back to GitHub's schedule and arrives late again.
3. Store it: either as the repository secret `NOTE_DISPATCH_TOKEN`, which the next `deploy-server` run hands to the
   database, or in the SQL editor of the Supabase project (it goes nowhere else, and not into git):
   ```sql
   select monitor_set_github_token('<the token>');
   ```
4. Try it at a time of day when today's note is already there, so the run only checks and stops (about half a minute,
   nothing is written and the model is not called):
   ```sql
   select monitor_dispatch('morning-note.yml', '{"if_missing":"true"}'::jsonb);
   select * from monitor_dispatch_status();   -- a few seconds later: 204 = GitHub accepted the request
   ```
   A `morning-note` run then appears in the repository's Actions tab. 401 = the token is wrong or has expired;
   403 or 404 = it may not start workflows of this repository.

## Accounts by email (added 2026-11-18)

A new account no longer waits for the manager. The person gives an email address; the Monitor sends it an email with
a **Verify my email** button; the button opens the Monitor with the address verified, where a password of their own
finishes the account and signs them in. The same email shows a 6-digit code: on a phone the button opens the
browser, so someone using the Home Screen app types the code there instead. The manager still sees every address in
Account › Accounts and can deactivate one (asked first) or reactivate it.

**Who sees whose address.** An account sees its own; the manager sees all (`admin_users`, refused to everyone else);
nobody else sees any. That includes the sign-up form: it answers the same way whether or not an address has an
account, and an address that already has one (or was deactivated) is told so only by an email to that address.
Sign-in answers "Wrong email or password" for both a wrong password and an unknown address. Each email goes to one
recipient. With the Gmail way below, recipients see the sending Gmail address.

This needs an **email sender**, set as function secrets. Until one is set, nothing changes: sign-up stays "email +
password, then the manager approves", and the Accounts panel says so.

Two ways to send; set one of them.

| Way | Secrets | What you need |
|---|---|---|
| A mailbox's own server (Gmail) | `SMTP_USER` = the address, `SMTP_PASS` = an app password. Optional: `MAIL_FROM`, `SMTP_HOST` (default `smtp.gmail.com`), `SMTP_PORT` (default `465`) | No domain. The Google account needs 2-Step Verification; then Google Account › Security › 2-Step Verification › App passwords gives a 16-character password ([Google's help](https://support.google.com/accounts/answer/185833)). The emails come from that Gmail address, so everyone who signs up sees it. Google's limit for a personal account is 500 messages a day. Google withdraws app passwords when the account's password is changed. |
| Resend | `RESEND_API_KEY`, `MAIL_FROM` = `Orrery Monitor <name@your-domain>` | A domain of your own, verified at resend.com by adding the DNS records it shows (without one Resend only delivers to your own address). Free plan at the time of writing: 3,000 emails a month, 100 a day. Recipients see the address on your domain, not a personal one. |

Only port 465 (encrypted from the first byte) is spoken: Supabase does not let a function reach ports 25 and 587
([Edge Functions limits](https://supabase.com/docs/guides/functions/limits)).

Where to put them: as repository secrets with the same names (Settings › Secrets and variables › Actions), then run
`deploy-server` by hand with **deploy**; its "Email sender" step stores on the server whichever of them are set and
removes none of them (the one secret that step removes is the paper book's preview list, "The paper portfolio"). Or set
them directly: Supabase dashboard › Edge Functions › Secrets (they apply at once).

Then check it: sign in as the manager, Account › Accounts › **SEND A TEST EMAIL**. It sends one message to the
manager's address and, if the mail server refuses, shows the server's own words (a wrong app password reads
"535 … Username and Password not accepted").

The button opens `https://shotayng1123.github.io/orrery-market-monitor/` (set the secret `MONITOR_SITE_URL` if the
site moves); the address is never taken from a request. The code and the address travel after the `#` of that link,
the part a browser does not send to the server the page comes from, and the page takes them out of the address bar.

The rules, in `supabase/functions/_shared/signup.ts` and enforced in the database (`email_code_issue`,
`email_code_check` in `migrations/20261118000003_signup_by_email.sql`), one request at a time:

- the button and the code are valid for 15 minutes; 5 wrong tries void them; only the newest email for an address
  counts;
- pressing the button only checks the code (so a mail scanner that opens links first spoils nothing); it is used up
  when the account is created;
- to one address: one email a minute, 5 an hour; from one network address: 10 different addresses an hour; in
  total: 200 addresses a day;
- the code is stored as an HMAC (keyed with `MONITOR_TOKEN_SECRET`), never as itself.

Deactivating an account signs it out everywhere within a minute (the functions cache an account for 60 s), removes
its phone-notification subscriptions and blocks signing in and signing up again; the watchlist stays. After a
reactivation the person signs in again and turns notifications back on. A forgotten
password is still reset by the manager (RESET PW).

Checked without the live project: `sim/logic.test.ts` section K (the code, the button's link, the emails, the
conversation with a mail server), `sim/sql/signup.test.cjs` (the database functions, on an in-memory Postgres) and
`web/e2e/accounts.cjs` (the screens).

### The welcome email (added 2026-11-19)

Every account gets one welcome email (`supabase/functions/_shared/welcome.ts`), by itself: the idea behind the
name first, then what the account opens (the six tabs, a company's own page, alerts, notifications on a phone,
the watchlist) and a first five minutes, which start with the 1-minute tour (since 23 Nov 2026: its picture and its
words link to the tour's page on the site, `{site}tour/`; README.md, "The tour"). It goes out at the first sign-in that succeeds while the account has
none: for a new account that is the moment its password is set (`signupFinish`); for an account from before the
email existed, one approved by hand, or one whose first sending failed, it is the next sign-in (`login`). It is
sent by the same sender as the verification email and never stands in the account's way: if it cannot be sent,
or the mail server takes longer than eight seconds, that is logged, the person is signed in all the same, and
the next sign-in tries again, three times in all (`accounts.welcome_tries`, migration `20261119000007`).
`accounts.welcomed_at` (migration `20261119000002`) records the sending; it is set before the email is sent and
taken back if the sending fails, so two sign-ins at the same moment cannot both send it. Actions › live-check
with `only` = `counts` says how many accounts have had it.

- To read it as a new reader does: Account › Accounts › **SEND IT TO ME** sends it to the manager's own address.
- Its three pictures (the Monitor's mark, a drawing of an orrery and the tour's) are files of the site,
  `web/public/mail/mark.png`, `orrery.png` and `tour.jpg`, fetched by the reader's mail program from
  `MONITOR_SITE_URL`; `web/tools/mail-pictures.cjs` draws the first two, and the tour's is the designer's render of the
  tour (README.md, "The tour"). With pictures switched off the email still reads whole.
- The tour's picture and link point at files of the site, so the site that carries them goes out before the server
  that sends an email naming them.
- With no email sender set up, nobody gets one; once a sender is set, each account gets it at its next sign-in.
- Checked in `sim/logic.test.ts` (its words, its links, the rules an email must keep) and
  `web/e2e/welcome-mail.cjs` (drawn at a desktop mail program's width and at a phone's).

## The stock page and its sources (added 2026-11-18)

`api?action=stock&symbol=…` answers the whole page in one go (`_shared/stock.ts`): the quote, the change over each
horizon against the benchmark(s), the figures worked out from the price history, share counts, short interest,
valuation, the big moves with their reasons, the statements, and (since 20 Nov 2026) `feed`, the page's NEWS: the
Monitor's own headlines whose `tickers` name the stock (at most 60) and its own alerts on it (at most 40), over the
last 90 days, read from `news_items` and `alerts` alone, so no source is asked. A page from before ignores `feed`;
the page shows no NEWS panel without it. The arithmetic is in `_shared/stockstats.ts`,
`_shared/bigmoves.ts` and `_shared/fin.ts`; what each source sends is read in `_shared/finsrc.ts`. All four are
checked in `sim/logic.test.ts` (sections L to P).
Since 8 Dec 2026 (A7) the route also reads Tokyo's and New York's holiday rows from `sessions_cal`, as the order
ticket does (`heldHolidays` in `api/index.ts`), for KEY DATA's 60-day volume and value of a Tokyo or New York name
(`keyVolume` in `_shared/stockstats.ts`, the ticket's rule; checked in `sim/logic.test.ts` [BQ]). Where those rows
cannot be read, or do not reach the session an order sent now would first work in (the sources' rows run through
2027-12-31, `HOLIDAY_SOURCES` in `_shared/sessions.ts`), those two figures are not worked out: the page shows a dash
and its words say the holiday calendar is not held.

- **Statements are stored**, because they change four times a year and the sources are rationed. The finished
  statements sit in `asset_cache` under `fin2:SYMBOL`: a week for a name read from Yahoo, a day when Yahoo had to
  stand in for EDINET DB, an hour where Yahoo could not be read. The next results date known from the quote is
  stored with them; from 18 hours after that date until six days after it they are asked for again daily, so new
  results do not wait for the weekly refresh. The hover card reads the same store and otherwise Yahoo, whose answer
  it keeps under `stmt:SYMBOL`: a week where Yahoo answered, with statements or with none for the name, and an hour
  where Yahoo could not be read, as the stock page keeps its own failed read (since CACHE-1, 21 Dec 2026; until then a
  week for a failed read too). It never asks EDINET DB.
- **What is read from EDINET DB** (`edinetFin` in `_shared/finsrc.ts`, checked in `sim/logic.test.ts` section Q with
  made-up answers in the provider's shape; the shapes were taken from its own answers on 19 Nov 2026 JST):
  - by year, from the 有価証券報告書: the lines of the three statements in yen. EPS, DPS and book value per share
    are the provider's split-adjusted figures; a year with a later split and no adjusted figure is left empty.
  - debt without leases: loans and bonds under Japanese accounting, the interest-bearing debt lines under IFRS.
    The sum is checked against the provider's own total (enterprise value less market value plus cash); a year
    whose detail does not add up to it shows no debt figure, and a company whose total is nil shows nil.
  - capex: the cash paid for property, plant, equipment and intangibles in the cash flow statement, not the
    capex figure of the report's facilities section.
  - guidance: the newest 決算短信's forecast (the year in progress; next year's after a full-year release), with
    later revision notices where the provider has read them. A line a notice turned into a range or withdrew is
    empty. A per-share forecast made before a pending split uses the provider's adjusted figure, and is not
    shown when the provider could not tell which share count it is on.
  - a fiscal year the 決算短信 has reported and the 有価証券報告書 has not: shown from the release and marked so.
  - quarters: the provider's single-quarter figures as they are. It derives the later quarters by difference
    and leaves empty what it could not check against the filings; nothing is derived again here.
  - the company is found by its exact securities code: the provider's search also returns codes that merely
    contain the one asked for.
  - the document behind each column (since 20 Nov 2026), only as the provider gives its address and only an http(s)
    one, never made up: a year's `edinetFilingUrl` (its `docID` beside it, and the filing date where the answer has
    `submitDateTime`); the guidance column's `pdfUrl` from the 決算短信 its figures were read from; a year known only
    from its 決算短信, that row's `pdfUrl`; a quarter, the `pdfUrl` of a stored 決算短信 row with the same fiscal year
    end and quarter (consolidated rows first, the newest that carries one). Only some rows carry `pdfUrl`: on 20 Nov
    2026 Toyota's newest (the second quarter of FY3/27, 5 Nov 2026) had none, so that quarter and the guidance column
    have no document link. The rows are those already stored: no request is added.
- **EDINET DB allows a hundred requests a day** on its free plan (the day is Japan's; `EDINETDB_DAILY_BUDGET`,
  default 90, is this server's share). A Tokyo name takes one request to find its EDINET code (kept a year) and
  three for its statements, each stored on its own (`_shared/edinet.ts`): the 決算短信 for a week, and daily once
  the next one is due (70 days after the last); the annual figures and the single quarters for thirty days, and
  every second day while a full-year 決算短信 is out whose 有価証券報告書 is not in yet. When the allowance is
  used up, or no `EDINETDB_API_KEY` is set, Yahoo stands in for that name until the next day and the page says so.
  Where the day's count cannot be read or the new count cannot be stored, EDINET DB is not asked (since FAIL-1, 22 Dec
  2026: a failed read counted from 0 and stored that over the day's count); Yahoo stands in as for any failure of it.
  The key is a server secret: add `EDINETDB_API_KEY` to the repository's secrets and the next server deploy
  stores it (or once by hand, `npx supabase secrets set EDINETDB_API_KEY='<key>'`). An EDINET DB connector used
  with the same account draws on the same hundred requests.
- **A page from before this action** (`asset`) is still answered, for the hover card and for a web build older
  than the server. The web falls back the other way too: a server that answers `unknown action` to `stock` gets
  the earlier page.
- **Benchmarks**: Tokyo names are set against the Nikkei 225 and TOPIX, others against their home index
  (`benchmarksFor` in `_shared/assets.ts`). TOPIX is read from the `1306.T` fund.

## An instrument's page (added 2026-11-20)

`api?action=stock&symbol=…` answers a currency, a yield, a commodity, a future or an index with an instrument's page
(`pageOrQuote` and `instrumentPage` in `_shared/pagefeed.ts`, called by `stockPage` in `_shared/stock.ts`): a symbol of
the `instruments` table always, and a symbol Yahoo quotes as an INDEX, CURRENCY, FUTURE or CRYPTOCURRENCY. A share, an
ETF or a fund keeps a stock's page. The arithmetic is in `_shared/instrstats.ts` and the calendar's and headlines'
rules in `_shared/instrfeed.ts`, both pure and checked in `sim/logic.test.ts` (section U). The reads (the instruments
row, the market table's row, the stored closes, the calendar, the headlines and alerts, and a stock's NEWS, `feedFor`)
take the database client as a parameter (since 2026-11-20): `sim/logic.test.ts` section V runs them against a stand-in
that records each query, `sim/sql/words.test.cjs` runs the headline pattern on PGlite, and Actions › live-check with
`only` = `stock` runs them against the live tables (below).

- **What it reads.** A Monitor instrument: its row of the market table (the `snapshots` row MARKETS reads, so the page's
  last print, its changes over 1D to 36M, σ vs 1M avg, the 52W position and vs 200D are MARKETS' own) and five years of
  its stored daily closes (`prices_daily`), from which realised volatility over 21, 63 and 252 sessions, its percentile
  among the daily readings of the last 36 months, the 52-week high and low with their dates and the largest rise and fall
  of 12 months are worked out. A yield read from an official curve (`provider` treasury, mof or curve: UST2Y, UST3M,
  JGB2Y/10Y/30Y, DE2Y/10Y, GB10Y, EA10Y, CA10Y) asks no quote: no session figures, the publisher named, its as-of the day
  it was published for. Any other Monitor instrument asks one Yahoo quote for the session's open, high and low (a failed
  quote leaves them as dashes). A name found by search: its Yahoo quote and the same ten years of daily bars a stock's
  page reads, with the market table's rules for the anchors and the statistics (today's bar, still moving, left out).
- **Units.** A yield's figures are sent in points of its level (the page writes bp), a price's in per cent; `units` says
  which. Nothing for a yield is a per cent of its level.
- **Events** (`instrument.events`): the `econ_events` rows of its currencies from five days back to eight ahead (a pair's
  two, the dollar index's dollar, otherwise the currency it is quoted in; CNH is read as CNY).
- **News** (`feed`, as on a stock's page, over 30 days): the `news_items` whose title holds one of the instrument's words
  as a whole word, any case (`instrument.matched`, which the page shows): asked of the database as one pattern
  (PostgREST's `imatch` with PostgreSQL's word edges `[[:<:]]` and `[[:>:]]`) and checked again in the function; and the
  `alerts` on the symbol.
- **A Monitor future** (since 2026-11-20, B-27): its record of contracts (`fut_contracts`, `fut_rolls`) is read too
  (`futuresOf`), and the answer adds `instrument.futures`: the named contract the last price is from, its month and
  expiry, when it was read, from when the record runs, and every roll with its change of contract (null where not
  measured). Realised volatility, its percentile and the largest rise and fall are worked out with each change of
  contract taken out (`_shared/futures.ts` rollSegments: the closes before a measured roll set on the new contract's
  level, the series cut at one not measured), and `instrument.rollsOut` counts them. The `alerts` it lists include its σ
  moves from 2σ, each with its σ and its note (window and source).
- **Asked of no source but the ones above.** EDINET DB is never asked for an instrument, no statements are read and no
  big-move look-up is queued (those cost money).
- **A page from before 20 Nov 2026** shows every name as a stock. The answer keeps every field a stock's answer has
  (`legacyStockFields`: the changes, the range, the volatility and the largest fall worked out as for a stock from the
  same closes; no shares, statements, short interest or big moves) and adds `instrument`, which that page ignores. It
  draws an instrument as it did before; JGB 10Y and the other official yields, which gave "no quote for …", now draw
  too. A newer page given an older server's answer (no `instrument`) shows the stock's page, as before.

## Big moves and why (added 2026-11-18)

For a company of 1tn yen and above, or 10bn US dollars and above, the stock page marks on the chart (the rule
since 19 Nov 2026, `MOVE_RULE = "swings"` in `_shared/bigmoves.ts`):

- a day that closed 10% or more from the previous close;
- a **bottom**: the lowest close of a fall, marked once the close has since risen 15% from it;
- a **new peak**: the highest close of a rise, marked once the close has since fallen 15% from it, and only if
  it was the highest close of the twelve months before it;
- the **smaller peaks and bottoms**: the same with turns of 10%, and with them a large peak that was not a
  twelve-month high.

Peaks and bottoms are the turning points of the closes when only moves of that size count (`turningPoints`), so a
point, once marked, does not move; the stretch still running has none yet. A smaller point becomes a large one on
the same day when the turn after it grows to 15%, and keeps its reason (`siblingKind`). A peak is red and a bottom
green, whatever the move into it: the colour is the turn the stock took there, which is what the reason tells (a
day keeps the colour of its move); the smaller ones are smaller circles and smaller dots. A session still in
progress is not counted. The numbers are `SWING_D1`, `SWING_PCT`, `SWING_PCT_2` and `SWING_HIGH_DAYS`; the page is
told them with the rows.

How the rule came about. The first rule (18 Nov) marked a day of 5%, five sessions of 10% and a swing of 20%
within a month; one volatile company had 54 such marks in twelve months, each a look-up of about USD 0.22. The
second rule was tried on Nvidia on 19 Nov: its large level gives 4 marks in twelve months, and smaller turns of
12% add 2, of 10% add 6, of 8% add 10, of 7% add 12, of 6% add 18; 10% was taken. Its ten reasons cost USD 2.39.
It became the rule for every large company the same day. The first rule is still in the file (`"classic"`).
Migration `20261119000005` took the first rule's waiting moves off the queue; answers already stored were kept.

The reason for each move is found outside the database:

1. The page puts a move of the last twelve months that has no reason yet on the queue (table `move_causes`,
   status `queued`; at most 15 per opening of a page) and calls `move_causes_kick()`, which asks GitHub for the
   job at most once in ten minutes. That request uses the GitHub token stored for the Morning Note
   (`monitor_set_github_token`); without it the job runs on its daily schedule (09:40 UTC) or by hand.
2. `jobs/move_causes.ts` (workflow `move-causes`) takes the queue, newest move first, and asks the model with web
   search for the reported reason, giving it the stock, the dates, the closes and the benchmark's change over
   the same dates.
3. A reason is stored only when the reply names reports that the search itself returned (`readCause` in
   `_shared/movecause.ts` drops any other address). Otherwise the move is stored as `not_found` and the page says
   "No reliable report of the reason was found". A look-up that fails is tried three times; one whose searches
   returned no page at all counts as failed, not as "not found".

The model asks each search itself and reads its results (the basic search tool, `ask` in `jobs/lib/llm.ts`).
With the newer tool, which lets the model run its searches from a program of its own, the first real run
(18 Nov 2026) stored 12 of 15 moves as `not_found`: the program failed after its searches had run, the model
had seen none of the 36 pages returned, and it answered that there was no report. Looked up again with direct
searches, 11 of those 12 moves were found, with dated reports.

It costs model tokens and searches. Every run prints, for each look-up, its cost, the number of pages its
searches returned, any search that failed and, when no reason is stored, which way that came about; and the
total. Measured on 18 Nov 2026 with the defaults below, on 27 look-ups (two companies): USD 6.01 in all, USD 0.22
a look-up on average; 21 found, 6 not found. The cost follows the number of searches a look-up needs, about
USD 0.09 each, because the model reads every result: one search 0.09 to 0.10 (10 look-ups), two 0.18 to 0.20 (6), three
0.24 to 0.31 (4), four 0.37 to 0.43 (7). The 16 look-ups that needed one or two searches all found a reason; of
the 11 that needed three or four, 5 did. By company: USD 1.99 for 12 moves and USD 4.02 for
15 (a page queues at most 15 each time it is opened); a run of 30, the default, is about USD 7. (The earlier figure in this file,
USD 0.08 a look-up, was measured with the newer search tool, which is cheaper and gave the wrong answers above.)
The knobs: repository **variables** `MOVE_CAUSE_MODEL` (default `claude-opus-5-5`), `MOVE_CAUSE_EFFORT` (default
`medium`) and `MOVE_CAUSE_SEARCHES` (searches allowed a look-up, default 4; 2 caps a look-up at about USD 0.20,
and would have left 5 of the 21 reasons above unfound), and the run's inputs: `max` (default 30 moves a run),
`dry` (ask and print, store nothing), `again` (also look again at moves stored as `not_found`, up to three tries
in all) and `trace` (print each look-up's searches, the pages returned and the reply). It needs the `ANTHROPIC_API_KEY`, `SUPABASE_URL`
and `SUPABASE_SERVICE_ROLE_KEY` secrets the Morning Note already uses. To see what is waiting or stored:
`select status, count(*) from move_causes group by 1;`

For a peak or a bottom the question put to the model is what ended the rise or the fall there, with the days to
search (two before to five after). The job looks up only the marks of the rule in force, for any stock. With a
symbol it first puts that stock's marks on the queue itself (`--seed`, an S&P 500 member), as its page would, so
the reasons can be there before the page is opened: Actions › move-causes › Run workflow with `symbol`.

## The paper portfolio (added 2026-11-21; migration `20261121000001_pf_store.sql`)

P-1 of the paper portfolio: the statement an account agrees to, its portfolios, their settings with the history, and
its notes; and, since P-2.2 (24 Nov 2026; migration `20261124000002_pf_orders.sql`), its orders: two more tables and
five more functions, under the same walls (the last point below). No fills, no stored prices and no NAV yet. **Nothing of it is usable on the live Monitor until P-4a is accepted**,
but for the preview: the API's portfolio routes refuse while `PAPER_ON_SERVER` (`functions/_shared/pf/switch.ts`) is
`false`, and the page shows no entry while `PAPER_ON_LIVE_SITE` (`web/src/lib/paper.ts`) is `false`. Both are turned in
one pull request (`README.md`, "The paper portfolio's two switches"). The migrations deploy now: the store's six
tables, and the orders' two.

- **The preview** (the owner, 23 Nov 2026: "Yeah just turn on for me for now and you can keep refining them"). With
  both switches off, the routes admit an account whose sign-in email is in the server's secret `PF_PREVIEW_EMAILS`
  (one or more addresses separated by commas, compared without spaces at either end and without regard to case), and
  `me` answers `paperPreview: true` for it, so the page draws the tab marked as a preview; every other account, and a
  request with no account, is refused as before, before anything is read or written. The list is read from the secret
  at each request. It is kept only in the repository secret of the same name, which deploy-server's step "Email sender
  and data keys" stores on the server when it is there, and removes from the server when it is not (no value is
  printed). To add the owner: GitHub › the repository's Settings › Secrets and variables › Actions › New repository
  secret, name `PF_PREVIEW_EMAILS`, value the sign-in email; then the next server deploy (or deploy-server run by hand
  in mode `deploy`). To remove it: delete that secret, then the same. Row level security, the functions' walls and
  `pf_selftest` are unchanged: the preview opens the API's door for the listed accounts and nothing else.

- **Tables**: `consent_statements` (version 1 seeded), `account_consents`, `pf_portfolios`, `pf_settings` (append-only:
  a change is a new row, in force from the next session), `pf_notes` (never edited; a removed note keeps a line with
  its time and loses its text), `pf_ladder_events` (January's reset lines; written from P-3).
- **Who may see what.** A portfolio belongs to one account. Row level security is on for all six tables (and for the
  orders' two, below), and nothing
  is granted to `anon`, `authenticated` or `service_role` (Supabase grants new tables to all three by default; the
  migration takes that away). The only door is the functions `pf_*(p_account, …)`, which `service_role` may call and
  nobody else, each naming the account in every statement. A second wall: a role without login, `monitor_account`,
  owns those functions, and one policy per table lets it see only the rows of the account the function set for its
  transaction. If the hosted database does not let the migration make that role or hand it the functions, a notice
  says so, the functions stay with their maker and still filter by account, and `pf_selftest()` reports which way it
  is. Every child row carries `(portfolio_id, account)` with a foreign key to its portfolio. Nothing an account is
  handed counts another account's rows: a portfolio's id is random, and a setting's row, a note and a line of the
  ladder are numbered inside their own portfolio from 1 (no table of the store has a sequence).
- **One statement.** The whole migration is a single `DO` block, so the database applies all of it or none of it,
  whether or not the deploy wraps a file in a transaction; at no moment do `anon` or `authenticated` hold `EXECUTE` on
  a `pf_` function, nor any API role a privilege on a table of the store (`sim/sql/pf.test.cjs` applies the file
  statement by statement, each committed on its own, and looks after every one).
- **How much a portfolio holds.** Every change is kept, so a portfolio holds at most 500 notes (a removed one keeps
  its line and counts), 500 changes of its limits and assumptions, 50 renamings and 20 entries of the targets for one
  year; the next one is refused in words and no row is dropped. `pf_get` returns a portfolio whole, so these also bound
  one answer (about a million characters at the most notes).
- **What is never changed.** What is fixed at creation cannot be updated (a trigger refuses); settings and notes are
  only added to; a portfolio's rows go only with the portfolio, by `pf_delete`, after its account has typed its name;
  an account's rows go with the account.
- **The API** (`functions/api/index.ts`) names none of these tables: its routes `pf_form`, `pf_list`, `pf_get`,
  `pf_create`, `pf_rename`, `pf_setting_set`, `pf_targets_set`, `pf_note_add`, `pf_note_remove`, `pf_delete`,
  `consent` and `consent_agree` run the engine (`_shared/pf/route.ts`) over the database's functions
  (`_shared/pfstore.ts`). `pf_ticket` (P-2.1, 23 Nov 2026), the order ticket, reads the book and Yahoo Finance's
  quote of the name (and of USD/JPY where the currencies differ: one request) and sizes an order by `_shared/pf/size.ts`;
  it writes nothing and calls no function of the store but `pf_get`'s. Since P-2.3a (30 Nov 2026) its answer carries
  `fill`, when an order sent now can start to fill (`_shared/pf/calendar.ts` `fillFrom`: the venue's sessions, the
  holiday rows of `sessions_cal` as far as they reach and New York's early closes; what is not known in words), and
  the answers of `pf_order` and `pf_orders` carry `markets`, the same for each venue with a working order in them (a
  second press of SEND, answered with the order its request id placed, carries it too); a
  page of before reads neither and loses nothing. No migration. A route's last catch answers a store's refusal in its
  own words and anything else with fixed words, never a thrown error's message (P22-F2b). The ranges, steps and refusals are the engine's (`_shared/pf/form.ts`), the same file the
  page's form runs. Nothing in these routes writes a log line: a refusal goes back to the page that asked.
- **The days the routes hand the database** (22 Nov 2026, the PMs' answers on EN-9 and the targets' window).
  `pf_setting_set`'s `p_effective` is the session a change is in force from by the book's start (`calendar.ts`
  `changeDays`: on an equity book the book day running while none of its stock exchanges has opened in it, else the
  next session day), and its `p_today` the last book day the book's markets have traded in; the function's own guard
  refuses an effective day not after it ("never backwards"). `pf_targets_set`'s `p_today` is the book day now
  (`valuationDay`), so the window opens with the book day of 1 Dec, at 17:00 New York on 30 Nov (06:00 SGT). Neither
  needs a change to the functions.
- **The statement** is the owner's wording (b) of 20 Nov 2026, kept as version 1. The owner's record reads:

> "Private notes, levels and paper portfolios are kept for your account only. Do not enter non-public or confidential information, in notes or in positions: nothing material and non-public about a company or a market, and nothing confidential of your firm or its clients. ☐ I agree"

  The "☐" is the checkbox itself. The README checks (`sim/readme.test.ts`) compare this line with the migration's
  seed, and the logic checks the seed with the engine's file (`_shared/pf/statement.ts`), character for character. A
  new wording is a new version, asked again of every account.
- **Looking.** `pf_selftest()` prints `pf_selftest ok` with counts only (tables, policies, grants that should not
  exist on a table, a sequence or a function, the server's own role included, functions, whether the second wall is in
  force): no row, no name, no account. Its `ok` is true only when every wall stands. `deploy-server` runs it after each
  deploy, as the job's last step (step "The paper portfolio's walls", `jobs/live_check.ts` part `pf`): a wall that is down,
  or a look that cannot be made, fails that step and the run is red. Actions › live-check with `only` = `pf` runs the
  same look by hand.
- **Checks.** `sim/sql/pf.test.cjs` applies the migration on PGlite (twice; statement by statement; as a superuser, as
  a role that may make roles, and as one that may not), runs the same 56 calls through the engine against the
  database's functions and against the local copy's store and compares every answer, and tries each rule above from
  outside the functions: the numbering inside a portfolio, the caps, and `pf_selftest`'s verdict with a grant put
  back.
  `sim/logic.test.ts` sections [AF] and [AH] check the engine, the routes over the local copy's store, and the guards
  that keep a private row out of a log or a job.
- **Orders** (P-2.2, 24 Nov 2026; `20261124000002_pf_orders.sql`, one DO block). `pf_order_log`: one row per order
  accepted (its number in its own portfolio, the ticket's request id, the name, the side, the size as entered and as
  rounded to whole lots, and the sizing price: the print the server read at acceptance, with its time, its source and
  whether it was too old to size an amount on). `pf_order_events`: what happened to it (`accepted`, then `cancelled`;
  later steps add theirs), numbered inside its own order. Both are append-only by the store's own guard
  (`pf_guard_append`): a cancel is a new event, and an order's state is read from its events. Both carry
  `(portfolio_id, account)` with the foreign key to `pf_portfolios (id, account)`, have row level security on, and no
  privilege for any API role, the server's own included. The door is five functions the server's role alone may call:
  `pf_order_request` (the order a ticket's request id has placed in the account), `pf_order_place` (once: a request id
  that has placed an order hands it back and writes nothing; one placing at a time per account), `pf_order_list`,
  `pf_order_get` (an order with its events) and `pf_order_cancel`. The API's routes are `pf_order` (a POST places; a
  GET reads one), `pf_orders` and `pf_order_cancel`; the table of orders is not named after the route that lists them,
  because no function of the server, the routes' file among them, may name a private table. The file replaces no
  function and alters no table of the store: `pf_delete` takes a portfolio's orders with it by their foreign keys.
  **The second wall follows the store as it stands**: where `monitor_account` owns the store's functions (the live
  database, since 22 Nov 2026) the new functions are handed to it and each new table gets its policy, with no handler
  around it, so a refusal of any part stops the whole file and the deploy before the functions are uploaded (the page
  then says orders are not on the server yet); where the store's fallback is in force neither is made. `pf_selftest`
  counts them without a change (8 tables, 18 functions), and deploy-server's last step fails if the walls are half in
  force. A portfolio holds at most 500 orders until the log is read in pages. `sim/sql/pf-orders.test.cjs` applies
  both files on PGlite three ways and compares 39 calls through the engine with the local copy's store;
  `sim/logic.test.ts` section [AT] checks the routes, the door and the file's text.
- **Daily bars** (`20261130000001_pf_bars.sql`, P-2.4a, 30 Nov 2026). `pf_bars_daily` holds the daily bars of the
  names an order has been placed in, as the source gave them (open, high, low, close, volume, the source, when the row
  was stored): market data only, with no account, no portfolio and no order in it. Row level security is on and no
  API role holds a privilege on it, the server's own included; a plain change, removal or TRUNCATE of a row is
  refused to every role, the table's owner's included (a trigger of its own; the TRUNCATE from
  `20261130000002_pf_bars_1m.sql` on); the table's owner who disables a trigger, or a superuser, can remove rows. The only door is `pf_daybars_put` (adds a name's bars; a day that is held is left as it is) and
  `pf_daybars_get` (one name's bars from a day on, and the last day held), which the server's role may call and
  nobody else; neither takes an account and no function lists the names held. `_shared/pfstore.ts` is the one file
  that names them; `_shared/pfbars.ts` reads Yahoo Finance's chart with the Monitor's own reader and stores what it
  read once an order in the name is accepted (the API's own code path, never a GitHub job: the plan's C-1). It asks
  the source the same thing for a held name as for any other (ten years of daily bars). Nothing an answer carries
  says whether a name's bars are held, and a look does the same work outside for a held name as for any other, so
  the clock does not say it either; what is left: for a held name a look also writes a new day's row to the
  database once. The average is worked from that read for every name, held or not, and the stored bars enter none
  (PM A's A6); each account's one figure for a session is fixed and stored as that account's own row, for every name alike
  (`pf_session_facts`, below). A ticket
  that only looks at a name not held stores no bars. Where
  that read fails the name has no average, a held name's included. A server instance keeps, for each account, its 20 newest reads, one a name, a read that worked for 10 minutes and one
  that failed for 1 minute; another account's look at the name asks the source itself (PM A's A9), so two accounts that
  look at one name within 10 minutes ask twice where before they asked once; the read of an account's 21st name drops
  that account's oldest, and that name is asked again at its next look, whatever its read's age; each instance keeps
  its own, so no bound holds across instances, nor on how many accounts' reads an instance keeps within 10 minutes. Each request waits at most 8 seconds for a host's answer, and the ticket and SEND wait
  for the read at most 4 seconds (`_shared/pf/route.ts` `BARS_WAIT_MS`): a read that takes longer goes on, is answered
  as one that could not be read, in the same words, and is the next look's on that instance. **The
  second wall follows the store**: where `monitor_account` owns the store's functions the two are handed to it and
  the table gets a policy that lets a row through only inside a transaction in which one of the two functions has
  said so (`monitor.bars`), so `pf_selftest`'s look through the policies alone sees none of the bars; a refusal of
  any part stops the whole file. `pf_selftest` counts them without a change: **9 tables, 20 functions** after this
  file (deploy-server's last step prints the counts as they stand). The file also bounds an order's own rate where an order carries one
  (`pf_order_log.sized.rate`, 5 to 20) and replaces no function and alters no column of an earlier file: the server
  of before it places, lists and cancels orders on this database as it did, and its orders, which carry no rate, are
  read at the default, 20%. `sim/sql/pf-bars.test.cjs` applies the three files on PGlite three ways and compares 11
  calls through the engine and the reader with lists in memory; `sim/logic.test.ts` section [AV] checks the rules
  (the plan's X-3, X-6 and V-37), the reader, the routes and the file's text.
- **One-minute bars** (`20261130000002_pf_bars_1m.sql`, P-2.4b, 30 Nov 2026). `pf_bars_1m` holds one row per name
  and minute, as the source gave it (open, high, low, close, volume, the source, when the server made the read, when
  the row was stored): market data only, with no account, no portfolio and no order in it. Row level security is on
  and no API role holds a privilege on it, the server's own included. The only door is `pf_minbars_put` (adds a
  name's bars and says which minutes it added; a minute that is held is left as it is), `pf_minbars_get` (one name's
  bars over a span) and `pf_minbars_prune` (removes the bars whose own minute is more than 30 days old and returns
  nothing, not a count), which the server's role may call and nobody else; none takes an account and none lists the
  names held. `_shared/pfstore.ts` is the one file that names them. A plain UPDATE, DELETE or TRUNCATE of the table
  is refused to the API's roles, to a superuser and to the table's owner, and so is a TRUNCATE of `pf_bars_daily`
  from this file on; the prune removes a row only once its own minute is more than 30 days old (the table's own
  trigger reads the row's minute). The walls do not stop the table's owner, who can disable a trigger and then remove
  rows or truncate either bars table, as on any table, nor a superuser who sets the prune's own setting by hand, who
  can then remove the rows over 30 days old. The nightly `daily?job=prune`
  calls the prune, after the older tables, and puts nothing of it into its own line; where it fails the job fails with
  "the paper book's one-minute bars could not be pruned (the older tables were)", words of its own and no count. The second wall follows the store as the daily bars' does, with a setting
  of its own (`monitor.minbars`). `pf_selftest` counts them without a change: **10 tables, 23 functions** after this
  file (10 policies where the second wall is in force). The file replaces no function and alters no column of an
  earlier file; its one addition to an earlier table is the TRUNCATE trigger on `pf_bars_daily`, which uses that
  table's own guard function. Whether the hosted database lets this file add that trigger has not been tried there:
  on PGlite it is added by a superuser and by a role of the hosted kind that owns the table, and if it were refused
  the file would stop whole, before any function is deployed. `sim/sql/pf-bars-1m.test.cjs` applies the four files
  on PGlite three ways. The reader that will write the table, `_shared/pfbars.ts` `minuteReader` (its rules in
  `_shared/pf/minute.ts`, `sim/logic.test.ts` section [AY]), is called by no route and no job yet: it reads the one
  name it is handed, the day so far in one request and the five sessions before a session in seven-day windows of one
  shape (at most two, once), and stores a bar only once a later bar of the name is in the same read or the read was
  made after the session's end plus the name's declared delay. It keeps nothing between runs: what it read is in the
  table.
- **Session figures** (`20261130000003_pf_session_facts.sql`, P-2.5 F1, 30 Nov 2026; rewritten in place before it was
  applied anywhere, by PM A's A9). `pf_session_facts` holds one row an account, a name, a session and a kind: `adtv`,
  the account's one average daily volume (60d) for the session, with its counts, its window and the five sessions
  before it as the read gave them (PM A's A1, per account by A9: worked once, at the account's first read of the name
  made in the session that holds the session's own daily bar, a read made for that account), and `k`, the fills'
  per-bar factor (A2), which a later step writes; each with its figures, the source, when the server made the read and
  when the row was stored. It stores the account's own figure for the session: each account's figure for a session is
  its own row, the account's private data, and two accounts may hold two figures for one name and session. Every row
  carries its account, with a foreign key to `accounts` (email) that removes it with its account. Row level security
  is on and no API role holds a privilege on it, the server's own included. The only door is
  `pf_sessfact_put(p_account, …)` (stores the account's figures for a name and session; where the account holds a row
  for that name, session and kind it is left as it is; it hands back the account's row that stands) and
  `pf_sessfact_get(p_account, …)` (the account's rows of one name for one session), which the server's role may call
  and nobody else; each names the account in every statement, none lists the names held, and no answer reads another
  account's row or its time. `_shared/pfstore.ts` is the one file that names them. A row is never changed and is
  removed only with its account: the table's own guard (`pf_facts_guard`) refuses a plain UPDATE, and a DELETE but
  of the rows of an account that has been deleted, to the API's roles, to a superuser and to the table's owner, and
  the daily bars' guard (`pf_bars_guard`), used and not replaced, refuses a TRUNCATE; the walls do not stop the
  table's owner, who can disable a trigger and then remove rows, as on any table. Nothing prunes it (an order's
  audit trail); how long an account's rows are kept beyond that is not ruled. The second wall follows the store as
  the orders' does, with the store's own policy (`pf_own`: a row only of the account the function set,
  `monitor.account`). `pf_selftest` counts them without a change: **11 tables, 25 functions** after this file (the
  guard runs as its caller and is not counted; 11 policies where the second wall is in force), and its look as a
  made-up account reads this table too. The file replaces no function and alters no column or table of an earlier
  file. `sim/sql/pf-session-facts.test.cjs` applies the files on PGlite three ways and runs A9's counterfactual on
  the database (another account's look and order change nothing of an account's answers);
  `sim/logic.test.ts` sections [BB] and [BE] check the file's text, the door, the walls' look and the same
  counterfactual in the routes.
- **The ceiling held at the moment of placing** (`20261130000004_pf_order_within.sql`, P-2.5 F3, 30 Nov 2026).
  `pf_order_place_within(p_account, p_id, p_order, p_working)` places an order only while the book's working orders in
  the order's name, summed signed (a buy or a cover adds shares, a sale or a short takes them away), come to
  `p_working`, the figure the server checked PM A's A5 ceiling against; under `pf_order_place`'s own two locks (one
  placing at a time per account, one write to a portfolio at a time). Where the sum differs it places nothing and hands
  back `{"changed": true}`, and the server reads the orders and checks again; else, or where the ticket's request id has
  placed an order already, it calls `pf_order_place`, unchanged. The server's role may call it and nobody else; it
  follows the store's second wall as the orders' functions do. `pf_selftest` counts it without a change: **26
  functions** after this file. The file replaces no function and alters no column or table of an earlier file, so the
  server of before answers on it as it did; the server's store file falls back to `pf_order_place` where the function is
  missing (a database without the file). `sim/sql/pf-order-within.test.cjs` applies the six files on PGlite three ways;
  `sim/logic.test.ts` section [BD] checks the file's text.
- **Fills** (`20261201000001_pf_fill_log.sql`, P-2.5 S1, written 30 Nov 2026). `pf_fill_log` holds one row per fill:
  its portfolio, its order, the bar's minute and a sequence, the account; the shares; what the fill used of its bar
  (open, high, low, close and volume as stored, when the read was made, the source); the rate it worked at and whether
  the order kept one; k with its five dates and the volume counted; the session's average daily volume and its
  session; when it was booked; and the plan's cost fields, empty, for the costs step to fill when it books. Nothing
  writes the table yet, and nothing is to book a fill before the costs step is live (the orchestrator's decision 1 of
  30 Nov 2026), so no fill carries a mark that costs were not built. A fill is unique by its portfolio, its order, its
  bar's minute and its sequence, so a booking made twice adds nothing. An UPDATE, a DELETE or a TRUNCATE of the table
  is refused by the store's own guard, to a superuser and to the table's owner too; a fill goes only with its
  portfolio (`pf_delete`, or its account's deletion). The walls do not stop the table's owner, who can disable the
  guard and then remove rows, as on any table. No key ties a fill to a bar: the prune of the one-minute bars removes
  no fill, and a fill keeps what it used of its bar. The walls are the orders': row level security on, no API role
  holds a privilege on the table, the server's own included, and the only door is `pf_fill_book` (books a
  portfolio's fills, each whole lots of its order, on a bar after the order's acceptance minute and not after its
  cancel, never more in all than the order's size; for each order it adds fills to, one event, "partly filled" or
  "filled"; it is the engine's: it takes the engine's run and the book's id and books only where the table
  `pf_engine_beat` holds a fresh claim of that run; it finds the book's account from the book only where it can read
  the book: where the second wall is in force, only where the session has set that account itself, since the engine's
  read policy was to come with the engine's file; no role of the API may call it since the next file),
  `pf_fill_list` (one order's fills and its events with their detail) and `pf_fill_sums` (each order's shares filled
  with its first and last bar; by name the shares filled by side, their signed sum, and the open orders' unfilled
  shares by side, the working apart from the held); the server's role may call these two and nobody else, and each of
  the three names the account in every statement once it has it. `_shared/pfstore.ts` is the one file that names the
  two reads, and nothing calls them yet; no file of the server, the jobs or the workflows names `pf_fill_book`.
  `pf_selftest` counts them without a change: one table and three functions more than before the file, with a policy
  on each table where the second wall is in force. With every file before it applied in order, the session figures'
  and the ceiling's of 30 Nov among them, that is **12 tables, 29 functions** after this file (12 policies where the
  second wall is in force). `sim/sql/pf-fills.test.cjs` applies the five files and the next one on PGlite three ways.
- **The fills' booking held** (`20261201000002_pf_fill_book_held.sql`, the engine-hold slice, written 1 Dec 2026).
  The fill engine's own file (`20261201000002_pf_engine.sql`, P-2.5 S2), which was to make `pf_engine_beat`, the
  database's wake of a run and the engine's five functions, stopped at the deploy of 1 Dec 2026 (deploy-server run
  46543552484) on its own guard ("pf_engine: an API role may read net.http_request_queue, where the run's token would
  wait; nothing of this file is applied"), after the fills' file had been applied. It was never applied, so its version
  is free and this file takes it; the engine's file is out of the repository, with its SQL check and the server's
  store file's engine part, so that deploys apply again, and the engine returns as a slice of its own, in a file after
  this one, built as PM A's ruling A12 (a1) says where the queue can be read. Until then `pf_engine_beat` names no
  table of the database, and `pf_fill_book`, whose search path is `public, pg_temp`, read it from the caller's
  temporary tables: a session of the server's role that ran its own SQL, made a temporary `pf_engine_beat` holding its
  run's hash and set the book's account booked a fill and its "partly filled" event (measured on a local Postgres 16
  set up as the hosted database's kind, and by `sim/sql/pf-fills.test.cjs`). The fills' file's head says that until
  the engine's file is applied `pf_fill_book` books nothing; that sentence of an applied file is wrong, and the file
  cannot be changed. This file takes the server's role's EXECUTE on `pf_fill_book`, as the function's owner (where the
  second wall is in force, `monitor_account`, so that an applier that may act as that role without holding its rights
  is not refused), so no role of the API may call it (that session is then refused, "permission denied for function
  pf_fill_book", and nothing is written), and it stops whole if a role of the API can still call it. Nothing calls
  `pf_fill_book`; `pf_fill_list` and `pf_fill_sums` stay the server's role's. It makes, replaces and removes no
  function, table, column, row or policy, so `pf_selftest`'s counts after it are the fills' file's, and the walls step
  says "a policy on n of n tables" as before. After this file the database has the fills' table and no role of the
  API can book a fill into it until the engine returns; the SQL check holds that. Measured on that local Postgres 16
  with every file up to the fills' file applied as the hosted database's kind of role (deployer: may make roles, no
  superuser), then this file twice: `pf_selftest` ok, **12 tables, 12 policies, 29 functions** before it and after it.
  Not checked: whether any way into the hosted project gives a session that runs its own SQL as the server's role.
  `sim/sql/pf-fills.test.cjs` applies it after the fills' file, twice, as the hosted database's kind of role, as the
  store's fallback and as a role that may act as `monitor_account` without holding its rights, and checks the
  booking's rules as the database's owner, who is no role of the API, with the engine's claim stood in the same way.

The welcome email still says "the six tabs": it is to say seven in the pull request that turns the switches.

## The limit chip's inputs (added 2026-11-24; migration `20261124000001_limit_inputs.sql`)

The LIMIT UP / LIMIT DOWN chip (the owner's request of 24 Nov 2026; the rule is `_shared/rules/pricelimit.ts`). The server works out
whether the print a Tokyo row shows is at its daily price limit, from that row of `constituent_stats`
(`_shared/rules/limitrow.ts`, checked in `sim/logic.test.ts` section [AP]). The page draws it in a stock page's head
since L-3, on WATCHLIST since L-3c and on EQUITIES (its lists, the sector drawer and the hover card) since L-4, on a computer and in the phone layout and not in the classic phone layout, and the stock page's `limits` as
KEY DATA's Daily limits line since L-3b on every layout, behind its switch, for an account in the preview list only
(README.md, "The LIMIT UP / LIMIT DOWN chip").
- **Kept by the jobs.** The flow and statistics jobs store the quote's day high and low (`q_high`, `q_low`) with its
  price. When a quote of a later session comes in, the stored quote's volume and time move to `prev_vol` and `prev_qt`,
  and `prev_vol` to `prev2_vol`: the base session's volume and last trade. At booking, a Nikkei 225 or TOPIX row gets
  `lim_run`: the run of sessions up to the one before its booked close that closed at their limit or had no trade,
  from the closes the job holds, set on the TSE's sessions (`sessions_cal`); + up, − down, null when not known. With it
  goes `lim_d`, the last session that run covers (the session before the booked close's). The server reads `lim_run`
  only where `lim_d` is the session before the row's booked close (`runBefore`): code that keeps no run (live after a
  revert, or GitHub's jobs at a reverted main) books new closes and leaves both as they were, and that run is then not
  known, so no chip (the L-2 check's F2-1).
- **Sent.** `index_stats` (Nikkei 225 and TOPIX) and `watch_list` rows carry `lim` (side, price, base, width, at,
  closed) only while the print the row shows is at its limit; the chip's columns are not sent. `lim.at`, the print's
  time, is in one form on every route, `toISOString()`'s (`2026-11-24T01:12:00.000Z`), whether it comes from a stored
  quote (which the database hands back as `…+00:00`) or the stock page's own quote. A watchlist member's
  `lim` is worked out on the row its figures come from (the name's newest row, as WATCHLIST reads it since W-1), for
  the print the row shows: its quote while it is at a print, else its booked close (`watchRowWithLim` in
  `_shared/watchrow.ts`). `stock` sends `limits`
  for a placed name (upper, lower, base, its session, width, and `why` where the limits cannot be known) and `lim` at
  a limit, for the page's own quote on the row the lists read; since L-4 `asset` (the hover card's answer) sends the
  same `lim` for its own quote, by the same rule on the same row (a name not placed gets none). A page from before L-3, and the page with its switch off,
  ignores these fields; with it on, the page draws `stock`'s `lim` (the chip in the stock page's head, its card naming
  the session of its base from `limits`) and, since L-3c, `watch_list`'s (WATCHLIST's chip, its base's session the one
  before the print's by the page's calendar) and, since L-4, `index_stats`'s (EQUITIES' MOVERS, SCREENER, its filters
  and the sector drawer) and `asset`'s (the hover card); in the classic phone layout it draws none.
  Since L-6 `pf_ticket` sends `lim` on its `print` (side, price, base, width, at, closed) while a Tokyo print is at its limit, by the same rule for the ticket's own quote (`ticketPrint` in `_shared/rules/limitrow.ts`, `ticketLimit` in `api/index.ts`: the name's row as `limitFactsFor` reads it, its lists and the quote's day high, low and previous close, which the ticket's quote now keeps and does not send); it is worked out beside the volume's read, and
  a server that cannot work it out in 2 s, or whose read fails, sends the print without it (`LIMIT_WAIT_MS` in
  `_shared/pf/route.ts`; `sim/logic.test.ts` section [L6]). An order's acceptance (`pf_order`) never asks it, and the
  size is the one of before. A page of before L-6 ignores it; with the switch on the ticket draws the chip and PM A's
  line (README.md, "The LIMIT UP / LIMIT DOWN chip").
- **A print beyond its computed limits** (the Monitor's base or width is not JPX's that day) gets one line in the
  flow job's log per name and day, values only, and its symbol in the run's detail.
- **A database without the columns** is read and written as before: each read asks for them and falls back to the
  columns it has, a job writes none of them, and no row carries `lim` (`sim/sql/limit-inputs.test.cjs`, section [AP]).
  `deploy-server` applies the migration before it deploys the functions.

## A stock alert at a daily limit (added 2026-12-01; migration `20261201000003_alerts_limit.sql`)

Slice L-5 of the limit chip (PM A's spec §4: no new alert kind; the stock alert says the limit, and the phone hears once
more when the exit shuts). A stock at its daily limit has passed its alert line already (a limit is never under 14% of its base for any base under 71.4 million yen), so the alerts the scans raise are the same; what they keep with a Tokyo stock's alert is new
(`_shared/alertlimit.ts`, checked in `sim/logic.test.ts` section [BP] and `sim/sql/alerts-limit.test.cjs`).
- **Kept by the scans.** Where a Tokyo stock's alert has its session's extreme (the one-minute bars' close, the quote's
  day low or high, or the official close) at its session's daily limit on the move's side, by the rule of every screen on
  the name's Nikkei 225 or TOPIX row of `constituent_stats` (`rowLimitState`), the alert keeps the side and the limit's
  price (`alerts.lim`, `alerts.lim_price`): Rakuten Bank's limit-down day is kept as `down`, 5,000. A name the rule does
  not place, a base in doubt, an ex-day, a run or a trade beyond the limits keeps none. The alert keeps it for the
  session, as it keeps its figure: where the rule cannot be read again and the extreme is still that price it stands.
  A limit found or dropped while the alert's figure and words stand (with the switch off; a server deployed in a
  session; the rule read again after a scan that could not read it) is stored alone: the rest of the row, `upd`
  included, stays as the server of before leaves it, so the alert line is not tinted as fresh by it (L5m-E1).
- **The switch.** `LIMIT_ALERTS` in `_shared/alertlimit.ts` is false on the live site: every message and every
  notification is as before (measured in [BP]'s stand-in world against main 6baee9d's server). On (slice L-S, after the
  PMs, a five-lens review and the owner's yes), a stock alert at a limit says it, "Rakuten Bank down 17% intraday ·
  LIMIT DOWN 5,000", and the push offers such an alert once more per side, at the first print at the limit, to the
  devices whose choice covers the name and the kind, with a tag of its own (`alert-<id>-lim-<side>`), so a phone keeps
  the first notification; it marks the side (`alerts.pushed_lim`: `down`, `up`, `down,up`), and an alert first offered
  already at its limit is marked then and offered no more. Nothing is offered when the name leaves the limit and comes
  back.
- **Sent.** `alerts` sends a stock alert's `lim` (its side and price) where it has one; a page from before ignores it,
  and the page draws it behind its own switch only (README.md, "The LIMIT UP / LIMIT DOWN chip").
- **A database without the columns** is read and written as before: the scans, and the push with its switch on, first
  send a read that names them, which the database refuses, and then read and write as before (the push as with its
  switch off); the route falls back to the columns it has. A server from before names none
  of them and pushes the same on the new database (rule S, `alerts-limit.test.cjs`). `deploy-server` applies the
  migration before it deploys the functions.

## Changing the shared sign-in password

The password exists only as the function secret `MONITOR_PASSWORD`; it is not in git or in the database, and
`npx supabase secrets list` shows a digest, not the value. A forgotten password cannot be read back, only replaced:

```bash
npx supabase secrets set MONITOR_PASSWORD='<new shared password>'
```

Browsers already signed in stay signed in (tokens are signed with `MONITOR_TOKEN_SECRET`, not the password; they last
12 hours, or 30 days with "remember me"). Ten wrong passwords from one IP within ten minutes lock that IP out for up to ten minutes.

## Verifying

- **Actions › live-check › Run workflow** (`jobs/live_check.ts`, added 2026-11-19): a read-only report on the live
  database, with no laptop and no sign-in. It prints when each job last ran and what failed, sources that are
  failing, when the market table's own quotes last printed against when they were pulled, each EQUITIES list's
  booked closes and today's quotes, and TWSE's list (counts, times, and three of its symbols with their prices),
  which no screen of everyone's shows yet and, since IDX-4b, TAIEX's EQUITIES page shows to the preview account,
  the alerts of the last 48 hours, the reasons for big moves and their cost, and the EDINET DB allowance used.
  Since IDX-3c (11 Dec 2026) its EQUITIES part also says, for each list, how many rows carry a usable σ to their close
  (`n63` ≥ 60 and `sd63` > 0, as `usableSd` reads them) and to the close before (`n63x`, `sd63x`), each with the newest
  day those windows end (`to63`, `to63x`), in a read of its own: on a database from before IDX-2σa it says "σ columns
  not in the database" and every other line as before. Only a list with rows gets a σ line: where the table has no rows
  at all, the part says "no rows" and no σ count.
  Since LC-IDX2 (11 Dec 2026) it also says, from the part's first read (four more columns, no request of its own), how
  many of each list's rows have no sector, which FLOW BY SECTOR groups as "Other", and their share of the list's
  turnover, the figure FLOW sums; and for NDX, for five symbols fixed in the code (GOOG, GOOGL, MSFT, AAPL, NVDA), the
  caps as stored (`mcap`, Yahoo's, in US$ bn) and the shares of the caps in Nasdaq's list as stored (`weight`, each
  line's cap over the caps of the list, from which Contrib. and "5 largest by cap share" work out each company's share,
  counting it once: Nasdaq's caps themselves are not stored), a dash where a row has none, each sum over the list's rows that carry one, and the share GOOG and GOOGL
  take of it together.
  Since C1-FIX (11 Dec 2026) the same read also takes each row's stored name (`constituent_stats.name`, the name
  `index_stats` sends the page, on which R1 of `_shared/rules/company.ts` decides which lines are one company), read and
  never printed; from it the part says, for each list, how many companies R1 finds with two or more lines and how many
  lines they hold, and for NDX whether GOOG and GOOGL are one company ("one company", "two companies" or "not both in
  the list"): counts and fixed words only.
  Market data and counts only: no email address, no watchlist.
  Each of its requests to the database waits at most 20 s (since DB-R1, 11 Dec 2026): after a part whose read failed
  with the statement timeout (57014) or got no answer in that time, every later part that reads the database says "not
  asked: the database answered too slowly in a part above" and asks it nothing, so a database that is stalling is not
  asked for more.
  With `only` = `stock` (added 2026-11-20; deploy-server runs it after each deploy, read-only, a failure a warning) it runs the server's own reads for an
  instrument's page and a stock's NEWS (`_shared/pagefeed.ts`) against the live tables, for USDJPY=X, ^TNX, JGB10Y and
  7203.T: whether `instrument` is there, its units, source and as-of, whether the market table has the row, the
  stored closes, and the counts of events, headlines, alerts and feed rows, and whether the database takes the headline
  pattern (the route falls back to plain parts of the title if not). It asks for no quote and no statements: EDINET DB
  is never asked from it.
- `api?action=health` (with a sign-in token) → `tick.ageMin` ≤ 3 during a session, `daily.ok` true, `feed.ok` true,
  `sources` without errors.

### When the price feed stops (added 2026-11-19)

On 18 Nov 2026, from 15:52 UTC to 23:26 UTC, the source went on answering every request from the Monitor's
server with the same prices, for everything but crypto: the S&P 500, USD/JPY, the futures and all 503
constituents carried a print time of 15:52 or earlier, with New York open. The minute job ran on time throughout
(it asked, and was answered), so the header said DATA OK. The source itself had not stopped: asked from GitHub's
machines through the jobs' reader (which waits and asks again when refused with HTTP 429) it gave current prices
the whole time (at 23:13 UTC the S&P 500's close of 7323.63 and a USD/JPY bar of that minute). Why the server
was handed old answers is not established. Prices came back by themselves; the minutes of the stop are missing
from the minute bars the server stores, except for the futures, whose day the source gave again in full.

What the Monitor does about it:

- **On screen.** `health.feed` (`_shared/feedhealth.ts`) reads the prints themselves: among the instruments whose
  market is open, and has been for half an hour, it takes the one that printed most recently, allowing each
  market its feed's own delay; if even that one is more than twenty minutes behind, the feed has stopped. On its
  own 25 December or 1 January, an exchange whose holidays the Monitor does not hold (every one but those with dates
  in `sessions_cal`, Tokyo and New York) counts only once it has printed that day, by its own clock: until 25 Dec
  2026 the day before's prints of the exchanges shut that day read as a stopped feed once Tokyo and Shanghai had
  closed, and from 07:00 UTC every run of the second path gave up with a red run. In the
  week's first hours a currency's or a future's print from before the weekend is not counted: the session table
  opens currencies on Sunday at 17:00 New York, and the source's own bars for them begin on Monday at 00:00 UTC, so
  until half an hour after that hour Friday's prints say nothing about the feed; one that has printed since the week
  began is judged as at any hour. What that rests on: the probe `sessions_check` of 21 Nov 2026 read two pairs only,
  USD/JPY and EUR/USD, on four weekends, and both began the week at 00:00 UTC. The minute job's own log of the two
  Sunday evenings on record (8 and 15 Nov 2026, both in New York's winter; the live check's part `sundays`, read on
  22 Nov) shows more: from 21:00 to 23:00 UTC, the hour after Sunday's bell included, every pair then due (21)
  answered with Friday's bar and none added a bar; the CME futures, due from 23:00 UTC, answered with no priced bar
  until 23:14 to 23:23 UTC and then printed (15 of 16). From 23:00 to 00:00 UTC the counts cannot tell whether a pair
  added a bar, and New York's summer is in no log. A pair that printed once after the bell and then stood still
  would bring the alarm back for the rest of those hours, as the rule of 19 Nov raised it; no Sunday on record shows
  one. The
  page then shows DATA ✕ with the reason, and a red bar at the foot of every screen: "No new prices since … The
  source has stopped sending them; the figures on screen are as of then." Both go when prices arrive again. The
  prices already on screen stay, with their own times. While the feed is stopped no move can be seen, so no alert
  is raised either; the bar is the only sign. The reading is made twice, for crypto and for everything else, and
  the one further behind is the state: on 18 Nov crypto kept arriving, and read together with the rest its fresh
  prints vouched for the feed, so the first version of this check (deployed that evening, two hours into the stop) never raised
  the bar. Currencies and futures are judged only inside their real week, Sunday 17:00 New York to Friday 17:00.
  Since 21 Nov 2026 the session table (`_shared/sessions.ts`, `marketState`) keeps the same FX week; until then it
  was Monday 05:00 to Saturday 06:00 SGT all year, an hour early at the open in New York's winter and an hour late at
  the close in its summer. So the minute job reads currency pairs, and the table calls one live, only from Sunday
  17:00 New York to Friday 17:00: an hour a week fewer than before, never more.
- **Daily closes.** After the bell on 18 Nov the daily history, on the server, booked the stopped prices as that
  day's closes (7303.98 for the S&P 500). `history` now reads how far the answers in hand reach (the newest
  minute bar it is given: for crypto, for everything else together, and for each market on its own) and books a
  bar only when they reach the end of that bar's day (`barSettled`: an exchange's last bell, 13:00 on New York's
  usual half days; 17:00 New York for a currency pair or a future; midnight UTC for crypto; half an hour's grace,
  75 minutes for a market read on its own). A run that is handed old answers books nothing new and overwrites
  nothing, and says `NOT BOOKED …` in its line in `job_runs`. On an exchange's half day other than New York's
  the close is held until that exchange's next session prints.
- **Putting wrong closes right.** `history-catchup` (Actions › Run workflow) is the same job run from GitHub's
  machines. On 18 Nov at 23:16 UTC it replaced the closes of 18 Nov wherever the source had a daily bar for the
  day. It cannot replace a future's close while that future is trading again (its day is skipped as still open
  until 05:00 UTC), nor a close whose daily bar the source has not published yet (four European indices that
  night); a later run does.
- **The Morning Note.** It is written after New York has closed, from the last prices the Monitor holds.
  `jobs/lib/pack.ts` puts a line in the pack's `warnings` in three cases. (1) The market table's value for the
  S&P 500 or the Nikkei 225 is still a quote and `stoppedBeforeClose` finds it more than half an hour short of
  the market's most recent close: "Prices from New York stopped arriving at 18 Nov 10:52 New York time, before
  the close at 18 Nov 16:00. The US figures in these tables are as of then, not closing levels." (2) The close is
  booked but equals such a quote. (3) Row by row: the stop is read as a silence of 45 minutes or more in the
  stored minute bars of USD/JPY (`silence`), and a row is named when its day ended after the silence began and
  its latest close was last written by a run of the server's daily history during the silence (`job_runs` gives
  the run's time and length, `prices_daily.updated_at` the time a row was written). This also holds once prices
  are arriving again, and for a row that already shows a new price while its one-day change is still measured
  from that close. With no silence on record the row check does nothing. The writer is told (rule 9) to say so at
  the start of "In brief" and never to present those figures as closing levels, and the note's page shows the
  warnings above its tables. Where the close was booked again from the real one, the writer is only told, in the
  pack's `notes`, that the minute feed had stopped and the closing levels were booked afterwards.
- **The second path** (`_shared/relay.ts`, `jobs/relay_deno.ts`, the workflow `feed-relay`). The source is one,
  but there are two roads to it, and on 18 Nov only the server's was stopped. Every minute the tick now records how
  far behind its own answers are (`snapshots` key `feed_own`). When they are ten minutes behind, or fewer than
  half of the instruments answer, it asks GitHub for the relay (`feed_relay_kick`, at most once in ten minutes).
  The relay pulls the same prices from GitHub's machines and, if its own answers are current, does the tick's
  work from there once a minute with the same code: quotes, minute bars, the table, the alerts, and the
  constituent jobs (`flow`, `mflow`, `stats`, `history`) at the minutes of the database's own timetable
  (`RELAY_CRON`, checked against `monitor_install_cron` by the logic checks). While its beat is fresh
  (`snapshots` key `relay`, 150 seconds) the server stands down: the tick stores nothing and only sends the
  notifications, and `daily` skips those four jobs, so there is one writer at a time; a print never replaces a
  newer one already stored. The relay hands back when the server has reported its own answers current three
  minutes in a row. Replayed on 18 Nov's times it takes over ten minutes into the stop. On screen the chip
  reads DATA ! and says "PRICES THROUGH THE SECOND PATH since …"; the prices are current, so there is no red bar.
  - *How it starts.* By the database, within a minute, if the GitHub token is stored (the repository secret
    `NOTE_DISPATCH_TOKEN`, the same one as for the Morning Note: see "The Morning Note on time"). Without the
    token only by GitHub's schedule, twice an hour, which this repository's runs have been starting hours late:
    a slow net, not a fix. By hand: Actions › feed-relay › Run workflow; `force_min` = 3 is a drill (the relay
    takes over for three minutes although nothing is wrong, then hands back), `dry` = true looks once and
    writes nothing.
  - *What it does not cover.* The source stopping for everyone: the relay then finds its own answers stopped
    too, writes nothing, gives up after ten minutes with a red run, and the "No new prices" bar stays. The
    quarter-hour and hourly bars of the 1W and 1M charts are not relayed; they fill in when the server's
    answers return. A relay still needed after five and a half hours asks for its next shift itself.
  - *Looking.* Actions › live-check with `only` = `relay`: the server's own reading, whether a relay is
    writing, its last lines, when the server last stood down, and what GitHub answered to the database's
    requests (204 = accepted; 401 = the token has expired).
- **Looking.** Actions › live-check with `only` = `market,source` prints each quote with the time it last
  printed, the last three booked closes beside it (a close equal to a stopped quote is marked), and the source's
  own daily closes and newest minute bar as GitHub's machines are given them. Actions › morning-note with
  `pack_only` = true builds the note's pack from the live data and prints its warnings; it asks no model and
  stores nothing.
- Spot-check the table against the exchange: Nikkei 225 close on JPX/Nikkei, S&P 500 on S&P DJI, USD/JPY on a bank page, UST 10Y on treasury.gov for the same date.
- Holidays: `sessions_cal` rows are `verified = false` until checked against each exchange's published calendar; the DATA chip says so.
  The table holds Tokyo's and New York's for 2026 and 2027 (checked on 7 Nov 2026 against JPX's and NYSE's pages), and no
  other market's. The page says when a closed market next opens from the session table and these rows, and marks the
  time "scheduled" for a market whose holidays are not here (README, "When a closed market opens").
- Early closes: `_shared/sessions.ts` keeps New York's 13:00 closes of 2026 to 2028 as NYSE's page gave them on 20 Nov
  2026 (the lines are quoted there). After one, `marketState` is CLOSED: the table's rows stop being live at 13:00 and
  the minute job reads New York's instruments for 45 minutes more, as after any close. The daily history's own
  half-day rule (`feedhealth.ts`, `nyseHalfDay`) is older and separate; the paper portfolio's P-2 moves the dates into
  `sessions_cal.early_close`.

## Notes

- Yahoo's chart and spark endpoints are unofficial. The code keeps nulls as gaps, never fills them, and rotates hosts on failure. If Yahoo breaks, `source_status.yahoo` records the error and the page shows stale stamps rather than wrong numbers.
- TOPIX has no Yahoo ticker. `1306.T` is the live proxy (also for the stock page's "against TOPIX"); the official JPX daily index close is a planned addition.
- `fn_table_anchors()` computes the 1D/1W/1M/3M/12M/36M anchors in SQL; the table is rebuilt once per minute, not per visitor.
- Since C1-FIX (11 Dec 2026) `index_stats`' `sectors` count a company with two share classes in a list (GOOG and GOOGL, `_shared/rules/company.ts` R1) once, in its sector and in the list's total, at the larger of its classes' caps: in a sector's `weight` (NDX's shares of the caps in Nasdaq's list, over the caps with the other classes taken out), its `mcapShare` (Yahoo's caps) and the weights of its moves (`pct1d` to `pct12m`, each company with the move of the line MOVERS shows for it); Nikkei's published weights are each line's own and are added as before. `n`, `above200`, the turnover and the flows are each line's, as before. The rows the answer sends are as before (each line's `weight` and `mcap` as stored), with no new field and no migration; a list with no company of two lines gets the answer it got before, byte for byte; a page of before shows the new figures under its own words.
- Since FAIL-1 (22 Dec 2026) the `api` answers that hid a failure say it (the server review's SW1-1 to SW1-5, SW1-7 and SW1-8; its SW1-6, a 決算短信 not read at a Tokyo name's first read, is left as it was), each in a shape a page of before still draws as it drew it. `stock`: a read of Yahoo Finance's daily bars that fails is named in `unread`, after DB-R2a's parts, as `history` (the name's own: its big moves, PERFORMANCE and the figures worked out from them; until then such a page was answered as one with no history, BIG MOVES "No big moves" and PERFORMANCE empty) or `bench` (a benchmark's: its row in PERFORMANCE and its beta), and a read of Yahoo's key statistics that fails, for a name outside Japan, as `interest` (its short interest; until then "No short data", or beside a FINRA share that share alone, as if Yahoo had none); never where Yahoo says it holds none for the symbol (a 404, "No data found", delisted or no result: `_shared/fault.ts` noSuchChart, the series route's test of an unknown symbol), a name with no history or no key statistics, as before. The page says "Big moves not read" in BIG MOVES, a line under PERFORMANCE, and "Short data not read" in SHORT INTEREST and "not read" on KEY DATA's Short interest (beside a FINRA share, a line under it), each in DB-R2a's words with Yahoo Finance named ("The price history could not be read from Yahoo Finance; it is read again at the page's next update.", `web/src/lib/stock.ts` YAHOO_NOT_READ_TIP). While the benchmark's history cannot be read no big move is put on the queue of reasons (`move_causes`), since a move's question keeps the benchmark's change it was queued with (until then "not available" for good, `jobs/move_causes.ts`): it is queued at the page's next update with the benchmark read, and shown meanwhile as being looked up, as before. Where the read of the stored reasons fails each move's reason is `unread` and nothing is queued, "off" (reasons not looked up on this server) only where the store is not there (no table, or one from before its columns: PGRST205, 42P01, 42703, PGRST204), where until then any failed read was "off", a found reason too; the page says "The reason could not be read from the Monitor's database; it is read again at the page's next update." `search`: a failed read of Yahoo's search that leaves no name, none of the Monitor's own found either, answers 502 "Yahoo Finance could not be read" (until then 200 {rows: []}, which the page read as no such name, so that ADD put the text typed on the watchlist as a symbol: the row of nothing NET-5 removed); with a name of its own found it answers 200 with those, as before. `watch_list`: a failed read of Yahoo's quotes marks each row it leaves without figures `unread` (`watchRowFromQuote` in `_shared/watchrow.ts`; until then such a row was answered as a symbol Yahoo does not know, its last figures replaced by dashes as if fresh), and WATCHLIST shows "not read" for its last, "Its quote could not be read from Yahoo Finance; …" in its tooltip. EDINET DB is not asked where the day's count of its requests cannot be read (or is not a number) or the new count cannot be stored (`spend` in `_shared/edinet.ts`): until then a failed read counted from 0 and stored that over the day's count, so that one failed read let the server spend its share again, past the provider's hundred (85 used: 4 after one page, measured in sim/logic.test.ts [FAIL1]), and a store that failed let the request go uncounted; FINANCIALS then says "EDINET DB could not be read", Yahoo standing in as for any failure of EDINET DB, and the log "the day's count of EDINET DB requests could not be read or stored", never the database's message. Since its review the 決算短信 and the single quarters, each read apart from the annual statements, do the same where the day's count could not be read or the day's share is used up at their request (until then their failure was passed over and the statements stored without them, for six hours as whole, saying nothing; the share's on main too); the day's share is 90 where `EDINETDB_DAILY_BUDGET` is not a number of 0 or more (until then such a value turned the guard off, and an empty one stopped every request); and an address is taken out of the log up to the next space, whatever it holds (`noAddress` in `_shared/fault.ts`: a ")" in a search's words, which the address keeps as it is, ended it there, and the rest of the address went to the log). No migration. `sim/logic.test.ts` [FAIL1] asks each in a stand-in world, and `web/e2e/failed-titles.cjs` draws the stock page's and WATCHLIST's words on a computer and on a phone.
- Since CACHE-1 (21 Dec 2026) the hover card keeps a failed read of Yahoo's statements an hour, as the stock page keeps its own (`finFor` in `_shared/stock.ts`), not a week. The card's answer from Yahoo sits in `asset_cache` under `stmt:SYMBOL` (`statementsFor` in `_shared/assets.ts`): a week where Yahoo answered, with statements or with none for the name (asking again would bring the same answer; the stock page keeps "Yahoo Finance has no statements for this name" a week too for a name with no fuller source, and a day for a Tokyo name, whose EDINET DB it asks again and the card never asks), and an hour where Yahoo could not be read, the row's `source` being null. Until then the row was kept a week whatever it held, so one failed read of Yahoo left a name's card saying "statements unavailable: Yahoo Finance could not be read" for up to seven days where its stock page held no statements for it (the card shows the stock page's statements first, whenever that page holds some: a name whose stock page was not opened in that week, or whose own read failed or found none, kept the failure). Within the hour the failure is answered from the store, so Yahoo is not asked each time the card opens; a read that fails again is stored again, and tried an hour later. The row holds no life of its own: rows stored before are read by what they hold, and a failure among them, in ERR-1's words or in the failure's own words of before (which could carry the statements' address), is asked again at its next read. No migration, and the answer's shape is as before. `sim/logic.test.ts` [CACHE] asks the card in a stand-in world with its row as each case finds it: a failure an hour old with Yahoo answering again, the stock page's own failure beside it, and one stored before ERR-1 in its own words (on main 2fc4865 both failures were answered), a failure an hour old with Yahoo still not read (asked once, and stored again), one of 59 minutes, statements and none for the name within their week, and statements after it.
- Since ERR-1 (21 Dec 2026) an `api` route that fails for a reason other than its database's answers fixed words, never the failure's own message (until then its message, whose words could carry the request's address and, for Yahoo's quote, its crumb), but `mail_test`, which answers the manager the mail server's own words, as before: the routes whose read of Yahoo Finance fails answer 502 "Yahoo Finance could not be read" (`_shared/fault.ts` SOURCE_UNREAD, SourceFailure): `asset`, `search`, `series` and `stock`; `search` since FAIL-1 (above), and only where it finds no name of the Monitor's own; a symbol Yahoo does not know answers 404 "no quote for <symbol>" (`asset`, and `stock` where the Monitor's own list of instruments was read: with that read failing `stock` answers the database's failure, as a yield read from an official curve has no quote; until then 500, with the same words), and no symbol 400 "symbol required"; any other fault answers 500 "the Monitor's server met an error of its own and could not answer" (`_shared/pf/words.ts` SERVER_FAULT, the paper book's words since P22-F2b). The words of a failed read of Yahoo Finance, EDINET DB or the push service go to the function's log with any address and crumb taken out (`noAddress`), the stock page's other reads' too; a fault of the server's own logs its route, its kind and where in the code it arose, never its message, which can hold a request's body or an account (`faultLogged`: the api's own file writes no log line, RT-10). `push_test` answers 502 "The push service could not be reached; try again in a minute" where the push service did not answer, and 500 with the server's words for a fault of the server's key or of the device's stored keys. FINANCIALS' note (`finNote`) and the hover card's statements note say "statements unavailable: Yahoo Finance could not be read" and "EDINET DB could not be read" ("no EDINET DB key is set" and "today's EDINET DB allowance is used up" as before), and `health` keeps the jobs' own words (`tick`, `daily`, `sources[].lastError`) with any address and crumb taken out. Notes stored before the deploy keep their words until they are read again: within an hour where Yahoo's statements failed, within a day where EDINET DB's failed and Yahoo's stood in, and within 7 days for the hover card's (since CACHE-1's deploy, at their next read: above). `sim/logic.test.ts` [ERR] measures each answer in a stand-in world, and `sim/readme.test.ts` [ERR] asks every route with every request to Yahoo but its cookie's and its crumb's getting no answer.
- Since DB-W1 (20 Dec 2026) the write each of these `api` routes is asked for, where it fails, is answered 500 with the fixed words "the Monitor's database could not be written to" (`_shared/paging.ts` DB_UNWRITTEN, `dbWrite`), never with the database's own message: `watch_set` (a name added or removed), `push_sub` (the device's row), `push_unsub` (the device's row deleted), `signup_start` (the code's row), `signup_finish` and `signup` (the new account), `login` (the manager's first sign-in), `change_password` (the new password) and `admin_set` (the manager's change to an account). Their other writes stay best effort, as before: one that fails is not answered (the record of a sign-in attempt, an account's last sign-in and count, the `users` row, a sign-up's code voided after its email could not be sent, the welcome email's mark on the account (its failure is logged), and `admin_set`'s removal of a switched-off account's notifications). Until then each but `push_unsub` (which answered the words of a read, "the Monitor's database could not be read") answered the database's own message, which the account forms and the Notifications panel showed as it was; the watchlist star's line at the foot, which puts fixed words in place of a server error's own (a 5xx's, but the database's fixed words), said "The Monitor's server answered with an error." The page's copy of the words is `web/src/lib/api.ts` DB_UNWRITTEN, and the star's line now keeps them ("Not saved: … The Monitor's database could not be written to."). A stock's or an instrument's NEWS whose headlines or alerts could not be read says which ("Not everything could be read: the headlines."), and an instrument's calendar that could not be read says "the Monitor's database could not be read", until then each with the database's own words. `report_put` still answers its one caller, the research desk, behind its secret, with the database's own message. `sim/logic.test.ts` [DBR] makes each of these writes fail where it writes, and each of these reads fail, and holds the answers to these words.
- Since DB-R2a (14 Dec 2026) `action=stock` names in `unread` each part of its answer whose read of the database failed, in this order: `lists` (its sector, industry and memberships), `short` (its short data, where Yahoo's short interest does not give it), `limits` (a Tokyo name's daily limits, where it is on a list that has them or its lists were not read; never on a database from before the chip's columns) and `size` (the exchange rate its size is measured with: no big moves, as before). It is sent only where there is one; the page says each part was not read instead of drawing it as empty (`web/src/lib/stock.ts` Unread). The answer is 200, as before (`_shared/stock.ts` Unread, `limitsUnread`; `_shared/assets.ts` limitFactsRead, tseHolidaysRead; sim/logic.test.ts [DBR] "DB-R2a").
- Since DB-R1 (11 Dec 2026) the `api` routes whose reads of the database (and, until DB-W1, `push_unsub`'s delete), where one failed, were answered as if the database had no rows (an empty list, an empty answer, a count or a figure of none, no such account), or with the database's own message, answer 500 with the fixed words "the Monitor's database could not be read": `health`, `table`, `series`, `curves`, `curve`, `notes`, `note`, `reports`, `report`, `alerts`, `policy_history`, `policy`, `instruments`, `index_stats`, `breadth_history`, `jp_shorts`, `calendar`, `news`, `earnings`, `asset`, `watch_syms`, `watch_list`, `watch_feed`, `watch_set`, `push_state`, `push_sub`, `push_test`, `login`, `signup`, `signup_start`, `signup_verify`, `signup_finish`, `admin_users` and `admin_set`, and the account check of every signed-in route (until then a 401, which signs the page out). While the database cannot be read, the sign-in form shows these words, not "Wrong email or password" (until then a sign-in whose account could not be read was told its password was wrong). The page keeps what it shows and its kept copy, as for any answer that fails; a read that succeeds with no rows still answers empty (told apart by the read's error, not by its row count), and `selectCols` (`_shared/paging.ts`) falls back to fewer columns only where the database says a column is missing (42703, or PostgREST's PGRST204). The other routes are read apart, each as on main: `auth_info`, `push_key` and `mail_test` (they read nothing of the database), `report_put` (it only writes, behind its secret), `push_unsub` (it only deletes: since DB-W1 a delete that fails answers the fixed words of a write, above), `me` (the account check alone, as above), `change_password` (its count of failed attempts is best effort, as at every sign-in, and then it writes), `search` (its read of the Monitor's own names is best effort beside Yahoo's, none where it fails), `stock` (an error in its place would lose the true fresh Yahoo price, performance and chart that main shows at a first open, and an open page's five-minute refresh, so a part whose read fails is left out, as on main; until DB-R2 gives each part an honest answer such a part reads as nothing: SECTOR and INDICES empty, SHORT "No short data", the turnover by the calendar, the Tokyo limit chip lost, NEWS and ALERTS empty, NEWS saying which of the two was not read, since DB-W1 in the page's words and until then in the database's own) and the paper portfolio's routes, `PF_ACTIONS` (`_shared/pf/route.ts`; their own fixed words, "the Monitor's server met an error of its own and could not answer"). `sim/readme.test.ts` [DBR] asks every route of the function, `PF_ACTIONS` included, in a world where every read of the database fails, and holds these two lists to the answers. Some parts of the routes above are still read apart, each as before: the company names on a headline's chips (its symbol where they cannot be read), an index's member count, the limit chip (none where its rows cannot be read), and every part of an instrument's own page (`_shared/pagefeed.ts`), the read of whether a symbol is a Monitor instrument included. In a minute where a read the market table is built from fails (its instruments, quotes, anchors, statistics, futures' records or holiday rows), `tick` stores no table: the page keeps the last one, with its own as-of time. Where only the read of the closes before some rows' last booked close fails (rows whose previous close the anchors give as that close itself), the table is built and stored, and each of those rows has its last session unknown (the page draws no last-session line for it); one whose quote is not newer than that close also has its 1D and its 1D in σ unknown (the page shows a dash, and no alert is raised from it), while one whose quote is newer keeps its 1D from that quote, its 1D in σ and its alerts, as when the read answers; the answer counts every such row (`unread`), and so do the minute's note and the relay's line ("earlier close not read for 3 of the table's rows").

## Added 2026-11-07 evening

- Chart frequencies: `tick` now stores one-minute bars (`bars_intraday`, three-day retention) from per-symbol chart calls (a few in parallel, spark as fallback); `daily?job=hourly` keeps `bars_hourly` (three months fetched, sixty days kept) for the 1W and 1M charts; 3M and longer use daily closes. `api?action=series` returns extra history behind each window so the page can pan; 5Y and 10Y (a stock's page, since 20 Nov 2026) return up to ten years and the σ window's history, without a second window (`historyDays` in `_shared/assets.ts`).
- Alerts: `alerts` table and `api?action=alerts`. Indices beyond ±3% are recorded by the tick every minute. Single stocks beyond their line at any point of the session (`_shared/moves.ts`; the figure is the session's largest move). The line is ±5% for a large company (1tn yen and above, or 10bn US dollars and above, from the market value the flow job last stored) and ±7% for the rest and for a company whose size is not known (`stockLine`; 7% for all until 19 Nov 2026): every fifth minute the tick reads one-minute bars (spark, one request per 20 names) for Nikkei 225 and S&P 500 members and every stock on a watchlist, while the market is open and until the delayed closing prices are in; the flow job (`daily?job=flow&idx=…`) raises the same alert from the day range of its quotes for the other companies of TOPIX, Nasdaq-100, KOSPI 200, Hang Seng and SSE 180 worth USD 5bn or more. In the minutes after a market closes the official closing price of each covered name is measured as well (`closeMove`): a closing auction prints after the last one-minute bar. One row per symbol, session date and kind, written only when the figure changes. `daily?job=constituents` refreshes the S&P 500 (Wikipedia) and Nikkei 225 (Nikkei CSV) lists into `constituents`.
- TWSE's listed companies (IDX-4a-2, `20261208000001_idx_twse.sql`): the constituents job (`monitor-constituents`, `40 0 * * *`) reads the list `TWSE` with the others, robots.txt first; `monitor-flow-twse` (`11,31,51 1-5 * * 1-5`, `job=flow&idx=TWSE`) pulls its quotes on weekdays while Taipei trades, and `monitor-sectors-twse` (`10 1 * * *`, `job=sectors&idx=TWSE&limit=400`) names its sectors and English names after the shared `monitor-sectors` (`55 0 * * *`), which leaves its rows out. The installer (`monitor_install_cron`) sets 47 schedules. TWSE's statistics and money flow run on GitHub with TOPIX's (`stats-topix`). No screen shows the list to everyone yet (IDX-10); since IDX-4b TAIEX's EQUITIES page shows it to the preview account.
- Each index member's σ (IDX-2σa, `20261210000001_member_sigma.sql`): `constituent_stats` gains eight columns, nullable and with no default, under the names `fn_table_stats` gives the market table's: `sd63`, `n63`, `from63` and `to63`, the σ of the daily changes in per cent over the 63 sessions that end at the row's booked close `d`, the changes counted in it and its first and last close (`from63` none where the job holds fewer than 64 closes); and `sd63x`, `n63x`, `from63x` and `to63x`, the same for the 63 that end at the close before `d`. The statistics job (`computeIndexStats`, which `jobs/stats_deno.ts` runs for TOPIX and TWSE's list on GitHub) works them out from the daily closes it already pulls, with `_shared/sigma.ts` `memberSigma` (`sigmaStats` on a price), a Taipei name's closes dated by its Taipei session as it books them, and makes no request more; a window of fewer than 60 changes is stored all the same, and `usableSd` takes no σ from it. The flow job's writes leave them as they are. `index_stats` sends the eight on each member row (MOVERS' rows too) under the same names, so a row is a `StatX` for `tableLastSession` and `usableSd(sd63, n63)` reads it as it stands; no screen reads them yet. On a database from before the file the job writes every other column, and its detail says so in words before the 429 count (", σ not stored: the database has no σ columns"); the route answers without the eight. A server from before writes and reads none of them: a row it books then keeps a σ worked out for an earlier close, whose `to63` is not the row's `d`.
- WATCHLIST rows (19 Nov 2026): `api?action=watch_list` reads a market instrument from the market table as MARKETS
  shows it (`_shared/watchrow.ts`). A yield's per-cent fields are null and its changes go out as the change of its
  level (`chg1d` … `chg12m`, and `vs200chg` from the 200-day average, in points; the page prints them in bp); a price
  keeps its per-cent fields and gets the level changes too. Every row carries `asOfKind` (`close`: a booked close, sent
  as its session's date; `print`: a quote, sent with its time; `published`: an official curve's yield, sent as its
  date) and `source` (Yahoo Finance, or the yield's publisher: US Treasury, Japan MOF, Bundesbank, Bank of England, ECB,
  Bank of Canada). A page older than this ignores the new fields and shows a yield's changes as dashes; a newer page
  given an older answer does the same, and reads the as-of from its form. A name that is neither a market-table
  instrument nor an index member is read from a plain quote (`watchRowFromQuote`): its 1D only. A Treasury yield index
  among them (the Cboe's ^IRX, ^FVX, ^TNX, ^TYX, or an index Yahoo names as a Treasury yield or bill; ^IRX, the 13-week
  bill, is the one the table lacks) is sent as a yield: `isYield`, no per-cent change, `chg1d` = last − previous
  close in points. A page older than the yield rows shows its 1D as a dash.
  Since 20 Nov 2026 a market instrument's row also carries `decimals` (the instruments table's own), so the watchlist
  writes its level as every other screen does (USD/JPY 158.400, not 158.21: the designer's D-05). A stock's row and a
  plain quote's carry none: the page writes a stock with two decimals under 1,000 and none from 1,000, a yield with
  three, as before. A page older than this ignores the field.
- EQUITIES while a market is open (19 Nov 2026): the flow job keeps each constituent's quote price, its previous close and the time it printed (`constituent_stats.q_price`, `q_prev`, `q_time`). `api?action=index_stats` reads a row at its quote when the quote is from a later session than the row's booked close (`_shared/intraday.ts`), for the whole list or not at all: at least half the names must have such a quote. The 1D figures (movers, breadth, sectors, heat map) are then today's moves so far, at most ten to twenty minutes old, and the answer carries `live: { asOf, n }`; changes over longer periods stay measured to the last close, and the page says so.
- A list's count and date in `index_stats` (30 Nov 2026, IDX-1a-1): the answer carries a new field, `members: { n,
  asOf }`, the number of rows `constituents` keeps for the list and the newest `as_of` among them (`_shared/members.ts`:
  a count with no rows sent and one date), or null where the list has no rows or either read fails. The constituents
  job writes a list's rows, then deletes the names that left it; on a day the list's read or write fails, the rows
  from before stay (a write that stops part way leaves the rows it wrote beside them). So `n` counts the rows held,
  which need not be today's list, and `asOf` is the newest date among them. A page of before reads no such field. The
  list jobs' detail lines end with Yahoo's 429s in the run, bar a run that stands down while the relay writes prices,
  which asks Yahoo nothing (README, "Yahoo's 429s in the list jobs' lines"), and a flow
  run whose alert scan fails is noted ", alerts failed" without the error's own message, since `stats-topix` prints
  that line in GitHub's public log.
- Closing levels are held until the next session's first print: the quote is used only while its exchange-local date is newer than the last booked close.
- WATCHLIST's index members while their market trades (24 Nov 2026; PM A's finding 1.3a): until then
  `api?action=watch_list` sent a member's row of `constituent_stats` at its booked close at every hour, while
  `index_stats` read the same row at its quote. Each member's row is now read by the same rule (`freshQuote` in
  `_shared/intraday.ts`), row by row: a watchlist is not ranked, so the half-the-list rule does not apply
  (`watchRowFromStat` in `_shared/watchrow.ts`). While its quote printed on a later session than its booked close it is
  at that quote: `last` is `q_price`, `pct1d` is measured against `q_prev`, `vs50`, `vs200` and `pos52` are at that
  price, and `asOfKind` is `print` with `q_time` as `asOf`; its longer periods stay measured to the last close.
  Otherwise it is at its close, as before. A name in two lists (the Nikkei 225 and TOPIX, the S&P 500 and the
  Nasdaq-100) takes its figures from the row with the newest close, then the newest quote, and its name and sector from
  the first of its lists in a fixed order (`NAME_ORDER`, that of `INDEX_IDS`: the S&P 500, the Nikkei 225, the
  Nasdaq-100, TOPIX, …), so that they do not change with whichever list's quotes were read last (`newestStats`; the
  route took the first row the database returned, ordered by symbol alone, until W-1's check; since TIE-1, 9 Dec 2026,
  it reads them by symbol and then list, a unique order, so where a page of 1,000 ends between a name's two rows each
  still comes back once; a watchlist's rows, 400 at most, are one page, so it reads the rows it read before, and only
  where a name's two rows hold the same close date and the same quote time, or none, are its figures now those of the
  row whose list comes first in alphabetical order (NDX's, NK225's), where they were whichever row the database
  returned first). A database without the
  quote's columns is read at the closes, as `index_stats` is; a page of any age reads such a row as it reads any print.
