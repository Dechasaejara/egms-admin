/** Full document load so httpOnly cookies from server actions are visible to the next RSC request. */
export function completeLoginNavigation(nextPath: string) {
  const target = nextPath?.startsWith("/") ? nextPath : "/";
  window.location.replace(target);
}
