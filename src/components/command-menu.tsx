"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  BarChart3,
  MessageSquare,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { useChatStore } from "@/features/chat/store/chat-store";
import type { ConversationDTO } from "@/types/chat";

interface Props {
  conversations: ConversationDTO[];
}

export function CommandMenu({ conversations }: Props) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { setTheme } = useTheme();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  function run(action: () => void) {
    setOpen(false);
    action();
  }

  function newChat() {
    useChatStore.getState().init(null, []);
    router.push("/chat");
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>

        <CommandGroup heading="Actions">
          <CommandItem onSelect={() => run(newChat)}>
            <Plus className="size-3.5" /> New chat
          </CommandItem>
          <CommandItem onSelect={() => run(() => router.push("/analytics"))}>
            <BarChart3 className="size-3.5" /> Open analytics
          </CommandItem>
          <CommandItem onSelect={() => run(() => router.push("/settings"))}>
            <Settings className="size-3.5" /> Open settings
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />

        <CommandGroup heading="Theme">
          <CommandItem onSelect={() => run(() => setTheme("light"))}>
            <Sun className="size-3.5" /> Light mode
          </CommandItem>
          <CommandItem onSelect={() => run(() => setTheme("dark"))}>
            <Moon className="size-3.5" /> Dark mode
          </CommandItem>
          <CommandItem onSelect={() => run(() => setTheme("system"))}>
            <Sparkles className="size-3.5" /> System theme
          </CommandItem>
        </CommandGroup>

        {conversations.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Conversations">
              {conversations.slice(0, 20).map((c) => (
                <CommandItem
                  key={c.id}
                  value={`chat ${c.title} ${c.id}`}
                  onSelect={() => run(() => router.push(`/chat/${c.id}`))}
                >
                  <MessageSquare className="size-3.5" />
                  <span className="truncate">{c.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
