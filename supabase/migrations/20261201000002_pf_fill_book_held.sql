-- The fills' booking held from every role of the API (the engine-hold slice, written 1 Dec 2026). The fills' file
-- (20261201000001_pf_fill_log.sql, applied on 1 Dec 2026 by deploy-server run 46543552484) gave the server's role
-- EXECUTE on pf_fill_book, which books only where the table pf_engine_beat holds a fresh claim of the run it is handed.
-- That table was to come with the engine's file, the first file of this version (20261201000002_pf_engine.sql), which
-- stopped at the same deploy on its own guard (an API role may read pg_net's queue, where the run's token would wait),
-- was never applied, and is held out of the repository: the engine returns as a slice of its own, with PM A's ruling
-- A12 (a1), in a file after this one. So pf_engine_beat names no table of public, and pf_fill_book, whose search path
-- is "public, pg_temp", reads it from the caller's temporary tables: a session of the server's role that runs its own
-- SQL, makes a temporary pf_engine_beat holding its run's hash and sets the book's account, books fills and their
-- events into that book (measured on a database built as the hosted one and in sim/sql/pf-fills.test.cjs: 1 fill and
-- 1 "partly filled" event). The fills' file's head says that until the engine's file is applied pf_fill_book books
-- nothing; that sentence of an applied file was wrong, and this file makes it so.
--
-- WHAT THIS FILE DOES. It takes EXECUTE on pf_fill_book from the server's role (anon, authenticated and PUBLIC never
-- had it), as the function's owner: where the second wall is in force the owner is monitor_account, and an applier
-- that may act as that role without holding its rights would otherwise be refused. It then checks that no role of the
-- API may call it; if one still may, it stops whole (it is one statement). Nothing calls pf_fill_book (no route, no
-- job: sim/logic.test.ts); pf_fill_list and pf_fill_sums stay the server's role's. No function, table, column, row or
-- policy is made, replaced or removed, so pf_selftest's counts are what they were (it counts the functions anon,
-- authenticated and PUBLIC may call, not the server's role's). Applied twice, it changes nothing the second time. The
-- engine's slice gives the booking to the engine's run again, in its own file.
do $pf_fill_book_held$
declare
  me name := current_user;
  owner name := (select pg_get_userbyid(p.proowner) from pg_proc p where p.oid = 'pf_fill_book(uuid, uuid, jsonb)'::regprocedure);
begin
  if owner <> me then execute format('set local role %I', owner); end if;
  revoke execute on function pf_fill_book(uuid, uuid, jsonb) from service_role;
  if owner <> me then execute format('set local role %I', me); end if;
  if exists (select 1 from pg_roles r where r.rolname in ('anon', 'authenticated', 'service_role') and has_function_privilege(r.oid, 'pf_fill_book(uuid, uuid, jsonb)', 'execute')) then
    raise exception 'pf_fill_book_held: a role of the API may still call pf_fill_book; nothing of this file is applied';
  end if;
end $pf_fill_book_held$;
