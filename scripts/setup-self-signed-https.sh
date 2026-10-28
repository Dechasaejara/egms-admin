#!/usr/bin/env bash
# Self-signed HTTPS on the server IP (OIDC PKCE). Same idea as egms-tax on :5002 → :5003.
#
#   cd ~/EGMS-Admin
#   bash scripts/setup-self-signed-https.sh
#
# Optional:
#   PUBLIC_IP=102.213.70.114
#   ADMIN_TLS_PORT=5001          (browser URL port)
#   ADMIN_INTERNAL_PORT=5004     (Next.js, localhost only)
#   SKIP_BUILD=1
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_ROOT="${APP_ROOT:-$(cd "${SCRIPT_DIR}/.." && pwd)}"
TLS_PORT="${ADMIN_TLS_PORT:-5001}"
INTERNAL_PORT="${ADMIN_INTERNAL_PORT:-5004}"
CERT_DIR="${APP_ROOT}/.certs"

if [[ -z "${PUBLIC_IP:-}" ]]; then
  PUBLIC_IP="$(curl -sf --connect-timeout 5 ifconfig.me 2>/dev/null || true)"
fi
if [[ -z "${PUBLIC_IP}" ]]; then
  echo "Set PUBLIC_IP=your.server.ip and re-run." >&2
  exit 1
fi

ORIGIN="https://${PUBLIC_IP}:${TLS_PORT}"

echo "=============================================="
echo " EGMS Admin — self-signed HTTPS (IP)"
echo " Public:   ${ORIGIN}"
echo " Next.js:  http://127.0.0.1:${INTERNAL_PORT}"
echo " TLS:      0.0.0.0:${TLS_PORT}"
echo "=============================================="
echo ""

if command -v ufw >/dev/null 2>&1; then
  echo "→ Opening firewall TCP ${TLS_PORT} (if ufw is active)…"
  sudo ufw allow "${TLS_PORT}/tcp" >/dev/null 2>&1 || true
fi

mkdir -p "${CERT_DIR}"
if [[ ! -f "${CERT_DIR}/key.pem" ]]; then
  echo "→ Generating self-signed certificate (10 years)…"
  openssl req -x509 -newkey rsa:2048 -nodes \
    -keyout "${CERT_DIR}/key.pem" \
    -out "${CERT_DIR}/cert.pem" \
    -days 3650 \
    -subj "/CN=${PUBLIC_IP}" \
    -addext "subjectAltName=IP:${PUBLIC_IP}"
else
  echo "→ Using existing ${CERT_DIR}/*.pem"
fi

upsert_env() {
  local key="$1" value="$2" file="$3"
  if grep -q "^${key}=" "${file}" 2>/dev/null; then
    sed -i "s|^${key}=.*|${key}=${value}|" "${file}"
  else
    printf '%s=%s\n' "${key}" "${value}" >> "${file}"
  fi
}

ENV_FILE="${APP_ROOT}/.env.local"
if [[ ! -f "${ENV_FILE}" ]]; then
  cp "${APP_ROOT}/.env.example" "${ENV_FILE}"
fi
BACKUP="${ENV_FILE}.bak.$(date +%Y%m%d%H%M%S)"
cp "${ENV_FILE}" "${BACKUP}"
echo "→ Patching ${ENV_FILE} (backup ${BACKUP})…"
upsert_env "PORT" "${INTERNAL_PORT}" "${ENV_FILE}"
upsert_env "NEXT_PUBLIC_APP_ORIGIN" "${ORIGIN}" "${ENV_FILE}"
upsert_env "NEXT_PUBLIC_OIDC_REDIRECT_URL" "${ORIGIN}/callback" "${ENV_FILE}"
upsert_env "NEXT_PUBLIC_OIDC_POST_LOGOUT_REDIRECT_URL" "${ORIGIN}" "${ENV_FILE}"

if [[ "${SKIP_BUILD:-}" != "1" ]]; then
  echo "→ Building (NEXT_PUBLIC_* baked in)…"
  (cd "${APP_ROOT}" && npm run build)
fi

echo "→ pm2 (USE_TLS_PROXY=1)…"
export USE_TLS_PROXY=1
export ADMIN_TLS_PORT="${TLS_PORT}"
export ADMIN_INTERNAL_PORT="${INTERNAL_PORT}"
export ADMIN_TLS_CERT_DIR="${CERT_DIR}"

PM2=(pm2)
if ! command -v pm2 >/dev/null 2>&1; then
  PM2=(npx pm2)
fi

(cd "${APP_ROOT}" && "${PM2[@]}" delete egms-admin-tls 2>/dev/null || true)
(cd "${APP_ROOT}" && "${PM2[@]}" delete egms-admin 2>/dev/null || true)
(cd "${APP_ROOT}" && USE_TLS_PROXY=1 ADMIN_TLS_PORT="${TLS_PORT}" ADMIN_INTERNAL_PORT="${INTERNAL_PORT}" ADMIN_TLS_CERT_DIR="${CERT_DIR}" \
  "${PM2[@]}" start ecosystem.config.cjs)
"${PM2[@]}" save 2>/dev/null || true

echo ""
echo "=============================================="
echo " Open: ${ORIGIN}/login"
echo " Accept the browser certificate warning once."
echo ""
echo " Keycloak client egms-admin:"
echo "   Redirect: ${ORIGIN}/callback"
echo "             ${ORIGIN}/silent-renew"
echo "   Web origins: ${ORIGIN}"
echo "   Post logout: ${ORIGIN}"
echo ""
echo " Do not use http://${PUBLIC_IP}:${TLS_PORT} for login."
echo " (Optional later: nginx + Let's Encrypt on admin.myportalbase.com)"
echo "=============================================="
