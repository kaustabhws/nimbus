import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="bg-grid flex min-h-svh flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-transparent via-background/40 to-background" />
      <p className="text-gradient text-6xl font-bold">404</p>
      <div>
        <h1 className="text-xl font-semibold">Page not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The page you&apos;re looking for doesn&apos;t exist or has moved.
        </p>
      </div>
      <Button asChild variant="default">
        <Link href="/">Back home</Link>
      </Button>
    </div>
  );
}
