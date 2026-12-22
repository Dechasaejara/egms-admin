export const DETAIL_TAB_EVENT = "egms:detail-tab-select";

export function selectDetailTab(tabId: string) {
  if (typeof window === "undefined" || !tabId) return;
  window.dispatchEvent(
    new CustomEvent(DETAIL_TAB_EVENT, { detail: { tabId } }),
  );
}
