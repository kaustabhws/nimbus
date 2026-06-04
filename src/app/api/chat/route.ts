import { randomUUID } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/encryption";
import { checkRateLimit } from "@/lib/rate-limit";
import { CHAT_RATE_LIMIT, getModel } from "@/lib/constants";
import { chatRequestSchema } from "@/lib/validations";
import { getProvider } from "@/services/ai";
import { AIProviderError, type GenerationConfig } from "@/services/ai/provider";
import { buildProviderMessages } from "@/features/chat/lib/build-messages";
import { encodeChunk, type StreamChunk } from "@/features/chat/lib/stream-protocol";
import { generateTitle } from "@/utils/generate-title";
import type { MessageMetricDTO } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Long generations need headroom; without this the platform can kill the
// function mid-stream. (Vercel: Hobby caps at 60s, Pro/Enterprise allow this.)
export const maxDuration = 300;

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(req: Request) {
  // ── Auth ──
  const { userId: clerkId } = await auth();
  if (!clerkId) return json({ error: "Unauthorized" }, 401);

  // ── Same-origin guard ──
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return json({ error: "Cross-origin request blocked" }, 403);
  }

  // ── Rate limit ──
  const rl = checkRateLimit(
    `chat:${clerkId}`,
    CHAT_RATE_LIMIT.max,
    CHAT_RATE_LIMIT.windowMs,
  );
  if (!rl.success) {
    return json(
      { error: "You're sending messages too quickly. Please slow down." },
      429,
    );
  }

  // ── Validate body ──
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      400,
    );
  }
  const input = parsed.data;

  // ── Load user, settings, decrypt key ──
  const user = await prisma.user.findUnique({
    where: { clerkId },
    include: { settings: true },
  });
  if (!user || !user.onboarded || !user.encryptedApiKey || !user.settings) {
    return json({ error: "Please complete onboarding first." }, 400);
  }

  let apiKey: string;
  try {
    apiKey = decrypt(user.encryptedApiKey);
  } catch {
    return json(
      { error: "Your stored API key could not be read. Re-enter it in Settings." },
      400,
    );
  }

  const settings = user.settings;
  const modelId = input.model ?? settings.preferredModel;
  const reasoning = input.reasoning ?? settings.reasoningDefault;
  const supportsThinking = getModel(modelId)?.supportsReasoning ?? false;
  const config: GenerationConfig = {
    model: modelId,
    temperature: settings.temperature,
    maxTokens: settings.maxTokens,
    topP: settings.topP,
    topK: settings.topK,
    supportsThinking,
    reasoning: reasoning && supportsThinking,
  };

  // ── Resolve / create conversation ──
  let conversationId = input.conversationId ?? null;
  let newTitle: string | null = null;

  if (conversationId) {
    const owned = await prisma.conversation.findFirst({
      where: { id: conversationId, userId: user.id },
      select: { id: true },
    });
    if (!owned) return json({ error: "Conversation not found" }, 404);
  } else {
    const created = await prisma.conversation.create({
      data: {
        userId: user.id,
        title: input.content ? generateTitle(input.content) : "New chat",
        model: modelId,
      },
      select: { id: true, title: true },
    });
    conversationId = created.id;
    newTitle = created.title;
  }

  // ── Insert the user turn (unless regenerating) ──
  let userMessageId = "";
  if (!input.regenerate) {
    if (!input.content.trim() && input.attachments.length === 0) {
      return json({ error: "Message is empty" }, 400);
    }
    userMessageId = randomUUID();
    await prisma.message.create({
      data: {
        id: userMessageId,
        conversationId,
        role: "USER",
        content: input.content,
        attachments: {
          create: input.attachments.map((a) => ({
            url: a.url,
            name: a.name,
            mimeType: a.mimeType,
            size: a.size,
            kind: a.kind,
          })),
        },
      },
    });
    // Title an existing conversation from its first user message if still default.
    if (!newTitle && input.content.trim()) {
      const count = await prisma.message.count({ where: { conversationId } });
      if (count === 1) {
        newTitle = generateTitle(input.content);
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { title: newTitle },
        });
      }
    }
  }

  // ── Assemble provider messages from full history ──
  const history = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
    include: { attachments: true },
  });
  if (history.length === 0) {
    return json({ error: "Nothing to generate from" }, 400);
  }
  const providerMessages = await buildProviderMessages(
    history,
    settings.systemPrompt,
    modelId,
  );

  const assistantMessageId = randomUUID();
  const provider = getProvider("nim");
  const encoder = new TextEncoder();
  const cid = conversationId;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (chunk: StreamChunk) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(encodeChunk(chunk)));
        } catch {
          closed = true;
        }
      };

      send({
        type: "init",
        conversationId: cid,
        userMessageId,
        assistantMessageId,
      });
      if (newTitle) send({ type: "title", value: newTitle });

      let text = "";
      let reasoningText = "";
      let usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      let firstTokenAt: number | null = null;
      const startTime = Date.now();
      let hardError: string | null = null;
      let lastSavedAt = 0;
      let savedLength = 0;

      // Checkpoint the in-progress message so a long response that gets cut off
      // (function timeout, dropped connection) survives a page refresh instead
      // of vanishing. Creates the row on first call, then updates it.
      const checkpoint = async () => {
        try {
          await prisma.message.upsert({
            where: { id: assistantMessageId },
            create: {
              id: assistantMessageId,
              conversationId: cid,
              role: "ASSISTANT",
              content: text,
              reasoning: reasoningText || null,
              model: modelId,
            },
            update: { content: text, reasoning: reasoningText || null },
          });
        } catch (err) {
          console.error("failed to checkpoint assistant message", err);
        }
      };

      try {
        for await (const ev of provider.streamChat({
          apiKey,
          messages: providerMessages,
          config,
          signal: req.signal,
        })) {
          if (ev.type === "text") {
            firstTokenAt ??= Date.now();
            text += ev.value;
            send({ type: "text", value: ev.value });
          } else if (ev.type === "reasoning") {
            firstTokenAt ??= Date.now();
            reasoningText += ev.value;
            send({ type: "reasoning", value: ev.value });
          } else if (ev.type === "usage") {
            usage = ev.value;
          }

          // Persist a checkpoint at most once per second when content has grown.
          const len = text.length + reasoningText.length;
          if (len > savedLength && Date.now() - lastSavedAt > 1000) {
            lastSavedAt = Date.now();
            savedLength = len;
            await checkpoint();
          }
        }
      } catch (err) {
        if (!req.signal.aborted) {
          hardError =
            err instanceof AIProviderError
              ? err.message
              : "The model failed to respond. Please try again.";
          console.error("chat stream error", err);
        }
      }

      const endTime = Date.now();
      const aborted = req.signal.aborted;

      // ── Metrics ──
      const totalTimeMs = endTime - startTime;
      const ttftMs = (firstTokenAt ?? endTime) - startTime;
      const genMs = endTime - (firstTokenAt ?? startTime);
      const completionTokens =
        usage.completionTokens || Math.ceil(text.length / 4);
      const totalTokens = usage.totalTokens || completionTokens;
      const tokensPerSecond =
        completionTokens > 0 && genMs > 0
          ? Number((completionTokens / (genMs / 1000)).toFixed(2))
          : 0;

      const hasContent = text.length > 0 || reasoningText.length > 0;

      // ── Final persist (full content + metrics) ──
      // Upserts so it reconciles with any streamed checkpoint above.
      if (hasContent) {
        try {
          await prisma.$transaction([
            prisma.message.upsert({
              where: { id: assistantMessageId },
              create: {
                id: assistantMessageId,
                conversationId: cid,
                role: "ASSISTANT",
                content: text,
                reasoning: reasoningText || null,
                model: modelId,
                promptTokens: usage.promptTokens || null,
                completionTokens: usage.completionTokens || null,
                totalTokens: usage.totalTokens || null,
              },
              update: {
                content: text,
                reasoning: reasoningText || null,
                promptTokens: usage.promptTokens || null,
                completionTokens: usage.completionTokens || null,
                totalTokens: usage.totalTokens || null,
              },
            }),
            prisma.generationMetric.upsert({
              where: { messageId: assistantMessageId },
              create: {
                id: randomUUID(),
                userId: user.id,
                conversationId: cid,
                messageId: assistantMessageId,
                model: modelId,
                reasoningEnabled: config.reasoning,
                totalTimeMs,
                ttftMs,
                tokensPerSecond,
                promptTokens: usage.promptTokens,
                completionTokens,
                totalTokens,
              },
              update: {
                model: modelId,
                reasoningEnabled: config.reasoning,
                totalTimeMs,
                ttftMs,
                tokensPerSecond,
                promptTokens: usage.promptTokens,
                completionTokens,
                totalTokens,
              },
            }),
            prisma.conversation.update({
              where: { id: cid },
              data: { updatedAt: new Date(), model: modelId },
            }),
          ]);

          const metric: MessageMetricDTO = {
            totalTimeMs,
            ttftMs,
            tokensPerSecond,
            promptTokens: usage.promptTokens,
            completionTokens,
            totalTokens,
            model: modelId,
            reasoningEnabled: config.reasoning,
          };
          send({ type: "metrics", value: metric });
        } catch (err) {
          console.error("failed to persist assistant message", err);
        }
      }

      if (hardError && !aborted) {
        send({ type: "error", message: hardError });
      }
      send({ type: "done" });
      closed = true;
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
