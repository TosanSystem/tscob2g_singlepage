#!/usr/bin/env bash
set -Eeuo pipefail

APP_DIR="/opt/tsco-gift/app"
ENV_FILE="$APP_DIR/.env.docker"
BACKUP_DIR="/var/backups/tsco-gift"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*"
}

fail() {
  log "ERROR: $*"
  exit 1
}

# 1. Validate deployment environment
[[ -d "$APP_DIR/.git" ]] || fail "Git repository not found"
[[ -f "$ENV_FILE" ]] || fail "Production environment file missing"
[[ -d "$BACKUP_DIR" && -w "$BACKUP_DIR" ]] || fail "Backup directory unavailable"

command -v docker >/dev/null || fail "Docker unavailable"
command -v curl >/dev/null || fail "curl unavailable"
command -v gzip >/dev/null || fail "gzip unavailable"

COMPOSE=(
  docker compose
  --env-file "$ENV_FILE"
  -f "$APP_DIR/docker-compose.yml"
)

# 2. Validate Git state
log "Checking production Git checkout..."

CURRENT_BRANCH=$(git -C "$APP_DIR" branch --show-current)

[[ "$CURRENT_BRANCH" == "main" ]] || fail "Production checkout is not on main"

if [[ -n "$(git -C "$APP_DIR" status --porcelain)" ]]; then
  fail "Production Git checkout has local changes. Refusing deployment."
fi

git -C "$APP_DIR" fetch origin main
git -C "$APP_DIR" pull --ff-only origin main

DEPLOY_COMMIT=$(git -C "$APP_DIR" rev-parse --short HEAD)
DEPLOY_ID="$(date -u +%Y%m%dT%H%M%SZ)-$DEPLOY_COMMIT"

log "Deploying commit: $DEPLOY_COMMIT"

# 3. Preserve the currently deployed app image
docker image inspect tscob2g-app:latest >/dev/null \
  || fail "Current production app image not found"

ROLLBACK_TAG="tscob2g-app:rollback-$DEPLOY_ID"

docker image tag tscob2g-app:latest "$ROLLBACK_TAG"

log "Previous app image preserved as $ROLLBACK_TAG"

# 4. Build new images
log "Building production images..."

cd "$APP_DIR"

"${COMPOSE[@]}" build db-init app

# 5. Backup database before migrations
BACKUP_FILE="$BACKUP_DIR/$DEPLOY_ID.sql.gz"
BACKUP_TMP="$BACKUP_FILE.tmp"

cleanup() {
  rm -f "$BACKUP_TMP"
}

trap cleanup EXIT

log "Creating database backup..."

docker exec app-db-1 sh -c '
  MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump \
    --single-transaction \
    --routines \
    --triggers \
    --events \
    --hex-blob \
    --no-tablespaces \
    -uroot "$MYSQL_DATABASE"
' | gzip -c > "$BACKUP_TMP"

[[ -s "$BACKUP_TMP" ]] || fail "Backup file is empty"

gzip -t "$BACKUP_TMP"

chmod 640 "$BACKUP_TMP"
mv "$BACKUP_TMP" "$BACKUP_FILE"

log "Database backup completed: $BACKUP_FILE"

# 6. Run Prisma migrations and guarded seed
log "Running database initialization..."

"${COMPOSE[@]}" up --no-build db-init

log "Database initialization completed."

# 7. Start the application
log "Starting application..."

"${COMPOSE[@]}" up -d --no-build app

# 8. Verify application health
log "Waiting for application health..."

HEALTHY=false

for attempt in $(seq 1 30); do
  if curl -fsS http://127.0.0.1:3000/api/health >/dev/null; then
    HEALTHY=true
    break
  fi

  sleep 5
done

[[ "$HEALTHY" == "true" ]] || fail \
  "Health check failed. Previous app image: $ROLLBACK_TAG. Backup: $BACKUP_FILE"

log "Deployment successful."
log "Commit: $DEPLOY_COMMIT"
log "Rollback image: $ROLLBACK_TAG"
log "Database backup: $BACKUP_FILE"

"${COMPOSE[@]}" ps
