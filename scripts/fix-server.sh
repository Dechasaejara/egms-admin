#!/usr/bin/env bash
# Run ON THE SERVER after SSH login (needs sudo once for nginx):
#   cd ~/apps/egms-admin && bash scripts/fix-server.sh
set -euo pipefail

APP="${HOME}/apps/egms-admin"
cd "${APP}"

echo "=== 1. App on port 5001 ==="
if ! curl -sfI --connect-timeout 3 http://127.0.0.1:5001 >/dev/null 2>&1; then
  echo "Starting/rebuilding app…"
  if [[ ! -f .env.local ]]; then
    echo "ERROR: missing ${APP}/.env.local" >&2
    exit 1
  fi
  if [[ ! -d .next ]]; then
    npm install
    npm run build
  fi
  if command -v pm2 >/dev/null 2>&1; then
    pm2 delete egms-admin 2>/dev/null || true
    pm2 start ecosystem.config.cjs --update-env
    pm2 save
  else
    pkill -f 'next start' 2>/dev/null || true
    HOSTNAME=0.0.0.0 nohup npm start >> egms-admin.log 2>&1 &
  fi
  sleep 4
fi

if curl -sfI --connect-timeout 5 http://127.0.0.1:5001 >/dev/null; then
  echo "OK: Next responds on 127.0.0.1:5001"
  curl -sI http://127.0.0.1:5001 | head -3
else
  echo "FAIL: nothing on 127.0.0.1:5001 — run: pm2 logs egms-admin --lines 30" >&2
  pm2 logs egms-admin --lines 20 --nostream 2>/dev/null || tail -30 egms-admin.log 2>/dev/null || true
  exit 1
fi

echo ""
echo "=== 2. Nginx proxy (port 80 → 5001) ==="
if [[ ! -f docs/nginx-egms-admin.conf.example ]]; then
  echo "ERROR: missing nginx example in ${APP}/docs/" >&2
  exit 1
fi

sudo rm -f /etc/nginx/sites-enabled/default
sudo cp docs/nginx-egms-admin.conf.example /etc/nginx/sites-available/egms-admin
sudo ln -sf /etc/nginx/sites-available/egms-admin /etc/nginx/sites-enabled/egms-admin
sudo nginx -t
sudo systemctl reload nginx

echo ""
echo "=== 3. Test via nginx (on server) ==="
curl -sI http://127.0.0.1/ | head -5

echo ""
echo "Done. From your PC open: http://102.213.70.114/"
echo "(Open TCP 5001 on the firewall if users reach the app on that port; or use nginx on port 80 only.)"
