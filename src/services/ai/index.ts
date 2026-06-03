import "server-only";
import { AIProvider } from "@/services/ai/provider";
import { NimProvider } from "@/services/ai/nim-provider";

export type ProviderId = "nim";

const providers: Record<ProviderId, AIProvider> = {
  nim: new NimProvider(),
};

/**
 * Resolve an AI provider by id. Today only NVIDIA NIM is wired up; add new
 * implementations here and the rest of the app continues to work unchanged.
 */
export function getProvider(id: ProviderId = "nim"): AIProvider {
  return providers[id];
}

export * from "@/services/ai/provider";
