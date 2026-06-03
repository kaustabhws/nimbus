"use client";

import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useChatStore } from "@/features/chat/store/chat-store";
import { useSidebarStore } from "@/features/sidebar/store/sidebar-store";

export function NewChatButton() {
  const router = useRouter();

  function handleClick() {
    // Reset the chat surface immediately and navigate — the conversation row is
    // created lazily on first send, so opening a new chat feels instant.
    useChatStore.getState().init(null, []);
    useSidebarStore.getState().setMobileOpen(false);
    router.push("/chat");
  }

  return (
    <Button variant="default" className="w-full" onClick={handleClick}>
      <Plus className="size-4" />
      New chat
    </Button>
  );
}
