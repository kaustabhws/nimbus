"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { NewChatButton } from "@/features/sidebar/components/new-chat-button";
import { SidebarSearch } from "@/features/sidebar/components/sidebar-search";
import { ConversationList } from "@/features/sidebar/components/conversation-list";
import { UserMenu } from "@/features/sidebar/components/user-menu";
import { useIsMobile } from "@/hooks/use-mobile";
import { useSidebarStore } from "@/features/sidebar/store/sidebar-store";
import type { ConversationDTO } from "@/types/chat";

interface Props {
  conversations: ConversationDTO[];
  userName: string | null;
  userEmail: string;
  userImage: string | null;
}

const SIDEBAR_WIDTH = 280;

export function AppSidebar({
  conversations,
  userName,
  userEmail,
  userImage,
}: Props) {
  const isMobile = useIsMobile();
  // Derive the active id from the pathname (not useParams) so the highlight
  // tracks shallow `history.replaceState` URL updates from the new-chat flow.
  const pathname = usePathname();
  const currentId = pathname.match(/^\/chat\/([^/]+)/)?.[1];

  const items = useSidebarStore((s) => s.conversations);
  const seed = useSidebarStore((s) => s.seed);
  const mobileOpen = useSidebarStore((s) => s.mobileOpen);
  const setMobileOpen = useSidebarStore((s) => s.setMobileOpen);
  const collapsed = useSidebarStore((s) => s.collapsed);
  const toggleCollapsed = useSidebarStore((s) => s.toggleCollapsed);

  // Seed the client store from the server snapshot. Re-seeds on a fresh server
  // render (hard reload / revalidation); optimistic updates persist across
  // client navigations because the layout isn't re-rendered then.
  useEffect(() => {
    seed(conversations);
  }, [conversations, seed]);

  // Close the mobile drawer whenever we switch to desktop.
  const wasMobile = useRef(isMobile);
  useEffect(() => {
    if (wasMobile.current && !isMobile && mobileOpen) setMobileOpen(false);
    wasMobile.current = isMobile;
  }, [isMobile, mobileOpen, setMobileOpen]);

  // `min-w-0` throughout lets long conversation titles truncate instead of
  // stretching the sidebar.
  const sidebar = (
    <div
      className="flex h-full min-w-0 flex-col"
      style={{ width: SIDEBAR_WIDTH }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3">
        <Link
          href="/chat"
          className="flex min-w-0 items-center gap-2 font-semibold tracking-tight"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white">
            <Sparkles className="size-3.5" />
          </span>
          <span className="truncate">Nimbus</span>
        </Link>
        {!isMobile && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={toggleCollapsed}
            className="shrink-0 text-muted-foreground"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="size-4" />
          </Button>
        )}
      </div>

      <div className="space-y-2 px-3 pb-2">
        <NewChatButton />
        <SidebarSearch conversations={items} />
      </div>

      <Separator />

      {/* Conversation list — plain overflow container so titles truncate
          (Radix ScrollArea's table-layout viewport would expand to content). */}
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-2 py-2">
        <ConversationList conversations={items} currentId={currentId} />
      </div>

      {/* Footer */}
      <Separator />
      <div className="flex items-center justify-between gap-2 px-2 py-2">
        <UserMenu name={userName} email={userEmail} imageUrl={userImage} />
        <ThemeToggle />
      </div>
    </div>
  );

  // Mobile: slide-out sheet, opened from the header's SidebarToggle.
  if (isMobile) {
    return (
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-70 p-0">
          <SheetTitle className="sr-only">Sidebar</SheetTitle>
          {sidebar}
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: persistent sidebar that collapses to zero width. When collapsed,
  // the header's SidebarToggle button brings it back.
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 0 : SIDEBAR_WIDTH }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="hidden shrink-0 overflow-hidden border-r md:block"
    >
      {sidebar}
    </motion.aside>
  );
}
