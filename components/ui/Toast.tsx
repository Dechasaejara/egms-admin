"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import {
  ToastProvider as AgencyToastProvider,
  useToast as useAgencyToast,
} from "@dechasaejara/react";

export type ToastKind = "ok" | "error";

type ToastContextValue = {
  show: (message: string, kind: ToastKind) => void;
};

function syncToasterPopover(el: HTMLElement) {
  el.setAttribute("popover", "manual");
  const open = el.matches(":popover-open");
  if (el.childElementCount > 0) {
    if (!open) {
      try {
        el.showPopover();
      } catch {
        /* already open or unsupported */
      }
    }
    return;
  }
  if (open) {
    try {
      el.hidePopover();
    } catch {
      /* ignore */
    }
  }
}

/**
 * Native `<dialog showModal()>` uses the browser top layer (above any z-index).
 * Promote the toaster with the Popover API so success/error toasts stay visible
 * while create/edit modals are open. Toaster mounts only when toasts exist.
 */
function ToastTopLayerBridge() {
  useEffect(() => {
    let attached: HTMLElement | null = null;
    let childObserver: MutationObserver | null = null;

    const attach = (el: HTMLElement) => {
      if (attached === el) {
        syncToasterPopover(el);
        return;
      }
      attached = el;
      childObserver?.disconnect();
      syncToasterPopover(el);
      childObserver = new MutationObserver(() => syncToasterPopover(el));
      childObserver.observe(el, { childList: true });
    };

    const scan = () => {
      const el = document.querySelector<HTMLElement>(".agency-toaster");
      if (el) attach(el);
    };

    scan();
    const rootObserver = new MutationObserver(scan);
    rootObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      rootObserver.disconnect();
      childObserver?.disconnect();
      if (attached?.matches(":popover-open")) {
        try {
          attached.hidePopover();
        } catch {
          /* ignore */
        }
      }
    };
  }, []);

  return null;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <AgencyToastProvider position="top-right" defaultDuration={4500}>
      {children}
      <ToastTopLayerBridge />
    </AgencyToastProvider>
  );
}

export function useToast(): ToastContextValue {
  const { toast } = useAgencyToast();
  const show = useCallback(
    (message: string, kind: ToastKind) => {
      if (!message) return;
      toast({
        title: message,
        tone: kind === "error" ? "danger" : "success",
        duration: 4500,
      });
    },
    [toast],
  );
  return useMemo(() => ({ show }), [show]);
}
