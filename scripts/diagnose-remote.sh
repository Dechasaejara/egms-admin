#!/usr/bin/env bash
# Run from repo: source scripts/deploy-config.sh && ./scripts/diagnose-remote.sh
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=deploy-config.sh
source "${SCRIPT_DIR}/deploy-config.sh"
# shellcheck source=deploy-ssh.inc.sh
source "${SCRIPT_DIR}/deploy-ssh.inc.sh"

REMOTE_DIR="${DEPLOY_PATH:-apps/egms-admin}"
SSH_BASE=()
deploy_ssh_base_args SSH_BASE
SSH=(ssh "${SSH_BASE[@]}" "${DEPLOY_USER}@${DEPLOY_HOST}")

echo "Diagnosing ${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_PORT} …"
"${SSH[@]}" "set +e
  APP=\$HOME/${REMOTE_DIR}
  echo '=== pm2 ==='
  pm2 status 2>/dev/null || echo 'pm2 missing'
  echo '=== port 3001 ==='
  ss -tlnp 2>/dev/null | grep 3001 || netstat -tlnp 2>/dev/null | grep 3001 || echo 'nothing listening on 3001'
  echo '=== curl localhost ==='
  curl -sI --connect-timeout 3 http://127.0.0.1:3001 | head -5
  echo '=== .next build ==='
  test -d \"\$APP/.next\" && echo OK || echo MISSING — run deploy again
  test -f \"\$APP/.env.local\" && echo '.env.local OK' || echo '.env.local MISSING'
  echo '=== pm2 logs (last 20 lines) ==='
  pm2 logs egms-admin --lines 20 --nostream 2>/dev/null
  echo '=== firewall (may need sudo) ==='
  sudo ufw status 2>/dev/null | head -5 || echo 'ufw not available or no sudo'
  echo ''
  echo 'If curl works on server but browser fails: open TCP 3001 on firewall / security group.'
  echo 'If nothing on 3001: redeploy with latest ecosystem.config.cjs (pm2 start).'
"
