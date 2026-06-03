"use client";

import { useEffect, useRef } from "react";
import { useChatStore } from "@/features/chat/store/chat-store";
import { MessageItem } from "@/features/chat/components/message-item";

export function MessageList({
  onRegenerate,
  onRetry,
  onEdit,
}: {
  onRegenerate: (assistantMessageId: string, model: string) => void;
  onRetry: (assistantMessageId: string) => void;
  onEdit: (userMessageId: string, content: string) => void;
}) {
  const messages = useChatStore((s) => s.messages);
  const status = useChatStore((s) => s.status);
  const streamingId = useChatStore((s) => s.streamingId);
  const errorMessageId = useChatStore((s) => s.errorMessageId);
  const errorText = useChatStore((s) => s.errorText);
  const pendingSince = useChatStore((s) => s.pendingSince);

  const containerRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  // Track whether the user is near the bottom so we don't yank their scroll.
  function onScroll() {
    const el = containerRef.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  }

  // Auto-scroll on new content while stuck to the bottom.
  const lastContent = messages[messages.length - 1]?.content;
  useEffect(() => {
    if (!stick.current) return;
    const el = containerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, lastContent, status]);

  return (
    <div
      ref={containerRef}
      onScroll={onScroll}
      className="scrollbar-thin min-h-0 flex-1 overflow-y-auto"
    >
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        {messages.map((message, i) => {
          const isLast = i === messages.length - 1;
          const isUser = message.role === "USER";
          return (
            <MessageItem
              key={message.id}
              message={message}
              isPending={status === "submitting" && message.id === streamingId}
              isStreaming={status === "streaming" && message.id === streamingId}
              isError={errorMessageId === message.id}
              errorText={errorMessageId === message.id ? errorText : null}
              pendingSince={pendingSince}
              canRegenerate={!isUser && isLast && status === "idle"}
              onRegenerate={(model) => onRegenerate(message.id, model)}
              onRetry={() => onRetry(message.id)}
              onEdit={(content) => onEdit(message.id, content)}
            />
          );
        })}
      </div>
    </div>
  );
}
