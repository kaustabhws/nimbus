import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type {
  AttachmentDTO,
  ConversationDTO,
  MessageDTO,
} from "@/types/chat";

type MessageRow = Prisma.MessageGetPayload<{
  include: { attachments: true; metric: true };
}>;

export function serializeMessage(m: MessageRow): MessageDTO {
  return {
    id: m.id,
    role: m.role,
    content: m.content,
    reasoning: m.reasoning,
    model: m.model,
    createdAt: m.createdAt.toISOString(),
    attachments: m.attachments.map(
      (a): AttachmentDTO => ({
        id: a.id,
        url: a.url,
        name: a.name,
        mimeType: a.mimeType,
        size: a.size,
        kind: a.kind,
      }),
    ),
    metric: m.metric
      ? {
          totalTimeMs: m.metric.totalTimeMs,
          ttftMs: m.metric.ttftMs,
          tokensPerSecond: m.metric.tokensPerSecond,
          promptTokens: m.metric.promptTokens,
          completionTokens: m.metric.completionTokens,
          totalTokens: m.metric.totalTokens,
          model: m.metric.model,
          reasoningEnabled: m.metric.reasoningEnabled,
        }
      : null,
  };
}

export function serializeConversation(c: {
  id: string;
  title: string;
  pinned: boolean;
  model?: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ConversationDTO {
  return {
    id: c.id,
    title: c.title,
    pinned: c.pinned,
    model: c.model ?? null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

/** All of a user's conversations, pinned first, then most-recently updated. */
export async function listConversations(
  userId: string,
): Promise<ConversationDTO[]> {
  const rows = await prisma.conversation.findMany({
    where: { userId },
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
  });
  return rows.map(serializeConversation);
}

/** A single conversation with its messages, scoped to the owner. */
export async function getConversationWithMessages(
  userId: string,
  conversationId: string,
): Promise<{ conversation: ConversationDTO; messages: MessageDTO[] } | null> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId },
  });
  if (!conversation) return null;

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    include: { attachments: true, metric: true },
  });

  return {
    conversation: serializeConversation(conversation),
    messages: messages.map(serializeMessage),
  };
}
