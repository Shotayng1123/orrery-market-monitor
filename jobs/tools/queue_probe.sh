#!/usr/bin/env bash
# Who may read pg_net's queue: a read-only probe, run by deploy-server in check mode (C/engine-a1.md §3.0; PM A's R-2
# and R-6, 1 Dec 2026). pg_net keeps each outgoing request, its headers with it (the cron secret every minute, the
# GitHub token of the Morning Note), in net.http_request_queue until it is sent, and the deploy of 1 Dec found that one
# of anon, authenticated and service_role may read that table, not which. This asks the database through the deploy's
# own login (SUPABASE_DB_PASSWORD), with psql, and prints fixed words, booleans, counts and role and schema names
# only: never a value, a row, a header, a host, an address, a port, a password, a key or a word of any error.
#
# What it measures (jobs/tools/queue_probe.sql): the three roles' privileges on the queue, on the answers' table, on
# Vault and on cron.job, whether each comes from the role itself, from PUBLIC or from pg_read_all_data, their USAGE on
# the schemas, who owns what, who the deploy's login is, and which schemas the API exposes (from authenticator's
# settings, or else from the status of one request to the project's API for the net profile). The transports are tried
# in this order: the pooler the CLI's link names with sslmode=verify-full (the runner's CA bundle), then require,
# then the database's own address the same two ways; the whole probe runs on the first that answers. psql runs with
# -w (it never asks for a password) and PGREQUIREAUTH=!password: a server that asks for the password in clear text is
# refused it (md5 and SCRAM go on as before); a require transport, whose certificate nobody checks, is not asked at all
# by a psql whose libpq cannot refuse (older than 16).
#
# Input from the environment only: SUPABASE_DB_PASSWORD, REF, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. For a check
# on a local stand-in: QP_POOLER_URL_FILE, QP_DIRECT_HOST, QP_DIRECT_PORT, QP_CA, QP_API_URL, QP_SQL.
# The password reaches psql only through a password file written by printf (a builtin of bash: it is on no command
# line), and the service key reaches curl only through a header file written the same way. psql, curl, jq and the CLI
# run under env -i, with PATH and an empty HOME (and psql's own settings). Every command's output goes to a file in
# one temporary folder, which is removed on every exit; only lines this file writes are printed.
# Exit 0 always (but for an error of bash itself): it is a measurement, not a gate.
set -u -o pipefail
umask 077

QP_POOLER_URL_FILE=${QP_POOLER_URL_FILE:-supabase/.temp/pooler-url}
QP_DIRECT_HOST=${QP_DIRECT_HOST:-db.${REF:-}.supabase.co}
QP_DIRECT_PORT=${QP_DIRECT_PORT:-5432}
QP_CA=${QP_CA:-/etc/ssl/certs/ca-certificates.crt}
QP_API_URL=${QP_API_URL:-${SUPABASE_URL:-}}
if [[ $0 == */* ]]; then qp_here=${0%/*}; else qp_here=.; fi
QP_SQL=${QP_SQL:-$qp_here/queue_probe.sql}

echo "queue probe: read only; it prints fixed words, booleans, counts and role and schema names, never a value"

qp_tmp=$(mktemp -d "${RUNNER_TEMP:-/tmp}/queue_probe.XXXXXXXX" 2> /dev/null) || qp_tmp=""
if [[ -z $qp_tmp || ! -d $qp_tmp ]]; then echo "no temporary folder could be made: nothing was asked"; exit 0; fi
trap 'rm -rf -- "$qp_tmp"' EXIT
trap 'exit 1' HUP INT TERM
qp_home=$qp_tmp/home
mkdir -- "$qp_home"

# ---- the filter: every key=value line is held to it before it is printed ----
# a key must be one of the keys its source writes (queue_probe.sql's, or the two this file writes from the API's
# answer) and match ^[a-z0-9_.]{1,90}$, and is taken once: a key seen again in the same run is dropped and counted (the
# first is kept). A value must be a fixed word, a number (for the two keys that are a count or a status alone), or
# (for the keys that name roles or schemas) names, each from a fixed list (Supabase's roles, and monitor_account, the
# paper portfolio's own) or else "other". Anything else is "withheld"; a line that is not key=value, or whose key is
# not one of these, is dropped and counted.
QP_WORDS=" true false absent no_role unknown not_readable not_in_settings not_asked none "
QP_ROLE_NAMES=" postgres supabase_admin cli_login_postgres supabase_read_only_user authenticator anon authenticated service_role pgbouncer supabase_auth_admin supabase_storage_admin supabase_functions_admin supabase_realtime_admin supabase_replication_admin supabase_etl_admin dashboard_user pgsodium_keyholder pgsodium_keyiduser pgsodium_keymaker monitor_account "
QP_SCHEMA_NAMES=" public graphql_public storage net vault cron extensions auth realtime graphql pgbouncer supabase_functions "
qp_r='(anon|authenticated|service_role)'
qp_rp='(anon|authenticated|service_role|public)'
qp_o='(net\.http_request_queue|net\._http_response|vault\.decrypted_secrets|vault\.secrets|cron\.job)'
QP_KEYS="^(role\.$qp_r\.(exists|rolcanlogin|bypassrls|member_pg_read_all_data)|role\.authenticator\.exists|$qp_o\.$qp_rp\.(select_any_column|select_table|direct_grant|column_grant)|schema\.(net|vault|cron)\.$qp_rp\.usage|fn\.(monitor_call|monitor_install_cron|cron_schedule)\.$qp_rp\.execute|owner\.(net\.http_request_queue|net\._http_response|supabase_migrations\.schema_migrations|fn\.monitor_call|fn\.monitor_install_cron|fn\.pf_fill)|login\.(current_user|session_user|backend_ssl|rolsuper|bypassrls)|cron\.monitor_jobs\.(count|usernames)|cron\.job\.rowsecurity|api\.exposed_schemas\.from_settings)$"
QP_API_KEYS='^api\.net_profile\.(status|schemas_listed)$'
QP_COUNT_KEYS='^(cron\.monitor_jobs\.count|api\.net_profile\.status)$'
QP_ROLE_KEYS='^(owner\..+|login\.(current_user|session_user)|cron\.monitor_jobs\.usernames)$'
QP_SCHEMA_KEYS='^api\.(exposed_schemas\.from_settings|net_profile\.schemas_listed)$'
qp_withheld=0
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
    if [[ $line != *=* ]]; then qp_withheld=$((qp_withheld + 1)); continue; fi
    key=${line%%=*}; val=${line#*=}
    if ! [[ $key =~ ^[a-z0-9_.]{1,90}$ && $key =~ $keys ]]; then qp_withheld=$((qp_withheld + 1)); continue; fi
    if [[ -n ${qp_kv[$key]+set} ]]; then qp_withheld=$((qp_withheld + 1)); continue; fi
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

qp_psql() {   # where(pooler|direct) sslmode out err [psql options...]
  local where=$1 mode=$2 out=$3 err=$4 host port user db
  shift 4
  if [[ $where == pooler ]]; then host=$qp_pool_host; port=$qp_pool_port; user=$qp_pool_user; db=$qp_pool_db
  else host=$QP_DIRECT_HOST; port=$QP_DIRECT_PORT; user=postgres; db=postgres; fi
  local -a envs=("PATH=$PATH" "HOME=$qp_home" "PGPASSFILE=$qp_tmp/pgpass" "PGHOST=$host" "PGPORT=$port" "PGUSER=$user" "PGDATABASE=$db" "PGSSLMODE=$mode" "PGCONNECT_TIMEOUT=15" "PGAPPNAME=queue_probe" "PGREQUIREAUTH=!password")
  # require is left without a root file: libpq makes require check the certificate (as verify-ca) when one is given
  if [[ $mode == verify-full ]]; then envs+=("PGSSLROOTCERT=$QP_CA"); fi
  env -i "${envs[@]}" psql -X -w -A -t -q -v ON_ERROR_STOP=0 "$@" -f "$QP_SQL" > "$out" 2> "$err"
}

qp_class() {   # err: sets qp_c from libpq's words, matched and never shown
  local err=$1
  if grep -qiE 'certificate verify failed|root certificate file|could not read root certificate|unable to get local issuer|self[- ]signed certificate' "$err"; then qp_c="certificate not trusted"
  elif grep -qiE 'does not match host name|no subjectaltname|hostname mismatch' "$err"; then qp_c="host name does not match"
  elif grep -qiE 'requested a cleartext password|authentication method requirement' "$err"; then qp_c="the server asked for the password in clear text: not sent"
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
  qp_psql "$qp_where" "$qp_mode" "$qp_tmp/id$qp_n.out" "$qp_tmp/id$qp_n.err" -v qp_identity_only=1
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

# ---- the whole probe, on the first transport that answered ----
qp_kv=()
qp_psql "${qp_first%% *}" "${qp_first#* }" "$qp_tmp/probe.out" "$qp_tmp/probe.err"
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
echo "lines withheld: $qp_withheld"

# ---- the verdict, in fixed words ----
qp_exposed=""
for qp_obj in net.http_request_queue net._http_response vault.decrypted_secrets; do
  qp_readers=""; qp_known=0; qp_absent=0
  for qp_role in anon authenticated service_role; do
    case ${qp_kv[$qp_obj.$qp_role.select_any_column]:-unknown} in
      true) qp_known=$((qp_known + 1)); qp_readers+=", $qp_role"
            if [[ $qp_role != service_role && " $qp_exposed " != *" $qp_obj "* ]]; then qp_exposed+=" $qp_obj"; fi ;;
      false) qp_known=$((qp_known + 1)) ;;
      absent) qp_absent=$((qp_absent + 1)) ;;
    esac
  done
  if [[ $qp_known -eq 0 && $qp_absent -gt 0 ]]; then echo "verdict: $qp_obj is not in the database"
  elif [[ $qp_known -eq 0 ]]; then echo "verdict: $qp_obj was not measured"
  elif [[ -n $qp_readers ]]; then echo "verdict: $qp_obj may be read (select on a column) by: ${qp_readers#, }"
  else echo "verdict: $qp_obj may be read by none of anon, authenticated, service_role"; fi
done
if [[ -n $qp_exposed ]]; then
  qp_list=${qp_exposed# }
  echo "::warning title=Exposed?::anon or authenticated may read ${qp_list// /, }; the owner is to be told at once (S-4)"
fi
exit 0
