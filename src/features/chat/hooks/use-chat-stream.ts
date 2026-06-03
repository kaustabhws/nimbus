"use client";

import { useCallback, useRef } from "react";
import { toast } from "sonner";
import { useChatStore } from "@/features/chat/store/chat-store";
import { useSidebarStore } from "@/features/sidebar/store/sidebar-store";
import { createChunkDecoder } from "@/features/chat/lib/stream-protocol";
import { editUserMessage, deleteFromMessage } from "@/actions/messages";
import type {
  ChatRequestOverrides,
  MessageDTO,
  PendingAttachment,
} from "@/types/chat";

interface ChatRequestBody {
  conversationId?: string;
  content: string;
  attachments?: PendingAttachment[];
  model?: string;
  reasoning?: boolean;
  regenerate?: boolean;
}

interface RunOpts {
  tempUserId?: string;
  tempAssistantId: string;
}

function newAssistantId() {
  return `temp-assistant-${Date.now()}`;
}

export function useChatStream() {
  const abortRef = useRef<AbortController | null>(null);

  const runStream = useCallback(
    async (body: ChatRequestBody, opts: RunOpts) => {
      const store = useChatStore.getState();
      const wasNew = !store.conversationId;
      const controller = new AbortController();
      abortRef.current = controller;
      let assistantId = opts.tempAssistantId;
      let convId: string | null = store.conversationId;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}));
          useChatStore
            .getState()
            .markError(
              assistantId,
              (data as { error?: string }).error ??
                "Something went wrong. Please try again.",
            );
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        const chunkDecoder = createChunkDecoder();

        const handle = (
          chunk: ReturnType<typeof chunkDecoder.decode>[number],
        ) => {
          const s = useChatStore.getState();
          switch (chunk.type) {
            case "init": {
              convId = chunk.conversationId;
              s.setConversationId(chunk.conversationId);
              if (opts.tempUserId && chunk.userMessageId) {
                s.replaceMessageId(opts.tempUserId, chunk.userMessageId);
              }
              s.replaceMessageId(assistantId, chunk.assistantMessageId);
              assistantId = chunk.assistantMessageId;
              if (wasNew) {
                const now = new Date().toISOString();
                useSidebarStore.getState().upsert({
                  id: chunk.conversationId,
                  title: "New chat",
                  pinned: false,
                  createdAt: now,
                  updatedAt: now,
                });
                // Redirect to the conversation URL immediately, the moment the
                // chat is created — a shallow history update so the live stream
                // isn't interrupted by a route remount/loading flash.
                window.history.replaceState(
                  null,
                  "",
                  `/chat/${chunk.conversationId}`,
                );
              }
              break;
            }
            case "text":
              s.appendText(assistantId, chunk.value);
              break;
            case "reasoning":
              s.appendReasoning(assistantId, chunk.value);
              break;
            case "metrics":
              s.setMetric(assistantId, chunk.value);
              break;
            case "error":
              s.markError(assistantId, chunk.message);
              break;
            case "title":
              if (convId) useSidebarStore.getState().setTitle(convId, chunk.value);
              break;
            case "done":
              break;
          }
        };

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          for (const chunk of chunkDecoder.decode(
            decoder.decode(value, { stream: true }),
          )) {
            handle(chunk);
          }
        }
        for (const chunk of chunkDecoder.flush()) handle(chunk);
      } catch {
        if (!controller.signal.aborted) {
          useChatStore
            .getState()
            .markError(
              assistantId,
              "Connection lost while responding. Please try again.",
            );
        }
      } finally {
        useChatStore.getState().setStatus("idle");
        abortRef.current = null;
        const finalId = useChatStore.getState().conversationId;
        if (finalId) useSidebarStore.getState().touch(finalId);
      }
    },
    [],
  );

  const send = useCallback(
    async (
      content: string,
      attachments: PendingAttachment[] = [],
      overrides: ChatRequestOverrides = {},
    ) => {
      const store = useChatStore.getState();
      if (store.status !== "idle") return;
      if (!content.trim() && attachments.length === 0) return;

      const tempUserId = `temp-${Date.now()}`;
      const optimistic: MessageDTO = {
        id: tempUserId,
        role: "USER",
        content,
        reasoning: null,
        model: null,
        createdAt: new Date().toISOString(),
        attachments: attachments.map((a, i) => ({ id: `tmp-${i}`, ...a })),
        metric: null,
      };
      store.pushMessage(optimistic);

      // Instant assistant placeholder → thinking indicator shows immediately.
      const tempAssistantId = newAssistantId();
      store.beginAssistant(tempAssistantId, overrides.model ?? null);

      await runStream(
        {
          conversationId: store.conversationId ?? undefined,
          content,
          attachments,
          model: overrides.model,
          reasoning: overrides.reasoning,
        },
        { tempUserId, tempAssistantId },
      );
    },
    [runStream],
  );

  const regenerate = useCallback(
    async (assistantMessageId: string, overrides: ChatRequestOverrides = {}) => {
      const store = useChatStore.getState();
      if (store.status !== "idle") return;

      const res = await deleteFromMessage(assistantMessageId);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      store.dropFrom(assistantMessageId);

      const tempAssistantId = newAssistantId();
      store.beginAssistant(tempAssistantId, overrides.model ?? null);

      await runStream(
        {
          conversationId: store.conversationId ?? undefined,
          content: "",
          regenerate: true,
          model: overrides.model,
          reasoning: overrides.reasoning,
        },
        { tempAssistantId },
      );
    },
    [runStream],
  );

  const editAndResend = useCallback(
    async (
      userMessageId: string,
      content: string,
      overrides: ChatRequestOverrides = {},
    ) => {
      const store = useChatStore.getState();
      if (store.status !== "idle") return;

      const res = await editUserMessage(userMessageId, content);
      if (!res.success) {
        toast.error(res.error);
        return;
      }
      store.updateMessageContent(userMessageId, content);
      store.truncateAfter(userMessageId);

      const tempAssistantId = newAssistantId();
      store.beginAssistant(tempAssistantId, overrides.model ?? null);

      await runStream(
        {
          conversationId: store.conversationId ?? undefined,
          content: "",
          regenerate: true,
          model: overrides.model,
          reasoning: overrides.reasoning,
        },
        { tempAssistantId },
      );
    },
    [runStream],
  );

  // Retry a failed turn. If the user message was persisted (we got `init`),
  // regenerate from history; otherwise (pre-init failure) resend it fresh.
  const retry = useCallback(
    async (assistantMessageId: string, overrides: ChatRequestOverrides = {}) => {
      const store = useChatStore.getState();
      if (store.status !== "idle") return;

      const msgs = store.messages;
      const idx = msgs.findIndex((m) => m.id === assistantMessageId);
      if (idx === -1) return;
      const prevUser = idx > 0 ? msgs[idx - 1] : null;

      store.clearError();
      store.dropFrom(assistantMessageId);
      // Drop any persisted partial assistant message (no-op if it never saved).
      void deleteFromMessage(assistantMessageId).catch(() => {});

      if (!prevUser || prevUser.role !== "USER") return;

      if (!prevUser.id.startsWith("temp-")) {
        const tempAssistantId = newAssistantId();
        store.beginAssistant(tempAssistantId, overrides.model ?? null);
        await runStream(
          {
            conversationId: store.conversationId ?? undefined,
            content: "",
            regenerate: true,
            model: overrides.model,
            reasoning: overrides.reasoning,
          },
          { tempAssistantId },
        );
      } else {
        // User turn never reached the DB — resend it as a fresh message.
        const attachments: PendingAttachment[] = prevUser.attachments.map(
          (a) => ({
            url: a.url,
            name: a.name,
            mimeType: a.mimeType,
            size: a.size,
            kind: a.kind,
          }),
        );
        store.removeMessage(prevUser.id);
        await send(prevUser.content, attachments, overrides);
      }
    },
    [runStream, send],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { send, regenerate, editAndResend, retry, stop };
}
