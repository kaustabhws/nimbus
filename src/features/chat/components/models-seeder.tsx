"use client";

import { useEffect } from "react";
import { useModelsStore } from "@/features/chat/store/models-store";

/** Seeds the client models store with the user's custom models. */
export function ModelsSeeder({ customModels }: { customModels: string[] }) {
  const seed = useModelsStore((s) => s.seed);
  useEffect(() => {
    seed(customModels);
  }, [customModels, seed]);
  return null;
}
