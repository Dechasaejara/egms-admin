#!/usr/bin/env bash
# Domain + Let's Encrypt HTTPS (nginx → Next.js on localhost).
# Replaces self-signed egms-admin-tls on :5001 when you use admin.myportalbase.com.
#
#   cd ~/EGMS-Admin
#   CERTBOT_EMAIL=you@example.com bash scripts/setup-https.sh
#
# Optional env:
#   DOMAIN=admin.myportalbase.com   (default)
#   UPSTREAM_PORT=5004              (Next.js on 127.0.0.1 only — not public)
#   CERTBOT_EMAIL=…                 (recommended)
#   SKIP_CERTBOT=1                  (nginx HTTP only)
#   SKIP_ENV=1 | SKIP_BUILD=1
set -euo pipefail

DOMAIN="${DOMAIN:-admin.myportalbase.com}"
UPSTREAM_PORT="${UPSTREAM_PORT:-5004}"
KEYCLOAK_UPSTREAM="${KEYCLOAK_UPSTREAM:-102.203.227.98:8082}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_ROOT="${APP_ROOT:-$(cd "${SCRIPT_DIR}/.." && pwd)}"
CONF_NAME=egms-admin
TEMPLATE="${SCRIPT_DIR}/nginx-egms-admin-https.conf.template"
ORIGIN="https://${DOMAIN}"
DISABLED_DIR="/etc/nginx/sites-disabled-by-egms-admin"

if [[ ! -f "${TEMPLATE}" ]]; then
  echo "Missing ${TEMPLATE}" >&2
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "curl is required." >&2
  exit 1
fi

echo "=============================================="
echo " EGMS Admin — domain HTTPS (nginx + Let's Encrypt)"
echo " Domain:    ${DOMAIN}"
echo " Public:    ${ORIGIN}"
echo " Upstream:  http://127.0.0.1:${UPSTREAM_PORT}"
echo " App root:  ${APP_ROOT}"
echo "=============================================="
echo ""

PUBLIC_IP="$(curl -sf --connect-timeout 5 ifconfig.me 2>/dev/null || true)"
DOMAIN_IP="$(getent ahostsv4 "${DOMAIN}" 2>/dev/null | awk '{print $1; exit}' || true)"
if [[ -n "${PUBLIC_IP}" && -n "${DOMAIN_IP}" && "${PUBLIC_IP}" != "${DOMAIN_IP}" ]]; then
  echo "WARN: ${DOMAIN} → ${DOMAIN_IP} but this server is ${PUBLIC_IP}. Fix DNS first." >&2
  read -r -p "Continue anyway? [y/N] " ans
  [[ "${ans,,}" == "y" ]] || exit 1
fi

PM2=(pm2)
if ! command -v pm2 >/dev/null 2>&1; then
  PM2=(npx pm2)
fi

echo "→ Stopping self-signed TLS proxy (egms-admin-tls on :5001) if present…"
(cd "${APP_ROOT}" && "${PM2[@]}" delete egms-admin-tls 2>/dev/null) || true

echo "→ Starting Next.js on 127.0.0.1:${UPSTREAM_PORT} (no USE_TLS_PROXY)…"
(cd "${APP_ROOT}" && ADMIN_INTERNAL_PORT="${UPSTREAM_PORT}" "${PM2[@]}" delete egms-admin 2>/dev/null) || true
(cd "${APP_ROOT}" && BIND_LOCALHOST=1 ADMIN_INTERNAL_PORT="${UPSTREAM_PORT}" \
  "${PM2[@]}" start ecosystem.config.cjs --update-env)
sleep 2

if ! curl -sfI --connect-timeout 5 "http://127.0.0.1:${UPSTREAM_PORT}" >/dev/null; then
  echo "ERROR: Next.js did not respond on http://127.0.0.1:${UPSTREAM_PORT}" >&2
  exit 1
fi

if command -v apt-get >/dev/null 2>&1; then
  if ! command -v nginx >/dev/null 2>&1 || ! command -v certbot >/dev/null 2>&1; then
    echo "→ Installing nginx + certbot (sudo)…"
    sudo apt-get update -qq
    sudo DEBIAN_FRONTEND=noninteractive apt-get install -y nginx certbot python3-certbot-nginx
  fi
fi

if command -v ufw >/dev/null 2>&1; then
  sudo ufw allow 80/tcp >/dev/null 2>&1 || true
  sudo ufw allow 443/tcp >/dev/null 2>&1 || true
fi

RENDERED="$(mktemp)"
sed -e "s/__DOMAIN__/${DOMAIN}/g" \
  -e "s/__UPSTREAM_PORT__/${UPSTREAM_PORT}/g" \
  -e "s/__KEYCLOAK_UPSTREAM__/${KEYCLOAK_UPSTREAM}/g" "${TEMPLATE}" > "${RENDERED}"

echo "→ Preparing ACME webroot…"
sudo mkdir -p /var/www/certbot/.well-known/acme-challenge
sudo chown -R www-data:www-data /var/www/certbot 2>/dev/null || \
  sudo chown -R nginx:nginx /var/www/certbot 2>/dev/null || true

echo "→ Installing nginx site ${CONF_NAME} (disable other port-80 sites)…"
sudo mkdir -p "${DISABLED_DIR}"
for f in /etc/nginx/sites-enabled/*; do
  [[ -e "${f}" ]] || continue
  base="$(basename "${f}")"
  [[ "${base}" == "${CONF_NAME}" ]] && continue
  echo "   disable ${base}"
  sudo mv "${f}" "${DISABLED_DIR}/${base}"
done

sudo cp "${RENDERED}" "/etc/nginx/sites-available/${CONF_NAME}"
rm -f "${RENDERED}"
sudo ln -sf "/etc/nginx/sites-available/${CONF_NAME}" "/etc/nginx/sites-enabled/${CONF_NAME}"
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

acme_ping_ok() {
  curl -sf -H "Host: ${DOMAIN}" "http://127.0.0.1/.well-known/acme-challenge/ping" 2>/dev/null
}

echo "→ ACME path check (must print: test)…"
echo test | sudo tee /var/www/certbot/.well-known/acme-challenge/ping >/dev/null
if ! acme_ping_ok | grep -q '^test$'; then
  echo "ERROR: nginx is not serving /.well-known/acme-challenge/ for Host: ${DOMAIN}." >&2
  echo "       Local probe: curl -H \"Host: ${DOMAIN}\" http://127.0.0.1/.well-known/acme-challenge/ping" >&2
  sudo nginx -T 2>/dev/null | grep -A3 'well-known' || true
  exit 1
fi
if [[ -n "${PUBLIC_IP:-}" ]]; then
  if ! curl -sf -4 --connect-timeout 5 -H "Host: ${DOMAIN}" \
    "http://${PUBLIC_IP}/.well-known/acme-challenge/ping" | grep -q '^test$'; then
    echo "WARN: Probe via public IP ${PUBLIC_IP} failed (hairpin NAT is common on the server itself)." >&2
    echo "      Ensure DNS ${DOMAIN} → ${PUBLIC_IP} and port 80 is open from the internet for Let's Encrypt." >&2
  fi
fi

echo "→ HTTP proxy OK: http://${DOMAIN}"
echo ""

if [[ "${SKIP_CERTBOT:-}" != "1" ]]; then
  echo "→ Let's Encrypt (webroot, then nginx install)…"
  CERTBOT_ARGS=(certonly --webroot -w /var/www/certbot -d "${DOMAIN}" --non-interactive --agree-tos)
  if [[ -n "${CERTBOT_EMAIL:-}" ]]; then
    CERTBOT_ARGS+=(-m "${CERTBOT_EMAIL}")
  else
    CERTBOT_ARGS+=(--register-unsafely-without-email)
  fi
  if sudo certbot "${CERTBOT_ARGS[@]}"; then
    sudo certbot install --nginx -d "${DOMAIN}" --redirect
    echo "→ HTTPS: ${ORIGIN}"
  else
    echo "WARN: certbot failed." >&2
    echo "      Re-run: sudo certbot certonly --webroot -w /var/www/certbot -d ${DOMAIN}" >&2
    exit 1
  fi
else
  echo "SKIP_CERTBOT=1 — run later: sudo certbot certonly --webroot -w /var/www/certbot -d ${DOMAIN}"
fi

upsert_env() {
  local key="$1"
  local value="$2"
  local file="$3"
  if grep -q "^${key}=" "${file}" 2>/dev/null; then
    sed -i "s|^${key}=.*|${key}=${value}|" "${file}"
  else
    printf '%s=%s\n' "${key}" "${value}" >> "${file}"
  fi
}

ENV_FILE="${APP_ROOT}/.env.local"
if [[ "${SKIP_ENV:-}" != "1" ]]; then
  if [[ ! -f "${ENV_FILE}" ]]; then
    cp "${APP_ROOT}/.env.example" "${ENV_FILE}"
  fi
  BACKUP="${ENV_FILE}.bak.$(date +%Y%m%d%H%M%S)"
  cp "${ENV_FILE}" "${BACKUP}"
  echo "→ Patching ${ENV_FILE} (backup: ${BACKUP})…"
  upsert_env "PORT" "${UPSTREAM_PORT}" "${ENV_FILE}"
  upsert_env "NEXT_PUBLIC_APP_ORIGIN" "${ORIGIN}" "${ENV_FILE}"
  upsert_env "NEXT_PUBLIC_OIDC_REDIRECT_URL" "${ORIGIN}/callback" "${ENV_FILE}"
  upsert_env "NEXT_PUBLIC_OIDC_POST_LOGOUT_REDIRECT_URL" "${ORIGIN}" "${ENV_FILE}"
  upsert_env "NEXT_PUBLIC_OIDC_AUTHORITY" "${ORIGIN}/realms/egms" "${ENV_FILE}"
  upsert_env "NEXT_PUBLIC_KEYCLOAK_ACCOUNT_URL" "${ORIGIN}/realms/egms/account" "${ENV_FILE}"
  upsert_env "EGMS_KEYCLOAK_PROXY_TARGET" "http://${KEYCLOAK_UPSTREAM}" "${ENV_FILE}"
fi

if [[ "${SKIP_BUILD:-}" != "1" ]] && [[ -f "${APP_ROOT}/package.json" ]]; then
  echo "→ Building admin (NEXT_PUBLIC_* baked in)…"
  (cd "${APP_ROOT}" && npm run build)
  (cd "${APP_ROOT}" && BIND_LOCALHOST=1 ADMIN_INTERNAL_PORT="${UPSTREAM_PORT}" \
    "${PM2[@]}" restart egms-admin --update-env)
  "${PM2[@]}" save 2>/dev/null || true
fi

echo ""
echo "=============================================="
echo " Done — trusted HTTPS (Let's Encrypt)"
echo " Open: ${ORIGIN}/login"
echo ""
echo " Keycloak client egms-admin:"
echo "   ${ORIGIN}/callback"
echo "   ${ORIGIN}/silent-renew"
echo "   Web origins: ${ORIGIN}"
echo "=============================================="
