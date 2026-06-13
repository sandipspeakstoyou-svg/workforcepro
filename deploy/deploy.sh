#!/usr/bin/env bash
# WorkForcePro — first-time deploy / redeploy helper for Ubuntu.
# Run from the project root:  bash deploy/deploy.sh
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
echo "==> Project root: $ROOT"

# ---------- Backend (Laravel) ----------
cd "$ROOT/backend"
echo "==> Installing PHP dependencies"
composer install --no-dev --optimize-autoloader

[ -f .env ] || cp ../deploy/backend.env.example .env
grep -q "^APP_KEY=base64" .env || php artisan key:generate

# DB already imported via SQL dump → skip migrate. To run migrations instead, uncomment:
# php artisan migrate --force

echo "==> Linking storage + caching config"
php artisan storage:link || true
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Web server must own writable dirs
sudo chown -R www-data:www-data storage bootstrap/cache || true
chmod -R 775 storage bootstrap/cache || true

# ---------- Frontend (Next.js) ----------
cd "$ROOT/frontend"
[ -f .env.local ] || cp ../deploy/frontend.env.example .env.local
echo "==> Installing Node dependencies + building"
npm ci
npm run build

echo "==> (Re)starting frontend with PM2"
pm2 startOrReload "$ROOT/deploy/ecosystem.config.js"
pm2 save

echo "==> Done. Reload Nginx if config changed:  sudo nginx -t && sudo systemctl reload nginx"
