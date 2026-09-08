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
import { fetchRefreshedTokens, isAccessTokenExpired } from "@/lib/auth-refresh";

const PUBLIC_PATHS = ["/login"];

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

function loginRedirect(request: NextRequest, reset = false) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  if (reset) url.searchParams.set("reset", "1");
  else url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

function shouldRefreshAccess(access: string | undefined, refresh: string | undefined) {
  if (!refresh) return false;
  if (!access) return true;
  return isAccessTokenExpired(access);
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

  if (!isPublic && shouldRefreshAccess(access, refresh)) {
    try {
      const tokens = await fetchRefreshedTokens(refresh!);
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

  if (isPublic && access && pathname === "/login" && !isAccessTokenExpired(access)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return nextWithHeaders(requestHeaders);
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
