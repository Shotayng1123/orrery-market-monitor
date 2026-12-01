-- Who may read pg_net's queue: a read-only probe (C/engine-a1.md §3.0; PM A's R-2 and R-6, 1 Dec 2026; step 2, PM A's
-- ruling on the hosted result, A/queue-probe-ruling.md §4). Run by jobs/tools/queue_probe.sh with psql -X -A -t -q,
-- through the deploy's own database login. It reads the catalogs and the privilege functions, the names of Vault's
-- secrets (never a secret: vault.secrets' name column alone, and never the decrypted view), and the answer of the
-- API's GraphQL endpoint to one introspection query, asked as anon, authenticated and service_role (SET LOCAL ROLE,
-- the endpoint's answer consumed inside the statement: only counts and booleans leave it). No row of the queue, of the
-- answers, of Vault's secrets or of cron.job's commands is read, and nothing is written. Every line it prints is
-- "key=value", the value a fixed word, a count or a role, schema, function or extension name; the script holds every
-- line to that before it prints it.
--
-- Each block is a transaction of its own, read only, whose search_path is pg_catalog, then pg_temp (so neither a schema
-- the login's own settings put first nor a temporary object can stand in for a catalog, a view or a function read
-- here), with a statement timeout: the login may be Supavisor's transaction pooler, which keeps no session state from
-- one transaction to the next (psql's own variables, set with \gset, live in psql and are kept). The GraphQL blocks
-- alone then take one of the API's roles and the search path the API gives the endpoint by default (graphql_public,
-- public, extensions: psql's variable qp_gql_path, which the script writes as that constant; the script measures the
-- API's own search path over HTTP). An object or a role that is not there gives 'absent' or 'no_role', never an error.
-- Objects are found in the catalogs by schema and name (pg_class, pg_namespace, pg_proc), never by a qualified name:
-- to_regclass and to_regprocedure fail, rather than give null, on a schema whose USAGE the login lacks (measured on
-- PostgreSQL 16, check/PQ). Roles are found with to_regrole, and each privilege function is reached only in a CASE
-- branch taken when both are there, with the object's oid. A relation that is named in a statement is checked when the
-- statement starts, even in a branch never taken, and a missing one fails it when it is read, so cron.job,
-- vault.secrets and the GraphQL endpoint are read only behind \if. A name (a role's, a schema's, a function's, an
-- extension's) is printed as itself only when it is made of [a-z0-9_] alone; any other is printed as '~', which the
-- script withholds: no name can carry a line of its own, or a second name.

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

-- ======== step 2 (PM A's ruling of 1 Dec, §4): the paths through the API, beside the privileges of step 1 ========

-- (i) GraphQL: pg_graphql's endpoint, whether each of the API's roles may be taken and may run it, and the primary keys
-- of the queue, the answers and Vault's secrets (pg_graphql leaves out a table without one: a control can show a table
-- only where it has one). The endpoint is graphql_public.graphql, the function the API calls; when it is absent,
-- graphql.resolve (the function it calls). psql's variable qp_gql_fn holds one of those two names, written here from
-- the two literals below and nowhere else, so that the call below names it
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
with e as (
  select coalesce((select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'graphql_public' and p.proname = 'graphql' order by p.oid limit 1), 0::oid) as pub,
    coalesce((select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'graphql' and p.proname = 'resolve' order by p.oid limit 1), 0::oid) as res),
f as (select case when e.pub <> 0 then e.pub else e.res end as oid, e.pub from e),
r as (
  select r.name,
    case when to_regrole(r.name) is null then null
      when current_setting('server_version_num')::int < 160000 then pg_has_role(current_user, r.name::name, 'MEMBER')
      else pg_has_role(current_user, r.name::name, 'MEMBER') and pg_has_role(current_user, r.name::name, 'SET') end as can_set,
    case when to_regrole(r.name) is null or f.oid = 0 then null else has_function_privilege(r.name::name, f.oid, 'execute') end as exe
  from f cross join (values ('anon'), ('authenticated'), ('service_role')) r(name))
select case when f.pub <> 0 then 'graphql_public.graphql' else 'graphql.resolve' end as qp_gql_fn, f.oid::text as qp_gql_oid, f.pub::text as qp_gql_public_oid,
  coalesce((select r.can_set and r.exe from r where r.name = 'anon'), false) as qp_gql_anon_call,
  coalesce((select r.can_set and r.exe from r where r.name = 'authenticated'), false) as qp_gql_authenticated_call,
  coalesce((select r.can_set and r.exe from r where r.name = 'service_role'), false) as qp_gql_service_role_call,
  (select case when f.oid = 0 then 'absent' when r.can_set is null then 'no_role' else 'not_measured' end from r where r.name = 'anon') as qp_gql_anon_else,
  (select case when f.oid = 0 then 'absent' when r.can_set is null then 'no_role' else 'not_measured' end from r where r.name = 'authenticated') as qp_gql_authenticated_else,
  (select case when f.oid = 0 then 'absent' when r.can_set is null then 'no_role' else 'not_measured' end from r where r.name = 'service_role') as qp_gql_service_role_else
from f \gset
select 'gql.installed=' || exists (select 1 from pg_extension x where x.extname = 'pg_graphql')::text;
select 'gql.endpoint=' || (:'qp_gql_public_oid'::oid <> 0)::text;
select 'gql.search_path=default';
select 'gql.' || r.name || '.' || m.name || '=' ||
  case
    when to_regrole(r.name) is null then 'no_role'
    when m.name = 'can_set_role' then (case when current_setting('server_version_num')::int < 160000 then pg_has_role(current_user, r.name::name, 'MEMBER')
      else pg_has_role(current_user, r.name::name, 'MEMBER') and pg_has_role(current_user, r.name::name, 'SET') end)::text
    when :'qp_gql_oid'::oid = 0 then 'absent'
    else has_function_privilege(r.name::name, :'qp_gql_oid'::oid, 'execute')::text
  end
from (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role')) r(i, name)
cross join (values (1, 'can_set_role'), (2, 'execute')) m(i, name)
order by r.i, m.i;
select 'pk.' || o.key || '=' || case when x.oid is null then 'absent' else exists (select 1 from pg_constraint k where k.conrelid = x.oid and k.contype = 'p')::text end
from (values (1, 'net.http_request_queue', 'net', 'http_request_queue'), (2, 'net._http_response', 'net', '_http_response'), (3, 'vault.secrets', 'vault', 'secrets')) o(i, key, nsp, rel)
cross join lateral (select (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = o.nsp and c.relname = o.rel) as oid) x
order by o.i;
commit;

-- (i), for each of the API's roles: one introspection query to the endpoint, as the role, with the API's default search
-- path. What leaves the statement: whether it answered (data and no errors), how many query and mutation fields it has,
-- and whether any type or field name, made lower case with all but [a-z0-9] taken out, is the queue's
-- (httprequestqueue), the answers' (httpresponse), Vault's (secret) or cron's (job, jobcollection, jobrundetail). The
-- answer itself is read only inside the statement's first CTE and never selected. A role that cannot be taken, or may
-- not run the endpoint, is not asked: 'not_measured' (or 'absent' with no endpoint, 'no_role' with no role)
\if :qp_gql_anon_call
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
set local role anon;
select set_config('search_path', :'qp_gql_path', true) as qp_gql_path_set \gset
with a as materialized (select :qp_gql_fn(query := 'query { __schema { queryType { fields { name } } mutationType { fields { name } } types { name } } }') as j),
f as (
  select coalesce(jsonb_typeof(a.j -> 'data') = 'object' and not a.j ? 'errors', false) as answered,
    case when jsonb_typeof(a.j #> '{data,__schema,queryType,fields}') = 'array' then a.j #> '{data,__schema,queryType,fields}' else '[]' end as q,
    case when jsonb_typeof(a.j #> '{data,__schema,mutationType,fields}') = 'array' then a.j #> '{data,__schema,mutationType,fields}' else '[]' end as m,
    case when jsonb_typeof(a.j #> '{data,__schema,types}') = 'array' then a.j #> '{data,__schema,types}' else '[]' end as t
  from a),
w as (
  select lower(regexp_replace(e.v ->> 'name', '[^A-Za-z0-9]', '', 'g')) as n
  from f cross join lateral jsonb_array_elements(f.q || f.m || f.t) e(v)
  where jsonb_typeof(e.v -> 'name') = 'string'),
b as (
  select coalesce(bool_or(w.n like '%httprequestqueue%'), false) as queue, coalesce(bool_or(w.n like '%httpresponse%'), false) as answers,
    coalesce(bool_or(w.n like '%secret%'), false) as vault, coalesce(bool_or(w.n in ('job', 'jobcollection') or w.n like '%jobrundetail%'), false) as cron
  from w)
select 'gql.anon.' || k.name || '=' ||
  case k.i when 1 then f.answered::text when 2 then jsonb_array_length(f.q)::text when 3 then jsonb_array_length(f.m)::text
    when 4 then b.queue::text when 5 then b.answers::text when 6 then b.vault::text else b.cron::text end
from f cross join b cross join (values (1, 'answered'), (2, 'query_fields'), (3, 'mutation_fields'), (4, 'queue'), (5, 'answers'), (6, 'vault'), (7, 'cron')) k(i, name)
order by k.i;
commit;
\else
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'gql.anon.' || k.name || '=' || :'qp_gql_anon_else'
from (values (1, 'answered'), (2, 'query_fields'), (3, 'mutation_fields'), (4, 'queue'), (5, 'answers'), (6, 'vault'), (7, 'cron')) k(i, name)
order by k.i;
commit;
\endif
\if :qp_gql_authenticated_call
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
set local role authenticated;
select set_config('search_path', :'qp_gql_path', true) as qp_gql_path_set \gset
with a as materialized (select :qp_gql_fn(query := 'query { __schema { queryType { fields { name } } mutationType { fields { name } } types { name } } }') as j),
f as (
  select coalesce(jsonb_typeof(a.j -> 'data') = 'object' and not a.j ? 'errors', false) as answered,
    case when jsonb_typeof(a.j #> '{data,__schema,queryType,fields}') = 'array' then a.j #> '{data,__schema,queryType,fields}' else '[]' end as q,
    case when jsonb_typeof(a.j #> '{data,__schema,mutationType,fields}') = 'array' then a.j #> '{data,__schema,mutationType,fields}' else '[]' end as m,
    case when jsonb_typeof(a.j #> '{data,__schema,types}') = 'array' then a.j #> '{data,__schema,types}' else '[]' end as t
  from a),
w as (
  select lower(regexp_replace(e.v ->> 'name', '[^A-Za-z0-9]', '', 'g')) as n
  from f cross join lateral jsonb_array_elements(f.q || f.m || f.t) e(v)
  where jsonb_typeof(e.v -> 'name') = 'string'),
b as (
  select coalesce(bool_or(w.n like '%httprequestqueue%'), false) as queue, coalesce(bool_or(w.n like '%httpresponse%'), false) as answers,
    coalesce(bool_or(w.n like '%secret%'), false) as vault, coalesce(bool_or(w.n in ('job', 'jobcollection') or w.n like '%jobrundetail%'), false) as cron
  from w)
select 'gql.authenticated.' || k.name || '=' ||
  case k.i when 1 then f.answered::text when 2 then jsonb_array_length(f.q)::text when 3 then jsonb_array_length(f.m)::text
    when 4 then b.queue::text when 5 then b.answers::text when 6 then b.vault::text else b.cron::text end
from f cross join b cross join (values (1, 'answered'), (2, 'query_fields'), (3, 'mutation_fields'), (4, 'queue'), (5, 'answers'), (6, 'vault'), (7, 'cron')) k(i, name)
order by k.i;
commit;
\else
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'gql.authenticated.' || k.name || '=' || :'qp_gql_authenticated_else'
from (values (1, 'answered'), (2, 'query_fields'), (3, 'mutation_fields'), (4, 'queue'), (5, 'answers'), (6, 'vault'), (7, 'cron')) k(i, name)
order by k.i;
commit;
\endif
\if :qp_gql_service_role_call
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
set local role service_role;
select set_config('search_path', :'qp_gql_path', true) as qp_gql_path_set \gset
with a as materialized (select :qp_gql_fn(query := 'query { __schema { queryType { fields { name } } mutationType { fields { name } } types { name } } }') as j),
f as (
  select coalesce(jsonb_typeof(a.j -> 'data') = 'object' and not a.j ? 'errors', false) as answered,
    case when jsonb_typeof(a.j #> '{data,__schema,queryType,fields}') = 'array' then a.j #> '{data,__schema,queryType,fields}' else '[]' end as q,
    case when jsonb_typeof(a.j #> '{data,__schema,mutationType,fields}') = 'array' then a.j #> '{data,__schema,mutationType,fields}' else '[]' end as m,
    case when jsonb_typeof(a.j #> '{data,__schema,types}') = 'array' then a.j #> '{data,__schema,types}' else '[]' end as t
  from a),
w as (
  select lower(regexp_replace(e.v ->> 'name', '[^A-Za-z0-9]', '', 'g')) as n
  from f cross join lateral jsonb_array_elements(f.q || f.m || f.t) e(v)
  where jsonb_typeof(e.v -> 'name') = 'string'),
b as (
  select coalesce(bool_or(w.n like '%httprequestqueue%'), false) as queue, coalesce(bool_or(w.n like '%httpresponse%'), false) as answers,
    coalesce(bool_or(w.n like '%secret%'), false) as vault, coalesce(bool_or(w.n in ('job', 'jobcollection') or w.n like '%jobrundetail%'), false) as cron
  from w)
select 'gql.service_role.' || k.name || '=' ||
  case k.i when 1 then f.answered::text when 2 then jsonb_array_length(f.q)::text when 3 then jsonb_array_length(f.m)::text
    when 4 then b.queue::text when 5 then b.answers::text when 6 then b.vault::text else b.cron::text end
from f cross join b cross join (values (1, 'answered'), (2, 'query_fields'), (3, 'mutation_fields'), (4, 'queue'), (5, 'answers'), (6, 'vault'), (7, 'cron')) k(i, name)
order by k.i;
commit;
\else
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'gql.service_role.' || k.name || '=' || :'qp_gql_service_role_else'
from (values (1, 'answered'), (2, 'query_fields'), (3, 'mutation_fields'), (4, 'queue'), (5, 'answers'), (6, 'vault'), (7, 'cron')) k(i, name)
order by k.i;
commit;
\endif

-- (i), the controls, so that a false above means something: the same query as anon with net added to the path (the
-- queue and the answers would then be reflected, primary keys allowing), and as service_role with vault added
\if :qp_gql_anon_call
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
set local role anon;
select set_config('search_path', :'qp_gql_path' || ', net', true) as qp_gql_path_set \gset
with a as materialized (select :qp_gql_fn(query := 'query { __schema { queryType { fields { name } } mutationType { fields { name } } types { name } } }') as j),
f as (
  select coalesce(jsonb_typeof(a.j -> 'data') = 'object' and not a.j ? 'errors', false) as answered,
    case when jsonb_typeof(a.j #> '{data,__schema,queryType,fields}') = 'array' then a.j #> '{data,__schema,queryType,fields}' else '[]' end as q,
    case when jsonb_typeof(a.j #> '{data,__schema,mutationType,fields}') = 'array' then a.j #> '{data,__schema,mutationType,fields}' else '[]' end as m,
    case when jsonb_typeof(a.j #> '{data,__schema,types}') = 'array' then a.j #> '{data,__schema,types}' else '[]' end as t
  from a),
w as (
  select lower(regexp_replace(e.v ->> 'name', '[^A-Za-z0-9]', '', 'g')) as n
  from f cross join lateral jsonb_array_elements(f.q || f.m || f.t) e(v)
  where jsonb_typeof(e.v -> 'name') = 'string'),
b as (
  select coalesce(bool_or(w.n like '%httprequestqueue%'), false) as queue, coalesce(bool_or(w.n like '%httpresponse%'), false) as answers,
    coalesce(bool_or(w.n like '%secret%'), false) as vault, coalesce(bool_or(w.n in ('job', 'jobcollection') or w.n like '%jobrundetail%'), false) as cron
  from w)
select 'gql.anon.' || k.name || '=' || case k.i when 1 then b.queue::text else b.answers::text end
from b cross join (values (1, 'queue_if_net_on_path'), (2, 'answers_if_net_on_path')) k(i, name)
order by k.i;
commit;
\else
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'gql.anon.' || k.name || '=' || :'qp_gql_anon_else'
from (values (1, 'queue_if_net_on_path'), (2, 'answers_if_net_on_path')) k(i, name)
order by k.i;
commit;
\endif
\if :qp_gql_service_role_call
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
set local role service_role;
select set_config('search_path', :'qp_gql_path' || ', vault', true) as qp_gql_path_set \gset
with a as materialized (select :qp_gql_fn(query := 'query { __schema { queryType { fields { name } } mutationType { fields { name } } types { name } } }') as j),
f as (
  select coalesce(jsonb_typeof(a.j -> 'data') = 'object' and not a.j ? 'errors', false) as answered,
    case when jsonb_typeof(a.j #> '{data,__schema,queryType,fields}') = 'array' then a.j #> '{data,__schema,queryType,fields}' else '[]' end as q,
    case when jsonb_typeof(a.j #> '{data,__schema,mutationType,fields}') = 'array' then a.j #> '{data,__schema,mutationType,fields}' else '[]' end as m,
    case when jsonb_typeof(a.j #> '{data,__schema,types}') = 'array' then a.j #> '{data,__schema,types}' else '[]' end as t
  from a),
w as (
  select lower(regexp_replace(e.v ->> 'name', '[^A-Za-z0-9]', '', 'g')) as n
  from f cross join lateral jsonb_array_elements(f.q || f.m || f.t) e(v)
  where jsonb_typeof(e.v -> 'name') = 'string'),
b as (
  select coalesce(bool_or(w.n like '%httprequestqueue%'), false) as queue, coalesce(bool_or(w.n like '%httpresponse%'), false) as answers,
    coalesce(bool_or(w.n like '%secret%'), false) as vault, coalesce(bool_or(w.n in ('job', 'jobcollection') or w.n like '%jobrundetail%'), false) as cron
  from w)
select 'gql.service_role.' || k.name || '=' || b.vault::text
from b cross join (values (1, 'vault_if_vault_on_path')) k(i, name)
order by k.i;
commit;
\else
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'gql.service_role.' || k.name || '=' || :'qp_gql_service_role_else'
from (values (1, 'vault_if_vault_on_path')) k(i, name)
order by k.i;
commit;
\endif

-- (ii) what PUBLIC holds on the queue and the answers, who granted it, and whether this login could take it back: a
-- REVOKE by a role that does not own the table acts as a role whose privileges the login has (the owner, or a holder of
-- the grant option), and removes only that role's grants, so the login may revoke PUBLIC's grant only with the
-- privileges of its grantor. Default privileges in net (or for every schema) that name PUBLIC would give it again to a
-- table made anew (an upgrade of pg_net). Nothing is tried: GRANT and REVOKE are refused in a read-only transaction
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'grant.' || o.key || '.public.' || p.name || '=' ||
  case
    when x.oid is null then 'absent'
    when p.name = 'grantable' then exists (select 1 from pg_class c cross join lateral aclexplode(c.relacl) g where c.oid = x.oid and g.grantee = 0 and g.is_grantable)::text
    else exists (select 1 from pg_class c cross join lateral aclexplode(c.relacl) g where c.oid = x.oid and g.grantee = 0 and g.privilege_type = upper(p.name))::text
  end
from (values (1, 'net.http_request_queue', 'net', 'http_request_queue'), (2, 'net._http_response', 'net', '_http_response')) o(i, key, nsp, rel)
cross join lateral (select (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = o.nsp and c.relname = o.rel) as oid) x
cross join (values (1, 'select'), (2, 'insert'), (3, 'update'), (4, 'delete'), (5, 'truncate'), (6, 'references'), (7, 'trigger'), (8, 'grantable')) p(i, name)
order by o.i, p.i;
select 'grant.' || o.key || '.public.grantor=' ||
  case when x.oid is null then 'absent' else coalesce((
    select string_agg(g.nm, ',' order by g.nm)
    from (select distinct case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end as nm
      from (select pg_get_userbyid(a.grantor)::text as nm from pg_class c cross join lateral aclexplode(c.relacl) a where c.oid = x.oid and a.grantee = 0) u) g), 'none') end
from (values (1, 'net.http_request_queue', 'net', 'http_request_queue'), (2, 'net._http_response', 'net', '_http_response')) o(i, key, nsp, rel)
cross join lateral (select (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = o.nsp and c.relname = o.rel) as oid) x
order by o.i;
select 'revoke.' || o.key || '.' || m.name || '=' ||
  case
    when x.oid is null then 'absent'
    when m.name = 'login_holds_grant_option' then has_table_privilege(current_user, x.oid, 'SELECT WITH GRANT OPTION')::text
    else coalesce((
      select (case when m.name = 'login_member_of_grantor' then bool_and(pg_has_role(current_user, a.grantor, 'MEMBER')) else bool_and(pg_has_role(current_user, a.grantor, 'USAGE')) end)::text
      from pg_class c cross join lateral aclexplode(c.relacl) a where c.oid = x.oid and a.grantee = 0), 'none')
  end
from (values (1, 'net.http_request_queue', 'net', 'http_request_queue'), (2, 'net._http_response', 'net', '_http_response')) o(i, key, nsp, rel)
cross join lateral (select (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = o.nsp and c.relname = o.rel) as oid) x
cross join (values (1, 'login_has_privs_of_grantor'), (2, 'login_member_of_grantor'), (3, 'login_holds_grant_option'), (4, 'login_may_revoke_public')) m(i, name)
order by o.i, m.i;
select 'defacl.net.public=' || coalesce((select exists (select 1 from pg_default_acl d cross join lateral aclexplode(d.defaclacl) g where d.defaclnamespace = n.oid and g.grantee = 0)::text from pg_namespace n where n.nspname = 'net'), 'absent');
select 'defacl.global.public=' || exists (select 1 from pg_default_acl d cross join lateral aclexplode(d.defaclacl) g where d.defaclnamespace = 0 and g.grantee = 0)::text;
commit;

-- (iii) functions and views of the schemas the API serves (public, graphql_public) that name pg_net's or Vault's
-- objects. A function's whole text (pg_get_functiondef: prosrc is empty for a body in standard SQL) is matched for
-- net. or vault. (as a word, quoted or not, before a dot), http_request_queue, _http_response or decrypted_secrets;
-- an extension's own functions are counted apart. A security invoker function is enough, as every role may read the
-- queue (step 1). Also: plpgsql functions that run dynamic SQL (execute) and that anon or authenticated may run (to be
-- read by hand), the functions service_role may run that match, and every function of any schema but the system's,
-- net, vault, cron and graphql that matches (one made in the dashboard). Names from the repository's migrations are
-- printed as themselves by the script, any other as 'other'
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
with fx as materialized (
  select p.oid, p.prosecdef, n.nspname in ('public', 'graphql_public') as served,
    pg_get_functiondef(p.oid) ~* '(^|[^a-z0-9_])"?(net|vault)"?[[:space:]]*[.]|http_request_queue|_http_response|decrypted_secrets' as names_it,
    l.lanname = 'plpgsql' and p.prosrc ~* '(^|[^a-z0-9_])execute([^a-z0-9_]|$)' as dyn,
    exists (select 1 from pg_depend d where d.classid = 'pg_catalog.pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e') as ext
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang
  where p.prokind in ('f', 'p') and n.nspname not in ('pg_catalog', 'information_schema', 'net', 'vault', 'cron', 'graphql')),
g as (
  select fx.*,
    fx.served and case when to_regrole('anon') is null then false else has_function_privilege('anon', fx.oid, 'execute') end as anon_x,
    fx.served and case when to_regrole('authenticated') is null then false else has_function_privilege('authenticated', fx.oid, 'execute') end as auth_x,
    fx.served and case when to_regrole('service_role') is null then false else has_function_privilege('service_role', fx.oid, 'execute') end as svc_x
  from fx)
select k.line from (
  select 1 as i, 'fn.exposed.definer.anon_or_authenticated.count=' || (count(*) filter (where not g.ext and g.prosecdef and g.names_it and (g.anon_x or g.auth_x)))::text as line from g
  union all select 2, 'fn.exposed.definer.anon.any=' || coalesce(bool_or(not g.ext and g.prosecdef and g.names_it and g.anon_x), false)::text from g
  union all select 3, 'fn.exposed.definer.authenticated.any=' || coalesce(bool_or(not g.ext and g.prosecdef and g.names_it and g.auth_x), false)::text from g
  union all select 4, 'fn.exposed.invoker.anon_or_authenticated.count=' || (count(*) filter (where not g.ext and not g.prosecdef and g.names_it and (g.anon_x or g.auth_x)))::text from g
  union all select 5, 'fn.exposed.invoker.anon.any=' || coalesce(bool_or(not g.ext and not g.prosecdef and g.names_it and g.anon_x), false)::text from g
  union all select 6, 'fn.exposed.invoker.authenticated.any=' || coalesce(bool_or(not g.ext and not g.prosecdef and g.names_it and g.auth_x), false)::text from g
  union all select 7, 'fn.exposed.dynamic_sql.anon_or_authenticated.count=' || (count(*) filter (where not g.ext and g.dyn and (g.anon_x or g.auth_x)))::text from g
  union all select 8, 'fn.exposed.service_role.count=' || (count(*) filter (where not g.ext and g.names_it and g.svc_x))::text from g
  union all select 9, 'fn.exposed.service_role.names=' || coalesce((
    select string_agg(u.nm, ',' order by u.nm)
    from (select distinct case when v.nm ~ '^[a-z0-9_]*$' then v.nm else '~' end as nm
      from (select p.proname::text as nm from g join pg_proc p on p.oid = g.oid where not g.ext and g.names_it and g.svc_x) v) u), 'none')
  union all select 10, 'fn.anywhere.count=' || (count(*) filter (where not g.ext and g.names_it))::text from g
  union all select 11, 'fn.anywhere.names=' || coalesce((
    select string_agg(u.nm, ',' order by u.nm)
    from (select distinct case when v.nm ~ '^[a-z0-9_]*$' then v.nm else '~' end as nm
      from (select p.proname::text as nm from g join pg_proc p on p.oid = g.oid where not g.ext and g.names_it) v) u), 'none')
  union all select 12, 'ext.exposed.anon_or_authenticated.count=' || (count(*) filter (where g.ext and g.names_it and (g.anon_x or g.auth_x)))::text from g
  union all select 13, 'ext.exposed.anon.any=' || coalesce(bool_or(g.ext and g.names_it and g.anon_x), false)::text from g
  union all select 14, 'ext.exposed.authenticated.any=' || coalesce(bool_or(g.ext and g.names_it and g.auth_x), false)::text from g
  union all select 15, 'ext.exposed.names=' || coalesce((
    select string_agg(u.nm, ',' order by u.nm)
    from (select distinct case when v.nm ~ '^[a-z0-9_]*$' then v.nm else '~' end as nm
      from (select translate(x.extname, '-', '_')::text as nm from g join pg_depend d on d.classid = 'pg_catalog.pg_proc'::regclass and d.objid = g.oid and d.deptype = 'e'
        join pg_extension x on x.oid = d.refobjid where g.ext and g.names_it and (g.anon_x or g.auth_x)) v) u), 'none')
) k
order by k.i;
commit;

-- (iii) views and materialized views of the served schemas that depend, through their rules (pg_rewrite, pg_depend),
-- on any of the five objects of step 1, directly or through other views of any schema; and whether each role may
-- select from one
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
with recursive five as (
  select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where (n.nspname, c.relname) in (('net', 'http_request_queue'), ('net', '_http_response'), ('vault', 'decrypted_secrets'), ('vault', 'secrets'), ('cron', 'job'))),
dep(oid) as (
  select rw.ev_class from pg_rewrite rw join pg_depend d on d.classid = 'pg_catalog.pg_rewrite'::regclass and d.objid = rw.oid
  where d.refclassid = 'pg_catalog.pg_class'::regclass and d.refobjid in (select five.oid from five) and rw.ev_class not in (select five.oid from five)
  union
  select rw.ev_class from dep join pg_depend d on d.refclassid = 'pg_catalog.pg_class'::regclass and d.refobjid = dep.oid and d.classid = 'pg_catalog.pg_rewrite'::regclass
  join pg_rewrite rw on rw.oid = d.objid
  where rw.ev_class <> dep.oid),
v as (
  select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where c.oid in (select dep.oid from dep) and c.relkind in ('v', 'm') and n.nspname in ('public', 'graphql_public'))
select k.line from (
  select 0 as i, 'view.exposed.count=' || count(*)::text as line from v
  union all
  select r.i, 'view.exposed.' || r.name || '.any=' || case when to_regrole(r.name) is null then 'no_role'
    else coalesce((select bool_or(has_any_column_privilege(r.name::name, v.oid, 'select')) from v), false)::text end
  from (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role')) r(i, name)
) k
order by k.i;
commit;

-- (iv) b, c: writes on the queue and the answers (a write to a waiting request's url sends its header elsewhere), and
-- EXECUTE on pg_net's own functions (any overload of http_get, http_post, http_delete), for each role and PUBLIC
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'priv.' || o.key || '.' || r.name || '.' || p.name || '=' ||
  case
    when r.name <> 'public' and to_regrole(r.name) is null then 'no_role'
    when x.oid is null then 'absent'
    else has_table_privilege(r.name::name, x.oid, p.name)::text
  end
from (values (1, 'net.http_request_queue', 'net', 'http_request_queue'), (2, 'net._http_response', 'net', '_http_response')) o(i, key, nsp, rel)
cross join lateral (select (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = o.nsp and c.relname = o.rel) as oid) x
cross join (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role'), (4, 'public')) r(i, name)
cross join (values (1, 'insert'), (2, 'update'), (3, 'delete'), (4, 'truncate')) p(i, name)
order by o.i, r.i, p.i;
select 'fn.net_http.' || r.name || '.execute=' ||
  case
    when r.name <> 'public' and to_regrole(r.name) is null then 'no_role'
    when cardinality(f.oids) = 0 then 'absent'
    else coalesce((select bool_or(has_function_privilege(r.name::name, y, 'execute')) from unnest(f.oids) y), false)::text
  end
from (select array(select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'net' and p.proname in ('http_get', 'http_post', 'http_delete')) as oids) f
cross join (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role'), (4, 'public')) r(i, name)
order by r.i;
commit;

-- (iv) d: Realtime's publications: whether each of the five objects is in one, whether one is FOR ALL TABLES, and
-- whether supabase_realtime is there
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'pub.' || o.key || '.included=' || exists (select 1 from pg_publication_tables t where t.schemaname = o.nsp and t.tablename = o.rel)::text
from (values (1, 'net.http_request_queue', 'net', 'http_request_queue'), (2, 'net._http_response', 'net', '_http_response'), (3, 'vault.decrypted_secrets', 'vault', 'decrypted_secrets'), (4, 'vault.secrets', 'vault', 'secrets'), (5, 'cron.job', 'cron', 'job')) o(i, key, nsp, rel)
order by o.i;
select 'pub.for_all_tables=' || exists (select 1 from pg_publication p where p.puballtables)::text;
select 'pub.supabase_realtime.exists=' || exists (select 1 from pg_publication p where p.pubname = 'supabase_realtime')::text;
commit;

-- (iv) e: the dispatch log (R-13): each role's privileges on monitor_dispatches, its row security and policies, and
-- EXECUTE on the functions around it (any overload in public)
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'dispatches.' || r.name || '.' || p.name || '=' ||
  case
    when r.name <> 'public' and to_regrole(r.name) is null then 'no_role'
    when x.oid is null then 'absent'
    else has_table_privilege(r.name::name, x.oid, p.name)::text
  end
from (select (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'monitor_dispatches') as oid) x
cross join (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role'), (4, 'public')) r(i, name)
cross join (values (1, 'select'), (2, 'insert'), (3, 'update'), (4, 'delete')) p(i, name)
order by r.i, p.i;
select 'dispatches.rowsecurity=' || coalesce((select c.relrowsecurity::text from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'monitor_dispatches'), 'absent');
select 'dispatches.policies=' || coalesce((select (select count(*) from pg_policy y where y.polrelid = c.oid)::text
  from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'monitor_dispatches'), 'absent');
with f(i, name, oids) as (
  select 1, 'monitor_dispatch_status', array(select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'monitor_dispatch_status')
  union all
  select 2, 'monitor_dispatch', array(select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'monitor_dispatch')
  union all
  select 3, 'monitor_set_github_token', array(select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'monitor_set_github_token')
  union all
  select 4, 'monitor_cron_status', array(select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'monitor_cron_status')
)
select 'fn.' || f.name || '.' || r.name || '.execute=' ||
  case
    when r.name <> 'public' and to_regrole(r.name) is null then 'no_role'
    when cardinality(f.oids) = 0 then 'absent'
    else coalesce((select bool_or(has_function_privilege(r.name::name, y, 'execute')) from unnest(f.oids) y), false)::text
  end
from f
cross join (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role'), (4, 'public')) r(i, name)
order by f.i, r.i;
commit;

-- (iv) f, h: whether the login may act as each API role and as supabase_admin (MEMBER, USAGE, and SET on PostgreSQL 16
-- and later; before 16 a member may SET ROLE, so set is member's value there); who owns the GraphQL endpoint and
-- pg_graphql (who could close a path there); and who owns two tables that deploy-server's runs made and 20261201000001
-- did not hand on (pf_fill_log, pf_session_facts): the role that applies migrations (R-6)
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'member.' || r.name || '.' || m.name || '=' ||
  case
    when to_regrole(r.name) is null then 'no_role'
    when m.name = 'member' then pg_has_role(current_user, r.name::name, 'MEMBER')::text
    when m.name = 'usage' then pg_has_role(current_user, r.name::name, 'USAGE')::text
    when current_setting('server_version_num')::int < 160000 then pg_has_role(current_user, r.name::name, 'MEMBER')::text
    else pg_has_role(current_user, r.name::name, 'SET')::text
  end
from (values (1, 'anon'), (2, 'authenticated'), (3, 'service_role'), (4, 'supabase_admin')) r(i, name)
cross join (values (1, 'member'), (2, 'usage'), (3, 'set')) m(i, name)
order by r.i, m.i;
select 'owner.fn.graphql_public_graphql=' || coalesce((
  select string_agg(distinct case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end, ',')
  from (select pg_get_userbyid(p.proowner)::text as nm from pg_proc p where p.oid = :'qp_gql_public_oid'::oid and p.oid <> 0) u), 'absent');
select 'owner.ext.pg_graphql=' || coalesce((
  select string_agg(distinct case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end, ',')
  from (select pg_get_userbyid(x.extowner)::text as nm from pg_extension x where x.extname = 'pg_graphql') u), 'absent');
select 'owner.' || o.key || '=' || coalesce((
  select string_agg(distinct case when u.nm ~ '^[a-z0-9_]*$' then u.nm else '~' end, ',')
  from (select pg_get_userbyid(c.relowner)::text as nm
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = o.nsp and c.relname = o.rel) u), 'absent')
from (values (1, 'public.pf_fill_log', 'public', 'pf_fill_log'), (2, 'public.pf_session_facts', 'public', 'pf_session_facts')) o(i, key, nsp, rel)
order by o.i;
commit;

-- (iv) j: which of the three names the repository's functions read are in Vault (vault.secrets' name column only,
-- never a secret and never the decrypted view), read only when the login may select that column
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select coalesce((
  select has_schema_privilege(n.oid, 'usage') and (has_table_privilege(c.oid, 'select') or has_column_privilege(c.oid, a.attnum, 'select'))
  from pg_class c join pg_namespace n on n.oid = c.relnamespace join pg_attribute a on a.attrelid = c.oid and a.attname = 'name' and a.attnum > 0 and not a.attisdropped
  where n.nspname = 'vault' and c.relname = 'secrets'), false) as qp_vault_names_readable \gset
commit;
\if :qp_vault_names_readable
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'vault.named.' || k.name || '=' || exists (select 1 from vault.secrets s where s.name = k.name)::text
from (values (1, 'cron_secret'), (2, 'functions_url'), (3, 'github_token')) k(i, name)
order by k.i;
commit;
\else
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'vault.named.' || k.name || '=' || case when exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'vault' and c.relname = 'secrets') then 'not_readable' else 'absent' end
from (values (1, 'cron_secret'), (2, 'functions_url'), (3, 'github_token')) k(i, name)
order by k.i;
commit;
\endif

-- (iv) k, l: database webhooks (triggers whose function is supabase_functions.http_request: they put their own headers
-- in the same queue), and login roles other than postgres and the script's list of known roles (psql's variable
-- qp_role_names: any such role reads the queue through PUBLIC)
begin transaction read only;
set local search_path = pg_catalog, pg_temp;
set local statement_timeout = '20s';
select 'hooks.supabase_functions.count=' || count(*)::text
from pg_trigger t join pg_proc p on p.oid = t.tgfoid join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'supabase_functions' and p.proname = 'http_request' and not t.tgisinternal;
select 'roles.login.other.count=' || count(*)::text
from pg_roles r
where r.rolcanlogin and r.rolname <> 'postgres' and r.rolname::text <> all (string_to_array(btrim(:'qp_role_names'), ' '));
commit;
