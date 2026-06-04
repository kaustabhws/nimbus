import type { Metadata } from "next";
import { ensureUser } from "@/lib/auth";
import { ChatShell } from "@/features/chat/components/chat-shell";
import { ChatTopbar } from "@/features/chat/components/chat-topbar";
import { DEFAULT_MODEL_ID, isKnownModel } from "@/lib/constants";

export const metadata: Metadata = { title: "New chat" };

export default async function NewChatPage() {
  const user = await ensureUser();
  const settings = user.settings;
  // New chats default to the user's preferred model from settings.
  const defaultModel =
    settings?.preferredModel &&
    isKnownModel(settings.preferredModel, settings.customModels ?? [])
      ? settings.preferredModel
      : DEFAULT_MODEL_ID;

  return (
    <>
      <ChatTopbar title="New chat" />
      <div className="min-h-0 flex-1">
        <ChatShell
          key="new-chat"
          conversationId={null}
          initialMessages={[]}
          defaultModel={defaultModel}
          defaultReasoning={settings?.reasoningDefault ?? false}
        />
      </div>
    </>
  );
}
