import type { NextConfig } from "next";

const proxyTarget = process.env.EGMS_API_PROXY_TARGET?.trim().replace(/\/$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    optimizePackageImports: ["recharts", "oidc-client-ts", "qrcode", "leaflet"],
  },
  async rewrites() {
    if (!proxyTarget) return [];
    return [
      { source: "/api/v1/:path*", destination: `${proxyTarget}/api/v1/:path*` },
    ];
  },
};

export default nextConfig;
