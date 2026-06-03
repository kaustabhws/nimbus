"use client";

import { cn } from "@/lib/utils";
import { SidebarToggle } from "@/features/sidebar/components/sidebar-toggle";
import { useChatStore } from "@/features/chat/store/chat-store";
import { useSidebarStore } from "@/features/sidebar/store/sidebar-store";

interface Props {
  title: string;
  className?: string;
}

/** Slim header above the chat thread, with the mobile sidebar trigger inline.
 *  The title is reactive: it reflects the live conversation title (e.g. when a
 *  new chat is auto-titled, or renamed) without needing a route change. */
export function ChatTopbar({ title, className }: Props) {
  const convId = useChatStore((s) => s.conversationId);
  const liveTitle = useSidebarStore((s) =>
    convId ? s.conversations.find((c) => c.id === convId)?.title : undefined,
  );
  const display = liveTitle ?? title;

  return (
    <header
      className={cn(
        "glass flex h-12 shrink-0 items-center gap-1.5 border-b px-3 md:px-6",
        className,
      )}
    >
      <SidebarToggle />
      <h1 className="truncate text-sm font-medium">{display}</h1>
    </header>
  );
}
