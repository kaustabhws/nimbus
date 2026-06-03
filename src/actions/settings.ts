"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/encryption";
import { settingsSchema } from "@/lib/validations";
import type { ActionResult } from "@/actions/user";

export async function updateSettings(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid settings",
    };
  }

  const { apiKey, theme, ...config } = parsed.data;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.userSettings.upsert({
        where: { userId: user.id },
        create: { userId: user.id, ...config },
        update: { ...config },
      });
      const userData: { encryptedApiKey?: string; theme?: string } = {};
      if (apiKey) userData.encryptedApiKey = encrypt(apiKey);
      if (theme) userData.theme = theme;
      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id: user.id }, data: userData });
      }
    });
  } catch (err) {
    console.error("updateSettings failed", err);
    return { success: false, error: "Could not update settings. Try again." };
  }

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { success: true };
}
