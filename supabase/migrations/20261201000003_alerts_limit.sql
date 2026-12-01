-- A stock alert at Tokyo's daily price limit (the owner's request of 24 Nov 2026; slice L-5 of C/limit-chip-plan.md; PM
-- A's spec §4: no new alert kind, the stock alert says the limit, one more notification per side). The scans keep, with a
-- Tokyo stock's alert, the side and the price of the limit its session's extreme reached (_shared/alertlimit.ts); the
-- push offers such an alert once more per side and marks it. Every column may be null, and a server from before names
-- none of them: it reads, writes and pushes as before.
alter table alerts add column if not exists lim        text;               -- 'up' or 'down': the daily limit the session's extreme reached
alter table alerts add column if not exists lim_price  double precision;   -- that limit's price, in yen
alter table alerts add column if not exists pushed_lim text;               -- the sides already offered to devices at a limit ('down', 'up', 'down,up')
alter table alerts drop constraint if exists alerts_lim_check;
alter table alerts add constraint alerts_lim_check check (lim is null or (lim in ('up','down') and kind = 'stock' and lim_price is not null and lim_price > 0));
