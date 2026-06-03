import "server-only";
import type { Attachment, Message } from "@prisma/client";
import type { ContentPart, ProviderMessage } from "@/services/ai/provider";
import { getModel } from "@/lib/constants";

type MessageWithAttachments = Message & { attachments: Attachment[] };

// NIM vision models accept images inline as base64 data URIs (they do not fetch
// remote URLs). Keep the inlined payload modest; images are downscaled on the
// client before upload, but guard here against anything unexpectedly large.
const MAX_INLINE_BYTES = 4 * 1024 * 1024;

/** Fetch an uploaded image and return a `data:` URI, or null on failure/oversize. */
async function imageToDataUri(
  url: string,
  mimeType: string,
): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > MAX_INLINE_BYTES) return null;
    const base64 = Buffer.from(bytes).toString("base64");
    const mime = mimeType || "image/jpeg";
    return `data:${mime};base64,${base64}`;
  } catch {
    return null;
  }
}

/**
 * Convert stored conversation history into provider messages, attaching the
 * system prompt and preparing multimodal content. Images are inlined as base64
 * data URIs for vision-capable models; otherwise a short note is added so the
 * model (and user) understand why an attachment was skipped.
 */
export async function buildProviderMessages(
  history: MessageWithAttachments[],
  systemPrompt: string | null | undefined,
  modelId: string,
): Promise<ProviderMessage[]> {
  const model = getModel(modelId);
  const supportsVision = model?.supportsVision ?? false;
  const messages: ProviderMessage[] = [];

  if (systemPrompt && systemPrompt.trim()) {
    messages.push({ role: "system", content: systemPrompt.trim() });
  }

  for (const m of history) {
    if (m.role === "SYSTEM") continue;
    const role = m.role === "USER" ? "user" : "assistant";

    if (role === "assistant" || m.attachments.length === 0) {
      messages.push({ role, content: m.content });
      continue;
    }

    // User message with attachments.
    const parts: ContentPart[] = [];
    if (m.content.trim()) parts.push({ type: "text", text: m.content });

    for (const a of m.attachments) {
      if (a.kind === "IMAGE" && supportsVision) {
        const dataUri = await imageToDataUri(a.url, a.mimeType);
        if (dataUri) {
          parts.push({ type: "image_url", image_url: { url: dataUri } });
        } else {
          parts.push({
            type: "text",
            text: `[Image "${a.name}" could not be loaded.]`,
          });
        }
      } else if (a.kind === "IMAGE" || a.kind === "VIDEO") {
        // Vision content but a model that can't see it.
        parts.push({
          type: "text",
          text: `[The user attached ${a.kind === "IMAGE" ? "an image" : "a video"} ("${a.name}"), but the current model cannot process it. Ask them to switch to a vision-capable model.]`,
        });
      } else {
        // Documents: reference by name (content extraction is out of scope).
        parts.push({
          type: "text",
          text: `[Attached document: ${a.name}]`,
        });
      }
    }

    messages.push({
      role,
      content:
        parts.length === 1 && parts[0].type === "text" ? parts[0].text : parts,
    });
  }

  return messages;
}
