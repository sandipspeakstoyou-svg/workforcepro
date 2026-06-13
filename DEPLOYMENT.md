# WorkForcePro — Deployment Guide

Supports **shared hosting** (cPanel) and **VPS** (Ubuntu + Nginx).

---

## 1. Shared hosting (cPanel)

### Backend (Laravel)
1. Upload `backend/` outside or inside `public_html`. Point the domain/subdomain document root to `backend/public`.
2. Create a MySQL database + user in cPanel; grant all privileges.
3. Set `backend/.env`:
   ```
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://api.yourdomain.com
   DB_DATABASE=..., DB_USERNAME=..., DB_PASSWORD=...
   OTP_DEV_MODE=false
   QUEUE_CONNECTION=database
   RAZORPAY_KEY=..., RAZORPAY_SECRET=...
   ```
4. If you cannot run Composer on the host, run `composer install --no-dev --optimize-autoloader` locally and upload `vendor/`.
5. Via SSH or a one-off script/route, run:
   ```
   php artisan key:generate
   php artisan migrate --force --seed
   php artisan storage:link
   php artisan config:cache && php artisan route:cache
   ```
   (No SSH? Use cPanel "Terminal" or a temporary artisan-runner route, then remove it.)
6. **Queues & schedule** via cPanel Cron:
   ```
   * * * * * cd /home/USER/backend && php artisan schedule:run >> /dev/null 2>&1
   * * * * * cd /home/USER/backend && php artisan queue:work --stop-when-empty >> /dev/null 2>&1
   ```

### Frontend (Next.js)
- If Node is available: `npm ci && npm run build && npm run start` under a Node app (Passenger/cPanel "Setup Node.js App"), or
- Static export: set API URL at build time and host the `out/` build, or deploy the frontend to Vercel/Netlify pointing `NEXT_PUBLIC_API_URL` at your API domain.

---

## 2. VPS (Ubuntu 22.04 + Nginx + PHP-FPM)

```bash
# Packages
sudo apt update && sudo apt install -y nginx php8.2-fpm php8.2-mysql php8.2-mbstring \
  php8.2-xml php8.2-curl php8.2-zip php8.2-gd php8.2-bcmath php8.2-intl mysql-server unzip
# Composer + Node
curl -sS https://getcomposer.org/installer | php && sudo mv composer.phar /usr/local/bin/composer
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs
```

### Backend
```bash
cd /var/www/workforcepro/backend
composer install --no-dev --optimize-autoloader
cp .env .env   # set production values (see above)
php artisan key:generate
php artisan migrate --force --seed
php artisan storage:link
php artisan config:cache && php artisan route:cache && php artisan event:cache
```

Nginx server block (API):
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;
    root /var/www/workforcepro/backend/public;
    index index.php;
    location / { try_files $uri $uri/ /index.php?$query_string; }
    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.2-fpm.sock;
    }
    location ~ /\.(?!well-known).* { deny all; }
}
```

Queue worker via systemd (`/etc/systemd/system/workforcepro-queue.service`):
```ini
[Unit]
Description=WorkForcePro queue worker
After=network.target
[Service]
User=www-data
Restart=always
ExecStart=/usr/bin/php /var/www/workforcepro/backend/artisan queue:work --sleep=3 --tries=3
[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl enable --now workforcepro-queue
# Scheduler
( crontab -l; echo "* * * * * cd /var/www/workforcepro/backend && php artisan schedule:run >> /dev/null 2>&1" ) | crontab -
```

### Frontend
```bash
cd /var/www/workforcepro/frontend
npm ci && npm run build
pm2 start "npm run start" --name workforcepro-web   # or systemd
```
Nginx reverse-proxy `app.yourdomain.com` → `http://127.0.0.1:3000`.

### TLS
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com -d app.yourdomain.com
```

---

## 3. Production checklist
- [ ] `APP_DEBUG=false`, `OTP_DEV_MODE=false`, strong `APP_KEY`
- [ ] Real SMS/email gateway wired in `OtpService::dispatch()`
- [ ] Razorpay **live** keys + webhook for `payment.captured`
- [ ] `php artisan config:cache route:cache` after every deploy
- [ ] Database backups + `storage/` backups (uploaded documents)
- [ ] HTTPS enforced; `SANCTUM_STATEFUL_DOMAINS` / CORS set to the frontend domain
- [ ] Queue worker + scheduler running
