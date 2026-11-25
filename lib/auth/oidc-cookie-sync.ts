import { oidcStorageNamespace } from "@/lib/auth/oidc-storage-namespace";

const SYNC_KEY = `${oidcStorageNamespace()}_cookie_sync_at`;
const MIN_INTERVAL_MS = 60_000;

export function shouldSyncOidcCookies(force = false) {
  if (typeof window === "undefined") return true;
  if (force) {
    sessionStorage.setItem(SYNC_KEY, String(Date.now()));
    return true;
  }
  const raw = sessionStorage.getItem(SYNC_KEY);
  const last = raw ? Number(raw) : 0;
  if (!Number.isFinite(last) || Date.now() - last >= MIN_INTERVAL_MS) {
    sessionStorage.setItem(SYNC_KEY, String(Date.now()));
    return true;
  }
  return false;
}

export function clearOidcCookieSyncThrottle() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SYNC_KEY);
}
