"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { renameConversationSchema } from "@/lib/validations";
import { isKnownModel } from "@/lib/constants";
import type { ActionResult } from "@/actions/user";

/** Verify the conversation belongs to the current user; returns it or null. */
async function ownedConversation(userId: string, conversationId: string) {
  return prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    select: { id: true },
  });
}

export async function createConversation(): Promise<
  ActionResult<{ id: string }>
> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const conversation = await prisma.conversation.create({
    data: { userId: user.id, title: "New chat" },
    select: { id: true },
  });
  revalidatePath("/", "layout");
  return { success: true, data: { id: conversation.id } };
}

/** Persist the per-conversation model selection (best-effort default for next open). */
export async function setConversationModel(
  conversationId: string,
  model: string,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };
  if (!isKnownModel(model, user.settings?.customModels ?? [])) {
    return { success: false, error: "Unknown model" };
  }

  const owned = await ownedConversation(user.id, conversationId);
  if (!owned) return { success: false, error: "Conversation not found" };

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { model },
  });
  return { success: true };
}

export async function renameConversation(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const parsed = renameConversationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid title",
    };
  }

  const owned = await ownedConversation(user.id, parsed.data.conversationId);
  if (!owned) return { success: false, error: "Conversation not found" };

  await prisma.conversation.update({
    where: { id: parsed.data.conversationId },
    data: { title: parsed.data.title },
  });
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteConversation(
  conversationId: string,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const owned = await ownedConversation(user.id, conversationId);
  if (!owned) return { success: false, error: "Conversation not found" };

  await prisma.conversation.delete({ where: { id: conversationId } });
  revalidatePath("/", "layout");
  return { success: true };
}

export async function togglePinConversation(
  conversationId: string,
): Promise<ActionResult<{ pinned: boolean }>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId: user.id },
    select: { pinned: true },
  });
  if (!conversation) return { success: false, error: "Conversation not found" };

  const updated = await prisma.conversation.update({
    where: { id: conversationId },
    data: { pinned: !conversation.pinned },
    select: { pinned: true },
  });
  revalidatePath("/", "layout");
  return { success: true, data: { pinned: updated.pinned } };
}

/** Build a Markdown export of a conversation for client-side download. */
export async function exportConversation(
  conversationId: string,
): Promise<ActionResult<{ filename: string; content: string }>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, userId: user.id },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { attachments: true },
      },
    },
  });
  if (!conversation) return { success: false, error: "Conversation not found" };

  const lines: string[] = [
    `# ${conversation.title}`,
    "",
    `_Exported ${new Date().toISOString()}_`,
    "",
  ];
  for (const m of conversation.messages) {
    const who =
      m.role === "USER" ? "You" : m.role === "ASSISTANT" ? "Assistant" : "System";
    lines.push(`## ${who}`, "");
    if (m.reasoning) {
      lines.push("> **Reasoning**", "", `> ${m.reasoning.replace(/\n/g, "\n> ")}`, "");
    }
    lines.push(m.content, "");
    for (const a of m.attachments) {
      lines.push(`- 📎 [${a.name}](${a.url})`);
    }
    if (m.attachments.length) lines.push("");
  }

  const slug =
    conversation.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "conversation";

  return {
    success: true,
    data: { filename: `${slug}.md`, content: lines.join("\n") },
  };
}
