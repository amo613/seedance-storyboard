import { create } from "zustand";
import type { HistoryItem } from "@/lib/types";

const HISTORY_KEY = "seedance_history";
const MAX_HISTORY = 50;

function persist(items: HistoryItem[]) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {}
}

interface HistoryState {
  history: HistoryItem[];
  isHydrated: boolean;
  hydrate: () => void;
  addToHistory: (item: HistoryItem) => void;
  removeItem: (id: string) => void;
  clearHistory: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  history: [],
  isHydrated: false,

  hydrate: () => {
    if (get().isHydrated) return;
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const history: HistoryItem[] = raw ? JSON.parse(raw) : [];
      set({ history, isHydrated: true });
    } catch {
      set({ isHydrated: true });
    }
  },

  addToHistory: (item) =>
    set((s) => {
      const history = [item, ...s.history].slice(0, MAX_HISTORY);
      persist(history);
      return { history };
    }),

  removeItem: (id) =>
    set((s) => {
      const history = s.history.filter((h) => h.id !== id);
      persist(history);
      return { history };
    }),

  clearHistory: () => {
    try { localStorage.removeItem(HISTORY_KEY); } catch {}
    set({ history: [] });
  },
}));
