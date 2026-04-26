#!/bin/bash
set -euo pipefail

APP_ROOT="${APP_ROOT:-/var/www/glamsync.app}"
BACKEND_DIR="$APP_ROOT/backend"
FRONTEND_DIR="$APP_ROOT/frontend"
LOGS_DIR="$APP_ROOT/logs"

ECOSYSTEM_FILE="${ECOSYSTEM_FILE:-/var/www/ecosystem.config.js}"
REPOSITORY_URL="${REPOSITORY_URL:-https://github.com/hello-sanjoyc/glamsync.git}"
BRANCH="${BRANCH:-main}"

BACKEND_PROCESS="${BACKEND_PROCESS:-GlamSync-API}"
FRONTEND_PROCESS="${FRONTEND_PROCESS:-GlamSync}"

echo "========================"
echo "DEPLOYMENT PROCESS START"
echo "========================"

echo ""
echo "Checking required tools"

command -v git >/dev/null 2>&1 || { echo "git not installed"; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "npm not installed"; exit 1; }
command -v node >/dev/null 2>&1 || { echo "node not installed"; exit 1; }
command -v pm2 >/dev/null 2>&1 || { echo "pm2 not installed"; exit 1; }

echo ""
echo "Preparing app root"

mkdir -p "$APP_ROOT"
mkdir -p "$LOGS_DIR/backend"
mkdir -p "$LOGS_DIR/frontend"

cd "$APP_ROOT"

echo ""
echo "Updating source code"

if [ -d "$APP_ROOT/.git" ]; then
  echo "Git repository already exists. Pulling latest code..."

  git remote set-url origin "$REPOSITORY_URL"
  git fetch origin "$BRANCH"
  git reset --hard "origin/$BRANCH"

else
  echo "App root is not a git repository."
  echo "Initializing git repo inside existing folder..."

  git init
  git branch -M "$BRANCH" || true
  git remote remove origin >/dev/null 2>&1 || true
  git remote add origin "$REPOSITORY_URL"

  git fetch origin "$BRANCH"
  git reset --hard "origin/$BRANCH"
  git clean -fd -e logs -e deploy.sh
fi

echo ""
echo "Restoring required server-only folders"

mkdir -p "$LOGS_DIR/backend"
mkdir -p "$LOGS_DIR/frontend"

[ -d "$BACKEND_DIR" ] || { echo "Backend dir not found: $BACKEND_DIR"; exit 1; }
[ -d "$FRONTEND_DIR" ] || { echo "Frontend dir not found: $FRONTEND_DIR"; exit 1; }
[ -f "$ECOSYSTEM_FILE" ] || { echo "Ecosystem file not found: $ECOSYSTEM_FILE"; exit 1; }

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

echo ""
echo "Preparing frontend"

cd "$FRONTEND_DIR"

if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi

rm -rf dist .next
npm run build

echo ""
echo "Reloading PM2 processes"

cd "$BACKEND_DIR"

if pm2 describe "$BACKEND_PROCESS" >/dev/null 2>&1; then
  pm2 reload "$BACKEND_PROCESS" --update-env
else
  pm2 start npm --name "$BACKEND_PROCESS" --cwd "$BACKEND_DIR" -- start
fi

cd "$FRONTEND_DIR"

if pm2 describe "$FRONTEND_PROCESS" >/dev/null 2>&1; then
  pm2 reload "$ECOSYSTEM_FILE" --only "$FRONTEND_PROCESS" --update-env
else
  pm2 start "$ECOSYSTEM_FILE" --only "$FRONTEND_PROCESS"
fi

pm2 save

echo ""
echo "========================"
echo "DEPLOYMENT PROCESS END"
echo "========================"

pm2 status