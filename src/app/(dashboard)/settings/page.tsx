import type { Metadata } from "next";
import { ensureUser } from "@/lib/auth";
import { SettingsForm } from "@/features/settings/components/settings-form";
import { SidebarToggle } from "@/features/sidebar/components/sidebar-toggle";
import { GENERATION_DEFAULTS, DEFAULT_MODEL_ID } from "@/lib/constants";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await ensureUser();
  const s = user.settings;

  const defaults = {
    preferredModel: s?.preferredModel ?? DEFAULT_MODEL_ID,
    temperature: s?.temperature ?? GENERATION_DEFAULTS.temperature,
    maxTokens: s?.maxTokens ?? GENERATION_DEFAULTS.maxTokens,
    topP: s?.topP ?? GENERATION_DEFAULTS.topP,
    topK: s?.topK ?? GENERATION_DEFAULTS.topK,
    reasoningDefault: s?.reasoningDefault ?? GENERATION_DEFAULTS.reasoningDefault,
    systemPrompt: s?.systemPrompt ?? "",
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto scrollbar-thin">
      <header className="glass flex h-12 shrink-0 items-center gap-1.5 border-b px-3 md:px-6">
        <SidebarToggle />
        <h1 className="text-sm font-medium">Settings</h1>
      </header>

      <div className="mx-auto w-full max-w-2xl space-y-6 p-4 md:p-6">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Settings</h2>
          <p className="text-sm text-muted-foreground">
            Manage your NVIDIA NIM connection, generation defaults, and theme.
          </p>
        </div>

        <SettingsForm defaults={defaults} hasApiKey={!!user.encryptedApiKey} />
      </div>
    </div>
  );
}
