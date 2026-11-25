import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_HEADER,
  AUTH_PROVIDER_COOKIE,
  ORG_COOKIE,
  REFRESH_COOKIE,
  ACCESS_REFRESH_LEEWAY_SECONDS,
  REFRESH_MAX_AGE,
  accessCookieMaxAge,
  authProviderCookieOptions,
  tokenCookieOptions,
  type AuthProviderKind,
} from "@/lib/auth-cookies";
import {
  accessValidForGateway,
  isAccessTokenExpired,
  isAccessTokenUsable,
} from "@/lib/auth/access-token";
import { shouldRedirectAuthenticatedCallbackHome } from "@/lib/auth/navigation-policy";
import { refreshSessionTokens } from "@/lib/auth/refresh-coordinator";
import { resolveRefreshProvider } from "@/lib/auth/token-kind";

const PUBLIC_PATHS = ["/login", "/callback", "/auth/callback", "/silent-renew"];

function redirectLoopbackToLocalhost(request: NextRequest) {
  if (request.headers.get("x-forwarded-proto") === "https") return null;
  const host = request.headers.get("host") ?? "";
  if (!host.startsWith("127.0.0.1:")) return null;
  const url = request.nextUrl.clone();
  url.hostname = "localhost";
  return NextResponse.redirect(url, 308);
}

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
  response.cookies.delete(AUTH_PROVIDER_COOKIE);
  response.cookies.delete(ORG_COOKIE);
}

function applyTokens(
  response: NextResponse,
  tokens: {
    accessToken: string;
    refreshToken?: string;
    expiresIn: number;
  },
  provider: AuthProviderKind,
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
  response.cookies.set(AUTH_PROVIDER_COOKIE, provider, authProviderCookieOptions());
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
  return isAccessTokenExpired(access, ACCESS_REFRESH_LEEWAY_SECONDS);
}

export async function proxy(request: NextRequest) {
  const loopback = redirectLoopbackToLocalhost(request);
  if (loopback) return loopback;

  const { pathname, searchParams } = request.nextUrl;
  const isPublic = isPublicPath(pathname);
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  const authProvider = request.cookies.get(AUTH_PROVIDER_COOKIE)?.value;
  const provider = resolveRefreshProvider(
    authProvider === "oidc" || authProvider === "local" ? authProvider : undefined,
    access,
  );
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete(ACCESS_HEADER);
  requestHeaders.set("x-pathname", pathname);

  if (pathname === "/login" && searchParams.get("reset") === "1") {
    const response = nextWithHeaders(requestHeaders);
    clearSessionCookies(response);
    return response;
  }

  if (!isPublic && shouldRefreshAccess(access, refresh)) {
    /**
     * Refresh in proxy so Set-Cookie lands on the response.
     * RSC/DAL cannot persist rotated refresh tokens — skipping OIDC here caused
     * invalid_grant on the next navigation and sudden logout.
     */
    const refreshAttempt = await refreshSessionTokens(refresh!, { provider });
    if (refreshAttempt.ok) {
      requestHeaders.set(ACCESS_HEADER, refreshAttempt.tokens.accessToken);
      const response = nextWithHeaders(requestHeaders);
      applyTokens(response, refreshAttempt.tokens, provider);
      return response;
    }
    /** Rotation race or blip — keep going while the access JWT is still usable. */
    if (access && accessValidForGateway(access)) {
      requestHeaders.set(ACCESS_HEADER, access);
      return nextWithHeaders(requestHeaders);
    }
    if (refreshAttempt.reason === "invalid") {
      const response = loginRedirect(request, true);
      clearSessionCookies(response);
      return response;
    }
    /** Transient IdP/gateway failure with a dead access token — do not wipe the session. */
    if (refresh) {
      return nextWithHeaders(requestHeaders);
    }
    return loginRedirect(request, false);
  }

  if (!isPublic && !access && !refresh) {
    return loginRedirect(request);
  }

  if (
    shouldRedirectAuthenticatedCallbackHome({
      isPublic,
      pathname,
      hasAccessCookie: Boolean(access),
      accessUsable: access ? isAccessTokenUsable(access, 30) : false,
      searchParams,
    })
  ) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  if (isPublic && access && pathname === "/login" && !isAccessTokenExpired(access)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return nextWithHeaders(requestHeaders);
}

export const config = {
  matcher: [
    "/((?!api|realms|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
