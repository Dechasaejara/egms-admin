#!/usr/bin/env node
/**
 * Terminates TLS on ADMIN_TLS_PORT and forwards to Next.js (ADMIN_INTERNAL_PORT).
 * Same pattern as egms-tax-tls — enables crypto.subtle / OIDC PKCE over HTTPS on the IP.
 */
"use strict";

const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const path = require("node:path");

const TLS_PORT = Number(process.env.ADMIN_TLS_PORT || process.env.TLS_PORT || 5001);
const upstreamBase =
  process.env.ADMIN_TLS_UPSTREAM ||
  process.env.TLS_UPSTREAM ||
  `http://127.0.0.1:${process.env.ADMIN_INTERNAL_PORT || 5004}`;
const certDir =
  process.env.ADMIN_TLS_CERT_DIR ||
  process.env.TLS_CERT_DIR ||
  path.join(__dirname, "..", ".certs");

const upstream = new URL(upstreamBase);
const keyPath = path.join(certDir, "key.pem");
const certPath = path.join(certDir, "cert.pem");

function forward(clientReq, clientRes) {
  const headers = { ...clientReq.headers };
  headers.host = upstream.host;

  const proxyReq = http.request(
    {
      hostname: upstream.hostname,
      port: upstream.port || 80,
      path: clientReq.url,
      method: clientReq.method,
      headers,
    },
    (proxyRes) => {
      clientRes.writeHead(proxyRes.statusCode ?? 502, proxyRes.headers);
      proxyRes.pipe(clientRes);
    },
  );

  proxyReq.on("error", (err) => {
    clientRes.writeHead(502, { "Content-Type": "text/plain" });
    clientRes.end(`Bad gateway: ${err.message}`);
  });

  clientReq.pipe(proxyReq);
}

const server = https.createServer(
  {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
  },
  forward,
);

server.listen(TLS_PORT, "0.0.0.0", () => {
  // eslint-disable-next-line no-console
  console.log(`egms-admin-tls: https://0.0.0.0:${TLS_PORT} → ${upstreamBase}`);
});
