const FRESH_LOGIN_KEY = "egms_fresh_login";
/** Skip OIDC cookie sync while the first post-login document load is in flight. */
export const FRESH_LOGIN_GRACE_MS = 20_000;

/** Full document load so httpOnly cookies from server actions are visible to the next RSC request. */
export function completeLoginNavigation(nextPath: string) {
  const target = nextPath?.startsWith("/") ? nextPath : "/";
  try {
    sessionStorage.setItem(FRESH_LOGIN_KEY, String(Date.now()));
  } catch {
    /* private mode */
  }
  window.location.replace(target);
}

export function isWithinFreshLoginWindow() {
  if (typeof window === "undefined") return false;
  try {
    const raw = sessionStorage.getItem(FRESH_LOGIN_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || Date.now() - ts > FRESH_LOGIN_GRACE_MS) {
      sessionStorage.removeItem(FRESH_LOGIN_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
