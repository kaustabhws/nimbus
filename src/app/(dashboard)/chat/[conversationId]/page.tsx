import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ensureUser } from "@/lib/auth";
import { getConversationWithMessages } from "@/features/chat/lib/queries";
import { ChatShell } from "@/features/chat/components/chat-shell";
import { ChatTopbar } from "@/features/chat/components/chat-topbar";
import { DEFAULT_MODEL_ID, isKnownModel } from "@/lib/constants";

/** Resolve the model to default to, preferring the first known id (built-in or
 *  one of the user's custom models). */
function resolveModel(
  customModels: string[],
  ...candidates: (string | null | undefined)[]
): string {
  for (const c of candidates) {
    if (c && isKnownModel(c, customModels)) return c;
  }
  return DEFAULT_MODEL_ID;
}

interface PageProps {
  params: Promise<{ conversationId: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { conversationId } = await params;
  const user = await ensureUser();
  const data = await getConversationWithMessages(user.id, conversationId);
  return { title: data?.conversation.title ?? "Chat" };
}

export default async function ConversationPage({ params }: PageProps) {
  const { conversationId } = await params;
  const user = await ensureUser();

  const data = await getConversationWithMessages(user.id, conversationId);
  if (!data) notFound();

  const settings = user.settings;

  return (
    <>
      <ChatTopbar title={data.conversation.title} />
      <div className="min-h-0 flex-1">
        <ChatShell
          key={data.conversation.id}
          conversationId={data.conversation.id}
          initialMessages={data.messages}
          defaultModel={resolveModel(
            settings?.customModels ?? [],
            data.conversation.model,
            settings?.preferredModel,
          )}
          defaultReasoning={settings?.reasoningDefault ?? false}
        />
      </div>
    </>
  );
}
