"use client";

import { useEffect, useState } from "react";

// Playful rotating verbs for the first few seconds, then escalating reassurance
// so a long wait (cold start / queue) never feels broken.
const FUN_WORDS = [
  "Thinking",
  "Cooking",
  "Brewing",
  "Pondering",
  "Crunching",
  "Composing",
  "Connecting the dots",
];

function labelFor(elapsedMs: number): string {
  const s = elapsedMs / 1000;
  if (s < 12) return FUN_WORDS[Math.floor(s / 2) % FUN_WORDS.length];
  if (s < 25) return "Still working on it";
  if (s < 45) return "The model is warming up — hang tight";
  return "This is taking a while. Your request may be queued — please wait";
}

export function ThinkingIndicator({ startedAt }: { startedAt: number | null }) {
  const [now, setNow] = useState(() => startedAt ?? Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = startedAt ? Math.max(0, now - startedAt) : 0;
  const label = labelFor(elapsed);
  const showSeconds = elapsed >= 12000;

  return (
    <div
      className="flex items-center gap-2 py-1"
      aria-live="polite"
      aria-label={label}
    >
      <span className="bg-linear-to-r from-indigo-500 via-violet-500 to-fuchsia-500 bg-[length:200%_100%] bg-clip-text text-sm font-medium text-transparent [animation:shimmer_2s_linear_infinite]">
        {label}
      </span>
      <span className="flex items-center gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </span>
      {showSeconds && (
        <span className="text-xs tabular-nums text-muted-foreground">
          {Math.floor(elapsed / 1000)}s
        </span>
      )}
    </div>
  );
}
