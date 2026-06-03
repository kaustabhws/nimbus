/** Client-facing chat DTOs (serializable; no Prisma imports so they are safe in client components). */

export type MessageRole = "USER" | "ASSISTANT" | "SYSTEM";
export type AttachmentKind = "IMAGE" | "VIDEO" | "DOCUMENT";

export interface AttachmentDTO {
  id: string;
  url: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AttachmentKind;
}

export interface MessageMetricDTO {
  totalTimeMs: number;
  ttftMs: number;
  tokensPerSecond: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  model: string;
  reasoningEnabled: boolean;
}

export interface MessageDTO {
  id: string;
  role: MessageRole;
  content: string;
  reasoning: string | null;
  model: string | null;
  createdAt: string;
  attachments: AttachmentDTO[];
  metric: MessageMetricDTO | null;
}

export interface ConversationDTO {
  id: string;
  title: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  /** Per-conversation model selection; null falls back to the user's settings. */
  model?: string | null;
}

/** A draft attachment staged in the composer before the message is sent. */
export interface PendingAttachment {
  url: string;
  name: string;
  mimeType: string;
  size: number;
  kind: AttachmentKind;
}

/** Per-request overrides the composer can send alongside a turn. */
export interface ChatRequestOverrides {
  model?: string;
  reasoning?: boolean;
}
