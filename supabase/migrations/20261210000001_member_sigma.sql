-- Each index member's σ (IDX-2σa, 10 Dec 2026: slice 8 of the index pages' work order, the σ part of IDX-2). The
-- statistics job (_shared/istats.ts computeIndexStats; jobs/stats_deno.ts for TOPIX and TWSE's list) works out, from the
-- daily closes it already pulls, the σ of each member's daily changes in per cent by the market table's rule
-- (_shared/sigma.ts sigmaStats, which fn_table_stats mirrors), and keeps it under fn_table_stats' own names: the 63
-- changes that end at the booked close d, and the 63 that end at the close before it. Every column may be null: nothing
-- is known until the job writes it. A server from before writes and reads none of them; on a database from before this
-- file the job writes every other column. Adds columns only; applies twice.
alter table constituent_stats add column if not exists sd63    double precision;   -- σ of the daily changes (%) of the 63 sessions ending at d (sample deviation)
alter table constituent_stats add column if not exists n63     integer;            -- the changes counted in it (fewer than 60: no σ to measure with, sigma.ts usableSd)
alter table constituent_stats add column if not exists from63  date;               -- the window's first close (none where the job holds fewer than 64 closes)
alter table constituent_stats add column if not exists to63    date;               -- its last close: d when the job wrote it
alter table constituent_stats add column if not exists sd63x   double precision;   -- the same for the 63 sessions ending at the close before d
alter table constituent_stats add column if not exists n63x    integer;
alter table constituent_stats add column if not exists from63x date;
alter table constituent_stats add column if not exists to63x   date;               -- the close before d when the job wrote it
