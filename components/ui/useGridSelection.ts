"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export function useGridSelection(rowIds: string[]) {
  const router = useRouter();
  const available = useMemo(() => new Set(rowIds), [rowIds]);
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);

  useEffect(() => {
    setSelectedRowIds((current) => {
      const next = current.filter((id) => available.has(id));
      return next.length === current.length ? current : next;
    });
  }, [available]);

  const clearSelection = useCallback(() => {
    setSelectedRowIds([]);
  }, []);

  const refresh = useCallback(() => {
    router.refresh();
  }, [router]);

  const afterMutation = useCallback(() => {
    clearSelection();
    refresh();
  }, [clearSelection, refresh]);

  return {
    selectedRowIds,
    onSelectionChange: setSelectedRowIds,
    clearSelection,
    refresh,
    afterMutation,
  };
}
