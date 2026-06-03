"use client";

import { useFormContext } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { GENERATION_LIMITS, NIM_MODELS } from "@/lib/constants";
import type { GenerationConfigInput } from "@/lib/validations";

/**
 * Shared generation-parameter fields. Render inside a react-hook-form
 * `<Form>` provider whose values include the generation config keys.
 */
export function GenerationFields() {
  const form = useFormContext<GenerationConfigInput>();
  const selectedModel = form.watch("preferredModel");
  const modelInfo = NIM_MODELS.find((m) => m.id === selectedModel);

  return (
    <div className="space-y-6">
      <FormField
        control={form.control}
        name="preferredModel"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Preferred model</FormLabel>
            <Select onValueChange={field.onChange} value={field.value}>
              <FormControl>
                <SelectTrigger className="w-full text-left py-6">
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {NIM_MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    <div className="flex flex-col">
                      <span>{m.label}</span>
                      <span className="text-muted-foreground text-xs">
                        {m.description}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(modelInfo?.supportsReasoning || modelInfo?.supportsVision) && (
              <div className="flex flex-wrap gap-1.5">
                {modelInfo?.supportsReasoning && (
                  <Badge variant="secondary">Reasoning</Badge>
                )}
                {modelInfo?.supportsVision && (
                  <Badge variant="secondary">Vision</Badge>
                )}
              </div>
            )}
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <SliderField
          name="temperature"
          label="Temperature"
          limits={GENERATION_LIMITS.temperature}
          format={(v) => v.toFixed(2)}
        />
        <SliderField
          name="topP"
          label="Top P"
          limits={GENERATION_LIMITS.topP}
          format={(v) => v.toFixed(2)}
        />
        <SliderField
          name="topK"
          label="Top K"
          limits={GENERATION_LIMITS.topK}
          format={(v) => String(v)}
        />
        <SliderField
          name="maxTokens"
          label="Max tokens"
          limits={GENERATION_LIMITS.maxTokens}
          format={(v) => v.toLocaleString()}
        />
      </div>

      <FormField
        control={form.control}
        name="reasoningDefault"
        render={({ field }) => (
          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <FormLabel>Enable reasoning by default</FormLabel>
              <FormDescription>
                Shows the model&apos;s thinking for reasoning-capable models.
              </FormDescription>
            </div>
            <FormControl>
              <Switch
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="systemPrompt"
        render={({ field }) => (
          <FormItem>
            <FormLabel>System prompt</FormLabel>
            <FormControl>
              <Textarea
                placeholder="You are a helpful assistant…"
                className="min-h-24 resize-y"
                {...field}
                value={field.value ?? ""}
              />
            </FormControl>
            <FormDescription>
              Steers tone and behaviour for every conversation. Optional.
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}

function SliderField({
  name,
  label,
  limits,
  format,
}: {
  name: "temperature" | "topP" | "topK" | "maxTokens";
  label: string;
  limits: { min: number; max: number; step: number };
  format: (v: number) => string;
}) {
  const form = useFormContext<GenerationConfigInput>();
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <div className="flex items-center justify-between">
            <FormLabel>{label}</FormLabel>
            <span className="text-muted-foreground font-mono text-xs tabular-nums">
              {format(Number(field.value))}
            </span>
          </div>
          <FormControl>
            <Slider
              min={limits.min}
              max={limits.max}
              step={limits.step}
              value={[Number(field.value)]}
              onValueChange={(v) => field.onChange(v[0])}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
