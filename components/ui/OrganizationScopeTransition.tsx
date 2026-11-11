"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";

type OrganizationScopeTransitionContextValue = {
  scopeListLoading: boolean;
  setScopeListLoading: Dispatch<SetStateAction<boolean>>;
};

const OrganizationScopeTransitionContext =
  createContext<OrganizationScopeTransitionContextValue | null>(null);

export function OrganizationScopeTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const organizationScopeKey = searchParams.get("organizationId") ?? "";
  const [scopeListLoading, setScopeListLoading] = useState(false);

  /** Shell persists on client nav — org filter only changes query, not pathname. */
  useEffect(() => {
    setScopeListLoading(false);
  }, [pathname, organizationScopeKey]);

  const value = useMemo(
    () => ({ scopeListLoading, setScopeListLoading }),
    [scopeListLoading],
  );
  return (
    <OrganizationScopeTransitionContext.Provider value={value}>
      {children}
    </OrganizationScopeTransitionContext.Provider>
  );
}

function useOrganizationScopeTransitionContext() {
  return useContext(OrganizationScopeTransitionContext);
}

export function useOrganizationScopeListLoading() {
  return useOrganizationScopeTransitionContext()?.scopeListLoading ?? false;
}

export function useSetOrganizationScopeListLoading() {
  const ctx = useOrganizationScopeTransitionContext();
  return ctx?.setScopeListLoading;
}
