"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { addCustomModel } from "@/actions/models";
import { useModelsStore } from "@/features/chat/store/models-store";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the verified model id after it's saved. */
  onAdded?: (id: string) => void;
}

export function AddCustomModelDialog({ open, onOpenChange, onAdded }: Props) {
  const addToStore = useModelsStore((s) => s.add);
  const [value, setValue] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setValue("");
    setVerifying(false);
    setError(null);
  }

  function handleOpenChange(next: boolean) {
    if (verifying) return; // don't close mid-verification
    if (!next) reset();
    onOpenChange(next);
  }

  async function handleVerify() {
    const id = value.trim();
    if (!id) return;
    setVerifying(true);
    setError(null);

    const res = await addCustomModel(id);
    if (res.success && res.data) {
      addToStore(res.data.id);
      onAdded?.(res.data.id);
      toast.success(`Added ${res.data.id}`);
      reset();
      onOpenChange(false);
    } else {
      setError(res.success ? "Could not add model" : res.error);
      setVerifying(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a custom model</DialogTitle>
          <DialogDescription>
            Enter a NIM model id. We&apos;ll send a quick test message with your
            API key to confirm it works before saving.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Input
            autoFocus
            placeholder="stepfun-ai/step-3.7-flash"
            className="font-mono"
            value={value}
            disabled={verifying}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleVerify();
              }
            }}
          />

          {verifying && (
            <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2.5 text-sm">
              <Loader2 className="size-4 shrink-0 animate-spin text-violet-500" />
              <span className="text-gradient font-medium">
                Sending a test message to {value.trim()}…
              </span>
            </div>
          )}

          {error && !verifying && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span className="break-words">{error}</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            disabled={verifying}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button onClick={handleVerify} disabled={verifying || !value.trim()}>
            {verifying ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Verifying…
              </>
            ) : (
              <>
                <Sparkles className="size-4" /> Verify &amp; add
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
