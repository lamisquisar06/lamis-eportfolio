#!/usr/bin/env bash
# Runs the migration + security tests on a throwaway local PostgreSQL (no Supabase needed).
# Needs PostgreSQL 15+ binaries. Usage: bash supabase/tests/run-local.sh
set -euo pipefail
PGBIN=${PGBIN:-$(dirname "$(command -v initdb || ls /usr/lib/postgresql/*/bin/initdb | tail -1)")}
DIR=$(mktemp -d); PORT=${PORT:-5499}
"$PGBIN/initdb" -D "$DIR/data" -A trust -U postgres >/dev/null
"$PGBIN/pg_ctl" -D "$DIR/data" -o "-p $PORT -k $DIR" -l "$DIR/log" start >/dev/null; sleep 2
trap '"$PGBIN/pg_ctl" -D "$DIR/data" stop -m fast >/dev/null; rm -rf "$DIR"' EXIT
P="psql -h $DIR -p $PORT -U postgres -q -v ON_ERROR_STOP=1"
$P -f "$(dirname "$0")/supabase-shim.sql"
$P -f "$(dirname "$0")"/../migrations/*_site_cms_init.sql 2>/dev/null
OUT=$(psql -h "$DIR" -p "$PORT" -U postgres -At -f "$(dirname "$0")/security.sql" 2>&1)
echo "$OUT" | grep -E "PASS|FAIL"
if echo "$OUT" | grep -q FAIL; then echo "SECURITY TESTS FAILED"; exit 1; fi
echo "All security tests passed."
