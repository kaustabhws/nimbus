import { create } from "zustand";
import type { ConversationDTO } from "@/types/chat";

/**
 * Client-side mirror of the user's conversations so the sidebar updates
 * instantly (new chats, titles, rename/pin/delete) without a full server
 * round-trip. Seeded from the server on load; the DB remains the source of
 * truth on hard reload.
 */
interface SidebarState {
  conversations: ConversationDTO[];
  mobileOpen: boolean;
  /** Desktop collapsed state (persisted to localStorage). */
  collapsed: boolean;

  setMobileOpen: (open: boolean) => void;
  setCollapsed: (collapsed: boolean) => void;
  toggleCollapsed: () => void;
  seed: (list: ConversationDTO[]) => void;
  /** Insert or update a conversation, keeping the list sorted. */
  upsert: (conversation: ConversationDTO) => void;
  setTitle: (id: string, title: string) => void;
  setPinned: (id: string, pinned: boolean) => void;
  remove: (id: string) => void;
  /** Bump `updatedAt` to now and re-sort (new activity floats to the top). */
  touch: (id: string) => void;
}

const COLLAPSE_KEY = "sidebar-collapsed";

function readCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(COLLAPSE_KEY) === "true";
}

function persistCollapsed(value: boolean) {
  if (typeof window !== "undefined") {
    localStorage.setItem(COLLAPSE_KEY, String(value));
  }
}

function sort(list: ConversationDTO[]): ConversationDTO[] {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export const useSidebarStore = create<SidebarState>((set) => ({
  conversations: [],
  mobileOpen: false,
  collapsed: readCollapsed(),

  setMobileOpen: (mobileOpen) => set({ mobileOpen }),

  setCollapsed: (collapsed) => {
    persistCollapsed(collapsed);
    set({ collapsed });
  },

  toggleCollapsed: () =>
    set((s) => {
      const collapsed = !s.collapsed;
      persistCollapsed(collapsed);
      return { collapsed };
    }),

  seed: (list) => set({ conversations: sort(list) }),

  upsert: (conversation) =>
    set((s) => {
      const rest = s.conversations.filter((c) => c.id !== conversation.id);
      return { conversations: sort([conversation, ...rest]) };
    }),

  setTitle: (id, title) =>
    set((s) => ({
      conversations: s.conversations.map((c) =>
        c.id === id ? { ...c, title } : c,
      ),
    })),

  setPinned: (id, pinned) =>
    set((s) => ({
      conversations: sort(
        s.conversations.map((c) => (c.id === id ? { ...c, pinned } : c)),
      ),
    })),

  remove: (id) =>
    set((s) => ({
      conversations: s.conversations.filter((c) => c.id !== id),
    })),

  touch: (id) =>
    set((s) => ({
      conversations: sort(
        s.conversations.map((c) =>
          c.id === id ? { ...c, updatedAt: new Date().toISOString() } : c,
        ),
      ),
    })),
}));
