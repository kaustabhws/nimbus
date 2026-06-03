import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import {
  ArrowRight,
  BarChart3,
  Brain,
  Image as ImageIcon,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const FEATURES = [
  {
    icon: Zap,
    title: "Token-by-token streaming",
    body: "Watch responses render live with sub-second time-to-first-token, powered by NVIDIA NIM.",
  },
  {
    icon: Brain,
    title: "Reasoning mode",
    body: "Toggle deep thinking for capable models and inspect the chain of thought behind each answer.",
  },
  {
    icon: ImageIcon,
    title: "Multimodal uploads",
    body: "Drop in images, video, and documents and ask questions grounded in your files.",
  },
  {
    icon: BarChart3,
    title: "Performance analytics",
    body: "Track TTFT, tokens/sec, and token spend across models with a beautiful dashboard.",
  },
];

export default async function LandingPage() {
  const { userId } = await auth();

  return (
    <div className="bg-grid relative flex min-h-svh flex-col">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-transparent via-background/40 to-background" />

      {/* Top bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-linear-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white">
            <Sparkles className="size-4" />
          </div>
          <span className="text-lg font-semibold tracking-tight">Nimbus</span>
        </div>
        <nav className="flex items-center gap-2">
          {userId ? (
            <Button asChild>
              <Link href="/chat">
                Open app <ArrowRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link href="/sign-in">Sign in</Link>
              </Button>
              <Button asChild variant="default">
                <Link href="/sign-up">Get started</Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      {/* Hero */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-6">
        <section className="flex flex-col items-center py-20 text-center sm:py-28">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/60 px-4 py-1.5 text-sm text-muted-foreground backdrop-blur">
            <span className="inline-block size-2 animate-pulse rounded-full bg-emerald-500" />
            Powered by NVIDIA NIM
          </div>
          <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
            The AI chat workspace that feels{" "}
            <span className="text-gradient">indistinguishable</span> from magic.
          </h1>
          <p className="mt-6 max-w-xl text-balance text-lg text-muted-foreground">
            Streaming conversations, reasoning mode, multimodal understanding,
            and analytics — wrapped in a premium, responsive interface.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg" variant="default">
              <Link href={userId ? "/chat" : "/sign-up"}>
                Start chatting <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href={userId ? "/analytics" : "/sign-in"}>
                {userId ? "View analytics" : "I have an account"}
              </Link>
            </Button>
          </div>
        </section>

        {/* Feature grid */}
        <section className="grid w-full grid-cols-1 gap-4 pb-24 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="glass glass-border rounded-xl p-5 transition-colors hover:border-border"
            >
              <div className="mb-3 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="size-5" />
              </div>
              <h3 className="font-medium">{f.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-6 py-6 text-sm text-muted-foreground sm:flex-row">
          <span>© {new Date().getFullYear()} Nimbus. Built with Next.js.</span>
          <span>NVIDIA NIM · Clerk · Prisma · shadcn/ui</span>
        </div>
      </footer>
    </div>
  );
}
