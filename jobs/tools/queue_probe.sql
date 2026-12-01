-- Who may read pg_net's queue: a read-only probe (C/engine-a1.md §3.0; PM A's R-2 and R-6, 1 Dec 2026). Run by
-- jobs/tools/queue_probe.sh with psql -X -A -t -q, through the deploy's own database login. It reads the catalogs and
-- the privilege functions only: no row of the queue, of the answers, of Vault or of cron.job's commands is read, and
-- nothing is written. Every line it prints is "key=value", the value a fixed word, a count or a role or schema name;
-- the script holds every line to that before it prints it.
--
-- Each block is a transaction of its own, read only, whose search_path is pg_catalog, then pg_temp (so neither a
-- schema the login's own settings put first nor a temporary object can stand in for a catalog, a view or a function
-- read here), with a statement timeout: the login may be Supavisor's
-- transaction pooler, which keeps no session state from one transaction to the next (psql's own variables, set with
-- \gset, live in psql and are kept). An object or a role that is not there gives 'absent' or 'no_role', never an
-- error. Objects are found in the catalogs by schema and name (pg_class, pg_namespace, pg_proc), never by a qualified
-- name: to_regclass and to_regprocedure fail, rather than give null, on a schema whose USAGE the login lacks (measured
-- on PostgreSQL 16, check/PQ). Roles are found with to_regrole, and each privilege function is reached only in a CASE
-- branch taken when both are there, with the object's oid. A relation that is named in a statement is checked when the
-- statement starts, even in a branch never taken, and a missing one fails it when it is read, so cron.job is read
-- only behind \if. A name (a role's, a schema's) is printed as itself only when it is made of [a-z0-9_] alone; any
-- other is printed as '~', which the script withholds: no name can carry a line of its own, or a second name.

-- the login: who the deploy is in the database, and whether its connection is TLS (through a pooler, the pooler's)
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'login.current_user=' || case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end from (select current_user::text as nm) u;
select 'login.session_user=' || case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end from (select session_user::text as nm) u;
select 'login.backend_ssl=' || coalesce((select s.ssl::text from pg_stat_ssl s where s.pid = pg_backend_pid()), 'unknown');
select 'login.rolsuper=' || coalesce((select r.rolsuper::text from pg_roles r where r.rolname = current_user), 'unknown');
select 'login.bypassrls=' || coalesce((select r.rolbypassrls::text from pg_roles r where r.rolname = current_user), 'unknown');
commit;
\if :{?qp_identity_only}
\quit
\endif

-- the API's three roles (and authenticator, whose settings may name the exposed schemas)
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'role.' || r.name || '.' || m.name || '=' ||
  case
    when to_regrole(r.name) is null then case when m.name = 'exists' then 'false' else 'no_role' end
    when m.name = 'exists' then 'true'
    when m.name = 'rolcanlogin' then coalesce((select a.rolcanlogin::text from pg_roles a where a.oid = to_regrole(r.name)), 'unknown')
    when m.name = 'bypassrls' then coalesce((select a.rolbypassrls::text from pg_roles a where a.oid = to_regrole(r.name)), 'unknown')
    when to_regrole('pg_read_all_data') is null then 'absent'
    else pg_has_role(r.name::name, 'pg_read_all_data'::name, 'member')::text
  end
from (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role')) r(i, name)
cross join (values (1, 'exists'), (2, 'rolcanlogin'), (3, 'bypassrls'), (4, 'member_pg_read_all_data')) m(i, name)
order by r.i, m.i;
select 'role.authenticator.exists=' || (to_regrole('authenticator') is not null)::text;
commit;

-- the five objects that hold a request's headers, an answer's body, Vault's secrets or the schedules, for each role
-- and for PUBLIC: SELECT on any column (what the engine's guard tested), on the table, granted on the table to the
-- role itself, granted on a column to the role itself
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select o.nsp || '.' || o.rel || '.' || r.name || '.' || m.name || '=' ||
  case
    when r.name <> 'public' and to_regrole(r.name) is null then 'no_role'
    when x.oid is null then 'absent'
    when m.name = 'select_any_column' then has_any_column_privilege(r.name::name, x.oid, 'select')::text
    when m.name = 'select_table' then has_table_privilege(r.name::name, x.oid, 'select')::text
    when m.name = 'direct_grant' then (exists (
      select 1 from pg_class c cross join lateral aclexplode(c.relacl) g
      where c.oid = x.oid and g.privilege_type = 'SELECT'
        and g.grantee = case when r.name = 'public' then 0::oid else to_regrole(r.name)::oid end))::text
    else (exists (
      select 1 from pg_attribute t cross join lateral aclexplode(t.attacl) g
      where t.attrelid = x.oid and t.attnum > 0 and not t.attisdropped and g.privilege_type = 'SELECT'
        and g.grantee = case when r.name = 'public' then 0::oid else to_regrole(r.name)::oid end))::text
  end
from (values (1, 'net', 'http_request_queue'), (2, 'net', '_http_response'), (3, 'vault', 'decrypted_secrets'), (4, 'vault', 'secrets'), (5, 'cron', 'job')) o(i, nsp, rel)
cross join lateral (select (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = o.nsp and c.relname = o.rel) as oid) x
cross join (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role'), (4, 'public')) r(i, name)
cross join (values (1, 'select_any_column'), (2, 'select_table'), (3, 'direct_grant'), (4, 'column_grant')) m(i, name)
order by o.i, r.i, m.i;
commit;

-- USAGE on the three schemas
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'schema.' || s.name || '.' || r.name || '.usage=' ||
  case
    when r.name <> 'public' and to_regrole(r.name) is null then 'no_role'
    when x.oid is null then 'absent'
    else has_schema_privilege(r.name::name, x.oid, 'usage')::text
  end
from (values (1, 'net'), (2, 'vault'), (3, 'cron')) s(i, name)
cross join lateral (select (select n.oid from pg_namespace n where n.nspname = s.name) as oid) x
cross join (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role'), (4, 'public')) r(i, name)
order by s.i, r.i;
commit;

-- EXECUTE on the function that posts the cron secret, on the one that installs the schedules (any overload in
-- public), and on pg_cron's schedule (any overload): true when the role may run at least one
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
with f(i, name, oids) as (
  select 1, 'monitor_call', array(select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'monitor_call' and oidvectortypes(p.proargtypes) = 'text, text')
  union all
  select 2, 'monitor_install_cron', array(select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'monitor_install_cron')
  union all
  select 3, 'cron_schedule', array(select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'cron' and p.proname = 'schedule')
)
select 'fn.' || f.name || '.' || r.name || '.execute=' ||
  case
    when r.name <> 'public' and to_regrole(r.name) is null then 'no_role'
    when cardinality(f.oids) = 0 then 'absent'
    else coalesce((select bool_or(has_function_privilege(r.name::name, x, 'execute')) from unnest(f.oids) x), false)::text
  end
from f
cross join (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role'), (4, 'public')) r(i, name)
order by f.i, r.i;
commit;

-- owners, as role names: the queue's and the answers' (the extension's), the two functions', the functions of the
-- applied 20261201000001_pf_fill_log.sql (found as that file finds them, by the prefix of their names; where the
-- store's second wall is in force the file hands them to monitor_account), and the CLI's record of migrations (made
-- by the login that first applied one: who applies migrations, R-6)
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'owner.' || o.key || '=' || coalesce((
  select string_agg(distinct case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end, ',')
  from (select pg_get_userbyid(c.relowner)::text as nm
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = o.nsp and c.relname = o.rel) u), 'absent')
from (values (1, 'net.http_request_queue', 'net', 'http_request_queue'), (2, 'net._http_response', 'net', '_http_response'),
  (3, 'supabase_migrations.schema_migrations', 'supabase_migrations', 'schema_migrations')) o(i, key, nsp, rel)
order by o.i;
select 'owner.fn.' || f.key || '=' || coalesce((
  select string_agg(g.nm, ',' order by g.nm)
  from (select distinct case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end as nm
    from (select pg_get_userbyid(p.proowner)::text as nm
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname = f.name or (f.prefix and starts_with(p.proname::text, f.name)))) u) g), 'absent')
from (values (1, 'monitor_call', 'monitor_call', false), (2, 'monitor_install_cron', 'monitor_install_cron', false), (3, 'pf_fill', 'pf_fill_', true)) f(i, key, name, prefix)
order by f.i;
select 'cron.job.rowsecurity=' || coalesce((select c.relrowsecurity::text from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'cron' and c.relname = 'job'), 'absent');
commit;

-- the schedules named monitor-*: how many this login sees, and the users they run as (names only; never a command)
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select coalesce((
  select has_schema_privilege(n.oid, 'usage') and has_table_privilege(c.oid, 'select')
  from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'cron' and c.relname = 'job'), false) as qp_cron_job_readable \gset
commit;
\if :qp_cron_job_readable
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'cron.monitor_jobs.count=' || count(*)::text from cron.job j where j.jobname like 'monitor-%';
select 'cron.monitor_jobs.usernames=' || coalesce((
  select string_agg(g.nm, ',' order by g.nm)
  from (select distinct case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end as nm
    from (select j.username::text as nm from cron.job j where j.jobname like 'monitor-%') u) g), 'none');
commit;
\else
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'cron.monitor_jobs.' || k.name || '=' || case when exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'cron' and c.relname = 'job') then 'not_readable' else 'absent' end
from (values (1, 'count'), (2, 'usernames')) k(i, name)
order by k.i;
commit;
\endif

-- the schemas the API (PostgREST) exposes, if authenticator's settings name them (pgrst.db_schemas); the setting for
-- this database is taken before one for every database
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select coalesce(has_table_privilege('pg_catalog.pg_db_role_setting', 'select'), false) as qp_settings_readable \gset
commit;
\if :qp_settings_readable
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'api.exposed_schemas.from_settings=' || coalesce((
  select coalesce(nullif((
    select string_agg(case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end, ',' order by u.i)
    from (select btrim(n.name) as nm, n.i from unnest(string_to_array(substr(c.cfg, 18), ',')) with ordinality n(name, i)) u), ''), 'none')
  from (
    select x.cfg, s.setdatabase
    from pg_db_role_setting s cross join lateral unnest(s.setconfig) x(cfg)
    where s.setrole = to_regrole('authenticator')
      and s.setdatabase in (0, (select d.oid from pg_database d where d.datname = current_database()))
      and starts_with(x.cfg, 'pgrst.db_schemas=')
    order by s.setdatabase desc
    limit 1
  ) c), 'not_in_settings');
commit;
\else
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'api.exposed_schemas.from_settings=not_readable';
commit;
\endif
