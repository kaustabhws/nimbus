"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowUp,
  Brain,
  Loader2,
  Paperclip,
  Plus,
  Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AttachmentPreview } from "@/features/chat/components/attachment-preview";
import { AddCustomModelDialog } from "@/features/chat/components/add-custom-model-dialog";
import { useChatStore } from "@/features/chat/store/chat-store";
import { useModelsStore } from "@/features/chat/store/models-store";
import { useUploadThing } from "@/services/storage/uploadthing";
import { downscaleImage } from "@/features/chat/lib/downscale-image";
import { getModel } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { AttachmentKind, PendingAttachment } from "@/types/chat";

function kindFromMime(mime: string): AttachmentKind {
  if (mime.startsWith("image/")) return "IMAGE";
  if (mime.startsWith("video/")) return "VIDEO";
  return "DOCUMENT";
}

export interface ComposerHandle {
  setText: (text: string) => void;
  focus: () => void;
}

interface Props {
  model: string;
  reasoning: boolean;
  onModelChange: (model: string) => void;
  onReasoningChange: (v: boolean) => void;
  onSend: (content: string, attachments: PendingAttachment[]) => void;
  onStop: () => void;
}

export const ChatComposer = forwardRef<ComposerHandle, Props>(
  function ChatComposer(
    { model, reasoning, onModelChange, onReasoningChange, onSend, onStop },
    ref,
  ) {
    const [text, setText] = useState("");
    const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const status = useChatStore((s) => s.status);
    const isBusy = status !== "idle";

    const models = useModelsStore((s) => s.models);
    const [modelSelectOpen, setModelSelectOpen] = useState(false);
    const [addModelOpen, setAddModelOpen] = useState(false);

    const modelInfo = getModel(model);
    const canReason = modelInfo?.supportsReasoning ?? false;
    const canAttach = true;

    const { startUpload, isUploading } = useUploadThing("chatAttachment", {
      onClientUploadComplete: (res) => {
        const uploaded: PendingAttachment[] = res.map((f) => ({
          url: f.ufsUrl ?? f.url,
          name: f.name,
          mimeType: f.type ?? "application/octet-stream",
          size: f.size,
          kind: kindFromMime(f.type ?? ""),
        }));
        setAttachments((prev) => [...prev, ...uploaded]);
      },
      onUploadError: (e) => {
        toast.error(e.message || "Upload failed");
      },
    });

    useImperativeHandle(ref, () => ({
      setText: (value: string) => {
        setText(value);
        autosize();
        textareaRef.current?.focus();
      },
      focus: () => textareaRef.current?.focus(),
    }));

    function autosize() {
      const el = textareaRef.current;
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
    }

    function submit() {
      if (isBusy || isUploading) return;
      const trimmed = text.trim();
      if (!trimmed && attachments.length === 0) return;
      onSend(trimmed, attachments);
      setText("");
      setAttachments([]);
      requestAnimationFrame(() => {
        if (textareaRef.current) textareaRef.current.style.height = "auto";
      });
    }

    function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        submit();
      }
    }

    async function handleFiles(files: FileList | null) {
      if (!files || files.length === 0) return;
      // Downscale images client-side before upload so they fit the model's
      // inline image limit and upload quickly.
      const prepared = await Promise.all(
        Array.from(files).map((f) => downscaleImage(f)),
      );
      await startUpload(prepared);
    }

    const hasImages = attachments.some((a) => a.kind === "IMAGE");
    const visionWarning = hasImages && !(modelInfo?.supportsVision ?? false);

    return (
      <div className="mx-auto w-full max-w-3xl px-4 pb-4">
        <div className="glass glass-border rounded-2xl shadow-lg">
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 border-b p-3">
              {attachments.map((a, i) => (
                <AttachmentPreview
                  key={`${a.url}-${i}`}
                  attachment={a}
                  onRemove={() =>
                    setAttachments((prev) => prev.filter((_, idx) => idx !== i))
                  }
                />
              ))}
            </div>
          )}

          {visionWarning && (
            <div className="flex items-center gap-2 border-b px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle className="size-3.5 shrink-0" />
              <span>
                <b>{modelInfo?.label ?? "This model"}</b> can&apos;t view images.
                Switch to a vision model (e.g. Llama 3.2 90B Vision) to ask about
                attachments.
              </span>
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              autosize();
            }}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="Message Nimbus…"
            className="max-h-60 w-full resize-none bg-transparent px-4 py-3.5 text-sm outline-none placeholder:text-muted-foreground scrollbar-thin"
          />

          <div className="flex items-center gap-1.5 px-2 pb-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              accept="image/png,image/jpeg,image/webp,video/mp4,video/quicktime,video/webm,application/pdf,text/plain,text/markdown"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={!canAttach || isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach files"
                >
                  {isUploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Paperclip className="size-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Attach images, video, or documents</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant={reasoning && canReason ? "secondary" : "ghost"}
                  size="sm"
                  disabled={!canReason}
                  onClick={() => onReasoningChange(!reasoning)}
                  className={cn(
                    "gap-1.5",
                    reasoning && canReason && "text-violet-600 dark:text-violet-400",
                  )}
                >
                  <Brain className="size-3.5" />
                  <span className="hidden sm:inline">Reasoning</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {canReason
                  ? "Toggle the model's thinking process"
                  : "This model doesn't support reasoning"}
              </TooltipContent>
            </Tooltip>

            <Select
              open={modelSelectOpen}
              onOpenChange={setModelSelectOpen}
              value={model}
              onValueChange={onModelChange}
            >
              <SelectTrigger
                size="sm"
                className="h-8 max-w-45 border-0 bg-transparent text-xs shadow-none hover:bg-accent"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {models.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.label}
                  </SelectItem>
                ))}
                <div className="mt-1 border-t pt-1">
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground"
                    onClick={() => {
                      setModelSelectOpen(false);
                      setAddModelOpen(true);
                    }}
                  >
                    <Plus className="size-3.5" /> Add custom model
                  </button>
                </div>
              </SelectContent>
            </Select>

            <div className="ml-auto">
              {isBusy ? (
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  onClick={onStop}
                  aria-label="Stop generating"
                >
                  <Square className="size-3.5 fill-current" />
                </Button>
              ) : (
                <Button
                  type="button"
                  size="icon"
                  variant="default"
                  onClick={submit}
                  disabled={
                    (!text.trim() && attachments.length === 0) || isUploading
                  }
                  aria-label="Send message"
                >
                  <ArrowUp className="size-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Nimbus can make mistakes. Verify important information.
        </p>

        <AddCustomModelDialog
          open={addModelOpen}
          onOpenChange={setAddModelOpen}
          onAdded={(id) => onModelChange(id)}
        />
      </div>
    );
  },
);
