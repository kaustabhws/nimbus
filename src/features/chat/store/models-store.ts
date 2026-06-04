import { create } from "zustand";
import { NIM_MODELS, toCustomModel, type ModelInfo } from "@/lib/constants";

/**
 * Client list of selectable models = built-in NIM models + the user's custom
 * models. Seeded from the server in the dashboard layout; defaults to the
 * built-ins elsewhere (e.g. onboarding, where custom models aren't available).
 */
interface ModelsState {
  customIds: string[];
  models: ModelInfo[];
  seed: (customIds: string[]) => void;
  add: (id: string) => void;
  remove: (id: string) => void;
}

function build(customIds: string[]): ModelInfo[] {
  return [...NIM_MODELS, ...customIds.map(toCustomModel)];
}

export const useModelsStore = create<ModelsState>((set) => ({
  customIds: [],
  models: NIM_MODELS,

  seed: (customIds) => set({ customIds, models: build(customIds) }),

  add: (id) =>
    set((s) => {
      if (s.customIds.includes(id) || NIM_MODELS.some((m) => m.id === id)) {
        return s;
      }
      const customIds = [...s.customIds, id];
      return { customIds, models: build(customIds) };
    }),

  remove: (id) =>
    set((s) => {
      const customIds = s.customIds.filter((m) => m !== id);
      return { customIds, models: build(customIds) };
    }),
}));
