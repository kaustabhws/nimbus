"use client";

import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { toast } from "sonner";
import { Plus, X } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { AddCustomModelDialog } from "@/features/chat/components/add-custom-model-dialog";
import { useModelsStore } from "@/features/chat/store/models-store";
import { removeCustomModel } from "@/actions/models";
import { GENERATION_LIMITS } from "@/lib/constants";
import type { GenerationConfigInput } from "@/lib/validations";

/**
 * Shared generation-parameter fields. Render inside a react-hook-form
 * `<Form>` provider whose values include the generation config keys.
 * `allowCustomModels` enables adding/removing custom models (settings only —
 * not onboarding, where no API key exists yet to verify against).
 */
export function GenerationFields({
  allowCustomModels = false,
}: {
  allowCustomModels?: boolean;
}) {
  const form = useFormContext<GenerationConfigInput>();
  const selectedModel = form.watch("preferredModel");
  const models = useModelsStore((s) => s.models);
  const customIds = useModelsStore((s) => s.customIds);
  const removeFromStore = useModelsStore((s) => s.remove);
  const modelInfo = models.find((m) => m.id === selectedModel);
  const [addOpen, setAddOpen] = useState(false);

  async function handleRemoveCustom(id: string) {
    removeFromStore(id);
    if (selectedModel === id && models[0]) {
      form.setValue("preferredModel", models[0].id);
    }
    const res = await removeCustomModel(id);
    if (!res.success) toast.error(res.error);
  }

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
                {models.map((m) => (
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
            {(modelInfo?.supportsReasoning ||
              modelInfo?.supportsVision ||
              modelInfo?.custom) && (
              <div className="flex flex-wrap gap-1.5">
                {modelInfo?.supportsReasoning && (
                  <Badge variant="secondary">Reasoning</Badge>
                )}
                {modelInfo?.supportsVision && (
                  <Badge variant="secondary">Vision</Badge>
                )}
                {modelInfo?.custom && <Badge variant="outline">Custom</Badge>}
              </div>
            )}

            {allowCustomModels && (
              <div className="space-y-2 pt-1">
                {customIds.length > 0 && (
                  <ul className="space-y-1">
                    {customIds.map((id) => (
                      <li
                        key={id}
                        className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-sm"
                      >
                        <span className="truncate font-mono text-xs">{id}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustom(id)}
                          className="text-muted-foreground hover:text-destructive shrink-0"
                          aria-label={`Remove ${id}`}
                        >
                          <X className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAddOpen(true)}
                >
                  <Plus className="size-3.5" /> Add custom model
                </Button>
                <AddCustomModelDialog
                  open={addOpen}
                  onOpenChange={setAddOpen}
                  onAdded={(id) => form.setValue("preferredModel", id)}
                />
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
