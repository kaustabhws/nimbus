"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { MessageSquare, Search } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import type { ConversationDTO } from "@/types/chat";

interface Props {
  conversations: ConversationDTO[];
}

export function SidebarSearch({ conversations }: Props) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const handleSelect = useCallback(
    (id: string) => {
      setOpen(false);
      router.push(`/chat/${id}`);
    },
    [router],
  );

  return (
    <>
      <Button
        variant="outline"
        className="w-full justify-start gap-2 text-sm text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <Search className="size-3.5" />
        Search conversations…
      </Button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search conversations…" />
        <CommandList>
          <CommandEmpty>No conversations found.</CommandEmpty>
          <CommandGroup heading="Conversations">
            {conversations.map((c) => (
              <CommandItem
                key={c.id}
                value={`${c.title} ${c.id}`}
                onSelect={() => handleSelect(c.id)}
              >
                <MessageSquare className="size-3.5" />
                <span className="truncate">{c.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
