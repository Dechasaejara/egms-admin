#!/usr/bin/env bash
# Run ON THE ADMIN SERVER (needs sudo). Terminates TLS for the admin UI and patches .env.local.
#
#   cd ~/EGMS-Admin
#   bash scripts/setup-https.sh
#
# Optional env:
#   DOMAIN=admin.myportalbase.com   (default)
#   APP_ROOT=$PWD                   (default: repo root when run from scripts/..)
#   UPSTREAM_PORT=5001              (Next.js / pm2 listen port)
#   CERTBOT_EMAIL=you@example.com   (for non-interactive Let's Encrypt)
#   SKIP_CERTBOT=1                  (nginx HTTP only — run certbot yourself later)
#   SKIP_ENV=1                      (do not patch .env.local)
#   SKIP_BUILD=1                    (do not npm run build / pm2 restart)
set -euo pipefail

DOMAIN="${DOMAIN:-admin.myportalbase.com}"
UPSTREAM_PORT="${UPSTREAM_PORT:-5001}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_ROOT="${APP_ROOT:-$(cd "${SCRIPT_DIR}/.." && pwd)}"
CONF_NAME=egms-admin
TEMPLATE="${SCRIPT_DIR}/nginx-egms-admin-https.conf.template"
ORIGIN="https://${DOMAIN}"

if [[ ! -f "${TEMPLATE}" ]]; then
  echo "Missing ${TEMPLATE}" >&2
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "curl is required." >&2
  exit 1
fi

echo "=============================================="
echo " EGMS Admin HTTPS setup"
echo " Domain:    ${DOMAIN}"
echo " Public:    ${ORIGIN}"
echo " Upstream:  http://127.0.0.1:${UPSTREAM_PORT}"
echo " App root:  ${APP_ROOT}"
echo "=============================================="
echo ""

if ! curl -sfI --connect-timeout 3 "http://127.0.0.1:${UPSTREAM_PORT}" >/dev/null; then
  echo "WARN: Nothing responded on http://127.0.0.1:${UPSTREAM_PORT}" >&2
  echo "      Start the app first: npx pm2 start ecosystem.config.cjs" >&2
  read -r -p "Continue anyway? [y/N] " ans
  [[ "${ans,,}" == "y" ]] || exit 1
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
sed -e "s/__DOMAIN__/${DOMAIN}/g" -e "s/__UPSTREAM_PORT__/${UPSTREAM_PORT}/g" "${TEMPLATE}" > "${RENDERED}"

echo "→ Preparing ACME webroot…"
sudo mkdir -p /var/www/certbot/.well-known/acme-challenge
sudo chown -R www-data:www-data /var/www/certbot 2>/dev/null || \
  sudo chown -R nginx:nginx /var/www/certbot 2>/dev/null || true

echo "→ Installing nginx site ${CONF_NAME}…"
sudo cp "${RENDERED}" "/etc/nginx/sites-available/${CONF_NAME}"
rm -f "${RENDERED}"
sudo ln -sf "/etc/nginx/sites-available/${CONF_NAME}" "/etc/nginx/sites-enabled/${CONF_NAME}"
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx

echo "→ HTTP proxy ready. Test: http://${DOMAIN}"
echo ""

if [[ "${SKIP_CERTBOT:-}" != "1" ]]; then
  echo "→ Let's Encrypt (webroot, then nginx install)…"
  CERTBOT_ARGS=(--webroot -w /var/www/certbot -d "${DOMAIN}" --non-interactive --agree-tos)
  if [[ -n "${CERTBOT_EMAIL:-}" ]]; then
    CERTBOT_ARGS+=(-m "${CERTBOT_EMAIL}")
  else
    CERTBOT_ARGS+=(--register-unsafely-without-email)
  fi
  if sudo certbot certonly "${CERTBOT_ARGS[@]}"; then
    sudo certbot install --nginx -d "${DOMAIN}" --redirect
    echo "→ HTTPS: ${ORIGIN}"
  else
    echo "WARN: certbot failed. Check DNS points ${DOMAIN} → this server and port 80 is open." >&2
    echo "      Test: curl -I http://${DOMAIN}/" >&2
    echo "      Re-run: sudo certbot certonly --webroot -w /var/www/certbot -d ${DOMAIN}" >&2
  fi
else
  echo "SKIP_CERTBOT=1 — run later: sudo certbot certonly --webroot -w /var/www/certbot -d ${DOMAIN}"
fi

upsert_env() {
  local key="$1"
  local value="$2"
  local file="$3"
  if grep -q "^${key}=" "${file}" 2>/dev/null; then
    if [[ "$(uname)" == Darwin ]]; then
      sed -i '' "s|^${key}=.*|${key}=${value}|" "${file}"
    else
      sed -i "s|^${key}=.*|${key}=${value}|" "${file}"
    fi
  else
    printf '%s=%s\n' "${key}" "${value}" >> "${file}"
  fi
}

ENV_FILE="${APP_ROOT}/.env.local"
if [[ "${SKIP_ENV:-}" != "1" ]]; then
  if [[ ! -f "${ENV_FILE}" ]]; then
    if [[ -f "${APP_ROOT}/.env.example" ]]; then
      cp "${APP_ROOT}/.env.example" "${ENV_FILE}"
    else
      echo "Missing ${ENV_FILE}. Create it first (see .env.example)." >&2
      exit 1
    fi
  fi
  BACKUP="${ENV_FILE}.bak.$(date +%Y%m%d%H%M%S)"
  cp "${ENV_FILE}" "${BACKUP}"
  echo "→ Patching ${ENV_FILE} (backup: ${BACKUP})…"
  upsert_env "PORT" "${UPSTREAM_PORT}" "${ENV_FILE}"
  upsert_env "NEXT_PUBLIC_APP_ORIGIN" "${ORIGIN}" "${ENV_FILE}"
  upsert_env "NEXT_PUBLIC_OIDC_REDIRECT_URL" "${ORIGIN}/callback" "${ENV_FILE}"
  upsert_env "NEXT_PUBLIC_OIDC_POST_LOGOUT_REDIRECT_URL" "${ORIGIN}" "${ENV_FILE}"
fi

if [[ "${SKIP_BUILD:-}" != "1" ]] && [[ -f "${APP_ROOT}/package.json" ]]; then
  echo "→ Building admin (NEXT_PUBLIC_* baked in)…"
  (cd "${APP_ROOT}" && npm run build)
  if command -v pm2 >/dev/null 2>&1; then
    (cd "${APP_ROOT}" && pm2 restart egms-admin --update-env 2>/dev/null) || \
      (cd "${APP_ROOT}" && pm2 start ecosystem.config.cjs)
    pm2 save 2>/dev/null || true
  elif [[ -x "${APP_ROOT}/node_modules/.bin/pm2" ]]; then
    (cd "${APP_ROOT}" && npx pm2 restart egms-admin --update-env 2>/dev/null) || \
      (cd "${APP_ROOT}" && npx pm2 start ecosystem.config.cjs)
    npx pm2 save 2>/dev/null || true
  else
    echo "   pm2 not found — restart the app manually after build."
  fi
fi

echo ""
echo "=============================================="
echo " Done"
echo " Open: ${ORIGIN}"
echo ""
echo " Keycloak client egms-admin (realm egms):"
echo "   Valid redirect URIs:"
echo "     ${ORIGIN}/callback"
echo "     ${ORIGIN}/silent-renew"
echo "   Web origins: ${ORIGIN}"
echo ""
echo " DNS must point ${DOMAIN} → this server's public IP."
echo " Login needs window.isSecureContext === true on ${ORIGIN}/login"
echo "=============================================="
