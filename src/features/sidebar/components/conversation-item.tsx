"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Edit2,
  MessageSquare,
  MoreHorizontal,
  Pin,
  PinOff,
  Trash2,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import {
  renameConversation,
  deleteConversation,
  togglePinConversation,
  exportConversation,
} from "@/actions/conversations";
import { useSidebarStore } from "@/features/sidebar/store/sidebar-store";
import { toast } from "sonner";

interface Props {
  id: string;
  title: string;
  pinned: boolean;
  active?: boolean;
}

export function ConversationItem({ id, title, pinned, active }: Props) {
  const router = useRouter();
  const params = useParams();
  const isActive = active ?? params?.conversationId === id;

  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(title);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const saveTitle = useCallback(async () => {
    const trimmed = editValue.trim();
    setEditing(false);
    if (trimmed && trimmed !== title) {
      useSidebarStore.getState().setTitle(id, trimmed); // optimistic
      const res = await renameConversation({ conversationId: id, title: trimmed });
      if (!res.success) toast.error(res.error);
    } else {
      setEditValue(title);
    }
  }, [editValue, id, title]);

  async function handleDelete() {
    setDeleteOpen(false);
    useSidebarStore.getState().remove(id); // optimistic
    if (isActive) router.push("/chat");
    const res = await deleteConversation(id);
    if (!res.success) toast.error(res.error);
  }

  async function handleTogglePin() {
    useSidebarStore.getState().setPinned(id, !pinned); // optimistic
    const res = await togglePinConversation(id);
    if (!res.success) toast.error(res.error);
  }

  async function handleExport() {
    const res = await exportConversation(id);
    if (!res.success) {
      toast.error(res.error);
      return;
    }
    if (!res.data) {
      toast.error("Export failed");
      return;
    }
    const blob = new Blob([res.data.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = res.data.filename;
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    a.remove();
    toast.success("Exported");
  }

  return (
    <>
      <motion.li
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        className="group relative"
      >
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveTitle();
            }}
            className="px-2"
          >
            <Input
              ref={inputRef}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={saveTitle}
              className="h-8 text-sm"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setEditValue(title);
                  setEditing(false);
                }
              }}
            />
          </form>
        ) : (
          <div className="relative">
            <Link
              href={`/chat/${id}`}
              onClick={() => useSidebarStore.getState().setMobileOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-lg py-2 pl-2 pr-9 text-sm transition-colors",
                isActive
                  ? "bg-accent text-accent-foreground font-medium"
                  : "text-foreground hover:bg-accent/50",
              )}
            >
              <MessageSquare className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{title}</span>
            </Link>
            {/* Actions overlay the right edge of the row instead of consuming
                width, so long titles truncate cleanly. */}
            <div className="absolute top-1/2 right-1 flex -translate-y-1/2 items-center">
              {pinned && (
                <Pin className="size-3 text-muted-foreground group-hover:hidden" />
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-7 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
                    aria-label="Conversation options"
                  >
                    <MoreHorizontal className="size-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-44">
                  <DropdownMenuItem
                    onClick={() => {
                      setEditValue(title);
                      setEditing(true);
                      requestAnimationFrame(() => inputRef.current?.select());
                    }}
                  >
                    <Edit2 className="size-3.5" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleTogglePin}>
                    {pinned ? (
                      <>
                        <PinOff className="size-3.5" /> Unpin
                      </>
                    ) : (
                      <>
                        <Pin className="size-3.5" /> Pin
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleExport}>
                    <Download className="size-3.5" />
                    Export
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 className="size-3.5" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        )}
      </motion.li>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes &ldquo;{title}&rdquo; and all its
              messages. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
