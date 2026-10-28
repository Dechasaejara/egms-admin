#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=deploy-config.sh
[[ -f "${SCRIPT_DIR}/deploy-config.sh" ]] && source "${SCRIPT_DIR}/deploy-config.sh"
# shellcheck source=deploy-ssh.inc.sh
source "${SCRIPT_DIR}/deploy-ssh.inc.sh"

PORT="${DEPLOY_PORT:-2218}"
USER="${DEPLOY_USER:-egms}"
HOST="${DEPLOY_HOST:-102.213.70.114}"
KEY="${DEPLOY_KEY}"

mkdir -p "${HOME}/.ssh"
chmod 700 "${HOME}/.ssh" 2>/dev/null || true

if [[ ! -f "${KEY}" ]]; then
  echo "→ Creating ${KEY} (press Enter for no passphrase, or set one)"
  ssh-keygen -t ed25519 -f "${KEY}" -C "${USER}@${HOST}"
else
  echo "→ Key already exists: ${KEY}"
fi
chmod 600 "${KEY}" 2>/dev/null || true
chmod 644 "${KEY}.pub" 2>/dev/null || true

echo "→ Installing public key on ${USER}@${HOST}:${PORT} (password asked once)"
ssh-copy-id -i "${KEY}.pub" -p "${PORT}" -o IdentitiesOnly=yes "${USER}@${HOST}"

ensure_deploy_ssh_config

echo "→ Testing login with explicit key (should not ask for password)"
if ssh -p "${PORT}" -i "${KEY}" -o IdentitiesOnly=yes -o BatchMode=yes "${USER}@${HOST}" "echo SSH key login OK"; then
  echo "Done. Deploy with: source scripts/deploy-config.sh && ./scripts/deploy-remote.sh"
  exit 0
fi

echo ""
echo "Key is on the server but login still failed. Fix permissions on the server (password once):"
echo "  ssh -p ${PORT} -i \"${KEY}\" ${USER}@${HOST} 'chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys'"
echo "Then run this script again (or deploy directly)."
