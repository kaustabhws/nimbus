"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DEFAULT_MODEL_ID } from "@/lib/constants";
import { useModelsStore } from "@/features/chat/store/models-store";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The model that produced the current response (the default selection). */
  currentModel: string | null;
  onConfirm: (model: string) => void;
}

export function RegenerateDialog({
  open,
  onOpenChange,
  currentModel,
  onConfirm,
}: Props) {
  const models = useModelsStore((s) => s.models);
  const initial =
    currentModel && models.some((m) => m.id === currentModel)
      ? currentModel
      : DEFAULT_MODEL_ID;
  const [model, setModel] = useState(initial);

  // Reset the selection to the current model each time the dialog opens.
  function handleOpenChange(next: boolean) {
    if (next) setModel(initial);
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Regenerate response</DialogTitle>
          <DialogDescription>
            The current response will be removed and replaced with a new one.
            Choose the model to use.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label className="text-sm font-medium">Model</label>
          <Select value={model} onValueChange={setModel}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {models.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false);
              onConfirm(model);
            }}
          >
            <RotateCcw className="size-3.5" /> Regenerate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
