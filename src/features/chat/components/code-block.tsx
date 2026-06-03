"use client";

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  oneDark,
  oneLight,
} from "react-syntax-highlighter/dist/esm/styles/prism";
import { useTheme } from "next-themes";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";

export function CodeBlock({
  language,
  value,
}: {
  language: string;
  value: string;
}) {
  const { resolvedTheme } = useTheme();
  const { copied, copy } = useCopyToClipboard();

  return (
    <div className="group/code relative my-3 overflow-hidden rounded-lg border bg-[#fafafa] dark:bg-[#282c34]">
      <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-1.5">
        <span className="text-muted-foreground font-mono text-xs">
          {language || "text"}
        </span>
        <button
          type="button"
          onClick={() => copy(value)}
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs transition-colors"
        >
          {copied ? (
            <Check className="size-3.5 text-emerald-500" />
          ) : (
            <Copy className="size-3.5" />
          )}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <SyntaxHighlighter
        language={language || "text"}
        style={resolvedTheme === "dark" ? oneDark : oneLight}
        customStyle={{
          margin: 0,
          background: "transparent",
          fontSize: "0.8125rem",
          padding: "0.875rem 1rem",
        }}
        codeTagProps={{ className: "font-mono" }}
        wrapLongLines
      >
        {value}
      </SyntaxHighlighter>
    </div>
  );
}

export function InlineCode({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <code
      className={cn(
        "bg-muted rounded px-1.5 py-0.5 font-mono text-[0.85em]",
        className,
      )}
    >
      {children}
    </code>
  );
}
