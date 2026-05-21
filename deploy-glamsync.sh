#!/bin/bash
set -euo pipefail

REPO_URL="https://github.com/hello-sanjoyc/glamsync.git"
WEB_ROOT="/var/www"
APP_ROOT="$WEB_ROOT/glamsync.app"
BACKEND_DIR="$APP_ROOT/backend"
FRONTEND_DIR="$APP_ROOT/frontend"
#LOG_DIR="$APP_ROOT/logs"
ECOSYSTEM_FILE="$WEB_ROOT/ecosystem.config.js"

echo "========================"
echo "DEPLOYMENT PROCESS START"
echo "========================"

# ── 1. Clone or update source code ──────────────────────────────────────────
echo ""
echo "Updating source code"

if [ -d "$APP_ROOT/.git" ]; then
  echo "  → Existing repo found — pulling latest from origin/main"
  cd "$APP_ROOT"
  git fetch origin
  git reset --hard origin/main

else
  echo "  → No repo found — cloning from $REPO_URL"
  mkdir -p "$(dirname "$APP_ROOT")"

  # Stash any existing contents (logs, configs) before wiping
  TEMP_BACKUP="/tmp/glamsync_backup_$(date +%s)"
  if [ -d "$APP_ROOT" ]; then
    echo "  → Backing up existing directory to $TEMP_BACKUP"
    cp -a "$APP_ROOT" "$TEMP_BACKUP"
    rm -rf "$APP_ROOT"
  fi

  git clone "$REPO_URL" "$APP_ROOT"
  cd "$APP_ROOT"

  # Restore logs and any local configs that were pre-existing
  if [ -d "$TEMP_BACKUP/logs" ]; then
    echo "  → Restoring logs from backup"
    cp -a "$TEMP_BACKUP/logs/." "$APP_ROOT/logs/"
  fi
fi

# ── 2. Validate expected structure ──────────────────────────────────────────
echo ""
echo "Validating project structure"
[ -d "$BACKEND_DIR" ]  || { echo "ERROR: backend dir not found: $BACKEND_DIR";   exit 1; }
[ -d "$FRONTEND_DIR" ] || { echo "ERROR: frontend dir not found: $FRONTEND_DIR"; exit 1; }
[ -f "$ECOSYSTEM_FILE" ] || { echo "ERROR: ecosystem.config.js not found: $ECOSYSTEM_FILE"; exit 1; }

# ── 3. Ensure log directories exist (survive git reset) ──────────────────────
#echo ""
#echo "Ensuring log directories"
#mkdir -p "$LOG_DIR/frontend"
#mkdir -p "$LOG_DIR/backend"
#chmod -R 755 "$LOG_DIR"

# ── 4. Backend setup ─────────────────────────────────────────────────────────
echo ""
echo "Preparing backend"
cd "$BACKEND_DIR"

if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi

if node -e "const p=require('./package.json'); process.exit(p.scripts && p.scripts.build ? 0 : 1)"; then
  npm run build
else
  echo "Backend build script not found; skipping backend build"
fi

# npx sequelize db:migrate
# npx prisma generate
# npx prisma migrate deploy

echo ""
echo "Backend setup completed"

# ── 5. Frontend setup ────────────────────────────────────────────────────────
echo ""
echo "Preparing frontend"
cd "$FRONTEND_DIR"

if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi

rm -rf .next
npm run build

# ── 6. PM2 process management ────────────────────────────────────────────────
echo ""
echo "Reloading PM2 processes"

pm2 describe GlamSync >/dev/null 2>&1 \
  && pm2 reload "$ECOSYSTEM_FILE" --only GlamSync \
  || pm2 start  "$ECOSYSTEM_FILE" --only GlamSync

pm2 describe GlamSync-API >/dev/null 2>&1 \
  && pm2 reload "$ECOSYSTEM_FILE" --only GlamSync-API \
  || pm2 start  "$ECOSYSTEM_FILE" --only GlamSync-API

pm2 save

# ── 7. Health checks ─────────────────────────────────────────────────────────
echo ""
echo "Running backend health check"
curl -sf "$API_HEALTH_URL" || { echo "ERROR: Backend health check failed"; exit 1; }

echo ""
echo "Running frontend health check"
curl -sf "$FRONTEND_HEALTH_URL" || { echo "ERROR: Frontend health check failed"; exit 1; }

echo ""
echo "========================"
echo "DEPLOYMENT PROCESS END"
echo "========================"
pm2 status