"use server";

import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/encryption";
import { verifyNimModel } from "@/services/ai/nim-provider";
import { getModel } from "@/lib/constants";
import { customModelSchema } from "@/lib/validations";
import type { ActionResult } from "@/actions/user";

/**
 * Verify a custom model id against NIM (a tiny live test message) and, if it
 * responds, save it to the user's profile. Returns a specific error otherwise.
 */
export async function addCustomModel(
  modelInput: string,
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const parsed = customModelSchema.safeParse(modelInput);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]!.message };
  }
  const id = parsed.data;

  if (getModel(id)) {
    return { success: false, error: "That model is already available." };
  }
  const existing = user.settings?.customModels ?? [];
  if (existing.includes(id)) {
    return { success: false, error: "You've already added that model." };
  }
  if (!user.encryptedApiKey) {
    return {
      success: false,
      error: "Add your NVIDIA NIM API key in Settings first.",
    };
  }
  if (!user.settings) {
    return { success: false, error: "Complete onboarding first." };
  }

  let apiKey: string;
  try {
    apiKey = decrypt(user.encryptedApiKey);
  } catch {
    return {
      success: false,
      error: "Your stored API key could not be read. Re-enter it in Settings.",
    };
  }

  const result = await verifyNimModel(apiKey, id);
  if (!result.ok) return { success: false, error: result.error };

  await prisma.userSettings.update({
    where: { userId: user.id },
    data: { customModels: { set: [...existing, id] } },
  });

  return { success: true, data: { id } };
}

export async function removeCustomModel(
  modelId: string,
): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user || !user.settings) {
    return { success: false, error: "Not authenticated" };
  }
  const next = (user.settings.customModels ?? []).filter((m) => m !== modelId);
  await prisma.userSettings.update({
    where: { userId: user.id },
    data: { customModels: { set: next } },
  });
  return { success: true };
}
