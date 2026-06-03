"use client";

import { PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSidebarStore } from "@/features/sidebar/store/sidebar-store";
import { useIsMobile } from "@/hooks/use-mobile";

/**
 * Header button that reveals the sidebar. On mobile it opens the slide-out
 * sheet (always shown). On desktop it only appears when the sidebar is
 * collapsed, and expands it — so there's always a way back to the sidebar.
 */
export function SidebarToggle({ className }: { className?: string }) {
  const isMobile = useIsMobile();
  const collapsed = useSidebarStore((s) => s.collapsed);
  const setMobileOpen = useSidebarStore((s) => s.setMobileOpen);
  const setCollapsed = useSidebarStore((s) => s.setCollapsed);

  // On desktop, only render when the sidebar is collapsed.
  if (!isMobile && !collapsed) return null;

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className={cn(className)}
      onClick={() => (isMobile ? setMobileOpen(true) : setCollapsed(false))}
      aria-label="Open sidebar"
    >
      <PanelLeft className="size-4" />
    </Button>
  );
}
