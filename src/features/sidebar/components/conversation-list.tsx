"use client";

import { ConversationItem } from "@/features/sidebar/components/conversation-item";
import type { ConversationDTO } from "@/types/chat";

interface Props {
  conversations: ConversationDTO[];
  currentId?: string;
}

export function ConversationList({ conversations, currentId }: Props) {
  if (conversations.length === 0) return null;

  return (
    <ul className="space-y-0.5">
      {conversations.map((c) => (
        <ConversationItem
          key={c.id}
          id={c.id}
          title={c.title}
          pinned={c.pinned}
          active={c.id === currentId}
        />
      ))}
    </ul>
  );
}
