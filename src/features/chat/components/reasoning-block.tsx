"use client";

import { useState } from "react";
import { Brain, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Collapsible panel showing the model's thinking trace. */
export function ReasoningBlock({
  reasoning,
  streaming,
}: {
  reasoning: string;
  streaming?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mb-2 overflow-hidden rounded-lg border bg-muted/40">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="hover:bg-muted/60 flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium transition-colors"
      >
        <Brain
          className={cn(
            "size-3.5 text-violet-500",
            streaming && "animate-pulse",
          )}
        />
        <span>{streaming ? "Thinking…" : "Reasoning"}</span>
        <ChevronDown
          className={cn(
            "ml-auto size-3.5 transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <div className="border-t px-3 py-2">
          <pre className="text-muted-foreground font-sans text-xs leading-6 break-words whitespace-pre-wrap">
            {reasoning}
          </pre>
        </div>
      )}
    </div>
  );
}
