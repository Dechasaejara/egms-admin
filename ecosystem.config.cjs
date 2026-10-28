/** pm2 start ecosystem.config.cjs — used by scripts/deploy-remote.sh */
const useTlsProxy = process.env.USE_TLS_PROXY === "1";
const internalPort =
  process.env.ADMIN_INTERNAL_PORT ||
  process.env.PORT ||
  (useTlsProxy ? "5004" : "5001");
const tlsPort = process.env.ADMIN_TLS_PORT || "5001";
const bindLocalhost = useTlsProxy || process.env.BIND_LOCALHOST === "1";
const bindHost = bindLocalhost ? "127.0.0.1" : "0.0.0.0";

/** @type {import("pm2").StartOptions[]} */
const apps = [
  {
    name: "egms-admin",
    cwd: __dirname,
    script: "node_modules/next/dist/bin/next",
    args: `start -H ${bindHost} -p ${internalPort}`,
    env: {
      NODE_ENV: "production",
      PORT: internalPort,
      HOSTNAME: bindHost,
    },
  },
];

if (useTlsProxy) {
  apps.push({
    name: "egms-admin-tls",
    cwd: __dirname,
    script: "scripts/egms-admin-tls.cjs",
    env: {
      NODE_ENV: "production",
      ADMIN_TLS_PORT: tlsPort,
      ADMIN_INTERNAL_PORT: internalPort,
      ADMIN_TLS_UPSTREAM: `http://127.0.0.1:${internalPort}`,
      ADMIN_TLS_CERT_DIR: process.env.ADMIN_TLS_CERT_DIR || `${__dirname}/.certs`,
    },
  });
}

module.exports = { apps };
