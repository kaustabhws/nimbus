"use client";

import { Sparkles } from "lucide-react";

const SUGGESTIONS = [
  "Explain quantum entanglement like I'm five",
  "Write a SQL query to find duplicate rows",
  "Draft a friendly out-of-office email",
  "Compare REST and GraphQL with trade-offs",
];

export function EmptyState({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-4 text-center">
      <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg">
        <Sparkles className="size-7" />
      </div>
      <h2 className="text-2xl font-semibold tracking-tight">
        How can I help today?
      </h2>
      <p className="text-muted-foreground mt-2 max-w-sm text-sm">
        Ask anything, drop in an image or document, or pick a prompt to start.
      </p>
      <div className="mt-8 grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="glass glass-border hover:border-border rounded-xl px-4 py-3 text-left text-sm transition-colors"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
