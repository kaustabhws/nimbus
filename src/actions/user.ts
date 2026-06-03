"use server";

import { revalidatePath } from "next/cache";
import { ensureUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/encryption";
import { onboardingSchema } from "@/lib/validations";

export type ActionResult<T = undefined> =
  | { success: true; data?: T }
  | { success: false; error: string };

/**
 * Persist the user's initial configuration: encrypt and store their NVIDIA NIM
 * key, create their UserSettings row, and mark them onboarded.
 */
export async function completeOnboarding(
  input: unknown,
): Promise<ActionResult> {
  const user = await ensureUser();

  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid configuration",
    };
  }

  const { apiKey, ...config } = parsed.data;

  try {
    await prisma.$transaction([
      prisma.userSettings.upsert({
        where: { userId: user.id },
        create: { userId: user.id, ...config },
        update: { ...config },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { encryptedApiKey: encrypt(apiKey), onboarded: true },
      }),
    ]);
  } catch (err) {
    console.error("completeOnboarding failed", err);
    return { success: false, error: "Could not save your settings. Try again." };
  }

  revalidatePath("/", "layout");
  return { success: true };
}
