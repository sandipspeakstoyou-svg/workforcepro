# WorkForcePro — Ubuntu Server Deployment

Runs the full stack on one Ubuntu VPS: **Laravel API (PHP-FPM)** + **Next.js (PM2)** behind **Nginx**, with **MySQL**.

```
Internet ──▶ Nginx ┌─ YOURDOMAIN.com       → Next.js (PM2 @ :3000)
                   └─ api.YOURDOMAIN.com   → Laravel public/ (PHP-FPM)
                                              └─ MySQL (localhost)
```

## 0. DNS
Point two A-records at your server IP:
- `YOURDOMAIN.com`  → server IP
- `api.YOURDOMAIN.com` → server IP

## 1. Install the stack (Ubuntu 22.04/24.04)
```bash
sudo apt update
# PHP 8.3 + extensions for Laravel
sudo apt install -y nginx mysql-server unzip \
  php8.3-fpm php8.3-cli php8.3-mysql php8.3-mbstring php8.3-xml \
  php8.3-curl php8.3-zip php8.3-gd php8.3-bcmath
# Composer
curl -sS https://getcomposer.org/installer | php && sudo mv composer.phar /usr/local/bin/composer
# Node 20 + PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm i -g pm2
```

## 2. Upload the project
Unzip into `/var/www/workforcepro` so you have:
```
/var/www/workforcepro/backend
/var/www/workforcepro/frontend
/var/www/workforcepro/deploy
```

## 3. MySQL
```bash
sudo mysql
CREATE DATABASE workforcepro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'wfp_user'@'localhost' IDENTIFIED BY 'CHANGE_ME';
GRANT ALL PRIVILEGES ON workforcepro.* TO 'wfp_user'@'localhost';
FLUSH PRIVILEGES; EXIT;
```
Import your SQL dump:
```bash
mysql -u wfp_user -p workforcepro < your_dump.sql
```

## 4. Env files (set domain + DB before building!)
```bash
cp deploy/backend.env.example  backend/.env       # edit APP_URL, DB_*, SESSION_DOMAIN
cp deploy/frontend.env.example frontend/.env.local # edit NEXT_PUBLIC_API_URL + SITE_URL
```

## 5. Build + run everything
```bash
bash deploy/deploy.sh
```
This installs deps, generates APP_KEY, links storage, caches config, builds Next.js, and starts it under PM2 (`pm2 save && pm2 startup` makes it survive reboots).

## 6. Nginx + HTTPS
```bash
sudo cp deploy/nginx-workforcepro.conf /etc/nginx/sites-available/workforcepro
# edit the file: replace YOURDOMAIN.com + confirm php8.3-fpm.sock path
sudo ln -s /etc/nginx/sites-available/workforcepro /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
# Free SSL:
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d YOURDOMAIN.com -d www.YOURDOMAIN.com -d api.YOURDOMAIN.com
```

## Redeploy after code changes
```bash
cd /var/www/workforcepro && git pull   # or re-upload
bash deploy/deploy.sh
```

## Notes
- **NEXT_PUBLIC_* are baked at build time** — always set `frontend/.env.local` before `npm run build`.
- File uploads (logos, OG image, ID photos, docs) need `php artisan storage:link` (done by deploy.sh) and `storage/` writable by `www-data`.
- Default demo super admin: company code `PLATFORM`, email `sandip@admin.test`, password `password`. **Change it in production.**
- If you keep the DB on InfinityFree instead of local MySQL, point `DB_*` there — but a local MySQL on the same server is faster and recommended.
