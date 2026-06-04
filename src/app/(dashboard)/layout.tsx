import { redirect } from "next/navigation";
import { ensureUser } from "@/lib/auth";
import { listConversations } from "@/features/chat/lib/queries";
import { AppSidebar } from "@/features/sidebar/components/app-sidebar";
import { CommandMenu } from "@/components/command-menu";
import { ModelsSeeder } from "@/features/chat/components/models-seeder";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await ensureUser();
  if (!user.onboarded) redirect("/onboarding");

  const conversations = await listConversations(user.id);

  return (
    <div className="flex h-svh overflow-hidden bg-background">
      <ModelsSeeder customModels={user.settings?.customModels ?? []} />
      <AppSidebar
        conversations={conversations}
        userName={user.name}
        userEmail={user.email}
        userImage={user.imageUrl}
      />
      <main className="relative flex min-w-0 flex-1 flex-col">{children}</main>
      <CommandMenu conversations={conversations} />
    </div>
  );
}
