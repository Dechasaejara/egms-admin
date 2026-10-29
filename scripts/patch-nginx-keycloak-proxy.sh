#!/usr/bin/env bash
# Add /realms/ → Keycloak to an existing admin nginx site (after certbot). Run on the server.
#
#   cd ~/EGMS-Admin
#   KEYCLOAK_UPSTREAM=102.203.227.98:8082 bash scripts/patch-nginx-keycloak-proxy.sh
#
# Then patch .env.local (or re-run setup-https with SKIP_CERTBOT=1 SKIP_BUILD=0), rebuild, pm2 restart.
set -euo pipefail

DOMAIN="${DOMAIN:-admin.myportalbase.com}"
KEYCLOAK_UPSTREAM="${KEYCLOAK_UPSTREAM:-102.203.227.98:8082}"
CONF="/etc/nginx/sites-available/egms-admin"
MARKER="# EGMS Keycloak proxy"

if [[ ! -f "${CONF}" ]]; then
  echo "Missing ${CONF}. Run setup-https.sh first." >&2
  exit 1
fi

if sudo grep -q "${MARKER}" "${CONF}" 2>/dev/null; then
  echo "Keycloak location already present in ${CONF}."
  exit 0
fi

TMP="$(mktemp)"
sudo awk -v marker="${MARKER}" -v kc="${KEYCLOAK_UPSTREAM}" '
  /location \/ \{/ && !done {
    print "    " marker
    print "    location /realms/ {"
    print "        proxy_pass http://" kc "/realms/;"
    print "        proxy_http_version 1.1;"
    print "        proxy_set_header Host $host;"
    print "        proxy_set_header X-Forwarded-Host $host;"
    print "        proxy_set_header X-Forwarded-Proto https;"
    print "        proxy_set_header X-Real-IP $remote_addr;"
    print "        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;"
    print "    }"
    print ""
    done=1
  }
  { print }
' "${CONF}" > "${TMP}"
sudo cp "${TMP}" "${CONF}"
rm -f "${TMP}"

sudo nginx -t
sudo systemctl reload nginx

echo "→ Test:"
echo "  curl -sS -o /dev/null -w '%{http_code}\n' https://${DOMAIN}/realms/egms/.well-known/openid-configuration"
echo ""
echo "→ .env.local (then npm run build && pm2 restart egms-admin):"
echo "  NEXT_PUBLIC_OIDC_AUTHORITY=https://${DOMAIN}/realms/egms"
echo "  NEXT_PUBLIC_KEYCLOAK_ACCOUNT_URL=https://${DOMAIN}/realms/egms/account"
