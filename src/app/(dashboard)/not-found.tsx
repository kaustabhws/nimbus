import Link from "next/link";
import { MessageSquareDashed } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardNotFound() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <MessageSquareDashed className="size-6" />
      </div>
      <div>
        <h2 className="text-lg font-semibold">Conversation not found</h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          This conversation may have been deleted, or it never belonged to your
          account.
        </p>
      </div>
      <Button asChild variant="default">
        <Link href="/chat">Start a new chat</Link>
      </Button>
    </div>
  );
}
