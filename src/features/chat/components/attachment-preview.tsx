"use client";

import Image from "next/image";
import { FileText, Film, X } from "lucide-react";
import type { AttachmentDTO, PendingAttachment } from "@/types/chat";
import { formatBytes } from "@/utils/format-bytes";
import { cn } from "@/lib/utils";

type AnyAttachment = AttachmentDTO | PendingAttachment;

export function AttachmentPreview({
  attachment,
  onRemove,
  className,
}: {
  attachment: AnyAttachment;
  onRemove?: () => void;
  className?: string;
}) {
  const isImage = attachment.kind === "IMAGE";

  return (
    <div
      className={cn(
        "group/att bg-muted/50 relative flex items-center gap-2 overflow-hidden rounded-lg border p-2",
        className,
      )}
    >
      {isImage ? (
        <span className="relative size-10 shrink-0 overflow-hidden rounded-md">
          <Image
            src={attachment.url}
            alt={attachment.name}
            fill
            sizes="40px"
            className="object-cover"
            unoptimized
          />
        </span>
      ) : (
        <span className="bg-background flex size-10 shrink-0 items-center justify-center rounded-md">
          {attachment.kind === "VIDEO" ? (
            <Film className="size-5" />
          ) : (
            <FileText className="size-5" />
          )}
        </span>
      )}
      <div className="min-w-0">
        <p className="max-w-40 truncate text-xs font-medium">
          {attachment.name}
        </p>
        <p className="text-muted-foreground text-[11px]">
          {formatBytes(attachment.size)}
        </p>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="bg-background/80 hover:bg-destructive hover:text-destructive-foreground absolute top-1 right-1 rounded-full p-0.5 opacity-0 transition group-hover/att:opacity-100"
          aria-label="Remove attachment"
        >
          <X className="size-3" />
        </button>
      )}
    </div>
  );
}
