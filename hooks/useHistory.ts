"use client";

import { useEffect } from "react";
import { useHistoryStore } from "@/store/historyStore";

export function useHistory() {
  const { history, isHydrated, hydrate, addToHistory, removeItem, clearHistory } =
    useHistoryStore();

  // Hydrate from localStorage once on first mount
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  return { history, addToHistory, clearHistory, removeItem };
}
