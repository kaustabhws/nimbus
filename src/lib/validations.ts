import { z } from "zod";
import { GENERATION_LIMITS } from "@/lib/constants";

/** A NIM model id: "publisher/model" with optional dots, dashes, colons. */
export const customModelSchema = z
  .string()
  .trim()
  .min(3, "Enter a model id")
  .max(200)
  .regex(
    /^[A-Za-z0-9._-]+\/[A-Za-z0-9._:-]+$/,
    "Use the format publisher/model, e.g. stepfun-ai/step-3.7-flash",
  );

const modelIdField = z.string().trim().min(1).max(200);

/** Generation parameters shared by onboarding and settings. */
export const generationConfigSchema = z.object({
  // Accepts built-in and custom models; custom ids are verified separately.
  preferredModel: modelIdField,
  temperature: z
    .number()
    .min(GENERATION_LIMITS.temperature.min)
    .max(GENERATION_LIMITS.temperature.max),
  maxTokens: z
    .number()
    .int()
    .min(GENERATION_LIMITS.maxTokens.min)
    .max(GENERATION_LIMITS.maxTokens.max),
  topP: z.number().min(GENERATION_LIMITS.topP.min).max(GENERATION_LIMITS.topP.max),
  topK: z
    .number()
    .int()
    .min(GENERATION_LIMITS.topK.min)
    .max(GENERATION_LIMITS.topK.max),
  reasoningDefault: z.boolean(),
  systemPrompt: z.string().max(8000).optional(),
});

const apiKeySchema = z
  .string()
  .trim()
  .min(20, "That doesn't look like a valid NVIDIA API key")
  .max(200);

/** Onboarding requires the API key up front. */
export const onboardingSchema = generationConfigSchema.extend({
  apiKey: apiKeySchema,
});

/** Settings can update the API key optionally (blank = keep existing). */
export const settingsSchema = generationConfigSchema.extend({
  apiKey: z
    .string()
    .trim()
    .max(200)
    .optional()
    .refine(
      (v) => !v || v.length >= 20,
      "That doesn't look like a valid NVIDIA API key",
    ),
  theme: z.enum(["light", "dark", "system"]).optional(),
});

export const renameConversationSchema = z.object({
  conversationId: z.string().min(1),
  title: z.string().trim().min(1, "Title is required").max(120),
});

export type GenerationConfigInput = z.infer<typeof generationConfigSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;

// ── Chat request (validated in the /api/chat route) ──────────────────────────

export const chatAttachmentSchema = z.object({
  url: z.string().url(),
  name: z.string().min(1).max(300),
  mimeType: z.string().min(1).max(120),
  size: z.number().int().nonnegative(),
  kind: z.enum(["IMAGE", "VIDEO", "DOCUMENT"]),
});

export const chatRequestSchema = z.object({
  conversationId: z.string().min(1).optional(),
  content: z.string().max(32000),
  attachments: z.array(chatAttachmentSchema).max(8).optional().default([]),
  model: modelIdField.optional(),
  reasoning: z.boolean().optional(),
  /** When regenerating, the assistant message id to replace. */
  regenerate: z.boolean().optional(),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
