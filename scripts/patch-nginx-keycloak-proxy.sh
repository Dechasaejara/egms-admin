#!/usr/bin/env bash
# Add /realms/ → Keycloak to every server {} in the admin nginx site (HTTP + HTTPS).
#
#   cd ~/EGMS-Admin
#   KEYCLOAK_UPSTREAM=102.203.227.98:8082 bash scripts/patch-nginx-keycloak-proxy.sh
#
# Re-run safely: removes old blocks and inserts before each `location / {`.
set -euo pipefail

DOMAIN="${DOMAIN:-admin.myportalbase.com}"
KEYCLOAK_UPSTREAM="${KEYCLOAK_UPSTREAM:-102.203.227.98:8082}"
CONF="/etc/nginx/sites-available/egms-admin"
MARKER="# EGMS Keycloak proxy"

if [[ ! -f "${CONF}" ]]; then
  echo "Missing ${CONF}. Run setup-https.sh first." >&2
  exit 1
fi

TMP="$(mktemp)"
sudo perl -0777 -pe 's/\n    '"${MARKER}"'\n    location \/realms\/ \{.*?\n    \}//gs' "${CONF}" > "${TMP}"

REALMS_BLOCK="$(cat <<EOF

    ${MARKER}
    location /realms/ {
        proxy_pass http://${KEYCLOAK_UPSTREAM}/realms/;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Host \$host;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
    }
EOF
)"

# Insert before every `location / {` (port 80 and 443 server blocks).
awk -v block="${REALMS_BLOCK}" '
  /^[[:space:]]*location \/ \{/ {
    print block
  }
  { print }
' "${TMP}" > "${TMP}.2"
sudo cp "${TMP}.2" "${CONF}"
rm -f "${TMP}" "${TMP}.2"

sudo nginx -t
sudo systemctl reload nginx

REALMS_COUNT="$(sudo grep -c 'location /realms/' "${CONF}" || true)"
ROOT_COUNT="$(sudo grep -c 'location / {' "${CONF}" || true)"
echo "→ nginx: ${REALMS_COUNT} × location /realms/ (expect ${ROOT_COUNT} server roots)"

echo "→ Test (want 200 or 307 to Keycloak — not /login):"
echo "  curl -sSI https://${DOMAIN}/realms/egms/.well-known/openid-configuration | head -5"
echo ""
echo "→ .env.local (then npm run build && pm2 restart egms-admin):"
echo "  NEXT_PUBLIC_OIDC_AUTHORITY=https://${DOMAIN}/realms/egms"
echo "  NEXT_PUBLIC_KEYCLOAK_ACCOUNT_URL=https://${DOMAIN}/realms/egms/account"
