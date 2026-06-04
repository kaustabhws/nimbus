"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GenerationFields } from "@/features/settings/components/generation-fields";
import { updateSettings } from "@/actions/settings";
import { settingsSchema, type SettingsInput } from "@/lib/validations";

interface Props {
  defaults: {
    preferredModel: string;
    temperature: number;
    maxTokens: number;
    topP: number;
    topK: number;
    reasoningDefault: boolean;
    systemPrompt: string;
  };
  hasApiKey: boolean;
}

export function SettingsForm({ defaults, hasApiKey }: Props) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [showKey, setShowKey] = useState(false);

  const form = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      apiKey: "",
      theme: (theme as "light" | "dark" | "system") ?? "system",
      ...defaults,
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  async function onSubmit(values: SettingsInput) {
    const res = await updateSettings(values);
    if (res.success) {
      if (values.theme) setTheme(values.theme);
      form.resetField("apiKey", { defaultValue: "" });
      toast.success("Settings saved");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* API key */}
        <Card>
          <CardHeader>
            <CardTitle>NVIDIA NIM API key</CardTitle>
            <CardDescription>
              Stored encrypted at rest and never exposed to the browser.
              {hasApiKey
                ? " Leave blank to keep your current key."
                : " No key on file yet — add one to start chatting."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FormField
              control={form.control}
              name="apiKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    <KeyRound className="size-3.5" />
                    {hasApiKey ? "Replace API key" : "API key"}
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showKey ? "text" : "password"}
                        placeholder={hasApiKey ? "•••••••••• (unchanged)" : "nvapi-…"}
                        autoComplete="off"
                        className="pr-10 font-mono"
                        {...field}
                        value={field.value ?? ""}
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((s) => !s)}
                        className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Generation parameters */}
        <Card>
          <CardHeader>
            <CardTitle>Generation</CardTitle>
            <CardDescription>
              Defaults applied to every new conversation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GenerationFields allowCustomModels />
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Choose how Nimbus looks.</CardDescription>
          </CardHeader>
          <CardContent>
            <FormField
              control={form.control}
              name="theme"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Theme</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value ?? "system"}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full sm:w-60">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="dark">Dark</SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Applied immediately on save.
                  </FormDescription>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" variant="default" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            {isSubmitting ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
