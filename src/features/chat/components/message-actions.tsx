"use client";

import { Check, Copy, Pencil, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";

export function MessageActions({
  content,
  onEdit,
  onRegenerate,
}: {
  content: string;
  onEdit?: () => void;
  onRegenerate?: () => void;
}) {
  const { copied, copy } = useCopyToClipboard();

  return (
    <div className="flex items-center gap-0.5">
      <ActionButton
        label={copied ? "Copied" : "Copy"}
        onClick={() => copy(content)}
      >
        {copied ? (
          <Check className="size-3.5 text-emerald-500" />
        ) : (
          <Copy className="size-3.5" />
        )}
      </ActionButton>
      {onEdit && (
        <ActionButton label="Edit" onClick={onEdit}>
          <Pencil className="size-3.5" />
        </ActionButton>
      )}
      {onRegenerate && (
        <ActionButton label="Regenerate" onClick={onRegenerate}>
          <RefreshCw className="size-3.5" />
        </ActionButton>
      )}
    </div>
  );
}

function ActionButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-foreground size-7"
          onClick={onClick}
        >
          {children}
          <span className="sr-only">{label}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
