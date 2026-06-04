import "server-only";
import { NIM_BASE_URL } from "@/lib/constants";
import {
  AIProvider,
  AIProviderError,
  StreamChatParams,
  StreamEvent,
} from "@/services/ai/provider";

const THINK_OPEN = "<think>";
const THINK_CLOSE = "</think>";

/**
 * Incrementally splits a streamed text channel into `text` and `reasoning`
 * events based on `<think>…</think>` markers, tolerating markers that straddle
 * chunk boundaries. Models that expose `delta.reasoning_content` separately
 * never trigger this path; it is a fallback for models that inline thinking.
 */
class ThinkTagSplitter {
  private inThink = false;
  private buffer = "";

  push(delta: string): StreamEvent[] {
    const events: StreamEvent[] = [];
    let work = this.buffer + delta;
    this.buffer = "";

    // Process the working string until only a possible partial marker remains.
     
    while (true) {
      if (!this.inThink) {
        const idx = work.indexOf(THINK_OPEN);
        if (idx === -1) break;
        if (idx > 0) events.push({ type: "text", value: work.slice(0, idx) });
        work = work.slice(idx + THINK_OPEN.length);
        this.inThink = true;
      } else {
        const idx = work.indexOf(THINK_CLOSE);
        if (idx === -1) break;
        if (idx > 0)
          events.push({ type: "reasoning", value: work.slice(0, idx) });
        work = work.slice(idx + THINK_CLOSE.length);
        this.inThink = false;
      }
    }

    // Retain a tail that could be the prefix of a marker; emit the rest now.
    const marker = this.inThink ? THINK_CLOSE : THINK_OPEN;
    const keep = Math.min(work.length, marker.length - 1);
    const emit = work.slice(0, work.length - keep);
    this.buffer = work.slice(work.length - keep);

    if (emit) {
      events.push({
        type: this.inThink ? "reasoning" : "text",
        value: emit,
      });
    }
    return events;
  }

  flush(): StreamEvent[] {
    if (!this.buffer) return [];
    const event: StreamEvent = {
      type: this.inThink ? "reasoning" : "text",
      value: this.buffer,
    };
    this.buffer = "";
    return [event];
  }
}

interface NimDelta {
  content?: string | null;
  reasoning_content?: string | null;
}

interface NimChunk {
  choices?: { delta?: NimDelta; finish_reason?: string | null }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  } | null;
}

const MAX_RETRIES = 2;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class NimProvider implements AIProvider {
  readonly id = "nim";

  async *streamChat(params: StreamChatParams): AsyncIterable<StreamEvent> {
    const { apiKey, messages, config, signal } = params;

    // NIM reasoning families gate their think chain differently: some on
    // `chat_template_kwargs.enable_thinking`, some on `thinking`, and others on
    // the top-level `reasoning_effort` field — so we set all of them together.
    // Mistral-tokenizer models reject `chat_template_kwargs` entirely (400), so
    // we only attach the thinking controls for models that support them.
    const payload = {
      model: config.model,
      messages,
      max_tokens: config.maxTokens,
      temperature: config.temperature,
      top_p: config.topP,
      top_k: config.topK,
      stream: true,
      stream_options: { include_usage: true },
      ...(config.supportsThinking
        ? {
            chat_template_kwargs: {
              enable_thinking: config.reasoning,
              thinking: config.reasoning,
            },
            ...(config.reasoning ? { reasoning_effort: "high" } : {}),
          }
        : {}),
    };

    const response = await this.fetchWithRetry(apiKey, payload, signal);
    if (!response.body) {
      throw new AIProviderError("NVIDIA NIM returned an empty response body.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const splitter = new ThinkTagSplitter();
    let sawReasoningContent = false;
    let buffered = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffered += decoder.decode(value, { stream: true });

        // SSE frames are separated by double newlines.
        const frames = buffered.split("\n\n");
        buffered = frames.pop() ?? "";

        for (const frame of frames) {
          for (const line of frame.split("\n")) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const data = trimmed.slice(5).trim();
            if (data === "[DONE]") continue;

            let chunk: NimChunk;
            try {
              chunk = JSON.parse(data);
            } catch {
              continue;
            }

            const delta = chunk.choices?.[0]?.delta;
            if (delta?.reasoning_content) {
              sawReasoningContent = true;
              yield { type: "reasoning", value: delta.reasoning_content };
            }
            if (delta?.content) {
              if (sawReasoningContent) {
                // Reasoning already separated by the API; pass content through.
                yield { type: "text", value: delta.content };
              } else {
                for (const ev of splitter.push(delta.content)) yield ev;
              }
            }
            if (chunk.usage) {
              yield {
                type: "usage",
                value: {
                  promptTokens: chunk.usage.prompt_tokens ?? 0,
                  completionTokens: chunk.usage.completion_tokens ?? 0,
                  totalTokens: chunk.usage.total_tokens ?? 0,
                },
              };
            }
          }
        }
      }
      for (const ev of splitter.flush()) yield ev;
    } finally {
      reader.releaseLock();
    }
  }

  private async fetchWithRetry(
    apiKey: string,
    payload: unknown,
    signal?: AbortSignal,
  ): Promise<Response> {
    let attempt = 0;
    // Only retry the initial connection; never after tokens have streamed.
    while (true) {
      let response: Response;
      try {
        response = await fetch(`${NIM_BASE_URL}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          body: JSON.stringify(payload),
          signal,
        });
      } catch (err) {
        if (signal?.aborted) throw err;
        if (attempt < MAX_RETRIES) {
          await sleep(400 * 2 ** attempt);
          attempt++;
          continue;
        }
        throw new AIProviderError(
          "Could not reach NVIDIA NIM. Check your network and try again.",
          undefined,
          true,
        );
      }

      if (response.ok) return response;

      const status = response.status;
      const body = await response.text().catch(() => "");

      if (status === 401 || status === 403) {
        throw new AIProviderError(
          "NVIDIA NIM rejected your API key. Update it in Settings.",
          status,
        );
      }
      if ((status === 429 || status >= 500) && attempt < MAX_RETRIES) {
        await sleep(500 * 2 ** attempt);
        attempt++;
        continue;
      }
      throw new AIProviderError(
        `NVIDIA NIM error (${status}): ${body.slice(0, 300) || response.statusText}`,
        status,
        status === 429 || status >= 500,
      );
    }
  }
}

/** Pull a human-readable message out of a NIM JSON/text error body. */
function parseNimError(status: number, body: string): string {
  try {
    const json = JSON.parse(body);
    const msg = json?.error?.message ?? json?.message ?? json?.detail;
    if (typeof msg === "string" && msg.trim()) return msg;
  } catch {
    /* not JSON */
  }
  return body.slice(0, 300) || `Request failed with status ${status}`;
}

/**
 * Verify a model id is usable with the given key by sending one tiny
 * non-streaming completion. Returns `{ ok }` or `{ ok:false, error }` with a
 * reason suitable for showing to the user. No thinking controls are sent so
 * tokenizer-strict models (e.g. Mistral) don't 400 spuriously.
 */
export async function verifyNimModel(
  apiKey: string,
  modelId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(`${NIM_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        model: modelId,
        messages: [{ role: "user", content: "Hi" }],
        max_tokens: 8,
        temperature: 0,
        stream: false,
      }),
      signal: controller.signal,
    });

    if (res.ok) return { ok: true };

    const body = await res.text().catch(() => "");
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        error: "Your API key was rejected. Check it in Settings.",
      };
    }
    return { ok: false, error: parseNimError(res.status, body) };
  } catch (err) {
    if (controller.signal.aborted) {
      return { ok: false, error: "The model didn't respond in time (timeout)." };
    }
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Could not reach NVIDIA NIM. Check your connection.",
    };
  } finally {
    clearTimeout(timeout);
  }
}
