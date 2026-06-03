"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useChatStore } from "@/features/chat/store/chat-store";
import { useChatStream } from "@/features/chat/hooks/use-chat-stream";
import { setConversationModel } from "@/actions/conversations";
import { MessageList } from "@/features/chat/components/message-list";
import { EmptyState } from "@/features/chat/components/empty-state";
import {
  ChatComposer,
  type ComposerHandle,
} from "@/features/chat/components/chat-composer";
import type { MessageDTO, PendingAttachment } from "@/types/chat";

interface Props {
  conversationId: string | null;
  initialMessages: MessageDTO[];
  defaultModel: string;
  defaultReasoning: boolean;
}

export function ChatShell({
  conversationId,
  initialMessages,
  defaultModel,
  defaultReasoning,
}: Props) {
  const init = useChatStore((s) => s.init);
  const messages = useChatStore((s) => s.messages);
  const composerRef = useRef<ComposerHandle>(null);

  const [model, setModel] = useState(defaultModel);
  const [reasoning, setReasoning] = useState(defaultReasoning);

  const { send, regenerate, editAndResend, retry, stop } = useChatStream();

  // Hydrate the store on mount. ChatShell is keyed by conversation id in the
  // page, so switching conversations remounts it — which also re-initializes
  // the model/reasoning state from the new conversation's defaults.
  useEffect(() => {
    // Don't clobber an in-flight stream for this same conversation if a stray
    // server re-render delivers a new `initialMessages` reference.
    const s = useChatStore.getState();
    if (s.status !== "idle" && s.conversationId === conversationId) return;
    init(conversationId, initialMessages);
  }, [conversationId, initialMessages, init]);

  const isEmpty = messages.length === 0;

  // Persist an explicit model change so the chat reopens with it. New chats
  // (no id yet) persist on first send via the chat route.
  const handleModelChange = useCallback((next: string) => {
    setModel(next);
    const cid = useChatStore.getState().conversationId;
    if (cid) void setConversationModel(cid, next);
  }, []);

  function handleSend(content: string, attachments: PendingAttachment[]) {
    send(content, attachments, { model, reasoning });
  }

  // Regenerate with an explicitly chosen model: make it the active/persisted
  // model for the conversation, then re-run the last turn with it.
  function handleRegenerate(id: string, chosenModel: string) {
    if (chosenModel !== model) handleModelChange(chosenModel);
    regenerate(id, { model: chosenModel, reasoning });
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {isEmpty ? (
        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          <EmptyState onPick={(prompt) => composerRef.current?.setText(prompt)} />
        </div>
      ) : (
        <MessageList
          onRegenerate={handleRegenerate}
          onRetry={(id) => retry(id, { model, reasoning })}
          onEdit={(id, content) =>
            editAndResend(id, content, { model, reasoning })
          }
        />
      )}

      <div className="shrink-0">
        <ChatComposer
          ref={composerRef}
          model={model}
          reasoning={reasoning}
          onModelChange={handleModelChange}
          onReasoningChange={setReasoning}
          onSend={handleSend}
          onStop={stop}
        />
      </div>
    </div>
  );
}
