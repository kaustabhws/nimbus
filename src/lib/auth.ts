import "server-only";
import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type DbUser = Prisma.UserGetPayload<{ include: { settings: true } }>;

/** Clerk user id for the current request, or `null` if signed out. */
export async function getAuthUserId(): Promise<string | null> {
  const { userId } = await auth();
  return userId ?? null;
}

/** Load the application user (with settings) for the current Clerk session. */
export async function getCurrentUser(): Promise<DbUser | null> {
  const clerkId = await getAuthUserId();
  if (!clerkId) return null;
  return prisma.user.findUnique({
    where: { clerkId },
    include: { settings: true },
  });
}

/**
 * Get-or-create the application user for the current Clerk session.
 * Redirects to sign-in when signed out. Use from layouts, pages, and actions.
 */
export async function ensureUser(): Promise<DbUser> {
  const clerkId = await getAuthUserId();
  if (!clerkId) redirect("/sign-in");

  const existing = await prisma.user.findUnique({
    where: { clerkId },
    include: { settings: true },
  });
  if (existing) return existing;

  const cu = await currentUser();
  const email =
    cu?.emailAddresses?.[0]?.emailAddress ?? `${clerkId}@placeholder.local`;
  const name =
    [cu?.firstName, cu?.lastName].filter(Boolean).join(" ").trim() ||
    cu?.username ||
    null;

  // Upsert guards against the race where two requests create the user at once.
  return prisma.user.upsert({
    where: { clerkId },
    create: { clerkId, email, name, imageUrl: cu?.imageUrl ?? null },
    update: {},
    include: { settings: true },
  });
}
