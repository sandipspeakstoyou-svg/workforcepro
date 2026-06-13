// PM2 process manager for the Next.js frontend.
// Usage (from the frontend/ folder, after `npm run build`):
//   pm2 start ../deploy/ecosystem.config.js
//   pm2 save && pm2 startup     # auto-start on server reboot
module.exports = {
  apps: [
    {
      name: "workforcepro-web",
      cwd: "/var/www/workforcepro/frontend",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      instances: 1,
      autorestart: true,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
    },
  ],
};
