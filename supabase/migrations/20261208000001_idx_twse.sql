-- TWSE's listed companies read daily and priced, on no screen yet (IDX-4a-2, 8 Dec 2026; C/idx-workorder.md §3.4).
-- The list `TWSE` (TWSE Open Data's t187ap03_L, a STAND-IN for TAIEX's members) joins the lists `constituents` may hold;
-- its quotes are pulled on weekdays while Taipei trades, and its sectors and English names have a run of their own after
-- the shared one. Additive, and applies twice: the check is dropped if it exists and added again with one more id, each
-- schedule is set by name (cron.schedule replaces a job of the same name), and the installer is the newest definition
-- (20261118000002_note_on_time.sql) with the two new lines, so re-running it keeps them: 45 schedules then, 47 now.
-- The server of before on this database: `job=flow&idx=TWSE` answers "TWSE: no statistics yet" and `job=sectors&idx=TWSE`
-- finds no rows ("all constituents have a sector and an English name"), and no screen of before asks for `TWSE`.

alter table constituents drop constraint if exists constituents_idx_check;
alter table constituents add constraint constituents_idx_check check (idx in ('SP500','NK225','NDX','TOPIX','KOSPI200','HSI','SSE180','TWSE'));

-- The schedule installer with the two new jobs, so that re-running it keeps them.
create or replace function monitor_install_cron(p_cron_secret text, p_functions_url text) returns text
language plpgsql security definer set search_path = public as $$
declare j record; n int := 0;
begin
  for j in select id, name from vault.secrets where name in ('cron_secret', 'functions_url') loop
    perform vault.update_secret(j.id, case when j.name = 'cron_secret' then p_cron_secret else p_functions_url end);
  end loop;
  if not exists (select 1 from vault.secrets where name = 'cron_secret')   then perform vault.create_secret(p_cron_secret, 'cron_secret'); end if;
  if not exists (select 1 from vault.secrets where name = 'functions_url') then perform vault.create_secret(p_functions_url, 'functions_url'); end if;
  for j in select jobname from cron.job where jobname like 'monitor-%' loop perform cron.unschedule(j.jobname); end loop;
  perform cron.schedule('monitor-tick',           '* * * * *',     $c$select monitor_call('tick')$c$);
  perform cron.schedule('monitor-q15',            '*/15 * * * *',  $c$select monitor_call('daily', 'job=q15')$c$);
  perform cron.schedule('monitor-hourly',         '5 * * * *',     $c$select monitor_call('daily', 'job=hourly')$c$);
  perform cron.schedule('monitor-news',           '*/10 * * * *',  $c$select monitor_call('daily', 'job=news')$c$);
  perform cron.schedule('monitor-history-asia',   '5 7 * * 1-5',   $c$select monitor_call('daily', 'job=history')$c$);
  perform cron.schedule('monitor-history-europe', '5 17 * * 1-5',  $c$select monitor_call('daily', 'job=history')$c$);
  perform cron.schedule('monitor-history-us',     '35 22 * * 1-5', $c$select monitor_call('daily', 'job=history')$c$);
  perform cron.schedule('monitor-stats-nk225',    '15 7 * * 1-5',  $c$select monitor_call('daily', 'job=stats&idx=NK225')$c$);
  perform cron.schedule('monitor-stats-kospi200', '0 7 * * 1-5',   $c$select monitor_call('daily', 'job=stats&idx=KOSPI200')$c$);
  perform cron.schedule('monitor-stats-sse180',   '25 7 * * 1-5',  $c$select monitor_call('daily', 'job=stats&idx=SSE180')$c$);
  perform cron.schedule('monitor-stats-hsi',      '25 8 * * 1-5',  $c$select monitor_call('daily', 'job=stats&idx=HSI')$c$);
  perform cron.schedule('monitor-stats-sp500',    '45 22 * * 1-5', $c$select monitor_call('daily', 'job=stats&idx=SP500')$c$);
  perform cron.schedule('monitor-stats-ndx',      '55 22 * * 1-5', $c$select monitor_call('daily', 'job=stats&idx=NDX')$c$);
  perform cron.schedule('monitor-flow-nk225',     '*/10 0-6 * * 1-5',   $c$select monitor_call('daily', 'job=flow&idx=NK225')$c$);
  perform cron.schedule('monitor-flow-topix',     '3,23,43 0-6 * * 1-5', $c$select monitor_call('daily', 'job=flow&idx=TOPIX')$c$);
  perform cron.schedule('monitor-flow-kospi200',  '7,27,47 0-6 * * 1-5', $c$select monitor_call('daily', 'job=flow&idx=KOSPI200')$c$);
  perform cron.schedule('monitor-flow-sse180',    '9,29,49 1-7 * * 1-5', $c$select monitor_call('daily', 'job=flow&idx=SSE180')$c$);
  perform cron.schedule('monitor-flow-hsi',       '4,24,44 1-8 * * 1-5', $c$select monitor_call('daily', 'job=flow&idx=HSI')$c$);
  perform cron.schedule('monitor-flow-sp500',     '*/10 14-21 * * 1-5', $c$select monitor_call('daily', 'job=flow&idx=SP500')$c$);
  perform cron.schedule('monitor-flow-ndx',       '5,15,25,35,45,55 14-21 * * 1-5', $c$select monitor_call('daily', 'job=flow&idx=NDX')$c$);
  perform cron.schedule('monitor-mflow-nk225',    '35 2,4,6 * * 1-5',   $c$select monitor_call('daily', 'job=mflow&idx=NK225')$c$);
  perform cron.schedule('monitor-mflow-kospi200', '50 2,4,6 * * 1-5',   $c$select monitor_call('daily', 'job=mflow&idx=KOSPI200')$c$);
  perform cron.schedule('monitor-mflow-sse180',   '12 3,5,7 * * 1-5',   $c$select monitor_call('daily', 'job=mflow&idx=SSE180')$c$);
  perform cron.schedule('monitor-mflow-hsi',      '18 4,6,8 * * 1-5',   $c$select monitor_call('daily', 'job=mflow&idx=HSI')$c$);
  perform cron.schedule('monitor-mflow-sp500',    '40 16,18,21 * * 1-5', $c$select monitor_call('daily', 'job=mflow&idx=SP500')$c$);
  perform cron.schedule('monitor-mflow-ndx',      '48 16,18,21 * * 1-5', $c$select monitor_call('daily', 'job=mflow&idx=NDX')$c$);
  perform cron.schedule('monitor-shorts',         '30 2 * * 2-6',  $c$select monitor_call('daily', 'job=shorts')$c$);
  perform cron.schedule('monitor-jpx-positions',  '30 1,9 * * 1-5', $c$select monitor_call('daily', 'job=jpx&part=positions')$c$);
  perform cron.schedule('monitor-jpx-ratio',      '40 8,10 * * 1-5', $c$select monitor_call('daily', 'job=jpx&part=ratio')$c$);
  perform cron.schedule('monitor-jpx-margin',     '15 9 * * 2-4',  $c$select monitor_call('daily', 'job=jpx&part=margin')$c$);
  perform cron.schedule('monitor-curves-jp',      '30 8 * * 1-5',  $c$select monitor_call('daily', 'job=curves&country=JP')$c$);
  perform cron.schedule('monitor-curves-de',      '40 17 * * 1-5', $c$select monitor_call('daily', 'job=curves&country=DE')$c$);
  perform cron.schedule('monitor-curves-ea',      '42 17 * * 1-5', $c$select monitor_call('daily', 'job=curves&country=EA')$c$);
  perform cron.schedule('monitor-curves-eb',      '44 17 * * 1-5', $c$select monitor_call('daily', 'job=curves&country=EB')$c$);
  perform cron.schedule('monitor-curves-gb',      '46 17 * * 1-5', $c$select monitor_call('daily', 'job=curves&country=GB')$c$);
  perform cron.schedule('monitor-curves-us',      '30 23 * * 1-5', $c$select monitor_call('daily', 'job=curves&country=US')$c$);
  perform cron.schedule('monitor-curves-ca',      '35 23 * * 1-5', $c$select monitor_call('daily', 'job=curves&country=CA')$c$);
  perform cron.schedule('monitor-policy',         '10 18 * * 1-5', $c$select monitor_call('daily', 'job=policy')$c$);
  perform cron.schedule('monitor-constituents',   '40 0 * * *',    $c$select monitor_call('daily', 'job=constituents')$c$);
  perform cron.schedule('monitor-sectors',        '55 0 * * *',    $c$select monitor_call('daily', 'job=sectors&limit=400')$c$);
  perform cron.schedule('monitor-calendar',       '15 * * * *',    $c$select monitor_call('daily', 'job=calendar')$c$);
  perform cron.schedule('monitor-prune',          '50 19 * * *',   $c$select monitor_call('daily', 'job=prune')$c$);
  -- 18 Nov 2026: one more quote pull after the Tokyo and Seoul closes (the feed is twenty minutes behind, so the
  -- last pull of the session never saw the closing auction), and the Morning Note asked for on time
  perform cron.schedule('monitor-flow-topix-close',    '3 7 * * 1-5',  $c$select monitor_call('daily', 'job=flow&idx=TOPIX')$c$);
  perform cron.schedule('monitor-flow-kospi200-close', '7 7 * * 1-5',  $c$select monitor_call('daily', 'job=flow&idx=KOSPI200')$c$);
  perform cron.schedule('monitor-morning-note',        '15 22 * * *',  $c$select monitor_dispatch('morning-note.yml', '{"if_missing":"true"}'::jsonb)$c$);
  -- 8 Dec 2026 (IDX-4a-2): TWSE's listed companies, priced while Taipei trades (01:00-05:30 UTC, twenty minutes behind,
  -- so the 05:51 run sees the close), and their sectors and English names after the shared run of 00:55
  perform cron.schedule('monitor-flow-twse',           '11,31,51 1-5 * * 1-5', $c$select monitor_call('daily', 'job=flow&idx=TWSE')$c$);
  perform cron.schedule('monitor-sectors-twse',        '10 1 * * *',   $c$select monitor_call('daily', 'job=sectors&idx=TWSE&limit=400')$c$);
  select count(*) into n from cron.job where jobname like 'monitor-%';
  return n || ' schedules installed';
end $$;

-- The two new jobs now, without waiting for the installer to be run again (it needs the cron secret; these do not).
select cron.schedule('monitor-flow-twse',           '11,31,51 1-5 * * 1-5', $c$select monitor_call('daily', 'job=flow&idx=TWSE')$c$);
select cron.schedule('monitor-sectors-twse',        '10 1 * * *',   $c$select monitor_call('daily', 'job=sectors&idx=TWSE&limit=400')$c$);
