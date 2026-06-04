"use client";

import { memo, useState } from "react";
import { AlertTriangle, Cpu, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MessageDTO } from "@/types/chat";
import { Markdown } from "@/features/chat/components/markdown";
import { MetricsBar } from "@/features/chat/components/metrics-bar";
import { ReasoningBlock } from "@/features/chat/components/reasoning-block";
import { ThinkingIndicator } from "@/features/chat/components/thinking-indicator";
import { MessageActions } from "@/features/chat/components/message-actions";
import { RegenerateDialog } from "@/features/chat/components/regenerate-dialog";
import { AttachmentPreview } from "@/features/chat/components/attachment-preview";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getModel } from "@/lib/constants";

interface MessageItemProps {
  message: MessageDTO;
  isPending: boolean;
  isStreaming: boolean;
  isError: boolean;
  errorText: string | null;
  pendingSince: number | null;
  canRegenerate: boolean;
  onRegenerate: (model: string) => void;
  onRetry: () => void;
  onEdit: (content: string) => void;
}

function MessageItemImpl({
  message,
  isPending,
  isStreaming,
  isError,
  errorText,
  pendingSince,
  canRegenerate,
  onRegenerate,
  onRetry,
  onEdit,
}: MessageItemProps) {
  const isUser = message.role === "USER";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const [regenOpen, setRegenOpen] = useState(false);

  const hasBody = !!message.content || !!message.reasoning;
  // Model that produced this assistant message (prefer the metric's record).
  const messageModel = message.metric?.model ?? message.model ?? null;
  const modelLabel = messageModel
    ? (getModel(messageModel)?.label ?? messageModel)
    : null;

  // Edit mode (user messages) takes over the row at full width.
  if (editing) {
    return (
      <div className="flex w-full justify-end py-2">
        <div className="w-full max-w-[90%] space-y-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="min-h-24"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditing(false);
                setDraft(message.content);
              }}
            >
              <X className="size-4" /> Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditing(false);
                if (draft.trim() && draft !== message.content) {
                  onEdit(draft.trim());
                }
              }}
            >
              Save &amp; submit
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group/msg flex w-full flex-col py-2",
        isUser ? "items-end" : "items-start",
      )}
    >
      {/* Attachments */}
      {message.attachments.length > 0 && (
        <div
          className={cn(
            "mb-1.5 flex max-w-[85%] flex-wrap gap-2",
            isUser ? "justify-end" : "justify-start",
          )}
        >
          {message.attachments.map((a) => (
            <AttachmentPreview key={a.id} attachment={a} />
          ))}
        </div>
      )}

      {/* Reasoning (assistant only) */}
      {message.reasoning && (
        <div className="mb-1.5 w-full max-w-[85%]">
          <ReasoningBlock
            reasoning={message.reasoning}
            streaming={isStreaming && !message.content}
          />
        </div>
      )}

      {/* Bubble */}
      {isPending && !hasBody ? (
        <div className="rounded-2xl rounded-bl-md bg-muted px-4 py-3">
          <ThinkingIndicator startedAt={pendingSince} />
        </div>
      ) : (
        (message.content || isUser) && (
          <div
            className={cn(
              "max-w-[85%] px-4 py-2.5 text-sm leading-7",
              isUser
                ? "rounded-2xl rounded-br-md bg-primary text-primary-foreground"
                : "rounded-2xl rounded-bl-md bg-muted text-foreground",
            )}
          >
            {isUser ? (
              <div className="whitespace-pre-wrap">{message.content}</div>
            ) : (
              <Markdown
                content={
                  message.content + (isStreaming && message.content ? " ▍" : "")
                }
              />
            )}
          </div>
        )
      )}

      {/* Failed turn — rendered as an assistant message bubble so it reads as
          a response in the conversation, with retry beneath it. */}
      {isError && (
        <div
          className={cn(
            "flex w-full max-w-[85%] flex-col gap-2",
            message.content && "mt-1.5",
          )}
        >
          <div className="rounded-2xl rounded-bl-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
            <div className="flex items-center gap-2 font-medium text-destructive">
              <AlertTriangle className="size-4 shrink-0" />
              {message.content
                ? "Response interrupted"
                : "Couldn't generate a response"}
            </div>
            <p className="mt-1 wrap-break-word text-destructive/90">
              {errorText ??
                "Something went wrong while generating a response."}
            </p>
          </div>
          <div>
            <Button size="sm" variant="outline" onClick={onRetry}>
              <RotateCcw className="size-3.5" /> Try again
            </Button>
          </div>
        </div>
      )}

      {/* Metrics (assistant) — includes the model badge */}
      {message.metric && !isStreaming && !isPending && (
        <div className="max-w-[85%]">
          <MetricsBar metric={message.metric} />
        </div>
      )}

      {/* Model label for assistant messages without a metrics bar (e.g. older
          messages persisted before metrics, or a stopped generation). */}
      {!isUser && !message.metric && modelLabel && !isStreaming && !isPending && (
        <div className="mt-1.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
          <Cpu className="size-3" />
          {modelLabel}
        </div>
      )}

      {/* Hover actions: edit/copy for the user, copy/regenerate for the assistant.
          Hidden while pending/streaming, and replaced by the retry card on error. */}
      {!isPending && !isStreaming && !isError && (isUser || hasBody) && (
        <div className="mt-1 opacity-0 transition-opacity group-hover/msg:opacity-100 focus-within:opacity-100">
          <MessageActions
            content={message.content}
            onEdit={isUser ? () => setEditing(true) : undefined}
            onRegenerate={
              !isUser && canRegenerate ? () => setRegenOpen(true) : undefined
            }
          />
        </div>
      )}

      {!isUser && (
        <RegenerateDialog
          open={regenOpen}
          onOpenChange={setRegenOpen}
          currentModel={messageModel}
          onConfirm={onRegenerate}
        />
      )}
    </div>
  );
}

export const MessageItem = memo(MessageItemImpl);
