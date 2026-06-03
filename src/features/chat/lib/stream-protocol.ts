import type { MessageMetricDTO } from "@/types/chat";

/**
 * Newline-delimited JSON protocol used between the `/api/chat` route and the
 * client `useChatStream` hook. Each line is one JSON-encoded `StreamChunk`.
 * This is framework-agnostic (no server-only imports) so both sides share it.
 */
export type StreamChunk =
  | { type: "init"; conversationId: string; userMessageId: string; assistantMessageId: string }
  | { type: "reasoning"; value: string }
  | { type: "text"; value: string }
  | { type: "metrics"; value: MessageMetricDTO }
  | { type: "title"; value: string }
  | { type: "done" }
  | { type: "error"; message: string };

export function encodeChunk(chunk: StreamChunk): string {
  return JSON.stringify(chunk) + "\n";
}

/**
 * Stateful decoder that turns raw streamed text into `StreamChunk`s,
 * buffering partial trailing lines across reads.
 */
export function createChunkDecoder() {
  let buffer = "";
  return {
    decode(textPart: string): StreamChunk[] {
      buffer += textPart;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      const chunks: StreamChunk[] = [];
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          chunks.push(JSON.parse(trimmed) as StreamChunk);
        } catch {
          // Ignore malformed partials.
        }
      }
      return chunks;
    },
    flush(): StreamChunk[] {
      const trimmed = buffer.trim();
      buffer = "";
      if (!trimmed) return [];
      try {
        return [JSON.parse(trimmed) as StreamChunk];
      } catch {
        return [];
      }
    },
  };
}
