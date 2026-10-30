const SIGNED_OUT_KEY = "egms_signed_out";

export function markOidcSignedOut() {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(SIGNED_OUT_KEY, "1");
}

export function isOidcSignedOut() {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(SIGNED_OUT_KEY) === "1";
}

export function clearOidcSignedOut() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SIGNED_OUT_KEY);
}
