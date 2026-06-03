"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { GenerationFields } from "@/features/settings/components/generation-fields";
import { completeOnboarding } from "@/actions/user";
import { onboardingSchema, type OnboardingInput } from "@/lib/validations";
import { DEFAULT_MODEL_ID, GENERATION_DEFAULTS } from "@/lib/constants";

export function OnboardingForm() {
  const router = useRouter();
  const [showKey, setShowKey] = useState(false);

  const form = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      apiKey: "",
      preferredModel: DEFAULT_MODEL_ID,
      temperature: GENERATION_DEFAULTS.temperature,
      maxTokens: GENERATION_DEFAULTS.maxTokens,
      topP: GENERATION_DEFAULTS.topP,
      topK: GENERATION_DEFAULTS.topK,
      reasoningDefault: GENERATION_DEFAULTS.reasoningDefault,
      systemPrompt: "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  async function onSubmit(values: OnboardingInput) {
    const res = await completeOnboarding(values);
    if (res.success) {
      toast.success("You're all set!");
      router.push("/chat");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Sparkles className="size-5" />
        </div>
        <CardTitle className="text-2xl">Welcome to Nimbus</CardTitle>
        <CardDescription>
          Configure your NVIDIA NIM connection and default generation settings.
          You can change these anytime in Settings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="apiKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>NVIDIA NIM API key</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showKey ? "text" : "password"}
                        placeholder="nvapi-…"
                        autoComplete="off"
                        className="pr-10 font-mono"
                        {...field}
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((s) => !s)}
                        className="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2"
                        aria-label={showKey ? "Hide key" : "Show key"}
                      >
                        {showKey ? (
                          <EyeOff className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        )}
                      </button>
                    </div>
                  </FormControl>
                  <FormDescription>
                    Stored encrypted at rest and never exposed to the browser.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <GenerationFields />

            <Button
              type="submit"
              variant="default"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              {isSubmitting ? "Saving…" : "Finish setup"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
