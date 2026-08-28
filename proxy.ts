import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_HEADER,
  ORG_COOKIE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  accessCookieMaxAge,
  tokenCookieOptions,
} from "@/lib/auth-cookies";
import { normalizeTokens } from "@/lib/auth-tokens";

const PUBLIC_PATHS = ["/login"];
const API_BASE =
  process.env.EGMS_API_BASE_URL ?? "https://egms1.onrender.com/api/v1";

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function nextWithHeaders(requestHeaders: Headers) {
  return NextResponse.next({ request: { headers: requestHeaders } });
}

function clearSessionCookies(response: NextResponse) {
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  response.cookies.delete(ORG_COOKIE);
}

function applyTokens(
  response: NextResponse,
  tokens: {
    accessToken: string;
    refreshToken?: string;
    expiresIn: number;
  },
) {
  response.cookies.set(
    ACCESS_COOKIE,
    tokens.accessToken,
    tokenCookieOptions(accessCookieMaxAge(tokens.expiresIn)),
  );
  if (tokens.refreshToken) {
    response.cookies.set(
      REFRESH_COOKIE,
      tokens.refreshToken,
      tokenCookieOptions(REFRESH_MAX_AGE),
    );
  }
}

async function refreshFromGateway(refreshToken: string) {
  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as {
    success?: boolean;
    data?: unknown;
  };
  if (payload?.success === false) return null;
  const body =
    payload && typeof payload === "object" && "data" in payload
      ? payload.data
      : payload;
  return normalizeTokens(
    (body ?? {}) as Parameters<typeof normalizeTokens>[0],
  );
}

function loginRedirect(request: NextRequest, reset = false) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  if (reset) url.searchParams.set("reset", "1");
  else url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const isPublic = isPublicPath(pathname);
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(ACCESS_HEADER);
  requestHeaders.set("x-pathname", pathname);

  if (pathname === "/login" && searchParams.get("reset") === "1") {
    const response = nextWithHeaders(requestHeaders);
    clearSessionCookies(response);
    return response;
  }

  if (!isPublic && !access && refresh) {
    try {
      const tokens = await refreshFromGateway(refresh);
      if (tokens) {
        requestHeaders.set(ACCESS_HEADER, tokens.accessToken);
        const response = nextWithHeaders(requestHeaders);
        applyTokens(response, tokens);
        return response;
      }
    } catch {
      /* fall through to login */
    }
    const response = loginRedirect(request, true);
    clearSessionCookies(response);
    return response;
  }

  if (!isPublic && !access && !refresh) {
    return loginRedirect(request);
  }

  if (isPublic && access && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return nextWithHeaders(requestHeaders);
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
