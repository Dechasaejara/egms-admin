import type { NextRequest } from "next/server";

const DEFAULT_UPSTREAM = "http://102.203.227.98:8082";

function keycloakUpstream() {
  return (
    process.env.EGMS_KEYCLOAK_PROXY_TARGET?.trim().replace(/\/$/, "") ||
    DEFAULT_UPSTREAM
  );
}

/** Proxy /realms/* to Keycloak when traffic reaches Next (e.g. Cloudflare → :5004). */
export async function proxyKeycloakRequest(
  request: NextRequest,
  pathSegments: string[],
) {
  const path = pathSegments.join("/");
  const upstreamUrl = `${keycloakUpstream()}/realms/${path}${request.nextUrl.search}`;
  const host = request.headers.get("host") ?? "";

  const headers = new Headers(request.headers);
  headers.delete("connection");
  headers.delete("content-length");
  if (host) {
    headers.set("host", host);
    headers.set("x-forwarded-host", host);
  }
  headers.set("x-forwarded-proto", "https");

  const init: RequestInit & { duplex?: "half" } = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
    init.duplex = "half";
  }

  const upstream = await fetch(upstreamUrl, init);
  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("transfer-encoding");
  responseHeaders.delete("connection");

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}
