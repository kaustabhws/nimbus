/**
 * Provider-agnostic chat streaming contract. The frontend and the chat route
 * depend only on these types, so additional providers (OpenAI, Anthropic,
 * Gemini, Groq, OpenRouter, local) can be added without UI changes.
 */

export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } }
  | { type: "video_url"; video_url: { url: string } };

export interface ProviderMessage {
  role: "system" | "user" | "assistant";
  content: string | ContentPart[];
}

export interface GenerationConfig {
  model: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  topK: number;
  /** Whether the model accepts thinking controls (`chat_template_kwargs`).
   *  Mistral-tokenizer models reject that field, so it must be omitted for them. */
  supportsThinking: boolean;
  /** Toggles `chat_template_kwargs.enable_thinking` for capable models. */
  reasoning: boolean;
}

export interface UsageInfo {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export type StreamEvent =
  | { type: "reasoning"; value: string }
  | { type: "text"; value: string }
  | { type: "usage"; value: UsageInfo };

export interface StreamChatParams {
  apiKey: string;
  messages: ProviderMessage[];
  config: GenerationConfig;
  signal?: AbortSignal;
}

export interface AIProvider {
  readonly id: string;
  streamChat(params: StreamChatParams): AsyncIterable<StreamEvent>;
}

/** Typed error so call sites can map provider failures to user-facing messages. */
export class AIProviderError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly retryable = false,
  ) {
    super(message);
    this.name = "AIProviderError";
  }
}
