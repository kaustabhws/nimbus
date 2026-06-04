/**
 * Shared, client-safe constants: the NVIDIA NIM model catalog, generation
 * defaults, and file-upload limits. No secrets or server-only imports here.
 */

export interface ModelInfo {
  id: string;
  label: string;
  description: string;
  /** Model can natively reason via `chat_template_kwargs.enable_thinking`. */
  supportsReasoning: boolean;
  /** Model accepts image/video content parts. */
  supportsVision: boolean;
  contextWindow: number;
  /** True for user-added custom models (capabilities unknown → treated as text). */
  custom?: boolean;
}

// Model ids verified against the NVIDIA build catalog (build.nvidia.com /
// docs.api.nvidia.com). If your account exposes different ids, confirm with
// `GET https://integrate.api.nvidia.com/v1/models` and adjust the `id` here.
export const NIM_MODELS: ModelInfo[] = [
  {
    id: "qwen/qwen3.5-397b-a17b",
    label: "Qwen3.5 397B",
    description: "Flagship MoE model with toggleable thinking.",
    supportsReasoning: true,
    supportsVision: false,
    contextWindow: 131072,
  },
  {
    id: "deepseek-ai/deepseek-v4-flash",
    label: "DeepSeek V4 Flash",
    description: "284B MoE, 1M context — fast coding and agents.",
    supportsReasoning: true,
    supportsVision: false,
    contextWindow: 1_000_000,
  },
  {
    id: "openai/gpt-oss-120b",
    label: "GPT-OSS 120B",
    description: "OpenAI open-weight reasoning MoE.",
    supportsReasoning: true,
    supportsVision: false,
    contextWindow: 131072,
  },
  {
    id: "z-ai/glm-5.1",
    label: "GLM-5.1",
    description: "Z.ai flagship for agentic engineering and reasoning.",
    supportsReasoning: true,
    supportsVision: false,
    contextWindow: 131072,
  },
  {
    id: "moonshotai/kimi-k2.6",
    label: "Kimi K2.6",
    description: "Moonshot multimodal agentic model with thinking.",
    supportsReasoning: true,
    supportsVision: true,
    contextWindow: 262144,
  },
  {
    id: "qwen/qwen3-coder-480b-a35b-instruct",
    label: "Qwen3 Coder 480B",
    description: "Coding-specialist MoE with 256K context.",
    supportsReasoning: false,
    supportsVision: false,
    contextWindow: 262144,
  },
  {
    id: "mistralai/mistral-large-3-675b-instruct-2512",
    label: "Mistral Large 3 675B",
    description: "Multimodal 675B MoE for production assistants.",
    supportsReasoning: false,
    supportsVision: true,
    contextWindow: 262144,
  },
  {
    id: "meta/llama-3.2-90b-vision-instruct",
    label: "Llama 3.2 90B Vision",
    description: "Multimodal model that understands images.",
    supportsReasoning: false,
    supportsVision: true,
    contextWindow: 131072,
  },
  {
    id: "meta/llama-3.3-70b-instruct",
    label: "Llama 3.3 70B",
    description: "Strong general-purpose instruction model.",
    supportsReasoning: false,
    supportsVision: false,
    contextWindow: 131072,
  },
];

export const DEFAULT_MODEL_ID = NIM_MODELS[0].id;

export function getModel(id: string): ModelInfo | undefined {
  return NIM_MODELS.find((m) => m.id === id);
}

/** Build a ModelInfo for a user-added custom model id (capabilities unknown). */
export function toCustomModel(id: string): ModelInfo {
  return {
    id,
    label: id,
    description: "Custom model",
    supportsReasoning: false,
    supportsVision: false,
    contextWindow: 0,
    custom: true,
  };
}

/** Whether a model id is a known built-in or one of the user's custom models. */
export function isKnownModel(id: string, customModels: string[] = []): boolean {
  return !!getModel(id) || customModels.includes(id);
}

/** Default generation configuration applied at onboarding. */
export const GENERATION_DEFAULTS = {
  temperature: 0.7,
  maxTokens: 4096,
  topP: 0.8,
  topK: 20,
  reasoningDefault: false,
  systemPrompt: "",
} as const;

export const GENERATION_LIMITS = {
  temperature: { min: 0, max: 2, step: 0.05 },
  maxTokens: { min: 256, max: 32768, step: 256 },
  topP: { min: 0, max: 1, step: 0.05 },
  topK: { min: 0, max: 100, step: 1 },
} as const;

// ── File uploads ────────────────────────────────────────────────────────────

export const MAX_FILE_SIZE = {
  image: 8 * 1024 * 1024, // 8 MB
  video: 64 * 1024 * 1024, // 64 MB
  document: 16 * 1024 * 1024, // 16 MB
} as const;

export const ACCEPTED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const ACCEPTED_VIDEO_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
] as const;

export const ACCEPTED_DOCUMENT_TYPES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
] as const;

export const ACCEPTED_FILE_TYPES = [
  ...ACCEPTED_IMAGE_TYPES,
  ...ACCEPTED_VIDEO_TYPES,
  ...ACCEPTED_DOCUMENT_TYPES,
];

export const NIM_BASE_URL = "https://integrate.api.nvidia.com/v1";

export const CHAT_RATE_LIMIT = {
  /** Max chat generations per window, per user. */
  max: 30,
  windowMs: 60_000,
} as const;
