import { create } from "zustand";
import type { MessageDTO, MessageMetricDTO } from "@/types/chat";

// "submitting" = request sent, awaiting the first token (shows the thinking
// indicator). "streaming" = tokens are arriving.
export type ChatStatus = "idle" | "submitting" | "streaming";

interface ChatState {
  conversationId: string | null;
  messages: MessageDTO[];
  status: ChatStatus;
  streamingId: string | null;
  /** Id of the message currently showing an error, if any. */
  errorMessageId: string | null;
  errorText: string | null;
  /** Timestamp the current pending request started (for the elapsed indicator). */
  pendingSince: number | null;

  init: (conversationId: string | null, messages: MessageDTO[]) => void;
  setConversationId: (id: string) => void;
  setStatus: (status: ChatStatus) => void;
  pushMessage: (message: MessageDTO) => void;
  replaceMessageId: (oldId: string, newId: string) => void;
  /** Add an empty assistant placeholder and enter the "submitting" state. */
  beginAssistant: (id: string, model: string | null) => void;
  appendText: (id: string, value: string) => void;
  appendReasoning: (id: string, value: string) => void;
  setMetric: (id: string, metric: MessageMetricDTO) => void;
  markError: (id: string, text: string) => void;
  clearError: () => void;
  removeMessage: (id: string) => void;
  truncateAfter: (messageId: string) => void;
  dropFrom: (messageId: string) => void;
  updateMessageContent: (id: string, content: string) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  conversationId: null,
  messages: [],
  status: "idle",
  streamingId: null,
  errorMessageId: null,
  errorText: null,
  pendingSince: null,

  init: (conversationId, messages) =>
    set({
      conversationId,
      messages,
      status: "idle",
      streamingId: null,
      errorMessageId: null,
      errorText: null,
      pendingSince: null,
    }),

  setConversationId: (id) => set({ conversationId: id }),
  setStatus: (status) => set({ status }),

  pushMessage: (message) =>
    set((s) => ({ messages: [...s.messages, message] })),

  replaceMessageId: (oldId, newId) =>
    set((s) => ({
      streamingId: s.streamingId === oldId ? newId : s.streamingId,
      errorMessageId: s.errorMessageId === oldId ? newId : s.errorMessageId,
      messages: s.messages.map((m) =>
        m.id === oldId ? { ...m, id: newId } : m,
      ),
    })),

  beginAssistant: (id, model) =>
    set((s) => ({
      streamingId: id,
      status: "submitting",
      errorMessageId: null,
      errorText: null,
      pendingSince: Date.now(),
      messages: [
        ...s.messages,
        {
          id,
          role: "ASSISTANT",
          content: "",
          reasoning: null,
          model,
          createdAt: new Date().toISOString(),
          attachments: [],
          metric: null,
        },
      ],
    })),

  appendText: (id, value) =>
    set((s) => ({
      status: s.status === "submitting" ? "streaming" : s.status,
      messages: s.messages.map((m) =>
        m.id === id ? { ...m, content: m.content + value } : m,
      ),
    })),

  appendReasoning: (id, value) =>
    set((s) => ({
      status: s.status === "submitting" ? "streaming" : s.status,
      messages: s.messages.map((m) =>
        m.id === id ? { ...m, reasoning: (m.reasoning ?? "") + value } : m,
      ),
    })),

  setMetric: (id, metric) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === id ? { ...m, metric } : m)),
    })),

  markError: (id, text) => set({ errorMessageId: id, errorText: text }),
  clearError: () => set({ errorMessageId: null, errorText: null }),

  removeMessage: (id) =>
    set((s) => ({ messages: s.messages.filter((m) => m.id !== id) })),

  truncateAfter: (messageId) =>
    set((s) => {
      const idx = s.messages.findIndex((m) => m.id === messageId);
      if (idx === -1) return s;
      return { messages: s.messages.slice(0, idx + 1) };
    }),

  dropFrom: (messageId) =>
    set((s) => {
      const idx = s.messages.findIndex((m) => m.id === messageId);
      if (idx === -1) return s;
      return { messages: s.messages.slice(0, idx) };
    }),

  updateMessageContent: (id, content) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === id ? { ...m, content } : m,
      ),
    })),
}));
