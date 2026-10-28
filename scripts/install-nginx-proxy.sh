#!/usr/bin/env bash
# Run on the SERVER (or via one SSH command from docs). Needs sudo.
set -euo pipefail

APP_ROOT="${1:-$HOME/apps/egms-admin}"
CONF_NAME=egms-admin
SRC="${APP_ROOT}/docs/nginx-egms-admin.conf.example"
DEST="/etc/nginx/sites-available/${CONF_NAME}"

if [[ ! -f "${SRC}" ]]; then
  echo "Missing ${SRC}. Deploy the app first." >&2
  exit 1
fi

sudo cp "${SRC}" "${DEST}"
sudo ln -sf "${DEST}" "/etc/nginx/sites-enabled/${CONF_NAME}"
sudo nginx -t
sudo systemctl reload nginx
echo "Nginx now proxies http://$(hostname -I | awk '{print $1}')/ → http://127.0.0.1:5001"
echo "Update .env.local to http://102.213.70.114 (no :5001), then redeploy (npm run build)."
