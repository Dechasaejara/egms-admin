#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

HOST="${DEPLOY_HOST:?Set DEPLOY_HOST}"
PORT="${DEPLOY_PORT:-22}"
USER="${DEPLOY_USER:?Set DEPLOY_USER}"

normalize_remote_dir() {
  local raw="${1:-apps/egms-admin}"
  raw="${raw#~/}"
  raw="${raw#/}"
  if [[ "$raw" == c/Users/* ]] || [[ "$raw" == *Users/Decha/* ]]; then
    raw="apps/egms-admin"
  fi
  printf '%s' "$raw"
}

REMOTE_DIR="$(normalize_remote_dir "${DEPLOY_PATH:-apps/egms-admin}")"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=deploy-ssh.inc.sh
source "${SCRIPT_DIR}/deploy-ssh.inc.sh"
SSH_BASE=()
deploy_ssh_base_args SSH_BASE
SSH=(ssh "${SSH_BASE[@]}" "${USER}@${HOST}")

echo "=============================================="
echo " EGMS Admin deploy → ${USER}@${HOST}:${PORT}"
echo " Remote folder: ~/${REMOTE_DIR}"
echo "=============================================="
echo ""
echo "Tip: run ./scripts/setup-ssh-key.sh once to stop password prompts."
echo ""

TAR_EXCLUDES=(
  --exclude=./node_modules
  --exclude=./.next
  --exclude=./.git
  --exclude=./.debug
  --exclude=./.env.local
)

upload_tar() {
  echo "→ Upload project (1 SSH login — tar stream)"
  local remote_prep
  remote_prep="set -e
    mkdir -p \"\$HOME/${REMOTE_DIR}\"
    if [[ -f \"\$HOME/${REMOTE_DIR}/.env.local\" ]]; then
      cp \"\$HOME/${REMOTE_DIR}/.env.local\" \"\$HOME/.egms-admin.env.local.bak\"
    fi
    cd \"\$HOME/${REMOTE_DIR}\" && tar -xzf -
    if [[ -f \"\$HOME/.egms-admin.env.local.bak\" ]]; then
      mv \"\$HOME/.egms-admin.env.local.bak\" \"\$HOME/${REMOTE_DIR}/.env.local\"
    fi"
  tar -czf - "${TAR_EXCLUDES[@]}" -C "$ROOT" . | "${SSH[@]}" "${remote_prep}"
}

upload_rsync() {
  echo "→ Upload project (rsync)"
  local rsync_ssh="ssh -p ${PORT}"
  if [[ -f "${DEPLOY_KEY}" ]]; then
    rsync_ssh+=" -i ${DEPLOY_KEY} -o IdentitiesOnly=yes"
  fi
  rsync -az --delete \
    --exclude node_modules \
    --exclude .next \
    --exclude .git \
    --exclude .debug \
    --exclude .env.local \
    -e "${rsync_ssh}" \
    ./ "${USER}@${HOST}:${REMOTE_DIR}/"
}

if command -v rsync >/dev/null 2>&1; then
  upload_rsync
else
  upload_tar
fi

echo "→ Install, build, restart (1 SSH login)"
"${SSH[@]}" "set -euo pipefail
  cd \"\$HOME/${REMOTE_DIR}\"
  if [[ ! -f .env.local ]]; then
    echo 'Missing .env.local on server. See QUICK-DEPLOY.md' >&2
    exit 1
  fi
  if ! command -v npm >/dev/null 2>&1; then
    echo 'Node/npm not installed. See QUICK-DEPLOY.md Part 1.' >&2
    exit 1
  fi
  if ! npm ci; then
    echo 'npm ci failed (lock file / platform) — running npm install…'
    npm install
  fi
  npm run build
  if command -v pm2 >/dev/null 2>&1; then
    pm2 delete egms-admin 2>/dev/null || true
    pm2 start ecosystem.config.cjs --update-env
    pm2 save
  else
    echo 'pm2 not found — starting with nohup.'
    pkill -f 'next start' 2>/dev/null || true
    HOSTNAME=0.0.0.0 nohup npm start >> egms-admin.log 2>&1 &
  fi
  sleep 2
  if curl -sfI --connect-timeout 5 http://127.0.0.1:3001 >/dev/null; then
    echo 'App responds on http://127.0.0.1:3001 on the server.'
  else
    echo 'WARN: nothing responded on port 3001 — check: pm2 logs egms-admin' >&2
  fi
"

echo ""
echo "Done. Open http://${HOST}:3001 (or your NEXT_PUBLIC_APP_ORIGIN)."
