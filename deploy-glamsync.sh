#!/usr/bin/env bash
set -euo pipefail

REPO_URL="https://github.com/hello-sanjoyc/glamsync.git"
APP_ROOT="/var/www/glamsync.app"
API_DIR="$APP_ROOT/code/api"
WEB_DIR="$APP_ROOT/code/web"
API_PORT="${API_PORT:-3005}"
WEB_PORT="${WEB_PORT:-3003}"
API_HEALTH_URL="${API_HEALTH_URL:-http://127.0.0.1:${API_PORT}/health/ready}"
FRONTEND_HEALTH_URL="${FRONTEND_HEALTH_URL:-http://127.0.0.1:${WEB_PORT}/}"

die() {
  echo "ERROR: $*" >&2
  exit 1
}

for command in git node pnpm pm2 curl; do
  command -v "$command" >/dev/null 2>&1 || die "$command is required"
done

echo "Deploying GlamSync"

if [ -d "$APP_ROOT/.git" ]; then
  [ -f "$API_DIR/.env" ] || die "Configure $API_DIR/.env using .env.example before updating the checkout (the old backend/.env uses incompatible settings)"
  cd "$APP_ROOT"
  git fetch origin main
  git reset --hard origin/main
elif [ -e "$APP_ROOT" ]; then
  die "$APP_ROOT exists but is not a Git checkout; move it aside before deploying"
else
  mkdir -p "$(dirname "$APP_ROOT")"
  git clone "$REPO_URL" "$APP_ROOT"
fi

for file in \
  "$API_DIR/package.json" "$API_DIR/pnpm-lock.yaml" \
  "$API_DIR/ecosystem.config.cjs" "$WEB_DIR/package.json" \
  "$WEB_DIR/pnpm-lock.yaml"; do
  [ -f "$file" ] || die "Required file missing: $file"
done
[ -f "$API_DIR/.env" ] || die "Configure $API_DIR/.env using .env.example before deploying (the old backend/.env uses incompatible settings)"

echo "Installing and building API"
cd "$API_DIR"
pnpm install --frozen-lockfile --prod=false
NODE_ENV=production pnpm build

echo "Installing and building web"
cd "$WEB_DIR"
pnpm install --frozen-lockfile --prod=false
NODE_ENV=production pnpm build

echo "Applying database migrations"
cd "$API_DIR"
NODE_ENV=production pnpm db:migrate

# Recreate the old API process so its obsolete backend/index.js path is removed.
# Only GlamSync processes are touched; the server's other PM2 apps are left alone.
for app in GlamSync GlamSync-API GlamSync-Worker GlamSync-Scheduler; do
  if pm2 describe "$app" >/dev/null 2>&1; then
    pm2 delete "$app"
  fi
done

echo "Starting API, worker, and scheduler"
HOST=127.0.0.1 PORT="$API_PORT" pm2 start "$API_DIR/ecosystem.config.cjs"

echo "Starting web"
pm2 start "$WEB_DIR/node_modules/next/dist/bin/next" \
  --name GlamSync --cwd "$WEB_DIR" \
  -- start -p "$WEB_PORT" -H 127.0.0.1

check_health() {
  local name="$1" url="$2" attempt
  for attempt in {1..10}; do
    if curl --fail --silent --show-error --max-time 3 --output /dev/null "$url"; then
      echo "$name is healthy: $url"
      return 0
    fi
    sleep 2
  done
  die "$name health check failed: $url"
}

check_health "API" "$API_HEALTH_URL"
check_health "Web" "$FRONTEND_HEALTH_URL"

pm2 jlist | node -e '
  let output = "";
  process.stdin.on("data", chunk => output += chunk);
  process.stdin.on("end", () => {
    const processes = JSON.parse(output);
    for (const name of ["GlamSync", "GlamSync-API", "GlamSync-Worker", "GlamSync-Scheduler"]) {
      if (!processes.some(process => process.name === name && process.pm2_env.status === "online")) {
        console.error(`ERROR: ${name} is not online`);
        process.exitCode = 1;
      }
    }
  });
'

pm2 save
pm2 status
echo "GlamSync deployment completed"
