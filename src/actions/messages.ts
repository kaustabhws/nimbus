"use server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/actions/user";

/** Confirm a message belongs to a conversation owned by the current user. */
async function ownedMessage(userId: string, messageId: string) {
  return prisma.message.findFirst({
    where: { id: messageId, conversation: { userId } },
    select: { id: true, conversationId: true, createdAt: true, role: true },
  });
}

/**
 * Edit a user message and drop every message after it, leaving the
 * conversation ready for the client to request a fresh generation.
 */
export async function editUserMessage(
  messageId: string,
  content: string,
): Promise<ActionResult<{ conversationId: string }>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const trimmed = content.trim();
  if (!trimmed) return { success: false, error: "Message cannot be empty" };

  const message = await ownedMessage(user.id, messageId);
  if (!message || message.role !== "USER") {
    return { success: false, error: "Message not found" };
  }

  await prisma.$transaction([
    prisma.message.update({
      where: { id: messageId },
      data: { content: trimmed },
    }),
    prisma.message.deleteMany({
      where: {
        conversationId: message.conversationId,
        createdAt: { gt: message.createdAt },
      },
    }),
  ]);

  // No revalidatePath: the client manages the conversation view optimistically
  // and immediately streams a fresh turn. Revalidating here would re-render the
  // page with stale server data mid-stream and reset the chat store.
  return { success: true, data: { conversationId: message.conversationId } };
}

/**
 * Delete a message and everything after it (used when regenerating an
 * assistant reply). Leaves the conversation ending on the prior user turn.
 */
export async function deleteFromMessage(
  messageId: string,
): Promise<ActionResult<{ conversationId: string }>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const message = await ownedMessage(user.id, messageId);
  if (!message) return { success: false, error: "Message not found" };

  await prisma.message.deleteMany({
    where: {
      conversationId: message.conversationId,
      createdAt: { gte: message.createdAt },
    },
  });

  // No revalidatePath — see editUserMessage above.
  return { success: true, data: { conversationId: message.conversationId } };
}
