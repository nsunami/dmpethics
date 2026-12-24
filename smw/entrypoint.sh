#!/bin/bash
set -euo pipefail

MW_DIR=/var/www/html
STATIC_LOCAL_SETTINGS=/opt/smw/LocalSettings.php

export SMW_DB_HOST="${SMW_DB_HOST:-smw-db}"
export SMW_DB_PORT="${SMW_DB_PORT:-3306}"
export SMW_DB_NAME="${SMW_DB_NAME:-smw}"
export SMW_DB_USER="${SMW_DB_USER:-smw}"
export SMW_DB_PASSWORD="${SMW_DB_PASSWORD:-smw}"
export SMW_SERVER="${SMW_SERVER:-http://localhost:8080}"
export SMW_SITE_NAME="${SMW_SITE_NAME:-DMP Ethics Wiki}"
export SMW_ADMIN_USER="${SMW_ADMIN_USER:-Verena}"
export SMW_ADMIN_PASSWORD="${SMW_ADMIN_PASSWORD:-dmpethics-local-smw-admin-password}"
export SMW_BOT_USERNAME="${SMW_BOT_USERNAME:-Verena@editbot}"
export SMW_BOT_PASSWORD="${SMW_BOT_PASSWORD:-dmpethicslocaldevbotpassword2026}"
export SMW_BOT_GRANTS="${SMW_BOT_GRANTS:-basic,editpage,createeditmovepage,delete}"

db_query() {
  php -r '
    $m = @new mysqli(
      getenv("SMW_DB_HOST"),
      getenv("SMW_DB_USER"),
      getenv("SMW_DB_PASSWORD"),
      getenv("SMW_DB_NAME"),
      (int)getenv("SMW_DB_PORT")
    );
    if ($m->connect_errno) { exit(2); }
    $r = $m->query($argv[1]);
    if ($r === false) { exit(3); }
    if ($r === true) { exit(0); }
    exit($r->num_rows > 0 ? 0 : 1);
  ' "$1"
}

echo "Waiting for SMW database..."
for _ in $(seq 1 60); do
  if db_query "SELECT 1" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
if ! db_query "SELECT 1" >/dev/null 2>&1; then
  echo "SMW database is not reachable" >&2
  exit 1
fi

cd "$MW_DIR"

if ! db_query "SHOW TABLES LIKE 'page'" >/dev/null 2>&1; then
  echo "Installing MediaWiki..."
  rm -f "$MW_DIR/LocalSettings.php"
  rm -rf /tmp/smw-install
  mkdir -p /tmp/smw-install
  php "$MW_DIR/maintenance/run.php" install \
    --confpath /tmp/smw-install \
    --dbtype mysql \
    --dbserver "$SMW_DB_HOST" \
    --dbport "$SMW_DB_PORT" \
    --dbname "$SMW_DB_NAME" \
    --dbuser "$SMW_DB_USER" \
    --dbpass "$SMW_DB_PASSWORD" \
    --installdbuser "$SMW_DB_USER" \
    --installdbpass "$SMW_DB_PASSWORD" \
    --server "$SMW_SERVER" \
    --scriptpath /smw \
    --lang en \
    --pass "$SMW_ADMIN_PASSWORD" \
    "$SMW_SITE_NAME" "$SMW_ADMIN_USER"
  rm -rf /tmp/smw-install
fi

cp "$STATIC_LOCAL_SETTINGS" "$MW_DIR/LocalSettings.php"

echo "Running MediaWiki/SMW database updates..."
php "$MW_DIR/maintenance/run.php" update --quick

bot_login="$SMW_BOT_USERNAME"
if [[ "$bot_login" == *@* ]]; then
  bot_user="${bot_login%@*}"
  bot_app="${bot_login#*@}"
  if [[ ! "$bot_user" =~ ^[A-Za-z0-9_]+$ || ! "$bot_app" =~ ^[A-Za-z0-9_]+$ ]]; then
    echo "SMW_BOT_USERNAME must have the form user@appid using letters, digits or underscores" >&2
    exit 1
  fi
  php "$MW_DIR/maintenance/run.php" createAndPromote --force "$bot_user" "$SMW_ADMIN_PASSWORD"
  # Recreate the bot password so changes to SMW_BOT_PASSWORD take effect on restart.
  db_query "DELETE bp FROM bot_passwords bp JOIN \`user\` u ON u.user_id = bp.bp_user WHERE u.user_name = '${bot_user}' AND bp.bp_app_id = '${bot_app}'"
  php "$MW_DIR/maintenance/run.php" createBotPassword \
    --appid "$bot_app" \
    --grants "$SMW_BOT_GRANTS" \
    "$bot_user" "$SMW_BOT_PASSWORD"
else
  php "$MW_DIR/maintenance/run.php" createAndPromote --force "$bot_login" "$SMW_BOT_PASSWORD"
fi

if ! php "$MW_DIR/maintenance/run.php" edit \
  --user "$SMW_ADMIN_USER" \
  --summary "Initialize Study template" \
  --createonly \
  "Template:Study" < /opt/smw/template-study.wiki >/dev/null 2>&1; then
  echo "Template:Study already exists, keeping existing content."
fi

echo "Starting MediaWiki at ${SMW_SERVER}/smw/"
exec apache2-foreground
