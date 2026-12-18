"use client";

import { useCallback, useMemo, type ReactNode } from "react";
import {
  ToastProvider as AgencyToastProvider,
  useToast as useAgencyToast,
} from "@dechasaejara/react";

export type ToastKind = "ok" | "error";

type ToastContextValue = {
  show: (message: string, kind: ToastKind) => void;
};

export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <AgencyToastProvider position="bottom-right" defaultDuration={4500}>
      {children}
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
