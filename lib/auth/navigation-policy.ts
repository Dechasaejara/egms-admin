/** Pure rules for public auth routes (tested; used by proxy.ts). */

export function callbackHasOAuthResponse(searchParams: {
  has: (key: string) => boolean;
}): boolean {
  return (
    searchParams.has("code") ||
    searchParams.has("error") ||
    searchParams.has("error_description")
  );
}

/**
 * Skip sending users to home when they land on /callback with an OAuth response
 * even if a prior session cookie is still present (FRONTEND_AUTH callback step).
 */
export function shouldRedirectAuthenticatedCallbackHome(input: {
  isPublic: boolean;
  pathname: string;
  hasAccessCookie: boolean;
  accessUsable: boolean;
  searchParams: { has: (key: string) => boolean };
}): boolean {
  if (!input.isPublic || !input.hasAccessCookie || input.pathname !== "/callback") {
    return false;
  }
  if (callbackHasOAuthResponse(input.searchParams)) return false;
  return input.accessUsable;
}