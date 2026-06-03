import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ensureUser } from "@/lib/auth";
import { OnboardingForm } from "@/features/onboarding/components/onboarding-form";

export const metadata: Metadata = { title: "Get started" };

export default async function OnboardingPage() {
  const user = await ensureUser();
  if (user.onboarded) redirect("/chat");

  return (
    <div className="bg-grid relative flex min-h-svh items-center justify-center px-4 py-10">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-transparent via-background/40 to-background" />
      <OnboardingForm />
    </div>
  );
}
