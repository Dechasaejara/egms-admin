# Source after deploy-config.sh. Picks SSH identity for deploy scripts.
DEPLOY_KEY="${DEPLOY_KEY:-${HOME}/.ssh/id_ed25519}"

deploy_ssh_base_args() {
  # Nameref needs Bash 4.3+; Git Bash supports it. Fallback fills _args array.
  local _args=()
  _args=(-p "${DEPLOY_PORT:-2218}")
  if [[ -f "${DEPLOY_KEY}" ]]; then
    _args+=(-i "${DEPLOY_KEY}" -o IdentitiesOnly=yes)
  fi
  if [[ -n "${1:-}" ]] && declare -p "$1" &>/dev/null; then
    local -n _out=$1
    _out=("${_args[@]}")
  else
    printf '%s\n' "${_args[@]}"
  fi
}

deploy_ssh_config_snippet() {
  cat <<EOF

Host egms-admin-deploy
  HostName ${DEPLOY_HOST:-102.213.70.114}
  Port ${DEPLOY_PORT:-2218}
  User ${DEPLOY_USER:-egms}
  IdentityFile ${DEPLOY_KEY}
  IdentitiesOnly yes
EOF
}

ensure_deploy_ssh_config() {
  local cfg="${HOME}/.ssh/config"
  mkdir -p "${HOME}/.ssh"
  if [[ -f "${cfg}" ]] && grep -q 'Host egms-admin-deploy' "${cfg}" 2>/dev/null; then
    return 0
  fi
  echo "→ Adding Host egms-admin-deploy to ${cfg}"
  deploy_ssh_config_snippet >> "${cfg}"
  chmod 600 "${cfg}" 2>/dev/null || true
}
