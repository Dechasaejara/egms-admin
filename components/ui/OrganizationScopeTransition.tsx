"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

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
  const [scopeListLoading, setScopeListLoading] = useState(false);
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
