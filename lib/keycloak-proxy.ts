import type { NextRequest } from "next/server";

const DEFAULT_UPSTREAM = "http://102.203.227.98:8082";

function keycloakUpstream() {
  return (
    process.env.EGMS_KEYCLOAK_PROXY_TARGET?.trim().replace(/\/$/, "") ||
    DEFAULT_UPSTREAM
  );
}

function buildUpstreamHeaders(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const headers = new Headers();
  const accept = request.headers.get("accept");
  const contentType = request.headers.get("content-type");
  if (accept) headers.set("Accept", accept);
  if (contentType) headers.set("Content-Type", contentType);
  if (host) {
    headers.set("Host", host);
    headers.set("X-Forwarded-Host", host);
  }
  headers.set("X-Forwarded-Proto", "https");
  headers.set("X-Forwarded-For", request.headers.get("x-forwarded-for") ?? "127.0.0.1");
  return headers;
}

/** Proxy /realms/* to Keycloak when traffic reaches Next (e.g. Cloudflare → :5004). */
export async function proxyKeycloakRequest(
  request: NextRequest,
  pathSegments: string[],
) {
  const path = pathSegments.join("/");
  const upstreamBase = keycloakUpstream();
  const upstreamUrl = `${upstreamBase}/realms/${path}${request.nextUrl.search}`;

  try {
    const init: RequestInit & { duplex?: "half" } = {
      method: request.method,
      headers: buildUpstreamHeaders(request),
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
    responseHeaders.delete("content-encoding");
    responseHeaders.delete("content-length");

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json(
      {
        error: "keycloak_proxy_failed",
        message,
        upstream: upstreamBase,
        path: `/realms/${path}`,
      },
      { status: 502 },
    );
  }
}
