#!/usr/bin/env bash
# Who may read pg_net's queue: a read-only probe, run by deploy-server in check mode (C/engine-a1.md §3.0; PM A's R-2
# and R-6, 1 Dec 2026; step 2, PM A's ruling on the hosted result, A/queue-probe-ruling.md §4). pg_net keeps each
# outgoing request, its headers with it (the cron secret every minute, the GitHub token of the Morning Note), in
# net.http_request_queue until it is sent. Step 1 found that every role may read that table through PUBLIC's grant;
# step 2 asks whether any of anon, authenticated and service_role has a path to it through the project's API. This asks
# the database through the deploy's own login (SUPABASE_DB_PASSWORD), with psql, and prints fixed words, booleans,
# counts and role, schema, function and extension names only (each from a list, else "other"): never a value, a row, a
# header, a host, an address, a port, a password, a key or a word of any error.
#
# What it measures (jobs/tools/queue_probe.sql): step 1, the three roles' privileges on the queue, on the answers'
# table, on Vault and on cron.job, whether each comes from the role itself, from PUBLIC or from pg_read_all_data, their
# USAGE on the schemas, who owns what, who the deploy's login is, and which schemas the API exposes (from
# authenticator's settings, or else from one request to the project's API for the net profile, whose 406 names the
# served schemas). Step 2: what the API's GraphQL endpoint shows each role (asked in SQL as the role, at the API's
# default search path, with controls that show whether the measure could see; and once over HTTP as service_role, which
# the API answers at its own search path), PUBLIC's grants on the queue and the answers and whether the login could take
# them back, the functions and views of the served schemas that name pg_net's or Vault's objects, Realtime's
# publications, the dispatch log, the login's memberships, the names in Vault, database webhooks and other login roles.
# The management API is not used: its answer for the API's settings holds the project's JWT secret, which no runner is
# to fetch. The transports are tried in this order: the pooler the CLI's link names with sslmode=verify-full (the
# runner's CA bundle), then require, then the database's own address the same two ways; the whole probe runs on the
# first that answers. Two more connects to the pooler (require) ask who the login is with SCRAM required, then with
# SCRAM bound to the TLS channel (R-6's transport for the engine-key step). psql runs with -w (it never asks for a
# password) and PGREQUIREAUTH=!password: a server that asks for the password in clear text is refused it (md5 and SCRAM
# go on as before); a require transport, whose certificate nobody checks, is not asked at all by a psql whose libpq
# cannot refuse (older than 16).
#
# Input from the environment only: SUPABASE_DB_PASSWORD, REF, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. For a check on a
# local stand-in: QP_POOLER_URL_FILE, QP_DIRECT_HOST, QP_DIRECT_PORT, QP_CA, QP_API_URL, QP_MIGRATIONS, QP_SQL. The
# password reaches psql only through a password file written by printf (a builtin of bash: it is on no command line),
# and the service key reaches curl only through header files written the same way. psql, curl, jq and the CLI run under
# env -i, with PATH and an empty HOME (and psql's own settings). Every command's output goes to a file in one temporary
# folder, which is removed on every exit; only lines this file writes are printed. Exit 0 always (but for an error of
# bash itself): it is a measurement, not a gate.
set -u -o pipefail
umask 077

QP_POOLER_URL_FILE=${QP_POOLER_URL_FILE:-supabase/.temp/pooler-url}
QP_DIRECT_HOST=${QP_DIRECT_HOST:-db.${REF:-}.supabase.co}
QP_DIRECT_PORT=${QP_DIRECT_PORT:-5432}
QP_CA=${QP_CA:-/etc/ssl/certs/ca-certificates.crt}
QP_API_URL=${QP_API_URL:-${SUPABASE_URL:-}}
QP_MIGRATIONS=${QP_MIGRATIONS:-supabase/migrations}
if [[ $0 == */* ]]; then qp_here=${0%/*}; else qp_here=.; fi
QP_SQL=${QP_SQL:-$qp_here/queue_probe.sql}

echo "queue probe: read only; it prints fixed words, booleans, counts and role, schema, function and extension names, never a value"

qp_tmp=$(mktemp -d "${RUNNER_TEMP:-/tmp}/queue_probe.XXXXXXXX" 2> /dev/null) || qp_tmp=""
if [[ -z $qp_tmp || ! -d $qp_tmp ]]; then echo "no temporary folder could be made: nothing was asked"; exit 0; fi
trap 'rm -rf -- "$qp_tmp"' EXIT
trap 'exit 1' HUP INT TERM
qp_home=$qp_tmp/home
mkdir -- "$qp_home"

# ---- the filter: every key=value line is held to it before it is printed ----
# a key must be one of the keys its source writes (queue_probe.sql's, or those this file writes from the API's answers)
# and match ^[a-z0-9_.]{1,90}$, and is taken once: a key seen again in the same run is dropped and counted (the first
# is kept). A value must be a fixed word, a number (for the keys that are a count or a status alone), or (for the keys
# that name roles, schemas, functions or extensions) names, each from a fixed list (Supabase's roles, and
# monitor_account, the paper portfolio's own; the functions the repository's migrations create, read from them at this
# commit; PM A's list of extensions) or else "other". Anything else is "withheld"; a line that is not key=value, or
# whose key is not one of these, is dropped and counted.
QP_WORDS=" true false absent no_role unknown not_readable not_in_settings not_asked none not_measured measured default "
QP_ROLE_NAMES=" postgres supabase_admin cli_login_postgres supabase_read_only_user authenticator anon authenticated service_role pgbouncer supabase_auth_admin supabase_storage_admin supabase_functions_admin supabase_realtime_admin supabase_replication_admin supabase_etl_admin dashboard_user pgsodium_keyholder pgsodium_keyiduser pgsodium_keymaker monitor_account "
QP_SCHEMA_NAMES=" public graphql_public storage net vault cron extensions auth realtime graphql pgbouncer supabase_functions "
# uuid-ossp as the SQL prints an extension's name: '-' as '_'
QP_EXT_NAMES=" pg_graphql pg_net pgcrypto uuid_ossp pg_stat_statements pgjwt supabase_vault pg_cron http dblink postgres_fdw pg_trgm plpgsql "
QP_FN_NAMES=" "
qp_fn_re='^[[:space:]]*create[[:space:]]+(or[[:space:]]+replace[[:space:]]+)?function[[:space:]]+("?[a-z_][a-z0-9_]*"?[.])?"?([a-z_][a-z0-9_]{0,62})"?([[:space:](]|$)'
for qp_f in "$QP_MIGRATIONS"/*.sql; do
  [[ -f $qp_f ]] || continue
  while IFS= read -r qp_line || [[ -n $qp_line ]]; do
    qp_line=${qp_line,,}
    if [[ $qp_line =~ $qp_fn_re && $QP_FN_NAMES != *" ${BASH_REMATCH[3]} "* ]]; then QP_FN_NAMES+="${BASH_REMATCH[3]} "; fi
  done < "$qp_f"
done
qp_line=""
qp_r='(anon|authenticated|service_role)'
qp_rp='(anon|authenticated|service_role|public)'
qp_o='(net\.http_request_queue|net\._http_response|vault\.decrypted_secrets|vault\.secrets|cron\.job)'
qp_t='(net\.http_request_queue|net\._http_response)'
QP_KEYS="^(role\.$qp_r\.(exists|rolcanlogin|bypassrls|member_pg_read_all_data)|role\.authenticator\.exists|$qp_o\.$qp_rp\.(select_any_column|select_table|direct_grant|column_grant)|schema\.(net|vault|cron)\.$qp_rp\.usage|fn\.(monitor_call|monitor_install_cron|cron_schedule)\.$qp_rp\.execute|owner\.(net\.http_request_queue|net\._http_response|supabase_migrations\.schema_migrations|fn\.monitor_call|fn\.monitor_install_cron|fn\.pf_fill)|login\.(current_user|session_user|backend_ssl|rolsuper|bypassrls)|cron\.monitor_jobs\.(count|usernames)|cron\.job\.rowsecurity|api\.exposed_schemas\.from_settings"
QP_KEYS+="|gql\.(installed|endpoint|search_path)|gql\.$qp_r\.(can_set_role|execute|answered|query_fields|mutation_fields|queue|answers|vault|cron)|gql\.anon\.(queue|answers)_if_net_on_path|gql\.service_role\.vault_if_vault_on_path|pk\.(net\.http_request_queue|net\._http_response|vault\.secrets)"
QP_KEYS+="|grant\.$qp_t\.public\.(select|insert|update|delete|truncate|references|trigger|grantable|grantor)|revoke\.$qp_t\.login_(has_privs_of_grantor|member_of_grantor|holds_grant_option|may_revoke_public)|defacl\.(net|global)\.public"
QP_KEYS+="|fn\.exposed\.(definer|invoker)\.(anon_or_authenticated\.count|anon\.any|authenticated\.any)|fn\.exposed\.dynamic_sql\.anon_or_authenticated\.count|fn\.exposed\.service_role\.(count|names)|fn\.anywhere\.(count|names)|view\.exposed\.(count|$qp_r\.any)|ext\.exposed\.(anon_or_authenticated\.count|anon\.any|authenticated\.any|names)"
QP_KEYS+="|priv\.$qp_t\.$qp_rp\.(insert|update|delete|truncate)|fn\.net_http\.$qp_rp\.execute|pub\.$qp_o\.included|pub\.(for_all_tables|supabase_realtime\.exists)"
QP_KEYS+="|dispatches\.$qp_rp\.(select|insert|update|delete)|dispatches\.(rowsecurity|policies)|fn\.(monitor_dispatch_status|monitor_dispatch|monitor_set_github_token|monitor_cron_status)\.$qp_rp\.execute"
QP_KEYS+="|member\.(anon|authenticated|service_role|supabase_admin)\.(member|usage|set)|owner\.(fn\.graphql_public_graphql|ext\.pg_graphql|public\.pf_fill_log|public\.pf_session_facts)|vault\.named\.(cron_secret|functions_url|github_token)|hooks\.supabase_functions\.count|roles\.login\.other\.count)$"
QP_API_KEYS='^api\.net_profile\.(status|schemas_listed)$'
QP_HTTP_KEYS='^gql\.http\.(service_role\.(status|answered|queue|answers|vault|cron|query_fields)|agrees_with_sql)$'
QP_COUNT_KEYS='^(cron\.monitor_jobs\.count|api\.net_profile\.status|gql\.http\.service_role\.(status|query_fields)|gql\.(anon|authenticated|service_role)\.(query_fields|mutation_fields)|fn\.exposed\.(definer|invoker|dynamic_sql)\.anon_or_authenticated\.count|fn\.exposed\.service_role\.count|fn\.anywhere\.count|view\.exposed\.count|ext\.exposed\.anon_or_authenticated\.count|dispatches\.policies|hooks\.supabase_functions\.count|roles\.login\.other\.count)$'
QP_ROLE_KEYS='^(owner\..+|login\.(current_user|session_user)|cron\.monitor_jobs\.usernames|grant\..+\.grantor)$'
QP_SCHEMA_KEYS='^api\.(exposed_schemas\.from_settings|net_profile\.schemas_listed)$'
QP_FN_KEYS='^fn\.(exposed\.service_role|anywhere)\.names$'
QP_EXT_KEYS='^ext\.exposed\.names$'
qp_dropped=0
declare -A qp_kv=()

qp_clean() {   # key value: sets qp_v
  local key=$1 val=$2 list rest item out=""
  if [[ $val =~ ^[a-z_]{1,20}$ && $QP_WORDS == *" $val "* ]]; then qp_v=$val; return; fi
  if [[ $val =~ ^(0|[1-9][0-9]{0,5})$ ]]; then
    if [[ $key =~ $QP_COUNT_KEYS ]]; then qp_v=$val; else qp_v=withheld; fi
    return
  fi
  if [[ $key =~ $QP_ROLE_KEYS ]]; then list=$QP_ROLE_NAMES
  elif [[ $key =~ $QP_SCHEMA_KEYS ]]; then list=$QP_SCHEMA_NAMES
  elif [[ $key =~ $QP_FN_KEYS ]]; then list=$QP_FN_NAMES
  elif [[ $key =~ $QP_EXT_KEYS ]]; then list=$QP_EXT_NAMES
  else qp_v=withheld; return; fi
  if ! [[ $val =~ ^[a-z_][a-z0-9_]{0,62}(,[a-z_][a-z0-9_]{0,62}){0,39}$ ]]; then qp_v=withheld; return; fi
  rest=$val
  while :; do
    item=${rest%%,*}
    if [[ $list == *" $item "* ]]; then out+=",$item"; else out+=",other"; fi
    [[ $rest == *,* ]] || break
    rest=${rest#*,}
  done
  qp_v=${out#,}
}

qp_take() {   # file print(yes|no) keys: each line through the filter into qp_kv, printed when asked
  local file=$1 print=$2 keys=$3 line key val
  [[ -f $file ]] || return 0
  while IFS= read -r line || [[ -n $line ]]; do
    line=${line%$'\r'}
    [[ -z $line ]] && continue
    if [[ $line != *=* ]]; then qp_dropped=$((qp_dropped + 1)); continue; fi
    key=${line%%=*}; val=${line#*=}
    if ! [[ $key =~ ^[a-z0-9_.]{1,90}$ && $key =~ $keys ]]; then qp_dropped=$((qp_dropped + 1)); continue; fi
    if [[ -n ${qp_kv[$key]+set} ]]; then qp_dropped=$((qp_dropped + 1)); continue; fi
    qp_clean "$key" "$val"
    qp_kv[$key]=$qp_v
    if [[ $print == yes ]]; then printf '%s=%s\n' "$key" "$qp_v"; fi
  done < "$file"
}

# ---- psql ----
if ! command -v psql > /dev/null 2>&1; then echo "psql: absent"; exit 0; fi
env -i "PATH=$PATH" "HOME=$qp_home" psql --version > "$qp_tmp/psql_version" 2>&1
qp_major=unknown; qp_line=""
IFS= read -r qp_line < "$qp_tmp/psql_version" || true
qp_ver_re='\(PostgreSQL\) ([0-9]{1,3})[. ]'
if [[ $qp_line =~ $qp_ver_re ]]; then qp_major=${BASH_REMATCH[1]}; fi
echo "psql: present, major $qp_major"
# can its libpq refuse a server that asks for the password in clear text (require_auth: libpq 16 and later)? Asked
# with a method that is not one, of a socket in the temporary folder that is not there: nothing leaves the machine
qp_reqauth=no
if [[ $qp_tmp == /* ]]; then
  env -i "PATH=$PATH" "HOME=$qp_home" "PGHOST=$qp_tmp/no_socket" "PGREQUIREAUTH=qp_not_a_method" psql -X -w -c 'select 1' > "$qp_tmp/require_auth" 2>&1
  if grep -qF 'require_auth value: "qp_not_a_method"' "$qp_tmp/require_auth"; then qp_reqauth=yes; fi
fi
echo "psql: refuses a clear-text password when told to: $qp_reqauth"

# ---- what the CLI's link left in supabase/.temp (names from a fixed list; never a file's content) ----
if [[ $QP_POOLER_URL_FILE == */* ]]; then qp_temp_dir=${QP_POOLER_URL_FILE%/*}; else qp_temp_dir=.; fi
qp_held=""
for qp_name in pooler-url project-ref postgres-version rest-version gotrue-version storage-version storage-migration; do
  if [[ -f $qp_temp_dir/$qp_name ]]; then qp_held+=" $qp_name=yes"; else qp_held+=" $qp_name=no"; fi
done
echo "supabase/.temp after the link:$qp_held"

# ---- the password file: every host, port, database and user, the password with ':' and '\' escaped ----
qp_pw=${SUPABASE_DB_PASSWORD:-}
qp_pw=${qp_pw//'\'/'\\'}
qp_pw=${qp_pw//':'/'\:'}
printf '*:*:*:*:%s\n' "$qp_pw" > "$qp_tmp/pgpass"
qp_pw=""

# ---- the pooler's address, from the link's file (any password in it is ignored) ----
qp_pool_ok=no; qp_pool_user=""; qp_pool_host=""; qp_pool_port=""; qp_pool_db=""
if [[ -f $QP_POOLER_URL_FILE ]]; then
  qp_url=""
  IFS= read -r qp_url < "$QP_POOLER_URL_FILE" || true
  qp_url=${qp_url%"${qp_url##*[![:space:]]}"}   # a trailing CR, space or tab is not part of the address
  qp_url_re='^postgres(ql)?://([^:@/?#]+)(:[^@/?#]*)?@([^:/?#@]+)(:([0-9]{1,5}))?(/([^?#]*))?'
  if [[ ${qp_url:-} =~ $qp_url_re ]]; then
    qp_pool_user=${BASH_REMATCH[2]}; qp_pool_host=${BASH_REMATCH[4]}; qp_pool_port=${BASH_REMATCH[6]:-5432}; qp_pool_db=${BASH_REMATCH[8]:-postgres}
    [[ -n $qp_pool_db ]] || qp_pool_db=postgres
    qp_pool_ok=yes
  fi
  qp_url=""
fi

qp_psql() {   # where(pooler|direct) sslmode auth(!password|scram-sha-256) channel_binding(prefer|require) out err [psql options...]
  local where=$1 mode=$2 auth=$3 cb=$4 out=$5 err=$6 host port user db
  shift 6
  # the method libpq may answer: anything but the password in clear text, or SCRAM alone; nothing else is ever asked
  if [[ $auth != scram-sha-256 ]]; then auth='!password'; fi
  if [[ $cb != require ]]; then cb=prefer; fi
  if [[ $where == pooler ]]; then host=$qp_pool_host; port=$qp_pool_port; user=$qp_pool_user; db=$qp_pool_db
  else host=$QP_DIRECT_HOST; port=$QP_DIRECT_PORT; user=postgres; db=postgres; fi
  local -a envs=("PATH=$PATH" "HOME=$qp_home" "PGPASSFILE=$qp_tmp/pgpass" "PGHOST=$host" "PGPORT=$port" "PGUSER=$user" "PGDATABASE=$db" "PGSSLMODE=$mode" "PGCONNECT_TIMEOUT=15" "PGAPPNAME=queue_probe" "PGREQUIREAUTH=$auth" "PGCHANNELBINDING=$cb")
  # require is left without a root file: libpq makes require check the certificate (as verify-ca) when one is given
  if [[ $mode == verify-full ]]; then envs+=("PGSSLROOTCERT=$QP_CA"); fi
  env -i "${envs[@]}" psql -X -w -A -t -q -v ON_ERROR_STOP=0 "$@" -f "$QP_SQL" > "$out" 2> "$err"
}

qp_class() {   # err: sets qp_c from libpq's words, matched and never shown
  local err=$1
  if grep -qiE 'certificate verify failed|root certificate file|could not read root certificate|unable to get local issuer|self[- ]signed certificate' "$err"; then qp_c="certificate not trusted"
  elif grep -qiE 'does not match host name|no subjectaltname|hostname mismatch' "$err"; then qp_c="host name does not match"
  elif grep -qiE 'requested a cleartext password' "$err"; then qp_c="the server asked for the password in clear text: not sent"
  elif grep -qiE 'requested a hashed password' "$err"; then qp_c="the server asked for an md5 password: not sent"
  elif grep -qiE 'authentication method requirement' "$err"; then qp_c="the server asked for another method: not sent"
  elif grep -qiE 'channel binding' "$err"; then qp_c="channel binding not done"
  elif grep -qiE 'password authentication failed|no password supplied|authentication failed' "$err"; then qp_c="password refused"
  elif grep -qiE 'timeout expired|timed out' "$err"; then qp_c="timeout"
  elif grep -qiE 'could not translate host name|connection refused|network is unreachable|no route to host|name or service not known|temporary failure in name resolution|could not connect|server closed the connection unexpectedly' "$err"; then qp_c="network"
  else qp_c="other"; fi
}

# ---- the transports, in R-6's order: each is asked who it is, and nothing more ----
qp_first=""; qp_n=0
for qp_t in "pooler verify-full" "pooler require" "direct verify-full" "direct require"; do
  qp_n=$((qp_n + 1))
  qp_where=${qp_t%% *}; qp_mode=${qp_t#* }
  if [[ $qp_where == pooler && $qp_pool_ok != yes ]]; then echo "$qp_where, $qp_mode: no answer (no pooler address)"; continue; fi
  if [[ $qp_mode == require && $qp_reqauth != yes ]]; then echo "$qp_where, $qp_mode: not asked (this psql cannot refuse a clear-text password)"; continue; fi
  qp_kv=()
  qp_psql "$qp_where" "$qp_mode" '!password' prefer "$qp_tmp/id$qp_n.out" "$qp_tmp/id$qp_n.err" -v qp_identity_only=1
  qp_rc=$?
  qp_take "$qp_tmp/id$qp_n.out" no "$QP_KEYS"
  if [[ $qp_rc -eq 0 && -n ${qp_kv[login.current_user]:-} ]]; then
    echo "$qp_where, $qp_mode: answered"
    echo "$qp_where, $qp_mode: current_user=${qp_kv[login.current_user]} session_user=${qp_kv[login.session_user]:-unknown} backend_ssl=${qp_kv[login.backend_ssl]:-unknown}"
    [[ -n $qp_first ]] || qp_first=$qp_t
  else
    qp_class "$qp_tmp/id$qp_n.err"
    echo "$qp_where, $qp_mode: no answer ($qp_c)"
  fi
done

# ---- (iv i) two more connects to the pooler with require, asked who they are: SCRAM required (PGREQUIREAUTH), then
# SCRAM bound to the TLS channel as well (PGCHANNELBINDING=require: the far end then shows it holds the password's
# verifier, the proof verify-full could not give here). Each prints "answered" or "no answer" and why, nothing more ----
for qp_t in "scram-sha-256 prefer" "scram-sha-256 require"; do
  qp_n=$((qp_n + 1))
  qp_auth=${qp_t%% *}; qp_cb=${qp_t#* }
  qp_label="pooler, require, $qp_auth"
  if [[ $qp_cb == require ]]; then qp_label+=", channel binding"; fi
  if [[ $qp_pool_ok != yes ]]; then echo "$qp_label: no answer (no pooler address)"; continue; fi
  if [[ $qp_reqauth != yes ]]; then echo "$qp_label: not asked (this psql cannot require a method)"; continue; fi
  qp_kv=()
  qp_psql pooler require "$qp_auth" "$qp_cb" "$qp_tmp/id$qp_n.out" "$qp_tmp/id$qp_n.err" -v qp_identity_only=1
  qp_rc=$?
  qp_take "$qp_tmp/id$qp_n.out" no "$QP_KEYS"
  if [[ $qp_rc -eq 0 && -n ${qp_kv[login.current_user]:-} ]]; then echo "$qp_label: answered"
  else qp_class "$qp_tmp/id$qp_n.err"; echo "$qp_label: no answer ($qp_c)"; fi
done

# ---- the CLI: does its help list a SQL command (never run here) ----
if command -v supabase > /dev/null 2>&1; then
  env -i "PATH=$PATH" "HOME=$qp_home" timeout 60 supabase db --help > "$qp_tmp/cli_help" 2>&1
  qp_cli=""
  for qp_cmd in query execute sql; do
    if grep -qE "^[[:space:]]+$qp_cmd([[:space:]]|$)" "$qp_tmp/cli_help"; then qp_cli+=" $qp_cmd=yes"; else qp_cli+=" $qp_cmd=no"; fi
  done
  echo "the CLI's db help lists:$qp_cli"
else
  echo "the CLI: not on PATH"
fi
echo "the management API: not used by this probe"

if [[ -z $qp_first ]]; then echo "no transport answered"; exit 0; fi
echo "the probe answered through: ${qp_first%% *}, ${qp_first#* }"

# ---- (i) the search path the SQL's GraphQL measure is asked at: the API's default (graphql_public, then the default
# extra search path public, extensions), said as gql.search_path=default. The API's own search path is measured by
# GraphQL over HTTP as service_role below, which the API answers at that path ----
qp_gql_path="graphql_public, public, extensions"

# ---- the whole probe, on the first transport that answered ----
qp_kv=()
qp_psql "${qp_first%% *}" "${qp_first#* }" '!password' prefer "$qp_tmp/probe.out" "$qp_tmp/probe.err" -v "qp_gql_path=$qp_gql_path" -v "qp_role_names=$QP_ROLE_NAMES"
qp_take "$qp_tmp/probe.out" yes "$QP_KEYS"
# errors alone: a notice, a warning or a debug line the login's settings ask the server for is not a failed statement
qp_failed=$(grep -cE '^psql:[^:]*:[0-9]+: (ERROR|FATAL|error):|^ERROR:' "$qp_tmp/probe.err" 2> /dev/null)
[[ ${qp_failed:-} =~ ^[0-9]{1,6}$ ]] || qp_failed=unknown
echo "statements that failed: $qp_failed"

# ---- the schemas the API exposes, asked of the API only when the settings do not name them ----
qp_from=${qp_kv[api.exposed_schemas.from_settings]:-unknown}
if [[ $qp_from == not_in_settings || $qp_from == not_readable ]]; then
  qp_status=none; qp_listed=none
  if [[ -n $QP_API_URL ]]; then
    printf 'apikey: %s\nAuthorization: Bearer %s\nAccept-Profile: net\n' "${SUPABASE_SERVICE_ROLE_KEY:-}" "${SUPABASE_SERVICE_ROLE_KEY:-}" > "$qp_tmp/api_headers"
    env -i "PATH=$PATH" "HOME=$qp_home" curl -q -sS --max-time 20 -o "$qp_tmp/api_body" -w '%{http_code}' -H @"$qp_tmp/api_headers" "${QP_API_URL%/}/rest/v1/" > "$qp_tmp/api_code" 2> /dev/null
    qp_code=""
    IFS= read -r qp_code < "$qp_tmp/api_code" || true
    if [[ ${qp_code:-} =~ ^[1-5][0-9][0-9]$ ]]; then qp_status=$qp_code; fi
    # PostgREST's 406 names the exposed schemas in its message (12.0: "... must be one of the following: a, b") or in
    # its hint (12.2 and later: "Only the following schemas are exposed: a, b"); either way they go through the filter
    if [[ -s $qp_tmp/api_body ]] && command -v jq > /dev/null 2>&1; then
      env -i "PATH=$PATH" "HOME=$qp_home" jq -r 'if type == "object" and (.message | type) == "string" then .message else empty end' "$qp_tmp/api_body" > "$qp_tmp/api_message" 2> /dev/null
      env -i "PATH=$PATH" "HOME=$qp_home" jq -r 'if type == "object" and (.hint | type) == "string" then .hint else empty end' "$qp_tmp/api_body" > "$qp_tmp/api_hint" 2> /dev/null
      qp_msg=""; qp_hint=""
      IFS= read -r qp_msg < "$qp_tmp/api_message" || true
      IFS= read -r qp_hint < "$qp_tmp/api_hint" || true
      qp_msg_re='one of the following: (.*)$'
      qp_hint_re='exposed: (.*)$'
      if [[ $qp_msg =~ $qp_msg_re ]]; then qp_listed=${BASH_REMATCH[1]//' '/}
      elif [[ $qp_hint =~ $qp_hint_re ]]; then qp_listed=${BASH_REMATCH[1]//' '/}; fi
      qp_msg=""; qp_hint=""
    fi
  fi
  printf 'api.net_profile.status=%s\napi.net_profile.schemas_listed=%s\n' "$qp_status" "$qp_listed" > "$qp_tmp/api_lines"
else
  printf 'api.net_profile.status=not_asked\n' > "$qp_tmp/api_lines"
fi
qp_take "$qp_tmp/api_lines" yes "$QP_API_KEYS"

# ---- (i) GraphQL over HTTP, service_role only: one POST of the same query to the API's endpoint with the service key
# (in a header file, as for the net profile), the answer to a file that is never printed; jq says whether it answered
# (an object with data and no errors) and counts and tests the same names the SQL does, and the shell says whether the
# two measures agree. The API runs the endpoint at its own search path and the SQL at the default one: if they do not
# agree, the default is not the API's, and the SQL's lines for anon and authenticated are not to be trusted ----
qp_hstatus=none
: > "$qp_tmp/gql_jq"
if [[ -n $QP_API_URL ]]; then
  printf 'apikey: %s\nAuthorization: Bearer %s\nContent-Type: application/json\n' "${SUPABASE_SERVICE_ROLE_KEY:-}" "${SUPABASE_SERVICE_ROLE_KEY:-}" > "$qp_tmp/gql_headers"
  printf '%s\n' '{"query":"query { __schema { queryType { fields { name } } mutationType { fields { name } } types { name } } }"}' > "$qp_tmp/gql_request"
  env -i "PATH=$PATH" "HOME=$qp_home" curl -q -sS --max-time 20 -o "$qp_tmp/gql_body" -w '%{http_code}' -H @"$qp_tmp/gql_headers" --data-binary @"$qp_tmp/gql_request" "${QP_API_URL%/}/graphql/v1" > "$qp_tmp/gql_code" 2> /dev/null
  qp_code=""
  IFS= read -r qp_code < "$qp_tmp/gql_code" || true
  if [[ ${qp_code:-} =~ ^[1-5][0-9][0-9]$ ]]; then qp_hstatus=$qp_code; fi
  if [[ $qp_hstatus == 200 && -s $qp_tmp/gql_body ]] && command -v jq > /dev/null 2>&1; then
    qp_jq='def arr: if type == "array" then . else [] end; def obj: if type == "object" then . else {} end;'
    qp_jq+=' (obj | .data | obj | .__schema | obj) as $s | ($s.queryType | obj | .fields | arr) as $q | ($s.mutationType | obj | .fields | arr) as $m | ($s.types | arr) as $t'
    qp_jq+=' | [($q + $m + $t)[] | objects | .name | strings | gsub("[^A-Za-z0-9]"; "") | ascii_downcase] as $n'
    qp_jq+=' | (if type == "object" then ((.data | type) == "object" and (has("errors") | not)) else false end) as $ok'
    qp_jq+=' | "gql.http.service_role.answered=\($ok)"'
    qp_jq+=', "gql.http.service_role.queue=\($n | any(contains("httprequestqueue")))", "gql.http.service_role.answers=\($n | any(contains("httpresponse")))"'
    qp_jq+=', "gql.http.service_role.vault=\($n | any(contains("secret")))", "gql.http.service_role.cron=\($n | any(. == "job" or . == "jobcollection" or contains("jobrundetail")))"'
    qp_jq+=', "gql.http.service_role.query_fields=\($q | length)"'
    env -i "PATH=$PATH" "HOME=$qp_home" jq -r "$qp_jq" "$qp_tmp/gql_body" > "$qp_tmp/gql_jq" 2> /dev/null
  fi
fi
{ printf 'gql.http.service_role.status=%s\n' "$qp_hstatus"; cat -- "$qp_tmp/gql_jq"; } > "$qp_tmp/gql_lines"
qp_take "$qp_tmp/gql_lines" yes "$QP_HTTP_KEYS"
qp_agree=unknown
if [[ $qp_hstatus == 200 ]]; then
  qp_agree=true
  for qp_k in answered queue answers vault cron query_fields; do
    qp_a=${qp_kv[gql.service_role.$qp_k]:-}; qp_h=${qp_kv[gql.http.service_role.$qp_k]:-}
    if ! [[ $qp_a =~ ^(true|false|[0-9]+)$ && $qp_h =~ ^(true|false|[0-9]+)$ ]]; then qp_agree=unknown; break; fi
    if [[ $qp_a != "$qp_h" ]]; then qp_agree=false; fi
  done
fi
printf 'gql.http.agrees_with_sql=%s\n' "$qp_agree" > "$qp_tmp/gql_agree"
qp_take "$qp_tmp/gql_agree" yes "$QP_HTTP_KEYS"
echo "lines dropped: $qp_dropped"

# ---- the verdict, in fixed words. Per object: who may read it by privilege (SELECT on a column and USAGE on its
# schema). Per role: its paths through the API to the queue, the answers or Vault: REST (the API serves net or vault:
# authenticator's settings or the 406 name it, or the net profile answered), GraphQL (a type or field of the queue's,
# the answers' or Vault's), a function (of the served schemas, naming them, that the role may run; for service_role,
# one outside the repository's five that write the queue or Vault and return no row of either), a view (over the five
# objects), a publication (of an object the role may read). A privilege alone is no path: the warning is for a path of
# anon or authenticated, and names it (PM A's N-1).
# GraphQL counts as measured for a role only where the endpoint answered it (data, no errors) and the controls could
# see: a control that does not show a table it could show (one with a primary key, and for Vault one service_role reads)
# makes the measure blind (anon's, with net on the path, for anon and authenticated; service_role's, with vault on the
# path, for all three). The SQL asks at the API's default search path, GraphQL over HTTP as service_role at the API's
# own (T5): where that answered and shows the queue, the answers or Vault and the SQL does not agree, the path is
# GraphQL on the API's path, for service_role, and for anon and authenticated when their control with net on the path
# shows the queue or the answers; where it did not answer, or does not agree, the API's search path is not measured ----
qp_true() { [[ ${qp_kv[$1]:-} == true ]]; }
qp_bool() { [[ ${qp_kv[$1]:-} =~ ^(true|false)$ ]]; }
qp_reads() { qp_true "$1.$2.select_any_column" && qp_true "schema.${1%%.*}.$2.usage"; }   # object role
qp_lists() { [[ ,${qp_kv[$1]:-}, == *,$2,* ]]; }   # key name: the key's list of names holds the name
for qp_obj in net.http_request_queue net._http_response vault.decrypted_secrets vault.secrets cron.job; do
  qp_readers=""; qp_known=0; qp_absent=0
  for qp_role in anon authenticated service_role; do
    case ${qp_kv[$qp_obj.$qp_role.select_any_column]:-unknown} in
      true) qp_known=$((qp_known + 1)); if qp_reads "$qp_obj" "$qp_role"; then qp_readers+=", $qp_role"; fi ;;
      false) qp_known=$((qp_known + 1)) ;;
      absent) qp_absent=$((qp_absent + 1)) ;;
    esac
  done
  if [[ $qp_known -eq 0 && $qp_absent -gt 0 ]]; then echo "verdict: $qp_obj is not in the database"
  elif [[ $qp_known -eq 0 ]]; then echo "verdict: $qp_obj was not measured"
  elif [[ -n $qp_readers ]]; then echo "verdict: $qp_obj is readable by privilege by: ${qp_readers#, }"
  else echo "verdict: $qp_obj is readable by privilege by none of anon, authenticated, service_role"; fi
done
QP_OURS=" monitor_call monitor_install_cron monitor_set_github_token monitor_dispatch monitor_dispatch_status "
# REST: net or vault served, by authenticator's settings, by the 406's list, or (net) by the net profile's 200
qp_rest_net=no; qp_rest_vault=no
if qp_lists api.exposed_schemas.from_settings net || qp_lists api.net_profile.schemas_listed net || [[ ${qp_kv[api.net_profile.status]:-} == 200 ]]; then qp_rest_net=yes; fi
if qp_lists api.exposed_schemas.from_settings vault || qp_lists api.net_profile.schemas_listed vault; then qp_rest_vault=yes; fi
# GraphQL's controls: blind where a table that could be shown is not
qp_blind_net=no; qp_blind_svc=no
if { qp_true pk.net.http_request_queue && ! qp_true gql.anon.queue_if_net_on_path; } || { qp_true pk.net._http_response && ! qp_true gql.anon.answers_if_net_on_path; }; then qp_blind_net=yes; fi
if qp_true pk.vault.secrets && qp_reads vault.secrets service_role && ! qp_true gql.service_role.vault_if_vault_on_path; then qp_blind_svc=yes; fi
# GraphQL over HTTP as service_role, at the API's own search path: answered (200, data and no errors), its booleans read
qp_hok=no; qp_hnet=no; qp_hvault=no
if [[ ${qp_kv[gql.http.service_role.status]:-} == 200 ]] && qp_true gql.http.service_role.answered && qp_bool gql.http.service_role.queue \
  && qp_bool gql.http.service_role.answers && qp_bool gql.http.service_role.vault; then
  qp_hok=yes
  if qp_true gql.http.service_role.queue || qp_true gql.http.service_role.answers; then qp_hnet=yes; fi
  if qp_true gql.http.service_role.vault; then qp_hvault=yes; fi
fi
qp_hagree=${qp_kv[gql.http.agrees_with_sql]:-unknown}
qp_warn=""
for qp_role in anon authenticated service_role; do
  qp_path=""; qp_unk=""
  if { [[ $qp_rest_net == yes ]] && { qp_reads net.http_request_queue "$qp_role" || qp_reads net._http_response "$qp_role"; }; } \
    || { [[ $qp_rest_vault == yes ]] && { qp_reads vault.decrypted_secrets "$qp_role" || qp_reads vault.secrets "$qp_role"; }; }; then qp_path+=", REST"; fi
  # GraphQL, in this order: a path in SQL; no endpoint the role may run (or no role): none; else not measured where it
  # did not answer, a control is blind, or (anon, authenticated) HTTP does not agree; then the API's own search path
  if qp_true "gql.$qp_role.queue" || qp_true "gql.$qp_role.answers" || qp_true "gql.$qp_role.vault"; then qp_path+=", GraphQL"
  elif ! [[ ${qp_kv[gql.$qp_role.execute]:-} =~ ^(false|absent|no_role)$ ]]; then
    qp_gu=no
    if ! qp_true "gql.$qp_role.answered" || [[ $qp_blind_svc == yes ]]; then qp_gu=yes
    elif [[ $qp_role != service_role ]] && [[ $qp_blind_net == yes || $qp_hagree == false ]]; then qp_gu=yes; fi
    qp_t5=""
    if [[ $qp_hok == yes && $qp_hagree != true ]]; then
      if [[ $qp_role == service_role ]]; then
        if [[ $qp_hnet == yes && $qp_hvault == yes ]]; then qp_t5="net and vault"; elif [[ $qp_hnet == yes ]]; then qp_t5=net; elif [[ $qp_hvault == yes ]]; then qp_t5=vault; fi
      elif [[ $qp_hnet == yes ]] && { qp_true gql.anon.queue_if_net_on_path || qp_true gql.anon.answers_if_net_on_path; }; then qp_t5=net; fi
    fi
    if [[ -n $qp_t5 ]]; then qp_path+=", GraphQL ($qp_t5 on the API's path)"
    elif [[ $qp_gu == yes ]]; then qp_unk+=", GraphQL"
    elif [[ $qp_hok != yes || $qp_hagree != true ]]; then qp_unk+=", the API's search path"; fi
  fi
  if [[ $qp_role == service_role ]]; then
    qp_fns=${qp_kv[fn.exposed.service_role.names]:-}
    if [[ $qp_fns =~ ^[a-z_][a-z0-9_]*(,[a-z_][a-z0-9_]*)*$ && $qp_fns != none ]]; then
      for qp_f in ${qp_fns//,/ }; do
        if [[ $QP_OURS != *" $qp_f "* ]]; then qp_path+=", a function"; break; fi
      done
    elif [[ $qp_fns != none ]]; then qp_unk+=", functions"; fi
  else
    if qp_true "fn.exposed.definer.$qp_role.any" || qp_true "fn.exposed.invoker.$qp_role.any" || qp_true "ext.exposed.$qp_role.any"; then qp_path+=", a function"
    elif ! { qp_bool "fn.exposed.definer.$qp_role.any" && qp_bool "fn.exposed.invoker.$qp_role.any" && qp_bool "ext.exposed.$qp_role.any"; }; then qp_unk+=", functions"; fi
  fi
  if qp_true "view.exposed.$qp_role.any"; then qp_path+=", a view"
  elif ! qp_bool "view.exposed.$qp_role.any"; then qp_unk+=", views"; fi
  qp_pub=no; qp_pubk=yes
  qp_bool pub.for_all_tables || qp_pubk=no
  for qp_obj in net.http_request_queue net._http_response vault.decrypted_secrets vault.secrets cron.job; do
    qp_bool "pub.$qp_obj.included" || qp_pubk=no
    if { qp_true "pub.$qp_obj.included" || qp_true pub.for_all_tables; } && qp_reads "$qp_obj" "$qp_role"; then qp_pub=yes; fi
  done
  if [[ $qp_pub == yes ]]; then qp_path+=", a publication"
  elif [[ $qp_pubk != yes ]]; then qp_unk+=", publications"; fi
  if [[ -n $qp_path ]]; then qp_line="verdict: $qp_role, a path through the API: ${qp_path#, }"; else qp_line="verdict: $qp_role, a path through the API: none found"; fi
  if [[ -n $qp_unk ]]; then qp_line+="; not measured: ${qp_unk#, }"; fi
  echo "$qp_line"
  if [[ -n $qp_path && $qp_role != service_role ]]; then qp_warn+="; $qp_role: ${qp_path#, }"; fi
done
qp_dyn=${qp_kv[fn.exposed.dynamic_sql.anon_or_authenticated.count]:-}
if [[ $qp_dyn =~ ^[1-9][0-9]*$ ]]; then echo "verdict: functions that run dynamic SQL and that anon or authenticated may run: $qp_dyn (each to be read)"; fi
if [[ ${qp_kv[gql.http.agrees_with_sql]:-} == false ]]; then echo "verdict: GraphQL over HTTP does not agree with the measure in SQL: its lines for anon and authenticated are not trusted"; fi
if [[ -n $qp_warn ]]; then
  echo "::warning title=Path through the API::${qp_warn#; }; the owner is to be told at once (S-4)"
fi
exit 0
