import { oidcStorageNamespace } from "@/lib/auth/oidc-storage-namespace";

const NS = oidcStorageNamespace();

export const OIDC_CALLBACK_LOCK_KEY = `${NS}_callback`;
export const OIDC_CALLBACK_NEXT_KEY = `${NS}_callback_next`;

const RESUME_ATTEMPT_KEY = `${NS}_resume_attempt`;
/** Prevent login ↔ resume ↔ home UI loops when cookies did not stick. */
export const OIDC_RESUME_COOLDOWN_MS = 15_000;

export function oidcCallbackUrlHasAuthResponse() {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return (
    params.has("code") ||
    params.has("error") ||
    params.has("error_description")
  );
}

export function clearOidcCallbackSessionLock() {
  try {
    sessionStorage.removeItem(OIDC_CALLBACK_LOCK_KEY);
    sessionStorage.removeItem(OIDC_CALLBACK_NEXT_KEY);
  } catch {
    /* private mode */
  }
}

export function shouldAttemptOidcResume() {
  if (typeof window === "undefined") return true;
  try {
    /** Soft proxy/DAL bounce — always allow silent renew even inside cooldown. */
    if (new URLSearchParams(window.location.search).get("error") === "session_renew") {
      return true;
    }
    const raw = sessionStorage.getItem(RESUME_ATTEMPT_KEY);
    if (!raw) return true;
    const ts = Number(raw);
    if (!Number.isFinite(ts) || Date.now() - ts > OIDC_RESUME_COOLDOWN_MS) {
      sessionStorage.removeItem(RESUME_ATTEMPT_KEY);
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export function markOidcResumeAttempt() {
  try {
    sessionStorage.setItem(RESUME_ATTEMPT_KEY, String(Date.now()));
  } catch {
    /* private mode */
  }
}
